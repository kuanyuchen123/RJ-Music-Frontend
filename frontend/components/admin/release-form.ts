import {
  albumDraftSchema,
  publishableAlbumSchema,
  slugify,
  type AlbumDraft,
  type Track,
} from "@rj-music/shared";
import type { Issue } from "@/lib/admin-api";

/** What's in the form. Empty text boxes are "", but albums use null. */
export type ReleaseForm = {
  title: string;
  slug: string;
  releaseType: "" | NonNullable<AlbumDraft["releaseType"]>;
  releaseDate: string;
  genreEn: string;
  genreZh: string;
  cover: string | null;
  portrait: string | null;
  youtubeMusicUrl: string;
  mvUrl: string;
  mainPreviewTrackId: string | null;
  tracks: Track[];
};

export const emptyForm: ReleaseForm = {
  title: "",
  slug: "",
  releaseType: "",
  releaseDate: "",
  genreEn: "",
  genreZh: "",
  cover: null,
  portrait: null,
  youtubeMusicUrl: "",
  mvUrl: "",
  mainPreviewTrackId: null,
  tracks: [],
};

export const newTrack = (title = ""): Track => ({
  id: crypto.randomUUID(),
  title,
  preview: null,
});

export function toForm(album: AlbumDraft): ReleaseForm {
  return {
    title: album.title,
    slug: album.slug ?? "",
    releaseType: album.releaseType ?? "",
    releaseDate: album.releaseDate ?? "",
    genreEn: album.genre?.en ?? "",
    genreZh: album.genre?.["zh-Hant"] ?? "",
    cover: album.cover,
    portrait: album.portrait,
    youtubeMusicUrl: album.youtubeMusicUrl ?? "",
    mvUrl: album.mvUrl ?? "",
    mainPreviewTrackId: album.mainPreviewTrackId,
    tracks: album.tracks,
  };
}

/**
 * Checks the form with the API's own rules. Gives back either an album that's
 * ready to send, or the fields to fix.
 */
export function checkForm(
  form: ReleaseForm,
  goal: "save" | "publish",
  /** Its web address name is already set and can't change. */
  slugLocked: boolean,
): { album: AlbumDraft } | { issues: Issue[] } {
  const optional = (value: string) => value.trim() || null;
  const genreEn = form.genreEn.trim();
  const genreZh = form.genreZh.trim();
  // If the main preview lost its clip or was removed, go back to the default.
  const hasMainPreview = form.tracks.some(
    (track) => track.id === form.mainPreviewTrackId && track.preview,
  );

  const schema = goal === "publish" ? publishableAlbumSchema : albumDraftSchema;
  const result = schema.safeParse({
    title: form.title,
    slug: optional(form.slug),
    releaseType: form.releaseType || null,
    releaseDate: optional(form.releaseDate),
    genre: genreEn || genreZh ? { en: genreEn, "zh-Hant": genreZh } : null,
    cover: form.cover,
    portrait: form.portrait,
    youtubeMusicUrl: optional(form.youtubeMusicUrl),
    mvUrl: optional(form.mvUrl),
    mainPreviewTrackId: hasMainPreview ? form.mainPreviewTrackId : null,
    tracks: form.tracks,
  });
  const issues: Issue[] = (result.error?.issues ?? []).map(
    ({ path, message }) => ({ path: path.join("."), message }),
  );
  // The API makes this from the title, which doesn't work for Chinese titles.
  if (
    goal === "publish" &&
    !slugLocked &&
    !form.slug.trim() &&
    form.title.trim() &&
    !slugify(form.title)
  )
    issues.push({ path: "slug", message: "Add one using English letters" });

  return result.success && issues.length === 0
    ? { album: result.data }
    : { issues };
}
