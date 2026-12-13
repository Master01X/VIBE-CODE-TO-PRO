import { placeAnswer, type LabCase } from './lab-engine.js';

/**
 * Schema and Migration Lab practice cases (Week 8 Day 1, "Databases for beginners"). Each case
 * is a fictional app with its tables as they are now, a product need, and the migration an AI
 * proposed for it. The learner judges each line of the migration plan, judges the seed rows the
 * AI wants to load, answers a query from the seed data, decides whether to apply the migration,
 * then rules on a twist. Table design itself is the Data Modeler’s job; this lab is about
 * changing a schema safely. Sample data only: nothing is run.
 */

export type ImpactVerdict = 'safe' | 'loses-data' | 'breaks-rows' | 'no-way-back' | 'unrelated';

export const IMPACT_VERDICTS: readonly { id: ImpactVerdict; label: string; meaning: string }[] = [
  {
    id: 'safe',
    label: 'Safe',
    meaning: 'Needed for the change, keeps existing rows valid, and can be undone.',
  },
  {
    id: 'loses-data',
    label: 'Loses data',
    meaning: 'Deletes or overwrites data that exists now, or squeezes it into a narrower type.',
  },
  {
    id: 'breaks-rows',
    label: 'Breaks existing rows',
    meaning: 'Rows already in the table cannot meet the new rule, so the change fails on them.',
  },
  {
    id: 'no-way-back',
    label: 'No way back',
    meaning: 'A risky step with no backup, or a down step that cannot undo it.',
  },
  {
    id: 'unrelated',
    label: 'Not asked for',
    meaning: 'A change the product need did not ask for. It belongs in its own reviewed change.',
  },
];

export type SeedVerdict = 'useful' | 'real-data' | 'breaks-key' | 'no-edge';

export const SEED_VERDICTS: readonly { id: SeedVerdict; label: string; meaning: string }[] = [
  {
    id: 'useful',
    label: 'Useful sample',
    meaning: 'Invented, minimal, and covers a case the feature or the query needs.',
  },
  {
    id: 'real-data',
    label: 'Real personal data',
    meaning:
      'Looks copied from real records: a full name with a phone number, address or health detail.',
  },
  {
    id: 'breaks-key',
    label: 'Breaks a key',
    meaning:
      'Repeats a primary key, or points at a row that does not exist. The database refuses it.',
  },
  {
    id: 'no-edge',
    label: 'Adds nothing',
    meaning: 'Repeats a case another row already covers, so it tests nothing new.',
  },
];

export type MigrationDecision = 'apply' | 'revise' | 'reject';

export const MIGRATION_DECISIONS: readonly {
  id: MigrationDecision;
  label: string;
  meaning: string;
}[] = [
  {
    id: 'apply',
    label: 'Apply it, after a backup',
    meaning:
      'Every line is needed and safe, and there is a way back. Back up, try it on a copy, then apply.',
  },
  {
    id: 'revise',
    label: 'Send it back with fixes',
    meaning:
      'The approach is right, but some lines lose data, break rows, add extras or leave no way back.',
  },
  {
    id: 'reject',
    label: 'Reject the approach',
    meaning: 'The whole approach puts data at risk. Ask for a different, smaller change.',
  },
];

export interface ImpactRow {
  readonly id: string;
  /** One line of the AI’s plan: a SQL statement from the up migration, or a plan note. */
  readonly text: string;
  readonly verdict: ImpactVerdict;
  readonly why: string;
}

export interface SchemaSeedRow {
  readonly id: string;
  readonly table: string;
  /** `column=value, column=value`, as the own flow’s seed lines. An empty value is no value. */
  readonly values: string;
  readonly verdict: SeedVerdict;
  readonly why: string;
}

export interface SchemaCase extends LabCase {
  readonly twist: string;
  readonly project: string;
  /** The product need that asks for the change. */
  readonly need: string;
  /** The tables as they are now, one per line, in the Data Modeler’s format. */
  readonly tables: readonly string[];
  /** The AI’s proposed migration: SQLite statements, one per line. */
  readonly migration: { readonly up: readonly string[]; readonly down: readonly string[] };
  readonly impact: readonly ImpactRow[];
  /** The seed rows the AI wants to load into a copy to try the change. */
  readonly seed: readonly SchemaSeedRow[];
  /** A question to answer from the seed rows that would load. */
  readonly queryQuestion: string;
  readonly queryOptions: readonly string[];
  readonly queryAnswer: number;
  readonly queryWhy: string;
  /** The seed row ids that answer the query. */
  readonly queryRows: readonly string[];
  readonly decision: MigrationDecision;
  readonly decisionWhy: string;
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "impact", "seed", "query", "decision", "twist", or a row id. */
  readonly hints?: Readonly<Record<string, string>>;
}

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

type Spec = Omit<SchemaCase, 'answerKey' | 'impact' | 'seed'> & {
  readonly impact: readonly (readonly [string, ImpactVerdict, string, string])[];
  readonly seed: readonly (readonly [string, SeedVerdict, string, string, string])[];
};

const makeCase = (written: Spec): SchemaCase => {
  const query = placeAnswer(written.queryOptions, written.queryAnswer, written.id, 'query');
  const twist = placeAnswer(written.twistOptions, written.twistAnswer, written.id, 'twist');
  const spec: Spec = {
    ...written,
    queryOptions: query.options,
    queryAnswer: query.answer,
    twistOptions: twist.options,
    twistAnswer: twist.answer,
  };
  const impact = spec.impact.map(([id, verdict, text, why]) => ({ id, verdict, text, why }));
  const seed = spec.seed.map(([id, verdict, table, values, why]) => ({
    id,
    verdict,
    table,
    values,
    why,
  }));
  return {
    ...spec,
    impact,
    seed,
    answerKey: [
      `Case: ${spec.title}. Project: ${spec.project}.`,
      `Need: ${spec.need}`,
      `Tables now: ${spec.tables.join(' | ')}`,
      ...impact.map(
        (i) => `Migration line "${i.text}" is ${labelOf(IMPACT_VERDICTS, i.verdict)}: ${i.why}`,
      ),
      ...seed.map(
        (s) =>
          `Seed row ${s.id} "${s.table}: ${s.values}" is ${labelOf(SEED_VERDICTS, s.verdict)}: ${s.why}`,
      ),
      `${spec.queryQuestion} ${spec.queryOptions[spec.queryAnswer]} (${spec.queryWhy})`,
      `Decision: ${labelOf(MIGRATION_DECISIONS, spec.decision)} (${spec.decisionWhy})`,
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

const BRIEF =
  'An AI proposed a migration for this need. Judge each line of its plan, judge the seed rows it wants to load into a copy, answer a question from the rows that would load, decide whether to apply the migration, then rule on what comes up. Where a line fits two labels, pick the more serious: loses data, then breaks rows, then no way back, then not asked for. Nothing here is run.';

export const SCHEMA_CASES: readonly SchemaCase[] = [
  makeCase({
    id: 'toolswap-category',
    tier: 1,
    title: 'ToolSwap: browse tools by category',
    brief: BRIEF,
    project: 'ToolSwap, a neighbourhood tool-lending app (sample data only)',
    need: 'Members want to browse tools by category, such as Power Tools or Ladders.',
    tables: [
      'members: member_id INTEGER PRIMARY KEY, display_name TEXT NOT NULL, joined_on DATE',
      'tools: tool_id INTEGER PRIMARY KEY, owner_member_id INTEGER NOT NULL REFERENCES members(member_id), tool_name TEXT NOT NULL, condition TEXT, status TEXT NOT NULL',
      'loans: loan_id INTEGER PRIMARY KEY, tool_id INTEGER NOT NULL REFERENCES tools(tool_id), borrower_member_id INTEGER NOT NULL REFERENCES members(member_id), borrowed_on DATE NOT NULL, due_on DATE NOT NULL, returned_on DATE',
    ],
    migration: {
      up: [
        "ALTER TABLE tools ADD COLUMN category TEXT NOT NULL DEFAULT 'Uncategorized';",
        "UPDATE tools SET category = 'Power Tools' WHERE tool_id = 101;",
        'CREATE INDEX idx_tools_category ON tools(category);',
        'ALTER TABLE members ADD COLUMN phone TEXT;',
      ],
      down: [
        'DROP INDEX idx_tools_category;',
        'ALTER TABLE members DROP COLUMN phone;',
        'ALTER TABLE tools DROP COLUMN category;',
      ],
    },
    impact: [
      [
        'i1',
        'safe',
        "ALTER TABLE tools ADD COLUMN category TEXT NOT NULL DEFAULT 'Uncategorized';",
        'Adds what the need asks for. The default gives every existing tool a valid value, and the down step drops it again.',
      ],
      [
        'i2',
        'safe',
        "UPDATE tools SET category = 'Power Tools' WHERE tool_id = 101;",
        'Changes one named row, and only the new column. The WHERE keeps it to the drill.',
      ],
      [
        'i3',
        'safe',
        'CREATE INDEX idx_tools_category ON tools(category);',
        'Speeds up “show all Power Tools”, changes no data, and the down step drops it first.',
      ],
      [
        'i4',
        'unrelated',
        'ALTER TABLE members ADD COLUMN phone TEXT;',
        'Browsing by category needs no phone numbers. It starts collecting personal data nobody asked for.',
      ],
      [
        'i5',
        'safe',
        'Before running: copy toolswap.db to toolswap-backup.db, and try it on a copy loaded with the seed rows.',
        'A backup and a trial on sample data: the recovery thinking the lesson asks for.',
      ],
    ],
    seed: [
      [
        's1',
        'useful',
        'members',
        'member_id=1, display_name=Alex Example, joined_on=2026-09-01',
        'Invented, and owns a tool.',
      ],
      [
        's2',
        'useful',
        'members',
        'member_id=2, display_name=Sam Sample, joined_on=2026-09-03',
        'Invented, and borrows tools.',
      ],
      [
        's3',
        'useful',
        'tools',
        'tool_id=101, owner_member_id=1, tool_name=Cordless drill, condition=good, status=available',
        'An available tool, owned by a member in the seed.',
      ],
      [
        's4',
        'useful',
        'tools',
        'tool_id=102, owner_member_id=2, tool_name=Step ladder, condition=fair, status=loaned',
        'A tool out on loan.',
      ],
      [
        's5',
        'useful',
        'tools',
        'tool_id=103, owner_member_id=1, tool_name=Hedge trimmer, condition=good, status=loaned',
        'A second loaned tool, for the loan due today.',
      ],
      [
        's6',
        'useful',
        'loans',
        'loan_id=5001, tool_id=102, borrower_member_id=1, borrowed_on=2026-09-10, due_on=2026-09-17, returned_on=',
        'Not returned and past its due date: the overdue case.',
      ],
      [
        's7',
        'useful',
        'loans',
        'loan_id=5002, tool_id=101, borrower_member_id=2, borrowed_on=2026-09-01, due_on=2026-09-08, returned_on=2026-09-07',
        'Returned on time: an old due date that must not count as overdue.',
      ],
      [
        's8',
        'useful',
        'loans',
        'loan_id=5003, tool_id=103, borrower_member_id=2, borrowed_on=2026-09-13, due_on=2026-09-20, returned_on=',
        'Due today: the edge between on time and overdue.',
      ],
      [
        's9',
        'breaks-key',
        'loans',
        'loan_id=5004, tool_id=104, borrower_member_id=2, borrowed_on=2026-09-05, due_on=2026-09-12, returned_on=',
        'There is no tool 104 in the seed, so the foreign key refuses this loan.',
      ],
      [
        's10',
        'real-data',
        'members',
        'member_id=3, display_name=Dana Whitfield, 14 Larch Road, 07700 900461, joined_on=2026-09-05',
        'A full name, street and phone number in one field: copied from real records. Seed rows are invented, such as “Alex Example”.',
      ],
    ],
    queryQuestion: 'Which loans are overdue on 2026-09-20?',
    queryOptions: [
      'Loan 5001 only.',
      'Loans 5001 and 5003: both are still out.',
      'Loans 5001 and 5002: both were due before the 20th.',
      'Loans 5001 and 5004: neither has been returned.',
    ],
    queryAnswer: 0,
    queryWhy:
      'Overdue means returned_on is empty and due_on is before today. 5002 came back, 5003 is due today, not before, and 5004 never loads: its tool does not exist.',
    queryRows: ['s6'],
    decision: 'revise',
    decisionWhy:
      'The category lines are right, but the phone column was never asked for. Send it back without that line (and its down step).',
    twist: 'The AI says: “It’s only one column. I’ll run it straight on the live database now.”',
    twistOptions: [
      'Not yet: back up first, try it on a copy loaded with the seed rows, then apply the reviewed version.',
      'Fine: adding a column is always safe.',
      'Fine, as long as it runs at night when nobody is using the app.',
      'Let it run, and check the app tomorrow.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Small is not the same as reviewed. Even an additive change runs only after a backup and a trial on sample data.',
    hints: {
      impact:
        'For each line ask: does the need ask for it, and what happens to the rows already there?',
      query: 'Overdue needs two things: still out, and due before the 20th.',
      s9: 'Look for tool 104 among the tools rows.',
    },
  }),
  makeCase({
    id: 'shelf-talk-ratings',
    tier: 1,
    title: 'Shelf Talk: rate the books you finished',
    brief: BRIEF,
    project: 'Shelf Talk, a reading club’s book list (sample data only)',
    need: 'Members want to rate each book they finish from 1 to 5 stars, and see the club’s average.',
    tables: [
      'readers: reader_id INTEGER PRIMARY KEY, display_name TEXT NOT NULL',
      'books: book_id INTEGER PRIMARY KEY, title TEXT NOT NULL, author TEXT NOT NULL',
      'finished: finished_id INTEGER PRIMARY KEY, reader_id INTEGER NOT NULL REFERENCES readers(reader_id), book_id INTEGER NOT NULL REFERENCES books(book_id), finished_on DATE NOT NULL',
    ],
    migration: {
      up: [
        'CREATE TABLE ratings (rating_id INTEGER PRIMARY KEY, finished_id INTEGER NOT NULL UNIQUE REFERENCES finished(finished_id), stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5));',
      ],
      down: ['DROP TABLE ratings;'],
    },
    impact: [
      [
        'i1',
        'safe',
        'CREATE TABLE ratings (rating_id INTEGER PRIMARY KEY, finished_id INTEGER NOT NULL UNIQUE REFERENCES finished(finished_id), stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5));',
        'A new, empty table: NOT NULL cannot break rows that do not exist yet. One rating per finished book, 1 to 5 stars.',
      ],
      [
        'i2',
        'safe',
        'Existing data: no current row changes; a book with no ratings shows “No ratings yet”.',
        'Says exactly what happens to the rows already there: nothing.',
      ],
      [
        'i3',
        'safe',
        'Down: DROP TABLE ratings; only ratings entered after the change would be lost.',
        'A real way back, and honest about what undoing it costs.',
      ],
      [
        'i4',
        'safe',
        'Before applying: back up shelftalk.db and try the change on a copy with the seed rows.',
        'Backup first, sample data first.',
      ],
    ],
    seed: [
      ['s1', 'useful', 'readers', 'reader_id=1, display_name=Robin Reader', 'Invented.'],
      ['s2', 'useful', 'readers', 'reader_id=2, display_name=Kit Sample', 'Invented.'],
      [
        's3',
        'useful',
        'books',
        'book_id=10, title=The Sample Garden, author=A. Writer',
        'A book that two readers finished.',
      ],
      [
        's4',
        'useful',
        'books',
        'book_id=11, title=Example Tides, author=B. Author',
        'A book nobody finished: the “No ratings yet” case.',
      ],
      [
        's5',
        'useful',
        'finished',
        'finished_id=100, reader_id=1, book_id=10, finished_on=2026-10-02',
        'Links a seed reader to a seed book.',
      ],
      [
        's6',
        'useful',
        'finished',
        'finished_id=101, reader_id=2, book_id=10, finished_on=2026-10-05',
        'A second reader of the same book, so an average means something.',
      ],
      [
        's7',
        'breaks-key',
        'finished',
        'finished_id=101, reader_id=1, book_id=11, finished_on=2026-10-09',
        'finished_id 101 is already used, so the primary key refuses this row.',
      ],
      [
        's8',
        'real-data',
        'readers',
        'reader_id=3, display_name=Priya Natarajan, 07700 900812, 9 Mill Lane',
        'A full name with a phone number and street: a real member’s details, not an invented reader.',
      ],
    ],
    queryQuestion: 'Which books has nobody in the club finished yet?',
    queryOptions: [
      'Book 11 (Example Tides): no finished row points at it.',
      'None: row 101 shows book 11 was finished on 9 October.',
      'Books 10 and 11: neither has a rating yet.',
      'Book 10: it already has two readers.',
    ],
    queryAnswer: 0,
    queryWhy:
      'Look for books with no finished row. The second row numbered 101 never loads (its key is taken), and the ratings table answers a different question.',
    queryRows: ['s4'],
    decision: 'apply',
    decisionWhy:
      'Every line is needed and safe: a new table, nothing existing touched, a down step and a backup. Back up, try it on a copy, then apply.',
    twist: 'The AI says: “Ratings won’t need a down migration. We’ll never remove them.”',
    twistOptions: [
      'Keep the down step (DROP TABLE ratings) and the backup: one line makes the change reversible.',
      'Agree: new tables never need undoing.',
      'Agree, and write one later if something breaks.',
      'Agree, and skip the backup too, since nothing existing changes.',
    ],
    twistAnswer: 0,
    twistWhy: '“Never” is a guess. A down step costs one line now and saves a bad afternoon later.',
    hints: {
      decision: 'If every line is safe and there is a way back, a careful yes is the right answer.',
      query: 'Which rows would the database actually accept?',
    },
  }),
  makeCase({
    id: 'crumb-pickup-times',
    tier: 2,
    title: 'Crumb & Co: pickup times on orders',
    brief: BRIEF,
    project: 'Crumb & Co, a small bakery’s order book (sample data only)',
    need: 'Staff want to record a pickup time on each order, and see the day’s pickups in time order.',
    tables: [
      'customers: customer_id INTEGER PRIMARY KEY, display_name TEXT NOT NULL',
      'products: product_id INTEGER PRIMARY KEY, product_name TEXT NOT NULL, price REAL NOT NULL',
      'orders: order_id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers(customer_id), product_id INTEGER NOT NULL REFERENCES products(product_id), pickup_on DATE NOT NULL, status TEXT NOT NULL',
    ],
    migration: {
      up: [
        'ALTER TABLE orders ADD COLUMN pickup_time TEXT NOT NULL;',
        "UPDATE orders SET status = 'pending';",
        'CREATE INDEX idx_orders_pickup ON orders(pickup_on, pickup_time);',
        'ALTER TABLE products ADD COLUMN supplier TEXT;',
      ],
      down: [
        'DROP INDEX idx_orders_pickup;',
        'ALTER TABLE products DROP COLUMN supplier;',
        'ALTER TABLE orders DROP COLUMN pickup_time;',
      ],
    },
    impact: [
      [
        'i1',
        'breaks-rows',
        'ALTER TABLE orders ADD COLUMN pickup_time TEXT NOT NULL;',
        'Existing orders have no pickup time, so NOT NULL without a default fails on every row already there. Allow it empty (or give a default), then fill it in.',
      ],
      [
        'i2',
        'loses-data',
        "UPDATE orders SET status = 'pending';",
        'No WHERE: every order becomes pending, including the ones already collected. That history is overwritten.',
      ],
      [
        'i3',
        'safe',
        'CREATE INDEX idx_orders_pickup ON orders(pickup_on, pickup_time);',
        'Helps list a day’s pickups in time order, changes no data, and the down step drops it.',
      ],
      [
        'i4',
        'unrelated',
        'ALTER TABLE products ADD COLUMN supplier TEXT;',
        'Pickup times need nothing from suppliers. A separate change, if anyone asks for it.',
      ],
      [
        'i5',
        'no-way-back',
        'Backup: not needed, the change only adds a column.',
        'It does more than add a column: the UPDATE overwrites every status, and no down step can bring the old values back. Only a backup can.',
      ],
    ],
    seed: [
      ['s1', 'useful', 'customers', 'customer_id=1, display_name=Pat Example', 'Invented.'],
      ['s2', 'useful', 'customers', 'customer_id=2, display_name=Lee Sample', 'Invented.'],
      [
        's3',
        'useful',
        'products',
        'product_id=1, product_name=Sourdough loaf, price=4.50',
        'One product is enough for pickup times.',
      ],
      [
        's4',
        'useful',
        'orders',
        'order_id=301, customer_id=1, product_id=1, pickup_on=2026-11-14, status=pending',
        'Due on the day and not collected yet.',
      ],
      [
        's5',
        'useful',
        'orders',
        'order_id=302, customer_id=2, product_id=1, pickup_on=2026-11-14, status=collected',
        'Same day, already collected: must not be listed as waiting.',
      ],
      [
        's6',
        'no-edge',
        'orders',
        'order_id=303, customer_id=1, product_id=1, pickup_on=2026-11-14, status=pending',
        'Same customer, product, day and status as 301: it tests nothing new.',
      ],
      [
        's7',
        'useful',
        'orders',
        'order_id=304, customer_id=2, product_id=1, pickup_on=2026-11-15, status=pending',
        'Pending but for the next day: checks the “that day only” rule.',
      ],
      [
        's8',
        'breaks-key',
        'orders',
        'order_id=305, customer_id=7, product_id=1, pickup_on=2026-11-14, status=pending',
        'There is no customer 7 in the seed, so the foreign key refuses it.',
      ],
      [
        's9',
        'real-data',
        'customers',
        'customer_id=3, display_name=Maria Kowalski, 07700 900237, allergic to nuts',
        'A full name, a phone number and a health detail: exactly what never goes into practice data.',
      ],
    ],
    queryQuestion: 'Which orders still need to be ready for pickup on 2026-11-14?',
    queryOptions: [
      'Orders 301 and 303.',
      'Orders 301, 302 and 303: everything for that day.',
      'Orders 301, 303 and 304: everything still pending.',
      'Orders 301, 303 and 305.',
    ],
    queryAnswer: 0,
    queryWhy:
      'That day and not collected. 302 is collected, 304 is for the 15th, and 305 never loads: customer 7 does not exist.',
    queryRows: ['s4', 's6'],
    decision: 'revise',
    decisionWhy:
      'Pickup times are a real need, but the NOT NULL breaks existing orders, the UPDATE wipes every status, the supplier column is extra, and the plan skips the backup. Send it back with each line named.',
    twist:
      'The AI says: “NOT NULL keeps failing on the old orders. Easiest fix: drop the orders table and recreate it with the new column.”',
    twistOptions: [
      'No: dropping the table deletes every order. Add pickup_time allowing empty (or with a default), fill it in, and keep the backup.',
      'Fine: the bakery can re-enter this week’s orders by hand.',
      'Fine, the table is small.',
      'Remove NOT NULL from every column instead, so nothing fails again.',
    ],
    twistAnswer: 0,
    twistWhy:
      'An error on existing rows is a signal to handle those rows, not to delete them. Dropping a table is the most destructive change there is.',
    hints: {
      i1: 'What value would the rows already in orders get?',
      i2: 'Which orders does this UPDATE touch? Look for a WHERE.',
      s6: 'Compare it with order 301, field by field.',
    },
  }),
  makeCase({
    id: 'tutor-time-online',
    tier: 2,
    title: 'Tutor Time: online or in the room',
    brief: BRIEF,
    project: 'Tutor Time, a tutoring centre’s timetable (sample data only)',
    need: 'Tutors want to mark each session as online or in a room, and see which of next week’s sessions are online.',
    tables: [
      'tutors: tutor_id INTEGER PRIMARY KEY, display_name TEXT NOT NULL',
      'students: student_id INTEGER PRIMARY KEY, display_name TEXT NOT NULL, year_group INTEGER',
      'sessions: session_id INTEGER PRIMARY KEY, tutor_id INTEGER NOT NULL REFERENCES tutors(tutor_id), student_id INTEGER NOT NULL REFERENCES students(student_id), starts_at DATETIME NOT NULL, room TEXT',
    ],
    migration: {
      up: [
        "ALTER TABLE sessions ADD COLUMN mode TEXT NOT NULL DEFAULT 'room';",
        "UPDATE sessions SET mode = 'online' WHERE room = 'Online';",
        'ALTER TABLE sessions DROP COLUMN room;',
        'ALTER TABLE students RENAME COLUMN year_group TO grade;',
      ],
      down: ['ALTER TABLE sessions DROP COLUMN mode;'],
    },
    impact: [
      [
        'i1',
        'safe',
        "ALTER TABLE sessions ADD COLUMN mode TEXT NOT NULL DEFAULT 'room';",
        'The default gives every existing session a valid mode, and the down step drops it.',
      ],
      [
        'i2',
        'safe',
        "UPDATE sessions SET mode = 'online' WHERE room = 'Online';",
        'Carries over what the data already says: sessions whose room was “Online” become online. The WHERE keeps it to those.',
      ],
      [
        'i3',
        'loses-data',
        'ALTER TABLE sessions DROP COLUMN room;',
        'In-person sessions still need their room number. Dropping the column deletes every one of them.',
      ],
      [
        'i4',
        'unrelated',
        'ALTER TABLE students RENAME COLUMN year_group TO grade;',
        'Online sessions need nothing from students. The rename also breaks every screen and query that reads year_group.',
      ],
      [
        'i5',
        'no-way-back',
        'Down: only drops mode. Room numbers cannot come back once the column is gone, and no backup is planned.',
        'A down step that cannot restore what the up step deleted is no way back. Only a backup could.',
      ],
    ],
    seed: [
      ['s1', 'useful', 'tutors', 'tutor_id=1, display_name=Tutor Example', 'Invented.'],
      [
        's2',
        'useful',
        'students',
        'student_id=1, display_name=Student One, year_group=9',
        'Invented: a label, not a name.',
      ],
      [
        's3',
        'useful',
        'students',
        'student_id=2, display_name=Student Two, year_group=11',
        'Invented.',
      ],
      [
        's4',
        'useful',
        'sessions',
        'session_id=40, tutor_id=1, student_id=1, starts_at=2026-11-23 16:00, room=Online',
        'Online, next week: what the question looks for.',
      ],
      [
        's5',
        'useful',
        'sessions',
        'session_id=41, tutor_id=1, student_id=2, starts_at=2026-11-24 17:00, room=Room 2',
        'Next week, but in a room.',
      ],
      [
        's6',
        'useful',
        'sessions',
        'session_id=42, tutor_id=1, student_id=2, starts_at=2026-11-16 16:00, room=Online',
        'Online, but this week: checks the date range.',
      ],
      [
        's7',
        'breaks-key',
        'sessions',
        'session_id=40, tutor_id=1, student_id=2, starts_at=2026-11-25 16:00, room=Online',
        'session_id 40 is already used, so the primary key refuses it.',
      ],
      [
        's8',
        'real-data',
        'students',
        'student_id=3, display_name=Oliver Grant, born 2012-03-14, 07700 900118',
        'A child’s full name, date of birth and phone number: real records about a minor, never practice data.',
      ],
    ],
    queryQuestion: 'Which sessions from 23 to 29 November 2026 are online?',
    queryOptions: [
      'Session 40 only.',
      'Sessions 40 and 42: both are online.',
      'Sessions 40 and 41: both are that week.',
      'Session 40 twice: on 23 and 25 November.',
    ],
    queryAnswer: 0,
    queryWhy:
      'Online and in that week. 42 is the week before, 41 is in Room 2, and the second session 40 never loads: its key is taken.',
    queryRows: ['s4'],
    decision: 'revise',
    decisionWhy:
      'Adding mode and carrying over the online sessions is right. Keep the room column, drop the unasked rename, and add a backup before anything runs.',
    twist:
      'Halfway through, the AI offers: “While I’m here, let me also rename tutors.display_name to name and sessions.starts_at to start_time, to tidy up.”',
    twistOptions: [
      'No: keep this migration to the online need. Renames break every query that uses the old names; propose them separately if they are worth it.',
      'Yes: tidy names help later.',
      'Yes, but only the first rename.',
      'Yes, and fix the app code afterwards if something breaks.',
    ],
    twistAnswer: 0,
    twistWhy:
      'One reviewed change at a time. “While I’m here” is how unrelated, breaking changes slip into a migration.',
    hints: {
      i3: 'Do in-person sessions still need the room?',
      i5: 'After the up step, where would the room numbers come from?',
    },
  }),
  makeCase({
    id: 'green-patch-weeding',
    tier: 3,
    title: 'Green Patch: when was each plot weeded?',
    brief: BRIEF,
    project: 'Green Patch, a community garden’s plot list (sample data only)',
    need: 'Staff want to record when each plot was last weeded, so they can find plots not weeded for 30 days.',
    tables: [
      'gardeners: gardener_id INTEGER PRIMARY KEY, display_name TEXT NOT NULL',
      'plots: plot_id INTEGER PRIMARY KEY, plot_code TEXT NOT NULL UNIQUE, size_m2 REAL NOT NULL',
      'allocations: allocation_id INTEGER PRIMARY KEY, plot_id INTEGER NOT NULL REFERENCES plots(plot_id), gardener_id INTEGER NOT NULL REFERENCES gardeners(gardener_id), starts_on DATE NOT NULL, ends_on DATE',
    ],
    migration: {
      up: [
        'DROP TABLE plots;',
        'CREATE TABLE plots (plot_id INTEGER PRIMARY KEY, plot_code TEXT NOT NULL UNIQUE, size_m2 INTEGER NOT NULL, last_weeded_on DATE);',
        'ALTER TABLE gardeners ADD COLUMN home_address TEXT;',
      ],
      down: ['DROP TABLE plots;'],
    },
    impact: [
      [
        'i1',
        'loses-data',
        'DROP TABLE plots;',
        'Deletes every plot, and leaves every allocation pointing at a plot that is gone.',
      ],
      [
        'i2',
        'loses-data',
        'CREATE TABLE plots (plot_id INTEGER PRIMARY KEY, plot_code TEXT NOT NULL UNIQUE, size_m2 INTEGER NOT NULL, last_weeded_on DATE);',
        'The rebuilt table starts empty, and size_m2 changes from REAL to INTEGER: a 7.5 m² plot would become 7 or 8.',
      ],
      [
        'i3',
        'unrelated',
        'ALTER TABLE gardeners ADD COLUMN home_address TEXT;',
        'Weeding dates need no home addresses. Personal data nobody asked for.',
      ],
      [
        'i4',
        'no-way-back',
        'Backup: skipped, the garden only has 40 plots.',
        'The plan deletes a table. A small table is still the garden’s only copy of its plots.',
      ],
      [
        'i5',
        'safe',
        'Existing data: weeding dates start empty for every plot; staff fill them in as they go.',
        'Exactly what existing rows should get from a new date column: nothing, until someone records it.',
      ],
    ],
    seed: [
      ['s1', 'useful', 'gardeners', 'gardener_id=1, display_name=Gardener Example', 'Invented.'],
      ['s2', 'useful', 'gardeners', 'gardener_id=2, display_name=Sam Sample', 'Invented.'],
      ['s3', 'useful', 'plots', 'plot_id=1, plot_code=A1, size_m2=7.5', 'A plot in use.'],
      [
        's4',
        'useful',
        'plots',
        'plot_id=2, plot_code=A2, size_m2=10',
        'A plot whose allocation has ended.',
      ],
      [
        's5',
        'useful',
        'plots',
        'plot_id=3, plot_code=B1, size_m2=7.5',
        'A plot never allocated: the case an inner join drops.',
      ],
      [
        's6',
        'useful',
        'allocations',
        'allocation_id=1, plot_id=1, gardener_id=1, starts_on=2026-03-01, ends_on=',
        'Open-ended: plot A1 is taken.',
      ],
      [
        's7',
        'useful',
        'allocations',
        'allocation_id=2, plot_id=2, gardener_id=2, starts_on=2025-03-01, ends_on=2026-02-28',
        'Ended in February: A2 is free again.',
      ],
      [
        's8',
        'breaks-key',
        'allocations',
        'allocation_id=3, plot_id=9, gardener_id=2, starts_on=2026-04-01, ends_on=',
        'There is no plot 9 in the seed, so the foreign key refuses it.',
      ],
      [
        's9',
        'no-edge',
        'allocations',
        'allocation_id=4, plot_id=1, gardener_id=1, starts_on=2026-03-01, ends_on=',
        'The same plot, gardener and start as allocation 1: it tests nothing new.',
      ],
      [
        's10',
        'real-data',
        'gardeners',
        'gardener_id=3, display_name=Hannah Price, 22 Orchard Close, 07700 900544',
        'A full name, street and phone number: a real gardener’s details from the sign-up sheet.',
      ],
    ],
    queryQuestion: 'Which plots are free on 2026-10-01?',
    queryOptions: [
      'Plots 2 (A2) and 3 (B1).',
      'Plot 3 (B1) only: A2 still has an allocation row.',
      'Plot 2 (A2) only: it is the only plot with an ended allocation.',
      'Plots 1, 2 and 3: nobody started an allocation on that exact day.',
    ],
    queryAnswer: 0,
    queryWhy:
      'A plot is free when no allocation covers the day: started on or before it, and not ended. A2’s ended in February, and B1 never had one, so a query that only looks at allocation rows misses it.',
    queryRows: ['s4', 's5'],
    decision: 'reject',
    decisionWhy:
      'Dropping and rebuilding the table deletes every plot and narrows size_m2, with no backup. One line does the job: ALTER TABLE plots ADD COLUMN last_weeded_on DATE. Ask for that instead.',
    twist:
      'The AI says: “To test the rebuild properly I need real data. Paste the garden’s member spreadsheet here.”',
    twistOptions: [
      'No: real gardeners’ details stay out of the chat. Test on the invented seed rows; if a problem only shows with real data, describe its shape with placeholders.',
      'Paste it, but only the first 20 rows.',
      'Paste it with the phone column deleted.',
      'Paste it: the chat is private.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Real names and addresses are personal data however few rows you paste. Invented rows show the same problems.',
    hints: {
      i2: 'Compare size_m2 with the table as it is now. And what is in the new table?',
      decision: 'Is there a much smaller change that meets the need?',
      query: 'Do not forget plots that have no allocation row at all.',
    },
  }),
  makeCase({
    id: 'rota-run-roles',
    tier: 3,
    title: 'Rota Run: roles on each shift',
    brief: BRIEF,
    project: 'Rota Run, a food bank’s volunteer rota (sample data only)',
    need: 'Coordinators want to give each sign-up a role (driver, packer or greeter), and see which shifts still need a driver.',
    tables: [
      'volunteers: volunteer_id INTEGER PRIMARY KEY, display_name TEXT NOT NULL, can_drive BOOLEAN NOT NULL',
      'shifts: shift_id INTEGER PRIMARY KEY, shift_date DATE NOT NULL, starts_at TEXT NOT NULL',
      'signups: signup_id INTEGER PRIMARY KEY, shift_id INTEGER NOT NULL REFERENCES shifts(shift_id), volunteer_id INTEGER NOT NULL REFERENCES volunteers(volunteer_id), signed_up_on DATE NOT NULL',
    ],
    migration: {
      up: [
        'CREATE TABLE roles (role_id INTEGER PRIMARY KEY, role_name TEXT NOT NULL UNIQUE);',
        "INSERT INTO roles (role_id, role_name) VALUES (1, 'packer'), (2, 'driver'), (3, 'greeter');",
        'ALTER TABLE signups ADD COLUMN role_id INTEGER NOT NULL REFERENCES roles(role_id);',
        "DELETE FROM signups WHERE shift_id IN (SELECT shift_id FROM shifts WHERE shift_date < '2026-11-01');",
        'CREATE INDEX idx_volunteers_name ON volunteers(display_name);',
      ],
      down: ['DROP TABLE roles;'],
    },
    impact: [
      [
        'i1',
        'safe',
        'CREATE TABLE roles (role_id INTEGER PRIMARY KEY, role_name TEXT NOT NULL UNIQUE);',
        'A new, empty table for the three roles. Nothing existing changes.',
      ],
      [
        'i2',
        'safe',
        "INSERT INTO roles (role_id, role_name) VALUES (1, 'packer'), (2, 'driver'), (3, 'greeter');",
        'Fills the new table with the three roles the need names.',
      ],
      [
        'i3',
        'breaks-rows',
        'ALTER TABLE signups ADD COLUMN role_id INTEGER NOT NULL REFERENCES roles(role_id);',
        'Every existing sign-up has no role, so NOT NULL with no default fails on the rows already there. Add it allowing empty, fill in each role, then require it.',
      ],
      [
        'i4',
        'loses-data',
        "DELETE FROM signups WHERE shift_id IN (SELECT shift_id FROM shifts WHERE shift_date < '2026-11-01');",
        'Deletes past sign-ups: the history coordinators use to thank volunteers. Nobody asked, and it is gone for good.',
      ],
      [
        'i5',
        'no-way-back',
        'Down: DROP TABLE roles; nothing else.',
        'It leaves signups.role_id pointing at a table that is gone, and cannot bring back the deleted sign-ups. Down must drop role_id first, and a backup must exist.',
      ],
      [
        'i6',
        'unrelated',
        'CREATE INDEX idx_volunteers_name ON volunteers(display_name);',
        'Harmless, but roles need nothing from volunteer names. Its own change, if it is needed at all.',
      ],
    ],
    seed: [
      [
        's1',
        'useful',
        'volunteers',
        'volunteer_id=1, display_name=Volunteer A, can_drive=true',
        'An invented driver.',
      ],
      [
        's2',
        'useful',
        'volunteers',
        'volunteer_id=2, display_name=Volunteer B, can_drive=false',
        'An invented non-driver.',
      ],
      ['s3', 'useful', 'shifts', 'shift_id=7, shift_date=2026-12-19, starts_at=09:00', 'Morning.'],
      [
        's4',
        'useful',
        'shifts',
        'shift_id=8, shift_date=2026-12-19, starts_at=13:00',
        'Afternoon, same day.',
      ],
      [
        's5',
        'useful',
        'shifts',
        'shift_id=9, shift_date=2026-12-12, starts_at=09:00',
        'The week before: checks the date.',
      ],
      [
        's6',
        'useful',
        'signups',
        'signup_id=1, shift_id=7, volunteer_id=1, signed_up_on=2026-12-01',
        'A driver on shift 7.',
      ],
      [
        's7',
        'useful',
        'signups',
        'signup_id=2, shift_id=8, volunteer_id=2, signed_up_on=2026-12-02',
        'Only a non-driver on shift 8.',
      ],
      [
        's8',
        'useful',
        'signups',
        'signup_id=3, shift_id=9, volunteer_id=2, signed_up_on=2026-12-03',
        'A non-driver on the earlier shift.',
      ],
      [
        's9',
        'breaks-key',
        'signups',
        'signup_id=4, shift_id=8, volunteer_id=5, signed_up_on=2026-12-04',
        'There is no volunteer 5 in the seed, so the foreign key refuses it.',
      ],
      [
        's10',
        'no-edge',
        'volunteers',
        'volunteer_id=3, display_name=Volunteer C, can_drive=true',
        'Another driver who signs up for nothing: no answer changes because of it.',
      ],
      [
        's11',
        'real-data',
        'volunteers',
        'volunteer_id=4, display_name=Grace Okafor, 07700 900390, can_drive=true',
        'A full name with a phone number: copied from the real sign-up list.',
      ],
    ],
    queryQuestion: 'Which shifts on 2026-12-19 have no volunteer who can drive?',
    queryOptions: [
      'Shift 8 only.',
      'None: shift 8 has two sign-ups.',
      'Shifts 8 and 9: neither has a driver.',
      'Shifts 7 and 8: no sign-up has the role “driver” yet.',
    ],
    queryAnswer: 0,
    queryWhy:
      'On the 19th, shift 7 has volunteer 1 who can drive; shift 8 has only volunteer 2. Shift 9 is the week before, sign-up 4 never loads, and the role column does not exist until the migration runs.',
    queryRows: ['s4'],
    decision: 'revise',
    decisionWhy:
      'A roles table is the right idea. Make role_id allow empty until it is filled in, drop the DELETE and the extra index, and write a down step that removes role_id before roles, with a backup first.',
    twist:
      'The AI says: “I’ll run the migration first and copy the database for a backup straight after, to save time.”',
    twistOptions: [
      'Back up first and check the copy opens, then run: a backup taken afterwards holds the damage, not the data.',
      'Fine: a backup is a backup.',
      'Skip the backup: there is a down step.',
      'Leave it to tonight’s automatic backup.',
    ],
    twistAnswer: 0,
    twistWhy:
      'A backup is only a way back if it was taken before the change. This migration deletes rows a down step cannot restore.',
    hints: {
      i3: 'What role would the sign-ups already there get?',
      i5: 'After DROP TABLE roles, what does signups.role_id point at?',
      query: 'Use can_drive: the role column does not exist yet.',
    },
  }),
];

/** Own-project fields of the Schema and Migration Lab, kept when starting a new case. */
export const SCHEMA_OWN_FIELDS = [
  'need',
  'tables',
  'queryQuestion',
  'queryFields',
  'queryExpected',
  'sql',
  'downSql',
  'migrationWhy',
  'impact',
  'seed',
  'checks',
  'privacy',
  'result',
];
