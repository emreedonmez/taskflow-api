const columns = `id, name, description, status, start_date AS startDate, due_date AS dueDate,
  created_at AS createdAt, updated_at AS updatedAt`;

export function projectRepository(db) {
  return {
    get(id) {
      return db.prepare(`SELECT ${columns} FROM projects WHERE id = ?`).get(id);
    },
  };
}
