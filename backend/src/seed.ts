import { readFileSync } from "node:fs";
import {
  albumDraftSchema,
  publishableAlbumSchema,
  slugSchema,
} from "@rj-music/shared";
import { z } from "zod";
import { AlbumService } from "./albums/service";
import { SqliteAlbumRepository } from "./albums/sqlite-repository";
import { databasePath } from "./config";
import { parse } from "./validation";

/** Fills an empty database with demo albums. The website doesn't use these. */

const seedSchema = z.strictObject({
  /** Slug of the album Cover Flow opens on. */
  firstAlbum: slugSchema,
  albums: z.array(albumDraftSchema),
});

const file = new URL("../seed/demo-albums.json", import.meta.url);
const seed = parse(seedSchema, JSON.parse(readFileSync(file, "utf8")));

// Check every album first, so a problem can't leave the database half full.
const drafts = seed.albums.map((album) =>
  parse(publishableAlbumSchema, album, `${album.title} isn't ready.`),
);

const repository = new SqliteAlbumRepository(databasePath);
try {
  if ((await repository.list()).length > 0) {
    console.log("The database already has albums, so nothing was changed.");
  } else {
    const service = new AlbumService(repository);
    const order: string[] = [];
    let firstAlbumId: string | null = null;
    for (const draft of drafts) {
      const album = await service.create(draft);
      await service.publish(album.id, album.revision);
      order.push(album.id);
      if (album.slug === seed.firstAlbum) firstAlbumId = album.id;
    }
    await service.saveLayout({ order, firstAlbumId });
    console.log(`Added ${order.length} albums to ${databasePath}`);
  }
} finally {
  repository.close();
}
