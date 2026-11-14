import BetterSqlite3 from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createBackupService } from './backup.js';
import { runMigrations } from './migrations.js';
import { createRepositories } from './repositories.js';

const DATABASE_FILE_NAME = 'learn-to-vibe-code.sqlite3';

const createDatabase = (databasePath: string) => {
  const database = new BetterSqlite3(databasePath);
  try {
    database.pragma('foreign_keys = ON');
    database.pragma('busy_timeout = 5000');
    if (databasePath !== ':memory:') database.pragma('journal_mode = WAL');
    runMigrations(database);
    return {
      repositories: createRepositories(database),
      backup: createBackupService(database),
      close: (): void => {
        database.close();
      },
    };
  } catch (error) {
    database.close();
    throw error;
  }
};

export const openUserDatabase = (userDataDirectory: string) => {
  const directory = resolve(userDataDirectory);
  mkdirSync(directory, { recursive: true });
  return createDatabase(join(directory, DATABASE_FILE_NAME));
};

export const createInMemoryDatabase = () => createDatabase(':memory:');

export type DatabaseServices = ReturnType<typeof createInMemoryDatabase>;
