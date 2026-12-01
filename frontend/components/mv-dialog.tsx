"use client";

import { youtubeVideoId } from "@rj-music/shared";
import type { PublicAlbum } from "@rj-music/shared";
import { ExternalLinkIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { format } from "@/i18n/config";

/** Only show this for albums whose MV link has a video. */
export function MvDialog({
  album,
  open,
  onOpenChange,
}: {
  album: PublicAlbum;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { dict } = useI18n();
  const videoId = album.mvUrl && youtubeVideoId(album.mvUrl);
  if (!videoId) return null;

  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      {/* Closing this removes the video, which also stops it. */}
      <DialogContent
        closeLabel={dict.common.close}
        // Keeps the whole video visible on phones held sideways.
        className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-[min(56rem,100%-2rem,(100dvh-7rem)*16/9)]"
      >
        {/* Above the video, so nothing covers YouTube's own buttons. The right
            side leaves room for the close button. */}
        <div className="flex items-center justify-between gap-2 py-2 pr-14 pl-4">
          <DialogHeader className="min-w-0 gap-1">
            <DialogTitle>{album.title}</DialogTitle>
            <DialogDescription>{dict.music.mv}</DialogDescription>
          </DialogHeader>
          {/* Some videos can only be watched on YouTube. */}
          <Button
            variant="ghost"
            size="touch"
            className="max-md:w-11"
            nativeButton={false}
            render={
              <a
                href={`https://www.youtube.com/watch?v=${videoId}`}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            <span className="max-md:sr-only">{dict.music.openOnYouTube}</span>
            <ExternalLinkIcon data-icon="inline-end" />
          </Button>
        </div>
        <Video key={videoId} album={album} videoId={videoId} />
      </DialogContent>
    </Dialog>
  );
}

function Video({ album, videoId }: { album: PublicAlbum; videoId: string }) {
  const { dict, locale } = useI18n();
  const [loaded, setLoaded] = useState(false);
  // Kept from when it opened. Changing it would start the video again.
  const [src] = useState(() => {
    const options = new URLSearchParams({
      autoplay: "1",
      playsinline: "1",
      rel: "0",
      hl: locale === "zh-Hant" ? "zh-TW" : "en",
    });
    // YouTube's version that sets fewer cookies.
    return `https://www.youtube-nocookie.com/embed/${videoId}?${options}`;
  });

  return (
    <div className="relative grid aspect-video place-items-center overflow-hidden bg-black">
      {!loaded && (
        <>
          <Image
            src={album.cover}
            alt=""
            fill
            sizes="900px"
            className="scale-110 object-cover blur-lg brightness-50"
          />
          <Spinner
            className="relative size-8 text-white"
            aria-label={dict.music.mvLoading}
          />
        </>
      )}
      <iframe
        src={src}
        title={format(dict.music.mvTitle, { title: album.title })}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        // YouTube won't play the video without knowing which site it's on.
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={() => setLoaded(true)}
        className="absolute inset-0 size-full"
      />
    </div>
  );
}
