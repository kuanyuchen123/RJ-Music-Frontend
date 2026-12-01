# Website and admin page

See the [main README](../README.md) for how to run everything. Use the commands
from the main folder.

| Path | What's in it |
| --- | --- |
| `app/(site)/` | The public pages. `(site)` isn't part of the address |
| `app/admin/` | The admin page, and the connection to the API it uses |
| `app/media/` | Serves uploaded files from the API |
| `components/` | Parts of each page. `ui/` has the shadcn components |
| `i18n/dictionaries/` | All the website's text. New text needs both languages |
| `lib/catalog.ts` | Loads the published releases on the server |
| `components/catalog-loader.tsx` | Passes them to `useQuery`, which tries again if the server couldn't load them |
| `components/player-provider.tsx` | Plays the preview clips. `lib/previews.ts` decides which songs can play |
| `components/mv-dialog.tsx` | Plays a release's YouTube video. YouTube isn't contacted until it's opened |
| `lib/admin-queries.ts` | Every admin query and change, except uploads, which are in `components/admin/file-field.tsx` |
| `lib/admin-toast.ts` | Shows how a change went |
| `lib/admin-access.ts` | Decides who can use the admin page. Read its notes before changing it |

## Rules

- **API calls:** in the browser, always use `useQuery` or `useMutation`. Server
  code can't use them, so it calls `fetch` directly.
- **Loading:** always show a loading animation. Wait a moment before showing it,
  so quick loads don't flash. See `components/admin/loading.tsx` and
  `action-button.tsx`.
- **Rendering:** a change to one release should only redraw its own row. Keep
  queries in the smallest part that needs them, and keep the functions passed to
  `ReleaseRow` the same between renders.
- **Messages:** use a toast for how a change went. Only use a box for something
  that needs fixing on the page.
- **Controls:** use shadcn components, not the browser's own.

## Settings

Settings go in `frontend/.env.local`, which isn't in Git:

| Setting | What it does |
| --- | --- |
| `API_URL` | Where the API is. The default is `http://127.0.0.1:4000` |
| `SITE_URL` | The live site's address, used for search engines |
| `ADMIN_ENABLED` | **Don't set this on a live site.** It turns on the admin page, which has no login |
