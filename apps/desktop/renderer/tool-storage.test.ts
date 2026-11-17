import { describe, expect, it } from 'vitest';
import { isToolsData, scanForSecrets } from './tool-storage.js';

describe('scanForSecrets', () => {
  it('finds and redacts a provider token without returning its value', () => {
    const token = `ghp_${'a'.repeat(36)}`;
    const result = scanForSecrets(`const first = true;\nGITHUB_TOKEN=${token}`);

    expect(result.findings).toEqual([{ line: 2, label: 'GitHub token' }]);
    expect(result.redactedText).not.toContain(token);
    expect(result.redactedText).toContain('[REDACTED GITHUB TOKEN]');
  });

  it('flags secret-like assignments but ignores common placeholders', () => {
    const result = scanForSecrets(
      'api_key = "real-token-value-123456"\npassword=your-password-here\nsecret=example-secret-value',
    );

    expect(result.findings).toEqual([{ line: 1, label: 'Secret-like assignment' }]);
    expect(result.redactedText).toContain('api_key = "[REDACTED]');
    expect(result.redactedText).toContain('your-password-here');
  });
});

describe('isToolsData', () => {
  it('accepts a saved tool state and rejects malformed entries', () => {
    expect(isToolsData({ prompts: [], graveyard: [], flashcards: [] })).toBe(true);
    expect(isToolsData({ prompts: [{ text: 10 }], graveyard: [], flashcards: [] })).toBe(false);
  });
});
