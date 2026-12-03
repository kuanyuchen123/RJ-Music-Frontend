import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { AlbumStatus, Layout } from "@rj-music/shared";
import {
  SlugTakenError,
  type AlbumRecord,
  type AlbumRepository,
} from "./repository";

/**
 * Each entry upgrades the database by one version. Add new ones to the end and
 * never edit one that has already run.
 */
const migrations = [
  `CREATE TABLE albums (
     id TEXT PRIMARY KEY,
     slug TEXT UNIQUE,
     status TEXT NOT NULL CHECK (status IN ('draft', 'published', 'hidden')),
     revision INTEGER NOT NULL,
     draft TEXT NOT NULL,
     published TEXT,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     first_published_at TEXT,
     deleted_at TEXT
   ) STRICT;
   CREATE TABLE settings (
     key TEXT PRIMARY KEY,
     value TEXT NOT NULL
   ) STRICT;`,
  // Songs can now be full length, so "preview" became "audio". Quotes inside
  // text are saved as \", so this can't change a title. Null stays null.
  `UPDATE albums SET
     draft = replace(replace(draft,
       '"preview":', '"audio":'),
       '"mainPreviewTrackId":', '"mainTrackId":'),
     published = replace(replace(published,
       '"preview":', '"audio":'),
       '"mainPreviewTrackId":', '"mainTrackId":');`,
];

type Row = {
  id: string;
  slug: string | null;
  status: string;
  revision: number;
  draft: string;
  published: string | null;
  created_at: string;
  updated_at: string;
  first_published_at: string | null;
  deleted_at: string | null;
};

function toRecord(row: Row): AlbumRecord {
  return {
    id: row.id,
    slug: row.slug,
    status: row.status as AlbumStatus,
    revision: row.revision,
    draft: JSON.parse(row.draft),
    published: row.published === null ? null : JSON.parse(row.published),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    firstPublishedAt: row.first_published_at,
    deletedAt: row.deleted_at,
  };
}

function toParams(record: AlbumRecord) {
  return {
    id: record.id,
    slug: record.slug,
    status: record.status,
    revision: record.revision,
    draft: JSON.stringify(record.draft),
    published: record.published && JSON.stringify(record.published),
    created_at: record.createdAt,
    updated_at: record.updatedAt,
    first_published_at: record.firstPublishedAt,
    deleted_at: record.deletedAt,
  };
}

function rethrow(error: unknown): never {
  if (
    error instanceof Error &&
    error.message.includes("UNIQUE constraint failed: albums.slug")
  )
    throw new SlugTakenError();
  throw error;
}

/** The only file that knows about SQLite. Pass ":memory:" for tests. */
export class SqliteAlbumRepository implements AlbumRepository {
  private readonly db: DatabaseSync;

  constructor(path: string) {
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
    this.migrate();
  }

  close() {
    this.db.close();
  }

  async list() {
    const rows = this.db
      .prepare("SELECT * FROM albums ORDER BY created_at DESC, rowid DESC")
      .all();
    return (rows as unknown as Row[]).map(toRecord);
  }

  async get(id: string) {
    const row = this.db.prepare("SELECT * FROM albums WHERE id = ?").get(id);
    return row ? toRecord(row as unknown as Row) : null;
  }

  async insert(record: AlbumRecord) {
    try {
      this.db
        .prepare(
          `INSERT INTO albums VALUES (
             :id, :slug, :status, :revision, :draft, :published,
             :created_at, :updated_at, :first_published_at, :deleted_at
           )`,
        )
        .run(toParams(record));
    } catch (error) {
      rethrow(error);
    }
  }

  async update(record: AlbumRecord, expectedRevision: number) {
    try {
      const result = this.db
        .prepare(
          `UPDATE albums SET
             slug = :slug, status = :status, revision = :revision,
             draft = :draft, published = :published, created_at = :created_at,
             updated_at = :updated_at,
             first_published_at = :first_published_at,
             deleted_at = :deleted_at
           WHERE id = :id AND revision = :expected`,
        )
        .run({ ...toParams(record), expected: expectedRevision });
      return Number(result.changes) === 1;
    } catch (error) {
      rethrow(error);
    }
  }

  async delete(id: string, expectedRevision: number) {
    const result = this.db
      .prepare("DELETE FROM albums WHERE id = ? AND revision = ?")
      .run(id, expectedRevision);
    return Number(result.changes) === 1;
  }

  async getLayout(): Promise<Layout> {
    const row = this.db
      .prepare("SELECT value FROM settings WHERE key = 'layout'")
      .get() as { value: string } | undefined;
    return row ? JSON.parse(row.value) : { order: [], firstAlbumId: null };
  }

  async saveLayout(layout: Layout) {
    this.db
      .prepare(
        `INSERT INTO settings VALUES ('layout', ?)
         ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
      )
      .run(JSON.stringify(layout));
  }

  private migrate() {
    const row = this.db.prepare("PRAGMA user_version").get() as {
      user_version: number;
    };
    if (row.user_version > migrations.length)
      throw new Error("This database was made by a newer version of the API.");

    for (const [index, sql] of migrations.entries()) {
      if (index < row.user_version) continue;
      this.db.exec("BEGIN IMMEDIATE");
      try {
        this.db.exec(sql);
        this.db.exec(`PRAGMA user_version = ${index + 1}`);
        this.db.exec("COMMIT");
      } catch (error) {
        this.db.exec("ROLLBACK");
        throw error;
      }
    }
  }
}
