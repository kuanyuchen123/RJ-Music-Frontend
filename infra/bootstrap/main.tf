# Run once, by hand, before anything else. It creates what Terraform and GitHub
# Actions need. Its own state starts as a local file. Keep that file safe and
# never commit it.

terraform {
  required_version = ">= 1.11"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.74"
    }
  }
}

variable "region" {
  type    = string
  default = "ap-southeast-1"
}

variable "account_id" {
  description = "The only AWS account this can run in. Prevents mistakes."
  type        = string
}

variable "github_repository" {
  description = "The GitHub repository, as owner/name."
  type        = string
}

locals {
  name = "rj-music"
  # Must match the function names in ../app.
  functions = ["web", "api", "media"]
}

provider "aws" {
  region              = var.region
  allowed_account_ids = [var.account_id]

  default_tags {
    tags = { Project = local.name, ManagedBy = "terraform" }
  }
}

# --- Terraform state ---------------------------------------------------------

resource "aws_s3_bucket" "state" {
  bucket = "${local.name}-tfstate-${var.account_id}"

  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_s3_bucket_versioning" "state" {
  bucket = aws_s3_bucket.state.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "state" {
  bucket = aws_s3_bucket.state.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "state" {
  bucket                  = aws_s3_bucket.state.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# --- Container images --------------------------------------------------------
# Created here because Lambda needs an image before it can be created.

resource "aws_ecr_repository" "app" {
  for_each = toset(["web", "api"])

  name = "${local.name}-${each.key}"
  # A tag always means the same image, so going back to an old one is safe.
  image_tag_mutability = "IMMUTABLE"

  image_scanning_configuration {
    scan_on_push = true
  }
}

resource "aws_ecr_lifecycle_policy" "app" {
  for_each = aws_ecr_repository.app

  repository = each.value.name
  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Keep the last 5 images"
      selection = {
        tagStatus   = "any"
        countType   = "imageCountMoreThan"
        countNumber = 5
      }
      action = { type = "expire" }
    }]
  })
}

# --- GitHub Actions ----------------------------------------------------------
# GitHub gets short-lived access, so there are no AWS keys to store.
# An AWS account can only have one of these. If yours already has one, import it.

resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

resource "aws_iam_role" "deploy" {
  name = "${local.name}-github-deploy"

  # Only jobs in the "production" environment can use this. In GitHub, limit
  # that environment to the main branch and require your approval.
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRoleWithWebIdentity"
      Principal = { Federated = aws_iam_openid_connect_provider.github.arn }
      Condition = {
        StringEquals = {
          "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
          "token.actions.githubusercontent.com:sub" = "repo:${var.github_repository}:environment:production"
        }
      }
    }]
  })
}

# Can release new code, but can't change infrastructure, data or permissions.
resource "aws_iam_role_policy" "deploy" {
  name = "release-code"
  role = aws_iam_role.deploy.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = "ecr:GetAuthorizationToken"
        Resource = "*" # AWS doesn't allow anything narrower.
      },
      {
        Effect = "Allow"
        Action = [
          "ecr:BatchCheckLayerAvailability",
          "ecr:BatchGetImage",
          "ecr:CompleteLayerUpload",
          "ecr:DescribeImages",
          "ecr:GetDownloadUrlForLayer",
          "ecr:InitiateLayerUpload",
          "ecr:PutImage",
          "ecr:UploadLayerPart",
        ]
        Resource = [for repository in aws_ecr_repository.app : repository.arn]
      },
      {
        Effect = "Allow"
        Action = [
          "lambda:GetFunction",
          "lambda:GetFunctionConfiguration",
          "lambda:UpdateFunctionCode",
        ]
        Resource = [
          for name in local.functions :
          "arn:aws:lambda:${var.region}:${var.account_id}:function:${local.name}-${name}"
        ]
      },
    ]
  })
}

output "state_bucket" {
  value = aws_s3_bucket.state.bucket
}

output "ecr_repositories" {
  value = { for key, repository in aws_ecr_repository.app : key => repository.repository_url }
}

output "deploy_role_arn" {
  value = aws_iam_role.deploy.arn
}
