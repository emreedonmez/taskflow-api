import pino from 'pino';

export function createLogger(level = 'info', destination) {
  return pino(
    {
      level,
      base: undefined,
      timestamp: pino.stdTimeFunctions.isoTime,
      redact: {
        paths: [
          'authorization',
          'cookie',
          'email',
          'password',
          'token',
          'req.headers',
          'req.body',
          'request.body',
        ],
        remove: true,
      },
    },
    destination,
  );
}
