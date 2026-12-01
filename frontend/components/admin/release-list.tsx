"use client";

import type { AdminAlbum, Layout } from "@rj-music/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PlusIcon, SearchIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { ListLoading } from "@/components/admin/loading";
import { LoadError } from "@/components/admin/notice";
import { ReleaseRow } from "@/components/admin/release-row";
import { SortableItem, SortableList } from "@/components/admin/sortable-list";
import { Button } from "@/components/ui/button";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useConfirm } from "@/hooks/use-confirm";
import {
  albumsQuery,
  layoutQuery,
  sortAlbums,
  useAlbumAction,
  useSaveLayout,
} from "@/lib/admin-queries";
import { toastError, toastResult, toastSuccess } from "@/lib/admin-toast";

type View = "albums" | "singles";

const viewOf = (album: AdminAlbum): View =>
  album.draft.releaseType === "single" ? "singles" : "albums";

const countByView = (albums: AdminAlbum[]) => {
  const singles = albums.filter((album) => viewOf(album) === "singles").length;
  return { singles, albums: albums.length - singles };
};

/**
 * Doesn't load anything itself. Each part below loads what it needs, so
 * publishing a release doesn't render the heading or search box again.
 */
export function ReleaseList() {
  const [view, setView] = useState<View>("albums");
  const [search, setSearch] = useState("");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1>Releases</h1>
        <Button
          size="touch"
          className="max-md:px-4"
          nativeButton={false}
          render={<Link href="/admin/releases/new" />}
        >
          <PlusIcon data-icon="inline-start" />
          New release
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <ViewToggle view={view} onChange={setView} />
        <InputGroup className="h-11 sm:w-64 [&>input]:h-full">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            id="release-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search titles"
            aria-label="Search titles"
          />
          {search && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-sm"
                className="relative after:absolute after:-inset-1.5"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <XIcon />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
      </div>

      <LoadReleases view={view} search={search} />
    </div>
  );
}

function ViewToggle({
  view,
  onChange,
}: {
  view: View;
  onChange: (view: View) => void;
}) {
  // Only renders again if a count changes, not for every change to a release.
  const { data: counts } = useQuery({ ...albumsQuery, select: countByView });

  return (
    <ToggleGroup
      variant="tab"
      size="touch"
      spacing={1}
      aria-label="Type of release"
      value={[view]}
      onValueChange={(value) => {
        if (value[0]) onChange(value[0] as View);
      }}
    >
      {(["albums", "singles"] as const).map((item) => (
        <ToggleGroupItem key={item} value={item}>
          {item === "albums" ? "Albums and EPs" : "Singles"}
          {counts && ` (${counts[item]})`}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

function LoadReleases({ view, search }: { view: View; search: string }) {
  const albums = useQuery(albumsQuery);
  const layout = useQuery(layoutQuery);
  const error = albums.error ?? layout.error;

  if (albums.data && layout.data)
    return (
      <Releases
        albums={albums.data}
        layout={layout.data}
        view={view}
        search={search}
      />
    );
  if (!error) return <ListLoading label="Loading releases" />;
  return (
    <LoadError
      error={error}
      retrying={albums.isFetching || layout.isFetching}
      onRetry={() => {
        void albums.refetch();
        void layout.refetch();
      }}
    />
  );
}

function Releases({
  albums,
  layout,
  view,
  search,
}: {
  albums: AdminAlbum[];
  layout: Layout;
  view: View;
  search: string;
}) {
  const client = useQueryClient();
  const { mutateAsync: saveLayout } = useSaveLayout();
  const moveToBin = useAlbumAction("delete");
  const deleting = useConfirm<AdminAlbum>();

  const sorted = useMemo(() => sortAlbums(albums, layout), [albums, layout]);
  const byId = useMemo(
    () => new Map(sorted.map((album) => [album.id, album])),
    [sorted],
  );
  const inView = useMemo(
    () => sorted.filter((album) => viewOf(album) === view),
    [sorted, view],
  );
  const place = useMemo(
    () => new Map(inView.map(({ id }, index) => [id, index])),
    [inView],
  );
  const query = search.trim().toLowerCase();
  const shown = inView.filter((album) =>
    album.draft.title.toLowerCase().includes(query),
  );
  // Moving past releases hidden by a search would be confusing.
  const canMove = query === "";

  // These two read the latest data when they're used. That way they never
  // change, so they don't make every row render again.

  /** Moves within its own view. The other view's releases stay put. */
  const move = useCallback(
    (id: string, to: number) => {
      const list = client.getQueryData(albumsQuery.queryKey);
      const current = client.getQueryData(layoutQuery.queryKey);
      const album = list?.find((item) => item.id === id);
      if (!list || !current || !album) return;

      const all = sortAlbums(list, current);
      const type = viewOf(album);
      const ids = all.filter((item) => viewOf(item) === type && item !== album);
      ids.splice(to, 0, album);
      let next = 0;
      const order = all.map((item) =>
        viewOf(item) === type ? ids[next++].id : item.id,
      );
      saveLayout({ ...current, order }).then(
        () => toastSuccess("Order saved", "order"),
        (error) => toastError(error, "The order wasn't saved"),
      );
    },
    [client, saveLayout],
  );

  const toggleFirst = useCallback(
    ({ id, draft }: AdminAlbum) => {
      const list = client.getQueryData(albumsQuery.queryKey);
      const current = client.getQueryData(layoutQuery.queryKey);
      if (!list || !current) return;
      const isFirst = current.firstAlbumId === id;
      void toastResult(
        saveLayout({
          order: sortAlbums(list, current).map((album) => album.id),
          firstAlbumId: isFirst ? null : id,
        }),
        isFirst
          ? "The site will choose which release opens first"
          : `The site will open on ${draft.title}`,
      );
    },
    [client, saveLayout],
  );

  return (
    <>
      {shown.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              {query
                ? `No titles match “${search.trim()}”.`
                : `No ${view === "albums" ? "albums or EPs" : "singles"} yet. Choose New release to add one.`}
            </EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <SortableList
          // Each view has its own order.
          key={view}
          ids={shown.map((album) => album.id)}
          nameOf={(id) => byId.get(id)?.draft.title ?? "This release"}
          disabled={!canMove}
          onMove={move}
          className="admin-list"
        >
          {(id) => {
            const album = byId.get(id);
            return (
              album && (
                <SortableItem key={id} id={id}>
                  <ReleaseRow
                    album={album}
                    isFirst={layout.firstAlbumId === id}
                    place={place.get(id) ?? 0}
                    count={inView.length}
                    canMove={canMove}
                    onMove={move}
                    onToggleFirst={toggleFirst}
                    onDelete={deleting.ask}
                  />
                </SortableItem>
              )
            );
          }}
        </SortableList>
      )}

      <ConfirmDialog
        key={deleting.visit}
        open={deleting.open}
        title={`Delete ${deleting.item?.draft.title}?`}
        description="It will be removed from the site and moved to the bin. You can restore it later."
        action="Move to bin"
        pending={moveToBin.isPending}
        onClose={deleting.close}
        onConfirm={() => {
          const album = deleting.item;
          if (!album) return;
          void toastResult(
            moveToBin.mutateAsync(album),
            `${album.draft.title} was moved to the bin`,
          ).then(deleting.close);
        }}
      />
    </>
  );
}
