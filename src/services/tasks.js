import { randomUUID } from 'node:crypto';
import { transaction } from '../config/transaction.js';
import { ApiError, requireResource } from '../utils/api-error.js';

const defaults = {
  description: '',
  status: 'pending',
  priority: 'medium',
  projectId: null,
  assigneeId: null,
  dueDate: null,
};
const activityFields = {
  status: 'status_changed',
  priority: 'priority_changed',
  assigneeId: 'assignee_changed',
};

export function taskService({ db, tasks, employees, projects, clock }) {
  function get(id) {
    return requireResource(tasks.get(id), 'Task');
  }

  function byName(name) {
    const matches = employees.findByName(name);
    if (matches.length > 1) {
      throw new ApiError(
        409,
        'AMBIGUOUS_ASSIGNEE',
        'Multiple employees match this name. Use assigneeId.',
      );
    }
    return requireResource(matches[0], 'Employee');
  }

  function write(id, input, replace) {
    return transaction(db, () => {
      const previous = id ? get(id) : null;
      const { assignee, ...fields } = input;
      const changes = replace ? { ...defaults, ...fields } : fields;
      if (assignee !== undefined) changes.assigneeId = byName(assignee).id;
      const next = { ...previous, ...changes };

      if (next.assigneeId && next.assigneeId !== previous?.assigneeId) {
        const employee = requireResource(employees.get(next.assigneeId), 'Employee');
        if (!employee.isActive)
          throw new ApiError(
            409,
            'INACTIVE_ASSIGNEE',
            'Inactive employees cannot receive new tasks.',
          );
      }
      if (next.projectId && next.projectId !== previous?.projectId) {
        const project = requireResource(projects.get(next.projectId), 'Project');
        if (project.status === 'archived')
          throw new ApiError(
            409,
            'ARCHIVED_PROJECT',
            'Archived projects cannot receive new tasks.',
          );
      }
      if (previous && Object.keys(changes).every((key) => changes[key] === previous[key]))
        return previous;

      const now = clock().toISOString();
      next.id = id ?? randomUUID();
      next.createdAt = previous?.createdAt ?? now;
      next.updatedAt = now;
      next.completedAt = next.status === 'completed' ? (previous?.completedAt ?? now) : null;

      if (previous) tasks.update(next);
      else tasks.insert(next);

      for (const [field, action] of Object.entries(activityFields)) {
        const before = previous?.[field] ?? null;
        if (before === next[field]) continue;
        tasks.addActivity({
          id: randomUUID(),
          taskId: next.id,
          action,
          previousValue: before,
          newValue: next[field],
          createdAt: now,
        });
      }

      return tasks.get(next.id);
    });
  }

  return {
    get,
    list: (query) => tasks.list(query, clock().toISOString()),
    byAssignee(name, query) {
      return transaction(
        db,
        () => tasks.list({ ...query, assigneeId: byName(name).id }, clock().toISOString()),
        { readOnly: true },
      );
    },
    create: (input) => write(null, input, true),
    replace: (id, input) => write(id, input, true),
    update: (id, input) => write(id, input, false),
    remove(id) {
      requireResource(tasks.remove(id), 'Task');
    },
    history(id, query) {
      return transaction(
        db,
        () => {
          get(id);
          return tasks.history(id, query);
        },
        { readOnly: true },
      );
    },
  };
}
