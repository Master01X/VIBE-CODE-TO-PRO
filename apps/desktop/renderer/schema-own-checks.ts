import {
  parseDataModel,
  type DataModelResult,
  type ModelEntity,
  type ModelField,
} from './data-model.js';
import type { FlowCheck, FlowStage, FlowState, OwnFlow } from './own-flows.js';
import { sensitiveReason } from './sensitive-text.js';

/**
 * The guided Own project flow of the Schema and Migration Lab (Week 8 Day 1): plan one schema
 * change for the learner's project the way the lesson's schema-and-migration template does.
 * Name the product need, write the tables, write one query intent, draft the migration with its
 * down steps and its effect on existing rows, add safe seed rows, tick the safety review, and
 * say what must never be stored. Local and pure: no AI calls, no database, nothing is run, and
 * it never blocks saving.
 *
 * Saved fields: `sql` (the up migration) and `checks` (JSON list of ticked review items) keep
 * their names and values from the earlier tool, whose ids `up`, `down`, `seed` and `backup` are
 * kept. New: `need`, `tables` (Data Modeler lines), `queryQuestion`, `queryFields`,
 * `queryExpected`, `downSql`, `migrationWhy`, `impact`, `seed` (one row per line,
 * `table: column=value, …`), `privacy`, and the review ids `inspected` and `sample`. `result` is
 * always `schemaResult(session)`.
 */

export const SCHEMA_STAGES: readonly FlowStage[] = [
  {
    id: 'need',
    label: 'Product need',
    question: 'What must your app store, find or change?',
    help: 'One need per line, saying who must see or do what: “Members can browse tools by category.”',
  },
  {
    id: 'tables',
    label: 'Tables',
    question: 'Which tables does your app have now?',
    help: 'One table per line, as in the Data Modeler: “tools: tool_id INTEGER PRIMARY KEY, tool_name TEXT NOT NULL”. At least three, linked with REFERENCES.',
  },
  {
    id: 'query',
    label: 'Query intent',
    question: 'Which question must the data answer?',
    help: 'The question in plain words, the table.column pairs it reads, and what you expect back.',
  },
  {
    id: 'migration',
    label: 'Migration',
    question: 'What exactly changes, and how would you undo it?',
    help: 'The up SQL, the down SQL that reverses it, why the product needs it, and what happens to the rows already there.',
  },
  {
    id: 'seed',
    label: 'Seed data',
    question: 'Which invented rows will you try it on?',
    help: 'One row per line: “tools: tool_id=101, tool_name=Cordless drill”. Two or more per table, fake values only, and one row for the query’s tricky case.',
  },
  {
    id: 'review',
    label: 'Safety review',
    question: 'Tick only what is true of your plan.',
    help: 'Each tick is checked against what you wrote above.',
  },
  {
    id: 'privacy',
    label: 'Privacy',
    question: 'What must you never store or share while practising?',
    help: 'The kinds of data to leave out, and how you would redact them or use placeholders.',
  },
  {
    id: 'confirm',
    label: 'Final check',
    question: 'Read the whole plan once more before you export it.',
    help: 'No keys, no private database addresses, no real people’s details anywhere.',
  },
];

/**
 * The main saved field each stage edits. The Query stage also edits `queryFields` and
 * `queryExpected`; the Migration stage also edits `downSql`, `migrationWhy` and `impact`. The
 * Final check stage only reads.
 */
export const SCHEMA_FIELDS: Readonly<Record<string, string>> = {
  need: 'need',
  tables: 'tables',
  query: 'queryQuestion',
  migration: 'sql',
  seed: 'seed',
  review: 'checks',
  privacy: 'privacy',
};

export type ReviewItem = 'up' | 'down' | 'seed' | 'backup' | 'inspected' | 'sample';

/** The safety review. The first four ids and labels are the earlier tool’s, unchanged. */
export const REVIEW_ITEMS: readonly { id: ReviewItem; label: string }[] = [
  { id: 'up', label: 'Up migration written' },
  { id: 'down', label: 'Down migration written' },
  { id: 'seed', label: 'Seed data updated' },
  { id: 'backup', label: 'Backup taken first' },
  { id: 'inspected', label: 'Every line inspected before anything runs' },
  { id: 'sample', label: 'Tried on invented sample data only' },
];

const OLD_REVIEW: readonly ReviewItem[] = ['up', 'down', 'seed', 'backup'];

const NEW_FIELDS = [
  'need',
  'tables',
  'queryQuestion',
  'queryFields',
  'queryExpected',
  'downSql',
  'migrationWhy',
  'impact',
  'seed',
  'privacy',
] as const;

type Session = Readonly<Record<string, string | undefined>>;

const field = (session: Session, name: string): string => session[name]?.trim() ?? '';

/** One item per line, bullets and numbers removed, without blank lines. */
const lines = (text: string): string[] =>
  text
    .split('\n')
    .map((line) => line.replace(/^\s*([-*•]|\d+[.)])\s+/, '').trim())
    .filter(Boolean);

const state = (value: string, ok: boolean): FlowState => (!value ? 'todo' : ok ? 'ok' : 'warn');

const quote = (value: string): string =>
  value.length > 60 ? `“${value.slice(0, 60)}…”` : `“${value}”`;

const same = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

// ---------------------------------------------------------------- Review ticks

/** The ticked review items. Damaged data reads as none. */
export const reviewTicks = (session: Session): string[] => {
  try {
    const parsed: unknown = JSON.parse(session.checks ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
};

/** `checks` with one review item ticked or unticked. */
export const toggleReview = (session: Session, id: ReviewItem, on: boolean): string => {
  const rest = reviewTicks(session).filter((item) => item !== id);
  return JSON.stringify(on ? [...rest, id] : rest);
};

// ---------------------------------------------------------------- SQL reading

/** The statements of some SQL, comments removed, whitespace collapsed, without the `;`. */
export const sqlStatements = (sql: string): string[] =>
  sql
    .replace(/--[^\n]*/g, '')
    .split(';')
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

type StatementKind =
  | 'create-table'
  | 'add-column'
  | 'drop-column'
  | 'drop-table'
  | 'rename-column'
  | 'rename-table'
  | 'create-index'
  | 'drop-index'
  | 'update'
  | 'delete'
  | 'insert'
  | 'other'
  | 'unknown';

interface Statement {
  readonly text: string;
  readonly kind: StatementKind;
  readonly table: string;
  /** The column, index or new name the statement is about. */
  readonly name: string;
  /** Rename target, the added column’s definition, the index’s columns or the table body. */
  readonly detail: string;
  /** UPDATE has a WHERE; ADD COLUMN is NOT NULL without DEFAULT. */
  readonly flag: boolean;
}

const read = (text: string): Statement => {
  const make = (kind: StatementKind, table = '', name = '', detail = '', flag = false) => ({
    text,
    kind,
    table,
    name,
    detail,
    flag,
  });
  let m = /^CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(\w+)\s*\((.*)\)$/i.exec(text);
  if (m) return make('create-table', m[1]!, '', m[2]!);
  m =
    /^CREATE\s+(?:UNIQUE\s+)?INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?(\w+)\s+ON\s+(\w+)\s*\(([^)]*)\)$/i.exec(
      text,
    );
  if (m) return make('create-index', m[2]!, m[1]!, m[3]!);
  m = /^DROP\s+INDEX\s+(?:IF\s+EXISTS\s+)?(\w+)$/i.exec(text);
  if (m) return make('drop-index', '', m[1]!);
  m = /^DROP\s+TABLE\s+(?:IF\s+EXISTS\s+)?(\w+)$/i.exec(text);
  if (m) return make('drop-table', m[1]!);
  m = /^ALTER\s+TABLE\s+(\w+)\s+ADD\s+(?:COLUMN\s+)?(\w+)\s+(\w+.*)$/i.exec(text);
  if (m)
    return make(
      'add-column',
      m[1]!,
      m[2]!,
      m[3]!,
      /\bNOT\s+NULL\b/i.test(m[3]!) && !/\bDEFAULT\b/i.test(m[3]!),
    );
  m = /^ALTER\s+TABLE\s+(\w+)\s+DROP\s+(?:COLUMN\s+)?(\w+)$/i.exec(text);
  if (m) return make('drop-column', m[1]!, m[2]!);
  m = /^ALTER\s+TABLE\s+(\w+)\s+RENAME\s+TO\s+(\w+)$/i.exec(text);
  if (m) return make('rename-table', m[1]!, '', m[2]!);
  m = /^ALTER\s+TABLE\s+(\w+)\s+RENAME\s+(?:COLUMN\s+)?(\w+)\s+TO\s+(\w+)$/i.exec(text);
  if (m) return make('rename-column', m[1]!, m[2]!, m[3]!);
  m = /^UPDATE\s+(\w+)\s+SET\s+\S/i.exec(text);
  if (m) return make('update', m[1]!, '', '', /\bWHERE\b/i.test(text));
  m = /^DELETE\s+FROM\s+(\w+)/i.exec(text);
  if (m) return make('delete', m[1]!);
  m = /^INSERT\s+(?:OR\s+\w+\s+)?INTO\s+(\w+)/i.exec(text);
  if (m) return make('insert', m[1]!);
  if (/^(PRAGMA|BEGIN|COMMIT|END|SAVEPOINT|RELEASE)\b/i.test(text)) return make('other');
  return make('unknown');
};

/** Splits a table body or column list at top-level commas. */
const topLevel = (text: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of text) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else current += char;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
};

/** A column definition from SQL, such as `category TEXT NOT NULL DEFAULT 'x'`. */
const columnOf = (definition: string): ModelField | null => {
  const m = /^(\w+)\s+(\w+)(.*)$/.exec(definition.trim());
  if (!m || /^(PRIMARY|FOREIGN|UNIQUE|CHECK|CONSTRAINT)$/i.test(m[1]!)) return null;
  const rest = m[3]!;
  const reference = /\bREFERENCES\s+(\w+)\s*\(\s*(\w+)\s*\)/i.exec(rest);
  return {
    name: m[1]!,
    type: m[2]!.toUpperCase(),
    primaryKey: /\bPRIMARY\s+KEY\b/i.test(rest),
    notNull: /\bNOT\s+NULL\b/i.test(rest),
    unique: /\bUNIQUE\b/i.test(rest),
    reference: reference ? { table: reference[1]!, field: reference[2]! } : null,
  };
};

/** True when a value of type `from` may not fit in `to`. Anything fits in TEXT. */
const narrows = (from: string, to: string): boolean =>
  from !== to &&
  to !== 'TEXT' &&
  !(from === 'INTEGER' && to === 'REAL') &&
  !(from === 'BOOLEAN' && to === 'INTEGER') &&
  !(from === 'DATE' && to === 'DATETIME');

export type MigrationRiskKind = 'loses-data' | 'breaks-rows' | 'unknown-target';

export interface MigrationRisk {
  /** The statement, as `sqlStatements` gives it. */
  readonly line: string;
  readonly kind: MigrationRiskKind;
}

interface Analysis {
  readonly statements: readonly Statement[];
  readonly risks: readonly MigrationRisk[];
  /** The tables as they would be after the migration. */
  readonly after: readonly ModelEntity[];
}

const copy = (entities: readonly ModelEntity[]): ModelEntity[] =>
  entities.map((entity) => ({ name: entity.name, fields: entity.fields.map((f) => ({ ...f })) }));

const analyse = (upSql: string, model: Pick<DataModelResult, 'entities'>): Analysis => {
  const original = model.entities;
  const tables = copy(original);
  const statements = sqlStatements(upSql).map(read);
  const risks: MigrationRisk[] = [];
  const created = new Set<string>();
  const find = (name: string) => tables.find((entity) => same(entity.name, name));
  const has = (entity: ModelEntity | undefined, column: string) =>
    Boolean(entity?.fields.some((f) => same(f.name, column)));
  for (const statement of statements) {
    const flag = (kind: MigrationRiskKind) => risks.push({ line: statement.text, kind });
    const table = find(statement.table);
    switch (statement.kind) {
      case 'create-table': {
        const fields = topLevel(statement.detail)
          .map(columnOf)
          .filter((f): f is ModelField => f !== null);
        const before = original.find((entity) => same(entity.name, statement.table));
        // Rebuilding a table that exists: any column left out or squeezed loses its data.
        if (
          before?.fields.some((old) => {
            const now = fields.find((f) => same(f.name, old.name));
            return !now || narrows(old.type, now.type);
          })
        )
          flag('loses-data');
        const at = tables.findIndex((entity) => same(entity.name, statement.table));
        if (at >= 0) tables.splice(at, 1);
        tables.push({ name: statement.table, fields });
        created.add(statement.table.toLowerCase());
        break;
      }
      case 'add-column': {
        if (!table) flag('unknown-target');
        if (statement.flag) flag('breaks-rows');
        const column = columnOf(`${statement.name} ${statement.detail}`);
        if (table && column && !has(table, statement.name)) table.fields.push(column);
        break;
      }
      case 'drop-column':
        if (!table || !has(table, statement.name)) flag('unknown-target');
        else {
          flag('loses-data');
          table.fields = table.fields.filter((f) => !same(f.name, statement.name));
        }
        break;
      case 'drop-table':
        if (!table) flag('unknown-target');
        else {
          if (!created.has(statement.table.toLowerCase())) flag('loses-data');
          tables.splice(tables.indexOf(table), 1);
        }
        break;
      case 'rename-column': {
        const column = table?.fields.find((f) => same(f.name, statement.name));
        if (!column) flag('unknown-target');
        else column.name = statement.detail;
        break;
      }
      case 'rename-table':
        if (!table) flag('unknown-target');
        else table.name = statement.detail;
        break;
      case 'create-index': {
        const columns = statement.detail
          .split(',')
          .map((part) => part.trim().split(/\s+/)[0] ?? '')
          .filter(Boolean);
        if (!table || columns.some((column) => !has(table, column))) flag('unknown-target');
        break;
      }
      case 'update':
        if (!table) flag('unknown-target');
        else if (!statement.flag) flag('loses-data');
        break;
      case 'delete':
        if (!table) flag('unknown-target');
        else flag('loses-data');
        break;
      case 'insert':
        if (!table) flag('unknown-target');
        break;
      default:
        break;
    }
  }
  return { statements, risks, after: tables };
};

/**
 * What an up migration puts at risk, statement by statement, read against the tables as they
 * are now: data lost (DROP, DELETE, UPDATE without WHERE, a table rebuilt with a column left out
 * or narrowed), existing rows broken (ADD COLUMN … NOT NULL without DEFAULT), or a table or
 * column that does not exist. Earlier statements count: a column added first can be indexed.
 */
export const migrationRisks = (
  upSql: string,
  model: Pick<DataModelResult, 'entities'>,
): MigrationRisk[] => [...analyse(upSql, model).risks];

/** The tables as the up migration leaves them: the schema seed rows must fit. */
export const tablesAfterMigration = (
  upSql: string,
  model: Pick<DataModelResult, 'entities'>,
): Pick<DataModelResult, 'entities'> => ({ entities: [...analyse(upSql, model).after] });

// ---------------------------------------------------------------- Seed rows

export interface SeedRow {
  /** 1-based line number in the seed text. */
  readonly line: number;
  readonly text: string;
  readonly table: string;
  readonly values: Readonly<Record<string, string>>;
  /** Why the line could not be read, or null. */
  readonly error: string | null;
}

const unquote = (value: string): string => {
  const v = value.trim();
  return /^(['"“‘]).*(['"”’])$/.test(v) && v.length >= 2 ? v.slice(1, -1) : v;
};

/**
 * Seed rows, one per line: `table: column=value, column=value`. A value may hold commas; an
 * empty value (`returned_on=`) means no value. Blank lines are skipped.
 */
export const parseSeed = (text: string): SeedRow[] => {
  const rows: SeedRow[] = [];
  text.split('\n').forEach((raw, index) => {
    const line = raw.replace(/^\s*([-*•]|\d+[.)])\s+/, '').trim();
    if (!line) return;
    const m = /^([A-Za-z_]\w*)\s*:\s*(.*)$/.exec(line);
    const pairs = m ? m[2]!.split(/,\s*(?=[A-Za-z_]\w*\s*=)/) : [];
    const values: Record<string, string> = {};
    let error: string | null = m ? null : 'needs a table name, then “:”';
    for (const pair of pairs) {
      const at = pair.indexOf('=');
      const name = at < 0 ? '' : pair.slice(0, at).trim();
      if (!/^[A-Za-z_]\w*$/.test(name)) {
        error = `“${pair.trim()}” needs the form column=value`;
        break;
      }
      values[name] = unquote(pair.slice(at + 1));
    }
    if (!error && !Object.keys(values).length) error = 'needs at least one column=value';
    rows.push({ line: index + 1, text: line, table: m?.[1] ?? '', values, error });
  });
  return rows;
};

type SeedIssueKind = 'parse' | 'table' | 'column' | 'duplicate' | 'missing-target';

const valueOf = (row: SeedRow, column: string): string | undefined => {
  const key = Object.keys(row.values).find((name) => same(name, column));
  return key === undefined ? undefined : row.values[key];
};

const isEmpty = (value: string | undefined): boolean =>
  value === undefined || value === '' || /^null$/i.test(value);

const seedIssue = (
  entities: readonly ModelEntity[],
  rows: readonly SeedRow[],
  index: number,
): { kind: SeedIssueKind; message: string } | null => {
  const row = rows[index];
  if (!row) return null;
  if (row.error) return { kind: 'parse', message: `Line ${row.line} ${row.error}.` };
  const entity = entities.find((item) => same(item.name, row.table));
  if (!entity)
    return {
      kind: 'table',
      message: `Line ${row.line}: “${row.table}” is not one of your tables.`,
    };
  const unknown = Object.keys(row.values).find(
    (name) => !entity.fields.some((f) => same(f.name, name)),
  );
  if (unknown)
    return {
      kind: 'column',
      message: `Line ${row.line}: ${entity.name} has no column “${unknown}”.`,
    };
  const key = entity.fields.find((f) => f.primaryKey);
  const id = key ? valueOf(row, key.name) : undefined;
  if (key && !isEmpty(id)) {
    const earlier = rows
      .slice(0, index)
      .find(
        (other) => !other.error && same(other.table, row.table) && valueOf(other, key.name) === id,
      );
    if (earlier)
      return {
        kind: 'duplicate',
        message: `Line ${row.line}: ${entity.name} already has ${key.name}=${id} (line ${earlier.line}). A primary key must be unique.`,
      };
  }
  for (const f of entity.fields) {
    const value = valueOf(row, f.name);
    if (!f.reference || isEmpty(value)) continue;
    const target = f.reference;
    const found = rows.some(
      (other) =>
        !other.error && same(other.table, target.table) && valueOf(other, target.field) === value,
    );
    if (!found)
      return {
        kind: 'missing-target',
        message: `Line ${row.line}: ${f.name}=${value} points at no ${target.table} row with ${target.field}=${value} in your seed data.`,
      };
  }
  return null;
};

/**
 * Why a seed row would be refused or cannot be read, or null: a line that does not parse, an
 * unknown table or column, a primary key an earlier row already uses, or a foreign key that
 * points at no row in the seed data.
 */
export const seedProblem = (
  model: Pick<DataModelResult, 'entities'>,
  rows: readonly SeedRow[],
  index: number,
): string | null => seedIssue(model.entities, rows, index)?.message ?? null;

// ---------------------------------------------------------------- The flow

const WHO =
  /\b(members?|users?|staff|customers?|readers?|admins?|volunteers?|tutors?|students?|people|owners?|gardeners?|bakers?|coordinators?|visitors?|players?|teachers?|parents?|clients?|patients?|guests?|i|we|they|everyone|anyone)\b/i;
const ACTION =
  /\b(see|sees|find|finds|show|shows|list|lists|record|records|browse|browses|book|books|track|tracks|know|check|checks|choose|add|adds|borrow|borrows|filter|filters|search|searches|mark|marks|pick|picks|view|views|rate|rates|log|logs|sort|sorts|count|counts|store|stores|change|changes|edit|edits|save|saves|give|gives)\b/i;
const QUESTION = /\?\s*$|^(which|who|what|how|when|where|find|list|show|count)\b/i;
const EXISTING =
  /\b(existing|current|old|already|every (row|record)|all (rows|records)|no rows?|nothing (is )?(removed|lost|changed)|default|backfill\w*|null|empty)\b/i;
const BACKUP = /\bback(?:ed)?[ -]?up\b|\bbackups?\b|\bcopy of (the )?(database|db|file)\b/i;
const REBUILD = /\b(rebuild|recreate|restore|copy back)\w*\b/i;
const PRIVACY_WHAT =
  /\b(address\w*|phone\w*|e-?mails?|passwords?|payments?|cards?|bank|health|medical|real names?|birth\w*|ages?|ids?|personal|private|credentials?|keys?|tokens?|production)\b/i;
const PRIVACY_HOW =
  /\b(placeholders?|redact\w*|fake|invented|made[- ]up|sample|examples?|remove\w*|replace\w*|mask\w*|leave (it |them )?out|never (store|copy|paste))\b/i;

const DESTRUCTIVE: readonly StatementKind[] = [
  'drop-column',
  'drop-table',
  'rename-column',
  'rename-table',
  'delete',
];

/** The flow: stages, and the checks for the rail, the notes and the side list. */
export const schemaFlow = (session: Session): OwnFlow => {
  const need = field(session, 'need');
  const tablesText = field(session, 'tables');
  const question = field(session, 'queryQuestion');
  const queryFields = field(session, 'queryFields');
  const expected = field(session, 'queryExpected');
  const sql = field(session, 'sql');
  const down = field(session, 'downSql');
  const why = field(session, 'migrationWhy');
  const impact = field(session, 'impact');
  const seed = field(session, 'seed');
  const privacy = field(session, 'privacy');
  const ticks = reviewTicks(session);
  const started = NEW_FIELDS.some((name) => field(session, name));

  const model = parseDataModel(tablesText);
  const analysis = analyse(sql, model);
  const after = analysis.after;
  const tableCount = model.entities.length;

  const refs = [...queryFields.matchAll(/\b([A-Za-z_]\w*)\.([A-Za-z_]\w*)\b/g)].map((m) => ({
    table: m[1]!,
    column: m[2]!,
  }));
  const unknownRef = refs.find(
    (ref) =>
      !after.some(
        (entity) =>
          same(entity.name, ref.table) && entity.fields.some((f) => same(f.name, ref.column)),
      ),
  );

  const unknown = analysis.statements.find((s) => s.kind === 'unknown');
  const unknownTarget = analysis.risks.find((r) => r.kind === 'unknown-target');
  const breaksRows = analysis.risks.find((r) => r.kind === 'breaks-rows');
  const destructive = analysis.statements.find(
    (s) =>
      DESTRUCTIVE.includes(s.kind) ||
      analysis.risks.some((r) => r.line === s.text && r.kind === 'loses-data'),
  );
  const backedUp = BACKUP.test(impact) || BACKUP.test(down);
  const unreversed = analysis.statements.find((s) => {
    if (s.kind === 'add-column')
      return (
        !new RegExp(`DROP\\s+(COLUMN\\s+)?${s.name}\\b`, 'i').test(down) && !REBUILD.test(down)
      );
    if (s.kind === 'create-table' && !model.entities.some((e) => same(e.name, s.table)))
      return !new RegExp(`DROP\\s+TABLE\\s+(IF\\s+EXISTS\\s+)?${s.table}\\b`, 'i').test(down);
    if (s.kind === 'create-index')
      return !new RegExp(`DROP\\s+INDEX\\s+(IF\\s+EXISTS\\s+)?${s.name}\\b`, 'i').test(down);
    return false;
  });

  const rows = parseSeed(seed);
  const issues = rows.map((_, index) => seedIssue(after, rows, index));
  const issueOf = (...kinds: SeedIssueKind[]) =>
    issues.find((issue) => issue && kinds.includes(issue.kind))?.message;
  const perTable = new Map<string, number>();
  for (const row of rows) {
    const name = row.table.toLowerCase();
    if (!row.error) perTable.set(name, (perTable.get(name) ?? 0) + 1);
  }
  const lonely = [...perTable.entries()].find(([, count]) => count === 1)?.[0];
  const queryTables = [...new Set(refs.map((ref) => ref.table.toLowerCase()))];
  const uncovered = queryTables.find((table) => !perTable.has(table));
  const seedUnsafe = rows.map((row) => sensitiveReason(row.text)).find(Boolean) ?? null;

  const evidence: Record<ReviewItem, string | null> = {
    up: sql ? null : 'no up migration is written',
    down: down ? null : 'no down migration is written',
    seed: seed ? null : 'no seed rows are written',
    backup: backedUp ? null : 'neither the impact nor the down step mentions a backup',
    inspected: !sql
      ? 'there is no migration to inspect'
      : unknown
        ? `${quote(unknown.text)} is not a statement this lab can read`
        : null,
    sample: !seed ? 'no seed rows are written' : seedUnsafe ? `the seed data ${seedUnsafe}` : null,
  };
  const falseTick = REVIEW_ITEMS.find((item) => ticks.includes(item.id) && evidence[item.id]);
  const missingTicks = REVIEW_ITEMS.filter((item) => !ticks.includes(item.id));

  const all = [
    need,
    tablesText,
    question,
    queryFields,
    expected,
    sql,
    down,
    why,
    impact,
    seed,
    privacy,
  ];
  const unsafe = all.map((text) => (text ? sensitiveReason(text) : null)).find(Boolean) ?? null;

  const checks: FlowCheck[] = [
    {
      id: 'need-written',
      stage: 'need',
      label: 'Written',
      state: need ? 'ok' : 'todo',
      hint: 'Not written yet. Say what your app must store, find or change.',
    },
    {
      id: 'need-user',
      stage: 'need',
      label: 'Says who must see or do what',
      state: state(
        need,
        lines(need).some((line) => WHO.test(line) && ACTION.test(line)),
      ),
      hint: 'Name a person and an action: “Members can browse tools by category”, not “a category column”.',
    },
    {
      id: 'tables-written',
      stage: 'tables',
      label: 'Written',
      state: tablesText ? 'ok' : 'todo',
      hint: 'Not written yet. One table per line: “tools: tool_id INTEGER PRIMARY KEY, tool_name TEXT”.',
    },
    {
      id: 'tables-parse',
      stage: 'tables',
      label: 'Every table reads cleanly, with one primary key',
      state: state(tablesText, model.errors.length === 0),
      hint: model.errors[0] ?? 'Fix the first problem the Data Modeler reports.',
    },
    {
      id: 'tables-three',
      stage: 'tables',
      label: 'At least three tables',
      state: state(tablesText, tableCount >= 3),
      hint: `${tableCount} so far. The lesson asks for three, such as members, tools and loans.`,
    },
    {
      id: 'tables-link',
      stage: 'tables',
      label: 'Tables linked by a foreign key',
      state: state(
        tablesText,
        model.entities.some((entity) => entity.fields.some((f) => f.reference)),
      ),
      hint: 'Link two tables: “loans: …, tool_id INTEGER REFERENCES tools(tool_id)”.',
    },
    {
      id: 'query-written',
      stage: 'query',
      label: 'A question the data must answer',
      state: state(question, QUESTION.test(question)),
      hint: question
        ? 'Write it as a question: “Which loans are overdue on 2026-09-20?”'
        : 'Not written yet. Which question must your data answer?',
    },
    {
      id: 'query-fields',
      stage: 'query',
      label: 'Names real table.column pairs',
      state: state(queryFields, refs.length > 0 && !unknownRef),
      hint: unknownRef
        ? `${unknownRef.table}.${unknownRef.column} is not in your tables. Check the spelling, or add it.`
        : 'Name the columns the query reads as table.column: “loans.returned_on, loans.due_on”.',
    },
    {
      id: 'query-expected',
      stage: 'query',
      label: 'Expected result',
      state: expected ? 'ok' : 'todo',
      hint: 'Not written yet. Say in plain words what should come back.',
    },
    {
      id: 'migration-up',
      stage: 'migration',
      label: 'Up migration written',
      state: sql ? 'ok' : 'todo',
      hint: 'Not written yet. Write the exact SQL change, one statement per line.',
    },
    {
      id: 'migration-understood',
      stage: 'migration',
      label: 'Every statement is a clear change',
      state: state(sql, !unknown),
      hint: `${quote(unknown?.text ?? '')} is not a statement this lab can read. Use ALTER TABLE … ADD COLUMN, CREATE TABLE, CREATE INDEX, UPDATE … WHERE, DROP or RENAME, each ending with “;”.`,
    },
    {
      id: 'migration-targets',
      stage: 'migration',
      label: 'Tables and columns exist',
      state: !sql || !tablesText ? 'todo' : unknownTarget ? 'warn' : 'ok',
      hint: unknownTarget
        ? `${quote(unknownTarget.line)} names a table or column that is not in your tables.`
        : 'Write your tables first, so each statement can be checked against them.',
    },
    {
      id: 'migration-not-null',
      stage: 'migration',
      label: 'New required columns have a default',
      state: state(sql, !breaksRows),
      hint: `${quote(breaksRows?.line ?? '')}: rows already in the table have no value for it, so NOT NULL fails. Add a DEFAULT, or allow it empty and fill it in first.`,
    },
    {
      id: 'migration-destructive',
      stage: 'migration',
      label: 'Destructive steps have a backup and a way back',
      state: !sql
        ? 'todo'
        : !destructive || (backedUp && down)
          ? 'ok'
          : !impact && !down
            ? 'todo'
            : 'warn',
      hint: `${quote(destructive?.text ?? '')} deletes, overwrites or renames data. Say in the impact that you back up first, and write a down step.`,
    },
    {
      id: 'migration-down',
      stage: 'migration',
      label: 'Down migration written',
      state: down ? 'ok' : 'todo',
      hint: 'Not written yet. Write the SQL that undoes the change.',
    },
    {
      id: 'migration-reverses',
      stage: 'migration',
      label: 'Down reverses every addition',
      state: state(down, !unreversed),
      hint: unreversed
        ? `Nothing in the down step undoes ${quote(unreversed.text)}. Add the matching DROP.`
        : 'Undo each added column, table and index.',
    },
    {
      id: 'migration-why',
      stage: 'migration',
      label: 'Why the product needs it',
      state: state(why, why.split(/\s+/).length >= 4),
      hint: 'Tie it to the need: “Members asked to browse tools by category.”',
    },
    {
      id: 'migration-impact',
      stage: 'migration',
      label: 'Says what happens to existing rows',
      state: state(impact, EXISTING.test(impact)),
      hint: 'Say what the rows already there get: “Existing tools get Uncategorized until someone sets one.”',
    },
    {
      id: 'migration-backup',
      stage: 'migration',
      label: 'Backup before any real change',
      state: !impact && !down ? 'todo' : backedUp ? 'ok' : 'warn',
      hint: 'Say that important data is backed up first, and where the copy goes.',
    },
    {
      id: 'seed-written',
      stage: 'seed',
      label: 'Written',
      state: seed ? 'ok' : 'todo',
      hint: 'Not written yet. One invented row per line: “tools: tool_id=101, tool_name=Cordless drill”.',
    },
    {
      id: 'seed-parse',
      stage: 'seed',
      label: 'Every row reads as table: column=value',
      state: state(seed, !issueOf('parse')),
      hint: issueOf('parse') ?? '',
    },
    {
      id: 'seed-tables',
      stage: 'seed',
      label: 'Tables and columns exist',
      state: state(seed, !issueOf('table', 'column')),
      hint: issueOf('table', 'column') ?? '',
    },
    {
      id: 'seed-unique',
      stage: 'seed',
      label: 'Primary keys are unique',
      state: state(seed, !issueOf('duplicate')),
      hint: issueOf('duplicate') ?? '',
    },
    {
      id: 'seed-links',
      stage: 'seed',
      label: 'Foreign keys point at seed rows',
      state: state(seed, !issueOf('missing-target')),
      hint: `${issueOf('missing-target') ?? ''} Add that row first, or point at one that exists.`,
    },
    {
      id: 'seed-fake',
      stage: 'seed',
      label: 'Invented, not real people',
      state: state(seed, !seedUnsafe),
      hint: `Your seed data ${seedUnsafe ?? 'looks real'}. Use invented values such as “Alex Example”.`,
    },
    {
      id: 'seed-two',
      stage: 'seed',
      label: 'Two or more rows per table',
      state: state(seed, !lonely),
      hint: `${lonely ?? 'A table'} has one row. Add a second that covers another case.`,
    },
    {
      id: 'seed-covers',
      stage: 'seed',
      label: 'Rows for the query',
      state: state(seed, !uncovered),
      hint: `Your query reads ${uncovered ?? 'a table'}, but no seed row is in it. Add rows, including the tricky case.`,
    },
    {
      id: 'review-true',
      stage: 'review',
      label: 'Every tick is true of the plan',
      state: !ticks.length || !started ? 'todo' : falseTick ? 'warn' : 'ok',
      hint: falseTick
        ? `“${falseTick.label}” is ticked, but ${evidence[falseTick.id] ?? ''}. Untick it, or do it.`
        : 'Tick what is true once the stages above are written.',
    },
    {
      id: 'review-all',
      stage: 'review',
      label: 'All six safety checks done',
      state: !ticks.length || !started ? 'todo' : missingTicks.length ? 'warn' : 'ok',
      hint: `Still to do: ${missingTicks.map((item) => item.label).join('; ')}.`,
    },
    {
      id: 'privacy-written',
      stage: 'privacy',
      label: 'Written',
      state: privacy ? 'ok' : 'todo',
      hint: 'Not written yet. What must never go into your practice data or a chat?',
    },
    {
      id: 'privacy-what',
      stage: 'privacy',
      label: 'Names the data to leave out',
      state: state(privacy, PRIVACY_WHAT.test(privacy)),
      hint: 'Name the kinds: home addresses, phone numbers, payment details, private database addresses.',
    },
    {
      id: 'privacy-how',
      stage: 'privacy',
      label: 'Says how to redact it',
      state: state(privacy, PRIVACY_HOW.test(privacy)),
      hint: 'Say how: invented names, placeholders such as <MEMBER_EMAIL>, or leaving the column out.',
    },
    {
      id: 'confirm-safe',
      stage: 'confirm',
      label: 'No keys or personal data',
      state: all.some(Boolean) ? (unsafe ? 'warn' : 'ok') : 'todo',
      hint: `Your plan ${unsafe ?? 'holds something sensitive'}. Use invented data and placeholders.`,
    },
  ];
  return { stages: SCHEMA_STAGES, checks };
};

// ---------------------------------------------------------------- Export

const section = (heading: string, text: string): string => (text ? `${heading}\n${text}` : '');

/** What the Schema and Migration Lab exports into the Spec Pack. */
export const schemaResult = (session: Session): string => {
  const ticks = reviewTicks(session);
  const isNew =
    NEW_FIELDS.some((name) => field(session, name)) ||
    ticks.some((id) => !OLD_REVIEW.includes(id as ReviewItem));
  if (!isNew)
    // An earlier save (or none): the text the earlier tool wrote, exactly.
    return [
      'Local migration plan · not executed',
      session.sql || 'No migration draft yet.',
      ...REVIEW_ITEMS.filter((item) => OLD_REVIEW.includes(item.id)).map(
        (item) => `${ticks.includes(item.id) ? '[x]' : '[ ]'} ${item.label}`,
      ),
    ].join('\n');
  const query = [
    field(session, 'queryQuestion') && `Question: ${field(session, 'queryQuestion')}`,
    field(session, 'queryFields') && `Tables and fields: ${field(session, 'queryFields')}`,
    field(session, 'queryExpected') && `Expected: ${field(session, 'queryExpected')}`,
  ]
    .filter(Boolean)
    .join('\n');
  return [
    `Migration plan · not executed · ${lines(field(session, 'need'))[0] ?? 'need not written yet'}`,
    section('Product need', field(session, 'need')),
    section('Tables', field(session, 'tables')),
    section('Query intent', query),
    section('Up migration', field(session, 'sql')),
    section('Down migration', field(session, 'downSql')),
    section('Why', field(session, 'migrationWhy')),
    section('Existing data', field(session, 'impact')),
    section('Seed data', field(session, 'seed')),
    section(
      'Safety checks',
      REVIEW_ITEMS.map((item) => `${ticks.includes(item.id) ? '[x]' : '[ ]'} ${item.label}`).join(
        '\n',
      ),
    ),
    section('Privacy', field(session, 'privacy')),
  ]
    .filter(Boolean)
    .join('\n\n');
};
