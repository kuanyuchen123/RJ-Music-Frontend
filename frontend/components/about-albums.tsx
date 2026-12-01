"use client";

import Image from "next/image";
import { useI18n } from "@/components/i18n-provider";
import { useCatalog } from "@/components/music-provider";
import { format } from "@/i18n/config";

const PORTRAITS = 4;

export function AboutIntro() {
  const { dict } = useI18n();
  const { albums, views } = useCatalog();
  const songs = albums.reduce((sum, album) => sum + album.tracks.length, 0);

  return (
    <p className="page-intro">
      {format(dict.about.intro, { albums: views.albums.length, songs })}
    </p>
  );
}

/** The album Cover Flow opens on and the ones after it. */
export function AboutPortraits() {
  const { albums, views, firstAlbum } = useCatalog();
  const start = Math.max(0, views.albums.indexOf(firstAlbum));
  const featured = [
    ...views.albums.slice(start),
    ...views.albums.slice(0, start),
  ]
    .slice(0, PORTRAITS)
    .map((index) => albums[index]);

  return (
    <div className="about-portraits" aria-hidden="true">
      {featured.map((album) => (
        <Image
          key={album.id}
          src={album.portrait ?? album.cover}
          alt=""
          width={640}
          height={800}
          sizes="(max-width: 767px) 50vw, 280px"
          className="aspect-4/5 object-cover"
        />
      ))}
    </div>
  );
}
