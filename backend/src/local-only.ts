import type { MiddlewareHandler } from "hono";
import { AppError } from "./errors";

const localHosts = new Set(["localhost", "127.0.0.1"]);

function isLocal(url: string) {
  try {
    return localHosts.has(new URL(url).hostname);
  } catch {
    return false;
  }
}

/**
 * Stops other websites open in your browser from using the API. The server only
 * accepts connections from this computer, but your browser is on it too.
 * This isn't a login, so don't rely on it once the API is online.
 */
export const localOnly: MiddlewareHandler = async (c, next) => {
  const host = c.req.header("host");
  const origin = c.req.header("origin");
  if (!isLocal(host ? `http://${host}` : c.req.url))
    throw new AppError(403, "local_only", "This API only works locally.");
  if (origin && !isLocal(origin))
    throw new AppError(403, "local_only", "Other websites can't use this API.");
  await next();
};
