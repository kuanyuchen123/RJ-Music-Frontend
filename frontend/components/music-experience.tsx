"use client";

import { youtubeVideoId } from "@rj-music/shared";
import { PlayIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CharacterPanel } from "@/components/character-panel";
import { CoverFlow } from "@/components/cover-flow";
import { useI18n } from "@/components/i18n-provider";
import { MvDialog } from "@/components/mv-dialog";
import { useAlbumSelection, useCatalog } from "@/components/music-provider";
import { usePlayer } from "@/components/player-provider";
import { ReleaseToggle } from "@/components/release-toggle";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { format } from "@/i18n/config";
import { useOnPageHide } from "@/hooks/use-on-page-hide";
import { mainPreview } from "@/lib/previews";
import { firstValue } from "@/lib/slider";

export function MusicExperience() {
  const { locale, dict } = useI18n();
  const { albums, views } = useCatalog();
  const { view, active, setActive } = useAlbumSelection();
  const positions = views[view];
  const shown = useMemo(
    () => positions.map((index) => albums[index]),
    [albums, positions],
  );
  // Cover Flow and the slider use positions in this view, not the full list.
  const place = positions.indexOf(active);
  const player = usePlayer();
  // Stored as an album number so the song list closes when the album changes.
  const [flippedAlbum, setFlippedAlbum] = useState<number | null>(null);
  const flipped = flippedAlbum === active;
  const [mvOpen, setMvOpen] = useState(false);
  const [characterOpen, setCharacterOpen] = useState(false);
  const album = albums[active];
  const preview = mainPreview(album);
  const hasMv = album.mvUrl !== null && youtubeVideoId(album.mvUrl) !== null;
  const isSingle = view === "singles";
  const overlayOpen = mvOpen || characterOpen;

  const visit = useOnPageHide(() => {
    setMvOpen(false);
    setCharacterOpen(false);
    setFlippedAlbum(null);
  });

  const select = useCallback(
    (next: number) => {
      setActive(positions[next]);
      setFlippedAlbum(null);
    },
    [positions, setActive],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (overlayOpen || event.altKey || event.ctrlKey || event.metaKey) return;
      // Sliders use the arrow keys themselves.
      if (event.target instanceof HTMLInputElement) return;
      // So does the Albums | Singles switch.
      if (
        event.target instanceof Element &&
        event.target.closest('[data-slot="toggle-group"]')
      )
        return;
      // The phone menu isn't part of this page. It holds focus while open.
      if (
        event.target instanceof Element &&
        event.target.closest('[role="dialog"]')
      )
        return;
      if (event.key === "ArrowLeft") select(Math.max(0, place - 1));
      else if (event.key === "ArrowRight")
        select(Math.min(positions.length - 1, place + 1));
      else if (event.key === "Escape") setFlippedAlbum(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [place, positions.length, overlayOpen, select]);

  return (
    <>
      <main className="main">
        <h1 className="sr-only">RJ Music AI</h1>
        <section aria-label={isSingle ? dict.music.singles : dict.music.albums}>
          <ReleaseToggle />
          {/* The key stops covers flying across the screen between views. */}
          <CoverFlow
            key={view}
            albums={shown}
            active={place}
            flipped={flipped}
            playingTrack={
              player.active && player.song?.albumIndex === active
                ? player.song.trackIndex
                : null
            }
            onSelect={select}
            onFlip={(next) => setFlippedAlbum(next ? active : null)}
            onPlayTrack={(trackIndex) => player.play(active, trackIndex)}
          />
          {shown.length > 2 && (
            <div className="mx-auto w-60">
              <Slider
                key={view}
                variant="scrubber"
                min={0}
                max={shown.length - 1}
                value={[place]}
                onValueChange={(value) => select(firstValue(value))}
                getAriaLabel={() =>
                  isSingle ? dict.music.browseSingles : dict.music.browseAlbums
                }
                getAriaValueText={(_, value) => shown[value].title}
              />
            </div>
          )}
        </section>

        <section className="details" aria-label={dict.music.selectedAlbum}>
          <div aria-live="polite">
            <h2>{album.title}</h2>
            <p>
              {album.genre
                ? format(
                    isSingle ? dict.music.singleSummary : dict.music.summary,
                    {
                      genre: album.genre[locale],
                      count: album.tracks.length,
                    },
                  )
                : isSingle
                  ? dict.music.single
                  : format(dict.music.songCount, {
                      count: album.tracks.length,
                    })}
            </p>
          </div>
          <div className="actions">
            <Button
              size="touch"
              nativeButton={false}
              render={
                <a
                  href={album.youtubeMusicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
            >
              <PlayIcon data-icon="inline-start" fill="currentColor" />
              {isSingle ? dict.common.listen : dict.common.streamAlbum}
            </Button>
            {preview !== null && (
              <Button
                variant="outline"
                size="touch"
                onClick={() => player.play(active, preview)}
              >
                {dict.music.preview}
              </Button>
            )}
            {hasMv && (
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
            )}
            {/* Characters belong to albums. */}
            {!isSingle && (
              <Button
                variant="outline"
                size="touch"
                onClick={() => setCharacterOpen(true)}
              >
                {dict.music.character}
              </Button>
            )}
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
