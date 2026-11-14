import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { KEY_VAULT_ERROR_MESSAGES, KEY_VAULT_FILE_NAME, KeyVault } from '../main/key-vault.js';
import { createFakeSafeStorage, type FakeSafeStorage } from './support/fake-safe-storage.js';

const FAKE_KEY = 'nvapi-TEST-000';

describe('KeyVault', () => {
  let directory: string;
  let vaultPath: string;
  let storage: FakeSafeStorage;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'ltvc-key-vault-'));
    vaultPath = join(directory, KEY_VAULT_FILE_NAME);
    storage = createFakeSafeStorage();
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it('fails explicitly when encryption is unavailable and writes no file', async () => {
    storage.available = false;
    const vault = new KeyVault({ directory, safeStorage: storage });

    await expect(vault.setKey('tutor', FAKE_KEY)).rejects.toThrow(
      KEY_VAULT_ERROR_MESSAGES.encryptionUnavailable,
    );
    expect(existsSync(vaultPath)).toBe(false);
    expect(storage.encryptCalls).toBe(0);
  });

  it('persists only encrypted bytes and reloads the key from a new vault instance', async () => {
    const vault = new KeyVault({ directory, safeStorage: storage });
    await vault.setKey('tutor', FAKE_KEY);

    const onDisk = readFileSync(vaultPath, 'utf8');
    expect(onDisk).not.toContain(FAKE_KEY);
    expect(onDisk).not.toContain('TEST-000');
    expect(existsSync(vaultPath)).toBe(true);

    const reloaded = new KeyVault({ directory, safeStorage: storage });
    expect(await reloaded.getKey('tutor')).toBe(FAKE_KEY);
    expect(await reloaded.getKey('scorer')).toBeUndefined();
  });

  it('sets and removes each role independently', async () => {
    const vault = new KeyVault({ directory, safeStorage: storage });
    await vault.setKey('tutor', FAKE_KEY);
    await vault.setKey('scorer', FAKE_KEY);

    expect(await vault.removeKey('scorer')).toBe(true);
    expect(await vault.getKey('scorer')).toBeUndefined();
    expect(await vault.getKey('tutor')).toBe(FAKE_KEY);
    expect(await vault.removeKey('scorer')).toBe(false);

    expect(await vault.removeKey('tutor')).toBe(true);
    expect(await vault.getKey('tutor')).toBeUndefined();
  });

  it('serializes concurrent role writes without losing either key', async () => {
    const vault = new KeyVault({ directory, safeStorage: storage });

    await Promise.all([vault.setKey('tutor', FAKE_KEY), vault.setKey('scorer', FAKE_KEY)]);

    expect(await vault.getKey('tutor')).toBe(FAKE_KEY);
    expect(await vault.getKey('scorer')).toBe(FAKE_KEY);
  });

  it('rejects malformed vault data with a fixed message that discloses nothing', async () => {
    writeFileSync(vaultPath, `{"version":1,"entries":{"tutor":"%%%${FAKE_KEY}%%%"}}`, 'utf8');
    const vault = new KeyVault({ directory, safeStorage: storage });

    try {
      await vault.getKey('tutor');
      throw new Error('Expected malformed vault data to fail.');
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toBe(KEY_VAULT_ERROR_MESSAGES.corrupt);
      expect((error as Error).message).not.toContain(FAKE_KEY);
    }
  });

  it('rejects invalid JSON and wrong vault versions without echoing contents', async () => {
    const vault = new KeyVault({ directory, safeStorage: storage });

    writeFileSync(vaultPath, '{"version":1,"entries":', 'utf8');
    await expect(vault.getKey('tutor')).rejects.toThrow(KEY_VAULT_ERROR_MESSAGES.corrupt);

    writeFileSync(vaultPath, '{"version":99,"entries":{}}', 'utf8');
    await expect(vault.getKey('tutor')).rejects.toThrow(KEY_VAULT_ERROR_MESSAGES.corrupt);
  });

  it('normalizes invalid keys to the shared safe message', async () => {
    const vault = new KeyVault({ directory, safeStorage: storage });

    await expect(vault.setKey('tutor', 'short')).rejects.toThrow('The API key request is invalid.');
    expect(storage.encryptCalls).toBe(0);
  });
});
