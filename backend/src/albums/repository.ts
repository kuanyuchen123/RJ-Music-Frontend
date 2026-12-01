import type { AlbumDraft, AlbumStatus, Layout } from "@rj-music/shared";

/** An album as it's stored. Songs are part of the album, not separate records. */
export type AlbumRecord = {
  id: string;
  slug: string | null;
  status: AlbumStatus;
  /** Goes up by one with every change. */
  revision: number;
  draft: AlbumDraft;
  /** The last published version. Kept while an album is hidden. */
  published: AlbumDraft | null;
  createdAt: string;
  updatedAt: string;
  firstPublishedAt: string | null;
  deletedAt: string | null;
};

/** Thrown when another album, including one in the bin, has the same slug. */
export class SlugTakenError extends Error {}

/**
 * Everything the API needs from a database. The rules are in service.ts, so
 * moving to DynamoDB means writing another version of this. It's async because
 * DynamoDB is, even though SQLite isn't.
 */
export interface AlbumRepository {
  /** Every album, including those in the bin, newest first. */
  list(): Promise<AlbumRecord[]>;
  get(id: string): Promise<AlbumRecord | null>;
  insert(record: AlbumRecord): Promise<void>;
  /** Saves only if the stored revision matches. Returns false if it doesn't. */
  update(record: AlbumRecord, expectedRevision: number): Promise<boolean>;
  /** Deletes only if the stored revision matches. Returns false if it doesn't. */
  delete(id: string, expectedRevision: number): Promise<boolean>;
  getLayout(): Promise<Layout>;
  saveLayout(layout: Layout): Promise<void>;
}
