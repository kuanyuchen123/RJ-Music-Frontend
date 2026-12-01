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
    const { type, data } = await media.read(`${folder}/${file}`);
    const size = data.byteLength;
    const headers = {
      "content-type": type,
      "accept-ranges": "bytes",
      // Names are never reused, so a file never changes.
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    };

    // Safari only plays audio from servers that can send part of a file.
    const range = /^bytes=(\d*)-(\d*)$/.exec(c.req.header("range") ?? "");
    if (!range || (!range[1] && !range[2]))
      return c.body(new Uint8Array(data), 200, headers);

    const start = range[1]
      ? Number(range[1])
      : Math.max(0, size - Number(range[2]));
    const end =
      range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end)
      return c.body(null, 416, { "content-range": `bytes */${size}` });
    return c.body(new Uint8Array(data.subarray(start, end + 1)), 206, {
      ...headers,
      "content-range": `bytes ${start}-${end}/${size}`,
    });
  });
}
