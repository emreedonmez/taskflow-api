import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readConfig } from '../../src/config/env.js';
import { calendarDate } from '../../src/validators/common.js';

describe('configuration and date boundaries', () => {
  it('defaults to a loopback listener, local database file, and info logs', () => {
    expect(readConfig({})).toEqual({
      host: '127.0.0.1',
      port: 3000,
      databasePath: resolve('data/taskflow.sqlite'),
      logLevel: 'info',
    });
    expect(
      readConfig({ HOST: '0.0.0.0', PORT: '4017', DATABASE_PATH: ':memory:', LOG_LEVEL: 'warn' }),
    ).toEqual({ host: '0.0.0.0', port: 4017, databasePath: ':memory:', logLevel: 'warn' });
  });

  it('describes invalid settings without including their raw values', () => {
    expect(() =>
      readConfig({ PORT: '70000', HOST: 'bad-host-secret', LOG_LEVEL: 'verbose' }),
    ).toThrow('Invalid environment configuration: HOST, PORT, LOG_LEVEL');
  });

  it('normalizes valid offsets and rejects dates that roll outside the calendar or UTC range', () => {
    const date = calendarDate();
    expect(date.parse('2028-02-29')).toBe('2028-02-29T23:59:59.999Z');
    expect(date.parse('2026-12-06T02:15:00.01+03:00')).toBe('2026-12-05T23:15:00.010Z');
    for (const input of [
      '2026-02-29',
      '2026-12-06T18:25:00',
      '2026-12-06T18:25:00+24:00',
      '0000-01-01T00:00:00+01:00',
      '9999-12-31T23:59:59-01:00',
    ]) {
      expect(date.safeParse(input).success).toBe(false);
    }
  });
});
