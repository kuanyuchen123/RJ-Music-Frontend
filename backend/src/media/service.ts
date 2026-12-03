import { randomUUID } from "node:crypto";
import type { UploadKind, UploadResult } from "@rj-music/shared";
import sharp, { type OutputInfo } from "sharp";
import { AppError } from "../errors";
import { findMp3Audio } from "./mp3";
import { mediaType, type MediaStore } from "./store";

const MAX_IMAGE_PIXELS = 50_000_000;
const MAX_IMAGE_SIDE = 3000;

const imageRules = {
  cover: { width: 1, height: 1, shape: "square", best: [1500, 1500] },
  portrait: { width: 4, height: 5, shape: "4:5", best: [1600, 2000] },
} as const;

const invalid = (message: string) =>
  new AppError(422, "invalid_file", message);

/**
 * Checks uploads by their contents. File names and types can be faked. The size
 * is limited in app.ts, before the file is read.
 */
export class MediaService {
  constructor(private readonly store: MediaStore) {}

  upload(kind: UploadKind, data: Uint8Array): Promise<UploadResult> {
    if (data.byteLength === 0) throw invalid("The file is empty.");
    return kind === "audio"
      ? this.saveAudio(data)
      : this.saveImage(kind, data);
  }

  async find(name: string) {
    const type = mediaType(name);
    const size = type ? await this.store.size(name) : null;
    if (!type || size === null)
      throw new AppError(404, "not_found", "File not found.");
    return { type, size };
  }

  /** Reads part of a file as it's needed. `end` is included. */
  read(name: string, start: number, end: number) {
    return this.store.read(name, start, end);
  }

  /**
   * Deletes uploads. Other paths, such as the site's own covers, are left alone.
   * A file that can't be deleted is only logged, because by now nothing uses it.
   */
  async remove(paths: string[]) {
    for (const path of paths) {
      const name = path.replace(/^\/media\//, "");
      if (name === path || !mediaType(name)) continue;
      try {
        await this.store.delete(name);
      } catch (error) {
        console.error(`Couldn't delete ${path}.`, error);
      }
    }
  }

  private async saveImage(
    kind: "cover" | "portrait",
    data: Uint8Array,
  ): Promise<UploadResult> {
    const options = { limitInputPixels: MAX_IMAGE_PIXELS };
    let output: { data: Buffer; info: OutputInfo };
    try {
      const { format } = await sharp(data, options).metadata();
      if (!["jpeg", "png", "webp"].includes(format ?? ""))
        throw new Error("Unsupported format");
      // Saving a new copy drops hidden details, such as where a photo was
      // taken, and anything else added to the file. rotate() is needed because
      // the photo's rotation is one of those details.
      output = await sharp(data, options)
        .rotate()
        .resize({
          width: MAX_IMAGE_SIDE,
          height: MAX_IMAGE_SIDE,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 88 })
        .toBuffer({ resolveWithObject: true });
    } catch {
      throw invalid("Use a JPEG, PNG or WebP image under 50 megapixels.");
    }

    const { width, height } = output.info;
    const rules = imageRules[kind];
    const [bestWidth, bestHeight] = rules.best;
    const warnings: string[] = [];
    const ratio = width / height / (rules.width / rules.height);
    if (ratio < 0.98 || ratio > 1.02)
      warnings.push(
        `This image is ${width}×${height}. It should be ${rules.shape}, so its edges will be cropped.`,
      );
    if (width < bestWidth || height < bestHeight)
      warnings.push(
        `This image is ${width}×${height}. At least ${bestWidth}×${bestHeight} will look sharper.`,
      );

    const name = `images/${randomUUID()}.webp`;
    await this.store.save(name, output.data);
    return { path: `/media/${name}`, warnings };
  }

  private async saveAudio(data: Uint8Array): Promise<UploadResult> {
    // Like images, only what's needed is kept. This drops hidden details and
    // anything else added before or after the audio.
    const audio = findMp3Audio(data);
    if (!audio) throw invalid("Use an MP3 file.");

    const name = `audio/${randomUUID()}.mp3`;
    await this.store.save(name, audio);
    return { path: `/media/${name}`, warnings: [] };
  }
}
