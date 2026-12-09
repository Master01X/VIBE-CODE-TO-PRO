import { describe, expect, it } from 'vitest';
import { RULES_CASES, RULE_SECTIONS } from './rules-cases.js';
import { MAX_RULES, checkRulesFile } from './rules-own-checks.js';

/** The lesson's example rules file (Week 5 Day 7, section 5.2). */
const LESSON_FILE = `# Campus Club Planner — Project Rules (Fictional Example)

## Project overview and goals
- Simple web app for posting club meetings and tracking RSVPs.
- Current goal: improve "Add event" form validation and user feedback.

## Stack and structure
- Stack: HTML, CSS, vanilla JavaScript (no framework, no backend yet).
- Key files: \`index.html\`, \`styles.css\`, \`app.js\`, \`data/sample-events.js\`.
- Keep logic in \`app.js\`, styles in \`styles.css\`, and markup in \`index.html\`.

## Conventions
- Use small, descriptive functions and clear variable names.
- Do not use inline event handlers in HTML.
- Reuse existing UI patterns/classes before adding new ones.

## Constraints
- No new dependencies, build tools, or network calls.
- Do not change \`data/sample-events.js\` format.
- Preserve existing event list rendering for valid inputs.

## Review and testing expectations
- Manually test: empty title/date/time, invalid date, valid submission.
- Check browser console for errors/warnings introduced by changes.
- Review AI suggestions against current files before applying.

## Safety and collaboration
- Do not include real student emails, IDs, or other sensitive data; use placeholders like \`<STUDENT_EMAIL>\`.
- State assumptions and keep changes scoped.
- These rules support AI collaboration but do not replace checking current code and reviewing AI output.`;

const fakeKey = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');

describe('own rules file checks', () => {
  it('passes the lesson’s example file: every section present, no flagged rules', () => {
    const result = checkRulesFile(LESSON_FILE);
    expect(result.sections.filter((s) => !s.present)).toEqual([]);
    expect(result.flagged).toEqual([]);
    expect(result.ruleCount).toBe(17);
    // A goal that starts with a verb describes the project; it is not a one-off job.
    expect(checkRulesFile('- Build a simple club meeting app.').flagged).toEqual([]);
    expect(result.tooLong).toBe(false);
  });

  it('agrees with every practice case on the rules it can judge', () => {
    // Whether a rule is wrong for the project needs the project's facts, and names with health
    // details cannot be spotted reliably: the screen says the local checks cannot judge these.
    const notDetectable = new Set(['Example data: Amir Khan, A12, diabetes.']);
    let judged = 0;
    for (const item of RULES_CASES)
      for (const rule of item.rules) {
        if (rule.verdict === 'wrong' || notDetectable.has(rule.text)) continue;
        const flagged = checkRulesFile(`- ${rule.text}`).flagged;
        const label = `${item.id} ${rule.id}: ${rule.text}`;
        if (rule.verdict === 'keep') expect(flagged, label).toEqual([]);
        else
          expect(
            flagged.map((f) => f.flag),
            label,
          ).toEqual([rule.verdict]);
        judged += 1;
      }
    expect(judged).toBeGreaterThan(40);
  });

  it('marks a section present only when a heading names it and a rule sits under it', () => {
    const result = checkRulesFile('# Rules\n\n## Stack\n- Flask with SQLite.\n\n## Constraints\n');
    const present = result.sections.filter((s) => s.present).map((s) => s.id);
    expect(present).toEqual(['stack']);
    expect(result.sections.map((s) => s.label)).toEqual(RULE_SECTIONS.map((s) => s.label));
  });

  it('never counts the file’s title as a section when it has sub-headings', () => {
    const result = checkRulesFile(
      '# Data rules for Plant Swap\nKept short on purpose.\n\n## Stack\n- Plain JS.',
    );
    expect(result.sections.find((s) => s.id === 'safety')!.present).toBe(false);
    expect(result.sections.find((s) => s.id === 'stack')!.present).toBe(true);
  });

  it('treats a file with no sub-headings by its only heading, and plain lines as rules', () => {
    const result = checkRulesFile('# Constraints\nNo new libraries.\nDo not touch app.js.');
    expect(result.sections.find((s) => s.id === 'constraints')!.present).toBe(true);
    expect(result.ruleCount).toBe(2);
  });

  it('flags secrets with their line number, but not placeholders', () => {
    const result = checkRulesFile(
      `## Safety\n- Use the key <API_KEY> from .env.\n- Key: ${fakeKey}`,
    );
    expect(result.unsafe).toBe(true);
    expect(result.flagged).toEqual([expect.objectContaining({ line: 3, flag: 'unsafe' })]);
  });

  it('says when the file grows past a concise length', () => {
    const long = Array.from({ length: MAX_RULES + 1 }, (_, i) => `- Rule ${i}: keep app.js.`);
    expect(checkRulesFile(long.join('\n')).tooLong).toBe(true);
    expect(checkRulesFile('').ruleCount).toBe(0);
  });
});
