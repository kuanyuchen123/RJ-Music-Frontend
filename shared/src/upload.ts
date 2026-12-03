import { z } from "zod";

export const uploadKinds = ["cover", "portrait", "audio"] as const;
export const uploadKindSchema = z.enum(uploadKinds);

/**
 * The biggest file allowed, in MB. The admin page checks this before uploading,
 * and the API always checks it too. 50 MB is about 20 minutes of the
 * highest-quality MP3.
 */
export const maxUploadMegabytes = {
  cover: 20,
  portrait: 20,
  audio: 50,
} satisfies Record<z.output<typeof uploadKindSchema>, number>;

export const uploadResultSchema = z.object({
  /** Add this to the album, for example as its cover. */
  path: z.string(),
  /** The file was saved, but it could look better. */
  warnings: z.array(z.string()),
});

export type UploadKind = z.output<typeof uploadKindSchema>;
export type UploadResult = z.output<typeof uploadResultSchema>;
