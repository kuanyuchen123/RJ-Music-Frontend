import type { PublicAlbum } from "@rj-music/shared";

/** Positions in the album list and in that album's songs. */
export type SongPosition = { albumIndex: number; trackIndex: number };

/** The positions of the songs that can be played. */
export const playableTracks = (album: PublicAlbum) =>
  album.tracks.flatMap((track, index) => (track.audio ? [index] : []));

/**
 * The song the album's Play song button plays: the one chosen in the admin page,
 * or the first with an MP3. Null if none have one.
 */
export function mainSong(album: PublicAlbum) {
  const playable = playableTracks(album);
  const chosen = playable.find(
    (index) => album.tracks[index].id === album.mainTrackId,
  );
  return chosen ?? playable[0] ?? null;
}

/** Starts with the album the site opens on, or the next one that can play. */
export function firstSong(
  albums: PublicAlbum[],
  firstAlbum: number,
): SongPosition | null {
  for (let offset = 0; offset < albums.length; offset++) {
    const albumIndex = (firstAlbum + offset) % albums.length;
    const trackIndex = mainSong(albums[albumIndex]);
    if (trackIndex !== null) return { albumIndex, trackIndex };
  }
  return null;
}
