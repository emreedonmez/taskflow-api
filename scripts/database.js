import { migrate, openDatabase } from '../src/config/database.js';
import { readConfig } from '../src/config/env.js';

const [command] = process.argv.slice(2);
if (command !== 'migrate') throw new Error('Use db:migrate.');

const db = openDatabase(readConfig().databasePath);
try {
  const applied = migrate(db);
  console.log(
    applied.length ? `Applied migration(s): ${applied.join(', ')}` : 'Database is up to date.',
  );
} finally {
  db.close();
}
