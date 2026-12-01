"use client";

import type { PublicAlbum } from "@rj-music/shared";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  firstPreview,
  playableTracks,
  type SongPosition,
} from "@/lib/previews";

const START_VOLUME = 80;

type Status = "paused" | "loading" | "playing" | "failed";

type Player = {
  /** What's ready to play. Null if no release has a preview. */
  song: SongPosition | null;
  status: Status;
  /** Also true while it's loading, so the button can stop it. */
  active: boolean;
  /** False if the album has no other previews. */
  canSkip: boolean;
  volume: number;
  play: (albumIndex: number, trackIndex: number) => void;
  pause: () => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  seek: (to: number) => void;
  setVolume: (to: number) => void;
};

type Progress = {
  elapsed: number;
  /** From the MP3 itself. 0 until the browser has read it. */
  duration: number;
};

// Separate contexts: the progress updates several times a second, and only the
// player bar should re-render each time.
const PlayerContext = createContext<Player | null>(null);
const ProgressContext = createContext<Progress | null>(null);

/** Plays the preview clips, and keeps playing between pages. */
export function PlayerProvider({
  albums,
  firstAlbum,
  children,
}: {
  albums: PublicAlbum[];
  /** Position of the release the site opens on. */
  firstAlbum: number;
  children: React.ReactNode;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [first] = useState(() => firstPreview(albums, firstAlbum));
  const [song, setSong] = useState(first);
  const [status, setStatus] = useState<Status>("paused");
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(START_VOLUME);

  // Get the first clip ready so its length shows. Later clips are loaded in
  // play(), because Safari only allows sound that starts during the click.
  useEffect(() => {
    const element = audio.current;
    if (!element || !first || element.hasAttribute("src")) return;
    element.volume = START_VOLUME / 100;
    element.src = albums[first.albumIndex].tracks[first.trackIndex].preview!;
  }, [albums, first]);

  // Next.js hides these pages instead of removing them when you leave. Audio
  // keeps playing while it's hidden, so it has to be stopped.
  useLayoutEffect(() => {
    const element = audio.current;
    return () => element?.pause();
  }, []);

  const start = useCallback((element: HTMLAudioElement) => {
    // Load it again if it failed before.
    if (element.error) element.load();
    setStatus("loading");
    element.play().catch((error: DOMException) => {
      // AbortError means it was paused or changed before it started.
      if (error.name === "AbortError") return;
      // NotAllowedError means the browser wants a click first.
      setStatus(error.name === "NotAllowedError" ? "paused" : "failed");
    });
  }, []);

  const play = useCallback(
    (albumIndex: number, trackIndex: number) => {
      const element = audio.current;
      const preview = albums[albumIndex].tracks[trackIndex].preview;
      if (!element || !preview) return;
      setSong({ albumIndex, trackIndex });
      setElapsed(0);
      if (element.getAttribute("src") === preview) element.currentTime = 0;
      else {
        setDuration(0);
        element.src = preview;
      }
      start(element);
    },
    [albums, start],
  );

  const pause = useCallback(() => audio.current?.pause(), []);

  const toggle = useCallback(() => {
    const element = audio.current;
    if (!element) return;
    if (element.paused || element.error) start(element);
    else element.pause();
  }, [start]);

  // Previous and next move between this album's songs that have previews.
  const playable = useMemo(
    () => (song ? playableTracks(albums[song.albumIndex]) : []),
    [albums, song],
  );
  const skip = useCallback(
    (by: 1 | -1) => {
      if (!song) return;
      const place = playable.indexOf(song.trackIndex);
      const next = (place + by + playable.length) % playable.length;
      play(song.albumIndex, playable[next]);
    },
    [song, playable, play],
  );

  const seek = useCallback((to: number) => {
    if (!audio.current) return;
    audio.current.currentTime = to;
    setElapsed(to);
  }, []);

  const setVolume = useCallback((to: number) => {
    if (audio.current) audio.current.volume = to / 100;
    setVolumeState(to);
  }, []);

  const canSkip = playable.length > 1;
  const player = useMemo<Player>(
    () => ({
      song,
      status,
      active: status === "playing" || status === "loading",
      canSkip,
      volume,
      play,
      pause,
      toggle,
      next: () => skip(1),
      previous: () => skip(-1),
      seek,
      setVolume,
    }),
    [song, status, canSkip, volume, play, pause, toggle, skip, seek, setVolume],
  );
  const progress = useMemo(() => ({ elapsed, duration }), [elapsed, duration]);

  return (
    <PlayerContext value={player}>
      <ProgressContext value={progress}>{children}</ProgressContext>
      {/* No controls, so it's invisible. The player bar controls it. */}
      <audio
        ref={audio}
        // Only reads the length until someone presses play.
        preload="metadata"
        onDurationChange={({ currentTarget: { duration: length } }) =>
          setDuration(Number.isFinite(length) ? length : 0)
        }
        onTimeUpdate={(event) => setElapsed(event.currentTarget.currentTime)}
        onWaiting={(event) => {
          if (!event.currentTarget.paused) setStatus("loading");
        }}
        onPlaying={() => setStatus("playing")}
        onPause={(event) => {
          // Changing songs can send an old pause after the new one has started.
          if (event.currentTarget.paused)
            setStatus((current) => (current === "failed" ? current : "paused"));
        }}
        onEnded={(event) => {
          event.currentTarget.currentTime = 0;
          setStatus("paused");
        }}
        // Don't show an error before anyone has pressed play. Pressing it
        // tries again.
        onError={() =>
          setStatus((current) => (current === "paused" ? current : "failed"))
        }
      />
    </PlayerContext>
  );
}

export function usePlayer() {
  const value = use(PlayerContext);
  if (!value) throw new Error("usePlayer needs PlayerProvider.");
  return value;
}

/** Re-renders several times a second, so only use it in small parts. */
export function usePlayerProgress() {
  const value = use(ProgressContext);
  if (!value) throw new Error("usePlayerProgress needs PlayerProvider.");
  return value;
}
