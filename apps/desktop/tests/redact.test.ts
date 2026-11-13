import { describe, expect, it } from 'vitest';
import { REDACTION_MARKER, redact, scanForSecrets } from '../main/redact.js';

const FAKE_KEY = 'nvapi-TEST-000';
const UNRECOGNIZED_KEY = 'test-key-0000';

describe('redact', () => {
  it('replaces configured key values with the fixed marker', () => {
    const text = `key=${FAKE_KEY} and again ${UNRECOGNIZED_KEY}`;

    const result = redact(text, [FAKE_KEY, UNRECOGNIZED_KEY]);

    expect(result).toBe(`key=${REDACTION_MARKER} and again ${REDACTION_MARKER}`);
    expect(result).not.toContain(FAKE_KEY);
    expect(result).not.toContain(UNRECOGNIZED_KEY);
  });

  it('replaces recognizable nvapi- tokens even when they are not configured', () => {
    const result = redact(`request failed for ${FAKE_KEY} at startup`);

    expect(result).toBe(`request failed for ${REDACTION_MARKER} at startup`);
    expect(result).not.toContain(FAKE_KEY);
  });

  it('keeps ordinary text intact and tolerates duplicate or empty configured keys', () => {
    const text = 'No secret here.';

    expect(redact(text, [FAKE_KEY, FAKE_KEY, ''])).toBe(text);
    expect(redact(text)).toBe(text);
  });

  it('redacts the longest matching configured key first', () => {
    const longKey = `${FAKE_KEY}-suffix`;

    expect(redact(longKey, [FAKE_KEY, longKey])).toBe(REDACTION_MARKER);
  });
});

describe('scanForSecrets', () => {
  it('reports only whether a configured secret was found', () => {
    const result = scanForSecrets(`prefix ${UNRECOGNIZED_KEY} suffix`, [UNRECOGNIZED_KEY]);

    expect(result).toEqual({ found: true });
    expect(Object.keys(result)).toEqual(['found']);
    expect(JSON.stringify(result)).not.toContain(UNRECOGNIZED_KEY);
  });

  it('detects recognizable nvapi- tokens without returning them', () => {
    const result = scanForSecrets(`Authorization: Bearer ${FAKE_KEY}`);

    expect(result).toEqual({ found: true });
    expect(JSON.stringify(result)).not.toContain(FAKE_KEY);
  });

  it('reports no secret for clean text', () => {
    expect(scanForSecrets('The lesson text is safe.', [FAKE_KEY])).toEqual({ found: false });
    expect(scanForSecrets('', [])).toEqual({ found: false });
  });
});
