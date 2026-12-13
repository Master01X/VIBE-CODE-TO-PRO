import { SPEC_PACK_ARTIFACTS, type SpecPackContent } from '@learn-to-vibe-code/shared';
import { OWN_PARTS } from './anatomy-own-checks.js';
import { PROMPT_PARTS } from './anatomy-cases.js';
import { AUTH_CHECK_ITEMS } from './auth-own-checks.js';
import { GAUNTLET_LEVELS } from './gauntlet-cases.js';
import { handoffPrompt } from './handoff-own-checks.js';
import { readSavedPrompts } from './library-cases.js';
import { RULES_TITLE, SECTIONS, toManifestoDoc } from './manifesto-content.js';
import { PAYMENT_CHECK_ITEMS } from './payment-own-checks.js';
import { parseSeed } from './schema-own-checks.js';
import { scanForSecrets } from './secret-scan.js';
import { TEST_KINDS, testWriterPrompt, writtenTests } from './test-writer-own-checks.js';

/**
 * The Spec Pack export: only what the learner can take out of the app and use on a real
 * project — the manifesto, the rules file, their prompts, the planning documents and the
 * build plans — as a folder of ready files. Practice cases, scores, checks, simulated runs
 * and course exercises stay in the app.
 */

export interface ExportFile {
  /** Where the file goes inside the export folder, with `/` between folders. */
  readonly path: string;
  readonly text: string;
}

export interface SpecPackExport {
  readonly files: readonly ExportFile[];
  /** Paths of files that look like they hold a secret (API key, password, token). */
  readonly secretWarnings: readonly string[];
}

type Session = Readonly<Record<string, string | undefined>>;

const field = (session: Session | undefined, name: string): string => session?.[name]?.trim() ?? '';

/** A Markdown document: `# title`, then each non-empty `## heading` and its text. */
const doc = (title: string, sections: readonly (readonly [string, string])[]): string => {
  const filled = sections.filter(([, text]) => text.trim());
  if (!filled.length) return '';
  return [`# ${title}`, ...filled.map(([heading, text]) => `## ${heading}\n\n${text.trim()}`)]
    .join('\n\n')
    .concat('\n');
};

const checklist = (items: readonly string[]): string =>
  items.map((item) => `- [ ] ${item}`).join('\n');

/** JSON-looking text goes in a code block so it stays copyable. */
const maybeJson = (text: string): string =>
  /^[[{]/.test(text.trim()) ? `\`\`\`json\n${text.trim()}\n\`\`\`` : text;

const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)$/i;

/** A file name from a prompt title: lowercase words joined by `-`, safe on every system. */
export const fileSlug = (title: string, fallback = 'prompt'): string => {
  const slug = title
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  if (!slug) return fallback;
  return RESERVED.test(slug) ? `${slug}-${fallback}` : slug;
};

const withTitle = (title: string, text: string): string => {
  const body = text.trim();
  if (!body) return '';
  return `${/^#\s/.test(body) ? body : `# ${title}\n\n${body}`}\n`;
};

const manifestoFile = (session: Session | undefined): string => {
  const parsed = (() => {
    try {
      return toManifestoDoc(JSON.parse(session?.doc ?? 'null'));
    } catch {
      return null;
    }
  })();
  if (!parsed) {
    // The earlier editor kept the manifesto as one free-text field.
    return withTitle('How I’ll work with AI', field(session, 'manifesto'));
  }
  const rules = parsed.rules
    .filter((rule) => rule.text.trim())
    .map(
      (rule, index) =>
        `${index + 1}. ${rule.text.trim()}${rule.check.trim() ? `\n   How I’ll know: ${rule.check.trim()}` : ''}`,
    )
    .join('\n');
  return doc('How I’ll work with AI', [
    ...SECTIONS.slice(0, 3).map((section) => [section.title, parsed[section.id]] as const),
    [RULES_TITLE, rules],
    ...SECTIONS.slice(3).map((section) => [section.title, parsed[section.id]] as const),
  ]);
};

const anatomyPrompt = (session: Session | undefined): string =>
  doc(
    'Structured prompt',
    OWN_PARTS.map(
      (part) =>
        [
          PROMPT_PARTS.find((item) => item.id === part)?.label ?? part,
          field(session, part),
        ] as const,
    ),
  );

const apiPlan = (s: Session | undefined): string => {
  const endpoint = [field(s, 'method').toUpperCase(), field(s, 'route')].filter(Boolean).join(' ');
  return doc(`API plan${endpoint ? `: ${endpoint}` : ''}`, [
    ['What it does', field(s, 'purpose')],
    ['Request fields', field(s, 'fields')],
    ['Data trace', field(s, 'trace')],
    ['Success response', maybeJson(field(s, 'successBody'))],
    ['Error response', maybeJson(field(s, 'errorBody'))],
    ['Never include in a response', field(s, 'neverInclude')],
    ['Logging', field(s, 'logging')],
    ['Settings (environment variable names only)', field(s, 'envVars')],
    ['Stack notes', field(s, 'adapt')],
  ]);
};

const authPlan = (s: Session | undefined): string => {
  const sessionRules = [
    field(s, 'sessionValid') && `When valid: ${field(s, 'sessionValid')}`,
    field(s, 'sessionExpired') && `When expired: ${field(s, 'sessionExpired')}`,
  ]
    .filter(Boolean)
    .join('\n');
  const body = doc('Auth plan', [
    ['App', field(s, 'app')],
    ['What we collect', field(s, 'collect')],
    ['What we never collect', field(s, 'exclude')],
    ['Auth provider', field(s, 'provider')],
    ['Sign-up', field(s, 'signup')],
    ['Login', field(s, 'login')],
    ['Sessions', sessionRules],
    ['Access rules', field(s, 'rules')],
    ['Password reset', field(s, 'reset')],
  ]);
  return body
    ? `${body}\n## Check in the real app\n\n${checklist(AUTH_CHECK_ITEMS.map(([, label]) => label))}\n`
    : '';
};

const paymentPlan = (s: Session | undefined): string => {
  const body = doc('Payment plan', [
    ['What is sold', field(s, 'product')],
    ['Test and live modes', field(s, 'mode')],
    ['Checkout flow', field(s, 'checkout')],
    ['Webhook handler', field(s, 'rules')],
    ['Repeated and delayed events', field(s, 'delays')],
    ['Failures and refunds', field(s, 'failure')],
    ['Keys and settings', field(s, 'keys')],
  ]);
  const checks = PAYMENT_CHECK_ITEMS.filter(([id]) => id !== 'practice').map(([, label]) => label);
  return body ? `${body}\n## Check before launch\n\n${checklist(checks)}\n` : '';
};

const componentPlan = (s: Session | undefined): string => {
  const name = field(s, 'name');
  const screen = field(s, 'screen').split('\n')[0];
  return doc(`Component plan${screen ? `: ${screen}` : ''}`, [
    ['Screen', field(s, 'screen')],
    ['Regions', field(s, 'regions')],
    ['Components', field(s, 'components')],
    ['Data and events', field(s, 'trace')],
    [`States${name ? ` of ${name}` : ''}`, field(s, 'stateNotes')],
    ['Form', field(s, 'form')],
    ['Read before editing', field(s, 'confirm')],
  ]);
};

const databasePlan = (s: Session | undefined): string => {
  const query = [
    field(s, 'queryQuestion') && `Question: ${field(s, 'queryQuestion')}`,
    field(s, 'queryFields') && `Tables and fields: ${field(s, 'queryFields')}`,
    field(s, 'queryExpected') && `Expected: ${field(s, 'queryExpected')}`,
  ]
    .filter(Boolean)
    .join('\n');
  const body = doc('Database change plan', [
    ['Product need', field(s, 'need')],
    ['Tables', field(s, 'tables')],
    ['Query it must answer', query],
    ['Why this migration', field(s, 'migrationWhy')],
    ['Effect on existing data', field(s, 'impact')],
    ['Privacy', field(s, 'privacy')],
  ]);
  const checks = [
    'Take a backup first',
    'Read every line of the migration before it runs',
    'Try it on a copy with sample data first',
    'Check that the down migration undoes it',
  ];
  return body ? `${body}\n## Before running it\n\n${checklist(checks)}\n` : '';
};

const sqlValue = (value: string): string => {
  if (value === '' || /^null$/i.test(value)) return 'NULL';
  if (/^-?\d+(\.\d+)?$/.test(value)) return value;
  if (/^(true|false)$/i.test(value)) return value.toUpperCase();
  return `'${value.replace(/'/g, "''")}'`;
};

/** Seed rows (`table: column=value, …`) as SQL inserts; lines that cannot be read are noted. */
export const seedSql = (text: string): string => {
  const rows = parseSeed(text);
  if (!rows.length) return '';
  return [
    '-- Sample rows (invented data). Run after the migration.',
    ...rows.map((row) => {
      if (row.error) return `-- Line ${row.line} skipped: ${row.error}`;
      const columns = Object.keys(row.values);
      return `INSERT INTO ${row.table} (${columns.join(', ')}) VALUES (${columns
        .map((column) => sqlValue(row.values[column] ?? ''))
        .join(', ')});`;
    }),
    '',
  ].join('\n');
};

const testsPlan = (s: Session | undefined): string => {
  const tests = s ? writtenTests(s) : [];
  if (!tests.length) return '';
  const feature = field(s, 'feature');
  return doc(
    `Tests${feature ? `: ${feature}` : ''}`,
    TEST_KINDS.map(
      (kind) =>
        [
          kind.label,
          checklist(tests.filter((test) => test.kind === kind.id).map((test) => test.text)),
        ] as const,
    ),
  );
};

const progressFile = (s: Session | undefined): string =>
  doc('PROGRESS.md', [
    ['Completed work', field(s, 'done')],
    ['Current state', field(s, 'state')],
    ['Decisions', field(s, 'decisions')],
    ['Next steps', field(s, 'next')],
    ['Known issues', field(s, 'issues')],
    ['Do not touch', field(s, 'doNotTouch')],
  ]);

const sql = (text: string): string => (text.trim() ? `${text.trim()}\n` : '');

/** What each file is for, in the README. Order here is the README's order. */
const DESCRIPTIONS: readonly (readonly [RegExp, string])[] = [
  [
    /^AGENTS\.md$/,
    'Your rules file. Put it at the root of your project: most AI coding tools read it automatically.',
  ],
  [
    /^MANIFESTO\.md$/,
    'How you work with AI: your role, your rules and how you’ll know you kept them.',
  ],
  [
    /^PROGRESS\.md$/,
    'Your handoff note. Keep it at the project root and update it at the end of each session.',
  ],
  [/^prompts\//, 'A prompt ready to paste into your AI tool. Fill in any [brackets] first.'],
  [/^docs\/plans\//, 'A build plan to hand to your AI tool with the matching task.'],
  [/^docs\//, 'A planning document for the project.'],
  [/^db\/schema\.sql$/, 'Your data model as SQL tables.'],
  [/^db\/migration-up\.sql$/, 'The migration that makes your database change.'],
  [/^db\/migration-down\.sql$/, 'The migration that undoes it.'],
  [/^db\/seed\.sql$/, 'Invented sample rows to try the change on.'],
];

const describe = (path: string): string =>
  DESCRIPTIONS.find(([pattern]) => pattern.test(path))?.[1] ?? '';

const rank = (path: string): number => {
  const index = DESCRIPTIONS.findIndex(([pattern]) => pattern.test(path));
  return index === -1 ? DESCRIPTIONS.length : index;
};

const readme = (projectName: string, files: readonly ExportFile[], date: string): string =>
  [
    `# ${projectName}: Spec Pack`,
    '',
    `Exported from Vibely on ${date}. Every file is plain text: copy what you need into your project and use it with any AI coding tool.`,
    '',
    '## Files',
    '',
    ...files.map((file) => `- \`${file.path}\`: ${describe(file.path)}`),
    '',
    'Before you share these files, check that none of them holds a real key, password or token.',
    '',
  ].join('\n');

/** The export folder's files, README first; empty when the learner has nothing to take out yet. */
export const buildSpecPackExport = (
  content: SpecPackContent,
  now: Date = new Date(),
): SpecPackExport => {
  const sessions = content.toolSessions as Readonly<Record<string, Session | undefined>>;
  const files: ExportFile[] = [];
  const add = (path: string, text: string) => {
    if (text.trim()) files.push({ path, text });
  };

  add('AGENTS.md', withTitle('AGENTS.md', field(sessions['rules-file-editor'], 'text')));
  add('MANIFESTO.md', manifestoFile(sessions['manifesto-editor']));
  const handoff = progressFile(sessions['handoff-notes']);
  add('PROGRESS.md', handoff);

  const used = new Set<string>();
  const addPrompt = (title: string, text: string) => {
    if (!text.trim()) return;
    const base = fileSlug(title);
    let name = base;
    for (let n = 2; used.has(name); n += 1) name = `${base}-${n}`;
    used.add(name);
    add(`prompts/${name}.md`, text);
  };
  for (const prompt of readSavedPrompts(sessions['prompt-library']?.saved)) {
    if (prompt.body.trim())
      addPrompt(prompt.title, withTitle(prompt.title.trim() || 'Prompt', prompt.body));
  }
  addPrompt('structured-prompt', anatomyPrompt(sessions['prompt-anatomy']));
  const topLevel = GAUNTLET_LEVELS[GAUNTLET_LEVELS.length - 1]!;
  addPrompt(
    'excellent-prompt',
    withTitle('Excellent prompt', field(sessions['prompt-gauntlet'], `prompt-${topLevel.id}`)),
  );
  const testWriter = sessions['test-writer'];
  addPrompt(
    'tests-first',
    withTitle('Tests first', testWriter ? testWriterPrompt(testWriter) : ''),
  );
  if (handoff) {
    addPrompt(
      'start-next-session',
      withTitle('Start the next session', handoffPrompt(sessions['handoff-notes'] ?? {})),
    );
  }

  const docPaths: Record<string, string> = {
    pipelineSheet: 'docs/IDEA.md',
    prd: 'docs/PRD.md',
    storiesAndFlow: 'docs/USER-STORIES.md',
    mvpList: 'docs/MVP.md',
    architecture: 'docs/ARCHITECTURE.md',
    wireframes: 'docs/WIREFRAMES.md',
    interview: 'docs/SPEC-SUMMARY.md',
  };
  for (const { id, title } of SPEC_PACK_ARTIFACTS) {
    if (id === 'schemaSql') add('db/schema.sql', sql(content.outputs.schemaSql));
    else add(docPaths[id]!, withTitle(title, content.outputs[id]));
  }

  const schema = sessions['schema-migration-lab'];
  add('docs/plans/API.md', apiPlan(sessions['api-builder']));
  add('docs/plans/AUTH.md', authPlan(sessions['auth-flow-simulator']));
  add('docs/plans/PAYMENTS.md', paymentPlan(sessions['payment-sandbox']));
  add('docs/plans/COMPONENTS.md', componentPlan(sessions['component-playground']));
  add('docs/plans/DATABASE.md', databasePlan(schema));
  add('docs/plans/TESTS.md', testsPlan(testWriter));
  add('db/migration-up.sql', sql(field(schema, 'sql')));
  add('db/migration-down.sql', sql(field(schema, 'downSql')));
  add('db/seed.sql', seedSql(field(schema, 'seed')));

  if (!files.length) return { files: [], secretWarnings: [] };
  const ordered = files
    .map((file, index) => ({ file, index }))
    .sort((a, b) => rank(a.file.path) - rank(b.file.path) || a.index - b.index)
    .map(({ file }) => file);
  const projectName = content.projectName.trim().replace(/[\r\n]+/g, ' ') || 'My project';
  const date = now.toISOString().slice(0, 10);
  return {
    files: [{ path: 'README.md', text: readme(projectName, ordered, date) }, ...ordered],
    secretWarnings: ordered
      .filter((file) => scanForSecrets(file.text).findings.length > 0)
      .map((file) => file.path),
  };
};
