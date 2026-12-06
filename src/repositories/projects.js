import { readPage } from './page.js';

const columns = `id, name, description, status, start_date AS startDate, due_date AS dueDate,
  created_at AS createdAt, updated_at AS updatedAt`;

function writableValues(project) {
  return [
    project.name,
    project.description,
    project.status,
    project.startDate,
    project.dueDate,
    project.updatedAt,
  ];
}

export function projectRepository(db) {
  return {
    get(id) {
      return db.prepare(`SELECT ${columns} FROM projects WHERE id = ?`).get(id);
    },
    list({ page, limit }) {
      const { rows, meta } = readPage(db, {
        select: columns,
        from: 'projects',
        orderBy: 'fold_text(name), id',
        page,
        limit,
      });
      return { data: rows, meta };
    },
    insert(project) {
      db.prepare(
        `INSERT INTO projects (name, description, status, start_date, due_date, updated_at, created_at, id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(...writableValues(project), project.createdAt, project.id);
    },
    update(project) {
      db.prepare(
        `UPDATE projects SET name = ?, description = ?, status = ?, start_date = ?, due_date = ?,
        updated_at = ? WHERE id = ?`,
      ).run(...writableValues(project), project.id);
    },
    hasTasks(id) {
      return Boolean(db.prepare('SELECT 1 FROM tasks WHERE project_id = ? LIMIT 1').get(id));
    },
    remove(id) {
      db.prepare('DELETE FROM projects WHERE id = ?').run(id);
    },
  };
}
