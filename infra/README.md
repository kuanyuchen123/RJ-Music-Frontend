# AWS setup (draft)

**This is a draft. Nothing has been created in AWS, and the code isn't ready to
run there yet.** See [What's needed first](#whats-needed-first).

The Terraform is valid and has been tested with a pretend AWS account. That
catches mistakes in the files, but AWS could still refuse something.

## How it works

```
Visitors ── CloudFront ─┬─ /media/* ────── S3 (checked images and songs)
                        └─ everything else ─ web Lambda (Next.js)
                                                  │ GET /albums
You ─── admin page ── Cognito login               ▼
             ├──────────────────────────── API Gateway ─┬─ api Lambda ─── DynamoDB
             │                                          └─ media Lambda ─ S3
             └── new files ── S3 (uploads, deleted after a day)
```

- **Language and theme cookies:** pages depend on these, so the web Lambda makes
  them and CloudFront doesn't cache them. Images and scripts are cached.
- **Private by default:** only this site's CloudFront can use the web Lambda and
  the media bucket. Only `GET /albums` is public. Every other API request needs
  a login, and the API must also check that the user is in the `admins` group.
- **Uploads:** files go straight to a private bucket because they can be too big
  for API Gateway and Lambda. The media Lambda checks and converts each one
  before it's moved to the media bucket.
- **Image links:** these already look like `/media/images/....webp`, so they
  don't need to change.

## What it creates

### `bootstrap`: 11 resources, run once

| What | Resources | Why |
| --- | --- | --- |
| State bucket and its settings | 4 | Terraform's records, private and with old versions kept |
| ECR repositories and cleanup rules | 4 | Website and API images. Keeps the last 5 of each |
| GitHub sign-in, role and permissions | 3 | Lets GitHub release code without stored AWS keys |

### `app`: 58 resources

| What | Resources | Why |
| --- | --- | --- |
| **Lambda:** functions, website URL and permissions to call them | 8 | `web` (1 GB memory), `api` (512 MB) and `media` (2 GB), all on ARM64 |
| **IAM:** roles and permissions | 8 | Each function only gets what it needs. `web` can't reach the data directly |
| **API Gateway:** API, login check, routes, connections and limits | 10 | The public album list and the admin API |
| **Cognito:** users, admin group, login page and app settings | 4 | Admin login with two-step verification and no public sign-ups |
| **DynamoDB:** one table | 1 | Releases, with 35 days of backups and protection from deletion |
| **S3:** two buckets and their settings | 9 | Public files are versioned. Unchecked uploads are deleted after a day |
| **CloudFront:** distribution, image caching and signed access | 4 | Delivers the site, with HTTPS and security headers |
| **Certificate and DNS:** ACM and Route 53 | 5 | Your domain. The certificate must be in `us-east-1`, even though everything else is in `ap-southeast-1` |
| **Monitoring:** logs, alarms, email alerts and a budget | 9 | Keeps logs for 14 days and emails you about errors and costs |

There are no servers, load balancers, NAT gateways or RDS databases, which cost
money even when nobody is using them.

## Cost

With low traffic, **expect roughly $1–5 a month, plus the domain and any tax**.
This is an estimate, so check it with the
[AWS Pricing Calculator](https://calculator.aws/) for `ap-southeast-1`. The main
costs are likely to be a Route 53 hosted zone, stored container images and a
small amount of S3 storage.

- **CloudFront is pay-as-you-go.** It includes 1 TB of data transfer and 10
  million requests a month. The $0 flat-rate plan doesn't allow custom caching
  rules, and we couldn't find a way to set it up with Terraform.
- **Full songs use most of the data transfer.** At about 10 MB for each full play,
  1 TB is roughly 100,000 plays a month. After that, CloudFront charges for each
  GB. Lots of plays or downloads could add up, so check the current price before
  launch.
- **The budget only sends alerts.** It doesn't stop spending, and cost data can
  be hours old. API limits help, but a flood of visits to the website could
  still cost money. Before launch, consider limiting how many copies of the web
  Lambda can run at once. Check your account's Lambda limit first, because a low
  limit may not leave enough to reserve.
- **The first visit after a quiet period may be slow** while Lambda starts.
  Measure this before launch. Keeping a copy running fixes it, but costs extra.

## What's needed first

1. **API:** add DynamoDB and S3 versions of `AlbumRepository` and `MediaStore`,
   the `api` and `media` Lambda handlers, direct uploads to S3, and the `admins`
   group check. `local-only.ts` must only run locally. **Never remove it without
   adding the login check.** Albums and their unique slugs must be saved together
   in a DynamoDB transaction.
2. **Admin page:** add the Cognito login and send requests to the API with the
   login token. Keep the local version off online (never set `ADMIN_ENABLED`).
   Set up a Content Security Policy that only allows the addresses it needs,
   including `https://www.youtube-nocookie.com` in `frame-src` for the MVs.
3. **Website:** add a standalone Next.js build and a container image with
   [Lambda Web Adapter](https://aws.github.io/aws-lambda-web-adapter/). Use
   `MEDIA_URL` for uploaded images, and put Next.js's cache in `/tmp`, because
   that's the only place Lambda can write files. Check whether AWS's newer Lambda
   Web Functions would be simpler.
4. **API image:** build it for Linux ARM64, including Sharp. Both images should
   use Node 24, so test the project with that version first.
5. **Deleting files:** when a release is permanently deleted, its files must be
   deleted from S3 too. CloudFront may keep showing them for up to a year unless
   they're also cleared from its cache. The bucket keeps old versions for 30
   days, and database backups can still include the release for 35.
6. **Moving data:** write a script to copy releases and uploaded files, then
   check that everything matches. Covers in `frontend/public` need to stay in the
   website image or be uploaded again.
7. **Content:** replace the demo covers and details taken from YouTube.

## Setting it up, once the code is ready

You'll need Terraform 1.11 or newer, access to AWS through a short-lived login
(not root account keys), and a domain in Route 53. **Read every plan before
typing `yes`.** If one wants to delete or replace something you don't expect,
stop.

1. **Create the basics.** If your AWS account already has a GitHub OIDC provider,
   import it first, because an account can only have one:

   ```
   cd infra/bootstrap
   terraform init
   terraform apply -var="account_id=YOUR_ACCOUNT_ID" -var="github_repository=OWNER/REPO"
   ```

   Then back up its `terraform.tfstate` file somewhere private. Better still,
   move it to the new state bucket by adding an S3 backend and running
   `terraform init -migrate-state`.
2. **Upload the first website and API images** to the new ECR repositories, for
   `linux/arm64`.
3. **Fill in your settings.** Copy `app/terraform.tfvars.example` to
   `app/terraform.tfvars`. Git ignores this file.
4. **Create the site:**

   ```
   cd ../app
   terraform init -backend-config="bucket=YOUR_STATE_BUCKET" -backend-config="region=ap-southeast-1"
   terraform plan -out=app.tfplan
   terraform apply app.tfplan
   ```

   Plan files can contain private details. Git ignores them, but don't share
   them.
5. **Finish up.** Confirm the alert email from AWS, create your Cognito account,
   add it to the `admins` group and set up two-step verification. Then move your
   data, and **test restoring a backup before launch**.

## Checking changes without AWS

This doesn't need an AWS account or create anything:

```
cd infra/app
terraform init -backend=false
terraform validate
terraform test
```

`terraform test` plans everything with a pretend AWS account. It fails if, for
example, an admin request doesn't need a login or a bucket could become public.
