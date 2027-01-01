import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeEach, afterEach, expect, it } from 'vitest';
import { openDatabase, transaction } from '../../src/config/database.js';
import { execute, lifetime } from '../../teams/service.js';
import { route, secure } from '../../teams/http.js';
const schema = ['database/migrations/001_initial.sql', 'teams/migrations/002_teams.sql']
  .map((n) => readFileSync(n, 'utf8'))
  .join('\n');
let db, owner, send, now;
beforeEach(() => {
  owner = undefined;
  now = Date.UTC(2026, 10, 1);
  db = openDatabase(':memory:');
  const sql = {
    exec(stmt, ...args) {
      if (args.length === 0 && stmt.startsWith('CREATE TABLE')) return db.exec(stmt);
      const prepared = db.prepare(stmt);
      if (prepared.columns().length) return { toArray: () => prepared.all(...args) };
      return { rowsWritten: prepared.run(...args).changes };
    },
  };
  send = (action, body = {}, session = owner?.auth, actorOverride) =>
    transaction(db, () =>
      execute(
        sql,
        schema,
        {
          action,
          body,
          session: ['join', 'login', 'create'].includes(action) ? undefined : session,
          actor:
            actorOverride ??
            (db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name='sessions'").get().n
              ? db.prepare('SELECT person FROM sessions WHERE token=?').get(
                  createHash('sha256')
                    .update(session ?? '')
                    .digest('hex'),
                )?.person
              : null),
        },
        now,
      ),
    );
  owner = send('create', { team: 'Launch', name: 'Ada' });
});
afterEach(() => db.close());
const member = (role) => send('join', { key: send('invite', { role }).invite, name: 'Sam' });
it('records a single movement and rejects a stale edit', () => {
  const a = send('add', { task: { title: 'Review' }, revision: 1 }).board;
  const id = a.tasks[0].id;
  const edit = { id, revision: a.revision, task: { status: 'completed' } };
  expect(() => send('edit', edit, owner.auth, crypto.randomUUID())).toThrow();
  const moved = send('edit', edit).board;
  expect(moved.tasks[0].completedAt).toBeTruthy();
  expect(() => send('edit', edit)).toThrow();
  expect(send('edit', { ...edit, revision: moved.revision }).board.revision).toBe(moved.revision);
  const events = send('history', { id }).history;
  expect(
    events.filter((v) => v.action === 'status_changed' && v.newValue === 'completed'),
  ).toHaveLength(1);
  expect(send('board').board.events.filter((v) => v.action === 'edit')).toHaveLength(1);
  expect(send('delete', { id, revision: moved.revision }).board.tasks).toHaveLength(0);
});
it('rolls back both the task and field history on activity failure', () => {
  db.exec(
    "CREATE TRIGGER stop_insert BEFORE INSERT ON events BEGIN SELECT RAISE(ABORT,'fault'); END",
  );
  expect(() => send('add', { task: { title: 'Rollback' }, revision: 1 })).toThrow();
  expect(send('board').board.tasks).toEqual([]);
  expect(db.prepare('SELECT COUNT(*) n FROM task_activity').get().n).toBe(0);
});
it('replacing an editor invitation with a viewer invitation invalidates the old key', () => {
  const old = send('invite', { role: 'editor' }).invite;
  const current = send('invite', { role: 'viewer' }).invite;
  expect(() => send('join', { key: old, name: 'Lee' })).toThrow(
    expect.objectContaining({ status: 401, code: 'expired' }),
  );
  const guest = send('join', { key: current, name: 'Lee' });
  expect(guest.board.me.role).toBe('viewer');
  expect(guest.board.revision).toBe(2);
  expect(() => send('add', { task: { title: 'Draft' }, revision: 2 }, guest.auth)).toThrow(
    expect.objectContaining({ status: 403, code: 'denied' }),
  );
  expect(send('board').board.tasks).toEqual([]);
});
it('uses single-use invitations, checks viewer permissions and revokes access', () => {
  const key = send('invite', { role: 'viewer' }).invite;
  const viewer = send('join', { key, name: 'Guest' });
  expect(() => send('join', { key, name: 'Again' })).toThrow();
  expect(() => send('add', { task: { title: 'Blocked' }, revision: 2 }, viewer.auth)).toThrow();
  expect(send('board', {}, viewer.auth).board.me.role).toBe('viewer');
  send('remove', { id: viewer.board.me.id, revision: 2 });
  expect(() => send('board', {}, viewer.auth)).toThrow();
  expect(() => send('login', { key: viewer.access })).toThrow();
});
it('scopes task assignment, role changes and board deletion', () => {
  const editor = member('editor');
  const id = editor.board.me.id;
  for (const [action, input] of [
    ['close', { revision: 2 }],
    ['remove', { id: owner.board.me.id, revision: 2 }],
    ['invite', { role: 'editor' }],
  ])
    expect(() => send(action, input, editor.auth)).toThrow();
  expect(() => send('remove', { id: owner.board.me.id, revision: 2 })).toThrow();
  expect(() =>
    send('add', { task: { title: 'Bad', assigneeId: crypto.randomUUID() }, revision: 2 }),
  ).toThrow();
  expect(() => send('add', { task: { title: 'Bad', role: 'owner' }, revision: 2 })).toThrow();
  const board = send(
    'add',
    { task: { title: 'Own', assigneeId: id }, revision: 2 },
    editor.auth,
  ).board;
  expect(board.tasks[0].assigneeId).toBe(id);
  expect(JSON.stringify(board)).not.toMatch(/credential|@example|session|access/);
  expect(send('close', { revision: 3 }).close).toBe(true);
});
it('expires invitations, sessions and boards, rotating credentials on sign in', () => {
  const key = send('invite', { role: 'editor' }).invite;
  now += 900001;
  expect(() => send('join', { key, name: 'Late' })).toThrow();
  const active = send('login', { key: owner.access });
  expect(() => send('board')).toThrow();
  expect(() => send('login', { key: active.auth })).toThrow();
  send('logout', {}, active.auth);
  expect(() => send('board', {}, active.auth)).toThrow();
  const next = send('login', { key: owner.access });
  now += 86400001;
  expect(() => send('board', {}, next.auth)).toThrow();
  now += lifetime;
  expect(() => send('login', { key: owner.access })).toThrow();
});
it('rejects cross-origin and oversized writes, limits traffic and hides credentials', async () => {
  const env = {
    AUTH: { limit: async () => ({ success: true }) },
    BOARDS: { getByName: () => ({ fetch: async () => Response.json(owner) }) },
  };
  const call = (origin = 'https://board.test', body = '{}') =>
    route(
      new Request('https://board.test/api/create', {
        method: 'POST',
        headers: { origin, 'content-type': 'application/json', 'x-taskflow': '1' },
        body,
      }),
      env,
    );
  expect((await call('https://other.test')).status).toBe(403);
  expect((await call(undefined, ' '.repeat(8192) + '{}')).status).toBe(400);
  const result = secure(await call());
  expect(result.headers.get('set-cookie')).toContain('Secure; HttpOnly; SameSite=Strict');
  expect(result.headers.get('cache-control')).toBe('no-store');
  expect(await result.text()).not.toContain(owner.auth);
  env.AUTH.limit = async () => ({ success: false });
  expect((await call()).status).toBe(429);
});
