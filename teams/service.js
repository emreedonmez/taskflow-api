import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { id, requiredText } from '../src/validators/common.js';
import { taskFields } from '../src/validators/tasks.js';
import { ApiError } from '../src/utils/api-error.js';
import { repository } from './repository.js';

const name = requiredText(40);
const secret = z.string().regex(/^[a-f0-9]{64}$/);
const revision = z.int().nonnegative();
const empty = z.strictObject({});
const fields = { assignee: true, projectId: true };
const schemas = {
  create: z.strictObject({ name, team: name }),
  login: z.strictObject({ key: secret }),
  join: z.strictObject({ key: secret, name }),
  invite: z.strictObject({ role: z.enum(['editor', 'viewer']) }),
  remove: z.strictObject({ id, revision }),
  logout: empty,
  board: empty,
  close: z.strictObject({ revision }),
  history: z.strictObject({ id }),
  add: z.strictObject({ task: taskFields.omit(fields), revision }),
  edit: z.strictObject({
    id,
    task: taskFields
      .omit(fields)
      .partial()
      .refine((x) => Object.keys(x).length > 0),
    revision,
  }),
  delete: z.strictObject({ id, revision }),
};
export const token = () => randomBytes(32).toString('hex');
const hash = (s) => createHash('sha256').update(s).digest('hex');
export const lifetime = 7 * 86400000;
function check(condition, status = 403, code = 'denied') {
  if (!condition) throw new ApiError(status, code, 'Request rejected');
}
export function execute(sql, schema, { action, body, session, actor }, now = Date.now()) {
  check(Object.hasOwn(schemas, action), 404, 'missing');
  const parsed = schemas[action].safeParse(body);
  check(parsed.success, 400, 'invalid');
  const input = parsed.data;
  const db = repository(sql, () => new Date(now));
  let person, access, auth;
  const initialized = db.initialized();
  if (action === 'create') {
    check(!initialized);
    db.init(schema, input.team, now + lifetime);
  } else check(initialized && db.meta().expires > now, 401, 'expired');
  if (action === 'create' || action === 'join') {
    const role = action === 'create' ? 'owner' : db.redeem(hash(input.key));
    check(role, 401, 'expired');
    check(db.count() < 12, 409, 'capacity');
    access = token();
    person = db.add(input.name, role, hash(access));
    db.change(input.name, action, db.meta().name);
  } else if (action === 'login') {
    person = db.personByKey(hash(input.key));
  } else {
    check(secret.safeParse(session).success, 401, 'expired');
    person = db.account(hash(session));
  }
  check(person, 401, 'expired');
  const me = db.person(person);
  if (session && (action !== 'board' || actor)) check(actor === person, 401, 'expired');
  if (access || action === 'login') {
    auth = token();
    db.session(person, hash(auth));
  } else if (action === 'logout') {
    db.logout(hash(session));
    return { clear: true };
  } else if (action === 'history') {
    return { history: db.tasks.history(input.id, { page: 1, limit: 1000 }).data };
  } else if (action !== 'board') {
    check(me.role !== 'viewer');
    if (['invite', 'remove', 'close'].includes(action)) check(me.role === 'owner');
    if (action === 'invite') {
      const invite = token();
      db.invite(hash(invite), input.role);
      return { invite };
    }
    check(input.revision === db.meta().revision, 409, 'stale');
    if (action === 'close') return { close: true, clear: true };
    if (action === 'remove') {
      const member = db.person(input.id);
      check(member && member.role !== 'owner');
      db.remove(input.id);
      db.change(me.name, action, member.name);
    } else {
      check(db.meta().revision < 3000, 409, 'capacity');
      let task;
      if (action === 'add') {
        check(db.tasks.list({ page: 1, limit: 1 }).meta.total < 100, 409, 'capacity');
        task = db.tasks.create(input.task);
      } else {
        const previous = db.tasks.get(input.id);
        if (action === 'delete') {
          task = previous;
          db.tasks.remove(input.id);
        } else {
          task = db.tasks.update(input.id, input.task);
          if (previous === task || JSON.stringify(previous) === JSON.stringify(task))
            return { board: db.snapshot(me) };
        }
      }
      db.change(me.name, action, task.title);
    }
  }
  return { board: db.snapshot(me), access, auth };
}
