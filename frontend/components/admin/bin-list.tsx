"use client";

import type { AdminAlbum } from "@rj-music/shared";
import { useQuery } from "@tanstack/react-query";
import { Trash2Icon } from "lucide-react";
import { memo } from "react";
import { ActionButton } from "@/components/admin/action-button";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { ListLoading } from "@/components/admin/loading";
import { LoadError } from "@/components/admin/notice";
import { ReleaseSummary } from "@/components/admin/release-summary";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { useConfirm } from "@/hooks/use-confirm";
import {
  binQuery,
  useAlbumAction,
  useDeleteForever,
} from "@/lib/admin-queries";
import { toastResult } from "@/lib/admin-toast";

export function BinList() {
  const { data: albums, error, isFetching, refetch } = useQuery(binQuery);
  const deleteForever = useDeleteForever();
  const deleting = useConfirm<AdminAlbum>();

  return (
    <div className="flex flex-col gap-6">
      <h1>Bin</h1>

      {!albums ? (
        error ? (
          <LoadError
            error={error}
            retrying={isFetching}
            onRetry={() => void refetch()}
          />
        ) : (
          <ListLoading label="Loading the bin" />
        )
      ) : albums.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Trash2Icon />
            </EmptyMedia>
            <EmptyTitle>The bin is empty</EmptyTitle>
            <EmptyDescription>
              Deleted releases stay here until you restore them or delete them
              forever.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="admin-list">
          {albums.map((album) => (
            <li key={album.id}>
              <BinRow album={album} onDelete={deleting.ask} />
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        key={deleting.visit}
        open={deleting.open}
        title={`Delete ${deleting.item?.draft.title} forever?`}
        description="This can't be undone. Its details will be deleted, along with any uploaded images and previews that no other release uses."
        action="Delete forever"
        pending={deleteForever.isPending}
        onClose={deleting.close}
        onConfirm={() => {
          const album = deleting.item;
          if (!album) return;
          void toastResult(
            deleteForever.mutateAsync(album),
            `${album.draft.title} was deleted forever`,
          ).then(deleting.close);
        }}
      />
    </div>
  );
}

const BinRow = memo(function BinRow({
  album,
  onDelete,
}: {
  album: AdminAlbum;
  onDelete: (album: AdminAlbum) => void;
}) {
  const { title } = album.draft;
  const restore = useAlbumAction("restore");

  return (
    <>
      <ReleaseSummary album={album}>
        <span className="truncate font-medium">{title}</span>
      </ReleaseSummary>
      <div className="flex flex-wrap items-center gap-1">
        <ActionButton
          variant="outline"
          size="touch"
          pending={restore.isPending}
          onClick={() =>
            toastResult(
              restore.mutateAsync(album),
              `${title} was restored. It's private until you publish it.`,
            )
          }
          aria-label={`Restore ${title}`}
        >
          Restore
        </ActionButton>
        <Button
          variant="destructive"
          size="touch"
          disabled={restore.isPending}
          focusableWhenDisabled
          onClick={() => onDelete(album)}
          aria-label={`Delete ${title} forever`}
        >
          Delete forever
        </Button>
      </div>
    </>
  );
});
