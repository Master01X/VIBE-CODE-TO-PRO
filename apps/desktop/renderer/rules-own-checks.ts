import { VAGUE } from './anatomy-own-checks.js';
import { RULE_SECTIONS, type RuleSection } from './rules-cases.js';
import { sensitiveReason } from './sensitive-text.js';

/**
 * Local checks for the learner's own project rules file (Week 5 Day 7, section 4). They run on
 * this PC, never call the AI and never block saving. They cannot know whether a rule is true
 * for the project: the screen says so, and the Guide and the Scorer cover it.
 */

/** Section headings, by the words people use for them. A heading can cover two sections. */
const SECTION_HEADINGS: Readonly<Record<RuleSection, RegExp>> = {
  overview: /overview|goal|about|purpose/i,
  stack: /stack|structure|files|tech|architecture/i,
  conventions: /convention|style|naming|pattern/i,
  constraints: /constraint|do not|don[’']t|must not|limit|boundar|never/i,
  quality: /review|test|quality|check/i,
  safety: /safety|secret|data|privacy|security|sensitive/i,
  working: /working|workflow|agreement|process|collaborat|how (we|i) work/i,
};

export type RuleFlag = 'vague' | 'unsafe' | 'task';

export interface RuleLineCheck {
  readonly line: number;
  readonly text: string;
  readonly flag: RuleFlag;
  readonly message: string;
}

export interface RulesFileCheck {
  /** The lesson's seven sections, each present when a heading names it and has a rule under it. */
  readonly sections: readonly {
    readonly id: RuleSection;
    readonly label: string;
    readonly present: boolean;
  }[];
  /** Rule lines with a problem, in file order. */
  readonly flagged: readonly RuleLineCheck[];
  readonly ruleCount: number;
  /** The lesson asks for a concise file; past this many rules it goes stale. */
  readonly tooLong: boolean;
  readonly unsafe: boolean;
}

export const MAX_RULES = 40;

const VAGUE_RULE = new RegExp(
  `${VAGUE.source}|\\b(silly|readable|be careful|make sure it works|best practices|keep it simple|common sense)\\b`,
  'i',
);
const WEEKDAY = '(mon|tues|wednes|thurs|fri|satur|sun)day';
const ONE_OFF = new RegExp(
  [
    `\\b(today|tomorrow|tonight|this week|some ?day|right now|for now)\\b`,
    `\\b(before|on|by|at|next|this) ${WEEKDAY}`,
    `^(note|todo|fyi)\\b`,
    `\\bhave a look\\b`,
    `\\b(wants?|thinks?)\\b`,
    `^(fix|add|build)\\b(?!.*\\b(always|every|each|never)\\b)`,
  ].join('|'),
  'i',
);

const HEADING = /^\s*(#{1,6})\s+(.*)$/;
const BULLET = /^\s*(?:[-*+]|\d+[.)])\s+/;

const ruleMessage = (text: string): Omit<RuleLineCheck, 'line' | 'text'> | null => {
  const sensitive = sensitiveReason(text);
  if (sensitive)
    return {
      flag: 'unsafe',
      message: `This rule ${sensitive}. A rules file is shared with every AI you use: remove it and use a placeholder like <API_KEY>.`,
    };
  if (ONE_OFF.test(text))
    return {
      flag: 'task',
      message: 'This reads like a job or a note for now, not a lasting rule. Put it in a prompt.',
    };
  const vague = text.match(VAGUE_RULE);
  if (vague)
    return {
      flag: 'vague',
      message: `“${vague[0]}” is too vague to follow. Say exactly what to do or not do.`,
    };
  return null;
};

export const checkRulesFile = (text: string): RulesFileCheck => {
  const lines = text.split('\n');
  const headings = lines
    .map((line, index) => ({ index, match: line.match(HEADING) }))
    .filter((item): item is { index: number; match: RegExpMatchArray } => item.match !== null);
  // A top-level title ("# Project Rules") is not a section when the file has sub-headings.
  const deeper = headings.some(({ match }) => match[1]!.length > 1);
  const sectionHeadings = headings.filter(({ match }) => !deeper || match[1]!.length > 1);

  const present = new Set<RuleSection>();
  const flagged: RuleLineCheck[] = [];
  let ruleCount = 0;
  let heading = '';
  lines.forEach((line, index) => {
    const isHeading = sectionHeadings.find((item) => item.index === index);
    if (isHeading) {
      heading = isHeading.match[2]!;
      return;
    }
    if (HEADING.test(line)) return;
    const rule = line.replace(BULLET, '').trim();
    if (!rule || /^[`~]{3}/.test(rule)) return;
    ruleCount += 1;
    for (const { id } of RULE_SECTIONS) if (SECTION_HEADINGS[id].test(heading)) present.add(id);
    const problem = ruleMessage(rule);
    if (problem) flagged.push({ line: index + 1, text: rule, ...problem });
  });

  return {
    sections: RULE_SECTIONS.map(({ id, label }) => ({ id, label, present: present.has(id) })),
    flagged,
    ruleCount,
    tooLong: ruleCount > MAX_RULES,
    unsafe: flagged.some((item) => item.flag === 'unsafe'),
  };
};
