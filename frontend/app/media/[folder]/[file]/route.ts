import { apiUrl } from "@/lib/api-url";

const TIMEOUT_MS = 15_000;
const passedHeaders = [
  "content-type",
  "content-range",
  "content-length",
  "accept-ranges",
];

/**
 * Serves uploaded files from the API. On AWS, CloudFront can send /media/*
 * straight to S3 instead, so the links saved with albums won't change.
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/media/[folder]/[file]">,
) {
  const { folder, file } = await params;
  // The API only finds names it made, so this just avoids pointless requests.
  if (!/^\w+$/.test(folder) || !/^[0-9a-f-]+\.\w+$/.test(file))
    return new Response("Not found", { status: 404 });

  const range = request.headers.get("range");
  let response: Response;
  try {
    response = await fetch(new URL(`/media/${folder}/${file}`, apiUrl), {
      headers: range ? { range } : {},
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    console.error("Couldn't load an uploaded file from the API.", error);
    return new Response("Unavailable", { status: 502 });
  }
  if (!response.ok)
    return new Response(response.status === 416 ? null : "Not found", {
      status: response.status === 416 ? 416 : 404,
    });

  const headers = new Headers({
    "cache-control": "public, max-age=31536000, immutable",
    "x-content-type-options": "nosniff",
  });
  for (const name of passedHeaders) {
    const value = response.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(response.body, { status: response.status, headers });
}
