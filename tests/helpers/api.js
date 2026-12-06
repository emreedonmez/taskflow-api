import request from 'supertest';
import { createApp } from '../../src/app.js';
import { migrate, openDatabase } from '../../src/config/database.js';
import { createLogger } from '../../src/config/logger.js';

export const fixedNow = '2026-12-06T12:00:00.000Z';
export const missingId = '8d7cd52c-89ef-4537-acd5-dce01190ae24';

export function fixture({ path = ':memory:', logger = createLogger('silent') } = {}) {
  const db = openDatabase(path);
  migrate(db);
  let now = fixedNow;
  const app = createApp({ db, logger, clock: () => new Date(now) });

  return { db, http: request(app), setClock: (value) => (now = value), close: () => db.close() };
}

export async function createTask(http, values = {}) {
  const result = await http
    .post('/tasks')
    .send({ title: 'Build API', ...values })
    .expect(201);
  return result.body.data;
}

export const employeeInput = {
  firstName: 'Musa',
  lastName: 'Kaya',
  email: 'musa.kaya@example.com',
  department: 'Platform',
  jobTitle: 'Developer',
};

export async function createEmployee(http, values = {}) {
  const result = await http
    .post('/employees')
    .send({ ...employeeInput, ...values })
    .expect(201);
  return result.body.data;
}

export async function createProject(http, values = {}) {
  const result = await http
    .post('/projects')
    .send({ name: 'API Platform', ...values })
    .expect(201);
  return result.body.data;
}
