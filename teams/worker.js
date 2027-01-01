import { DurableObject } from 'cloudflare:workers';
import initial from '../database/migrations/001_initial.sql';
import teams from './migrations/002_teams.sql';
import { ApiError } from '../src/utils/api-error.js';
import { execute, lifetime } from './service.js';
import { secure, reply, route } from './http.js';

export class Board extends DurableObject {
  async fetch(request) {
    const input = await request.json();
    const storage = this.ctx.storage;
    try {
      const now = Date.now();
      const result = storage.transactionSync(() =>
        execute(storage.sql, initial + '\n' + teams, input, now),
      );
      if (input.action === 'create') await storage.setAlarm(now + lifetime);
      if (result.close) await storage.deleteAll();
      return Response.json(result);
    } catch (error) {
      if (error instanceof ApiError) return reply(error.status, error.code);
      throw error;
    }
  }
  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}
export default {
  async fetch(request, env) {
    try {
      return secure(await route(request, env));
    } catch {
      return secure(reply(503, 'unavailable'));
    }
  },
};
