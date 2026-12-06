import { readFileSync } from 'node:fs';
import swaggerUi from 'swagger-ui-dist';
import { parse } from 'yaml';
import { validate } from '../middlewares/validate.js';
import { ApiError } from '../utils/api-error.js';

const spec = parse(readFileSync(new URL('../../docs/openapi.yaml', import.meta.url), 'utf8'));
const vendor = new Set(['swagger-ui.css', 'swagger-ui-bundle.js']);
const ui = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>TaskFlow API</title>
    <link rel="icon" href="data:,">
    <link rel="stylesheet" href="/api-docs/assets/swagger-ui.css">
    <script defer src="/api-docs/assets/swagger-ui-bundle.js"></script>
    <script defer src="/api-docs/assets/init.js"></script>
  </head>
  <body><main id="swagger-ui"></main></body>
</html>`;

const init = `window.SwaggerUIBundle({
  url: '/openapi.json',
  dom_id: '#swagger-ui',
  deepLinking: true,
  displayRequestDuration: true,
  validatorUrl: null,
});`;

export function addDocumentationRoutes(app) {
  app.get('/openapi.json', validate(), (_req, res) => res.json(spec));
  app.get('/api-docs', validate(), (_req, res) => res.type('html').send(ui));
  app.get('/api-docs/assets/:asset', validate(), (req, res) => {
    const { asset } = req.params;
    if (asset === 'init.js') return res.type('js').send(init);
    if (vendor.has(asset)) return res.sendFile(asset, { root: swaggerUi.getAbsoluteFSPath() });
    throw new ApiError(404, 'ROUTE_NOT_FOUND', 'The requested route was not found.');
  });
}
