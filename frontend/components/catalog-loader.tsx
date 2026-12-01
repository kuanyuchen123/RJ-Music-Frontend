"use client";

import { publicCatalogSchema, type PublicCatalog } from "@rj-music/shared";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/components/i18n-provider";
import { MusicProvider } from "@/components/music-provider";
import { PlayerBar } from "@/components/player-bar";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

async function fetchCatalog() {
  const response = await fetch("/api/catalog");
  // Read errors too, or the browser keeps the request open.
  const body = await response.json();
  if (!response.ok) throw new Error(`The site returned ${response.status}.`);
  return publicCatalogSchema.parse(body);
}

/**
 * Starts with the releases the server loaded. The browser only loads them
 * itself if the server couldn't. Everything inside can rely on there being at
 * least one release.
 */
export function CatalogLoader({
  initialCatalog,
  children,
}: {
  /** Null if the server couldn't load it. */
  initialCatalog: PublicCatalog | null;
  children: React.ReactNode;
}) {
  const text = useI18n().dict.catalog;
  const {
    data: catalog,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["catalog"],
    queryFn: fetchCatalog,
    initialData: initialCatalog ?? undefined,
    // Refresh the page to see new releases. Changing the list while someone is
    // listening would stop the music.
    staleTime: Infinity,
  });

  if (!catalog)
    return isFetching ? (
      <CatalogLoading />
    ) : (
      <main className="page">
        <h1>{text.unavailableTitle}</h1>
        <p className="page-intro">{text.unavailableText}</p>
        <Button
          size="touch"
          className="mt-6 max-md:px-5"
          onClick={() => void refetch()}
        >
          {text.retry}
        </Button>
      </main>
    );

  if (catalog.albums.length === 0)
    return (
      <main className="page">
        <h1>{text.emptyTitle}</h1>
        <p className="page-intro">{text.emptyText}</p>
      </main>
    );

  // The player and selected release are stored as positions in these lists. If
  // the lists or a release's type change, start again so they can't point at
  // something that's gone.
  const listKey = JSON.stringify(
    catalog.albums.map(({ id, releaseType, tracks }) => [
      id,
      releaseType,
      ...tracks.map((track) => track.id),
    ]),
  );
  return (
    <MusicProvider key={listKey} catalog={catalog}>
      {children}
      <PlayerBar />
    </MusicProvider>
  );
}

export function CatalogLoading() {
  const { dict } = useI18n();
  return (
    <main className="grid flex-1 place-items-center">
      <Spinner
        className="size-8 text-primary"
        aria-label={dict.catalog.loading}
      />
    </main>
  );
}
