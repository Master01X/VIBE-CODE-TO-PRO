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

    expect(database.pragma('user_version', { simple: true })).toBe(2);
    expect(runMigrations(database)).toBeUndefined();
    expect(
      database.prepare('SELECT display_name FROM users WHERE id = ?').get('saved-user'),
    ).toEqual({ display_name: 'Saved learner' });
    expect(database.prepare('SELECT version FROM schema_migrations').all()).toEqual([
      { version: 1 },
      { version: 2 },
    ]);
    database
      .prepare('INSERT INTO lesson_player_states VALUES (?, ?, ?)')
      .run('week-1-day-1', '{"activeLessonId":"week-1-day-1"}', '2026-01-01T00:00:00.000Z');
    database
      .prepare('INSERT INTO lesson_player_checkpoints VALUES (?, ?, ?, ?, ?)')
      .run(
        'checkpoint-1',
        'week-1-day-1',
        1,
        '{"activeLessonId":"week-1-day-1"}',
        '2026-01-01T00:00:00.000Z',
      );
    expect(() =>
      database
        .prepare('UPDATE lesson_player_checkpoints SET sequence = 2 WHERE id = ?')
        .run('checkpoint-1'),
    ).toThrow(/immutable/);
    expect(() =>
      database.prepare('DELETE FROM lesson_player_checkpoints WHERE id = ?').run('checkpoint-1'),
    ).toThrow(/immutable/);
    database.close();
  });

  it('rejects a database created by a newer app version', () => {
    const database = new BetterSqlite3(':memory:');
    database.pragma('user_version = 3');

    expect(() => runMigrations(database)).toThrow(UnsupportedDatabaseVersionError);
    database.close();
  });

  it('rejects modifications to an already-applied migration', () => {
    const database = new BetterSqlite3(':memory:');
    runMigrations(database);
    const alteredHistory = MIGRATIONS.map((migration, index) =>
      index === 0 ? { ...migration, sql: `${migration.sql}\n-- changed` } : migration,
    );

    expect(() => runMigrations(database, alteredHistory)).toThrow(MigrationHistoryError);
    database.close();
  });

  it('rolls back a failed migration without changing the prior schema version', () => {
    const database = new BetterSqlite3(':memory:');
    const brokenMigrations = [
      ...MIGRATIONS,
      {
        version: 3,
        name: 'broken_upgrade',
        sql: 'CREATE TABLE rollback_probe (id TEXT) STRICT; INSERT INTO missing_table VALUES (1); PRAGMA user_version = 3;',
      },
    ];

    expect(() => runMigrations(database, brokenMigrations)).toThrow();
    expect(database.pragma('user_version', { simple: true })).toBe(2);
    expect(
      database
        .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'rollback_probe'")
        .get(),
    ).toBeUndefined();
    expect(database.prepare('SELECT version FROM schema_migrations').all()).toEqual([
      { version: 1 },
      { version: 2 },
    ]);
    database.close();
  });
});
