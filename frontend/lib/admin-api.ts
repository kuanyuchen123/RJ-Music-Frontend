import {
  maxUploadMegabytes,
  type AdminAlbum,
  type AlbumDraft,
  type Layout,
  type UploadKind,
  type UploadResult,
} from "@rj-music/shared";

export type Issue = { path: string; message: string };

/** An error from the API, with any fields that need fixing. */
export class AdminApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly issues: Issue[] = [],
  ) {
    super(message);
  }
}

export const errorMessage = (error: unknown) =>
  error instanceof AdminApiError
    ? error.message
    : "Something went wrong. Please try again.";

async function request<Result>(
  path: string,
  init: RequestInit = {},
): Promise<Result> {
  let response: Response;
  try {
    response = await fetch(`/admin/api/${path}`, init);
  } catch {
    throw new AdminApiError(
      "Can't reach the website's server. Is `npm run dev` running?",
      "offline",
    );
  }
  const body = await response.json().catch(() => null);
  if (response.ok && body) return body as Result;
  throw new AdminApiError(
    body?.error?.message ?? `The request failed (${response.status}).`,
    body?.error?.code ?? "unknown",
    body?.error?.issues,
  );
}

const send = <Result>(method: "POST" | "PUT", path: string, body: unknown) =>
  request<Result>(path, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

export type AlbumAction = "publish" | "hide" | "delete" | "restore";

export const adminApi = {
  list: async () =>
    (await request<{ albums: AdminAlbum[] }>("albums")).albums,
  bin: async () => (await request<{ albums: AdminAlbum[] }>("bin")).albums,
  get: (id: string) =>
    request<AdminAlbum>(`albums/${encodeURIComponent(id)}`),
  create: (album: AlbumDraft) => send<AdminAlbum>("POST", "albums", album),
  save: ({
    id,
    revision,
    album,
  }: Pick<AdminAlbum, "id" | "revision"> & { album: AlbumDraft }) =>
    send<AdminAlbum>("PUT", `albums/${id}`, { revision, album }),
  act: (album: Pick<AdminAlbum, "id" | "revision">, action: AlbumAction) =>
    send<AdminAlbum>("POST", `albums/${album.id}/${action}`, {
      revision: album.revision,
    }),
  /** Can't be undone. Only works on albums in the bin. */
  deleteForever: ({ id, revision }: Pick<AdminAlbum, "id" | "revision">) =>
    send<AdminAlbum>("POST", `albums/${id}/delete-forever`, { revision }),
  getLayout: () => request<Layout>("layout"),
  saveLayout: (layout: Layout) => send<Layout>("PUT", "layout", layout),
  upload: async (kind: UploadKind, file: File) => {
    // Saves uploading a file that's too big. The API checks this too.
    const limit = maxUploadMegabytes[kind];
    if (file.size > limit * 1024 * 1024)
      throw new AdminApiError(`The limit is ${limit} MB.`, "too_large");
    return request<UploadResult>(`uploads/${kind}`, {
      method: "POST",
      headers: { "content-type": "application/octet-stream" },
      body: file,
    });
  },
};
