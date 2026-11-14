import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';
import {
  AiRoleSchema,
  KeySetRequestSchema,
  SAFE_KEY_INPUT_ERROR_MESSAGE,
  type AiRole,
} from '@learn-to-vibe-code/shared';

export const KEY_VAULT_FILE_NAME = 'key-vault.json';

const KEY_VAULT_FORMAT_VERSION = 1;

/**
 * Fixed, renderer-safe vault errors. They never include file paths, encrypted
 * bytes, decrypted values, or provider messages.
 */
export const KEY_VAULT_ERROR_MESSAGES = {
  encryptionUnavailable: 'Encrypted key storage is unavailable on this system.',
  readFailed: 'The saved API keys could not be read.',
  writeFailed: 'The API key could not be saved.',
  removeFailed: 'The API key could not be removed.',
  corrupt: 'The saved API key data is invalid.',
} as const;

const VAULT_ENTRY_ROLES = new Set<AiRole>(AiRoleSchema.options);

type VaultEntries = Partial<Record<AiRole, string>>;

export interface DecryptedKeyValue {
  result: string;
  shouldReEncrypt?: boolean;
}

/** Minimal surface of Electron's asynchronous `safeStorage`, injected for tests. */
export interface SafeStoragePort {
  isAsyncEncryptionAvailable(): Promise<boolean>;
  encryptStringAsync(plainText: string): Promise<Buffer>;
  decryptStringAsync(encrypted: Buffer): Promise<DecryptedKeyValue>;
}

export interface KeyVaultOptions {
  /** Electron's `app.getPath('userData')`; tests pass an isolated temp directory. */
  directory: string;
  safeStorage: SafeStoragePort;
}

export interface KeyVaultPort {
  setKey(role: AiRole, rawKey: string): Promise<void>;
  removeKey(role: AiRole): Promise<boolean>;
  getKey(role: AiRole): Promise<string | undefined>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isMissingFile = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  (error as { code?: unknown }).code === 'ENOENT';

const parseVaultFile = (contents: string): VaultEntries => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(contents);
  } catch {
    throw new Error(KEY_VAULT_ERROR_MESSAGES.corrupt);
  }

  if (!isRecord(parsed) || Object.keys(parsed).length !== 2) {
    throw new Error(KEY_VAULT_ERROR_MESSAGES.corrupt);
  }

  const { version, entries } = parsed;
  if (version !== KEY_VAULT_FORMAT_VERSION || !isRecord(entries)) {
    throw new Error(KEY_VAULT_ERROR_MESSAGES.corrupt);
  }

  const parsedEntries: VaultEntries = {};
  for (const [role, encoded] of Object.entries(entries)) {
    if (!VAULT_ENTRY_ROLES.has(role as AiRole)) {
      throw new Error(KEY_VAULT_ERROR_MESSAGES.corrupt);
    }

    if (typeof encoded !== 'string' || encoded.length === 0) {
      throw new Error(KEY_VAULT_ERROR_MESSAGES.corrupt);
    }

    const encrypted = Buffer.from(encoded, 'base64');
    if (encrypted.length === 0 || encrypted.toString('base64') !== encoded) {
      throw new Error(KEY_VAULT_ERROR_MESSAGES.corrupt);
    }

    parsedEntries[role as AiRole] = encoded;
  }

  return parsedEntries;
};

/**
 * Stores one encrypted blob per role in its own file under the Electron
 * user-data directory. There is deliberately no plaintext fallback, and this
 * module never touches SQLite. Operations are serialized so two concurrent
 * role writes cannot overwrite each other.
 */
export class KeyVault implements KeyVaultPort {
  readonly vaultPath: string;

  private readonly safeStorage: SafeStoragePort;

  private operationQueue: Promise<void> = Promise.resolve();

  constructor(options: KeyVaultOptions) {
    this.vaultPath = join(options.directory, KEY_VAULT_FILE_NAME);
    this.safeStorage = options.safeStorage;
  }

  async setKey(role: AiRole, rawKey: string): Promise<void> {
    const parsed = KeySetRequestSchema.safeParse({ role, key: rawKey });
    if (!parsed.success) {
      throw new Error(SAFE_KEY_INPUT_ERROR_MESSAGE);
    }

    await this.enqueue(async () => {
      await this.assertEncryptionAvailable();
      const entries = this.readEntries();

      let encrypted: Buffer;
      try {
        encrypted = await this.safeStorage.encryptStringAsync(parsed.data.key);
      } catch {
        throw new Error(KEY_VAULT_ERROR_MESSAGES.writeFailed);
      }

      try {
        entries[parsed.data.role] = encrypted.toString('base64');
      } finally {
        encrypted.fill(0);
      }

      this.writeEntries(entries, KEY_VAULT_ERROR_MESSAGES.writeFailed);
    });
  }

  async removeKey(role: AiRole): Promise<boolean> {
    if (!AiRoleSchema.safeParse(role).success) {
      throw new Error(SAFE_KEY_INPUT_ERROR_MESSAGE);
    }

    return this.enqueue(() => {
      const entries = this.readEntries();
      if (entries[role] === undefined) {
        return Promise.resolve(false);
      }

      delete entries[role];
      this.writeEntries(entries, KEY_VAULT_ERROR_MESSAGES.removeFailed);
      return Promise.resolve(true);
    });
  }

  async getKey(role: AiRole): Promise<string | undefined> {
    if (!AiRoleSchema.safeParse(role).success) {
      throw new Error(SAFE_KEY_INPUT_ERROR_MESSAGE);
    }

    return this.enqueue(async () => {
      const entries = this.readEntries();
      const encoded = entries[role];
      if (encoded === undefined) {
        return undefined;
      }

      await this.assertEncryptionAvailable();

      let decrypted: string;
      try {
        const encrypted = Buffer.from(encoded, 'base64');
        try {
          decrypted = await this.decrypt(encrypted);
        } finally {
          encrypted.fill(0);
        }
      } catch {
        throw new Error(KEY_VAULT_ERROR_MESSAGES.corrupt);
      }

      if (!KeySetRequestSchema.shape.key.safeParse(decrypted).success) {
        throw new Error(KEY_VAULT_ERROR_MESSAGES.corrupt);
      }

      return decrypted;
    });
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.operationQueue.then(operation, operation);
    this.operationQueue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  private async decrypt(encrypted: Buffer): Promise<string> {
    const first = await this.safeStorage.decryptStringAsync(encrypted);
    if (!first.shouldReEncrypt) return first.result;

    // Electron asks for a second read after a key rotation so the caller can
    // persist the refreshed ciphertext. M0-05 reads only; never log either result.
    const second = await this.safeStorage.decryptStringAsync(encrypted);
    return second.result;
  }

  private async assertEncryptionAvailable(): Promise<void> {
    let available: boolean;
    try {
      available = await this.safeStorage.isAsyncEncryptionAvailable();
    } catch {
      available = false;
    }

    if (!available) {
      throw new Error(KEY_VAULT_ERROR_MESSAGES.encryptionUnavailable);
    }
  }

  private readEntries(): VaultEntries {
    let contents: string | undefined;
    try {
      contents = readFileSync(this.vaultPath, 'utf8');
    } catch (error) {
      if (isMissingFile(error)) return {};
    }

    if (contents === undefined) {
      throw new Error(KEY_VAULT_ERROR_MESSAGES.readFailed);
    }

    return parseVaultFile(contents);
  }

  private writeEntries(entries: VaultEntries, failureMessage: string): void {
    const serialized = `${JSON.stringify(
      { version: KEY_VAULT_FORMAT_VERSION, entries },
      null,
      2,
    )}\n`;
    const temporaryPath = `${this.vaultPath}.${randomUUID()}.tmp`;

    try {
      mkdirSync(dirname(this.vaultPath), { recursive: true, mode: 0o700 });
      writeFileSync(temporaryPath, serialized, { encoding: 'utf8', mode: 0o600, flag: 'w' });
      renameSync(temporaryPath, this.vaultPath);
    } catch {
      try {
        rmSync(temporaryPath, { force: true });
      } catch {
        // A stale temp file is harmless and never contains plaintext.
      }
      throw new Error(failureMessage);
    }
  }
}
