import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fixture } from '../helpers/api.js';

describe('API documentation', () => {
  let api;
  beforeEach(() => {
    api = fixture();
  });
  afterEach(() => api.close());

  it('serves the OpenAPI 3.1 contract for the unprefixed task CRUD operations', async () => {
    const response = await api.http.get('/openapi.json').expect('Content-Type', /json/).expect(200);
    expect(response.body.openapi).toBe('3.1.0');
    expect(response.body.servers[0].url).toBe('/');
    expect(response.body.paths['/tasks']).toMatchObject({
      post: { operationId: 'createTask' },
      get: { operationId: 'listTasks' },
    });
    expect(response.body.paths['/tasks/{id}']).toMatchObject({
      get: { operationId: 'getTask' },
      put: { operationId: 'replaceTask' },
      delete: { operationId: 'deleteTask' },
    });
    expect(response.body.paths['/tasks/search'].get.parameters).toContainEqual({
      $ref: '#/components/parameters/SearchKeyword',
    });
    expect(response.body.components.schemas.TaskWrite.required).toEqual(['title']);
  });

  it('serves the same-origin Swagger HTML, executable scripts and stylesheet', async () => {
    const response = await api.http.get('/api-docs').expect('Content-Type', /html/).expect(200);
    expect(response.text).toContain('<main id="swagger-ui">');
    expect(response.text).toContain('src="/api-docs/assets/swagger-ui-bundle.js"');
    expect(response.headers['content-security-policy']).toContain("script-src 'self'");
    expect(
      (
        await api.http
          .get('/api-docs/assets/init.js')
          .expect('Content-Type', /javascript/)
          .expect(200)
      ).text,
    ).toContain("url: '/openapi.json'");
    await api.http.get('/api-docs/assets/swagger-ui.css').expect('Content-Type', /css/).expect(200);
    await api.http
      .get('/api-docs/assets/swagger-ui-bundle.js')
      .expect('Content-Type', /javascript/)
      .expect(200);
    const missing = await api.http.get('/api-docs/assets/unknown').expect(404);
    expect(missing.body.error.code).toBe('ROUTE_NOT_FOUND');
  });
});
