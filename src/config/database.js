import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const migrationsDirectory = new URL('../../database/migrations/', import.meta.url);

export function foldText(value) {
  return value.normalize('NFC').toLowerCase();
}

export function openDatabase(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path, { enableForeignKeyConstraints: true, timeout: 1500 });

  try {
    db.exec('PRAGMA trusted_schema = OFF');
    if (path !== ':memory:') db.exec('PRAGMA journal_mode = WAL');
    db.function('fold_text', { deterministic: true }, foldText);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

export function transaction(db, operation, { readOnly = false } = {}) {
  db.exec(readOnly ? 'BEGIN' : 'BEGIN IMMEDIATE');
  try {
    const result = operation();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK');
    throw error;
  }
}

export function migrate(db) {
  const files = readdirSync(migrationsDirectory)
    .filter((name) => /^\d{3}_[a-z_]+\.sql$/.test(name))
    .sort();

  return transaction(db, () => {
    db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY NOT NULL,
      applied_at TEXT NOT NULL
    ) STRICT`);
    const applied = new Set(
      db
        .prepare('SELECT name FROM schema_migrations')
        .all()
        .map(({ name }) => name),
    );
    const insert = db.prepare('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)');
    const pending = files.filter((name) => !applied.has(name));

    for (const name of pending) {
      db.exec(readFileSync(new URL(name, migrationsDirectory), 'utf8'));
      insert.run(name, new Date().toISOString());
    }
    return pending;
  });
}
