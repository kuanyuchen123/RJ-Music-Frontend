import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import {
  publicAlbumSchema,
  publishableAlbumSchema,
  slugify,
  type AdminAlbum,
  type AlbumDraft,
  type Layout,
  type PublicAlbum,
  type PublicCatalog,
} from "@rj-music/shared";
import { AppError } from "../errors";
import { parse } from "../validation";
import {
  SlugTakenError,
  type AlbumRecord,
  type AlbumRepository,
} from "./repository";

/** Every file an album uses, in its draft and its published version. */
function filesIn({ draft, published }: AlbumRecord) {
  return [draft, published].flatMap((version) =>
    version
      ? [
          version.cover,
          version.portrait,
          ...version.tracks.map((track) => track.preview),
        ].filter((path) => path !== null)
      : [],
  );
}

function toAdminAlbum({ published, ...record }: AlbumRecord): AdminAlbum {
  return {
    ...record,
    hasUnpublishedChanges:
      published !== null && !isDeepStrictEqual(record.draft, published),
  };
}

const slugTaken = () =>
  new AppError(409, "slug_taken", "Another album already uses this slug.");
const notInBin = () =>
  new AppError(409, "not_in_bin", "This album isn't in the bin.");
const changedElsewhere = () =>
  new AppError(
    409,
    "revision_conflict",
    "This album was changed somewhere else. Reload it and try again.",
  );

/** The rules for managing albums. Doesn't know which database is used. */
export class AlbumService {
  constructor(private readonly repository: AlbumRepository) {}

  /** What visitors can see: published versions only, in Cover Flow order. */
  async listPublic(): Promise<PublicCatalog> {
    const layout = await this.repository.getLayout();
    const albums: PublicAlbum[] = [];
    for (const record of await this.listActive(layout)) {
      if (record.status !== "published") continue;
      const { id, slug, published } = record;
      albums.push(publicAlbumSchema.parse({ ...published, id, slug }));
    }
    const first = albums.find((album) => album.id === layout.firstAlbumId);
    return { albums, firstAlbumId: first?.id ?? null };
  }

  async listAdmin() {
    const layout = await this.repository.getLayout();
    return (await this.listActive(layout)).map(toAdminAlbum);
  }

  async listBin() {
    const records = await this.repository.list();
    return records.filter((record) => record.deletedAt).map(toAdminAlbum);
  }

  async get(id: string) {
    return toAdminAlbum(await this.find(id));
  }

  async create(draft: AlbumDraft) {
    const now = new Date().toISOString();
    const id = randomUUID();
    const record: AlbumRecord = {
      id,
      slug: await this.chooseSlug(id, draft),
      status: "draft",
      revision: 1,
      draft,
      published: null,
      createdAt: now,
      updatedAt: now,
      firstPublishedAt: null,
      deletedAt: null,
    };
    try {
      await this.repository.insert(record);
    } catch (error) {
      if (error instanceof SlugTakenError) throw slugTaken();
      throw error;
    }
    return toAdminAlbum(record);
  }

  /** Visitors won't see the changes until the album is published again. */
  saveDraft(id: string, revision: number, draft: AlbumDraft) {
    return this.change(id, revision, async (record) => {
      if (!record.firstPublishedAt)
        return { draft, slug: await this.chooseSlug(id, draft) };
      if (draft.slug && draft.slug !== record.slug)
        throw new AppError(
          409,
          "slug_locked",
          "The slug can't change after an album has been published.",
        );
      // The slug is locked, so it can't count as an unpublished change.
      return { draft: { ...draft, slug: record.draft.slug } };
    });
  }

  /** Also used to show a hidden album again. */
  publish(id: string, revision: number) {
    return this.change(id, revision, async (record) => {
      const published = parse(
        publishableAlbumSchema,
        record.draft,
        "This album isn't ready to publish.",
      );
      if (!record.slug)
        throw new AppError(
          422,
          "invalid",
          "This album isn't ready to publish.",
          [{ path: "slug", message: "Add a slug using English letters" }],
        );
      return {
        // The same object, so a new publish never shows as unpublished changes.
        draft: published,
        published,
        status: "published" as const,
        firstPublishedAt: record.firstPublishedAt ?? new Date().toISOString(),
      };
    });
  }

  hide(id: string, revision: number) {
    return this.change(id, revision, async (record) => {
      if (record.status !== "published")
        throw new AppError(
          409,
          "not_published",
          "Only published albums can be hidden.",
        );
      return { status: "hidden" as const };
    });
  }

  moveToBin(id: string, revision: number) {
    return this.change(id, revision, async () => ({
      deletedAt: new Date().toISOString(),
    }));
  }

  /** Restored albums stay private until they're published again. */
  async restore(id: string, revision: number) {
    const record = await this.find(id);
    if (!record.deletedAt) throw notInBin();
    return this.save(record, revision, {
      deletedAt: null,
      status: record.published ? "hidden" : "draft",
    });
  }

  /**
   * Can't be undone, so the album must be in the bin first. Also returns the
   * files that no other album uses, including those in the bin.
   */
  async deleteForever(id: string, revision: number) {
    const record = await this.find(id);
    if (!record.deletedAt) throw notInBin();
    if (!(await this.repository.delete(id, revision))) throw changedElsewhere();

    const used = new Set((await this.repository.list()).flatMap(filesIn));
    return {
      album: toAdminAlbum(record),
      unusedFiles: [...new Set(filesIn(record))].filter(
        (path) => !used.has(path),
      ),
    };
  }

  async getLayout(): Promise<Layout> {
    const layout = await this.repository.getLayout();
    const order = (await this.listActive(layout)).map((record) => record.id);
    return {
      order,
      firstAlbumId:
        layout.firstAlbumId && order.includes(layout.firstAlbumId)
          ? layout.firstAlbumId
          : null,
    };
  }

  async saveLayout(layout: Layout) {
    const current = (await this.getLayout()).order;
    const requested = new Set(layout.order);
    if (
      layout.order.length !== current.length ||
      requested.size !== current.length ||
      !current.every((id) => requested.has(id))
    )
      throw new AppError(
        409,
        "album_list_changed",
        "The order must include every album once. Reload the list and try again.",
      );
    if (layout.firstAlbumId && !requested.has(layout.firstAlbumId))
      throw new AppError(
        422,
        "invalid",
        "The album to show first doesn't exist.",
        [{ path: "firstAlbumId", message: "Choose an album from the list" }],
      );
    await this.repository.saveLayout(layout);
    return this.getLayout();
  }

  /** Albums not in the bin. New ones come first until they've been ordered. */
  private async listActive(layout: Layout) {
    const position = new Map(layout.order.map((id, index) => [id, index]));
    return (await this.repository.list())
      .filter((record) => !record.deletedAt)
      .sort(
        (a, b) => (position.get(a.id) ?? -1) - (position.get(b.id) ?? -1),
      );
  }

  private async find(id: string) {
    const record = await this.repository.get(id);
    if (!record) throw new AppError(404, "not_found", "Album not found.");
    return record;
  }

  private async change(
    id: string,
    revision: number,
    getChanges: (record: AlbumRecord) => Promise<Partial<AlbumRecord>>,
  ) {
    const record = await this.find(id);
    if (record.deletedAt)
      throw new AppError(
        409,
        "in_bin",
        "This album is in the bin. Restore it first.",
      );
    // Checked here so an old tab gets this error instead of a misleading one.
    if (record.revision !== revision) throw changedElsewhere();
    return this.save(record, revision, await getChanges(record));
  }

  private async save(
    record: AlbumRecord,
    revision: number,
    changes: Partial<AlbumRecord>,
  ) {
    const next: AlbumRecord = {
      ...record,
      ...changes,
      revision: revision + 1,
      updatedAt: new Date().toISOString(),
    };
    try {
      // The database checks again in case two requests arrive together.
      if (!(await this.repository.update(next, revision)))
        throw changedElsewhere();
    } catch (error) {
      if (error instanceof SlugTakenError) throw slugTaken();
      throw error;
    }
    return toAdminAlbum(next);
  }

  /** A slug someone typed must be free. One made from the title gets a number. */
  private async chooseSlug(id: string, draft: AlbumDraft) {
    const taken = new Set(
      (await this.repository.list())
        .filter((record) => record.id !== id)
        .map((record) => record.slug),
    );
    if (draft.slug) {
      if (taken.has(draft.slug)) throw slugTaken();
      return draft.slug;
    }
    const base = slugify(draft.title);
    if (!base) return null;
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    return slug;
  }
}
