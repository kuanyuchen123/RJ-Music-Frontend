# --- Address and certificate -------------------------------------------------

resource "aws_acm_certificate" "site" {
  provider = aws.us_east_1

  domain_name       = var.domain_name
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_route53_record" "certificate" {
  for_each = {
    for option in aws_acm_certificate.site.domain_validation_options :
    option.domain_name => option
  }

  zone_id = var.hosted_zone_id
  name    = each.value.resource_record_name
  type    = each.value.resource_record_type
  records = [each.value.resource_record_value]
  ttl     = 300
}

resource "aws_acm_certificate_validation" "site" {
  provider = aws.us_east_1

  certificate_arn         = aws_acm_certificate.site.arn
  validation_record_fqdns = [for record in aws_route53_record.certificate : record.fqdn]
}

# A for IPv4 and AAAA for IPv6.
resource "aws_route53_record" "site" {
  for_each = toset(["A", "AAAA"])

  zone_id = var.hosted_zone_id
  name    = var.domain_name
  type    = each.key

  alias {
    name                   = aws_cloudfront_distribution.site.domain_name
    zone_id                = aws_cloudfront_distribution.site.hosted_zone_id
    evaluate_target_health = false
  }
}

# --- CloudFront --------------------------------------------------------------

locals {
  # AWS's own policies. These IDs are the same in every account.
  managed = {
    cache_files      = "658327ea-f89d-4fab-a63d-7e88639e58f6" # CachingOptimized
    cache_nothing    = "4135ea2d-6df8-44a3-9df3-4b5a84be39ad" # CachingDisabled
    send_all_no_host = "b689b0a8-53d0-40ab-baf2-68738e2966ac" # AllViewerExceptHostHeader
    security_headers = "67f7725c-6f97-4210-82d7-5512b31e9d03" # SecurityHeadersPolicy
  }

  # Paths that can be cached. Everything else is a page, which depends on the
  # visitor's language and theme cookies, so it's never cached.
  cached_paths = [
    { path = "/media/*", origin = "media", cache = local.managed.cache_files },
    { path = "/_next/static/*", origin = "web", cache = local.managed.cache_files },
    { path = "/_next/image", origin = "web", cache = aws_cloudfront_cache_policy.images.id },
  ]
}

# Next.js makes different sizes and formats of each image. The size is in the
# query string, and the format depends on what the browser accepts.
resource "aws_cloudfront_cache_policy" "images" {
  name        = "${local.name}-images"
  min_ttl     = 0
  default_ttl = 86400
  max_ttl     = 31536000

  parameters_in_cache_key_and_forwarded_to_origin {
    query_strings_config {
      query_string_behavior = "whitelist"

      query_strings {
        items = ["url", "w", "q"]
      }
    }

    headers_config {
      header_behavior = "whitelist"

      headers {
        items = ["Accept"]
      }
    }

    cookies_config {
      cookie_behavior = "none"
    }
  }
}

# Signs CloudFront's requests, so the Lambda and S3 bucket can stay private.
resource "aws_cloudfront_origin_access_control" "origin" {
  for_each = { web = "lambda", media = "s3" }

  name                              = "${local.name}-${each.key}"
  origin_access_control_origin_type = each.value
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_distribution" "site" {
  enabled         = true
  is_ipv6_enabled = true
  http_version    = "http2and3"
  comment         = local.name
  aliases         = [var.domain_name]
  # Includes Asia. PriceClass_100 doesn't.
  price_class = "PriceClass_200"

  origin {
    origin_id                = "web"
    domain_name              = trimsuffix(trimprefix(aws_lambda_function_url.web.function_url, "https://"), "/")
    origin_access_control_id = aws_cloudfront_origin_access_control.origin["web"].id

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  origin {
    origin_id                = "media"
    domain_name              = aws_s3_bucket.files["media"].bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.origin["media"].id
  }

  # Read-only. The admin page sends its changes straight to the API.
  default_cache_behavior {
    target_origin_id           = "web"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = local.managed.cache_nothing
    origin_request_policy_id   = local.managed.send_all_no_host
    response_headers_policy_id = local.managed.security_headers
  }

  dynamic "ordered_cache_behavior" {
    for_each = local.cached_paths

    content {
      path_pattern               = ordered_cache_behavior.value.path
      target_origin_id           = ordered_cache_behavior.value.origin
      viewer_protocol_policy     = "redirect-to-https"
      allowed_methods            = ["GET", "HEAD"]
      cached_methods             = ["GET", "HEAD"]
      compress                   = true
      cache_policy_id            = ordered_cache_behavior.value.cache
      response_headers_policy_id = local.managed.security_headers
    }
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate_validation.site.certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }
}
