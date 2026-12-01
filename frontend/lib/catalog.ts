import "server-only";
import { publicCatalogSchema, type PublicCatalog } from "@rj-music/shared";
import { connection } from "next/server";
import { apiUrl } from "./api-url";

const TIMEOUT_MS = 5000;

/** Loads the published albums. Gives back null if they couldn't be loaded. */
export async function loadCatalog(): Promise<PublicCatalog | null> {
  // Keep this outside the try block. It's how Next.js knows not to load the
  // albums during a build, and catching it would save the error page instead.
  await connection();

  try {
    const response = await fetch(new URL("/albums", apiUrl), {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`The API returned ${response.status}.`);
    return publicCatalogSchema.parse(await response.json());
  } catch (error) {
    // The details are only for the server's log, not visitors.
    console.error("Couldn't load albums from the API.", error);
    return null;
  }
}
