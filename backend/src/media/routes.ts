import { uploadKindSchema } from "@rj-music/shared";
import { Hono } from "hono";
import { AppError } from "../errors";
import { parse } from "../validation";
import type { MediaService } from "./service";

/** Adds POST /uploads/:kind. The file is the whole request, not a form. */
export function uploadRoutes(media: MediaService) {
  return new Hono().post("/uploads/:kind", async (c) => {
    const kind = parse(uploadKindSchema, c.req.param("kind"));
    // Browsers ask permission before sending this type to another site, unlike
    // an ordinary form upload.
    if (c.req.header("content-type") !== "application/octet-stream")
      throw new AppError(
        415,
        "not_a_file",
        "Send the file as application/octet-stream.",
      );
    const data = new Uint8Array(await c.req.arrayBuffer());
    return c.json(await media.upload(kind, data), 201);
  });
}

/** Adds GET /media/:folder/:file, which only finds uploaded files. */
export function mediaRoutes(media: MediaService) {
  return new Hono().get("/media/:folder/:file", async (c) => {
    const { folder, file } = c.req.param();
    const name = `${folder}/${file}`;
    const { type, size } = await media.find(name);
    const headers = {
      "content-type": type,
      "accept-ranges": "bytes",
      // Names are never reused, so a file never changes.
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    };
    // HEAD requests come here too. They don't need the file, so don't open it.
    const read = (start: number, end: number) =>
      c.req.method === "HEAD" ? null : media.read(name, start, end);

    // Safari only plays audio from servers that can send part of a file.
    const range = /^bytes=(\d*)-(\d*)$/.exec(c.req.header("range") ?? "");
    if (!range || (!range[1] && !range[2]))
      return c.newResponse(read(0, size - 1), 200, {
        ...headers,
        "content-length": String(size),
      });

    const start = range[1]
      ? Number(range[1])
      : Math.max(0, size - Number(range[2]));
    const end =
      range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end)
      return c.body(null, 416, { "content-range": `bytes */${size}` });
    return c.newResponse(read(start, end), 206, {
      ...headers,
      "content-length": String(end - start + 1),
      "content-range": `bytes ${start}-${end}/${size}`,
    });
  });
}
