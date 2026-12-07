/**
 * The One-page PRD Builder's model: the nine sections of the Day 2 template, what the learner
 * can bring in from their own Pipeline sheet, the checks that review the draft like a product
 * lead's margin notes (never writing it), and the PRD the tool saves to the Spec Pack.
 */
import { broadAudienceWord, isMeasurableCheck, type IdeaSpec } from './idea-spec.js';

export type PrdTextId = 'problem' | 'users' | 'summary';
export type PrdListId = 'mustHave' | 'niceToHave' | 'outOfScope' | 'success';
export type PrdNoteId = 'constraints' | 'risks';
export type PrdSectionId = PrdTextId | PrdListId | PrdNoteId;

export type PrdNoteKind = 'constraint' | 'assumption' | 'risk' | 'question';

export interface PrdNote {
  readonly kind: PrdNoteKind;
  readonly text: string;
}

export interface PrdDoc {
  readonly problem: string;
  readonly users: string;
  readonly summary: string;
  readonly mustHave: readonly string[];
  readonly niceToHave: readonly string[];
  readonly outOfScope: readonly string[];
  readonly constraints: readonly PrdNote[];
  readonly risks: readonly PrdNote[];
  readonly success: readonly string[];
}

interface SectionBase {
  readonly id: PrdSectionId;
  readonly title: string;
  /** What belongs here, from the lesson's template. */
  readonly prompt: string;
}

export type PrdSection =
  | (SectionBase & { readonly type: 'text'; readonly id: PrdTextId })
  | (SectionBase & { readonly type: 'list'; readonly id: PrdListId; readonly numbered?: boolean })
  | (SectionBase & {
      readonly type: 'notes';
      readonly id: PrdNoteId;
      readonly kinds: readonly { id: PrdNoteKind; label: string }[];
    });

export const PRD_SECTIONS: readonly PrdSection[] = [
  {
    id: 'problem',
    type: 'text',
    title: 'Problem and context',
    prompt:
      'The situation and pain point, in plain words. Describe the situation, not the solution.',
  },
  {
    id: 'users',
    type: 'text',
    title: 'Target user',
    prompt: 'A specific user or role this version is for.',
  },
  {
    id: 'summary',
    type: 'text',
    title: 'Goal',
    prompt: 'The outcome this version should deliver for that user, not a feature list.',
  },
  {
    id: 'mustHave',
    type: 'list',
    numbered: true,
    title: 'Must-haves',
    prompt: 'Only what the goal needs. Remove one and the version stops being useful.',
  },
  {
    id: 'niceToHave',
    type: 'list',
    title: 'Nice-to-haves',
    prompt: 'Good ideas you are deliberately deferring.',
  },
  {
    id: 'outOfScope',
    type: 'list',
    title: 'Explicitly out of scope',
    prompt: 'Tempting extras you will not build in this version.',
  },
  {
    id: 'constraints',
    type: 'notes',
    title: 'Constraints and assumptions',
    prompt: 'Hard limits, and beliefs you have not confirmed, each labelled.',
    kinds: [
      { id: 'constraint', label: 'Constraint' },
      { id: 'assumption', label: 'Assumption' },
    ],
  },
  {
    id: 'risks',
    type: 'notes',
    title: 'Risks and open questions',
    prompt: 'What could go wrong, and what you still need to learn or decide.',
    kinds: [
      { id: 'risk', label: 'Risk' },
      { id: 'question', label: 'Open question' },
    ],
  },
  {
    id: 'success',
    type: 'list',
    title: 'Measurable success criteria',
    prompt: 'Checks you could observe: who does what, with a number or a time.',
  },
];

/** One page: roughly what fits on a printed sheet. */
export const PRD_WORD_BUDGET = 500;
export const PRD_MAX_ITEMS = 12;
export const PRD_MAX_MUST_HAVES = 5;

const NOTE_KINDS = new Set<PrdNoteKind>(['constraint', 'assumption', 'risk', 'question']);

/** List fields hold JSON arrays; free text from earlier builds is read one item per line. */
const readItems = (raw: string | undefined): string[] => {
  const text = raw?.trim() ?? '';
  if (text.startsWith('[')) {
    try {
      const value: unknown = JSON.parse(text);
      if (Array.isArray(value) && value.every((item) => typeof item === 'string'))
        return value.slice(0, PRD_MAX_ITEMS);
    } catch {
      // Not JSON after all: read it as lines.
    }
  }
  return text
    .split('\n')
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean)
    .slice(0, PRD_MAX_ITEMS);
};

const readNotes = (raw: string | undefined, plain: PrdNoteKind): PrdNote[] => {
  const text = raw?.trim() ?? '';
  if (text.startsWith('[')) {
    try {
      const value: unknown = JSON.parse(text);
      if (
        Array.isArray(value) &&
        value.every(
          (item) =>
            typeof item === 'object' &&
            item !== null &&
            NOTE_KINDS.has((item as PrdNote).kind) &&
            typeof (item as PrdNote).text === 'string',
        )
      )
        return (value as PrdNote[]).slice(0, PRD_MAX_ITEMS);
    } catch {
      // Read as lines below.
    }
  }
  return readItems(text).map((line) => {
    const labelled = /^(assumption|open question|question|risk|constraint)\s*:\s*/i.exec(line);
    const label = labelled?.[1]?.toLowerCase();
    const kind: PrdNoteKind =
      label === 'assumption'
        ? 'assumption'
        : label === 'risk'
          ? 'risk'
          : label === 'constraint'
            ? 'constraint'
            : label
              ? 'question'
              : plain;
    return { kind, text: labelled ? line.slice(labelled[0].length) : line };
  });
};

export const readPrdDoc = (session: Readonly<Record<string, string>> | undefined): PrdDoc => {
  const s = session ?? {};
  return {
    problem: s.problem ?? '',
    users: s.users ?? '',
    summary: s.summary ?? '',
    mustHave: readItems(s.mustHave),
    niceToHave: readItems(s.niceToHave),
    outOfScope: readItems(s.outOfScope),
    constraints: readNotes(s.constraints, 'constraint'),
    risks: readNotes(s.risks, 'risk'),
    success: readItems(s.success),
  };
};

/** The saved form of one section. */
export const serializeSection = (doc: PrdDoc, id: PrdSectionId): string => {
  const value = doc[id];
  return typeof value === 'string' ? value : JSON.stringify(value);
};

const filled = (doc: PrdDoc, id: PrdSectionId): boolean => {
  const value = doc[id];
  return typeof value === 'string'
    ? value.trim().length > 0
    : value.some((item) => (typeof item === 'string' ? item : item.text).trim());
};

// ---------------------------------------------------------------------------------------------
// Bringing in the learner's own pipeline answers. Nothing is invented: only their words move.

/** What the Pipeline sheet can give a section, or null when it has nothing for it. */
export const fromPipeline = (
  spec: IdeaSpec,
  id: PrdSectionId,
): Partial<Pick<PrdDoc, PrdSectionId>> | null => {
  const notes = (kind: 'assumption' | 'question') =>
    spec.unknowns
      .filter((note) => note.kind === kind && note.text.trim())
      .map((note): PrdNote => ({ kind, text: note.text }));
  switch (id) {
    case 'problem':
      return spec.problem.trim() ? { problem: spec.problem } : null;
    case 'users':
      return spec.audience.trim() ? { users: spec.audience } : null;
    case 'mustHave': {
      const items = [spec.coreFeature.trim(), ...spec.scopeIn].filter(Boolean);
      return items.length ? { mustHave: items.slice(0, PRD_MAX_ITEMS) } : null;
    }
    case 'outOfScope':
      return spec.scopeOut.length ? { outOfScope: spec.scopeOut } : null;
    case 'constraints': {
      const items: PrdNote[] = [
        ...spec.constraints.map((text): PrdNote => ({ kind: 'constraint', text })),
        ...notes('assumption'),
      ];
      return items.length ? { constraints: items.slice(0, PRD_MAX_ITEMS) } : null;
    }
    case 'risks': {
      const items = notes('question');
      return items.length ? { risks: items.slice(0, PRD_MAX_ITEMS) } : null;
    }
    case 'success':
      return spec.successChecks.length ? { success: spec.successChecks } : null;
    default:
      return null;
  }
};

// ---------------------------------------------------------------------------------------------
// Checks.

export type PrdCheckState = 'ok' | 'warn' | 'todo';

export interface PrdCheck {
  readonly id: string;
  /** The section the check is about, if one; the document as a whole otherwise. */
  readonly section: PrdSectionId | null;
  readonly state: PrdCheckState;
  readonly label: string;
  readonly hint: string;
}

const countWords = (text: string): number => text.split(/\s+/).filter(Boolean).length;

export const prdWordCount = (doc: PrdDoc): number =>
  PRD_SECTIONS.reduce((total, section) => {
    const value = doc[section.id];
    return (
      total +
      (typeof value === 'string'
        ? countWords(value)
        : value.reduce(
            (sum, item) => sum + countWords(typeof item === 'string' ? item : item.text),
            0,
          ))
    );
  }, 0);

const normalize = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Two items name the same thing: equal, or one contains the other and is not trivially short. */
const sameThing = (a: string, b: string): boolean => {
  const x = normalize(a);
  const y = normalize(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  return short.length >= 8 && long.includes(short);
};

/** Items in `items` that also appear in `excluded`, as pairs [item, exclusion]. */
const clashes = (
  items: readonly string[],
  excluded: readonly string[],
): readonly [string, string][] =>
  items.flatMap((item) =>
    excluded.filter((out) => sameThing(item, out)).map((out): [string, string] => [item, out]),
  );

const check = (
  id: string,
  section: PrdSectionId | null,
  state: PrdCheckState,
  label: string,
  hint: string,
): PrdCheck => ({ id, section, state, label, hint });

export const prdChecks = (doc: PrdDoc, pipeline: IdeaSpec): PrdCheck[] => {
  const missing = PRD_SECTIONS.filter((section) => !filled(doc, section.id));
  const broad = broadAudienceWord(doc.users);
  const words = prdWordCount(doc);
  const vague = doc.success.filter((item) => !isMeasurableCheck(item));
  const internal = clashes([...doc.mustHave, ...doc.niceToHave], doc.outOfScope);
  const pipelineClash = clashes(doc.mustHave, pipeline.scopeOut);
  const assumptions = doc.constraints.filter((n) => n.kind === 'assumption' && n.text.trim());
  const risks = doc.risks.filter((n) => n.kind === 'risk' && n.text.trim());
  const questions = doc.risks.filter((n) => n.kind === 'question' && n.text.trim());
  const firstClash = internal[0];
  const firstPipelineClash = pipelineClash[0];

  return [
    check(
      'complete',
      null,
      missing.length === 0 ? 'ok' : missing.length === PRD_SECTIONS.length ? 'todo' : 'warn',
      'Every section is written',
      `Still empty: ${missing.map((section) => section.title).join(', ')}.`,
    ),
    check(
      'users',
      'users',
      !doc.users.trim() ? 'todo' : broad ? 'warn' : 'ok',
      'Target user is specific',
      broad
        ? `“${broad}” is not a user you can design for. Which user, in which situation?`
        : 'Name the user or role this version is for.',
    ),
    check(
      'must-haves',
      'mustHave',
      !doc.mustHave.length ? 'todo' : doc.mustHave.length > PRD_MAX_MUST_HAVES ? 'warn' : 'ok',
      `Must-haves are few (1 to ${PRD_MAX_MUST_HAVES})`,
      doc.mustHave.length > PRD_MAX_MUST_HAVES
        ? `${doc.mustHave.length} must-haves. Which of them could the goal survive without?`
        : 'List what the goal cannot be met without.',
    ),
    check(
      'nice',
      'niceToHave',
      doc.niceToHave.length ? 'ok' : 'todo',
      'Deferred ideas are parked',
      'Which good ideas are you deliberately leaving for later?',
    ),
    check(
      'out',
      'outOfScope',
      doc.outOfScope.length >= 2 ? 'ok' : doc.outOfScope.length ? 'warn' : 'todo',
      'At least two explicit exclusions',
      'Name the tempting extras the AI must not build in this version.',
    ),
    check(
      'consistent',
      'outOfScope',
      internal.length
        ? 'warn'
        : doc.outOfScope.length && doc.mustHave.length + doc.niceToHave.length
          ? 'ok'
          : 'todo',
      'Nothing is both wanted and excluded',
      firstClash
        ? `“${firstClash[0]}” is planned and also out of scope (“${firstClash[1]}”). Decide which.`
        : 'Once you have planned items and exclusions, this checks that they do not overlap.',
    ),
    check(
      'pipeline',
      'mustHave',
      pipelineClash.length ? 'warn' : doc.mustHave.length ? 'ok' : 'todo',
      'Agrees with your Pipeline sheet',
      firstPipelineClash
        ? `Must-have “${firstPipelineClash[0]}” is out of scope in your Pipeline sheet. Change one on purpose.`
        : 'Once you list must-haves, this checks them against your Pipeline sheet exclusions.',
    ),
    check(
      'assumptions',
      'constraints',
      assumptions.length ? 'ok' : 'todo',
      'Assumptions are labelled as assumptions',
      'Which belief here have you not confirmed? Label it as an assumption.',
    ),
    check(
      'risks',
      'risks',
      risks.length && questions.length ? 'ok' : risks.length || questions.length ? 'warn' : 'todo',
      'At least one risk and one open question',
      risks.length
        ? 'What do you still need to learn or decide? Add an open question.'
        : 'What could make this version less useful or harder to build? Add a risk.',
    ),
    check(
      'success',
      'success',
      !doc.success.length ? 'todo' : vague.length ? 'warn' : 'ok',
      'Every success criterion is measurable',
      vague.length
        ? `${vague.length === 1 ? 'One criterion' : `${vague.length} criteria`} cannot be measured yet. Who does what, how many, or how fast?`
        : 'Add a check you could observe, with a number or a time.',
    ),
    check(
      'one-page',
      null,
      words === 0 ? 'todo' : words > PRD_WORD_BUDGET ? 'warn' : 'ok',
      `Fits on one page (${PRD_WORD_BUDGET} words)`,
      words > PRD_WORD_BUDGET
        ? `${words - PRD_WORD_BUDGET} words over. Tighten wording or cut scope; length is a scope signal.`
        : 'Start writing; the page holds about 500 words.',
    ),
  ];
};

export const sectionState = (
  doc: PrdDoc,
  checks: readonly PrdCheck[],
  id: PrdSectionId,
): PrdCheckState => {
  if (!filled(doc, id)) return 'todo';
  return checks.some((item) => item.section === id && item.state !== 'ok') ? 'warn' : 'ok';
};

// ---------------------------------------------------------------------------------------------
// The PRD document.

const NOTE_LABEL: Record<PrdNoteKind, string> = {
  constraint: 'Constraint',
  assumption: 'Assumption',
  risk: 'Risk',
  question: 'Open question',
};

export const buildPrdMarkdown = (projectName: string, doc: PrdDoc): string =>
  [
    `# ${projectName.trim() || 'Product requirements'}: one-page PRD`,
    ...PRD_SECTIONS.flatMap((section) => {
      const body = (() => {
        switch (section.type) {
          case 'text':
            return doc[section.id].trim() ? [doc[section.id].trim()] : [];
          case 'list':
            return doc[section.id]
              .filter((item) => item.trim())
              .map((item, index) => `${section.numbered ? `${index + 1}.` : '-'} ${item.trim()}`);
          case 'notes':
            return doc[section.id]
              .filter((note) => note.text.trim())
              .map((note) => `- ${NOTE_LABEL[note.kind]}: ${note.text.trim()}`);
        }
      })();
      return ['', `## ${section.title}`, '', ...(body.length ? body : ['Not written yet.'])];
    }),
    '',
    `Length: ${prdWordCount(doc)} of ${PRD_WORD_BUDGET} words.`,
  ].join('\n');
