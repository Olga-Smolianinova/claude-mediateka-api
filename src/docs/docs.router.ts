import { fileURLToPath } from "node:url";
import { Router } from "express";

const OPENAPI_FILE = fileURLToPath(
  new URL("../../docs/openapi.yaml", import.meta.url),
);

function swaggerUiFile(name: string): string {
  return fileURLToPath(import.meta.resolve(`swagger-ui-dist/${name}`));
}

const SWAGGER_UI_CSS = swaggerUiFile("swagger-ui.css");
const SWAGGER_UI_JS = swaggerUiFile("swagger-ui-bundle.js");

// Asset paths are absolute, so that the page works at /docs and /docs/.
const PAGE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Mediateka API</title>
    <link rel="stylesheet" href="/docs/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="/docs/swagger-ui-bundle.js"></script>
    <script>
      window.ui = SwaggerUIBundle({
        url: "/docs/openapi.yaml",
        dom_id: "#swagger-ui",
        validatorUrl: null,
      });
    </script>
  </body>
</html>
`;

export const docsRouter = Router();

docsRouter.get("/", (_req, res) => {
  res.type("html").send(PAGE);
});

docsRouter.get("/openapi.yaml", (_req, res) => {
  res.type("yaml").sendFile(OPENAPI_FILE);
});

docsRouter.get("/swagger-ui.css", (_req, res) => {
  res.sendFile(SWAGGER_UI_CSS);
});

docsRouter.get("/swagger-ui-bundle.js", (_req, res) => {
  res.sendFile(SWAGGER_UI_JS);
});
