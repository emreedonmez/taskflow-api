import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

export function requestLog(logger) {
  return (req, res, next) => {
    const requestId = randomUUID();
    const start = performance.now();
    res.locals.requestId = requestId;
    res.set('X-Request-Id', requestId);

    res.once('close', () => {
      const statusCode = res.writableFinished ? res.statusCode : 499;
      const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';
      // Route templates omit identifiers, query strings, and unmatched user input.
      const endpoint = req.route
        ? `${res.locals.routePrefix ?? ''}${req.route.path === '/' && res.locals.routePrefix ? '' : req.route.path}`
        : '(unmatched)';
      logger[level](
        {
          method: req.method,
          endpoint,
          requestId,
          statusCode,
          durationMs: Math.round((performance.now() - start) * 100) / 100,
        },
        'HTTP request',
      );
    });
    next();
  };
}
