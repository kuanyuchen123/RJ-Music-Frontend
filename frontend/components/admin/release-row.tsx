"use client";

import type { AdminAlbum } from "@rj-music/shared";
import { StarIcon } from "lucide-react";
import Link from "next/link";
import { memo } from "react";
import { ActionButton } from "@/components/admin/action-button";
import { ReleaseSummary } from "@/components/admin/release-summary";
import { DragHandle, MoveMenu } from "@/components/admin/sortable-list";
import { Button } from "@/components/ui/button";
import { useAlbumAction } from "@/lib/admin-queries";
import { toastResult } from "@/lib/admin-toast";

/**
 * One release in the list. It tracks its own publish and hide requests, and
 * memo() means it only renders again if something about this release changes.
 * The functions passed in must stay the same for that to work.
 */
export const ReleaseRow = memo(function ReleaseRow({
  album,
  isFirst,
  place,
  count,
  canMove,
  onMove,
  onToggleFirst,
  onDelete,
}: {
  album: AdminAlbum;
  isFirst: boolean;
  /** Its position in this view, and how many there are. */
  place: number;
  count: number;
  canMove: boolean;
  onMove: (id: string, to: number) => void;
  onToggleFirst: (album: AdminAlbum) => void;
  onDelete: (album: AdminAlbum) => void;
}) {
  const { title } = album.draft;
  const isPublished = album.status === "published";
  const publish = useAlbumAction("publish");
  const hide = useAlbumAction("hide");
  const pending = publish.isPending || hide.isPending;

  return (
    <>
      <div className="flex min-w-0 grow basis-72 items-center gap-1">
        <DragHandle name={title} />
        <ReleaseSummary album={album} isFirst={isFirst}>
          <Link
            href={`/admin/releases/${album.id}`}
            className="truncate font-medium underline-offset-4 hover:underline"
          >
            {title}
          </Link>
        </ReleaseSummary>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        <Button
          variant="ghost"
          size="icon-touch"
          disabled={!isFirst && !isPublished}
          onClick={() => onToggleFirst(album)}
          aria-pressed={isFirst}
          aria-label={`Open the site on ${title}`}
        >
          <StarIcon fill={isFirst ? "currentColor" : "none"} />
        </Button>
        <ActionButton
          variant="outline"
          size="touch"
          // The same width for both words, so nothing moves.
          className="w-24"
          pending={pending}
          onClick={() =>
            isPublished
              ? toastResult(hide.mutateAsync(album), `${title} is now hidden`)
              : toastResult(
                  publish.mutateAsync(album),
                  `${title} is now published`,
                )
          }
          aria-label={`${isPublished ? "Hide" : "Publish"} ${title}`}
        >
          {isPublished ? "Hide" : "Publish"}
        </ActionButton>
        <Button
          variant="destructive"
          size="touch"
          disabled={pending}
          focusableWhenDisabled
          onClick={() => onDelete(album)}
          aria-label={`Delete ${title}`}
        >
          Delete
        </Button>
        <MoveMenu
          name={title}
          place={place}
          count={count}
          disabled={!canMove}
          onMove={(to) => onMove(album.id, to)}
        />
      </div>
    </>
  );
});
