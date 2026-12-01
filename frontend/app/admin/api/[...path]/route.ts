import { canUseAdmin } from "@/lib/admin-access";
import { apiUrl } from "@/lib/api-url";

// Image uploads can take a few seconds to process.
const TIMEOUT_MS = 30_000;

const fail = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status });

/**
 * Passes requests from the admin page to the API, so the browser only ever
 * talks to this site. Only reaches the API's /admin requests.
 */
async function forward(
  request: Request,
  { params }: RouteContext<"/admin/api/[...path]">,
) {
  if (!canUseAdmin(request.headers))
    return fail(404, "not_found", "Not found.");

  const { path } = await params;
  // Simple names only, so a path can't lead anywhere else in the API.
  if (!path.every((part) => /^[\w-]+$/.test(part)))
    return fail(404, "not_found", "Not found.");

  const type = request.headers.get("content-type");
  const hasBody = request.method !== "GET";
  let response: Response;
  try {
    response = await fetch(new URL(`/admin/${path.join("/")}`, apiUrl), {
      method: request.method,
      headers: type ? { "content-type": type } : {},
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      // Passed along as it arrives. The API limits the size. Node needs duplex
      // for this, but TypeScript doesn't know about it.
      ...(hasBody ? { body: request.body, duplex: "half" } : {}),
    } as RequestInit);
  } catch (error) {
    console.error("The admin page couldn't reach the API.", error);
    return fail(
      502,
      "api_unavailable",
      "Can't reach the API. Is `npm run api` running?",
    );
  }

  return new Response(response.body, {
    status: response.status,
    headers: {
      "content-type":
        response.headers.get("content-type") ?? "application/json",
      "cache-control": "no-store",
    },
  });
}

export { forward as GET, forward as POST, forward as PUT };
