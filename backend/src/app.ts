import {
  albumDraftSchema,
  layoutSchema,
  maxUploadMegabytes,
  revisionSchema,
  saveDraftSchema,
  uploadKinds,
} from "@rj-music/shared";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { logger } from "hono/logger";
import type { AlbumService } from "./albums/service";
import { docs } from "./docs";
import { AppError } from "./errors";
import { localOnly } from "./local-only";
import { mediaRoutes, uploadRoutes } from "./media/routes";
import type { MediaService } from "./media/service";
import { parse } from "./validation";

async function readJson(c: Context): Promise<unknown> {
  const type = c.req.header("content-type")?.split(";")[0]?.trim();
  if (type?.toLowerCase() !== "application/json")
    throw new AppError(415, "not_json", "Send the request as JSON.");
  try {
    return await c.req.json();
  } catch {
    throw new AppError(400, "bad_json", "The request isn't valid JSON.");
  }
}

/** The API without a server, so it can be tested directly or run on Lambda. */
export function createApp(
  albums: AlbumService,
  media: MediaService,
  { logRequests = false } = {},
) {
  const app = new Hono();
  if (logRequests) app.use(logger());

  // There's no login yet. Don't remove this until there is.
  app.use(localOnly);
  const limit = (megabytes: number) =>
    bodyLimit({
      maxSize: megabytes * 1024 * 1024,
      onError: () => {
        throw new AppError(
          413,
          "too_large",
          `The limit is ${megabytes} MB.`,
        );
      },
    });
  const requestLimit = limit(1);
  const uploadLimits = new Map(
    uploadKinds.map((kind) => [
      `/admin/uploads/${kind}`,
      limit(maxUploadMegabytes[kind]),
    ]),
  );
  app.use((c, next) =>
    (uploadLimits.get(c.req.path) ?? requestLimit)(c, next),
  );

  app.onError((error, c) => {
    if (error instanceof AppError) {
      const { code, message, issues } = error;
      // The rest of the request is never read, so the server soon closes this
      // connection. Without this, the website's next request could reuse it
      // and fail.
      if (error.status === 413) c.header("connection", "close");
      return c.json({ error: { code, message, issues } }, error.status);
    }
    console.error(error);
    return c.json(
      { error: { code: "internal", message: "Something went wrong." } },
      500,
    );
  });
  app.notFound((c) =>
    c.json({ error: { code: "not_found", message: "Not found." } }, 404),
  );

  app.get("/health", (c) => c.json({ ok: true }));

  // For the website.
  app.get("/albums", async (c) => c.json(await albums.listPublic()));

  // For the admin page.
  const admin = new Hono();

  admin.get("/albums", async (c) =>
    c.json({ albums: await albums.listAdmin() }),
  );
  admin.post("/albums", async (c) => {
    const draft = parse(albumDraftSchema, await readJson(c));
    return c.json(await albums.create(draft), 201);
  });
  admin.get("/albums/:id", async (c) =>
    c.json(await albums.get(c.req.param("id"))),
  );
  admin.put("/albums/:id", async (c) => {
    const { revision, album } = parse(saveDraftSchema, await readJson(c));
    return c.json(await albums.saveDraft(c.req.param("id"), revision, album));
  });

  const actions = {
    publish: (id: string, revision: number) => albums.publish(id, revision),
    hide: (id: string, revision: number) => albums.hide(id, revision),
    delete: (id: string, revision: number) => albums.moveToBin(id, revision),
    restore: (id: string, revision: number) => albums.restore(id, revision),
    "delete-forever": async (id: string, revision: number) => {
      const { album, unusedFiles } = await albums.deleteForever(id, revision);
      await media.remove(unusedFiles);
      return album;
    },
  };
  for (const [name, run] of Object.entries(actions)) {
    admin.post(`/albums/:id/${name}`, async (c) => {
      const { revision } = parse(revisionSchema, await readJson(c));
      return c.json(await run(c.req.param("id"), revision));
    });
  }

  admin.get("/bin", async (c) => c.json({ albums: await albums.listBin() }));
  admin.get("/layout", async (c) => c.json(await albums.getLayout()));
  admin.put("/layout", async (c) => {
    const layout = parse(layoutSchema, await readJson(c));
    return c.json(await albums.saveLayout(layout));
  });

  admin.route("/", uploadRoutes(media));

  app.route("/admin", admin);
  app.route("/", mediaRoutes(media));
  app.route("/", docs);
  return app;
}
