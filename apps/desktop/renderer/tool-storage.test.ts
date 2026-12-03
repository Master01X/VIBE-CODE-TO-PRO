import { describe, expect, it } from 'vitest';
import {
  filterNotebook,
  isToolsData,
  parseToolsData,
  scanForSecrets,
  type NotebookEntry,
} from './tool-storage.js';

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

const note = (overrides: Partial<NotebookEntry>): NotebookEntry => ({
  id: 'n1',
  kind: 'general',
  title: 'Title',
  body: '',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  ...overrides,
});

describe('isToolsData', () => {
  it('accepts a saved tool state and rejects malformed entries', () => {
    const empty = { prompts: [], graveyard: [], flashcards: [], notebook: [] };
    expect(isToolsData(empty)).toBe(true);
    expect(isToolsData({ ...empty, prompts: [{ text: 10 }] })).toBe(false);
    expect(isToolsData({ ...empty, notebook: [note({ kind: 'diary' as 'general' })] })).toBe(false);
  });
});

describe('parseToolsData', () => {
  it('gives tool data saved before the notebook an empty notebook and keeps the rest', () => {
    const card = { id: 'c1', front: 'Q', back: 'A', reviewCount: 2 };
    expect(parseToolsData({ prompts: [], graveyard: [], flashcards: [card] })).toEqual({
      prompts: [],
      graveyard: [],
      flashcards: [card],
      notebook: [],
    });
  });

  it('keeps saved notes and rejects invalid data', () => {
    const saved = { prompts: [], graveyard: [], flashcards: [], notebook: [note({})] };
    expect(parseToolsData(saved)).toEqual(saved);
    expect(parseToolsData({ prompts: 'x' })).toBeNull();
    expect(parseToolsData(null)).toBeNull();
  });
});

describe('filterNotebook', () => {
  const notes = [
    note({ id: 'old', kind: 'research', title: 'API limits', updatedAt: '2026-12-01T09:00:00Z' }),
    note({ id: 'new', kind: 'review', body: 'Week 2 recap', updatedAt: '2026-12-03T09:00:00Z' }),
    note({ id: 'mid', kind: 'research', body: 'rate LIMITS', updatedAt: '2026-12-02T09:00:00Z' }),
  ];

  it('lists the most recently edited note first', () => {
    expect(filterNotebook(notes, 'all', '').map(({ id }) => id)).toEqual(['new', 'mid', 'old']);
  });

  it('filters by kind and searches titles and bodies ignoring case', () => {
    expect(filterNotebook(notes, 'research', '').map(({ id }) => id)).toEqual(['mid', 'old']);
    expect(filterNotebook(notes, 'all', ' limits ').map(({ id }) => id)).toEqual(['mid', 'old']);
    expect(filterNotebook(notes, 'review', 'limits')).toEqual([]);
  });
});
