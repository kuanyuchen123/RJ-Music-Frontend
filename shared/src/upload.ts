import { z } from "zod";

export const uploadKinds = ["cover", "portrait", "preview"] as const;
export const uploadKindSchema = z.enum(uploadKinds);

export const uploadResultSchema = z.object({
  /** Add this to the album, for example as its cover. */
  path: z.string(),
  /** The file was saved, but it could look better. */
  warnings: z.array(z.string()),
});

export type UploadKind = z.output<typeof uploadKindSchema>;
export type UploadResult = z.output<typeof uploadResultSchema>;
