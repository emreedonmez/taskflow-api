import { readPage } from './page.js';
import { overdueCondition } from './tasks.js';

const statusCounts = `COUNT(CASE WHEN t.status = 'pending' THEN 1 END) AS pending,
  COUNT(CASE WHEN t.status = 'in_progress' THEN 1 END) AS inProgress,
  COUNT(CASE WHEN t.status = 'completed' THEN 1 END) AS completed,
  COUNT(CASE WHEN ${overdueCondition} THEN 1 END) AS overdue`;

const tasksByProject = 'projects AS p LEFT JOIN tasks AS t ON p.id = t.project_id';
const projectFields = `p.id AS projectId, p.name, p.status, COUNT(t.id) AS totalTasks, ${statusCounts}`;

export function reportRepository(db) {
  return {
    summary(now) {
      return db
        .prepare(
          `SELECT COUNT(t.id) AS totalTasks, ${statusCounts},
        COUNT(CASE WHEN t.priority = 'low' THEN 1 END) AS low,
        COUNT(CASE WHEN t.priority = 'medium' THEN 1 END) AS medium,
        COUNT(CASE WHEN t.priority = 'high' THEN 1 END) AS high,
        COUNT(CASE WHEN t.priority = 'urgent' THEN 1 END) AS urgent,
        (SELECT count(*) FROM projects) AS totalProjects,
        (SELECT count(*) FROM projects WHERE status = 'active') AS activeProjects,
        (SELECT count(*) FROM employees WHERE is_active = 1) AS activeEmployees
        FROM tasks AS t`,
        )
        .get(now);
    },
    workload(now, { page, limit }) {
      const { rows, meta } = readPage(db, {
        select: `e.id AS employeeId, e.first_name AS firstName, e.last_name AS lastName,
          e.is_active AS isActive, COUNT(t.id) AS assigned, ${statusCounts}`,
        from: 'employees AS e',
        joins: 'LEFT JOIN tasks AS t ON e.id = t.assignee_id',
        groupBy: 'e.id',
        selectParams: [now],
        orderBy: 'fold_text(e.last_name), fold_text(e.first_name), e.id',
        page,
        limit,
      });
      return { data: rows.map((row) => ({ ...row, isActive: Boolean(row.isActive) })), meta };
    },
    projects(now, { page, limit }) {
      const { rows, meta } = readPage(db, {
        select: projectFields,
        from: 'projects AS p',
        joins: 'LEFT JOIN tasks AS t ON p.id = t.project_id',
        groupBy: 'p.id',
        selectParams: [now],
        orderBy: 'fold_text(p.name), p.id',
        page,
        limit,
      });
      return { data: rows, meta };
    },
    project(id, now) {
      return db
        .prepare(`SELECT ${projectFields} FROM ${tasksByProject} WHERE p.id = ? GROUP BY p.id`)
        .get(now, id);
    },
  };
}
