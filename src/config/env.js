import { resolve } from 'node:path';
import { z } from 'zod';

const variables = z.object({
  HOST: z.union([z.literal('localhost'), z.ipv4(), z.ipv6()]).default('127.0.0.1'),
  PORT: z
    .string()
    .regex(/^\d{1,5}$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(65535))
    .default(3000),
  DATABASE_PATH: z.string().trim().min(1).default('./data/taskflow.sqlite'),
  LOG_LEVEL: z.enum(['silent', 'fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

export function readConfig(env = process.env) {
  const parsed = variables.safeParse(env);
  if (!parsed.success) {
    const names = parsed.error.issues.map(({ path }) => path.join('.'));
    throw new Error(`Invalid environment configuration: ${names.join(', ')}`, {
      cause: 'INVALID_CONFIGURATION',
    });
  }

  const { HOST, PORT, DATABASE_PATH, LOG_LEVEL } = parsed.data;
  return {
    host: HOST,
    port: PORT,
    databasePath: DATABASE_PATH === ':memory:' ? DATABASE_PATH : resolve(DATABASE_PATH),
    logLevel: LOG_LEVEL,
  };
}
