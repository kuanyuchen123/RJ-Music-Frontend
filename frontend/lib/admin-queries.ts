import type { AdminAlbum, Layout } from "@rj-music/shared";
import {
  queryOptions,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { adminApi, type AlbumAction } from "@/lib/admin-api";

export const albumsQuery = queryOptions({
  queryKey: ["admin", "albums"],
  queryFn: adminApi.list,
});
export const layoutQuery = queryOptions({
  queryKey: ["admin", "layout"],
  queryFn: adminApi.getLayout,
});
export const binQuery = queryOptions({
  queryKey: ["admin", "bin"],
  queryFn: adminApi.bin,
});
export const albumQuery = (id: string) =>
  queryOptions({
    queryKey: ["admin", "album", id],
    queryFn: () => adminApi.get(id),
  });

const saveLayoutKey = ["admin", "save-layout"];
const layoutSaves = (client: QueryClient) =>
  client.isMutating({ mutationKey: saveLayoutKey });

/** Checks for changes in the background, without hiding what's shown. */
function refreshLists(
  client: QueryClient,
  // While a new order is being saved, the API still has the old one. Saving
  // refreshes everything when it's finished.
  includeLayout = layoutSaves(client) === 0,
) {
  void client.invalidateQueries({ queryKey: albumsQuery.queryKey });
  void client.invalidateQueries({ queryKey: binQuery.queryKey });
  if (includeLayout)
    void client.invalidateQueries({ queryKey: layoutQuery.queryKey });
}

/**
 * Shows a saved album straight away, then checks the lists in the background.
 * Other albums keep the same objects, so only this one's row renders again.
 */
function storeAlbum(client: QueryClient, album: AdminAlbum) {
  const others = (list: AdminAlbum[]) => list.filter(({ id }) => id !== album.id);
  const put = (list: AdminAlbum[]) =>
    list.some(({ id }) => id === album.id)
      ? list.map((item) => (item.id === album.id ? album : item))
      : [album, ...list];

  client.setQueryData(albumQuery(album.id).queryKey, album);
  client.setQueryData(
    albumsQuery.queryKey,
    (list) => list && (album.deletedAt ? others(list) : put(list)),
  );
  client.setQueryData(
    binQuery.queryKey,
    (list) => list && (album.deletedAt ? put(list) : others(list)),
  );
  refreshLists(client);
}

export function useCreateAlbum() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: adminApi.create,
    onSuccess: (album) => storeAlbum(client, album),
  });
}

export function useSaveAlbum() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: adminApi.save,
    onSuccess: (album) => storeAlbum(client, album),
  });
}

/** Publishes, hides, moves to the bin or restores. */
export function useAlbumAction(action: AlbumAction) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (album: Pick<AdminAlbum, "id" | "revision">) =>
      adminApi.act(album, action),
    onSuccess: (album) => storeAlbum(client, album),
    // It may have changed in another tab, so show the latest version.
    onError: () => refreshLists(client),
  });
}

export function useDeleteForever() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: adminApi.deleteForever,
    onSuccess: ({ id }) => {
      client.setQueryData(binQuery.queryKey, (list) =>
        list?.filter((album) => album.id !== id),
      );
      client.removeQueries({ queryKey: albumQuery(id).queryKey });
      refreshLists(client);
    },
    onError: () => refreshLists(client),
  });
}

/**
 * Saves the order and the release shown first. The change shows straight away
 * and is undone if it can't be saved. Saves are sent one at a time.
 */
export function useSaveLayout() {
  const client = useQueryClient();
  const { queryKey } = layoutQuery;
  // This save still counts as running in the callbacks below.
  const isLast = () => layoutSaves(client) === 1;

  return useMutation({
    mutationKey: saveLayoutKey,
    scope: { id: "admin-layout" },
    mutationFn: adminApi.saveLayout,
    onMutate: async (layout: Layout) => {
      // Stops an older answer from arriving and replacing this.
      await client.cancelQueries({ queryKey });
      const previous = client.getQueryData(queryKey);
      client.setQueryData(queryKey, layout);
      return previous;
    },
    onError: (_error, _layout, previous) => {
      // If there's a newer change waiting, leave it for that one to decide.
      if (isLast()) client.setQueryData(queryKey, previous);
    },
    onSettled: () => {
      if (isLast()) refreshLists(client, true);
    },
  });
}

/** Albums missing from the layout are new, and new ones come first. */
export function sortAlbums(albums: AdminAlbum[], { order }: Layout) {
  const position = new Map(order.map((id, index) => [id, index]));
  return [...albums].sort(
    (a, b) => (position.get(a.id) ?? -1) - (position.get(b.id) ?? -1),
  );
}
