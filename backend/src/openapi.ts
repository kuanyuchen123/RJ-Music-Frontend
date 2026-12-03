import {
  adminAlbumSchema,
  albumDraftSchema,
  layoutSchema,
  publicCatalogSchema,
  revisionSchema,
  saveDraftSchema,
  uploadKinds,
  uploadResultSchema,
} from "@rj-music/shared";
import { z } from "zod";

/**
 * Describes the API for Swagger. Fields come from the same Zod rules the API
 * uses. Routes are listed by hand, and a test fails if one is missing here.
 */

const albumListSchema = z.object({ albums: z.array(adminAlbumSchema) });
const healthSchema = z.object({ ok: z.literal(true) });
const errorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    /** Only sent when there are fields to fix. */
    issues: z
      .array(z.object({ path: z.string(), message: z.string() }))
      .optional(),
  }),
});

// Requests use "input", where fields with a default can be left out.
// Responses use "output", where they're always there.
const schemas = {
  NewAlbum: [albumDraftSchema, "input"],
  SaveDraft: [saveDraftSchema, "input"],
  Revision: [revisionSchema, "input"],
  Layout: [layoutSchema, "input"],
  Album: [adminAlbumSchema, "output"],
  AlbumList: [albumListSchema, "output"],
  Catalog: [publicCatalogSchema, "output"],
  Health: [healthSchema, "output"],
  Upload: [uploadResultSchema, "output"],
  Error: [errorSchema, "output"],
} as const;
type SchemaName = keyof typeof schemas;

const errors = {
  400: "The request isn't valid JSON",
  403: "The request came from another website",
  404: "There's no album with that ID",
  409: "The album changed somewhere else, or this action isn't allowed now",
  413: "The request is too large. The limit is 1 MB, or 20 MB for uploads",
  415: "The request is the wrong type",
  422: "Some fields need fixing. See `issues`",
} as const;
type ErrorStatus = keyof typeof errors;

const json = (name: SchemaName, example?: unknown) => ({
  "application/json": {
    schema: { $ref: `#/components/schemas/${name}` },
    ...(example === undefined ? {} : { example }),
  },
});

function operation(
  tag: "Website" | "Admin",
  summary: string,
  options: {
    returns: SchemaName;
    status?: 200 | 201;
    body?: [SchemaName, example: unknown];
    errors?: ErrorStatus[];
    description?: string;
  },
) {
  const { returns, status = 200, body, description } = options;
  const statuses: ErrorStatus[] = [
    403,
    ...(body ? ([400, 413, 415, 422] as const) : []),
    ...(options.errors ?? []),
  ];
  return {
    tags: [tag],
    summary,
    ...(description ? { description } : {}),
    ...(body
      ? { requestBody: { required: true, content: json(body[0], body[1]) } }
      : {}),
    responses: {
      [status]: { description: "Success", content: json(returns) },
      ...Object.fromEntries(
        statuses.map((code) => [
          code,
          { description: errors[code], content: json("Error") },
        ]),
      ),
    },
  };
}

const albumId = [
  { name: "id", in: "path", required: true, schema: { type: "string" } },
];

const action = (summary: string, description?: string) => ({
  parameters: albumId,
  post: operation("Admin", summary, {
    description,
    body: ["Revision", { revision: 1 }],
    returns: "Album",
    errors: [404, 409],
  }),
});

export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "RJ Music API",
    version: "0.1.0",
    description: [
      "**This page uses your real database.** “Try it out” makes real changes.",
      "",
      "- **Local only:** there's no login yet, so don't put this online.",
      "- **Revisions:** send the `revision` from the album you last loaded. If it has changed since then, you'll get a `revision_conflict` error.",
      "- **Saving a draft:** this replaces the whole draft. Anything you leave out is cleared.",
      "- **Publishing:** this has more rules than the fields show. An album needs a release type, a cover, a YouTube Music link and at least one song, and every song needs a title.",
    ].join("\n"),
  },
  servers: [{ url: "/" }],
  tags: [
    { name: "Website", description: "What the website uses" },
    { name: "Admin", description: "For managing albums" },
  ],
  paths: {
    "/health": {
      get: operation("Website", "Check that the API is running", {
        returns: "Health",
      }),
    },
    "/albums": {
      get: operation("Website", "Get published albums in Cover Flow order", {
        returns: "Catalog",
      }),
    },
    "/admin/albums": {
      get: operation("Admin", "List all albums except those in the bin", {
        returns: "AlbumList",
      }),
      post: operation("Admin", "Create a draft", {
        description: "Only the title is needed. Visitors can't see drafts.",
        body: ["NewAlbum", { title: "My New Album" }],
        returns: "Album",
        status: 201,
        errors: [409],
      }),
    },
    "/admin/albums/{id}": {
      parameters: albumId,
      get: operation("Admin", "Get one album", {
        returns: "Album",
        errors: [404],
      }),
      put: operation("Admin", "Save a draft", {
        description:
          "Replaces the whole draft. Visitors won't see the changes until you publish it.",
        body: [
          "SaveDraft",
          {
            revision: 1,
            album: {
              title: "My New Single",
              releaseType: "single",
              genre: { en: "Pop", "zh-Hant": "流行" },
              cover: "/covers/urban-queens.jpg",
              youtubeMusicUrl: "https://music.youtube.com/playlist?list=...",
              tracks: [{ id: "song-1", title: "My New Single" }],
            },
          },
        ],
        returns: "Album",
        errors: [404, 409],
      }),
    },
    "/admin/albums/{id}/publish": action(
      "Publish an album",
      "Shows the current draft to visitors. This also shows a hidden album again.",
    ),
    "/admin/albums/{id}/hide": action("Hide a published album"),
    "/admin/albums/{id}/delete": action("Move an album to the bin"),
    "/admin/albums/{id}/restore": action(
      "Take an album out of the bin",
      "It stays private until you publish it.",
    ),
    "/admin/albums/{id}/delete-forever": action(
      "Permanently delete an album in the bin",
      "**This can't be undone.** Also deletes its uploaded files, unless another album uses them. Returns the album as it was.",
    ),
    "/admin/uploads/{kind}": {
      parameters: [
        {
          name: "kind",
          in: "path",
          required: true,
          schema: { type: "string", enum: uploadKinds },
        },
      ],
      post: {
        ...operation("Admin", "Upload a cover, portrait or song", {
          description:
            "Images can be JPEG, PNG or WebP, up to 20 MB. Songs (`audio`) must be MP3s, up to 50 MB. Add the `path` you get back to an album, or it won't be used.",
          returns: "Upload",
          status: 201,
          errors: [413, 415, 422],
        }),
        requestBody: {
          required: true,
          content: { "application/octet-stream": {} },
        },
      },
    },
    "/media/{folder}/{file}": {
      parameters: ["folder", "file"].map((name) => ({
        name,
        in: "path",
        required: true,
        schema: { type: "string" },
      })),
      get: {
        tags: ["Website"],
        summary: "Get an uploaded file",
        responses: {
          200: {
            description: "The file",
            content: { "image/webp": {}, "audio/mpeg": {} },
          },
          206: { description: "The part of the file that was asked for" },
          403: { description: errors[403], content: json("Error") },
          404: { description: "File not found", content: json("Error") },
          416: { description: "That part of the file doesn't exist" },
        },
      },
    },
    "/admin/bin": {
      get: operation("Admin", "List albums in the bin", {
        returns: "AlbumList",
      }),
    },
    "/admin/layout": {
      get: operation("Admin", "Get the album order and the one shown first", {
        returns: "Layout",
      }),
      put: operation("Admin", "Change the album order and the one shown first", {
        description:
          "`order` must include every album that isn't in the bin. Get the current order first.",
        body: ["Layout", { order: ["album-id"], firstAlbumId: null }],
        returns: "Layout",
        errors: [409],
      }),
    },
  },
  components: {
    schemas: Object.fromEntries(
      Object.entries(schemas).map(([name, [schema, io]]) => {
        // OpenAPI 3.1 uses this version of JSON Schema.
        const target = "draft-2020-12";
        return [name, z.toJSONSchema(schema, { target, io })];
      }),
    ),
  },
};
