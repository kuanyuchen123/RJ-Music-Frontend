import { createReadStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { Readable } from "node:stream";

/** Where uploads are kept. For S3, write another version of this. */
export interface MediaStore {
  save(name: string, data: Uint8Array): Promise<void>;
  /** In bytes, or null if there's no such file. */
  size(name: string): Promise<number | null>;
  /**
   * Reads from `start` to `end`, including both, without loading it all into
   * memory. Always read or cancel the result, or the file stays open.
   */
  read(name: string, start: number, end: number): ReadableStream<Uint8Array>;
  /** Does nothing if the file is already gone. */
  delete(name: string): Promise<void>;
}

const contentTypes = { webp: "image/webp", mp3: "audio/mpeg" };

// The API chooses every name, so anything else can't be an upload. This also
// means a name can't lead outside the uploads folder.
const namePattern = /^(?:images\/[0-9a-f-]{36}\.(webp)|audio\/[0-9a-f-]{36}\.(mp3))$/;

/** The file's content type, or null if it isn't a name the API would use. */
export function mediaType(name: string) {
  const match = namePattern.exec(name);
  const extension = match?.[1] ?? match?.[2];
  return extension ? contentTypes[extension as keyof typeof contentTypes] : null;
}

export class LocalMediaStore implements MediaStore {
  constructor(private readonly folder: string) {}

  async save(name: string, data: Uint8Array) {
    const path = this.path(name);
    await mkdir(dirname(path), { recursive: true });
    // wx fails rather than replacing a file that's already there.
    await writeFile(path, data, { flag: "wx" });
  }

  async size(name: string) {
    try {
      return (await stat(this.path(name))).size;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  read(name: string, start: number, end: number) {
    const file = createReadStream(this.path(name), { start, end });
    return Readable.toWeb(file) as ReadableStream<Uint8Array>;
  }

  async delete(name: string) {
    await rm(this.path(name), { force: true });
  }

  private path(name: string) {
    if (!mediaType(name)) throw new Error("Invalid media name");
    return join(this.folder, name);
  }
}
