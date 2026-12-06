import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createEmployee,
  createProject,
  createTask,
  fixedNow,
  fixture,
  missingId,
} from '../helpers/api.js';

describe('persisted reports', () => {
  let api;
  beforeEach(() => {
    api = fixture();
  });
  afterEach(() => api.close());

  it('aggregates task statuses, project progress, priorities, and employee workload', async () => {
    const musa = await createEmployee(api.http);
    const ada = await createEmployee(api.http, {
      firstName: 'Ada',
      lastName: 'Aral',
      email: 'ada@example.com',
    });
    const emptyEmployee = await createEmployee(api.http, {
      firstName: 'Ece',
      lastName: 'Deniz',
      email: 'ece@example.com',
    });
    const portal = await createProject(api.http, { status: 'active', name: 'Portal' });
    const emptyProject = await createProject(api.http, { name: 'Archive', status: 'archived' });
    const pending = await createTask(api.http, {
      projectId: portal.id,
      assigneeId: musa.id,
      priority: 'urgent',
      dueDate: '2026-12-05',
    });
    const completed = await createTask(api.http, {
      status: 'completed',
      projectId: portal.id,
      assigneeId: musa.id,
      priority: 'high',
      dueDate: '2026-12-05',
    });
    const active = await createTask(api.http, {
      status: 'in_progress',
      projectId: portal.id,
      assigneeId: ada.id,
      priority: 'low',
      dueDate: fixedNow,
    });
    const noDueDate = await createTask(api.http, { priority: 'high' });
    await api.http.patch(`/employees/${ada.id}`).send({ isActive: false }).expect(200);

    const summary = await api.http.get('/reports/summary').expect(200);
    expect(summary.body.data).toEqual({
      totalTasks: 4,
      pending: 2,
      inProgress: 1,
      completed: 1,
      overdue: 1,
      completionRate: 25,
      byPriority: { low: 1, medium: 0, high: 2, urgent: 1 },
      totalProjects: 2,
      activeProjects: 1,
      activeEmployees: 2,
    });
    const pendingPage = await api.http
      .get('/reports/pending?sort=priority&order=desc&page=1&limit=1')
      .expect(200);
    expect(pendingPage.body.data).toEqual([pending]);
    expect(pendingPage.body.meta).toEqual({ page: 1, limit: 1, total: 2, totalPages: 2 });
    expect((await api.http.get('/reports/completed').expect(200)).body.data).toEqual([completed]);
    expect((await api.http.get('/reports/overdue').expect(200)).body.data).toEqual([pending]);
    const notOverdue = await api.http.get('/tasks?overdue=false').expect(200);
    expect(notOverdue.body.data.map(({ id }) => id).sort()).toEqual(
      [active.id, completed.id, noDueDate.id].sort(),
    );

    const workload = await api.http.get('/reports/workload').expect(200);
    expect(workload.body.data).toEqual([
      {
        employeeId: ada.id,
        firstName: 'Ada',
        lastName: 'Aral',
        isActive: false,
        assigned: 1,
        pending: 0,
        inProgress: 1,
        completed: 0,
        overdue: 0,
      },
      {
        employeeId: emptyEmployee.id,
        firstName: 'Ece',
        lastName: 'Deniz',
        isActive: true,
        assigned: 0,
        pending: 0,
        inProgress: 0,
        completed: 0,
        overdue: 0,
      },
      {
        employeeId: musa.id,
        firstName: 'Musa',
        lastName: 'Kaya',
        isActive: true,
        assigned: 2,
        pending: 1,
        inProgress: 0,
        completed: 1,
        overdue: 1,
      },
    ]);
    expect(workload.body.meta.total).toBe(3);
    const projects = await api.http.get('/reports/projects').expect(200);
    expect(projects.body.data).toEqual([
      {
        projectId: emptyProject.id,
        name: 'Archive',
        status: 'archived',
        totalTasks: 0,
        pending: 0,
        inProgress: 0,
        completed: 0,
        overdue: 0,
        completionRate: 0,
      },
      {
        projectId: portal.id,
        name: 'Portal',
        status: 'active',
        totalTasks: 3,
        pending: 1,
        inProgress: 1,
        completed: 1,
        overdue: 1,
        completionRate: 33.33,
      },
    ]);
    expect((await api.http.get(`/projects/${portal.id}/summary`).expect(200)).body.data).toEqual(
      projects.body.data[1],
    );
    await api.http.get(`/projects/${missingId}/summary`).expect(404);

    api.setClock('2026-12-06T12:00:00.001Z');
    const crossedBoundary = await api.http.get('/reports/overdue').expect(200);
    expect(crossedBoundary.body.data.map(({ id }) => id).sort()).toEqual(
      [pending.id, active.id].sort(),
    );
  });

  it('returns a zero-valued summary and an empty paginated project report for an empty database', async () => {
    const response = await api.http.get('/reports/summary').expect(200);
    expect(response.body.data).toEqual({
      totalTasks: 0,
      pending: 0,
      inProgress: 0,
      completed: 0,
      overdue: 0,
      completionRate: 0,
      byPriority: { low: 0, medium: 0, high: 0, urgent: 0 },
      totalProjects: 0,
      activeProjects: 0,
      activeEmployees: 0,
    });
    expect((await api.http.get('/reports/projects').expect(200)).body.meta).toEqual({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
    });
  });
});
