import { serve } from "@hono/node-server";
import { AlbumService } from "./albums/service";
import { SqliteAlbumRepository } from "./albums/sqlite-repository";
import { createApp } from "./app";
import { databasePath, port, uploadsPath } from "./config";
import { MediaService } from "./media/service";
import { LocalMediaStore } from "./media/store";

const repository = new SqliteAlbumRepository(databasePath);
const app = createApp(
  new AlbumService(repository),
  new MediaService(new LocalMediaStore(uploadsPath)),
  { logRequests: true },
);

// 127.0.0.1 means other devices on the network can't connect.
const server = serve({ fetch: app.fetch, hostname: "127.0.0.1", port }, () => {
  console.log(`API: http://localhost:${port}`);
  console.log(`Swagger: http://localhost:${port}/docs`);
  console.log(`Database: ${databasePath}`);
  console.log(`Uploads: ${uploadsPath}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    server.close(() => {
      repository.close();
      process.exit(0);
    });
  });
}
