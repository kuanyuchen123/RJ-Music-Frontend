import type { Locale } from "./config";
import en from "./dictionaries/en.json";
import zhHant from "./dictionaries/zh-Hant.json";

/** English sets the shape, so a missing translation fails the build. */
export type Dictionary = typeof en;

/**
 * Both languages are sent to the browser. They're small, and it means switching
 * doesn't have to wait for the server.
 */
export const dictionaries: Record<Locale, Dictionary> = {
  en,
  "zh-Hant": zhHant,
};
