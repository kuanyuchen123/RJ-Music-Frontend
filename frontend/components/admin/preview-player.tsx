"use client";

import { PauseIcon, PlayIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Slider } from "@/components/ui/slider";
import { Spinner } from "@/components/ui/spinner";
import { formatTime } from "@/lib/format-time";
import { firstValue } from "@/lib/slider";

/** Plays an uploaded preview. Give it a new key when the file changes. */
export function PreviewPlayer({ src, label }: { src: string; label: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);

  // Next.js hides recent pages instead of removing them, so stop playing.
  useLayoutEffect(() => {
    const element = audio.current;
    return () => element?.pause();
  }, []);

  function toggle() {
    const element = audio.current;
    if (!element) return;
    if (playing) return element.pause();
    setFailed(false);
    // Pausing before it starts also rejects, which isn't a problem.
    element.play().catch((error) => {
      if (error.name !== "AbortError") setFailed(true);
    });
  }

  return (
    <>
      <div className="flex w-full max-w-sm items-center gap-3">
        <audio
          ref={audio}
          src={src}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => {
            setPlaying(false);
            setWaiting(false);
          }}
          onWaiting={() => setWaiting(true)}
          onPlaying={() => setWaiting(false)}
          onError={() => setFailed(true)}
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          onLoadedMetadata={(event) =>
            // A 30-second clip can be slightly under, such as 29.98.
            setLength(Math.round(event.currentTarget.duration))
          }
        />
        <Button
          variant="secondary"
          size="icon-touch"
          onClick={toggle}
          aria-label={`${playing ? "Pause" : "Play"} ${label}`}
        >
          {waiting ? <Spinner /> : playing ? <PauseIcon /> : <PlayIcon />}
        </Button>
        <Slider
          value={[Math.min(time, length)]}
          max={length || 1}
          step={0.1}
          disabled={!length}
          className="flex-1"
          onValueChange={(value) => {
            const next = firstValue(value);
            setTime(next);
            if (audio.current) audio.current.currentTime = next;
          }}
          getAriaLabel={() => `Position in ${label}`}
          getAriaValueText={(_, value) =>
            `${formatTime(value)} of ${formatTime(length)}`
          }
        />
        <span className="text-sm text-muted-foreground tabular-nums">
          {formatTime(time)} / {formatTime(length)}
        </span>
      </div>
      <FieldError>{failed && "This preview couldn't be played."}</FieldError>
    </>
  );
}
