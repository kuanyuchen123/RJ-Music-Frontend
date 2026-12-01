import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { Hono } from "hono";
import { openApiDocument } from "./openapi";

const swaggerFolder = dirname(
  createRequire(import.meta.url).resolve("swagger-ui-dist/package.json"),
);

// Only these files are served. They come from this computer because any script
// on the page can use the admin API, which has no login.
const assets: Record<string, string> = {
  "swagger-ui.css": "text/css; charset=utf-8",
  "swagger-ui-bundle.js": "text/javascript; charset=utf-8",
};

// validatorUrl: null stops Swagger from sending the API's address to its
// online checker.
const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>RJ Music API</title>
    <link rel="icon" href="data:," />
    <link rel="stylesheet" href="/docs/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="/docs/swagger-ui-bundle.js"></script>
    <script>
      SwaggerUIBundle({
        url: "/openapi.json",
        dom_id: "#swagger-ui",
        validatorUrl: null,
      });
    </script>
  </body>
</html>
`;

/** Swagger at /docs and the API description at /openapi.json. */
export const docs = new Hono()
  .get("/openapi.json", (c) => c.json(openApiDocument))
  .get("/docs", (c) => c.html(page))
  .get("/docs/:file", async (c) => {
    const file = c.req.param("file");
    const type = Object.hasOwn(assets, file) ? assets[file] : undefined;
    if (!type) return c.notFound();
    const content = await readFile(join(swaggerFolder, file), "utf8");
    return c.body(content, 200, { "content-type": type });
  });
