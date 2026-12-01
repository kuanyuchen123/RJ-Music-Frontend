import { z } from "zod";

export const releaseTypes = ["album", "ep", "single"] as const;

const text = z.string().trim().max(200);
const requiredText = text.min(1, "Fill this in");

/** A file on this site, such as "/covers/urban-queens.jpg". */
const filePath = z
  .string()
  .max(500)
  .regex(/^\/(?!\/)[\w./-]+$/, "Must be a path on this site, like /covers/name.jpg")
  .refine((value) => !value.includes(".."), "Must not contain ..");

/** An https link to one of the given sites. */
function linkTo(...hosts: string[]) {
  return z
    .string()
    .max(500)
    .refine(
      (value) => {
        try {
          const url = new URL(value);
          return (
            url.protocol === "https:" &&
            hosts.includes(url.hostname) &&
            !url.username &&
            !url.password &&
            !url.port
          );
        } catch {
          return false;
        }
      },
      `Must be an https link to ${hosts.join(" or ")}`,
    );
}

/**
 * The video's ID from a YouTube link, or null if the link isn't to one video,
 * such as a channel or playlist.
 */
export function youtubeVideoId(link: string) {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  const [first, second] = url.pathname.split("/").filter(Boolean);
  let id: string | null | undefined = null;
  if (url.hostname === "youtu.be") id = first;
  else if (["www.youtube.com", "youtube.com"].includes(url.hostname)) {
    if (first === "watch") id = url.searchParams.get("v");
    else if (["embed", "live", "shorts"].includes(first ?? "")) id = second;
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

export const slugSchema = z
  .string()
  .max(100)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers and single hyphens",
  );

/** Makes a slug from a title. Empty if it has no English letters or numbers. */
export function slugify(title: string) {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-+|-+$/g, "");
}

export const trackSchema = z.strictObject({
  /** Any unique ID. Keep it the same when songs are renamed or reordered. */
  id: z.string().min(1).max(100),
  /** As released. Can be empty in a draft. */
  title: text,
  /** Path to a preview clip of up to 30 seconds. */
  preview: filePath.nullable().default(null),
});

const albumFields = z.strictObject({
  /** As released, so it's the same in every language. */
  title: requiredText,
  /** Leave empty to make one from the title. Locked after first publishing. */
  slug: slugSchema.nullable().default(null),
  releaseType: z.enum(releaseTypes).nullable().default(null),
  releaseDate: z.iso.date().nullable().default(null),
  /** Needs both languages, or leave it out. */
  genre: z
    .strictObject({ en: requiredText, "zh-Hant": requiredText })
    .nullable()
    .default(null),
  cover: filePath.nullable().default(null),
  portrait: filePath.nullable().default(null),
  youtubeMusicUrl: linkTo("music.youtube.com").nullable().default(null),
  mvUrl: linkTo("www.youtube.com", "youtube.com", "youtu.be")
    .nullable()
    .default(null),
  /** The song the album's Preview button plays. */
  mainPreviewTrackId: z.string().min(1).max(100).nullable().default(null),
  tracks: z.array(trackSchema).max(100).default([]),
});

/** What can be saved as a draft. Only the title is needed. */
export const albumDraftSchema = albumFields.superRefine((album, context) => {
  // Not part of albumFields, so an older link can't stop the site loading.
  if (album.mvUrl && !youtubeVideoId(album.mvUrl))
    context.addIssue({
      code: "custom",
      path: ["mvUrl"],
      message: "Must be a link to one video, not a channel or playlist",
    });
  const seen = new Set<string>();
  album.tracks.forEach((track, index) => {
    if (seen.has(track.id))
      context.addIssue({
        code: "custom",
        path: ["tracks", index, "id"],
        message: "Each song needs its own ID",
      });
    seen.add(track.id);
  });
});

/** Everything a draft allows, plus what visitors need. */
export const publishableAlbumSchema = albumDraftSchema.superRefine(
  (album, context) => {
    const need = (path: (string | number)[], message: string) =>
      context.addIssue({ code: "custom", path, message });

    if (!album.releaseType) need(["releaseType"], "Choose a release type");
    if (!album.cover) need(["cover"], "Add a cover");
    if (!album.youtubeMusicUrl)
      need(["youtubeMusicUrl"], "Add a YouTube Music link");
    if (album.tracks.length === 0) need(["tracks"], "Add at least one song");
    album.tracks.forEach((track, index) => {
      if (!track.title) need(["tracks", index, "title"], "Add a song title");
    });
    if (
      album.mainPreviewTrackId &&
      !album.tracks.some(
        (track) => track.id === album.mainPreviewTrackId && track.preview,
      )
    )
      need(["mainPreviewTrackId"], "Choose a song that has a preview clip");
  },
);

/** Sent with each change, so an old browser tab can't undo newer work. */
export const revisionSchema = z.strictObject({
  revision: z.number().int().positive(),
});

export const saveDraftSchema = z.strictObject({
  revision: revisionSchema.shape.revision,
  album: albumDraftSchema,
});

export const layoutSchema = z.strictObject({
  /** Every album not in the bin, in Cover Flow order. */
  order: z.array(z.string()),
  /** The album Cover Flow opens on. */
  firstAlbumId: z.string().nullable(),
});

/** An album as the admin page sees it. */
export const adminAlbumSchema = z.object({
  id: z.string(),
  /** Null if the title has no English letters or numbers to make one from. */
  slug: slugSchema.nullable(),
  status: z.enum(["draft", "published", "hidden"]),
  revision: revisionSchema.shape.revision,
  draft: albumDraftSchema,
  /** True when the draft differs from what was last published. */
  hasUnpublishedChanges: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  firstPublishedAt: z.iso.datetime().nullable(),
  /** Set while the album is in the bin. */
  deletedAt: z.iso.datetime().nullable(),
});

/**
 * An album as visitors see it, with everything needed to publish filled in.
 * Unknown fields are dropped, so the API can add one before the website uses it.
 */
export const publicAlbumSchema = albumFields
  .extend({
    id: z.string().min(1),
    slug: slugSchema,
    releaseType: z.enum(releaseTypes),
    cover: albumFields.shape.cover.unwrap().unwrap(),
    youtubeMusicUrl: albumFields.shape.youtubeMusicUrl.unwrap().unwrap(),
    tracks: z.array(trackSchema.strip()).min(1),
  })
  .strip();

/** What the website gets from GET /albums. */
export const publicCatalogSchema = z.object({
  /** In Cover Flow order. */
  albums: z.array(publicAlbumSchema),
  /** The album Cover Flow opens on. Null if none is chosen or it's hidden. */
  firstAlbumId: z.string().nullable(),
});

export type Track = z.output<typeof trackSchema>;
export type AlbumDraft = z.output<typeof albumDraftSchema>;
export type Layout = z.output<typeof layoutSchema>;
export type AdminAlbum = z.output<typeof adminAlbumSchema>;
export type AlbumStatus = AdminAlbum["status"];
export type PublicAlbum = z.output<typeof publicAlbumSchema>;
export type PublicCatalog = z.output<typeof publicCatalogSchema>;
