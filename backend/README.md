# RJ Music API

A local API for managing albums, built with Hono, Zod and SQLite. The website
gets its albums from here. **It has no login, so don't put it online.** It only
accepts requests from your own computer.

## Running the website

Run `npm run api` and `npm run dev` in separate terminals. The website loads the
published albums each time a page is opened or refreshed. If the API isn't
running, the website shows a message instead.

If you change `API_PORT`, also set `API_URL` for the website. For example, add
`API_URL=http://127.0.0.1:5000` to `frontend/.env.local`. The API
isn't needed to build the website, only to run it.

## Commands

Run these from the project's main folder. You need Node 22.13 or newer.

| Command | What it does |
| --- | --- |
| `npm install` | Installs everything, including the website's packages |
| `npm run api:seed` | Adds the demo albums if the database is empty |
| `npm run api` | Starts the API at http://localhost:4000 and restarts it when code changes |
| `npm run api:test` | Runs the tests, using temporary databases |
| `npm run api:typecheck` | Checks the backend's types |

Albums are saved in `backend/data/rj-music.sqlite` and uploads in
`backend/data/uploads`. Neither is in Git. To start
again, stop the API, move the `backend/data` folder somewhere safe and run
`npm run api:seed`.

Set `API_PORT`, `DATABASE_PATH` or `UPLOADS_PATH` to change the port, database
file or uploads folder.

Node's built-in SQLite is still marked experimental in Node 22, so you'll see a
warning when the API starts.

## Swagger

With the API running, open http://localhost:4000/docs to see and try every
request. **"Try it out" changes your real database.** To experiment safely, set
`DATABASE_PATH` and `UPLOADS_PATH` to different places before starting the API.

The page works offline. Its package includes Scarf, which collects install
statistics, so that's turned off by `scarfSettings` in the main `package.json`.

The terminal running the API shows every request, including ones from the
website. You won't see those in the browser's Network tab because the Next.js
server makes them, not the browser.

## Requests

| Request | What it does |
| --- | --- |
| `GET /docs` | Swagger |
| `GET /openapi.json` | The API description, for Swagger and other tools |
| `GET /health` | Checks that the API is running |
| `GET /albums` | Published albums, in Cover Flow order |
| `GET /admin/albums` | All albums except those in the bin |
| `POST /admin/albums` | Creates a draft. Only `title` is needed |
| `GET /admin/albums/:id` | One album |
| `PUT /admin/albums/:id` | Saves a draft: `{ revision, album }` |
| `POST /admin/albums/:id/publish` | Publishes the draft, or shows a hidden album again |
| `POST /admin/albums/:id/hide` | Hides a published album |
| `POST /admin/albums/:id/delete` | Moves an album to the bin |
| `POST /admin/albums/:id/restore` | Takes an album out of the bin, but keeps it private |
| `POST /admin/albums/:id/delete-forever` | Permanently deletes an album in the bin, and its uploads |
| `POST /admin/uploads/:kind` | Uploads a `cover`, `portrait` or song (`audio`) |
| `GET /media/:folder/:file` | Gets an uploaded file |
| `GET /admin/bin` | Albums in the bin |
| `GET /admin/layout` | The album order and the album shown first |
| `PUT /admin/layout` | Changes both: `{ order, firstAlbumId }` |

- **Revisions:** publish, hide, delete, restore and delete-forever need
  `{ revision }`. Send the number from the album you last loaded. If the album has changed since then,
  you'll get a `revision_conflict` error instead of overwriting the newer work.
- **Saving:** `PUT` replaces the whole draft, so send every field you want to
  keep. Anything you leave out is cleared.
- **Uploads:** send the file itself as `application/octet-stream`, then add the
  `path` you get back to an album. The API checks what's in the file, not its name
  or type. Size limits are in `../shared/src/upload.ts`.
  - **Images:** JPEG, PNG or WebP, up to 20 MB. They're saved as new WebP files
    without hidden details.
  - **Songs:** MP3, up to 50 MB and any length. Only the audio is saved, so tags
    such as the title, artist and embedded cover are removed. Keep your originals.
- **Deleting forever:** this can't be undone. It also deletes the files in the
  album's draft and published version, unless another album uses them, even one
  in the bin. Files that were replaced earlier or never used aren't deleted.
- **Errors:** these look like `{ error: { code, message, issues } }`. `issues`
  lists the fields to fix, such as `tracks.0.title`.

## Where things are

| File | What's in it |
| --- | --- |
| `../shared/src/album.ts` | Album fields and rules, shared with the website and admin page |
| `src/app.ts` | Requests |
| `src/openapi.ts` | The API description. Update it when you add a request |
| `src/docs.ts` | The Swagger page |
| `src/albums/service.ts` | How drafts, publishing, the bin and album order work |
| `src/albums/repository.ts` | What the API needs from any database |
| `src/albums/sqlite-repository.ts` | The only file that uses SQLite |
| `src/media/service.ts` | Checks and converts uploads |
| `src/media/mp3.ts` | Checks that a file is an MP3 and finds its audio |
| `src/media/store.ts` | Where uploads are saved. S3 would need its own version |
| `src/local-only.ts` | Blocks other websites. Keep it until there's a login |
| `src/seed.ts` | Adds the albums in `seed/demo-albums.json` to an empty database |
| `../frontend/lib/catalog.ts` | Where the website loads its albums |
