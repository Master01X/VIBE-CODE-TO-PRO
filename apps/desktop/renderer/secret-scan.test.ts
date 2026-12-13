import { describe, expect, it } from 'vitest';
import {
  ALLOW_MARKER,
  entropy,
  maskValue,
  MAX_SCAN_CHARS,
  scanForSecrets,
  SECRET_RULES,
} from './secret-scan.js';

// Fake keys are built at run time from pieces, so no whole key-shaped string sits in the source
// (the repository's own secret scan would refuse it). None of them is a real key.
const MIX = 'Q7wR2tY9uP4zL6mN8vB3cK5hJ1gF0dS';
const body = (length: number, alphabet = MIX): string =>
  Array.from({ length }, (_, index) => alphabet[(index * 7 + 3) % alphabet.length]).join('');
const join = (...parts: string[]): string => parts.join('');

const rulesFound = (text: string): string[] => scanForSecrets(text).findings.map((f) => f.ruleId);

describe('scanForSecrets: provider keys', () => {
  const cases: [string, string, string][] = [
    ['anthropic-key', 'critical', join('sk-', 'ant-', 'api03-', body(40))],
    ['openai-key', 'critical', join('sk-', 'proj-', body(48))],
    ['nvidia-key', 'critical', join('nv', 'api-', body(40))],
    ['stripe-live-key', 'critical', join('sk', '_live_', body(24))],
    ['stripe-test-key', 'medium', join('sk', '_test_', body(24))],
    ['stripe-webhook-secret', 'high', join('wh', 'sec_', body(32))],
    ['github-token', 'critical', join('gh', 'p_', body(36))],
    ['gitlab-token', 'critical', join('gl', 'pat-', body(20))],
    ['aws-access-key-id', 'high', join('AK', 'IA', body(16, 'QWRTYPZLMNVBCKHJ23456789'))],
    ['google-api-key', 'high', join('AI', 'za', body(35))],
    ['slack-token', 'critical', join('xo', 'xb-', body(24))],
    ['npm-token', 'critical', join('np', 'm_', body(36))],
    ['huggingface-token', 'high', join('h', 'f_', body(34))],
    ['jwt', 'high', join('ey', 'J', body(20), '.ey', 'J', body(20), '.', body(20))],
  ];

  it.each(cases)('finds a %s', (ruleId, severity, key) => {
    const result = scanForSecrets(`const value = "${key}";`);
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]).toMatchObject({ ruleId, severity, line: 1, column: 16 });
    expect(result.redactedText).not.toContain(key);
  });

  it('finds a Stripe live key written with underscores (the old scanner missed it)', () => {
    expect(rulesFound(`STRIPE_KEY=${join('sk', '_live_', body(30))}`)).toEqual(['stripe-live-key']);
  });

  it('finds an AWS secret key next to its name, and only the value is the secret', () => {
    const secret = body(40, 'Qw7R2t/Y9uP4+zL6mN8vB3cK5hJ1gF0dS');
    const result = scanForSecrets(`aws_secret_access_key = ${secret}`);
    expect(result.findings.map((f) => f.ruleId)).toEqual(['aws-secret-key']);
    expect(result.findings[0]!.keyName).toBe('aws_secret_access_key');
    expect(result.redactedText).toBe('aws_secret_access_key = [REDACTED: AWS secret access key]');
  });

  it('a private key block is one critical finding and is redacted whole', () => {
    const block = join(
      '-----BEGIN ',
      'RSA PRIVATE KEY-----\n',
      body(64),
      '\n',
      body(64),
      '\n-----END ',
      'RSA PRIVATE KEY-----',
    );
    const result = scanForSecrets(`before\n${block}\nafter`);
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]).toMatchObject({ ruleId: 'private-key', line: 2, column: 1 });
    expect(result.redactedText).toBe('before\n[REDACTED: Private key]\nafter');
  });

  it('a database URL hides only its password', () => {
    const password = body(14);
    const result = scanForSecrets(`DATABASE_URL=postgres://app:${password}@db.internal:5432/app`);
    expect(result.findings.map((f) => f.ruleId)).toEqual(['connection-string']);
    expect(result.redactedText).toBe(
      'DATABASE_URL=postgres://app:[REDACTED: Database URL with a password]@db.internal:5432/app',
    );
  });

  it('finds a bearer token in a header', () => {
    expect(rulesFound(`Authorization: Bearer ${body(32)}`)).toEqual(['bearer-token']);
  });
});

describe('scanForSecrets: secret-looking settings', () => {
  it('flags passwords in .env lines, JSON and YAML', () => {
    expect(rulesFound('DB_PASSWORD=supersecret')).toEqual(['secret-assignment']);
    expect(rulesFound('{ "password": "hunter22" }')).toEqual(['secret-assignment']);
    expect(rulesFound('password: S3cure!pass')).toEqual(['secret-assignment']);
  });

  it('flags a random-looking value under a secret name', () => {
    const result = scanForSecrets(`client_secret = "${body(18)}"`);
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]).toMatchObject({
      keyName: 'client_secret',
      envName: 'CLIENT_SECRET',
    });
  });

  it('leaves code that reads a secret from elsewhere, types and ordinary settings alone', () => {
    const code = [
      'const apiKey = process.env.API_KEY;',
      'password: string;',
      'token = getToken()',
      'max_tokens = 1024',
      'password: secretFromVault,',
      'API_KEY=${API_KEY}',
      'secret = config.secret',
      'apiKey: import.meta.env.VITE_KEY',
      'token: "short"',
      'auth_token = "plainwordsonlyhere"',
    ].join('\n');
    expect(scanForSecrets(code).findings).toEqual([]);
  });
});

describe('scanForSecrets: examples and allowed lines', () => {
  it('sets documented examples and placeholders apart instead of reporting them', () => {
    const text = [
      `AWS_ACCESS_KEY_ID=${join('AK', 'IA', 'IOSFODNN7', 'EXAMPLE')}`,
      `STRIPE_SECRET_KEY=${join('sk', '_live_', 'x'.repeat(24))}`,
      'API_KEY=your-api-key-here',
      'DB_PASSWORD=changeme-later',
      `GITHUB_TOKEN=${join('gh', 'p_', 'a'.repeat(36))}`,
    ].join('\n');
    const result = scanForSecrets(text);
    expect(result.findings).toEqual([]);
    expect(result.skipped.map((f) => [f.ruleId, f.reason])).toEqual([
      ['aws-access-key-id', 'example'],
      ['stripe-live-key', 'example'],
      ['secret-assignment', 'example'],
      ['github-token', 'example'],
    ]);
    expect(result.redactedText).toBe(text);
    expect(result.envExample).toBe('');
  });

  it(`a line marked ${ALLOW_MARKER} is reported as allowed`, () => {
    const result = scanForSecrets(`TOKEN=${join('gh', 'p_', body(36))} # ${ALLOW_MARKER}`);
    expect(result.findings).toEqual([]);
    expect(result.skipped[0]).toMatchObject({ ruleId: 'github-token', reason: 'allowed' });
  });
});

describe('scanForSecrets: results', () => {
  const github = join('gh', 'p_', body(36));
  const stripe = join('sk', '_live_', body(24));
  const text = `# config\nGITHUB_TOKEN=${github}\n\n  stripe: "${stripe}"\nDB_PASSWORD=supersecret`;
  const result = scanForSecrets(text);

  it('reports each secret once, by the most specific rule, in text order with positions', () => {
    expect(result.findings.map((f) => [f.ruleId, f.line, f.column])).toEqual([
      ['github-token', 2, 14],
      ['stripe-live-key', 4, 12],
      ['secret-assignment', 5, 13],
    ]);
    expect(text.slice(result.findings[0]!.start, result.findings[0]!.end)).toBe(github);
  });

  it('never carries a whole secret in a finding', () => {
    for (const finding of result.findings) {
      const value = text.slice(finding.start, finding.end);
      expect(JSON.stringify(finding)).not.toContain(value);
      expect(finding.preview).toMatch(/•{6} \(\d+ characters\)$/);
    }
  });

  it('redacts every finding and writes a .env.example with names only', () => {
    expect(result.redactedText).toBe(
      '# config\nGITHUB_TOKEN=[REDACTED: GitHub token]\n\n  stripe: "[REDACTED: Stripe live secret key]"\nDB_PASSWORD=[REDACTED: Secret-looking setting]',
    );
    expect(result.envExample).toBe(
      '# .env.example: commit this file. Put real values in .env, which git must ignore.\nGITHUB_TOKEN=\nSTRIPE_SECRET_KEY=\nDB_PASSWORD=\n',
    );
  });

  it('lists a .env name once even when two secrets share it', () => {
    const live = join('sk', '_live_', body(24));
    const test = join('sk', '_test_', body(26));
    expect(scanForSecrets(`${live}\n${test}`).envExample.split('\n').slice(1)).toEqual([
      'STRIPE_SECRET_KEY=',
      '',
    ]);
  });

  it('scans and returns at most MAX_SCAN_CHARS, so the safe copy holds nothing unscanned', () => {
    const tail = `\nTOKEN=${join('gh', 'p_', body(36))}`;
    const result = scanForSecrets('a'.repeat(MAX_SCAN_CHARS) + tail);
    expect(result.findings).toEqual([]);
    expect(result.redactedText).toHaveLength(MAX_SCAN_CHARS);
    expect(result.redactedText).not.toContain('TOKEN=');
  });

  it('finds nothing in ordinary text', () => {
    expect(scanForSecrets('The lesson explains tokens, keys and passwords.')).toEqual({
      findings: [],
      skipped: [],
      redactedText: 'The lesson explains tokens, keys and passwords.',
      envExample: '',
    });
  });
});

describe('helpers', () => {
  it('entropy is low for words and repeats, high for random keys', () => {
    expect(entropy('aaaaaaaa')).toBe(0);
    expect(entropy('password')).toBeLessThan(3);
    expect(entropy(body(24))).toBeGreaterThan(3.5);
  });

  it('maskValue shows at most four characters', () => {
    expect(maskValue('abcdefghijklmnop')).toBe('abcd•••••• (16 characters)');
    expect(maskValue('abcdefgh')).toBe('ab•••••• (8 characters)');
  });

  it('every rule has an id, advice and a .env name', () => {
    const ids = SECRET_RULES.map((rule) => rule.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const rule of SECRET_RULES) {
      expect(rule.advice.length).toBeGreaterThan(20);
      expect(rule.envName).toMatch(/^[A-Z][A-Z0-9_]*$/);
      expect(rule.pattern.flags).toContain('g');
    }
  });
});
