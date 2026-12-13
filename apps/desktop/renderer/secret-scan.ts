/**
 * Local secret scanner for the Secrets Scanner tool and the Notebook warning. Everything runs on
 * this device: nothing is sent, saved or logged. Rules go from the most specific (a provider's own
 * key format) to the most general (a secret-looking assignment), and when two findings overlap the
 * more specific one wins. A finding never carries the secret itself, only a masked preview.
 */

export type SecretSeverity = 'critical' | 'high' | 'medium';

export interface SecretRule {
  readonly id: string;
  readonly label: string;
  readonly severity: SecretSeverity;
  /** Matches the secret. With `valueGroup`, only that group is the secret (the rest is context). */
  readonly pattern: RegExp;
  readonly valueGroup?: number;
  /** The group that holds the setting's name, for assignments such as `API_KEY=…`. */
  readonly keyGroup?: number;
  readonly separatorGroup?: number;
  readonly quoteGroup?: number;
  /** The name to give this secret in .env when the text does not name it. */
  readonly envName: string;
  /** What to do about it, in one or two sentences. */
  readonly advice: string;
  /** Extra test on the value: false means it is not a secret after all. */
  readonly accept?: (value: string, context: AssignmentContext) => boolean;
}

export interface AssignmentContext {
  readonly key: string;
  /** The value was in quotes. */
  readonly quoted: boolean;
  /** What joined name and value: =, :, := or =>. */
  readonly separator: string;
}

export interface SecretFinding {
  readonly id: string;
  readonly ruleId: string;
  readonly label: string;
  readonly severity: SecretSeverity;
  readonly line: number;
  readonly column: number;
  /** Offsets of the secret value in the scanned text (end exclusive). */
  readonly start: number;
  readonly end: number;
  /** The first few characters and the length: never the whole value. */
  readonly preview: string;
  /** The setting's name when the text gives one, such as STRIPE_SECRET_KEY. */
  readonly keyName: string | null;
  readonly envName: string;
  readonly advice: string;
}

export interface SkippedFinding extends SecretFinding {
  readonly reason: 'example' | 'allowed';
}

export interface SecretScanResult {
  /** Likely real secrets, in text order. */
  readonly findings: readonly SecretFinding[];
  /** Matches that look like documented examples or placeholders, or lines marked as allowed. */
  readonly skipped: readonly SkippedFinding[];
  /** The scanned text with every finding's value replaced by a labelled marker. */
  readonly redactedText: string;
  /** A .env.example for the findings: names only, no values. Empty when nothing was found. */
  readonly envExample: string;
}

/** A line holding this marker is reported as allowed, not as a secret. */
export const ALLOW_MARKER = 'secret-scan:allow';
export const MAX_SCAN_CHARS = 500_000;

const ROTATE =
  'Revoke it in the provider’s dashboard and make a new one: deleting it here does not un-leak it.';
const MOVE = 'Keep the new one in .env (git-ignored) and read it from the environment.';

/** Bits of entropy per character: random keys score high, words and repeated characters low. */
export const entropy = (value: string): number => {
  if (!value) return 0;
  const counts = new Map<string, number>();
  for (const char of value) counts.set(char, (counts.get(char) ?? 0) + 1);
  let bits = 0;
  for (const count of counts.values()) {
    const share = count / value.length;
    bits -= share * Math.log2(share);
  }
  return bits;
};

const PLACEHOLDER =
  /^(?:<[^>]*>|\$\{[^}]*\}|\{\{[^}]*\}\}|%[^%]+%|\[[^\]]*\]|x{3,}|\*{3,}|\.{3,}|-+|_+)$|^(?:your|my|the)[-_ ]|example|sample|placeholder|changeme|change[-_]me|replace[-_ ]?(?:me|this|with)|dummy|fake|redacted|insert[-_ ]|enter[-_ ]|xxxx|0000000|1234567|abcdefg|^(?:none|null|nil|undefined|true|false|empty|secret|password|token|test|todo|tbd)$/i;

/** A value that reads a secret from somewhere else instead of holding one. */
const CODE_REFERENCE =
  /^(?:process\.env|import\.meta\.env|os\.environ|os\.getenv|getenv|env\(|ENV\[|config\.|settings\.|secrets\.|vault\.|\$[A-Z_]|\$\(|self\.|this\.)|[()]|^[a-z][A-Za-z0-9]*\.[a-z][A-Za-z0-9.]*$/;

/** Type names and keywords that follow a colon in code, not secret values. */
const TYPE_WORD =
  /^(?:string|number|boolean|bigint|object|any|unknown|never|void|str|int|bool|bytes|text|varchar(?:\(\d+\))?|required|optional|nullable)$/i;

/** Documented example keys and values made of one repeated character. */
const isExampleValue = (value: string): boolean =>
  PLACEHOLDER.test(value) || /^(.)\1+$/.test(value.replace(/^[A-Za-z]+[-_]/, ''));

/**
 * A setting's name must end with one of these words. The pattern only reads a bounded name and
 * this check runs afterwards, so a long run of name characters cannot make the scan slow.
 */
const SECRET_NAME_END =
  /(?:api[_-]?key|apikey|secret[_-]?key|private[_-]?key|access[_-]?key|client[_-]?secret|secret|auth[_-]?token|access[_-]?token|refresh[_-]?token|token|passw(?:or)?d|pwd|passphrase|credentials?)$/i;

export const SECRET_RULES: readonly SecretRule[] = [
  {
    id: 'private-key',
    label: 'Private key',
    severity: 'critical',
    pattern:
      /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY(?: BLOCK)?-----(?:[\s\S]{0,20000}?-----END (?:[A-Z]+ )*PRIVATE KEY(?: BLOCK)?-----)?/g,
    envName: 'PRIVATE_KEY',
    advice: `Anyone with this key can sign in or sign as you. Make a new key pair, remove the old public key everywhere it is trusted, and keep the new private key in a file outside the project.`,
  },
  {
    id: 'anthropic-key',
    label: 'Anthropic API key',
    severity: 'critical',
    pattern: /\bsk-ant-(?:api|admin)\d{2}-[A-Za-z0-9_-]{20,}/g,
    envName: 'ANTHROPIC_API_KEY',
    advice: `It can spend your AI credit. ${ROTATE} ${MOVE}`,
  },
  {
    id: 'openai-key',
    label: 'OpenAI API key',
    severity: 'critical',
    pattern:
      /\bsk-(?:proj|svcacct|admin)-[A-Za-z0-9_-]{40,}|\bsk-[A-Za-z0-9]{20,}T3BlbkFJ[A-Za-z0-9]{20,}\b/g,
    envName: 'OPENAI_API_KEY',
    advice: `It can spend your AI credit. ${ROTATE} ${MOVE}`,
  },
  {
    id: 'nvidia-key',
    label: 'NVIDIA API key',
    severity: 'critical',
    pattern: /\bnvapi-[A-Za-z0-9][A-Za-z0-9._-]{31,}/g,
    envName: 'NVIDIA_API_KEY',
    advice: `It can spend your AI credit. ${ROTATE} In this app, keep it in Settings, where it is encrypted.`,
  },
  {
    id: 'stripe-live-key',
    label: 'Stripe live secret key',
    severity: 'critical',
    pattern: /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}\b/g,
    envName: 'STRIPE_SECRET_KEY',
    advice: `It can take payments and issue refunds on your real account. Roll it in the Stripe dashboard (Developers, API keys) now. ${MOVE}`,
  },
  {
    id: 'stripe-test-key',
    label: 'Stripe test secret key',
    severity: 'medium',
    pattern: /\b(?:sk|rk)_test_[A-Za-z0-9]{16,}\b/g,
    envName: 'STRIPE_SECRET_KEY',
    advice: `No real money moves, but anyone can use your test account and read its data. Roll it before sharing. ${MOVE}`,
  },
  {
    id: 'stripe-webhook-secret',
    label: 'Stripe webhook signing secret',
    severity: 'high',
    pattern: /\bwhsec_[A-Za-z0-9]{24,}\b/g,
    envName: 'STRIPE_WEBHOOK_SECRET',
    advice: `With it, anyone can forge payment events your app will trust. Roll the endpoint’s signing secret in Stripe. ${MOVE}`,
  },
  {
    id: 'github-token',
    label: 'GitHub token',
    severity: 'critical',
    pattern: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})\b/g,
    envName: 'GITHUB_TOKEN',
    advice: `It can read or change your repositories. Revoke it (GitHub, Settings, Developer settings, Personal access tokens) and make one with fewer rights. ${MOVE}`,
  },
  {
    id: 'gitlab-token',
    label: 'GitLab token',
    severity: 'critical',
    pattern: /\bglpat-[A-Za-z0-9_-]{20,}\b/g,
    envName: 'GITLAB_TOKEN',
    advice: `It can read or change your projects. ${ROTATE} ${MOVE}`,
  },
  {
    id: 'aws-access-key-id',
    label: 'AWS access key ID',
    severity: 'high',
    pattern: /\b(?:AKIA|ASIA|ABIA|ACCA)[0-9A-Z]{16}\b/g,
    envName: 'AWS_ACCESS_KEY_ID',
    advice: `On its own it names a key; next to its secret it opens your cloud account. Deactivate the key in IAM if its secret was ever shared. ${MOVE}`,
  },
  {
    id: 'aws-secret-key',
    label: 'AWS secret access key',
    severity: 'critical',
    pattern:
      /\b(aws_?secret_?access_?key)\b["']?\s*[:=]\s*["']?([A-Za-z0-9/+=]{40})(?![A-Za-z0-9/+=])/gi,
    keyGroup: 1,
    valueGroup: 2,
    envName: 'AWS_SECRET_ACCESS_KEY',
    advice: `It opens your cloud account and its bill. Deactivate and delete the key in IAM now. ${MOVE}`,
  },
  {
    id: 'google-api-key',
    label: 'Google API key',
    severity: 'high',
    pattern: /\bAIza[0-9A-Za-z_-]{35}(?![0-9A-Za-z_-])/g,
    envName: 'GOOGLE_API_KEY',
    advice: `Anyone can run up usage on your project. Regenerate it in the Google Cloud console and restrict it to your app. ${MOVE}`,
  },
  {
    id: 'slack-token',
    label: 'Slack token',
    severity: 'critical',
    pattern: /\bxox[abposr]-[A-Za-z0-9-]{10,}\b/g,
    envName: 'SLACK_TOKEN',
    advice: `It can read and post in your workspace. ${ROTATE} ${MOVE}`,
  },
  {
    id: 'slack-webhook',
    label: 'Slack webhook URL',
    severity: 'high',
    pattern: /https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9_/-]{20,}/g,
    envName: 'SLACK_WEBHOOK_URL',
    advice: `Anyone with the URL can post into your channel. Remove the webhook in Slack and make a new one. ${MOVE}`,
  },
  {
    id: 'discord-webhook',
    label: 'Discord webhook URL',
    severity: 'high',
    pattern:
      /https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_-]{30,}/g,
    envName: 'DISCORD_WEBHOOK_URL',
    advice: `Anyone with the URL can post into your channel. Delete the webhook in the channel settings and make a new one. ${MOVE}`,
  },
  {
    id: 'sendgrid-key',
    label: 'SendGrid API key',
    severity: 'critical',
    pattern: /\bSG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])/g,
    envName: 'SENDGRID_API_KEY',
    advice: `It can send email as you. ${ROTATE} ${MOVE}`,
  },
  {
    id: 'twilio-key',
    label: 'Twilio API key',
    severity: 'high',
    pattern: /\bSK[0-9a-f]{32}\b/g,
    envName: 'TWILIO_API_KEY',
    advice: `With its secret it can send messages and calls on your bill. ${ROTATE} ${MOVE}`,
  },
  {
    id: 'npm-token',
    label: 'npm token',
    severity: 'critical',
    pattern: /\bnpm_[A-Za-z0-9]{36}\b/g,
    envName: 'NPM_TOKEN',
    advice: `It can publish packages under your name. Revoke it on npmjs.com (Access Tokens). ${MOVE}`,
  },
  {
    id: 'pypi-token',
    label: 'PyPI token',
    severity: 'critical',
    pattern: /\bpypi-[A-Za-z0-9_-]{50,}/g,
    envName: 'PYPI_TOKEN',
    advice: `It can publish packages under your name. Remove it in your PyPI account settings. ${MOVE}`,
  },
  {
    id: 'huggingface-token',
    label: 'Hugging Face token',
    severity: 'high',
    pattern: /\bhf_[A-Za-z0-9]{34,}\b/g,
    envName: 'HF_TOKEN',
    advice: `It can read or change your models and spaces. ${ROTATE} ${MOVE}`,
  },
  {
    id: 'connection-string',
    label: 'Database URL with a password',
    severity: 'critical',
    pattern:
      /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|rediss|amqps?|mssql):\/\/[^\s:@/'"]+:([^\s@/'"]+)@[^\s'"`]+/gi,
    valueGroup: 1,
    envName: 'DATABASE_URL',
    advice: `Anyone with it can read and change your data. Change the database user’s password, then keep the whole URL in .env as DATABASE_URL.`,
  },
  {
    id: 'url-password',
    label: 'Password in a URL',
    severity: 'high',
    pattern: /\bhttps?:\/\/[^\s:@/'"]+:([^\s@/'"]+)@[^\s'"`]+/gi,
    valueGroup: 1,
    envName: 'SERVICE_URL',
    advice: `The password travels with every copy of the link. Change it, and send credentials in a header read from the environment instead.`,
  },
  {
    id: 'bearer-token',
    label: 'Bearer token in a header',
    severity: 'high',
    pattern: /\bAuthorization\s*:\s*Bearer\s+([A-Za-z0-9._~+/-]{20,}=*)/gi,
    valueGroup: 1,
    envName: 'API_TOKEN',
    advice: `Whoever has it is signed in as you until it expires. Revoke the session or token, and build the header from an environment variable.`,
  },
  {
    id: 'jwt',
    label: 'Signed login token (JWT)',
    severity: 'high',
    pattern: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
    envName: 'AUTH_TOKEN',
    advice: `It may still sign someone in as the user it names. Sign that session out, and never paste live tokens into prompts or notes.`,
  },
  {
    id: 'secret-assignment',
    label: 'Secret-looking setting',
    severity: 'high',
    pattern: new RegExp(
      `(?<![A-Za-z0-9_.-])([A-Za-z0-9_.-]{1,80})["']?\\s*(:=|=>|=|:)\\s*(["'\`]?)([^\\s"'\`,;]{6,})\\3`,
      'gi',
    ),
    keyGroup: 1,
    separatorGroup: 2,
    quoteGroup: 3,
    valueGroup: 4,
    envName: 'SECRET',
    advice: `If this value is real, change it where it was issued. ${MOVE}`,
    accept: (value, { key, quoted, separator }) => {
      if (!SECRET_NAME_END.test(key)) return false;
      if (CODE_REFERENCE.test(value) || TYPE_WORD.test(value)) return false;
      // Unquoted words are names in code (`password: secretFromVault`), except in a .env line.
      const envLine = separator === '=' && /^[A-Z][A-Z0-9_]*$/.test(key);
      const bareWord = !quoted && !envLine && /^[A-Za-z_][A-Za-z_]*$/.test(value);
      if (bareWord) return false;
      if (/passw|pwd|passphrase/i.test(key)) return true;
      return value.length >= 12 && entropy(value) >= 3.2 && /\d/.test(value);
    },
  },
];

const SEVERITY_RANK: Record<SecretSeverity, number> = { critical: 0, high: 1, medium: 2 };
export const compareSeverity = (left: SecretSeverity, right: SecretSeverity): number =>
  SEVERITY_RANK[left] - SEVERITY_RANK[right];

/** The first characters and the length: enough to recognise the key, not to use it. */
export const maskValue = (value: string): string => {
  const shown = value.length > 12 ? 4 : Math.min(2, Math.floor(value.length / 4));
  return `${value.slice(0, shown)}${'•'.repeat(6)} (${value.length} characters)`;
};

const envNameOf = (key: string | null, fallback: string): string => {
  if (!key) return fallback;
  const name = key
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();
  return /^[A-Z_][A-Z0-9_]*$/.test(name) ? name : fallback;
};

interface Candidate {
  readonly finding: SecretFinding;
  readonly priority: number;
  readonly reason: SkippedFinding['reason'] | null;
}

/** Each rule's pattern with match indices on, so a group's offset is exact. */
const INDEXED = SECRET_RULES.map(
  (rule) => new RegExp(rule.pattern.source, `${rule.pattern.flags.replace('d', '')}d`),
);

const lineStarts = (text: string): number[] => {
  const starts = [0];
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] === '\n') starts.push(index + 1);
  }
  return starts;
};

const positionOf = (
  starts: readonly number[],
  offset: number,
): { line: number; column: number } => {
  let low = 0;
  let high = starts.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (starts[middle]! <= offset) low = middle;
    else high = middle - 1;
  }
  return { line: low + 1, column: offset - starts[low]! + 1 };
};

/** Scan text for secrets. Text past MAX_SCAN_CHARS is not scanned. */
export const scanForSecrets = (source: string): SecretScanResult => {
  const text = source.length > MAX_SCAN_CHARS ? source.slice(0, MAX_SCAN_CHARS) : source;
  const starts = lineStarts(text);
  const lines = text.split('\n');
  const candidates: Candidate[] = [];

  SECRET_RULES.forEach((rule, priority) => {
    for (const match of text.matchAll(INDEXED[priority]!)) {
      const group = rule.valueGroup ?? 0;
      const value = match[group];
      const span = match.indices?.[group];
      if (!value || !span) continue;
      const key = rule.keyGroup === undefined ? null : (match[rule.keyGroup] ?? null);
      const context: AssignmentContext = {
        key: key ?? '',
        quoted: Boolean(rule.quoteGroup !== undefined && match[rule.quoteGroup]),
        separator: rule.separatorGroup === undefined ? '' : (match[rule.separatorGroup] ?? ''),
      };
      if (rule.accept && !rule.accept(value, context)) continue;
      const [start, end] = span;
      const { line, column } = positionOf(starts, start);
      const example = isExampleValue(value) || /EXAMPLE|x{6,}|X{6,}/.test(value);
      const allowed = lines[line - 1]?.includes(ALLOW_MARKER) ?? false;
      candidates.push({
        finding: {
          id: `${rule.id}-${start}`,
          ruleId: rule.id,
          label: rule.label,
          severity: rule.severity,
          line,
          column,
          start,
          end,
          preview: maskValue(value),
          keyName: key,
          envName: envNameOf(key, rule.envName),
          advice: rule.advice,
        },
        priority,
        reason: allowed ? 'allowed' : example ? 'example' : null,
      });
    }
  });

  // The most specific rule wins an overlap: rules are listed from specific to general.
  // Characters already claimed by a kept finding: one pass over each span, however many findings.
  const claimed = new Uint8Array(text.length);
  const kept: Candidate[] = [];
  const byPriority = [...candidates].sort(
    (a, b) => a.priority - b.priority || a.finding.start - b.finding.start,
  );
  for (const candidate of byPriority) {
    const { start, end } = candidate.finding;
    if (claimed.subarray(start, end).includes(1)) continue;
    claimed.fill(1, start, end);
    kept.push(candidate);
  }
  kept.sort((a, b) => a.finding.start - b.finding.start);

  const findings = kept.filter((item) => item.reason === null).map((item) => item.finding);
  const skipped = kept.flatMap((item) =>
    item.reason === null ? [] : [{ ...item.finding, reason: item.reason }],
  );

  // Built from the scanned text only, so an unscanned tail can never reach the safe copy.
  const parts: string[] = [];
  let from = 0;
  for (const finding of findings) {
    parts.push(text.slice(from, finding.start), `[REDACTED: ${finding.label}]`);
    from = finding.end;
  }
  parts.push(text.slice(from));
  const redactedText = parts.join('');

  const names = [...new Set(findings.map((finding) => finding.envName))];
  const envExample = names.length
    ? [
        '# .env.example: commit this file. Put real values in .env, which git must ignore.',
        ...names.map((name) => `${name}=`),
        '',
      ].join('\n')
    : '';

  return { findings, skipped, redactedText, envExample };
};
