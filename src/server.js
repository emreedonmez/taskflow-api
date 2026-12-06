import { once } from 'node:events';
import { createServer } from 'node:http';
import { createApp } from './app.js';
import { migrate, openDatabase } from './config/database.js';
import { readConfig } from './config/env.js';
import { createLogger } from './config/logger.js';

let logger = createLogger();
let db;

try {
  const config = readConfig();
  logger = createLogger(config.logLevel);
  db = openDatabase(config.databasePath);
  migrate(db);
  const server = createServer(createApp({ db, logger }));
  server.listen(config.port, config.host);
  await once(server, 'listening');
  logger.info({ host: config.host, port: config.port }, 'TaskFlow listening');

  function shutdown(signal) {
    process.off('SIGINT', shutdown);
    process.off('SIGTERM', shutdown);
    logger.info({ signal }, 'Stopping TaskFlow');
    const timer = setTimeout(() => server.closeAllConnections(), 5000);
    timer.unref();
    server.close(() => {
      clearTimeout(timer);
      db.close();
    });
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} catch (error) {
  db?.close();
  logger.error(
    { errorType: error.name, code: error.code ?? error.cause },
    error.cause === 'INVALID_CONFIGURATION' ? error.message : 'TaskFlow could not start',
  );
  process.exitCode = 1;
}
