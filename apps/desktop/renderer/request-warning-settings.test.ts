import { describe, expect, it } from 'vitest';
import {
  loadLargeRequestWarningSettings,
  shouldWarnAboutLargeRequest,
  updateLargeRequestWarningSettings,
} from './request-warning-settings.js';

const createStorage = (): Pick<Storage, 'getItem' | 'setItem'> => {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
};

describe('large request warning settings', () => {
  it('warns by default before sending long requests', () => {
    const settings = loadLargeRequestWarningSettings(createStorage()).settings;
    expect(settings).toEqual({ enabled: true, characterLimit: 8000 });
    expect(shouldWarnAboutLargeRequest('x'.repeat(8000), settings)).toBe(true);
    expect(shouldWarnAboutLargeRequest('x'.repeat(7999), settings)).toBe(false);
  });

  it('persists user-selected thresholds and can disable warnings', () => {
    const storage = createStorage();
    updateLargeRequestWarningSettings({ characterLimit: 10_000 }, storage);
    expect(loadLargeRequestWarningSettings(storage).settings.characterLimit).toBe(10_000);
    updateLargeRequestWarningSettings({ enabled: false }, storage);
    expect(
      shouldWarnAboutLargeRequest(
        'x'.repeat(20_000),
        loadLargeRequestWarningSettings(storage).settings,
      ),
    ).toBe(false);
  });

  it('rejects thresholds outside the supported range without persisting them', () => {
    const storage = createStorage();
    const result = updateLargeRequestWarningSettings({ characterLimit: 999 }, storage);
    expect(result.error).toContain('1,000 to 20,000');
    expect(loadLargeRequestWarningSettings(storage).settings.characterLimit).toBe(8000);
  });
});
