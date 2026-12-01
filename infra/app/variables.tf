variable "region" {
  type    = string
  default = "ap-southeast-1"
}

variable "account_id" {
  description = "The only AWS account this can run in. Prevents mistakes."
  type        = string
}

variable "domain_name" {
  description = "The site's address without https://, such as example.com."
  type        = string
}

variable "hosted_zone_id" {
  description = "The existing Route 53 hosted zone for the domain."
  type        = string
}

variable "alert_email" {
  description = "Where to send cost and error alerts."
  type        = string
}

variable "monthly_budget_usd" {
  description = "Sends alerts as costs approach this. It doesn't stop spending."
  type        = number
  default     = 5
}

variable "web_image_uri" {
  description = "The first website image. After that, GitHub Actions updates it."
  type        = string
}

variable "api_image_uri" {
  description = "The first API image. After that, GitHub Actions updates it."
  type        = string
}
