"use client";

import { createContext, use, useMemo, useState } from "react";
import {
  usePreviewPlayer,
  type PreviewPlayer,
} from "@/hooks/use-preview-player";

// Starts mid-list so there are covers on both sides.
const INITIAL_ALBUM = 4;

type AlbumSelection = {
  active: number;
  setActive: (index: number) => void;
};

// Separate contexts: the player updates several times a second, and pages that
// only need the selected album shouldn't re-render each time.
const AlbumContext = createContext<AlbumSelection | null>(null);
const PlayerContext = createContext<PreviewPlayer | null>(null);

/** Lives in the root layout so previews keep playing between pages. */
export function MusicProvider({ children }: { children: React.ReactNode }) {
  const [active, setActive] = useState(INITIAL_ALBUM);
  const player = usePreviewPlayer(INITIAL_ALBUM);
  const selection = useMemo(() => ({ active, setActive }), [active]);

  return (
    <AlbumContext value={selection}>
      <PlayerContext value={player}>{children}</PlayerContext>
    </AlbumContext>
  );
}

export function useAlbumSelection() {
  const value = use(AlbumContext);
  if (!value) throw new Error("useAlbumSelection needs MusicProvider.");
  return value;
}

export function usePlayer() {
  const value = use(PlayerContext);
  if (!value) throw new Error("usePlayer needs MusicProvider.");
  return value;
}
