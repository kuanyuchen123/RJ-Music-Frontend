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
import { useAlbumSelection, usePlayer } from "@/components/music-provider";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { albums } from "@/data/albums";
import { PREVIEW_SECONDS } from "@/hooks/use-preview-player";
import { format, localePath } from "@/i18n/config";
import { firstValue } from "@/lib/slider";

function formatTime(seconds: number) {
  return `0:${String(Math.floor(seconds)).padStart(2, "0")}`;
}

export function PlayerBar() {
  const { locale, dict } = useI18n();
  const text = dict.player;
  const router = useRouter();
  const player = usePlayer();
  const { setActive } = useAlbumSelection();
  const album = albums[player.albumIndex];
  const track = album.tracks[player.trackIndex];

  return (
    <footer className="player" aria-label={text.label}>
      {/* The progress line doubles as the player's top edge. */}
      <Slider
        variant="line"
        className="player-progress"
        min={0}
        max={PREVIEW_SECONDS}
        value={[Math.floor(player.elapsed)]}
        onValueChange={(value) =>
          player.seek(Math.min(firstValue(value), PREVIEW_SECONDS - 1))
        }
        getAriaLabel={() => text.position}
        getAriaValueText={(_, value) =>
          format(text.positionValue, {
            time: formatTime(value),
            total: formatTime(PREVIEW_SECONDS),
          })
        }
      />
      <div className="player-inner">
        <button
          type="button"
          className="now-playing"
          onClick={() => {
            setActive(player.albumIndex);
            router.push(localePath(locale, "/"));
          }}
        >
          <Image src={album.cover} alt="" width={40} height={40} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">
              {track.title}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {album.title}
            </span>
          </span>
        </button>

        <div className="transport">
          <Button
            variant="ghost"
            size="icon-touch"
            onClick={player.previous}
            aria-label={text.previous}
          >
            <SkipBackIcon fill="currentColor" />
          </Button>
          <Button
            variant="ghost"
            size="icon-touch"
            onClick={player.toggle}
            aria-label={player.playing ? text.pause : text.play}
          >
            {player.playing ? (
              <PauseIcon fill="currentColor" />
            ) : (
              <PlayIcon fill="currentColor" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon-touch"
            onClick={player.next}
            aria-label={text.next}
          >
            <SkipForwardIcon fill="currentColor" />
          </Button>
        </div>

        <div className="player-extra">
          <span className="font-heading text-xs whitespace-nowrap tabular-nums">
            {formatTime(player.elapsed)} / {formatTime(PREVIEW_SECONDS)}
          </span>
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
