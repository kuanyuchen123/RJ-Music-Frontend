import { loadCatalog } from "@/lib/catalog";

/** Lets the browser try again if the server couldn't load the albums. */
export async function GET() {
  const catalog = await loadCatalog();
  const headers = { "cache-control": "no-store" };
  return catalog
    ? Response.json(catalog, { headers })
    : Response.json({ error: "unavailable" }, { status: 503, headers });
}
