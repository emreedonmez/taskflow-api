import { seedDemo } from '../database/seeds/demo.js';
import { migrate, openDatabase } from '../src/config/database.js';
import { readConfig } from '../src/config/env.js';

const [command] = process.argv.slice(2);
if (!['migrate', 'seed'].includes(command)) throw new Error('Use db:migrate or db:seed.');

const db = openDatabase(readConfig().databasePath);
try {
  const applied = migrate(db);
  console.log(
    applied.length ? `Applied migration(s): ${applied.join(', ')}` : 'Database is up to date.',
  );
  if (command === 'seed') {
    const seeded = seedDemo(db);
    console.log(
      seeded
        ? `Seeded ${seeded.employees} employees, ${seeded.projects} projects and ${seeded.tasks} tasks.`
        : 'The demo seed was already applied.',
    );
  }
} finally {
  db.close();
}
