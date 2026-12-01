# --- Albums ------------------------------------------------------------------
# One record per release, including its songs. Extra records keep slugs unique.

resource "aws_dynamodb_table" "albums" {
  name                        = "${local.name}-albums"
  billing_mode                = "PAY_PER_REQUEST"
  hash_key                    = "pk"
  range_key                   = "sk"
  deletion_protection_enabled = true

  attribute {
    name = "pk"
    type = "S"
  }

  attribute {
    name = "sk"
    type = "S"
  }

  # Can restore the table to any point in the last 35 days.
  point_in_time_recovery {
    enabled = true
  }
}

# --- Files -------------------------------------------------------------------
# media:   checked images and previews. Visitors get them through CloudFront.
# uploads: files that haven't been checked yet. Never public.

resource "aws_s3_bucket" "files" {
  for_each = toset(["media", "uploads"])

  bucket = "${local.name}-${each.key}-${var.account_id}"
}

resource "aws_s3_bucket_public_access_block" "files" {
  for_each = aws_s3_bucket.files

  bucket                  = each.value.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "media" {
  bucket = aws_s3_bucket.files["media"].id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "media" {
  bucket = aws_s3_bucket.files["media"].id

  rule {
    id     = "remove-old-versions"
    status = "Enabled"
    filter {}

    noncurrent_version_expiration {
      noncurrent_days = 30
    }
  }

  depends_on = [aws_s3_bucket_versioning.media]
}

resource "aws_s3_bucket_lifecycle_configuration" "uploads" {
  bucket = aws_s3_bucket.files["uploads"].id

  rule {
    id     = "remove-after-a-day"
    status = "Enabled"
    filter {}

    expiration {
      days = 1
    }
  }
}

# Lets the admin page upload straight to S3, with permission from the API.
resource "aws_s3_bucket_cors_configuration" "uploads" {
  bucket = aws_s3_bucket.files["uploads"].id

  cors_rule {
    allowed_origins = [local.origin]
    allowed_methods = ["POST"]
    allowed_headers = ["*"]
    max_age_seconds = 3000
  }
}

resource "aws_s3_bucket_policy" "media" {
  bucket = aws_s3_bucket.files["media"].id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "OnlyThisSitesCloudFront"
      Effect    = "Allow"
      Principal = { Service = "cloudfront.amazonaws.com" }
      Action    = "s3:GetObject"
      Resource  = "${aws_s3_bucket.files["media"].arn}/media/*"
      Condition = {
        StringEquals = {
          "AWS:SourceArn" = aws_cloudfront_distribution.site.arn
        }
      }
    }]
  })

  depends_on = [aws_s3_bucket_public_access_block.files]
}
