"use client";

import { useEffect, useReducer } from "react";
import { albums } from "@/data/albums";

export const PREVIEW_SECONDS = 30;
const TICK_MS = 250;

type State = {
  albumIndex: number;
  trackIndex: number;
  elapsed: number;
  playing: boolean;
  volume: number;
};

type Action =
  | { type: "play"; albumIndex: number; trackIndex: number }
  | { type: "toggle" }
  | { type: "pause" }
  | { type: "skip"; by: 1 | -1 }
  | { type: "seek"; to: number }
  | { type: "volume"; to: number }
  | { type: "tick" };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "play":
      return {
        ...state,
        albumIndex: action.albumIndex,
        trackIndex: action.trackIndex,
        elapsed: 0,
        playing: true,
      };
    case "toggle":
      return { ...state, playing: !state.playing };
    case "pause":
      return { ...state, playing: false };
    case "skip": {
      const count = albums[state.albumIndex].tracks.length;
      return {
        ...state,
        trackIndex: (state.trackIndex + action.by + count) % count,
        elapsed: 0,
      };
    }
    case "seek":
      return { ...state, elapsed: action.to };
    case "volume":
      return { ...state, volume: action.to };
    case "tick": {
      const elapsed = state.elapsed + TICK_MS / 1000;
      return elapsed >= PREVIEW_SECONDS
        ? { ...state, elapsed: 0, playing: false }
        : { ...state, elapsed };
    }
  }
}

/**
 * Silent stand-in for the audio player: a timer moves the progress bar so the
 * layout can be tried out. Replace the timer with an <audio> element once the
 * 30-second clips exist. Components only use the values returned here.
 */
export function usePreviewPlayer(initialAlbum: number) {
  const [state, dispatch] = useReducer(reducer, {
    albumIndex: initialAlbum,
    trackIndex: 0,
    elapsed: 0,
    playing: false,
    volume: 80,
  });

  useEffect(() => {
    if (!state.playing) return;
    const timer = setInterval(() => dispatch({ type: "tick" }), TICK_MS);
    return () => clearInterval(timer);
  }, [state.playing]);

  return {
    ...state,
    play: (albumIndex: number, trackIndex: number) =>
      dispatch({ type: "play", albumIndex, trackIndex }),
    toggle: () => dispatch({ type: "toggle" }),
    pause: () => dispatch({ type: "pause" }),
    next: () => dispatch({ type: "skip", by: 1 }),
    previous: () => dispatch({ type: "skip", by: -1 }),
    seek: (to: number) => dispatch({ type: "seek", to }),
    setVolume: (to: number) => dispatch({ type: "volume", to }),
  };
}

export type PreviewPlayer = ReturnType<typeof usePreviewPlayer>;
