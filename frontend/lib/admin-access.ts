import "server-only";

const localHosts = new Set(["localhost", "127.0.0.1"]);

function isLocal(url: string) {
  try {
    return localHosts.has(new URL(url).hostname);
  } catch {
    return false;
  }
}

/**
 * Decides whether a request can use the admin page. There's no login yet, so
 * it's only for development on this computer.
 *
 * This isn't a replacement for a login. Headers can be faked by anyone who can
 * reach the server, so `npm run dev` also refuses connections from other
 * devices (-H 127.0.0.1). Don't remove either, or set ADMIN_ENABLED on a live
 * site, until there's a login.
 */
export function canUseAdmin(headers: Headers) {
  const enabled =
    process.env.NODE_ENV === "development" ||
    process.env.ADMIN_ENABLED === "true";
  if (!enabled) return false;

  // Stops another website from pointing its own address at this computer. The
  // second header is checked too because a tunnel or proxy can change the first.
  const host = headers.get("host");
  const forwardedHost = headers.get("x-forwarded-host");
  if (!host || !isLocal(`http://${host}`)) return false;
  if (forwardedHost && !isLocal(`http://${forwardedHost}`)) return false;

  // Stops other websites open in the browser from sending changes. The port
  // must match too, so other local sites can't either.
  const origin = headers.get("origin");
  if (origin && (!isLocal(origin) || new URL(origin).host !== host))
    return false;
  const site = headers.get("sec-fetch-site");
  return site !== "cross-site" && site !== "same-site";
}
