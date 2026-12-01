"use client";

import type { PublicAlbum, PublicCatalog } from "@rj-music/shared";
import { createContext, use, useCallback, useMemo, useState } from "react";
import { PlayerProvider } from "@/components/player-provider";

/** EPs are shown with the albums. */
export type ReleaseView = "albums" | "singles";

type CatalogContextValue = {
  /** Every release. Positions elsewhere mean positions in this list. */
  albums: PublicAlbum[];
  /** The positions in each view, in Cover Flow order. */
  views: Record<ReleaseView, number[]>;
  /** Position of the release the site opens on. */
  firstAlbum: number;
};

type AlbumSelection = {
  view: ReleaseView;
  setView: (view: ReleaseView) => void;
  /** Position of the release in the centre. Each view remembers its own. */
  active: number;
  /** Also changes the view if the release is in the other one. */
  setActive: (index: number) => void;
};

// Separate contexts, so choosing another release doesn't re-render parts that
// only need the list.
const CatalogContext = createContext<CatalogContextValue | null>(null);
const AlbumContext = createContext<AlbumSelection | null>(null);

const viewOf = (album: PublicAlbum): ReleaseView =>
  album.releaseType === "single" ? "singles" : "albums";

/**
 * Short lists open in the middle, with covers on both sides. Long ones open on
 * the first release.
 */
function startOf(positions: number[]) {
  const middle = Math.floor((positions.length - 1) / 2);
  return positions[positions.length <= 10 ? middle : 0] ?? 0;
}

function groupByView(albums: PublicAlbum[]) {
  const views: Record<ReleaseView, number[]> = { albums: [], singles: [] };
  albums.forEach((album, index) => views[viewOf(album)].push(index));
  return views;
}

/** Everything the public pages share: releases, the selected one and the player. */
export function MusicProvider({
  catalog: { albums, firstAlbumId },
  children,
}: {
  catalog: PublicCatalog;
  children: React.ReactNode;
}) {
  const views = useMemo(() => groupByView(albums), [albums]);
  const chosen = albums.findIndex((album) => album.id === firstAlbumId);
  const firstAlbum =
    chosen >= 0
      ? chosen
      : startOf(views.albums.length > 0 ? views.albums : views.singles);
  const firstView: ReleaseView = views.singles.includes(firstAlbum)
    ? "singles"
    : "albums";

  const [view, setView] = useState(firstView);
  const [selected, setSelected] = useState({
    albums: startOf(views.albums),
    singles: startOf(views.singles),
    [firstView]: firstAlbum,
  });
  const active = selected[view];

  const setActive = useCallback(
    (index: number) => {
      const next = viewOf(albums[index]);
      setView(next);
      setSelected((current) => ({ ...current, [next]: index }));
    },
    [albums],
  );

  const catalog = useMemo(
    () => ({ albums, views, firstAlbum }),
    [albums, views, firstAlbum],
  );
  const selection = useMemo(
    () => ({ view, setView, active, setActive }),
    [view, active, setActive],
  );

  return (
    <CatalogContext value={catalog}>
      <AlbumContext value={selection}>
        <PlayerProvider albums={albums} firstAlbum={firstAlbum}>
          {children}
        </PlayerProvider>
      </AlbumContext>
    </CatalogContext>
  );
}

export function useCatalog() {
  const value = use(CatalogContext);
  if (!value) throw new Error("useCatalog needs MusicProvider.");
  return value;
}

export function useAlbumSelection() {
  const value = use(AlbumContext);
  if (!value) throw new Error("useAlbumSelection needs MusicProvider.");
  return value;
}
