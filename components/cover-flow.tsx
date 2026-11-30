"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ListMusicIcon, XIcon } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { albums } from "@/data/albums";
import { format } from "@/i18n/config";

const LAST = albums.length - 1;
const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

/** Positions a cover by its distance from the centre. Lengths scale with --cover. */
function coverStyle(distance: number): React.CSSProperties {
  const near = clamp(distance, -1, 1);
  const x = near * 0.74 + (distance - near) * 0.3;
  const z = Math.abs(near) * -0.42;
  return {
    transform: `translate3d(calc(var(--cover) * ${x.toFixed(4)}), 0, calc(var(--cover) * ${z.toFixed(4)})) rotateY(${(near * -58).toFixed(2)}deg)`,
    zIndex: 100 - Math.round(Math.abs(distance) * 10),
  };
}

export function CoverFlow({
  active,
  flipped,
  playingTrack,
  onSelect,
  onFlip,
  onPlayTrack,
}: {
  active: number;
  flipped: boolean;
  /** Track playing from the centred album, or null. */
  playingTrack: number | null;
  onSelect: (index: number) => void;
  onFlip: (flipped: boolean) => void;
  onPlayTrack: (trackIndex: number) => void;
}) {
  const { dict } = useI18n();
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; step: number } | null>(null);
  const didDrag = useRef(false);
  // Fractional position while a finger or mouse is dragging; null at rest.
  const [dragPosition, setDragPosition] = useState<number | null>(null);
  const position = dragPosition ?? active;

  // Sideways trackpad scrolling. React's wheel listener can't preventDefault,
  // which is needed to stop the browser's swipe-back gesture.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let total = 0;
    let lastEvent = 0;
    function onWheel(event: WheelEvent) {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      if (event.timeStamp - lastEvent > 200) total = 0;
      lastEvent = event.timeStamp;
      total += event.deltaX;
      if (Math.abs(total) < 60) return;
      onSelect(clamp(active + Math.sign(total), 0, LAST));
      total = 0;
    }
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [active, onSelect]);

  function endDrag(commit: boolean) {
    drag.current = null;
    if (dragPosition === null) return;
    if (commit) onSelect(Math.round(dragPosition));
    setDragPosition(null);
  }

  return (
    <div
      ref={stageRef}
      className="stage"
      data-dragging={dragPosition !== null}
      onPointerDown={(event) => {
        didDrag.current = false;
        if (event.button !== 0) return;
        const cover = event.currentTarget.querySelector<HTMLElement>(".cover");
        drag.current = {
          x: event.clientX,
          y: event.clientY,
          step: (cover?.offsetWidth ?? 300) * 0.6,
        };
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (!start) return;
        const dx = event.clientX - start.x;
        if (!didDrag.current) {
          const dy = event.clientY - start.y;
          if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
          didDrag.current = true;
          // Capture only once it is a drag, so taps still reach the covers.
          event.currentTarget.setPointerCapture(event.pointerId);
          onFlip(false);
        }
        setDragPosition(clamp(active - dx / start.step, 0, LAST));
      }}
      onPointerUp={() => endDrag(true)}
      onPointerCancel={() => endDrag(false)}
      onPointerLeave={() => {
        if (!didDrag.current) drag.current = null;
      }}
      onClickCapture={(event) => {
        // Keyboard clicks have detail 0 and never follow a drag.
        if (!didDrag.current || event.detail === 0) return;
        didDrag.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      {albums.map((album, index) => {
        const isActive = index === active;
        const isFlipped = isActive && flipped;
        return (
          <div
            key={album.slug}
            className="cover"
            style={coverStyle(index - position)}
          >
            <div className="flipper" data-flipped={isFlipped}>
              <button
                type="button"
                className="cover-front"
                inert={isFlipped}
                tabIndex={isActive ? 0 : -1}
                aria-label={format(
                  isActive ? dict.music.showSongs : dict.music.goToAlbum,
                  { title: album.title },
                )}
                onClick={() => (isActive ? onFlip(true) : onSelect(index))}
              >
                <Image
                  src={album.cover}
                  alt=""
                  width={720}
                  height={720}
                  sizes="(max-width: 700px) 70vw, 440px"
                  loading="eager"
                  draggable={false}
                />
                {isActive && (
                  <span className="cover-hint">
                    <ListMusicIcon className="size-5" />
                  </span>
                )}
              </button>

              {isActive && (
                <div className="cover-back" inert={!isFlipped}>
                  <Button
                    variant="ghost"
                    size="icon-touch"
                    onClick={() => onFlip(false)}
                    aria-label={dict.music.showCover}
                  >
                    <XIcon />
                  </Button>
                  <ol className="no-scrollbar scroll-fade-y">
                    {album.tracks.map((track, trackIndex) => (
                      <li key={track.id}>
                        <button
                          type="button"
                          aria-current={playingTrack === trackIndex}
                          onClick={() => onPlayTrack(trackIndex)}
                        >
                          {track.title}
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
            <div className="reflection" aria-hidden="true">
              <Image
                src={album.cover}
                alt=""
                width={720}
                height={720}
                sizes="(max-width: 700px) 70vw, 440px"
                loading="eager"
                draggable={false}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
