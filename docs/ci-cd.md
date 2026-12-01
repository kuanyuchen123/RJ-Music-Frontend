# CI/CD plan

**This is a plan. No GitHub workflows or AWS resources have been created.**

It uses GitHub Actions, because the code is already on GitHub. There are three
workflows, and **nothing goes live without your approval**.

```
Pull request ──▶ 1. Check ──▶ merge to the main branch
                                 │
                                 ▼
                    2. Release: check ▶ build ▶ you approve ▶ deploy ▶ test
                                                                        │
                                                        if that fails ──▶ roll back

infra/ changes ──▶ 3. Check Terraform ──▶ you run plan and apply yourself
```

Publishing music in the admin page **doesn't use any of this**. New releases
appear after a refresh, without a deployment.

## 1. Check: every pull request and the main branch

| Step | Command |
| --- | --- |
| Install exactly what's in the lockfile | `npm ci --ignore-scripts` |
| Look for code problems | `npm run lint` |
| Check types in every part of the project | `npm run typecheck` |
| Test the API | `npm run api:test` |
| Build the website, without needing the API | `npm run build` |
| Look for serious security problems in packages the live site uses | `npm audit --omit=dev --audit-level=high` |
| Test the website in a browser (to be added) | Playwright, with a temporary database |

- **Same system as AWS:** run these on Linux with the Node version used on
  Lambda. Build and test the container images on ARM64, because Sharp is
  different on each system.
- **Browser tests:** these don't exist in the project yet. So far, the browser
  checks have used temporary scripts. Start with: albums load, the language and
  theme are remembered, the Albums | Singles switch works, a release can be
  added and published, and **the admin page is off in production**.
- **No access to AWS:** this workflow only needs `contents: read`, so code in a
  pull request can't reach AWS.

## 2. Release: after merging to the main branch

1. **Check:** run everything in workflow 1 again on the merged code.
2. **Build:** make the website and API images once, test them, and tag them with
   the Git commit. The same images are used for the rest of the release.
3. **Wait for approval:** GitHub's `production` environment pauses here until
   you approve. Only then does the job get access to AWS.
4. **Upload:** send the images to ECR. Its tags can't be changed, so a tag always
   means the same image. If it's already there from an earlier attempt, skip
   this.
5. **Deploy:** save the current image of each Lambda, then update `api` and
   `media`, followed by `web`. Wait for each update to finish.
6. **Test the live site:**
   - The main page, `GET /albums`, a cover image and a Chinese page all load.
   - **Admin API requests without a login are refused.**
   - `/admin/api/albums` on the website returns 404.
7. **Roll back if a test fails:** put back the saved images, starting with
   `web`, then run the tests again. You'll get an email if the release fails.

Only run one release at a time, and never cancel one partway through
(`concurrency` with `cancel-in-progress: false`).

**Keep the website and API compatible.** They update one after the other, so each
new version must also work with the old version of the other. For example, add a
new API field in one release and start needing it in the next. **Rolling back
code doesn't undo data changes**, so old code must be able to read new data too.

## 3. Terraform: when `infra/` changes

On pull requests, GitHub only checks the files. This doesn't need an AWS account:

```
terraform fmt -check -recursive
terraform init -backend=false
terraform validate
terraform test
```

**Run `plan` and `apply` yourself at first.** Automating them would give GitHub
enough access to change permissions and data, which is a bigger risk than it's
worth while you're the only person working on the project. If you automate them
later, use a separate role and approval, apply exactly the plan you approved, and
don't post plans publicly because they can contain private details.

## Security

- **No stored AWS keys:** GitHub gets short-lived access through OIDC. It's
  limited to this repository's `production` environment.
- **Limited access:** that role can upload images and update the code of three
  Lambdas. It can't read data, change permissions or run Terraform. It can still
  change what the live code does, so protect the `production` environment.
- **GitHub settings:** only allow `production` to be used from the main branch,
  with your approval. Protect the main branch: require pull requests and passing
  checks, and block force pushes. **Some of these settings aren't available for
  private repositories on every GitHub plan, so check yours first.** Without an
  approval step, start releases by hand instead.
- **Actions from other people:** use full commit SHAs, not version tags, which
  can be changed. Dependabot can suggest updates. Checked on 1 December 2026:

  | Action | Version |
  | --- | --- |
  | `actions/checkout` | v7.0.1 |
  | `actions/setup-node` | v7.1.0 |
  | `hashicorp/setup-terraform` | v4.0.1 |
  | `docker/setup-buildx-action` | v4.4.1 |
  | `docker/build-push-action` | v7.4.0 |
  | `aws-actions/configure-aws-credentials` | v6.3.1 |
  | `aws-actions/amazon-ecr-login` | v2.2.0 |

- **Workflow permissions:** start with `contents: read`. Only the deploy job also
  gets `id-token: write`. Don't use `pull_request_target` to run code from a pull
  request.
- **Secrets:** nothing in this plan needs to be stored as a GitHub secret. The
  role, region and image repositories can be normal GitHub variables. Turn on
  secret scanning and push protection if your plan includes them.

## Order to add it

1. **Workflow 1.** It's useful now and doesn't need AWS.
2. **Browser tests and the Terraform checks.**
3. **Container images,** built and tested in GitHub but not uploaded.
4. **AWS,** set up by hand using [the AWS guide](../infra/README.md).
5. **Workflow 2.** Before launch, test a real release and a rollback.

A separate test site would be safer, but costs a little more and gives you more
to look after. For one person, local testing and an approval step are a
reasonable start. Add a test site before changes that are hard to undo, such as
moving data.
