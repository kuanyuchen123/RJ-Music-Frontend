# Plans everything with a pretend AWS, so it needs no account and creates
# nothing. It catches mistakes in the files, but not everything AWS might refuse.

mock_provider "aws" {}

mock_provider "aws" {
  alias = "us_east_1"
}

variables {
  account_id     = "123456789012"
  domain_name    = "example.com"
  hosted_zone_id = "Z0123456789EXAMPLE"
  alert_email    = "you@example.com"
  web_image_uri  = "123456789012.dkr.ecr.ap-southeast-1.amazonaws.com/rj-music-web:first"
  api_image_uri  = "123456789012.dkr.ecr.ap-southeast-1.amazonaws.com/rj-music-api:first"
}

run "security" {
  command = plan

  # Certificate details aren't known until AWS creates it.
  override_resource {
    target          = aws_acm_certificate.site
    override_during = plan
    values = {
      arn = "arn:aws:acm:us-east-1:123456789012:certificate/00000000-0000-0000-0000-000000000000"
      domain_validation_options = [{
        domain_name           = "example.com"
        resource_record_name  = "_check.example.com"
        resource_record_type  = "CNAME"
        resource_record_value = "_value.acm-validations.aws"
      }]
    }
  }

  assert {
    condition = alltrue([
      for key, route in aws_apigatewayv2_route.api :
      route.authorization_type == "JWT" if key != "GET /albums"
    ])
    error_message = "Every API request except GET /albums must need a login."
  }

  assert {
    condition     = aws_lambda_function_url.web.authorization_type == "AWS_IAM"
    error_message = "Only CloudFront should be able to call the website's Lambda."
  }

  assert {
    condition = alltrue([
      for bucket in aws_s3_bucket_public_access_block.files :
      bucket.block_public_acls && bucket.block_public_policy &&
      bucket.ignore_public_acls && bucket.restrict_public_buckets
    ])
    error_message = "Buckets must not be public."
  }

  assert {
    condition = (
      aws_cognito_user_pool.admin.mfa_configuration == "ON" &&
      aws_cognito_user_pool.admin.admin_create_user_config[0].allow_admin_create_user_only
    )
    error_message = "Login needs two steps, with no public sign-ups."
  }

  assert {
    condition     = !contains(keys(aws_lambda_function.app["web"].environment[0].variables), "ADMIN_ENABLED")
    error_message = "The local admin page has no login, so it must stay off."
  }

  assert {
    condition = (
      aws_dynamodb_table.albums.deletion_protection_enabled &&
      aws_dynamodb_table.albums.point_in_time_recovery[0].enabled
    )
    error_message = "Album data must be protected and recoverable."
  }
}
