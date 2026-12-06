import { readPage } from './page.js';

const from = 'tasks AS t';
const joins = 'LEFT JOIN employees AS e ON e.id = t.assignee_id';
const columns = `t.id, t.title, t.description, t.status, t.priority, t.project_id AS projectId,
  t.assignee_id AS assigneeId, t.due_date AS dueDate, t.completed_at AS completedAt,
  t.created_at AS createdAt, t.updated_at AS updatedAt,
  e.first_name AS firstName, e.last_name AS lastName`;

const sortBy = {
  createdAt: 't.created_at',
  updatedAt: 't.updated_at',
  dueDate: 't.due_date',
  completedAt: 't.completed_at',
  title: 'fold_text(t.title)',
  status: 't.status',
  priority: "CASE t.priority WHEN 'low' THEN 1 WHEN 'medium' THEN 2 WHEN 'high' THEN 3 ELSE 4 END",
};
const exactFilters = {
  status: 't.status',
  priority: 't.priority',
  projectId: 't.project_id',
  assigneeId: 't.assignee_id',
};

export const overdueCondition =
  "t.status <> 'completed' AND t.due_date IS NOT NULL AND t.due_date < ?";

function whereTasks(query, now) {
  const conditions = [];
  const params = [];

  for (const [key, column] of Object.entries(exactFilters)) {
    if (query[key] === undefined) continue;
    conditions.push(`${column} = ?`);
    params.push(query[key]);
  }
  if (query.keyword !== undefined) {
    conditions.push(
      '(instr(fold_text(t.title), fold_text(?)) > 0 OR instr(fold_text(t.description), fold_text(?)) > 0)',
    );
    params.push(query.keyword, query.keyword);
  }
  if (query.dueAfter !== undefined) {
    conditions.push('t.due_date >= ?');
    params.push(query.dueAfter);
  }
  if (query.dueBefore !== undefined) {
    conditions.push('t.due_date <= ?');
    params.push(query.dueBefore);
  }
  if (query.overdue !== undefined) {
    conditions.push(query.overdue ? `(${overdueCondition})` : `NOT (${overdueCondition})`);
    params.push(now);
  }

  return { where: conditions.join(' AND '), params };
}

function presentTask({ firstName, lastName, ...task }) {
  const assignee = task.assigneeId ? { id: task.assigneeId, firstName, lastName } : null;
  return { ...task, assignee };
}

function writableValues(task) {
  return [
    task.title,
    task.description,
    task.status,
    task.priority,
    task.projectId,
    task.assigneeId,
    task.dueDate,
    task.completedAt,
    task.updatedAt,
  ];
}

export function taskRepository(db) {
  return {
    get(id) {
      const row = db.prepare(`SELECT ${columns} FROM ${from} ${joins} WHERE t.id = ?`).get(id);
      return row && presentTask(row);
    },
    list(query, now) {
      const { page = 1, limit = 20, sort = 'createdAt', order = 'desc' } = query;
      const column = Object.hasOwn(sortBy, sort) ? sortBy[sort] : sortBy.createdAt;
      const direction = order === 'asc' ? 'ASC' : 'DESC';
      const { rows, meta } = readPage(db, {
        select: columns,
        from,
        joins,
        ...whereTasks(query, now),
        orderBy: `${column} ${direction} NULLS LAST, t.id ASC`,
        page,
        limit,
      });
      return { data: rows.map(presentTask), meta };
    },
    insert(task) {
      db.prepare(
        `INSERT INTO tasks
        (title, description, status, priority, project_id, assignee_id, due_date, completed_at, updated_at, created_at, id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(...writableValues(task), task.createdAt, task.id);
    },
    update(task) {
      db.prepare(
        `UPDATE tasks SET title = ?, description = ?, status = ?, priority = ?, project_id = ?,
        assignee_id = ?, due_date = ?, completed_at = ?, updated_at = ? WHERE id = ?`,
      ).run(...writableValues(task), task.id);
    },
    remove(id) {
      return db.prepare('DELETE FROM tasks WHERE id = ?').run(id).changes > 0;
    },
    addActivity({ id, taskId, action, previousValue, newValue, createdAt }) {
      db.prepare(
        `INSERT INTO task_activity (id, task_id, action, previous_value, new_value, created_at)
        VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(id, taskId, action, previousValue, newValue, createdAt);
    },
    history(taskId, { page, limit }) {
      const { rows, meta } = readPage(db, {
        select:
          'id, task_id AS taskId, action, previous_value AS previousValue, new_value AS newValue, created_at AS createdAt',
        from: 'task_activity',
        where: 'task_id = ?',
        params: [taskId],
        orderBy: 'created_at ASC, id ASC',
        page,
        limit,
      });
      return { data: rows, meta };
    },
  };
}
