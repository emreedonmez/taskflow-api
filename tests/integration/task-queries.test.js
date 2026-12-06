import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createEmployee, createProject, createTask, fixture } from '../helpers/api.js';

describe('task queries', () => {
  let api;
  beforeEach(() => {
    api = fixture();
  });
  afterEach(() => api.close());

  it('combines resource, text, status, priority, and inclusive due-date filters', async () => {
    const employee = await createEmployee(api.http);
    const project = await createProject(api.http);
    const match = await createTask(api.http, {
      title: 'Internal portal',
      description: 'Backend: résumé',
      status: 'pending',
      priority: 'high',
      assigneeId: employee.id,
      projectId: project.id,
      dueDate: '2026-12-05',
    });
    await createTask(api.http, {
      title: 'Other backend',
      priority: 'high',
      projectId: project.id,
      dueDate: '2026-12-05',
    });
    await createTask(api.http, {
      title: 'Later backend',
      priority: 'high',
      assigneeId: employee.id,
      projectId: project.id,
      dueDate: '2026-12-06',
    });
    await createTask(api.http, {
      title: 'Backend already done',
      status: 'completed',
      priority: 'high',
      assigneeId: employee.id,
      projectId: project.id,
      dueDate: '2026-12-05',
    });

    const query = {
      status: 'pending',
      priority: 'high',
      keyword: 'BACKEND',
      assigneeId: employee.id,
      projectId: project.id,
      dueAfter: '2026-12-05',
      dueBefore: '2026-12-05',
      limit: 1,
      page: 1,
    };
    const combined = await api.http.get('/tasks').query(query).expect(200);
    expect(combined.body).toEqual({
      success: true,
      data: [match],
      meta: { page: 1, limit: 1, total: 1, totalPages: 1 },
    });
    const findByDescription = await api.http
      .get('/tasks/search')
      .query({ keyword: 'RÉSUMÉ' })
      .expect(200);
    expect(findByDescription.body.data).toEqual([match]);
    const completed = await api.http.get('/tasks?status=completed').expect(200);
    expect(completed.body.data.map(({ title }) => title)).toEqual(['Backend already done']);
    expect((await api.http.get('/tasks?priority=high').expect(200)).body.meta.total).toBe(4);
  });

  it('treats quotes and wildcard characters as literal input', async () => {
    const match = await createTask(api.http, {
      title: "O'Reilly build report",
      description: '50% complete_v2',
    });
    await createTask(api.http, { title: 'Other report', description: '50 percent complete-v2' });
    for (const keyword of ["O'Reilly", '%', 'complete_v2']) {
      const response = await api.http.get('/tasks/search').query({ keyword }).expect(200);
      expect(response.body.data).toEqual([match]);
    }
    const empty = await api.http.get('/tasks/search?keyword=unmatched').expect(200);
    expect(empty.body).toEqual({
      success: true,
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
  });

  it('ranks priority, keeps due dates with nulls last, and uses stable page boundaries', async () => {
    const low = await createTask(api.http, { title: 'Low', priority: 'low' });
    const urgent = await createTask(api.http, {
      title: 'Urgent',
      priority: 'urgent',
      dueDate: '2026-12-03',
    });
    const high = await createTask(api.http, {
      title: 'High',
      priority: 'high',
      dueDate: '2026-12-02',
    });
    const medium = await createTask(api.http, {
      title: 'Medium',
      priority: 'medium',
      dueDate: '2026-12-01',
    });
    const titles = (response) => response.body.data.map(({ title }) => title);

    const sorted = await api.http.get('/tasks?sort=priority&order=desc&page=2&limit=2').expect(200);
    expect(titles(sorted)).toEqual(['Medium', 'Low']);
    expect(sorted.body.meta).toEqual({ page: 2, limit: 2, total: 4, totalPages: 2 });
    expect(titles(await api.http.get('/tasks?sort=priority&order=asc').expect(200))).toEqual([
      'Low',
      'Medium',
      'High',
      'Urgent',
    ]);
    expect(titles(await api.http.get('/tasks?sort=dueDate&order=desc').expect(200))).toEqual([
      'Urgent',
      'High',
      'Medium',
      'Low',
    ]);
    expect(titles(await api.http.get('/tasks?sort=dueDate&order=asc').expect(200))).toEqual([
      'Medium',
      'High',
      'Urgent',
      'Low',
    ]);
    const expected = [low.id, urgent.id, high.id, medium.id].sort();
    const tied = await api.http.get('/tasks?sort=createdAt&page=2&limit=2').expect(200);
    expect(tied.body.data.map(({ id }) => id)).toEqual(expected.slice(2));
    const pastLast = await api.http.get('/tasks?limit=2&page=3').expect(200);
    expect(pastLast.body).toEqual({
      success: true,
      data: [],
      meta: { page: 3, limit: 2, total: 4, totalPages: 2 },
    });
  });

  it.each([
    '/tasks/search',
    '/tasks?sort=email',
    '/tasks?order=up',
    '/tasks?limit=101',
    '/tasks?page=0',
    '/tasks?page=1&page=2',
    '/tasks?overdue=yes',
    '/tasks?preference=high',
    '/tasks?dueAfter=2026-12-07&dueBefore=2026-12-06',
    '/tasks?assigneeId=invalid',
  ])('rejects an unsupported query at %s', async (url) => {
    const response = await api.http.get(url).expect(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details[0].location).toBe('query');
  });
});
