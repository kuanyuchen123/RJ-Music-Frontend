"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CharacterPanel } from "@/components/character-panel";
import { useI18n } from "@/components/i18n-provider";
import { useAlbumSelection } from "@/components/music-provider";
import { albums } from "@/data/albums";
import { localePath } from "@/i18n/config";
import { useOnPageHide } from "@/hooks/use-on-page-hide";

export function CharacterGallery() {
  const { locale, dict } = useI18n();
  const router = useRouter();
  const { setActive } = useAlbumSelection();
  // Kept after closing so the panel's content stays put while it animates out.
  const [selected, setSelected] = useState(0);
  const [open, setOpen] = useState(false);
  const visit = useOnPageHide(() => setOpen(false));

  return (
    <>
      <ul className="character-grid">
        {albums.map((album, index) => (
          <li key={album.slug}>
            <button
              type="button"
              className="character-card"
              onClick={() => {
                setSelected(index);
                setOpen(true);
              }}
            >
              <span className="character-portrait">
                <Image
                  src={album.portrait}
                  alt=""
                  width={640}
                  height={800}
                  sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 240px"
                  loading={index < 5 ? "eager" : "lazy"}
                />
              </span>
              <span className="block font-heading font-semibold">
                {album.character?.name[locale] ?? dict.characters.nameSoon}
              </span>
              <span className="block text-sm text-muted-foreground">
                {album.character?.line[locale] ?? album.title}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <CharacterPanel
        key={visit}
        album={albums[selected]}
        open={open}
        onOpenChange={setOpen}
        onViewAlbum={() => {
          setOpen(false);
          setActive(selected);
          router.push(localePath(locale, "/"));
        }}
      />
    </>
  );
}
