import "server-only";
import type { Locale } from "./config";
import type en from "./dictionaries/en.json";

/** English sets the shape, so a missing translation fails the build. */
export type Dictionary = typeof en;

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./dictionaries/en.json").then((module) => module.default),
  "zh-Hant": () =>
    import("./dictionaries/zh-Hant.json").then((module) => module.default),
};

export function getDictionary(locale: Locale) {
  return dictionaries[locale]();
}
