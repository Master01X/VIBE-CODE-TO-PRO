import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type Database from 'better-sqlite3';

export interface Migration {
  readonly version: number;
  readonly name: string;
  readonly sql: string;
}

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    name: 'initial_schema',
    sql: readFileSync(new URL('./migrations/001_initial_schema.sql', import.meta.url), 'utf8'),
  },
  {
    version: 2,
    name: 'lesson_player_state',
    sql: readFileSync(new URL('./migrations/002_lesson_player_state.sql', import.meta.url), 'utf8'),
  },
];

export class UnsupportedDatabaseVersionError extends Error {
  constructor(version: number) {
    super(`Database schema version ${version} is newer than this app supports.`);
    this.name = 'UnsupportedDatabaseVersionError';
  }
}

export class MigrationHistoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MigrationHistoryError';
  }
}

interface MigrationRow {
  version: number;
  name: string;
  checksum: string;
}

const checksum = (sql: string): string => createHash('sha256').update(sql).digest('hex');

const getUserVersion = (database: Database.Database): number =>
  Number(database.pragma('user_version', { simple: true }));

export const runMigrations = (
  database: Database.Database,
  migrations: readonly Migration[] = MIGRATIONS,
): void => {
  const maximumVersion = migrations.at(-1)?.version ?? 0;
  const userVersion = getUserVersion(database);
  if (userVersion > maximumVersion) throw new UnsupportedDatabaseVersionError(userVersion);

  const hasLedger = Boolean(
    database
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'schema_migrations'")
      .get(),
  );
  if (!hasLedger) {
    if (userVersion !== 0) {
      throw new MigrationHistoryError('Database user_version exists without a migration ledger.');
    }

    const hasUntrackedTables = Boolean(
      database
        .prepare(
          "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' LIMIT 1",
        )
        .get(),
    );
    if (hasUntrackedTables) {
      throw new MigrationHistoryError('Database contains tables without a migration ledger.');
    }
  }

  const applied = hasLedger
    ? ((database
        .prepare('SELECT version, name, checksum FROM schema_migrations ORDER BY version')
        .all() as MigrationRow[] | undefined) ?? [])
    : [];
  const migrationByVersion = new Map(migrations.map((migration) => [migration.version, migration]));

  for (const [index, row] of applied.entries()) {
    if (row.version > maximumVersion) throw new UnsupportedDatabaseVersionError(row.version);
    if (row.version !== index + 1) {
      throw new MigrationHistoryError('Migration ledger versions must be contiguous from 1.');
    }

    const migration = migrationByVersion.get(row.version);
    if (!migration || row.name !== migration.name || row.checksum !== checksum(migration.sql)) {
      throw new MigrationHistoryError(
        `Applied migration ${row.version} does not match the append-only migration history.`,
      );
    }
  }

  const ledgerVersion = applied.at(-1)?.version ?? 0;
  if (ledgerVersion !== userVersion) {
    throw new MigrationHistoryError('Database user_version does not match its migration ledger.');
  }

  for (const migration of migrations) {
    if (migration.version <= ledgerVersion) continue;
    if (migration.version !== getUserVersion(database) + 1) {
      throw new MigrationHistoryError('Migrations must be applied in contiguous version order.');
    }

    const applyMigration = database.transaction(() => {
      database.exec(migration.sql);
      database
        .prepare(
          'INSERT INTO schema_migrations (version, name, checksum, applied_at) VALUES (?, ?, ?, ?)',
        )
        .run(migration.version, migration.name, checksum(migration.sql), new Date().toISOString());
      if (getUserVersion(database) !== migration.version) {
        throw new MigrationHistoryError(
          `Migration ${migration.version} did not set the expected SQLite user_version.`,
        );
      }
    });

    applyMigration();
  }
};
