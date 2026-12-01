import type { PublicAlbum } from "@rj-music/shared";

/** Positions in the album list and in that album's songs. */
export type SongPosition = { albumIndex: number; trackIndex: number };

/** The positions of the songs that have a preview clip. */
export const playableTracks = (album: PublicAlbum) =>
  album.tracks.flatMap((track, index) => (track.preview ? [index] : []));

/**
 * The song the album's Preview button plays: the one chosen in the admin page,
 * or the first with a clip. Null if there are no clips.
 */
export function mainPreview(album: PublicAlbum) {
  const playable = playableTracks(album);
  const chosen = playable.find(
    (index) => album.tracks[index].id === album.mainPreviewTrackId,
  );
  return chosen ?? playable[0] ?? null;
}

/** Starts with the album the site opens on, or the next one with a clip. */
export function firstPreview(
  albums: PublicAlbum[],
  firstAlbum: number,
): SongPosition | null {
  for (let offset = 0; offset < albums.length; offset++) {
    const albumIndex = (firstAlbum + offset) % albums.length;
    const trackIndex = mainPreview(albums[albumIndex]);
    if (trackIndex !== null) return { albumIndex, trackIndex };
  }
  return null;
}
