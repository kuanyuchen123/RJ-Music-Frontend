import { randomUUID } from "node:crypto";
import type { UploadKind, UploadResult } from "@rj-music/shared";
import { parseBuffer } from "music-metadata";
import sharp, { type OutputInfo } from "sharp";
import { AppError } from "../errors";
import { mediaType, type MediaStore } from "./store";

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
const MAX_AUDIO_BYTES = 3 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 50_000_000;
const MAX_IMAGE_SIDE = 3000;
// MP3 encoders add a little silence, so a 30-second clip runs slightly over.
const MAX_SECONDS = 30.5;

const imageRules = {
  cover: { width: 1, height: 1, shape: "square", best: [1500, 1500] },
  portrait: { width: 4, height: 5, shape: "4:5", best: [1600, 2000] },
} as const;

const invalid = (message: string) =>
  new AppError(422, "invalid_file", message);

/** Checks uploads by their contents. File names and types can be faked. */
export class MediaService {
  constructor(private readonly store: MediaStore) {}

  upload(kind: UploadKind, data: Uint8Array): Promise<UploadResult> {
    if (data.byteLength === 0) throw invalid("The file is empty.");
    return kind === "preview"
      ? this.savePreview(data)
      : this.saveImage(kind, data);
  }

  async read(name: string) {
    const type = mediaType(name);
    const data = type ? await this.store.read(name) : null;
    if (!type || !data) throw new AppError(404, "not_found", "File not found.");
    return { type, data };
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

  private async savePreview(data: Uint8Array): Promise<UploadResult> {
    if (data.byteLength > MAX_AUDIO_BYTES)
      throw invalid("Previews must be under 3 MB.");

    let codec: string | undefined;
    let seconds: number | undefined;
    try {
      const { format } = await parseBuffer(
        data,
        { mimeType: "audio/mpeg" },
        { duration: true, skipCovers: true },
      );
      codec = format.codec;
      seconds = format.duration;
    } catch {
      // Handled below, the same as any other file that isn't an MP3.
    }
    if (!codec || !/layer 3/i.test(codec) || !seconds)
      throw invalid("Use an MP3 file.");
    if (seconds > MAX_SECONDS)
      throw invalid(
        `Previews can be up to 30 seconds. This one is ${Math.round(seconds)} seconds.`,
      );

    const name = `audio/${randomUUID()}.mp3`;
    await this.store.save(name, data);
    return { path: `/media/${name}`, warnings: [] };
  }
}
