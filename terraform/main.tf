terraform {
  backend "gcs" {
    bucket = "cws-cws-dev-tfstate"
    prefix = "terraform/main"
  }

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }
}

variable "cloudflare_api_token" {
  type        = string
  sensitive   = true
  description = "org-admin's Cloudflare credential, handed to this repo as CLOUDFLARE_API_TOKEN"
}

provider "cloudflare" {
  api_token = var.cloudflare_api_token
}

data "cloudflare_accounts" "this" {}

data "cloudflare_zones" "site" {
  name = "cloudwalksolutions.dev"
}

locals {
  assets = {
    tools      = jsondecode(file("${path.module}/../tools.json"))
    installSh  = file("${path.module}/../installer/install.sh")
    installPs1 = file("${path.module}/../installer/install.ps1")
    page       = file("${path.module}/../page/index.html")
    logo       = filebase64("${path.module}/../public/cloudwalk-logo.png")
  }
}

resource "cloudflare_workers_script" "site" {
  account_id         = data.cloudflare_accounts.this.result[0].id
  script_name        = "cws-dev"
  main_module        = "worker.js"
  compatibility_date = "2026-11-01"
  content = join("\n", [
    "const ASSETS = ${jsonencode(local.assets)};",
    file("${path.module}/../worker/route.js"),
    file("${path.module}/../worker/entry.js"),
  ])

  lifecycle {
    create_before_destroy = true
  }
}

resource "cloudflare_workers_route" "installer" {
  for_each = toset(flatten([for tool in keys(local.assets.tools) : [tool, "${tool}/*"]]))

  zone_id = data.cloudflare_zones.site.result[0].id
  pattern = "cloudwalksolutions.dev/${each.key}"
  script  = cloudflare_workers_script.site.script_name
}

resource "cloudflare_zero_trust_access_policy" "anyone" {
  account_id = data.cloudflare_accounts.this.result[0].id
  name       = "anyone may install CloudWalk's tools"
  decision   = "bypass"
  include    = [{ everyone = {} }]
}

resource "cloudflare_zero_trust_access_application" "installer" {
  for_each = local.assets.tools

  account_id = data.cloudflare_accounts.this.result[0].id
  name       = "cloudwalksolutions.dev/${each.key}"
  domain     = "cloudwalksolutions.dev/${each.key}"
  type       = "self_hosted"
  policies   = [{ id = cloudflare_zero_trust_access_policy.anyone.id, precedence = 1 }]
}
