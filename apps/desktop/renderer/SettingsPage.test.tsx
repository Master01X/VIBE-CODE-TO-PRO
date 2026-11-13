import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getKeyStatusPresentation, parseRoleLimitDraft, SettingsPage } from './SettingsPage.js';

describe('settings page', () => {
  it('renders independent, labeled key controls without pre-filling a secret', () => {
    const markup = renderToStaticMarkup(<SettingsPage />);

    expect(markup).toContain('Tutor API key');
    expect(markup).toContain('Scorer API key');
    expect(markup).toContain('type="password"');
    expect(markup).toContain('Test to check whether a key is saved.');
    expect(markup).toContain('Test a key only when you choose to.');
    expect(markup).toContain('Daily request cap');
    expect(markup).toContain('Usage today');
  });

  it('maps every key test result to a safe, user-facing status', () => {
    expect(getKeyStatusPresentation('valid').message).toBe('Connection verified.');
    expect(getKeyStatusPresentation('missing_key').label).toBe('No key');
    expect(getKeyStatusPresentation('invalid_key').message).toContain('rejected');
    expect(getKeyStatusPresentation('rate_limited').label).toBe('Rate limited');
    expect(getKeyStatusPresentation('offline').label).toBe('Offline');
    expect(getKeyStatusPresentation('provider_error').label).toBe('Provider error');
    expect(getKeyStatusPresentation('testing').label).toBe('Testing');
  });

  it('accepts unlimited daily caps but rejects invalid numeric limits', () => {
    const valid = parseRoleLimitDraft({
      dailyRequestCap: '',
      dailyTokenCap: '100000',
      perMinuteRequestLimit: '5',
      unlimitedDailyRequestCap: true,
      unlimitedDailyTokenCap: false,
    });
    expect(valid).toEqual({
      dailyRequestCap: null,
      dailyTokenCap: 100000,
      perMinuteRequestLimit: 5,
    });

    expect(
      parseRoleLimitDraft({
        dailyRequestCap: '1.5',
        dailyTokenCap: '100000',
        perMinuteRequestLimit: '5',
        unlimitedDailyRequestCap: false,
        unlimitedDailyTokenCap: false,
      }),
    ).toBeNull();
    expect(
      parseRoleLimitDraft({
        dailyRequestCap: '5',
        dailyTokenCap: '100000',
        perMinuteRequestLimit: '0',
        unlimitedDailyRequestCap: false,
        unlimitedDailyTokenCap: false,
      }),
    ).toBeNull();
  });
});
