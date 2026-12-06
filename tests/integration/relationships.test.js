import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createEmployee,
  createProject,
  createTask,
  employeeInput,
  fixedNow,
  fixture,
  missingId,
} from '../helpers/api.js';

describe('employees, projects and task activity', () => {
  let api;
  beforeEach(() => {
    api = fixture();
  });
  afterEach(() => api.close());

  it('manages employees and normalizes email consistently on creation and update', async () => {
    const created = await api.http
      .post('/employees')
      .send({ ...employeeInput, email: '  MUSA.KAYA@EXAMPLE.COM ' })
      .expect(201);
    const { data: employee } = created.body;
    expect(created.headers.location).toBe(`/employees/${employee.id}`);
    expect(employee).toMatchObject({
      ...employeeInput,
      isActive: true,
      createdAt: fixedNow,
      updatedAt: fixedNow,
    });
    const duplicate = await api.http.post('/employees').send(employeeInput).expect(409);
    expect(duplicate.body.error.code).toBe('EMAIL_IN_USE');
    const second = await createEmployee(api.http, {
      firstName: 'Ada',
      lastName: 'Aral',
      email: 'ada@example.com',
    });
    const page = await api.http.get('/employees?limit=1&page=2').expect(200);
    expect(page.body).toEqual({
      success: true,
      data: [employee],
      meta: { page: 2, limit: 1, total: 2, totalPages: 2 },
    });
    expect((await api.http.get(`/employees/${employee.id}`).expect(200)).body.data).toEqual(
      employee,
    );
    const duplicateUpdate = await api.http
      .patch(`/employees/${second.id}`)
      .send({ email: employee.email.toUpperCase() })
      .expect(409);
    expect(duplicateUpdate.body.error.code).toBe('EMAIL_IN_USE');
    const noChange = await api.http
      .patch(`/employees/${employee.id}`)
      .send({ department: employee.department })
      .expect(200);
    expect(noChange.body.data).toEqual(employee);
    const patch = await api.http
      .patch(`/employees/${employee.id}`)
      .send({ isActive: false })
      .expect(200);
    expect(patch.body.data).toMatchObject({ ...employeeInput, isActive: false });
    const replacement = await api.http
      .put(`/employees/${employee.id}`)
      .send({ ...employeeInput, email: 'NEW@EXAMPLE.COM', department: 'Product' })
      .expect(200);
    expect(replacement.body.data).toMatchObject({
      email: 'new@example.com',
      department: 'Product',
      isActive: true,
    });
    expect(
      api.db.prepare('SELECT email, is_active FROM employees WHERE id = ?').get(employee.id),
    ).toEqual({ email: 'new@example.com', is_active: 1 });
    await api.http.delete(`/employees/${employee.id}`).expect(204);
    await api.http.get(`/employees/${employee.id}`).expect(404);
    await api.http.get(`/employees/${missingId}/tasks`).expect(404);
    await api.http.get('/employees/no-id').expect(400);
  });

  it('manages projects with time-zone normalization and partial date validation', async () => {
    const response = await api.http
      .post('/projects')
      .send({ name: 'Portal', status: 'active', startDate: '2026-12-05', dueDate: '2026-12-05' })
      .expect(201);
    const { data: project } = response.body;
    expect(response.headers.location).toBe(`/projects/${project.id}`);
    expect(project).toMatchObject({
      name: 'Portal',
      status: 'active',
      startDate: '2026-12-05T00:00:00.000Z',
      dueDate: '2026-12-05T23:59:59.999Z',
    });
    expect((await api.http.get('/projects').expect(200)).body.data).toEqual([project]);
    expect((await api.http.get(`/projects/${project.id}`).expect(200)).body.data).toEqual(project);
    const same = await api.http
      .patch(`/projects/${project.id}`)
      .send({ name: project.name })
      .expect(200);
    expect(same.body.data).toEqual(project);
    const invalid = await api.http
      .patch(`/projects/${project.id}`)
      .send({ startDate: '2026-12-06' })
      .expect(400);
    expect(invalid.body.error.details[0]).toMatchObject({ location: 'body', path: 'dueDate' });
    await api.http
      .post('/projects')
      .send({ name: 'Bad dates', startDate: '2026-02-29' })
      .expect(400);
    const patched = await api.http
      .patch(`/projects/${project.id}`)
      .send({ dueDate: '2026-12-07T02:30:00+03:00' })
      .expect(200);
    expect(patched.body.data.dueDate).toBe('2026-12-06T23:30:00.000Z');
    const replaced = await api.http
      .put(`/projects/${project.id}`)
      .send({ name: 'Portal Refresh' })
      .expect(200);
    expect(replaced.body.data).toMatchObject({
      name: 'Portal Refresh',
      description: '',
      status: 'planned',
      startDate: null,
      dueDate: null,
    });
    await api.http.delete(`/projects/${project.id}`).expect(204);
    await api.http.get(`/projects/${project.id}/tasks`).expect(404);
    await api.http.get('/projects/invalid').expect(400);
  });

  it('finds assignees by exact case-insensitive name and rejects ambiguity and bad references', async () => {
    const musa = await createEmployee(api.http);
    const task = await createTask(api.http, { assignee: 'MUSA' });
    expect(task).toMatchObject({
      assigneeId: musa.id,
      assignee: { id: musa.id, firstName: 'Musa', lastName: 'Kaya' },
    });
    expect((await api.http.get('/tasks/assignee/musa').expect(200)).body.data).toEqual([task]);
    await createEmployee(api.http, { lastName: 'Aral', email: 'musa.aral@example.com' });
    const byFullName = await api.http.get('/tasks/assignee/Musa%20Kaya').expect(200);
    expect(byFullName.body.data).toEqual([task]);
    for (const result of [
      await api.http.get('/tasks/assignee/musa').expect(409),
      await api.http.patch(`/tasks/${task.id}/assignee`).send({ assignee: 'Musa' }).expect(409),
    ])
      expect(result.body.error.code).toBe('AMBIGUOUS_ASSIGNEE');
    const unknownName = await api.http
      .post('/tasks')
      .send({ title: 'Unknown person', assignee: 'Nobody' })
      .expect(404);
    expect(unknownName.body.error.code).toBe('EMPLOYEE_NOT_FOUND');
    await api.http.post('/tasks').send({ title: 'No employee', assigneeId: missingId }).expect(404);
    const unknownProject = await api.http
      .post('/tasks')
      .send({ title: 'No project', projectId: missingId })
      .expect(404);
    expect(unknownProject.body.error.code).toBe('PROJECT_NOT_FOUND');
    await api.http
      .patch(`/tasks/${task.id}/assignee`)
      .send({ assignee: 'Musa Kaya', assigneeId: null })
      .expect(400);
  });

  it('retains historical relationships after deactivation and archiving and enforces deletion rules', async () => {
    const employee = await createEmployee(api.http);
    const project = await createProject(api.http, { status: 'active' });
    const task = await createTask(api.http, { assigneeId: employee.id, projectId: project.id });
    await api.http.patch(`/employees/${employee.id}`).send({ isActive: false }).expect(200);
    await api.http.patch(`/projects/${project.id}`).send({ status: 'archived' }).expect(200);
    const retained = await api.http
      .patch(`/tasks/${task.id}`)
      .send({ title: 'Existing work', assigneeId: employee.id, projectId: project.id })
      .expect(200);
    expect(retained.body.data).toMatchObject({ assigneeId: employee.id, projectId: project.id });
    expect((await api.http.get(`/employees/${employee.id}/tasks`).expect(200)).body.data).toEqual([
      retained.body.data,
    ]);
    expect(
      (await api.http.get(`/projects/${project.id}/tasks?status=pending`).expect(200)).body.data,
    ).toEqual([retained.body.data]);

    const rejectEmployee = await api.http
      .post('/tasks')
      .send({ title: 'Fresh task', assigneeId: employee.id })
      .expect(409);
    expect(rejectEmployee.body.error.code).toBe('INACTIVE_ASSIGNEE');
    const rejectProject = await api.http
      .post('/tasks')
      .send({ title: 'Fresh task', projectId: project.id })
      .expect(409);
    expect(rejectProject.body.error.code).toBe('ARCHIVED_PROJECT');
    expect((await api.http.delete(`/employees/${employee.id}`).expect(409)).body.error.code).toBe(
      'EMPLOYEE_HAS_TASKS',
    );
    expect((await api.http.delete(`/projects/${project.id}`).expect(409)).body.error.code).toBe(
      'PROJECT_HAS_TASKS',
    );
    expect(() => api.db.prepare('DELETE FROM employees WHERE id = ?').run(employee.id)).toThrow(
      /FOREIGN KEY/i,
    );
    expect(() => api.db.prepare('DELETE FROM projects WHERE id = ?').run(project.id)).toThrow(
      /FOREIGN KEY/i,
    );

    await api.http.patch(`/tasks/${task.id}/assignee`).send({ assigneeId: null }).expect(200);
    await api.http.patch(`/tasks/${task.id}`).send({ projectId: null }).expect(200);
    await api.http.delete(`/employees/${employee.id}`).expect(204);
    await api.http.delete(`/projects/${project.id}`).expect(204);
    const history = await api.http.get(`/tasks/${task.id}/history`).expect(200);
    expect(history.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: 'assignee_changed',
          previousValue: null,
          newValue: employee.id,
        }),
        expect.objectContaining({
          action: 'assignee_changed',
          previousValue: employee.id,
          newValue: null,
        }),
      ]),
    );
  });

  it('sets, preserves, clears, and resets completion timestamps with activity records', async () => {
    const task = await createTask(api.http, { status: 'completed', priority: 'urgent' });
    expect(task.completedAt).toBe(fixedNow);
    api.setClock('2026-12-06T13:00:00.000Z');
    const edited = await api.http.patch(`/tasks/${task.id}`).send({ priority: 'high' }).expect(200);
    expect(edited.body.data.completedAt).toBe(fixedNow);
    const reopened = await api.http
      .patch(`/tasks/${task.id}/status`)
      .send({ status: 'in_progress' })
      .expect(200);
    expect(reopened.body.data.completedAt).toBeNull();
    api.setClock('2026-12-06T14:00:00.000Z');
    const completed = await api.http
      .patch(`/tasks/${task.id}/status`)
      .send({ status: 'completed' })
      .expect(200);
    expect(completed.body.data.completedAt).toBe('2026-12-06T14:00:00.000Z');
    const latest = await api.http.get(`/tasks/${task.id}/history?page=3&limit=2`).expect(200);
    expect(latest.body.meta).toEqual({ page: 3, limit: 2, total: 5, totalPages: 3 });
    expect(latest.body.data).toMatchObject([
      {
        taskId: task.id,
        action: 'status_changed',
        previousValue: 'in_progress',
        newValue: 'completed',
      },
    ]);
    await api.http.delete(`/tasks/${task.id}`).expect(204);
    await api.http.get(`/tasks/${task.id}/history`).expect(404);
  });

  it('rolls back a task write and any preceding history row when activity fails', async () => {
    const task = await createTask(api.http);
    api.db.exec(`CREATE TRIGGER refuse_priority_activity BEFORE INSERT ON task_activity
      WHEN NEW.action = 'priority_changed' BEGIN SELECT RAISE(ABORT, 'Test-only history failure'); END`);
    const update = await api.http
      .patch(`/tasks/${task.id}`)
      .send({ status: 'completed', priority: 'urgent' })
      .expect(500);
    expect(update.body.error).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'An unexpected server error occurred.',
      details: [],
    });
    expect((await api.http.get(`/tasks/${task.id}`).expect(200)).body.data).toEqual(task);
    expect((await api.http.get(`/tasks/${task.id}/history`).expect(200)).body.meta.total).toBe(2);
    await api.http.post('/tasks').send({ title: 'Roll back creation' }).expect(500);
    expect(api.db.prepare('SELECT count(*) AS n FROM tasks').get().n).toBe(1);
  });
});
