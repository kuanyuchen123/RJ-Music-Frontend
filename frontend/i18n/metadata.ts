import type { Metadata } from "next";
import { getLocale } from "@/lib/server-preferences";
import { dictionaries, type Dictionary } from "./dictionaries";

/** The live site's address, such as https://example.com. Set when deploying. */
const siteUrl = process.env.SITE_URL;

/**
 * The description and main address of a page. Titles are in PageTitle so they
 * can change with the language without loading the page again.
 */
export async function pageMetadata(
  path: string,
  getDescription: (dict: Dictionary) => string,
): Promise<Metadata> {
  return {
    description: getDescription(dictionaries[await getLocale()]),
    // Needs the full site address, so it's left out until SITE_URL is set.
    ...(siteUrl
      ? { metadataBase: new URL(siteUrl), alternates: { canonical: path } }
      : {}),
  };
}
