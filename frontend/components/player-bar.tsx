"use client";

import {
  PauseIcon,
  PlayIcon,
  SkipBackIcon,
  SkipForwardIcon,
  Volume2Icon,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/i18n-provider";
import { useAlbumSelection, useCatalog } from "@/components/music-provider";
import { usePlayer, usePlayerProgress } from "@/components/player-provider";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Spinner } from "@/components/ui/spinner";
import { format } from "@/i18n/config";
import { formatTime } from "@/lib/format-time";
import { firstValue } from "@/lib/slider";

// MP3s are rarely an exact number of seconds. A 3-minute song can be 179.98.
const formatLength = (seconds: number) => formatTime(Math.round(seconds));

/** Hidden if there are no songs to play. */
export function PlayerBar() {
  const { dict } = useI18n();
  const text = dict.player;
  const router = useRouter();
  const { albums } = useCatalog();
  const player = usePlayer();
  const { setActive } = useAlbumSelection();
  if (!player.song) return null;

  const { albumIndex, trackIndex } = player.song;
  const album = albums[albumIndex];
  const track = album.tracks[trackIndex];
  const failed = player.status === "failed";

  return (
    <footer className="player" aria-label={text.label}>
      <ProgressLine />
      <div className="player-inner">
        <button
          type="button"
          className="now-playing"
          onClick={() => {
            setActive(albumIndex);
            router.push("/");
          }}
        >
          <Image src={album.cover} alt="" width={40} height={40} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">
              {track.title}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {failed ? (
                <span role="alert" className="text-destructive">
                  {text.failed}
                </span>
              ) : (
                <>
                  {/* Phones don't have room for the time anywhere else. */}
                  <span className="max-md:hidden">{album.title}</span>
                  <Time className="md:hidden" />
                </>
              )}
            </span>
          </span>
        </button>

        <div className="transport">
          <Button
            variant="ghost"
            size="icon-touch"
            disabled={!player.canSkip}
            onClick={player.previous}
            aria-label={text.previous}
          >
            <SkipBackIcon fill="currentColor" />
          </Button>
          <Button
            variant="ghost"
            size="icon-touch"
            className="relative"
            onClick={player.toggle}
            aria-label={player.active ? text.pause : text.play}
            aria-busy={player.status === "loading"}
          >
            {player.active ? (
              <PauseIcon fill="currentColor" />
            ) : (
              <PlayIcon fill="currentColor" />
            )}
            {/* Around the icon, so it doesn't jump. Quick loads don't show it. */}
            {player.status === "loading" && (
              <span className="absolute inset-0 grid animate-in place-items-center delay-200 fill-mode-both fade-in-0">
                <Spinner
                  className="size-10 stroke-1 text-ring"
                  aria-label={text.loading}
                />
              </span>
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon-touch"
            disabled={!player.canSkip}
            onClick={player.next}
            aria-label={text.next}
          >
            <SkipForwardIcon fill="currentColor" />
          </Button>
        </div>

        <div className="player-extra">
          <Time className="font-heading text-xs" />
          <Volume2Icon className="size-4 shrink-0" aria-hidden="true" />
          <div className="w-20 shrink-0">
            <Slider
              variant="line"
              value={[player.volume]}
              onValueChange={(value) => player.setVolume(firstValue(value))}
              getAriaLabel={() => text.volume}
            />
          </div>
        </div>
      </div>
    </footer>
  );
}

// These two update several times a second, so they're separate from the rest.

/** The progress line doubles as the player's top edge. */
function ProgressLine() {
  const text = useI18n().dict.player;
  const { seek } = usePlayer();
  const { elapsed, duration } = usePlayerProgress();

  return (
    <Slider
      variant="line"
      className="player-progress"
      min={0}
      max={duration || 1}
      step={0.1}
      disabled={!duration}
      value={[Math.min(elapsed, duration)]}
      onValueChange={(value) => seek(firstValue(value))}
      getAriaLabel={() => text.position}
      getAriaValueText={(_, value) =>
        format(text.positionValue, {
          time: formatTime(value),
          total: formatLength(duration),
        })
      }
    />
  );
}

function Time({ className }: { className?: string }) {
  const { elapsed, duration } = usePlayerProgress();

  return (
    <span className={className}>
      <span className="whitespace-nowrap tabular-nums">
        {formatTime(elapsed)} / {duration ? formatLength(duration) : "-:--"}
      </span>
    </span>
  );
}
