import { describe, expect, it } from 'vitest';
import { RULE_SECTIONS } from './rules-cases.js';
import { LIBRARY_TEMPLATES } from './library-own-checks.js';
import {
  ANATOMY_STAGES,
  GAUNTLET_STAGES,
  LIBRARY_STAGES,
  RULES_FILE_STAGE,
  RULES_STAGES,
  anatomyFlow,
  gauntletFlow,
  libraryFlow,
  rulesFlow,
  stageState,
  stagesReady,
  type OwnFlow,
} from './own-flows.js';
import {
  checkRulesFile,
  rulesSectionBody,
  rulesSectionHeading,
  setRulesSection,
} from './rules-own-checks.js';

const fakeKey = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');

/** The library lesson's worked example (Week 5 Day 5, section 10). */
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

/** Every check belongs to a stage of its flow, ids are unique, every stage has a check. */
const wellFormed = (flow: OwnFlow) => {
  const stages = new Set(flow.stages.map((stage) => stage.id));
  for (const check of flow.checks) expect(stages.has(check.stage), check.id).toBe(true);
  expect(new Set(flow.checks.map((check) => check.id)).size).toBe(flow.checks.length);
  for (const stage of flow.stages)
    expect(
      flow.checks.some((check) => check.stage === stage.id),
      stage.id,
    ).toBe(true);
  for (const stage of flow.stages) expect(stage.question.length).toBeGreaterThan(10);
};

describe('own flows', () => {
  it('reads stage states: ok only when all met, warn when any needs work', () => {
    const checks = [
      { id: 'a', stage: 's', label: 'A', state: 'ok' as const, hint: '' },
      { id: 'b', stage: 's', label: 'B', state: 'todo' as const, hint: '' },
    ];
    expect(stageState(checks, 's')).toBe('todo');
    expect(stageState([checks[0]!], 's')).toBe('ok');
    expect(stageState([...checks, { ...checks[1]!, id: 'c', state: 'warn' }], 's')).toBe('warn');
    expect(stageState(checks, 'none')).toBe('todo');
  });

  it('Prompt Anatomy: seven stages; the lesson-style prompt is ready, a key is flagged', () => {
    const good = {
      role: 'You are a careful front-end developer helping me add a feature to Focus Garden.',
      context:
        'Focus Garden is plain HTML, CSS and JS: index.html, styles.css and app.js; state in localStorage key focusGardenState.',
      task: 'Add a streak badge to each habit card in app.js.',
      constraints: 'Do not add libraries. Change only app.js and styles.css.',
      examples: 'Cards use the .card class; functions are named like renderHabit().',
      acceptance:
        'The badge shows "3-day streak" after three days; it updates on toggle; it survives a reload.',
      format: 'Reply with a short plan, then the changes by file.',
    };
    expect(ANATOMY_STAGES.map((stage) => stage.id)).toEqual([
      'role',
      'context',
      'task',
      'constraints',
      'examples',
      'acceptance',
      'format',
    ]);
    const flow = anatomyFlow(good);
    wellFormed(flow);
    expect(flow.checks.filter((check) => check.state !== 'ok')).toEqual([]);
    expect(stagesReady(flow)).toBe(7);
    const empty = anatomyFlow({});
    expect(stagesReady(empty)).toBe(0);
    expect(empty.checks.every((check) => check.state === 'todo')).toBe(true);
    const unsafe = anatomyFlow({ ...good, examples: `Use the key ${fakeKey}.` });
    expect(stageState(unsafe.checks, 'examples')).toBe('warn');
    expect(unsafe.checks.find((check) => check.id === 'examples-clear')!.hint).toMatch(
      /placeholder/,
    );
  });

  it('Prompt Gauntlet: five stages; each level checks only its own parts', () => {
    const lesson = {
      'prompt-1': 'Add a streak badge to the habits.',
      'prompt-2':
        'In my habit tracker app, add a daily streak badge to each habit showing consecutive days completed.',
      'prompt-3':
        'In my Focus Garden habit tracker (plain HTML/CSS/JS: index.html, styles.css, app.js, state in localStorage key focusGardenState), add a daily streak badge to each habit card showing consecutive days completed. Keep changes small, do not add libraries, and follow the existing .card UI pattern.',
    };
    const flow = gauntletFlow(lesson);
    wellFormed(flow);
    expect(GAUNTLET_STAGES).toHaveLength(5);
    for (const stage of ['level-1', 'level-2', 'level-3'])
      expect(stageState(flow.checks, stage), stage).toBe('ok');
    expect(stageState(flow.checks, 'level-4')).toBe('todo');
    expect(flow.checks.filter((check) => check.stage === 'level-1').map((c) => c.label)).toEqual([
      'Written',
      'One step up, not more',
      'No keys or personal data',
    ]);
    expect(flow.checks.some((c) => c.stage === 'level-5' && c.label === 'Review boundary')).toBe(
      true,
    );
    expect(flow.checks.some((c) => c.stage === 'level-2' && c.label === 'Limits')).toBe(false);

    // L2 written as L3: one step too far. L3 about another feature: off feature.
    const ahead = gauntletFlow({ ...lesson, 'prompt-2': lesson['prompt-3'] });
    expect(ahead.checks.find((c) => c.id === 'level-2-step')!.state).toBe('warn');
    expect(ahead.checks.find((c) => c.id === 'level-2-step')!.hint).toMatch(/already has/);
    const off = gauntletFlow({
      ...lesson,
      'prompt-3':
        'In Focus Garden (plain JS; app.js), add a dark mode toggle to the settings page. Do not add libraries.',
    });
    expect(off.checks.find((c) => c.id === 'level-3-feature')!.state).toBe('warn');
    const unsafe = gauntletFlow({ ...lesson, 'prompt-1': `Use ${fakeKey}` });
    expect(unsafe.checks.find((c) => c.id === 'level-1-safe')!.state).toBe('warn');
  });

  it('Rules File Editor: a stage per section plus the whole file; flags land in their section', () => {
    const file = [
      '# Plant Swap rules',
      '',
      '## Overview',
      '- Neighbours swap cuttings. Current goal: a listing form.',
      '',
      '## Conventions',
      '- Keep it clean.',
      '',
      '## Safety and collaboration',
      `- Key: ${fakeKey}`,
    ].join('\n');
    const flow = rulesFlow(file);
    wellFormed(flow);
    expect(RULES_STAGES.map((s) => s.id)).toEqual([
      ...RULE_SECTIONS.map((s) => s.id),
      RULES_FILE_STAGE,
    ]);
    expect(stageState(flow.checks, 'overview')).toBe('ok');
    expect(flow.checks.find((c) => c.id === 'conventions-clear')!.hint).toMatch(/^Line 7:/);
    // One heading covers two sections, so the key flags both, and the whole file.
    expect(flow.checks.find((c) => c.id === 'safety-clear')!.state).toBe('warn');
    expect(flow.checks.find((c) => c.id === 'working-clear')!.state).toBe('warn');
    expect(flow.checks.find((c) => c.id === 'file-safe')!.state).toBe('warn');
    expect(stageState(flow.checks, 'stack')).toBe('todo');
    expect(stageState(rulesFlow('').checks, RULES_FILE_STAGE)).toBe('todo');

    const loose = rulesFlow('- Keep it clean.\n\n## Stack\n- Plain JS.');
    expect(loose.checks.find((c) => c.id === 'file-clear')!.state).toBe('warn');
  });

  it('edits one section of the rules file and keeps every other line', () => {
    const file = '# Rules\n\n## Stack\n- Plain JS.\n\n## Constraints\n- No new libraries.\n';
    expect(rulesSectionBody(file, 'stack')).toBe('- Plain JS.');
    expect(rulesSectionHeading(file, 'stack')).toBe('Stack');
    expect(rulesSectionHeading(file, 'quality')).toBeNull();
    // The file's title is never a section when it has sub-headings, even when it names one.
    const titled = '# Data rules for Plant Swap\n- Kept short.\n\n## Stack\n- Plain JS.';
    expect(rulesSectionHeading(titled, 'safety')).toBeNull();
    expect(setRulesSection(titled, 'safety', '- No real names.')).toBe(
      `${titled}\n\n## Safety and data\n- No real names.\n`,
    );

    const edited = setRulesSection(file, 'stack', '- Plain JS.\n- Files: app.js');
    expect(edited).toBe(
      '# Rules\n\n## Stack\n- Plain JS.\n- Files: app.js\n\n## Constraints\n- No new libraries.\n',
    );
    expect(rulesSectionBody(edited, 'constraints')).toBe('- No new libraries.');

    // A new section goes at the end under the lesson's label; an empty one adds nothing.
    const added = setRulesSection(file, 'quality', '- Run npm test.');
    expect(
      added.endsWith(
        '## Constraints\n- No new libraries.\n\n## Review and testing\n- Run npm test.\n',
      ),
    ).toBe(true);
    expect(setRulesSection(file, 'quality', '   ')).toBe(file);
    expect(setRulesSection('', 'stack', '- Flask.')).toBe('## Stack and structure\n- Flask.\n');

    // Clearing a section keeps its heading.
    const cleared = setRulesSection(file, 'constraints', '');
    expect(cleared.startsWith('# Rules\n\n## Stack\n- Plain JS.\n\n## Constraints\n')).toBe(true);
    expect(rulesSectionBody(cleared, 'constraints')).toBe('');

    // What a text box types reads back exactly, so Enter starts a new rule line, in the
    // middle of the file and at its end.
    for (const section of ['stack', 'constraints'] as const)
      for (const typed of ['- Plain JS.\n', '- Plain JS.\n\n', '- A\n- B', '- A\n\n- B\n']) {
        const next = setRulesSection(file, section, typed);
        expect(rulesSectionBody(next, section), `${section} ${JSON.stringify(typed)}`).toBe(typed);
        const other = section === 'stack' ? 'constraints' : 'stack';
        expect(rulesSectionBody(next, other)).toBe(rulesSectionBody(file, other));
      }
    // Round trip: writing each section from empty gives a file with every section present.
    let built = '';
    for (const section of RULE_SECTIONS) built = setRulesSection(built, section.id, '- A rule.');
    expect(checkRulesFile(built).sections.every((s) => s.present)).toBe(true);
    for (const section of RULE_SECTIONS)
      expect(rulesSectionBody(built, section.id)).toBe('- A rule.');
  });

  it('Prompt Library: job, adapt, title and save stages from the draft and the saved list', () => {
    expect(LIBRARY_STAGES.map((s) => s.id)).toEqual(['job', 'adapt', 'title', 'save']);
    const empty = libraryFlow({ title: '', body: '' }, []);
    wellFormed(empty);
    expect(stagesReady(empty)).toBe(0);

    const template = LIBRARY_TEMPLATES.find((t) => t.type === 'bug')!;
    const raw = libraryFlow({ title: '', body: template.body }, []);
    expect(stageState(raw.checks, 'job')).toBe('ok');
    // The raw template has every part but is not adapted yet.
    expect(raw.checks.find((c) => c.id === 'adapt-findings')!.state).toBe('warn');
    expect(stageState(raw.checks, 'title')).toBe('todo');

    const saved = [
      { title: 'Bug report: wrong list', body: template.body },
      { title: 'Bug report: wrong total', body: template.body },
    ];
    const withSaved = libraryFlow({ title: '', body: '' }, saved);
    expect(withSaved.checks.find((c) => c.id === 'save-enough')!.state).toBe('ok');
    expect(withSaved.checks.find((c) => c.id === 'save-clean')!.state).toBe('warn');
    expect(withSaved.checks.find((c) => c.id === 'save-clean')!.hint).toMatch(
      /Bug report: wrong list/,
    );

    // A clean, adapted prompt with a weak title: only the title stage needs work.
    const titled = libraryFlow({ title: 'Feature', body: WORKED_EXAMPLE.body }, []);
    expect(stageState(titled.checks, 'adapt')).toBe('ok');
    expect(stageState(titled.checks, 'title')).toBe('warn');
    expect(stageState(libraryFlow(WORKED_EXAMPLE, []).checks, 'title')).toBe('ok');
  });
});
