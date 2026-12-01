import type { AdminAlbum } from "@rj-music/shared";
import { ImageIcon } from "lucide-react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";

const typeNames = { album: "Album", ep: "EP", single: "Single" };
const statusNames = { draft: "Draft", published: "Published", hidden: "Hidden" };

/** The cover, title and labels, used in both lists. */
export function ReleaseSummary({
  album,
  isFirst = false,
  children,
}: {
  album: AdminAlbum;
  isFirst?: boolean;
  /** The title, which is a link in one list but not the other. */
  children: React.ReactNode;
}) {
  const { draft, status } = album;
  const songs = draft.tracks.length;

  return (
    // Wide enough that the buttons go below the title on phones.
    <div className="flex min-w-0 grow basis-72 items-center gap-4">
      {draft.cover ? (
        <Image
          src={draft.cover}
          alt=""
          width={56}
          height={56}
          unoptimized
          className="size-14 shrink-0 rounded-sm object-cover"
        />
      ) : (
        <span className="grid size-14 shrink-0 place-items-center rounded-sm bg-muted text-muted-foreground">
          <ImageIcon className="size-5" aria-hidden="true" />
        </span>
      )}
      <div className="flex min-w-0 flex-col gap-1.5">
        {children}
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={status === "published" ? "default" : "secondary"}>
            {statusNames[status]}
          </Badge>
          {album.hasUnpublishedChanges && (
            <Badge variant="outline">Unpublished changes</Badge>
          )}
          {isFirst && <Badge variant="outline">Shown first</Badge>}
          <span className="text-sm text-muted-foreground">
            {draft.releaseType ? typeNames[draft.releaseType] : "No type yet"},{" "}
            {songs} {songs === 1 ? "song" : "songs"}
          </span>
        </div>
      </div>
    </div>
  );
}
