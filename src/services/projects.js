import { randomUUID } from 'node:crypto';
import { transaction } from '../config/database.js';
import { ApiError, requireResource } from '../utils/api-error.js';

const defaults = { description: '', status: 'planned', startDate: null, dueDate: null };

export function projectService({ db, projects, tasks, reports, clock }) {
  function get(id) {
    return requireResource(projects.get(id), 'Project');
  }

  function write(id, input, replace) {
    return transaction(db, () => {
      const previous = id ? get(id) : null;
      const changes = replace ? { ...defaults, ...input } : input;
      const next = { ...previous, ...changes };
      if (next.startDate && next.dueDate && next.startDate > next.dueDate) {
        throw new ApiError(
          400,
          'VALIDATION_ERROR',
          'The project due date cannot precede its start date.',
          [{ location: 'body', path: 'dueDate', message: 'Use a date on or after startDate.' }],
        );
      }
      if (previous && Object.keys(changes).every((key) => changes[key] === previous[key]))
        return previous;

      const now = clock().toISOString();
      const project = {
        ...next,
        id: id ?? randomUUID(),
        createdAt: previous?.createdAt ?? now,
        updatedAt: now,
      };
      if (previous) projects.update(project);
      else projects.insert(project);
      return project;
    });
  }

  return {
    get,
    list: projects.list,
    create: (input) => write(null, input, true),
    replace: (id, input) => write(id, input, true),
    update: (id, input) => write(id, input, false),
    tasks(id, query) {
      return transaction(
        db,
        () => {
          get(id);
          return tasks.list({ ...query, projectId: id }, clock().toISOString());
        },
        { readOnly: true },
      );
    },
    summary: reports.project,
    remove(id) {
      transaction(db, () => {
        get(id);
        if (projects.hasTasks(id))
          throw new ApiError(
            409,
            'PROJECT_HAS_TASKS',
            'Move or detach all tasks before deleting the project.',
          );
        projects.remove(id);
      });
    },
  };
}
