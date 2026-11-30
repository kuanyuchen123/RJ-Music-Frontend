"use client";

import { PlayIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { CharacterPanel } from "@/components/character-panel";
import { CoverFlow } from "@/components/cover-flow";
import { useI18n } from "@/components/i18n-provider";
import { MvDialog } from "@/components/mv-dialog";
import { useAlbumSelection, usePlayer } from "@/components/music-provider";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { albums, streamUrl } from "@/data/albums";
import { format } from "@/i18n/config";
import { useOnPageHide } from "@/hooks/use-on-page-hide";
import { firstValue } from "@/lib/slider";

export function MusicExperience() {
  const { locale, dict } = useI18n();
  const { active, setActive } = useAlbumSelection();
  const player = usePlayer();
  // Stored as an album number so the song list closes when the album changes.
  const [flippedAlbum, setFlippedAlbum] = useState<number | null>(null);
  const flipped = flippedAlbum === active;
  const [mvOpen, setMvOpen] = useState(false);
  const [characterOpen, setCharacterOpen] = useState(false);
  const album = albums[active];
  const overlayOpen = mvOpen || characterOpen;

  const visit = useOnPageHide(() => {
    setMvOpen(false);
    setCharacterOpen(false);
    setFlippedAlbum(null);
  });

  const select = useCallback(
    (index: number) => {
      setActive(index);
      setFlippedAlbum(null);
    },
    [setActive],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (overlayOpen || event.altKey || event.ctrlKey || event.metaKey) return;
      // Sliders use the arrow keys themselves.
      if (event.target instanceof HTMLInputElement) return;
      // The phone menu isn't part of this page. It holds focus while open.
      if (
        event.target instanceof Element &&
        event.target.closest('[role="dialog"]')
      )
        return;
      if (event.key === "ArrowLeft") select(Math.max(0, active - 1));
      else if (event.key === "ArrowRight")
        select(Math.min(albums.length - 1, active + 1));
      else if (event.key === "Escape") setFlippedAlbum(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, overlayOpen, select]);

  return (
    <>
      <main className="main">
        <h1 className="sr-only">RJ Music AI</h1>
        <section aria-label={dict.music.albums}>
          <CoverFlow
            active={active}
            flipped={flipped}
            playingTrack={
              player.playing && player.albumIndex === active
                ? player.trackIndex
                : null
            }
            onSelect={select}
            onFlip={(next) => setFlippedAlbum(next ? active : null)}
            onPlayTrack={(trackIndex) => player.play(active, trackIndex)}
          />
          <div className="mx-auto w-60">
            <Slider
              variant="scrubber"
              min={0}
              max={albums.length - 1}
              value={[active]}
              onValueChange={(value) => select(firstValue(value))}
              getAriaLabel={() => dict.music.browseAlbums}
              getAriaValueText={(_, value) => albums[value].title}
            />
          </div>
        </section>

        <section className="details" aria-label={dict.music.selectedAlbum}>
          <div aria-live="polite">
            <h2>{album.title}</h2>
            <p>
              {album.genre
                ? format(dict.music.summary, {
                    genre: album.genre[locale],
                    count: album.tracks.length,
                  })
                : format(dict.music.songCount, { count: album.tracks.length })}
            </p>
          </div>
          <div className="actions">
            <Button
              size="touch"
              nativeButton={false}
              render={
                <a
                  href={streamUrl(album)}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
            >
              <PlayIcon data-icon="inline-start" fill="currentColor" />
              {dict.common.streamAlbum}
            </Button>
            <Button
              variant="outline"
              size="touch"
              onClick={() => player.play(active, 0)}
            >
              {dict.music.preview}
            </Button>
            <Button
              variant="outline"
              size="touch"
              onClick={() => {
                player.pause();
                setMvOpen(true);
              }}
            >
              {dict.music.watchMv}
            </Button>
            <Button
              variant="outline"
              size="touch"
              onClick={() => setCharacterOpen(true)}
            >
              {dict.music.character}
            </Button>
          </div>
        </section>
      </main>

      <MvDialog
        key={`mv-${visit}`}
        album={album}
        open={mvOpen}
        onOpenChange={setMvOpen}
      />
      <CharacterPanel
        key={`character-${visit}`}
        album={album}
        open={characterOpen}
        onOpenChange={setCharacterOpen}
      />
    </>
  );
}
