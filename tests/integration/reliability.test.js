import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Writable } from 'node:stream';
import { afterEach, describe, expect, it } from 'vitest';
import { seedDemo } from '../../database/seeds/demo.js';
import { migrate, openDatabase, transaction } from '../../src/config/database.js';
import { createLogger } from '../../src/config/logger.js';
import { createTask, fixture } from '../helpers/api.js';

describe('persistence and the HTTP boundary', () => {
  let api;
  afterEach(() => {
    api?.close();
    api = undefined;
  });

  it('keeps tasks and history across database reopen and only migrates once', async () => {
    const folder = mkdtempSync(join(tmpdir(), 'taskflow-test-'));
    const path = join(folder, 'persistent.sqlite');
    try {
      const first = fixture({ path });
      let task;
      try {
        task = await createTask(first.http, { title: 'Persist this', status: 'completed' });
        expect(migrate(first.db)).toEqual([]);
      } finally {
        first.close();
      }
      const reopened = fixture({ path });
      try {
        expect((await reopened.http.get(`/tasks/${task.id}`).expect(200)).body.data).toEqual(task);
        expect(
          (await reopened.http.get(`/tasks/${task.id}/history`).expect(200)).body.meta.total,
        ).toBe(2);
        expect(reopened.db.prepare('PRAGMA foreign_keys').get().foreign_keys).toBe(1);
      } finally {
        reopened.close();
      }
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it('applies deterministic demo data once without changing existing tasks', async () => {
    api = fixture();
    const existing = await createTask(api.http, { title: 'Keep my task' });
    expect(seedDemo(api.db)).toEqual({ employees: 6, projects: 4, tasks: 24 });
    expect(seedDemo(api.db)).toBeNull();
    expect((await api.http.get('/tasks').expect(200)).body.meta.total).toBe(25);
    const sample = await api.http.get('/tasks/search?keyword=backend%20onboarding').expect(200);
    expect(sample.body.data[0]).toMatchObject({
      title: 'Implement backend onboarding',
      status: 'in_progress',
    });
    expect(
      (await api.http.get('/tasks/assignee/musa').expect(200)).body.meta.total,
    ).toBeGreaterThan(0);
    expect((await api.http.get('/reports/overdue').expect(200)).body.meta.total).toBeGreaterThan(0);
    expect((await api.http.get(`/tasks/${existing.id}`).expect(200)).body.data).toEqual(existing);
  });

  it('reports SQLITE_BUSY when another connection holds the write lock and allows a later retry', async () => {
    const folder = mkdtempSync(join(tmpdir(), 'taskflow-lock-test-'));
    const path = join(folder, 'locked.sqlite');
    const fixtureApi = fixture({ path });
    const lock = openDatabase(path);
    try {
      fixtureApi.db.exec('PRAGMA busy_timeout = 10');
      lock.exec('BEGIN IMMEDIATE');
      const failure = await fixtureApi.http
        .post('/tasks')
        .send({ title: 'Write with a lock' })
        .expect(503);
      expect(failure.body.error.code).toBe('DATABASE_BUSY');
      expect(fixtureApi.db.prepare('SELECT count(*) AS n FROM tasks').get().n).toBe(0);
      lock.exec('ROLLBACK');
      const retry = await createTask(fixtureApi.http, { title: 'Write with a lock' });
      expect(
        fixtureApi.db.prepare('SELECT title FROM tasks WHERE id = ?').get(retry.id).title,
      ).toBe(retry.title);
    } finally {
      lock.close();
      fixtureApi.close();
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it('preserves the original SQLite error after SQLite rolls back the transaction', () => {
    api = fixture();
    api.db.exec('CREATE TABLE rollback_test (value TEXT UNIQUE) STRICT');

    expect(() =>
      transaction(api.db, () => {
        api.db.prepare('INSERT INTO rollback_test VALUES (?)').run('duplicate');
        api.db.prepare('INSERT OR ROLLBACK INTO rollback_test VALUES (?)').run('duplicate');
      }),
    ).toThrow(/UNIQUE constraint failed: rollback_test\.value/);

    expect(api.db.isTransaction).toBe(false);
    expect(api.db.prepare('SELECT value FROM rollback_test').all()).toEqual([]);
  });

  it('rejects ill-formed Unicode before creating or editing a record', async () => {
    api = fixture();
    const illFormed = `Invalid ${String.fromCharCode(0xd800)}`;
    const project = await api.http.post('/projects').send({ name: illFormed }).expect(400);
    expect(project.body.error.details).toMatchObject([{ location: 'body', path: 'name' }]);
    expect(api.db.prepare('SELECT COUNT(*) AS n FROM projects').get().n).toBe(0);

    const task = await createTask(api.http, { description: 'Review 𐐀' });
    const edit = await api.http
      .patch(`/tasks/${task.id}`)
      .send({ description: illFormed })
      .expect(400);
    expect(edit.body.error.details).toMatchObject([{ location: 'body', path: 'description' }]);
    expect((await api.http.get(`/tasks/${task.id}`).expect(200)).body.data).toEqual(task);
  });

  it('shows database readiness and returns a sanitized 503 or 500 if the database becomes unavailable', async () => {
    api = fixture();
    const response = await api.http.get('/health').expect(200);
    expect(response.body).toEqual({ success: true, data: { status: 'ok', database: 'available' } });
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
    api.db.exec('DROP TABLE tasks');
    expect((await api.http.get('/health').expect(503)).body.error.code).toBe(
      'DATABASE_UNAVAILABLE',
    );
    const failed = await api.http.get('/tasks').expect(500);
    expect(failed.body.error).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'An unexpected server error occurred.',
      details: [],
    });
  });

  it('returns one error envelope for malformed JSON, a large body, media types and bad paths', async () => {
    api = fixture();
    const outcomes = [
      [
        await api.http
          .post('/tasks')
          .set('Content-Type', 'application/json')
          .send('{"title":')
          .expect(400),
        'MALFORMED_JSON',
      ],
      [
        await api.http
          .post('/tasks')
          .send({ title: 'A'.repeat(33 * 1024) })
          .expect(413),
        'PAYLOAD_TOO_LARGE',
      ],
      [
        await api.http.post('/tasks').type('text').send('hello').expect(415),
        'UNSUPPORTED_MEDIA_TYPE',
      ],
      [
        await api.http
          .post('/tasks')
          .set('Content-Type', 'application/json; charset=iso-8859-1')
          .send('{"title":"Hello"}')
          .expect(415),
        'UNSUPPORTED_MEDIA_TYPE',
      ],
      [await api.http.get('/unknown-route').expect(404), 'ROUTE_NOT_FOUND'],
      [await api.http.get('/tasks/%E0%A4').expect(400), 'INVALID_PATH'],
    ];
    for (const [response, code] of outcomes) {
      expect(response.body).toEqual({
        success: false,
        error: { code, message: expect.any(String), details: [] },
        requestId: response.headers['x-request-id'],
      });
      expect(response.body.requestId).toMatch(/^[\da-f-]{36}$/);
    }
    const jsonVariant = await api.http
      .post('/tasks')
      .set('Content-Type', 'application/vnd.taskflow+json')
      .send('{"title":"JSON variant"}')
      .expect(201);
    expect(jsonVariant.body.data.title).toBe('JSON variant');
  });

  it('logs method, safe route template, UTC time and status for successful and failed requests', async () => {
    const records = [];
    const sink = new Writable({
      write(chunk, _encoding, callback) {
        records.push(JSON.parse(chunk));
        callback();
      },
    });
    api = fixture({ logger: createLogger('info', sink) });
    const response = await api.http
      .get('/tasks?keyword=confidential@example.com')
      .set('Authorization', 'Bearer sample-secret')
      .set('X-Request-Id', 'untrusted-value')
      .expect(200);
    const missing = await api.http.get('/private@example.com').expect(404);
    api.db.exec('DROP TABLE tasks');
    const unavailable = await api.http.get('/health').expect(503);

    expect(records).toHaveLength(3);
    for (const [index, path, statusCode, result] of [
      [0, '/tasks', 200, response],
      [1, '(unmatched)', 404, missing],
      [2, '/health', 503, unavailable],
    ]) {
      expect(records[index]).toMatchObject({
        method: 'GET',
        endpoint: path,
        requestId: result.headers['x-request-id'],
        statusCode,
        durationMs: expect.any(Number),
      });
      expect(new Date(records[index].time).toISOString()).toBe(records[index].time);
    }
    for (const sensitive of [
      'confidential@example.com',
      'private@example.com',
      'sample-secret',
      'untrusted-value',
    ]) {
      expect(JSON.stringify(records)).not.toContain(sensitive);
    }
  });
});
