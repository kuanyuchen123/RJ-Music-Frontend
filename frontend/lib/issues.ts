import type { Issue } from "@/lib/admin-api";

const names: Record<string, string> = {
  title: "Title",
  slug: "Web address name",
  releaseType: "Type",
  releaseDate: "Release date",
  "genre.en": "English genre",
  "genre.zh-Hant": "Chinese genre",
  cover: "Cover",
  portrait: "Portrait",
  youtubeMusicUrl: "YouTube Music link",
  mvUrl: "MV link",
  mainPreviewTrackId: "Main preview",
  tracks: "Songs",
};

/** Turns "album.tracks.0.title" into "Song 1: Add a song title". */
export function describeIssue({ path, message }: Issue) {
  const field = path.replace(/^album\./, "");
  const song = /^tracks\.(\d+)/.exec(field);
  const name = song ? `Song ${Number(song[1]) + 1}` : (names[field] ?? field);
  return `${name}: ${message}`;
}
