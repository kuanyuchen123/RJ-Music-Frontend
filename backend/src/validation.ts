import type { z } from "zod";
import { AppError } from "./errors";

/** Checks a value, listing every problem so a form can show them together. */
export function parse<Schema extends z.ZodType>(
  schema: Schema,
  value: unknown,
  message = "Some fields aren't valid.",
): z.output<Schema> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new AppError(
    422,
    "invalid",
    message,
    result.error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    })),
  );
}
