import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

/** Where uploads are kept. For S3, write another version of this. */
export interface MediaStore {
  save(name: string, data: Uint8Array): Promise<void>;
  read(name: string): Promise<Uint8Array | null>;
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

  async read(name: string) {
    try {
      return await readFile(this.path(name));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  async delete(name: string) {
    await rm(this.path(name), { force: true });
  }

  private path(name: string) {
    if (!mediaType(name)) throw new Error("Invalid media name");
    return join(this.folder, name);
  }
}
