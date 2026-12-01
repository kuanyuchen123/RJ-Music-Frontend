import { fileURLToPath } from "node:url";

export const port = Number(process.env.API_PORT ?? 4000);

/** Set UPLOADS_PATH to use a different folder. The default isn't in Git. */
export const uploadsPath =
  process.env.UPLOADS_PATH ??
  fileURLToPath(new URL("../data/uploads", import.meta.url));

/** Set DATABASE_PATH to use a different file. The default isn't in Git. */
export const databasePath =
  process.env.DATABASE_PATH ??
  fileURLToPath(new URL("../data/rj-music.sqlite", import.meta.url));
