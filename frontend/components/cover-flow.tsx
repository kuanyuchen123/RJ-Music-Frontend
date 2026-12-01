"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { PublicAlbum } from "@rj-music/shared";
import { ListMusicIcon, PlayIcon, XIcon } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { format } from "@/i18n/config";

// Covers further from the centre than this aren't drawn. Enough to fill a very
// wide screen, without drawing every single.
const DRAWN_EACH_SIDE = 14;
// Of those, load these straight away. The rest load as they get closer.
const LOADED_EACH_SIDE = 7;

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
  albums,
  active,
  flipped,
  playingTrack,
  onSelect,
  onFlip,
  onPlayTrack,
}: {
  /** The releases to show. Positions here are positions in this list. */
  albums: PublicAlbum[];
  active: number;
  flipped: boolean;
  /** Track playing from the centred album, or null. */
  playingTrack: number | null;
  onSelect: (index: number) => void;
  onFlip: (flipped: boolean) => void;
  onPlayTrack: (trackIndex: number) => void;
}) {
  const { dict } = useI18n();
  const last = albums.length - 1;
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
      onSelect(clamp(active + Math.sign(total), 0, last));
      total = 0;
    }
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [active, last, onSelect]);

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
        setDragPosition(clamp(active - dx / start.step, 0, last));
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
        const distance = Math.abs(index - position);
        if (distance > DRAWN_EACH_SIDE) return null;
        const isActive = index === active;
        const isFlipped = isActive && flipped;
        // With one song there's no list to show, so the cover plays it instead,
        // if it has a preview.
        const hasSongList = album.tracks.length > 1;
        const canPlay = !hasSongList && album.tracks[0].preview !== null;
        const doesNothing = isActive && !hasSongList && !canPlay;
        const loading = distance <= LOADED_EACH_SIDE ? "eager" : "lazy";
        return (
          <div
            key={album.id}
            className="cover"
            style={coverStyle(index - position)}
          >
            <div className="flipper" data-flipped={isFlipped}>
              <button
                type="button"
                className="cover-front"
                inert={isFlipped}
                tabIndex={isActive ? 0 : -1}
                // Not `disabled`, which would stop swipes that start here.
                aria-disabled={doesNothing}
                aria-label={
                  doesNothing
                    ? album.title
                    : format(
                        !isActive
                          ? dict.music.goToAlbum
                          : hasSongList
                            ? dict.music.showSongs
                            : dict.music.playSong,
                        { title: album.title },
                      )
                }
                onClick={() => {
                  if (!isActive) onSelect(index);
                  else if (hasSongList) onFlip(true);
                  else if (canPlay) onPlayTrack(0);
                }}
              >
                <Image
                  src={album.cover}
                  alt=""
                  width={720}
                  height={720}
                  sizes="(max-width: 700px) 70vw, 440px"
                  loading={loading}
                  draggable={false}
                />
                {isActive && !doesNothing && (
                  <span className="cover-hint">
                    {hasSongList ? (
                      <ListMusicIcon className="size-5" />
                    ) : (
                      <PlayIcon className="size-5" fill="currentColor" />
                    )}
                  </span>
                )}
              </button>

              {isActive && hasSongList && (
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
                        {track.preview ? (
                          <button
                            type="button"
                            className="song"
                            aria-current={playingTrack === trackIndex}
                            aria-label={format(dict.music.playSong, {
                              title: track.title,
                            })}
                            onClick={() => onPlayTrack(trackIndex)}
                          >
                            <span>{track.title}</span>
                            <PlayIcon fill="currentColor" aria-hidden="true" />
                          </button>
                        ) : (
                          <span className="song">{track.title}</span>
                        )}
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
                loading={loading}
                draggable={false}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
