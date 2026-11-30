import type { Metadata } from "next";
import { defaultLocale, locales, localePath, type Locale } from "./config";

/** The live site's address, such as https://example.com. Set when deploying. */
export const siteUrl = process.env.SITE_URL;

/**
 * Tells search engines about each language version of a page. These links need
 * the full site address, so they're left out until SITE_URL is set.
 */
export function languageLinks(
  locale: Locale,
  path: string,
): Metadata["alternates"] {
  if (!siteUrl) return undefined;
  return {
    canonical: localePath(locale, path),
    languages: {
      ...Object.fromEntries(
        locales.map((item) => [item, localePath(item, path)]),
      ),
      "x-default": localePath(defaultLocale, path),
    },
  };
}
