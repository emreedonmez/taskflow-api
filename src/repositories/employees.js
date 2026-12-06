import { readPage } from './page.js';

const columns = `id, first_name AS firstName, last_name AS lastName, email, department,
  job_title AS jobTitle, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt`;

function presentEmployee(row) {
  return { ...row, isActive: Boolean(row.isActive) };
}

function writableValues(employee) {
  return [
    employee.firstName,
    employee.lastName,
    employee.email,
    employee.department,
    employee.jobTitle,
    Number(employee.isActive),
    employee.updatedAt,
  ];
}

export function employeeRepository(db) {
  return {
    get(id) {
      const row = db.prepare(`SELECT ${columns} FROM employees WHERE id = ?`).get(id);
      return row && presentEmployee(row);
    },
    list({ page, limit }) {
      const { rows, meta } = readPage(db, {
        select: columns,
        from: 'employees',
        orderBy: 'fold_text(last_name), fold_text(first_name), id',
        page,
        limit,
      });
      return { data: rows.map(presentEmployee), meta };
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
    insert(employee) {
      db.prepare(
        `INSERT INTO employees (first_name, last_name, email, department, job_title, is_active, updated_at, created_at, id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(...writableValues(employee), employee.createdAt, employee.id);
    },
    update(employee) {
      db.prepare(
        `UPDATE employees SET first_name = ?, last_name = ?, email = ?, department = ?, job_title = ?,
        is_active = ?, updated_at = ? WHERE id = ?`,
      ).run(...writableValues(employee), employee.id);
    },
    hasTasks(id) {
      return Boolean(db.prepare('SELECT 1 FROM tasks WHERE assignee_id = ? LIMIT 1').get(id));
    },
    remove(id) {
      db.prepare('DELETE FROM employees WHERE id = ?').run(id);
    },
  };
}
