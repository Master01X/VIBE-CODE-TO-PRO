import type { DecryptedKeyValue, SafeStoragePort } from '../../main/key-vault.js';

const XOR_BYTE = 0x5a;

const xor = (value: Buffer): Buffer => {
  const output = Buffer.alloc(value.length);
  for (let index = 0; index < value.length; index += 1) {
    output[index] = (value[index] ?? 0) ^ XOR_BYTE;
  }
  return output;
};

export interface FakeSafeStorage extends SafeStoragePort {
  available: boolean;
  encryptCalls: number;
  decryptCalls: number;
}

/**
 * Offline stand-in for Electron `safeStorage`. Encryption is reversible but
 * deliberately does not embed the plaintext, so tests can prove that no raw key
 * is written to disk. It never touches the real user-data directory.
 */
export const createFakeSafeStorage = (): FakeSafeStorage => ({
  available: true,
  encryptCalls: 0,
  decryptCalls: 0,
  isAsyncEncryptionAvailable(): Promise<boolean> {
    return Promise.resolve(this.available);
  },
  encryptStringAsync(plainText: string): Promise<Buffer> {
    this.encryptCalls += 1;
    return Promise.resolve(xor(Buffer.from(plainText, 'utf8')));
  },
  async decryptStringAsync(encrypted: Buffer): Promise<DecryptedKeyValue> {
    this.decryptCalls += 1;
    return { result: xor(encrypted).toString('utf8'), shouldReEncrypt: false };
  },
});
