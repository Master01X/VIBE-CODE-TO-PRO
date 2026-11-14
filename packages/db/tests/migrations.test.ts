import BetterSqlite3 from 'better-sqlite3';
import { describe, expect, it } from 'vitest';
import {
  MIGRATIONS,
  MigrationHistoryError,
  runMigrations,
  UnsupportedDatabaseVersionError,
} from '../src/migrations.js';

describe('SQLite migration lifecycle', () => {
  it('migrates a fresh database and safely reapplies migrations to existing data', () => {
    const database = new BetterSqlite3(':memory:');
    database.pragma('foreign_keys = ON');
    runMigrations(database);
    database
      .prepare('INSERT INTO users VALUES (?, ?, ?, ?)')
      .run('saved-user', 'Saved learner', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z');

    expect(database.pragma('user_version', { simple: true })).toBe(1);
    expect(runMigrations(database)).toBeUndefined();
    expect(
      database.prepare('SELECT display_name FROM users WHERE id = ?').get('saved-user'),
    ).toEqual({ display_name: 'Saved learner' });
    expect(database.prepare('SELECT version FROM schema_migrations').all()).toEqual([
      { version: 1 },
    ]);
    database.close();
  });

  it('rejects a database created by a newer app version', () => {
    const database = new BetterSqlite3(':memory:');
    database.pragma('user_version = 2');

    expect(() => runMigrations(database)).toThrow(UnsupportedDatabaseVersionError);
    database.close();
  });

  it('rejects modifications to an already-applied migration', () => {
    const database = new BetterSqlite3(':memory:');
    runMigrations(database);
    const alteredHistory = [{ ...MIGRATIONS[0]!, sql: `${MIGRATIONS[0]!.sql}\n-- changed` }];

    expect(() => runMigrations(database, alteredHistory)).toThrow(MigrationHistoryError);
    database.close();
  });

  it('rolls back a failed migration without changing the prior schema version', () => {
    const database = new BetterSqlite3(':memory:');
    const brokenMigrations = [
      ...MIGRATIONS,
      {
        version: 2,
        name: 'broken_upgrade',
        sql: 'CREATE TABLE rollback_probe (id TEXT) STRICT; INSERT INTO missing_table VALUES (1); PRAGMA user_version = 2;',
      },
    ];

    expect(() => runMigrations(database, brokenMigrations)).toThrow();
    expect(database.pragma('user_version', { simple: true })).toBe(1);
    expect(
      database
        .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'rollback_probe'")
        .get(),
    ).toBeUndefined();
    expect(database.prepare('SELECT version FROM schema_migrations').all()).toEqual([
      { version: 1 },
    ]);
    database.close();
  });
});
