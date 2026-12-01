# web:   the Next.js website
# api:   albums, and permission to upload
# media: checks and converts uploads. Uses the api image but needs more memory.

locals {
  media_arn   = aws_s3_bucket.files["media"].arn
  uploads_arn = aws_s3_bucket.files["uploads"].arn

  api_environment = {
    TABLE_NAME     = aws_dynamodb_table.albums.name
    MEDIA_BUCKET   = aws_s3_bucket.files["media"].bucket
    UPLOADS_BUCKET = aws_s3_bucket.files["uploads"].bucket
  }

  functions = {
    web = {
      image   = var.web_image_uri
      memory  = 1024
      timeout = 15
      command = null
      environment = {
        API_URL  = aws_apigatewayv2_api.api.api_endpoint
        SITE_URL = local.origin
        # Uploaded images come from CloudFront instead of the API.
        MEDIA_URL = local.origin
      }
    }
    api = {
      image       = var.api_image_uri
      memory      = 512
      timeout     = 10
      command     = ["lambda/api.handler"]
      environment = local.api_environment
    }
    media = {
      image       = var.api_image_uri
      memory      = 2048
      timeout     = 29 # API Gateway stops waiting after 30 seconds.
      command     = ["lambda/media.handler"]
      environment = local.api_environment
    }
  }

  # Beyond writing logs, each function can only do what's listed here. The
  # website can't reach the data directly, so it isn't listed.
  permissions = {
    api = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:ConditionCheckItem",
          "dynamodb:DeleteItem",
          "dynamodb:GetItem",
          "dynamodb:PutItem",
          "dynamodb:Query",
          "dynamodb:UpdateItem",
        ]
        Resource = aws_dynamodb_table.albums.arn
      },
      {
        # Needed to give the admin page permission to upload.
        Effect   = "Allow"
        Action   = "s3:PutObject"
        Resource = "${local.uploads_arn}/incoming/*"
      },
      {
        # Needed to delete a release's files along with it.
        Effect   = "Allow"
        Action   = "s3:DeleteObject"
        Resource = "${local.media_arn}/media/*"
      },
    ]
    media = [
      {
        Effect   = "Allow"
        Action   = ["s3:DeleteObject", "s3:GetObject"]
        Resource = "${local.uploads_arn}/incoming/*"
      },
      {
        Effect   = "Allow"
        Action   = "s3:PutObject"
        Resource = "${local.media_arn}/media/*"
      },
    ]
  }
}

resource "aws_iam_role" "function" {
  for_each = local.functions

  name = "${local.name}-${each.key}"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRole"
      Principal = { Service = "lambda.amazonaws.com" }
    }]
  })
}

resource "aws_cloudwatch_log_group" "function" {
  for_each = local.functions

  name              = "/aws/lambda/${local.name}-${each.key}"
  retention_in_days = 14
}

resource "aws_iam_role_policy" "logs" {
  for_each = local.functions

  name = "write-logs"
  role = aws_iam_role.function[each.key].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
      Resource = "${aws_cloudwatch_log_group.function[each.key].arn}:*"
    }]
  })
}

resource "aws_iam_role_policy" "data" {
  for_each = local.permissions

  name = "use-data"
  role = aws_iam_role.function[each.key].id
  policy = jsonencode({
    Version   = "2012-10-17"
    Statement = each.value
  })
}

resource "aws_lambda_function" "app" {
  for_each = local.functions

  function_name = "${local.name}-${each.key}"
  role          = aws_iam_role.function[each.key].arn
  package_type  = "Image"
  image_uri     = each.value.image
  architectures = ["arm64"]
  memory_size   = each.value.memory
  timeout       = each.value.timeout

  environment {
    variables = each.value.environment
  }

  dynamic "image_config" {
    for_each = each.value.command == null ? [] : [each.value.command]

    content {
      command = image_config.value
    }
  }

  # GitHub Actions releases new code. Without this, Terraform would undo it.
  lifecycle {
    ignore_changes = [image_uri]
  }

  depends_on = [
    aws_cloudwatch_log_group.function,
    aws_iam_role_policy.logs,
  ]
}

# --- Website -----------------------------------------------------------------
# The website has its own URL, but only this site's CloudFront can use it.

resource "aws_lambda_function_url" "web" {
  function_name      = aws_lambda_function.app["web"].function_name
  authorization_type = "AWS_IAM"
}

# CloudFront needs both of these permissions.
resource "aws_lambda_permission" "cloudfront_url" {
  statement_id           = "CloudFrontUrl"
  action                 = "lambda:InvokeFunctionUrl"
  function_name          = aws_lambda_function.app["web"].function_name
  principal              = "cloudfront.amazonaws.com"
  source_arn             = aws_cloudfront_distribution.site.arn
  function_url_auth_type = "AWS_IAM"
}

resource "aws_lambda_permission" "cloudfront_invoke" {
  statement_id             = "CloudFrontInvoke"
  action                   = "lambda:InvokeFunction"
  function_name            = aws_lambda_function.app["web"].function_name
  principal                = "cloudfront.amazonaws.com"
  source_arn               = aws_cloudfront_distribution.site.arn
  invoked_via_function_url = true
}
