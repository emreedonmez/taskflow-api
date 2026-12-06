import { randomUUID } from 'node:crypto';
import { transaction } from '../config/database.js';
import { ApiError, requireResource } from '../utils/api-error.js';

export function employeeService({ db, employees, tasks, clock }) {
  function get(id) {
    return requireResource(employees.get(id), 'Employee');
  }

  function write(id, input, replace) {
    return transaction(db, () => {
      const previous = id ? get(id) : null;
      const changes = replace ? { isActive: true, ...input } : input;
      if (previous && Object.keys(changes).every((key) => changes[key] === previous[key]))
        return previous;

      const now = clock().toISOString();
      const employee = {
        ...previous,
        ...changes,
        id: id ?? randomUUID(),
        createdAt: previous?.createdAt ?? now,
        updatedAt: now,
      };
      try {
        if (previous) employees.update(employee);
        else employees.insert(employee);
      } catch (error) {
        if (error.errcode !== 2067) throw error; // SQLITE_CONSTRAINT_UNIQUE
        throw new ApiError(409, 'EMAIL_IN_USE', 'An employee already uses this email address.');
      }
      return employee;
    });
  }

  return {
    get,
    list: employees.list,
    create: (input) => write(null, input, true),
    replace: (id, input) => write(id, input, true),
    update: (id, input) => write(id, input, false),
    tasks(id, query) {
      return transaction(
        db,
        () => {
          get(id);
          return tasks.list({ ...query, assigneeId: id }, clock().toISOString());
        },
        { readOnly: true },
      );
    },
    remove(id) {
      transaction(db, () => {
        get(id);
        if (employees.hasTasks(id))
          throw new ApiError(
            409,
            'EMPLOYEE_HAS_TASKS',
            'Reassign or unassign the employee’s tasks before deleting the employee.',
          );
        employees.remove(id);
      });
    },
  };
}
