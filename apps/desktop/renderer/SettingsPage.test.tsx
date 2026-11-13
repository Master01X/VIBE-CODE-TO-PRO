import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getKeyStatusPresentation, SettingsPage } from './SettingsPage.js';

describe('settings page', () => {
  it('renders independent, labeled key controls without pre-filling a secret', () => {
    const markup = renderToStaticMarkup(<SettingsPage />);

    expect(markup).toContain('Tutor API key');
    expect(markup).toContain('Scorer API key');
    expect(markup).toContain('type="password"');
    expect(markup).toContain('Test to check whether a key is saved.');
    expect(markup).toContain('Test a key only when you choose to.');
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
});
