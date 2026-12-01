# RJ Music

RJ's music website, in English and Traditional Chinese, with an admin page for
managing releases.

## Run it on your computer

You need Node 22.13 or newer. Run everything from this folder:

```
npm install
npm run api:seed
```

`npm run api:seed` adds demo releases, but only if the database is empty. Then
start these in **two separate terminals**:

```
npm run api
npm run dev
```

| Page | Address |
| --- | --- |
| Website | http://localhost:3000 |
| Admin page | http://localhost:3000/admin |
| Swagger | http://localhost:4000/docs |

**The admin page and API don't have a login yet, so they only work on this
computer. Don't put them online.** The admin page is turned off outside
`npm run dev`.

`npm run dev` can't be opened from other devices. To try the website on your
phone, keep `npm run api` running, stop `npm run dev`, then run `npm run build`
and `npm start`. On your phone, open port 3000 at your computer's network
address. The admin page stays off.

## Folders

| Folder | What's in it |
| --- | --- |
| [`frontend/`](frontend) | The Next.js website and admin page |
| [`backend/`](backend/README.md) | The API, local database and uploads |
| [`shared/`](shared/src) | Album fields and rules used by both. Must be safe for the browser |
| [`infra/`](infra/README.md) | Draft AWS setup in Terraform |
| [`docs/`](docs/ci-cd.md) | The CI/CD plan |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the website and admin page |
| `npm run api` | Starts the API |
| `npm run api:seed` | Adds demo releases to an empty database |
| `npm run lint` | Looks for code problems |
| `npm run typecheck` | Checks types in the website and API |
| `npm run api:test` | Tests the API with temporary data |
| `npm run build` | Builds the website |
| `npm start` | Runs the built website |

To add a shadcn component, run the command from `frontend/`. If it asks to
overwrite a file, say no: some components have been customised.

## Your data

Releases and uploads are saved in `backend/data/`, **which isn't in Git**. Stop
the API, then copy that whole folder somewhere safe to back it up.

The demo covers and album details came from YouTube's public pages. Replace them
with your originals before the site goes live, and keep the repository private
until then.
