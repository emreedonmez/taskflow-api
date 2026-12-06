import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTask, fixedNow, fixture, missingId } from '../helpers/api.js';

describe('mandatory task CRUD', () => {
  let api;

  beforeEach(() => {
    api = fixture();
  });
  afterEach(() => api.close());

  it('creates, lists, retrieves, replaces, and deletes a standalone task', async () => {
    const created = await api.http
      .post('/tasks')
      .send({ title: '   Add route   ', priority: 'high', description: 'First pass' })
      .expect(201);
    const { data: task } = created.body;
    expect(created.headers.location).toBe(`/tasks/${task.id}`);
    expect(created.body).toEqual({
      success: true,
      data: {
        id: expect.any(String),
        title: 'Add route',
        description: 'First pass',
        priority: 'high',
        status: 'pending',
        projectId: null,
        assigneeId: null,
        assignee: null,
        dueDate: null,
        completedAt: null,
        createdAt: fixedNow,
        updatedAt: fixedNow,
      },
    });

    const list = await api.http.get('/tasks').expect(200);
    expect(list.body).toEqual({
      success: true,
      data: [task],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    const found = await api.http.get(`/tasks/${task.id.toUpperCase()}`).expect(200);
    expect(found.body.data).toEqual(task);

    api.setClock('2026-12-06T13:00:00.000Z');
    const changed = await api.http
      .put(`/tasks/${task.id}`)
      .send({ title: 'Revised route' })
      .expect(200);
    expect(changed.body.data).toMatchObject({
      id: task.id,
      title: 'Revised route',
      description: '',
      priority: 'medium',
      status: 'pending',
      createdAt: fixedNow,
      updatedAt: '2026-12-06T13:00:00.000Z',
    });
    expect(api.db.prepare('SELECT title FROM tasks WHERE id = ?').get(task.id).title).toBe(
      'Revised route',
    );

    const removed = await api.http.delete(`/tasks/${task.id}`).expect(204);
    expect(removed.text).toBe('');
    expect(removed.headers['content-type']).toBeUndefined();
    const missing = await api.http.get(`/tasks/${task.id}`).expect(404);
    expect(missing.body.error.code).toBe('TASK_NOT_FOUND');
    expect(api.db.prepare('SELECT count(*) AS n FROM task_activity').get().n).toBe(0);
  });

  it('patches only supplied fields and leaves a no-op unchanged', async () => {
    const task = await createTask(api.http, {
      title: 'API notes',
      description: 'Keep this',
      status: 'in_progress',
      priority: 'high',
      dueDate: '2026-12-08',
    });
    api.setClock('2026-12-06T14:00:00.000Z');
    const changed = await api.http
      .patch(`/tasks/${task.id}`)
      .send({ title: 'TaskFlow API notes' })
      .expect(200);
    expect(changed.body.data).toEqual({
      ...task,
      title: 'TaskFlow API notes',
      updatedAt: '2026-12-06T14:00:00.000Z',
    });
    api.setClock('2026-12-06T15:00:00.000Z');
    const unchanged = await api.http
      .patch(`/tasks/${task.id}`)
      .send({ title: 'TaskFlow API notes' })
      .expect(200);
    expect(unchanged.body.data).toEqual(changed.body.data);
    const cleared = await api.http.patch(`/tasks/${task.id}`).send({ dueDate: null }).expect(200);
    expect(cleared.body.data.dueDate).toBeNull();
  });

  it.each([
    [{}, 'title'],
    [{ title: '   ' }, 'title'],
    [{ title: 'API', status: 'doing' }, 'status'],
    [{ title: 'API', priority: 'critical' }, 'priority'],
    [{ title: 'API', completedAt: fixedNow }, 'completedAt'],
    [{ title: 'API', dueDate: '2026-02-30' }, 'dueDate'],
    [{ title: 'API', assigneeId: 'a name' }, 'assigneeId'],
  ])('rejects invalid creation input %j without persisting a task', async (input, path) => {
    const response = await api.http.post('/tasks').send(input).expect(400);
    expect(response.body).toMatchObject({
      success: false,
      error: { code: 'VALIDATION_ERROR', details: [{ location: 'body', path }] },
    });
    expect(api.db.prepare('SELECT count(*) AS n FROM tasks').get().n).toBe(0);
  });

  it('requires a PUT title and a nonempty PATCH while distinguishing bad and missing IDs', async () => {
    const { id } = await createTask(api.http);
    const notAnId = await api.http.get('/tasks/not-a-uuid').expect(400);
    expect(notAnId.body.error.details[0]).toMatchObject({ location: 'params', path: 'id' });
    await api.http.put(`/tasks/${id}`).send({ description: 'Missing title' }).expect(400);
    await api.http.patch(`/tasks/${id}`).send({}).expect(400);
    await api.http.patch(`/tasks/${missingId}`).send({ description: 'Missing task' }).expect(404);
    await api.http.delete(`/tasks/${missingId}`).expect(404);
  });
});
