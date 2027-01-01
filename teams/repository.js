import { randomUUID } from 'node:crypto';
import { taskRepository } from '../src/repositories/tasks.js';
import { employeeRepository } from '../src/repositories/employees.js';
import { projectRepository } from '../src/repositories/projects.js';
import { taskService } from '../src/services/tasks.js';

// The caller wraps each request in one synchronous storage transaction.
export function repository(sql, clock) {
  const prepare = (stmt) => ({
    all: (...args) => sql.exec(stmt, ...args).toArray(),
    get: (...args) => sql.exec(stmt, ...args).toArray()[0],
    run: (...args) => ({ changes: sql.exec(stmt, ...args).rowsWritten }),
  });
  const db = { prepare, isTransaction: true, atomic: (fn) => fn() };
  const employees = employeeRepository(db);
  const tasks = taskService({
    db,
    employees,
    projects: projectRepository(db),
    tasks: taskRepository(db),
    clock,
  });
  const run = (s, ...args) => prepare(s).run(...args);
  const get = (s, ...args) => prepare(s).get(...args);
  const all = (s, ...args) => prepare(s).all(...args);
  const meta = () => get('SELECT * FROM board');
  return {
    tasks,
    meta,
    initialized: () => !!get("SELECT name FROM sqlite_master WHERE type='table' AND name='board'"),
    init(schema, name, expires) {
      sql.exec(schema);
      run('INSERT INTO board VALUES (?,0,?)', name, expires);
    },
    add(name, role, key) {
      const id = randomUUID();
      const stamp = clock().toISOString();
      employees.insert({
        id,
        firstName: name,
        lastName: '·',
        email: id + '@example.invalid',
        department: 'Team',
        jobTitle: role,
        isActive: true,
        createdAt: stamp,
        updatedAt: stamp,
      });
      run('INSERT INTO accounts VALUES (?,?,?)', id, role, key);
      return id;
    },
    remove(id) {
      run('DELETE FROM accounts WHERE id=?', id);
      run('UPDATE employees SET is_active=0 WHERE id=?', id);
    },
    person: (id) =>
      get(
        'SELECT a.id,a.role,e.first_name AS name FROM accounts a JOIN employees e ON a.id=e.id WHERE a.id=?',
        id,
      ),
    personByKey: (key) => get('SELECT id FROM accounts WHERE credential=?', key)?.id,
    count: () => get('SELECT COUNT(*) AS count FROM employees').count,
    account: (token) =>
      get('SELECT person FROM sessions WHERE token=? AND expires>?', token, clock().valueOf())
        ?.person,
    session(id, hash) {
      run('DELETE FROM sessions WHERE person=? OR expires<=?', id, clock().valueOf());
      run('INSERT INTO sessions VALUES(?,?,?)', hash, id, clock().valueOf() + 86400000);
    },
    logout: (token) => run('DELETE FROM sessions WHERE token=?', token),
    invite(hash, role) {
      run('DELETE FROM invitations');
      run('INSERT INTO invitations VALUES (?,?,?)', hash, role, clock().valueOf() + 900000);
    },
    redeem(hash) {
      const role = get(
        'SELECT role FROM invitations WHERE token=? AND expires>?',
        hash,
        clock().valueOf(),
      )?.role;
      if (role) run('DELETE FROM invitations WHERE token=?', hash);
      return role;
    },
    change(actor, action, subject) {
      run('UPDATE board SET revision=revision+1');
      run(
        'INSERT INTO events(actor,action,subject,recorded) VALUES (?,?,?,?)',
        actor,
        action,
        subject,
        clock().toISOString(),
      );
      run('DELETE FROM events WHERE seq <= (SELECT MAX(seq)-100 FROM events)');
    },
    snapshot(me) {
      const employees = all(
        "SELECT e.id,e.first_name AS firstName,COALESCE(a.role,'removed') AS role FROM employees e LEFT JOIN accounts a ON a.id=e.id ORDER BY e.rowid",
      ).map((p) => ({ ...p, lastName: '', isActive: p.role !== 'removed' }));
      const ids = all('SELECT id,rowid AS number FROM tasks');
      const rows = tasks.list({ page: 1, limit: 100 }).data.map((t) => ({
        ...t,
        assignee: undefined,
        dueDate: t.dueDate?.slice(0, 10) ?? null,
        number: ids.find((x) => x.id === t.id).number,
      }));
      return {
        ...meta(),
        me,
        employees,
        projects: [],
        tasks: rows,
        events: all('SELECT * FROM events ORDER BY seq DESC LIMIT 30'),
      };
    },
  };
}
