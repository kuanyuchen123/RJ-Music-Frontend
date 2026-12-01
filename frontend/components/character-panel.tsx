"use client";

import type { PublicAlbum } from "@rj-music/shared";
import { PlayIcon } from "lucide-react";
import Image from "next/image";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { format } from "@/i18n/config";
import { useMediaQuery } from "@/hooks/use-media-query";

function Profile({
  album,
  onViewAlbum,
}: {
  album: PublicAlbum;
  onViewAlbum?: () => void;
}) {
  const { dict } = useI18n();
  const text = dict.characters;
  const details = [
    { id: "story", label: text.story, content: text.storyPlaceholder },
    { id: "world", label: text.world, content: text.worldPlaceholder },
    { id: "song", label: text.song, content: text.songPlaceholder },
  ];

  return (
    <>
      <dl className="flex flex-col gap-4 text-base">
        {details.map(({ id, label, content }) => (
          <div key={id}>
            <dt className="font-semibold">{label}</dt>
            <dd className="text-muted-foreground">{content}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground">{text.placeholder}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="touch"
          className="max-md:flex-1"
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
          {dict.common.streamAlbum}
        </Button>
        {onViewAlbum && (
          <Button
            variant="outline"
            size="touch"
            className="max-md:flex-1"
            onClick={onViewAlbum}
          >
            {dict.common.viewAlbum}
          </Button>
        )}
      </div>
    </>
  );
}

/** A dialog on larger screens and a swipe-up drawer on phones. */
export function CharacterPanel({
  album,
  open,
  onOpenChange,
  onViewAlbum,
}: {
  album: PublicAlbum;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Adds a "View album" button. Leave out when the album is already showing. */
  onViewAlbum?: () => void;
}) {
  const isWide = useMediaQuery("(min-width: 768px)");
  const { dict } = useI18n();
  const portrait = album.portrait ?? album.cover;
  const name = dict.characters.namePlaceholder;
  const alt = format(dict.characters.portraitAlt, { title: album.title });

  if (isWide) {
    return (
      <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
        <DialogContent
          closeLabel={dict.common.close}
          className="max-h-[calc(100dvh-2rem)] grid-cols-2 gap-0 overflow-y-auto p-0 sm:max-w-4xl"
        >
          <Image
            src={portrait}
            alt={alt}
            width={640}
            height={800}
            sizes="450px"
            className="size-full object-cover"
          />
          <div className="flex flex-col justify-center gap-6 p-8">
            <DialogHeader>
              <DialogTitle>{name}</DialogTitle>
              <DialogDescription>{album.title}</DialogDescription>
            </DialogHeader>
            <Profile album={album} onViewAlbum={onViewAlbum} />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => onOpenChange(next)}
      showSwipeHandle
    >
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{name}</DrawerTitle>
          <DrawerDescription>{album.title}</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
          <Image
            src={portrait}
            alt={alt}
            width={640}
            height={800}
            sizes="100vw"
            className="aspect-4/3 w-full shrink-0 rounded-lg object-cover object-[50%_30%]"
          />
          <Profile album={album} onViewAlbum={onViewAlbum} />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
