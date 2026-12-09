import { describe, expect, it } from 'vitest';
import { LIBRARY_CASES, TEMPLATE_TYPES } from './library-cases.js';
import {
  CORE_SLOTS,
  LIBRARY_TEMPLATES,
  checkLibrary,
  checkLibraryPrompt,
} from './library-own-checks.js';

/** The lesson's worked example (Week 5 Day 5, section 10), a filled feature request. */
const WORKED_EXAMPLE = {
  title: 'Feature request: small helper text in a form',
  body: `Feature request

Context:
- Project: Trail Notes, a fictional personal practice app for saving hiking notes locally.
- Stack/patterns: plain HTML, CSS, and JavaScript files (no framework).
- Relevant files/sections: index.html and styles.css, "Add note" form section.

Scoped task:
- Add a short helper text under the "Description" field in the "Add note" form to explain that the note can be 1-2 sentences.

Constraints:
- Edit only index.html and styles.css.
- Do not touch app.js.
- Avoid new libraries, frameworks, accounts, network calls, or new form fields.

Requested output:
1. Brief plan (2-3 bullets)
2. Updated HTML for the "Add note" form section only

Acceptance criteria:
- A helper text appears under the Description field: "Write 1-2 sentences about your hike."
- No files other than index.html and styles.css are changed.`,
};

const kinds = (prompt: { title: string; body: string }) =>
  checkLibraryPrompt(prompt).findings.map((finding) => finding.kind);

// Built at run time so no secret-shaped text sits in the source (the secret scan stays clean).
const fakeKey = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');

describe('own prompt library checks', () => {
  it('passes the lesson’s worked example: every part present, no findings', () => {
    const check = checkLibraryPrompt(WORKED_EXAMPLE);
    expect(check.type).toBe('feature');
    expect(check.slots.filter((slot) => !slot.present)).toEqual([]);
    expect(check.findings).toEqual([]);
  });

  it('gives each lesson template every part its type needs, and asks for it to be adapted', () => {
    expect(LIBRARY_TEMPLATES.map((item) => item.type)).toEqual(TEMPLATE_TYPES.map((t) => t.id));
    for (const template of LIBRARY_TEMPLATES) {
      const check = checkLibraryPrompt(template);
      expect(check.type, template.title).toBe(template.type);
      expect(
        check.slots.filter((slot) => !slot.present),
        template.title,
      ).toEqual([]);
      // Unchanged, with a built-in title: only "adapt it" and "say when to use it".
      expect(kinds(template), template.title).toEqual(['not-adapted', 'title']);
    }
    // The bug report and security review need more than the five core parts.
    const bug = checkLibraryPrompt(LIBRARY_TEMPLATES[1]!);
    expect(bug.slots.map((slot) => slot.label)).toContain('What was tried');
    const security = checkLibraryPrompt(LIBRARY_TEMPLATES[5]!);
    expect(security.slots.map((slot) => slot.label)).toContain('No third-party targets');
  });

  it('names each missing part, core and type-specific', () => {
    const check = checkLibraryPrompt({
      title: 'Bug report: streak counts twice',
      body: 'Bug report\nContext: habit tracker, app.js\nSymptom: the streak goes up by two after a second tick.',
    });
    const missing = check.slots.filter((slot) => !slot.present).map((slot) => slot.label);
    expect(missing).toEqual([
      'Scoped task',
      'Constraints',
      'Requested output',
      'Acceptance criteria',
      'Expected behaviour',
      'Actual behaviour',
      'What was tried',
      'Code or logs (redacted)',
    ]);
    expect(CORE_SLOTS).toHaveLength(5);
  });

  it('flags titles that do not say when to use the prompt', () => {
    expect(kinds({ ...WORKED_EXAMPLE, title: 'Bug report' })).toContain('title');
    expect(kinds({ ...WORKED_EXAMPLE, title: 'My prompt' })).toContain('title');
    expect(kinds(WORKED_EXAMPLE)).not.toContain('title');
  });

  it('asks for the project’s details, but not when placeholders sit beside them', () => {
    const generic = {
      title: 'Feature request: any new feature',
      body: 'Context: [project]\nScoped task: add the feature\nConstraints: keep changes small',
    };
    expect(kinds(generic)).toContain('not-adapted');
    const adapted = { ...generic, body: `${generic.body}\nProject: recipes app in React` };
    expect(kinds(adapted)).not.toContain('not-adapted');
  });

  it('guards secrets and personal data, but not placeholders', () => {
    for (const text of [`Key: ${fakeKey}`, 'Logs: user=amir.khan@gmail.com', 'password = hunter2'])
      expect(checkLibraryPrompt({ ...WORKED_EXAMPLE, body: text }).unsafe, text).toBe(true);
    for (const text of ['Key: <REDACTED_TOKEN>', 'Logs: user=user@example.com'])
      expect(checkLibraryPrompt({ ...WORKED_EXAMPLE, body: text }).unsafe, text).toBe(false);
  });

  it('agrees with the practice cases on every filled slot it can judge', () => {
    // Names, addresses and card endings cannot be spotted reliably by local checks, so the
    // screen says so; keys, .env files, emails, phone numbers and attacks are caught.
    const notDetectable = new Set(['Trader record: Dave Pell, 14 Mill Lane, card ending 4421.']);
    let judged = 0;
    for (const item of LIBRARY_CASES) {
      for (const slot of item.filled.slots) {
        const prompt = { title: 'Practice slot check', body: `${slot.slot}: ${slot.text}` };
        const found = kinds(prompt).filter((kind) => kind !== 'not-adapted' && kind !== 'title');
        const label = `${item.id} ${slot.id}`;
        if (slot.verdict === 'good') expect(found, label).toEqual([]);
        if (slot.verdict === 'unsafe' && !notDetectable.has(slot.text)) {
          expect(
            found.some((kind) => kind === 'unsafe' || kind === 'attack'),
            label,
          ).toBe(true);
        }
        if (slot.verdict === 'vague') expect(found, label).toContain('vague');
        judged += 1;
      }
    }
    expect(judged).toBeGreaterThan(30);
  });

  it('catches a second job slipped into a prompt', () => {
    const slots = LIBRARY_CASES.flatMap((item) => item.filled.slots).filter((slot) =>
      /while you|too\.$|^Also (redesign|fix)/.test(slot.text),
    );
    expect(slots.length).toBeGreaterThanOrEqual(3);
    for (const slot of slots)
      expect(kinds({ title: 'Practice slot check', body: `${slot.slot}: ${slot.text}` })).toContain(
        'second-job',
      );
  });

  it('sums up the library: count, types covered and prompts needing work', () => {
    expect(checkLibrary([])).toEqual({ count: 0, enough: false, types: [], needsWork: [] });
    const result = checkLibrary([WORKED_EXAMPLE, LIBRARY_TEMPLATES[1]!]);
    expect(result).toEqual({
      count: 2,
      enough: true,
      types: ['feature', 'bug'],
      needsWork: ['Bug report'],
    });
  });
});
