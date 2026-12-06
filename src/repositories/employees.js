const columns = `id, first_name AS firstName, last_name AS lastName, email, department,
  job_title AS jobTitle, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt`;

function presentEmployee(row) {
  return { ...row, isActive: Boolean(row.isActive) };
}

export function employeeRepository(db) {
  return {
    get(id) {
      const row = db.prepare(`SELECT ${columns} FROM employees WHERE id = ?`).get(id);
      return row && presentEmployee(row);
    },
    findByName(name) {
      return db
        .prepare(
          `SELECT ${columns} FROM employees
        WHERE fold_text(first_name) = fold_text(?) OR fold_text(first_name || ' ' || last_name) = fold_text(?)
        ORDER BY id LIMIT 2`,
        )
        .all(name, name)
        .map(presentEmployee);
    },
  };
}
