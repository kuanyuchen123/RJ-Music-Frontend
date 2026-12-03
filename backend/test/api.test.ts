import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { maxUploadMegabytes, youtubeVideoId } from "@rj-music/shared";
import sharp from "sharp";
import { AlbumService } from "../src/albums/service";
import { SqliteAlbumRepository } from "../src/albums/sqlite-repository";
import { createApp } from "../src/app";
import { findMp3Audio } from "../src/media/mp3";
import { MediaService } from "../src/media/service";
import { LocalMediaStore } from "../src/media/store";
import { openApiDocument } from "../src/openapi";

const complete = {
  title: "Test Album",
  releaseType: "album",
  cover: "/covers/test.jpg",
  youtubeMusicUrl: "https://music.youtube.com/playlist?list=abc",
  tracks: [
    { id: "one", title: "Song One" },
    { id: "two", title: "Song Two", audio: "/songs/two.mp3" },
  ],
};

function temporaryFolder(t: TestContext) {
  const folder = mkdtempSync(join(tmpdir(), "rj-music-test-"));
  t.after(() => rmSync(folder, { recursive: true }));
  return folder;
}

/** Each test gets its own empty database in memory and its own uploads. */
function setUp(t: TestContext) {
  const uploads = temporaryFolder(t);
  const repository = new SqliteAlbumRepository(":memory:");
  t.after(() => repository.close());
  const app = createApp(
    new AlbumService(repository),
    new MediaService(new LocalMediaStore(uploads)),
  );

  async function call(
    method: string,
    path: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ) {
    const response = await app.request(`http://localhost${path}`, {
      method,
      headers:
        body === undefined
          ? headers
          : { "content-type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    // Responses are checked by the assertions in each test.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return { status: response.status, body: (await response.json()) as any };
  }

  async function create(album: object = complete) {
    const result = await call("POST", "/admin/albums", album);
    assert.equal(result.status, 201, JSON.stringify(result.body));
    return result.body;
  }

  const act = (id: string, action: string, revision: number) =>
    call("POST", `/admin/albums/${id}/${action}`, { revision });

  async function createPublished(album: object = complete) {
    const { id, revision } = await create(album);
    const result = await act(id, "publish", revision);
    assert.equal(result.status, 200, JSON.stringify(result.body));
    return result.body;
  }

  return { app, call, create, act, createPublished };
}

const paths = (body: { error: { issues: { path: string }[] } }) =>
  body.error.issues.map((issue) => issue.path).sort();

test("a draft only needs a title and stays private", async (t) => {
  const { call, create } = setUp(t);
  const album = await create({ title: "  Café Nights  " });
  assert.equal(album.status, "draft");
  assert.equal(album.draft.title, "Café Nights");
  assert.equal(album.slug, "cafe-nights");
  assert.deepEqual(album.draft.tracks, []);

  assert.deepEqual((await call("GET", "/albums")).body.albums, []);
  const missing = await call("POST", "/admin/albums", {});
  assert.equal(missing.status, 422);
  assert.deepEqual(paths(missing.body), ["title"]);
});

test("publishing lists everything that's missing", async (t) => {
  const { create, act } = setUp(t);
  const empty = await create({ title: "Empty" });
  const result = await act(empty.id, "publish", empty.revision);
  assert.equal(result.status, 422);
  assert.deepEqual(paths(result.body), [
    "cover",
    "releaseType",
    "tracks",
    "youtubeMusicUrl",
  ]);

  const untitled = await create({
    ...complete,
    tracks: [{ id: "one", title: " " }],
  });
  const second = await act(untitled.id, "publish", untitled.revision);
  assert.deepEqual(paths(second.body), ["tracks.0.title"]);
});

test("the main song must have an MP3", async (t) => {
  const { create, act } = setUp(t);
  for (const [id, status] of [
    ["one", 422],
    ["unknown", 422],
    ["two", 200],
  ] as const) {
    const album = await create({ ...complete, mainTrackId: id });
    const result = await act(album.id, "publish", album.revision);
    assert.equal(result.status, status, id);
  }
});

test("invalid fields are rejected", async (t) => {
  const { call } = setUp(t);
  const cases: [string, object][] = [
    ["genre.zh-Hant", { genre: { en: "Rock" } }],
    ["releaseDate", { releaseDate: "2026-02-30" }],
    ["releaseType", { releaseType: "mixtape" }],
    ["slug", { slug: "Not Valid" }],
    ["cover", { cover: "https://example.com/a.jpg" }],
    ["cover", { cover: "//example.com/a.jpg" }],
    ["cover", { cover: "/covers/../secret" }],
    ["youtubeMusicUrl", { youtubeMusicUrl: "javascript:alert(1)" }],
    [
      "youtubeMusicUrl",
      { youtubeMusicUrl: "https://music.youtube.com.example.com/" },
    ],
    ["youtubeMusicUrl", { youtubeMusicUrl: "http://music.youtube.com/" }],
    ["mvUrl", { mvUrl: "https://example.com/watch" }],
    ["mvUrl", { mvUrl: "https://www.youtube.com/@channel" }],
    ["mvUrl", { mvUrl: "https://www.youtube.com/playlist?list=PLabc" }],
    ["mvUrl", { mvUrl: "https://www.youtube.com/watch?v=short" }],
    [
      "tracks.1.id",
      {
        tracks: [
          { id: "a", title: "A" },
          { id: "a", title: "B" },
        ],
      },
    ],
    ["", { unknownField: true }],
  ];
  for (const [path, fields] of cases) {
    const result = await call("POST", "/admin/albums", {
      title: "Test",
      ...fields,
    });
    assert.equal(result.status, 422, JSON.stringify(fields));
    assert.ok(paths(result.body).includes(path), JSON.stringify(result.body));
  }
});

test("every kind of YouTube video link works", async (t) => {
  const { create } = setUp(t);
  const id = "abc_DEF-123";
  for (const link of [
    `https://www.youtube.com/watch?v=${id}`,
    `https://youtube.com/watch?list=PLabc&v=${id}&t=30s`,
    `https://youtu.be/${id}?si=share`,
    `https://www.youtube.com/shorts/${id}`,
    `https://www.youtube.com/live/${id}?feature=share`,
    `https://www.youtube.com/embed/${id}`,
  ]) {
    assert.equal(youtubeVideoId(link), id, link);
    assert.equal((await create({ title: "MV", mvUrl: link })).draft.mvUrl, link);
  }
  for (const link of [
    "nonsense",
    `https://example.com/watch?v=${id}`,
    `https://youtu.be/${id}"><script>`,
    `https://www.youtube.com/watch?v=${id}/../x`,
  ])
    assert.equal(youtubeVideoId(link), null, link);
});

test("edits stay private until they're published", async (t) => {
  const { call, act, createPublished } = setUp(t);
  let album = await createPublished();
  assert.equal(album.hasUnpublishedChanges, false);

  album = (
    await call("PUT", `/admin/albums/${album.id}`, {
      revision: album.revision,
      album: { ...complete, title: "New Title" },
    })
  ).body;
  assert.equal(album.hasUnpublishedChanges, true);
  assert.equal(album.slug, "test-album", "the slug stays the same");

  const visible = async () => (await call("GET", "/albums")).body.albums[0];
  assert.equal((await visible()).title, "Test Album");
  album = (await act(album.id, "publish", album.revision)).body;
  assert.equal(album.hasUnpublishedChanges, false);
  assert.equal((await visible()).title, "New Title");
  assert.deepEqual(
    Object.keys(await visible()).sort(),
    [
      "cover",
      "genre",
      "id",
      "mainTrackId",
      "mvUrl",
      "portrait",
      "releaseDate",
      "releaseType",
      "slug",
      "title",
      "tracks",
      "youtubeMusicUrl",
    ],
    "no admin-only fields",
  );
});

test("an old tab can't overwrite newer changes", async (t) => {
  const { call, act, create } = setUp(t);
  const album = await create();
  const save = (title: string) =>
    call("PUT", `/admin/albums/${album.id}`, {
      revision: album.revision,
      album: { ...complete, title },
    });

  // Sent together, so only one can win.
  const results = await Promise.all([save("First"), save("Second")]);
  assert.deepEqual(results.map((result) => result.status).sort(), [200, 409]);
  const stale = await act(album.id, "publish", album.revision);
  assert.equal(stale.body.error.code, "revision_conflict");
  const current = (await call("GET", `/admin/albums/${album.id}`)).body;
  assert.equal(current.revision, 2);
});

test("slugs are unique, and locked after publishing", async (t) => {
  const { call, act, create, createPublished } = setUp(t);
  const album = await createPublished();
  assert.equal((await create()).slug, "test-album-2");

  const taken = await call("POST", "/admin/albums", {
    ...complete,
    slug: "test-album",
  });
  assert.equal(taken.body.error.code, "slug_taken");

  const save = (slug: string | null) =>
    call("PUT", `/admin/albums/${album.id}`, {
      revision: album.revision,
      album: { ...complete, slug },
    });
  assert.equal((await save("different")).body.error.code, "slug_locked");
  const same = await save("test-album");
  assert.equal(same.status, 200);
  assert.equal(same.body.hasUnpublishedChanges, false);

  // A title without English letters needs a slug before publishing.
  const chinese = await create({ ...complete, title: "夜之歌" });
  assert.equal(chinese.slug, null);
  const result = await act(chinese.id, "publish", chinese.revision);
  assert.deepEqual(paths(result.body), ["slug"]);
});

test("a draft's slug follows its title until it's published", async (t) => {
  const { call, create } = setUp(t);
  const album = await create();
  const saved = await call("PUT", `/admin/albums/${album.id}`, {
    revision: album.revision,
    album: { ...complete, title: "Better Name" },
  });
  assert.equal(saved.body.slug, "better-name");
});

test("hidden albums can be shown again", async (t) => {
  const { call, act, create, createPublished } = setUp(t);
  const album = await createPublished();
  const hidden = (await act(album.id, "hide", album.revision)).body;
  assert.equal(hidden.status, "hidden");
  assert.deepEqual((await call("GET", "/albums")).body.albums, []);
  const again = await act(album.id, "hide", hidden.revision);
  assert.equal(again.body.error.code, "not_published");

  const shown = (await act(album.id, "publish", hidden.revision)).body;
  assert.equal(shown.firstPublishedAt, album.firstPublishedAt);
  assert.equal((await call("GET", "/albums")).body.albums.length, 1);

  const draft = await create();
  const result = await act(draft.id, "hide", draft.revision);
  assert.equal(result.status, 409);
});

test("deleted albums go to the bin and come back private", async (t) => {
  const { call, act, createPublished } = setUp(t);
  const album = await createPublished();
  const deleted = (await act(album.id, "delete", album.revision)).body;
  assert.ok(deleted.deletedAt);
  assert.deepEqual((await call("GET", "/albums")).body.albums, []);
  assert.deepEqual((await call("GET", "/admin/albums")).body.albums, []);
  assert.equal((await call("GET", "/admin/bin")).body.albums.length, 1);
  assert.equal(
    (await act(album.id, "publish", deleted.revision)).body.error.code,
    "in_bin",
  );

  const stale = await act(album.id, "restore", album.revision);
  assert.equal(stale.body.error.code, "revision_conflict");
  const restored = (await act(album.id, "restore", deleted.revision)).body;
  assert.equal(restored.status, "hidden");
  assert.deepEqual((await call("GET", "/albums")).body.albums, []);
  const twice = await act(album.id, "restore", restored.revision);
  assert.equal(twice.body.error.code, "not_in_bin");
});

test("only albums in the bin can be deleted forever", async (t) => {
  const { call, act, createPublished } = setUp(t);
  const album = await createPublished();
  const early = await act(album.id, "delete-forever", album.revision);
  assert.equal(early.body.error.code, "not_in_bin");
  assert.equal((await call("GET", "/albums")).body.albums.length, 1);

  const binned = (await act(album.id, "delete", album.revision)).body;
  const stale = await act(album.id, "delete-forever", album.revision);
  assert.equal(stale.body.error.code, "revision_conflict");
  assert.equal((await call("GET", "/admin/bin")).body.albums.length, 1);

  const gone = await act(album.id, "delete-forever", binned.revision);
  assert.equal(gone.status, 200);
  assert.equal(gone.body.id, album.id);
  assert.deepEqual((await call("GET", "/admin/bin")).body.albums, []);
  assert.equal((await call("GET", `/admin/albums/${album.id}`)).status, 404);
  assert.equal((await act(album.id, "restore", binned.revision)).status, 404);
  assert.equal((await createPublished()).slug, "test-album", "slug is free");
});

test("album order and the first album can be changed", async (t) => {
  const { call, act, createPublished } = setUp(t);
  const a = await createPublished({ ...complete, title: "A" });
  const b = await createPublished({ ...complete, title: "B" });
  const titles = async () =>
    (await call("GET", "/albums")).body.albums.map(
      (album: { title: string }) => album.title,
    );
  const save = (order: string[], firstAlbumId: string | null = null) =>
    call("PUT", "/admin/layout", { order, firstAlbumId });

  assert.deepEqual(await titles(), ["B", "A"], "newest first by default");
  assert.equal((await save([a.id, b.id], b.id)).status, 200);
  assert.deepEqual(await titles(), ["A", "B"]);
  assert.equal((await call("GET", "/albums")).body.firstAlbumId, b.id);

  const c = await createPublished({ ...complete, title: "C" });
  assert.deepEqual(await titles(), ["C", "A", "B"], "new albums come first");
  assert.equal((await save([a.id, b.id])).status, 409, "missing an album");
  assert.equal((await save([a.id, a.id, b.id])).status, 409, "repeated");
  assert.equal((await save([c.id, a.id, b.id], "unknown")).status, 422);

  // Visitors shouldn't be sent to an album they can't see.
  await act(b.id, "hide", b.revision);
  assert.equal((await call("GET", "/albums")).body.firstAlbumId, null);
});

test("other websites and bad requests are refused", async (t) => {
  const { app, call } = setUp(t);
  const draft = { title: "Test" };
  const post = (headers: Record<string, string>) =>
    call("POST", "/admin/albums", draft, headers);

  assert.equal((await post({ origin: "https://example.com" })).status, 403);
  assert.equal((await post({ origin: "null" })).status, 403);
  assert.equal(
    (await post({ origin: "http://localhost.example.com" })).status,
    403,
  );
  assert.equal((await post({ host: "example.com:4000" })).status, 403);
  assert.equal((await post({ "content-type": "text/plain" })).status, 415);
  assert.equal((await post({ origin: "http://localhost:3000" })).status, 201);
  assert.equal((await app.request("http://example.com/albums")).status, 403);

  const broken = await app.request("http://localhost/admin/albums", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{",
  });
  assert.equal(broken.status, 400);
  const large = await call("POST", "/admin/albums", {
    title: "x".repeat(1024 * 1024),
  });
  assert.equal(large.status, 413);
  assert.equal((await call("GET", "/nope")).status, 404);
  assert.equal((await call("GET", "/admin/albums/nope")).status, 404);
});

/** A silent MP3. Each frame is 417 bytes and about 0.026 seconds. */
function silentMp3(seconds: number) {
  const frame = Buffer.alloc(417);
  frame.set([0xff, 0xfb, 0x90, 0xc0]);
  return Buffer.concat(Array(Math.round(seconds / (1152 / 44100))).fill(frame));
}

const solid = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: "#7d3ff0" } });

function uploader(app: ReturnType<typeof createApp>) {
  return async (
    kind: string,
    data: Buffer,
    type = "application/octet-stream",
  ) => {
    const response = await app.request(
      `http://localhost/admin/uploads/${kind}`,
      {
        method: "POST",
        headers: { "content-type": type },
        body: new Uint8Array(data),
      },
    );
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return { status: response.status, body: (await response.json()) as any };
  };
}

test("images are checked, cleaned and can be used in an album", async (t) => {
  const { app, create, act } = setUp(t);
  const upload = uploader(app);

  const photo = await solid(1600, 1600)
    .withExif({ IFD0: { Copyright: "PRIVATE-DETAIL" } })
    .jpeg()
    .toBuffer();
  assert.ok(photo.includes("PRIVATE-DETAIL"));
  const cover = await upload("cover", photo);
  assert.equal(cover.status, 201);
  assert.match(cover.body.path, /^\/media\/images\/[0-9a-f-]{36}\.webp$/);
  assert.deepEqual(cover.body.warnings, []);

  const served = await app.request(`http://localhost${cover.body.path}`);
  const saved = Buffer.from(await served.arrayBuffer());
  assert.equal(served.headers.get("content-type"), "image/webp");
  assert.equal(served.headers.get("x-content-type-options"), "nosniff");
  assert.ok(!saved.includes("PRIVATE-DETAIL"), "hidden details are removed");
  assert.equal((await sharp(saved).metadata()).width, 1600);

  const album = await create({ ...complete, cover: cover.body.path });
  assert.equal((await act(album.id, "publish", 1)).status, 200);

  const small = await upload("cover", await solid(800, 600).png().toBuffer());
  assert.equal(small.body.warnings.length, 2, "wrong shape and too small");
  const huge = await upload("cover", await solid(4000, 4000).png().toBuffer());
  const shrunk = await app.request(`http://localhost${huge.body.path}`);
  const size = await sharp(Buffer.from(await shrunk.arrayBuffer())).metadata();
  assert.equal(size.width, 3000);
  const portrait = await solid(1600, 2000).webp().toBuffer();
  assert.deepEqual((await upload("portrait", portrait)).body.warnings, []);
});

test("full songs can be uploaded and played in parts", async (t) => {
  const { app } = setUp(t);
  const upload = uploader(app);
  // Over 3 MB, and longer than the old 30-second limit.
  const clip = silentMp3(250);
  assert.ok(clip.length > 3 * 1024 * 1024);
  const good = await upload("audio", clip);
  assert.equal(good.status, 201, JSON.stringify(good.body));
  assert.match(good.body.path, /^\/media\/audio\/[0-9a-f-]{36}\.mp3$/);

  const get = (range?: string) =>
    app.request(`http://localhost${good.body.path}`, {
      headers: range ? { range } : {},
    });
  const whole = await get();
  assert.equal(whole.status, 200);
  assert.equal(whole.headers.get("content-length"), String(clip.length));
  assert.ok(Buffer.from(await whole.arrayBuffer()).equals(clip));
  const head = await app.request(`http://localhost${good.body.path}`, {
    method: "HEAD",
  });
  assert.equal(head.status, 200);
  assert.equal(head.headers.get("content-length"), String(clip.length));
  for (const [range, length, content] of [
    ["bytes=0-99", 100, `bytes 0-99/${clip.length}`],
    [
      "bytes=100-",
      clip.length - 100,
      `bytes 100-${clip.length - 1}/${clip.length}`,
    ],
    [
      "bytes=-50",
      50,
      `bytes ${clip.length - 50}-${clip.length - 1}/${clip.length}`,
    ],
  ] as const) {
    const part = await get(range);
    assert.equal(part.status, 206, range);
    assert.equal(part.headers.get("content-range"), content);
    assert.equal(part.headers.get("content-length"), String(length));
    const from = Number(/\d+/.exec(content)![0]);
    assert.ok(
      Buffer.from(await part.arrayBuffer()).equals(
        clip.subarray(from, from + length),
      ),
    );
  }
  assert.equal((await get("bytes=99999999-")).status, 416);
});

test("only a song's audio is saved", async (t) => {
  const { app } = setUp(t);
  const upload = uploader(app);
  const clip = silentMp3(5);
  const secret = Buffer.from("<script>PRIVATE-DETAIL</script>");
  const size = Buffer.from([0, 0, 0, secret.length]);
  const tag = Buffer.concat([Buffer.from("ID3\x04\0\0"), size, secret]);
  const endTag = Buffer.alloc(128);
  endTag.write("TAGPRIVATE-DETAIL");

  const song = await upload("audio", Buffer.concat([tag, tag, clip, endTag]));
  assert.equal(song.status, 201, JSON.stringify(song.body));
  const saved = await app.request(`http://localhost${song.body.path}`);
  assert.ok(Buffer.from(await saved.arrayBuffer()).equals(clip));
});

test("every kind of MP3 is recognised", () => {
  for (const [header, length] of [
    [[0xff, 0xfb, 0x90, 0xc0], 417], // MPEG-1, 128 kbps, 44.1 kHz
    [[0xff, 0xfb, 0x92, 0xc0], 418], // The same with padding
    [[0xff, 0xfa, 0xe4, 0x00], 960], // MPEG-1, 320 kbps, 48 kHz, with CRC
    [[0xff, 0xf3, 0x80, 0xc0], 208], // MPEG-2, 64 kbps, 22.05 kHz
    [[0xff, 0xe3, 0x80, 0xc0], 417], // MPEG-2.5, 64 kbps, 11.025 kHz
  ] as const) {
    const frame = Buffer.alloc(length);
    frame.set(header);
    const song = Buffer.concat(Array(20).fill(frame));
    assert.equal(findMp3Audio(song)?.length, song.length, String(header));
  }
});

test("files made to slow down the MP3 check are handled quickly", () => {
  const size = maxUploadMegabytes.audio * 1024 * 1024;
  const started = Date.now();
  for (const pattern of [[0xff], [0xff, 0xfb], [0x49, 0x44, 0x33, 4, 0, 0, 0]]) {
    const file = Buffer.alloc(size, Buffer.from(pattern));
    assert.equal(findMp3Audio(file), null);
  }
  // Usually well under 2 seconds. The old parser took minutes for each one.
  assert.ok(Date.now() - started < 15_000);
});

test("deleting forever removes files that nothing else uses", async (t) => {
  const { app, call, create, act } = setUp(t);
  const upload = uploader(app);
  const image = await solid(50, 50).png().toBuffer();
  const add = async (kind: string, data = image) =>
    (await upload(kind, data)).body.path as string;
  const exists = async (path: string) =>
    (await app.request(`http://localhost${path}`)).status === 200;

  const oldCover = await add("cover");
  const newCover = await add("cover");
  const portrait = await add("portrait");
  const audio = await add("audio", silentMp3(5));
  const album = {
    ...complete,
    cover: oldCover,
    portrait,
    tracks: [{ id: "one", title: "Song", audio }],
  };

  // The published version still has the old cover, and the draft has a new one.
  const { id } = await create(album);
  await act(id, "publish", 1);
  await call("PUT", `/admin/albums/${id}`, {
    revision: 2,
    album: { ...album, cover: newCover },
  });
  // Another album, also in the bin, uses the same portrait.
  const other = await create({ title: "Other", portrait });
  await act(other.id, "delete", 1);

  await act(id, "delete", 3);
  for (const path of [oldCover, newCover, portrait, audio])
    assert.ok(await exists(path), "the bin keeps every file");

  assert.equal((await act(id, "delete-forever", 4)).status, 200);
  for (const path of [oldCover, newCover, audio])
    assert.ok(!(await exists(path)), "unused files are deleted");
  assert.ok(await exists(portrait), "the other album still needs this");

  await act(other.id, "delete-forever", 2);
  assert.ok(!(await exists(portrait)));
});

test("unsafe and fake uploads are refused", async (t) => {
  const { app } = setUp(t);
  const upload = uploader(app);
  const image = await solid(50, 50).png().toBuffer();
  const svg = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><script>alert(1)</script></svg>',
  );
  const gif = await solid(50, 50).gif().toBuffer();
  const text = Buffer.from("<script>alert(1)</script>");

  for (const file of [svg, gif, text, silentMp3(5), image.subarray(0, 60)])
    assert.equal((await upload("cover", file)).status, 422);
  // A few real frames in front of something else, and too few frames.
  const disguised = Buffer.concat([silentMp3(1), Buffer.alloc(100_000)]);
  // A tag that claims to be much bigger than the file.
  const badTag = Buffer.from("ID3\x04\0\0\x7f\x7f\x7f\x7f");
  const wav = Buffer.concat([Buffer.from("RIFF\0\0\0\0WAVE"), Buffer.alloc(9999)]);
  for (const file of [
    image,
    text,
    wav,
    disguised,
    silentMp3(0.1),
    badTag,
    Buffer.from("ID3"),
    Buffer.alloc(0),
  ])
    assert.equal((await upload("audio", file)).status, 422);
  assert.equal((await upload("video", image)).status, 422);
  assert.equal((await upload("cover", image, "image/png")).status, 415);
  const large = Buffer.alloc(20 * 1024 * 1024 + 1);
  assert.equal((await upload("cover", large)).status, 413);
  const largeSong = Buffer.alloc(50 * 1024 * 1024 + 1);
  assert.equal((await upload("audio", largeSong)).status, 413);
  // The size is also counted when it isn't given up front.
  const unknownSize = await app.request(
    "http://localhost/admin/uploads/audio",
    {
      method: "POST",
      headers: { "content-type": "application/octet-stream" },
      body: new Blob([largeSong]).stream(),
      duplex: "half",
    } as RequestInit,
  );
  assert.equal(unknownSize.status, 413);
  assert.equal(unknownSize.headers.get("connection"), "close");

  for (const path of [
    "images/nope.webp",
    "images/..%2F..%2Ftest.sqlite",
    "..%5C..%5Cdata/rj-music.sqlite",
    "audio/00000000-0000-0000-0000-000000000000.mp3",
    "images/00000000-0000-0000-0000-000000000000.mp3",
  ]) {
    const response = await app.request(`http://localhost/media/${path}`);
    assert.equal(response.status, 404, path);
  }
});

test("Swagger lists every request", (t) => {
  const { app } = setUp(t);
  const real = app.routes
    .filter(({ method, path }) => method !== "ALL" && !path.startsWith("/docs"))
    .filter(({ path }) => path !== "/openapi.json")
    .map(({ method, path }) => `${method} ${path.replace(/:(\w+)/g, "{$1}")}`);
  const listed = Object.entries(openApiDocument.paths).flatMap(
    ([path, methods]) =>
      Object.keys(methods)
        .filter((method) => method !== "parameters")
        .map((method) => `${method.toUpperCase()} ${path}`),
  );
  assert.deepEqual([...new Set(real)].sort(), listed.sort());

  // Every reference must point to a schema that exists.
  const schemas = Object.keys(openApiDocument.components.schemas);
  const references = JSON.stringify(openApiDocument).matchAll(
    /"\$ref":"([^"]+)"/g,
  );
  for (const [, reference = ""] of references)
    assert.ok(
      schemas.includes(reference.replace("#/components/schemas/", "")),
      reference,
    );
});

test("Swagger only serves its own files, and only locally", async (t) => {
  const { app } = setUp(t);
  const get = (path: string, headers = {}) =>
    app.request(`http://localhost${path}`, { headers });

  const page = await get("/docs");
  assert.equal(page.status, 200);
  assert.doesNotMatch(await page.text(), /https?:\/\//, "nothing from outside");
  for (const file of ["swagger-ui.css", "swagger-ui-bundle.js"])
    assert.equal((await get(`/docs/${file}`)).status, 200, file);
  for (const file of [
    "package.json",
    "constructor",
    "..%2Fpackage.json",
    "..%5Cpackage.json",
  ])
    assert.equal((await get(`/docs/${file}`)).status, 404, file);
  for (const path of ["/docs", "/openapi.json"]) {
    const response = await get(path, { origin: "https://example.com" });
    assert.equal(response.status, 403, path);
  }
});

test("songs saved as previews are kept when the database is upgraded", async (t) => {
  const file = join(temporaryFolder(t), "test.sqlite");
  const title = 'A "preview": of "mainPreviewTrackId":';
  const old = {
    title,
    mainPreviewTrackId: "one",
    tracks: [{ id: "one", title, preview: "/media/one.mp3" }],
  };
  const upgraded = {
    title,
    mainTrackId: "one",
    tracks: [{ id: "one", title, audio: "/media/one.mp3" }],
  };

  // Put a new database back to how it was before the upgrade.
  new SqliteAlbumRepository(file).close();
  const db = new DatabaseSync(file);
  const insert = db.prepare(
    "INSERT INTO albums VALUES (?, NULL, 'draft', 1, ?, ?, '', '', NULL, NULL)",
  );
  insert.run("both", JSON.stringify(old), JSON.stringify(old));
  insert.run("draft", JSON.stringify(old), null);
  db.exec("PRAGMA user_version = 1");
  db.close();

  const repository = new SqliteAlbumRepository(file);
  const both = await repository.get("both");
  const draft = await repository.get("draft");
  repository.close();
  assert.deepEqual(both?.draft, upgraded);
  assert.deepEqual(both?.published, upgraded);
  assert.deepEqual(draft?.draft, upgraded);
  assert.equal(draft?.published, null);
});

test("albums are still there after a restart", async (t) => {
  const folder = temporaryFolder(t);
  const file = join(folder, "test.sqlite");
  const media = new MediaService(new LocalMediaStore(folder));
  const request = (app: ReturnType<typeof createApp>, init?: RequestInit) =>
    app.request("http://localhost/admin/albums", init);

  const before = new SqliteAlbumRepository(file);
  const created = await request(createApp(new AlbumService(before), media), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(complete),
  });
  before.close();

  // Opening it again also checks that migrations don't run twice.
  const after = new SqliteAlbumRepository(file);
  const listed = await request(createApp(new AlbumService(after), media));
  after.close();
  assert.deepEqual(await listed.json(), { albums: [await created.json()] });
});
