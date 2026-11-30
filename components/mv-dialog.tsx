"use client";

import Image from "next/image";
import { useI18n } from "@/components/i18n-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Album } from "@/data/albums";

export function MvDialog({
  album,
  open,
  onOpenChange,
}: {
  album: Album;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { dict } = useI18n();

  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogContent
        closeLabel={dict.common.close}
        className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-4xl"
      >
        <div className="relative grid aspect-video place-items-center overflow-hidden">
          <Image
            src={album.cover}
            alt=""
            fill
            sizes="900px"
            className="scale-110 object-cover blur-lg brightness-50"
          />
          <p className="relative font-heading text-lg font-semibold text-white">
            {dict.music.mvPlaceholder}
          </p>
        </div>
        <DialogHeader className="p-6">
          <DialogTitle>{album.title}</DialogTitle>
          <DialogDescription>
            {dict.music.mvNote}
          </DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}
