# The admin page needs the API and login details. None of them are secret.

output "site_url" {
  value = local.origin
}

output "api_url" {
  value = aws_apigatewayv2_api.api.api_endpoint
}

output "login_url" {
  value = "https://${aws_cognito_user_pool_domain.admin.domain}.auth.${var.region}.amazoncognito.com"
}

output "login_client_id" {
  value = aws_cognito_user_pool_client.admin.id
}

output "user_pool_id" {
  value = aws_cognito_user_pool.admin.id
}
