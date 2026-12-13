// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthFlowSimulator, authPracticeProgress } from './AuthFlowSimulator.js';
import {
  ACCESS_OUTCOMES,
  AUTH_CASES,
  AUTH_OWN_FIELDS,
  FIELD_VERDICTS,
  FLOW_VERDICTS,
  accessRequest,
  type AuthCase,
} from './auth-cases.js';
import {
  AUTH_CHECK_ITEMS,
  AUTH_STAGES,
  authResult,
  decideAccess,
  parseAccessRules,
  testRuns,
} from './auth-own-checks.js';
import { CASE_FIELDS } from './lab-engine.js';
import { LabSlotsProvider } from './lab-side-slot.js';
import { keepsField, labFor } from './spec-pack-labs.js';

let saved: Record<string, string> = {};
const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <AuthFlowSimulator
      projectName="Study Timer"
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

afterEach(() => {
  cleanup();
  saved = {};
  vi.restoreAllMocks();
});

const item = AUTH_CASES[0]!;
const answers = (rows: readonly { id: string; verdict: string }[]) =>
  JSON.stringify(Object.fromEntries(rows.map((row) => [row.id, row.verdict])));
const wrongAll = <V extends string>(
  rows: readonly { id: string; verdict: V }[],
  choices: readonly { id: V }[],
) =>
  JSON.stringify(
    Object.fromEntries(
      rows.map((row) => [row.id, choices.find((choice) => choice.id !== row.verdict)!.id]),
    ),
  );

type Upto = 'fields' | 'flow' | 'access' | 'kind' | 'twist';
/** A practice session with every step before `upTo` checked and right. */
const solvedUpTo = (c: AuthCase, upTo: Upto): Record<string, string> => {
  const session: Record<string, string> = { labMode: 'practice', labCase: c.id };
  if (upTo === 'fields') return session;
  Object.assign(session, { practiceFields: answers(c.fields), practiceFieldsChecked: 'true' });
  if (upTo === 'flow') return session;
  Object.assign(session, { practiceFlow: answers(c.flow), practiceFlowChecked: 'true' });
  if (upTo === 'access') return session;
  Object.assign(session, { practiceAccess: answers(c.access), practiceAccessChecked: 'true' });
  if (upTo === 'kind') return session;
  Object.assign(session, {
    practiceKind: String(c.kindAnswer),
    practiceKindChecked: 'true',
    [CASE_FIELDS.twist]: c.id,
  });
  return session;
};

const region = (name: string) => screen.queryByRole('region', { name });
const article = (name: string) => screen.getByRole('article', { name });
const click = (scope: HTMLElement, name: string) =>
  fireEvent.click(within(scope).getByRole('button', { name }));
const labelOf = (list: readonly { id: string; label: string }[], id: string) =>
  list.find((choice) => choice.id === id)!.label;
const otherLabel = (list: readonly { id: string; label: string }[], id: string) =>
  list.find((choice) => choice.id !== id)!.label;
const has = (element: HTMLElement, text: string) => element.textContent?.includes(text) ?? false;

const stage = (label: string) =>
  fireEvent.click(
    within(screen.getByRole('list', { name: 'Auth stages' })).getByRole('button', {
      name: new RegExp(`^${label}\\b`),
    }),
  );
const activeStage = () =>
  within(screen.getByRole('list', { name: 'Auth stages' }))
    .getAllByRole('button')
    .find((button) => button.getAttribute('aria-current') === 'step')!;

describe('Auth Flow Simulator lab', () => {
  it('uses the case-file lab; own fields survive New case and practice fields do not', () => {
    const lab = labFor('auth-flow-simulator')!;
    expect(lab.format).toBe('case-file');
    expect(lab.cases).toBe(AUTH_CASES);
    for (const field of AUTH_OWN_FIELDS) expect(keepsField(lab, field)).toBe(true);
    for (const field of [
      'practiceFields',
      'practiceFieldsChecked',
      'practiceFlow',
      'practiceAccess',
      'practiceKind',
      'practiceTwist',
      'practiceHints',
      'practiceAttempts',
      'practiceStepTries',
      'practiceResult',
    ])
      expect(keepsField(lab, field)).toBe(false);
  });

  it('the toggle saves labMode; Practice cases shows no rail; own shows its tags', () => {
    render(<Harness />);
    expect(screen.getByRole('region', { name: 'Study Timer Auth Flow Simulator' }).id).toBe(
      'phase-six-auth',
    );
    const toggle = screen.getByRole('group', { name: 'Auth Simulator mode' });
    expect(within(toggle).getByRole('button', { name: 'Own project' })).toHaveProperty(
      'ariaPressed',
      'true',
    );
    expect(within(toggle).getByRole('button', { name: 'Own project' }).className).toBe('bt sm pr');
    expect(within(toggle).getByRole('button', { name: 'Practice cases' }).className).toBe('bt sm');
    expect(screen.getByText('Output: Auth plan')).toBeTruthy();
    expect(screen.getByText('0 of 8 stages ready')).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Auth stages' })).toBeTruthy();
    click(toggle, 'Practice cases');
    expect(saved.labMode).toBe('practice');
    expect(screen.queryByRole('list', { name: 'Auth stages' })).toBeNull();
    expect(screen.queryByText('Output: Auth plan')).toBeNull();
    click(toggle, 'Own project');
    expect(saved.labMode).toBe('own');
  });
});

describe('Auth Flow Simulator practice', () => {
  it('shows the case card once, without repeating the case title, brief or twist', () => {
    render(<Harness initial={solvedUpTo(item, 'twist')} />);
    const card = screen.getByRole('region', { name: 'Case card' });
    expect(has(card, `App: ${item.app}`)).toBe(true);
    for (const line of item.cast) expect(within(card).getByText(line)).toBeTruthy();
    expect(card.querySelector('pre')!.textContent).toBe(item.rules.join('\n'));
    expect(screen.queryByText(item.title, { exact: false })).toBeNull();
    expect(screen.queryByText(item.brief, { exact: false })).toBeNull();
    expect(screen.queryByText(item.twist, { exact: false })).toBeNull();
  });

  it('marks fields right or wrong; why stays hidden until checked right or three checks of that step', () => {
    render(<Harness initial={solvedUpTo(item, 'fields')} />);
    const [first, second] = item.fields;
    const row1 = article('Field 1');
    const row2 = article('Field 2');
    expect(within(row1).getAllByRole('button')).toHaveLength(FIELD_VERDICTS.length);
    const wrong = within(row1).getByRole('button', {
      name: otherLabel(FIELD_VERDICTS, first!.verdict),
    });
    expect(wrong.title).toBe(
      FIELD_VERDICTS.find((choice) => choice.id !== first!.verdict)!.meaning,
    );
    fireEvent.click(wrong);
    expect(wrong.getAttribute('aria-pressed')).toBe('true');
    // Choosing the right verdict alone reveals nothing: only a check does.
    click(row2, labelOf(FIELD_VERDICTS, second!.verdict));
    expect(has(row2, second!.why)).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Check fields' }));
    expect(within(row1).getByText('Look again…')).toBeTruthy();
    expect(within(row2).getByText('Right')).toBeTruthy();
    expect(has(row2, second!.why)).toBe(true);
    expect(has(row1, first!.why)).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Check fields' }));
    expect(has(row1, first!.why)).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Check fields' }));
    expect(has(row1, `Right verdict: ${labelOf(FIELD_VERDICTS, first!.verdict)}`)).toBe(true);
    expect(has(row1, first!.why)).toBe(true);
    expect(JSON.parse(saved.practiceStepTries!)).toEqual({ fields: 3 });
    expect(saved.practiceAttempts).toBe('3');
    expect(region('Judge the flow steps')).toBeNull();
  });

  it('three checks of other steps reveal nothing in this step', () => {
    const checkedWrong = {
      ...solvedUpTo(item, 'flow'),
      practiceFlow: wrongAll(item.flow, FLOW_VERDICTS),
      practiceFlowChecked: 'true',
    };
    const { unmount } = render(
      <Harness
        initial={{
          ...checkedWrong,
          practiceStepTries: JSON.stringify({ fields: 3, access: 3, kind: 3, twist: 3, flow: 2 }),
          practiceAttempts: '14',
        }}
      />,
    );
    expect(has(article('Step 1'), item.flow[0]!.why)).toBe(false);
    expect(within(article('Step 1')).getByText('Look again…')).toBeTruthy();
    unmount();
    render(
      <Harness initial={{ ...checkedWrong, practiceStepTries: JSON.stringify({ flow: 3 }) }} />,
    );
    expect(has(article('Step 1'), item.flow[0]!.why)).toBe(true);
  });

  it('a revealed step hides its answers again when a choice changes', () => {
    render(
      <Harness
        initial={{
          ...solvedUpTo(item, 'fields'),
          practiceFields: wrongAll(item.fields, FIELD_VERDICTS),
          practiceFieldsChecked: 'true',
          practiceStepTries: JSON.stringify({ fields: 3 }),
        }}
      />,
    );
    expect(has(article('Field 1'), item.fields[0]!.why)).toBe(true);
    click(article('Field 1'), labelOf(FIELD_VERDICTS, item.fields[0]!.verdict));
    expect(saved.practiceFieldsChecked).toBe('');
    expect(has(article('Field 1'), item.fields[0]!.why)).toBe(false);
  });

  it('blocks each later step until the one before is right', () => {
    const { unmount } = render(
      <Harness
        initial={{
          ...solvedUpTo(item, 'fields'),
          practiceFields: wrongAll(item.fields, FIELD_VERDICTS),
          practiceFieldsChecked: 'true',
        }}
      />,
    );
    expect(region('Judge the flow steps')).toBeNull();
    unmount();
    const steps: [Upto, string, string][] = [
      ['flow', 'Judge the flow steps', 'Predict each request'],
      ['access', 'Predict each request', 'Authentication or authorisation'],
      ['kind', 'Authentication or authorisation', 'Twist'],
    ];
    for (const [upTo, open, closed] of steps) {
      const view = render(<Harness initial={solvedUpTo(item, upTo)} />);
      expect(region(open)).not.toBeNull();
      expect(region(closed)).toBeNull();
      view.unmount();
    }
    // Right answers saved but not checked do not open the next step.
    render(
      <Harness initial={{ ...solvedUpTo(item, 'access'), practiceAccess: answers(item.access) }} />,
    );
    expect(region('Authentication or authorisation')).toBeNull();
  });

  it('shows a request’s why and “Decided by” reason only once that row is right or revealed', () => {
    const base = {
      ...solvedUpTo(item, 'access'),
      practiceAccess: wrongAll(item.access, ACCESS_OUTCOMES),
    };
    const row = item.access[2]!;
    const reason = decideAccess(
      parseAccessRules(item.rules.join('\n')),
      accessRequest(item, row),
    ).reason;
    const { unmount } = render(<Harness initial={base} />);
    const request = () => article('Request 3');
    expect(has(request(), row.resource)).toBe(true);
    expect(has(request(), row.who)).toBe(true);
    expect(has(request(), `Owned by ${row.owner}`)).toBe(true);
    expect(within(request()).getByText('Valid session')).toBeTruthy();
    expect(within(article('Request 1')).getByText('Nobody signed in')).toBeTruthy();
    expect(within(article('Request 1')).getByText('No session')).toBeTruthy();
    expect(has(request(), 'Decided by')).toBe(false);
    click(request(), labelOf(ACCESS_OUTCOMES, row.verdict));
    expect(has(request(), 'Decided by')).toBe(false);
    expect(has(request(), row.why)).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Check requests' }));
    expect(has(request(), `Decided by: ${reason}`)).toBe(true);
    expect(has(request(), `Right outcome: ${labelOf(ACCESS_OUTCOMES, row.verdict)}`)).toBe(true);
    expect(has(request(), row.why)).toBe(true);
    expect(has(article('Request 1'), 'Decided by')).toBe(false);
    unmount();

    render(
      <Harness
        initial={{
          ...base,
          practiceAccessChecked: 'true',
          practiceStepTries: JSON.stringify({ access: 3 }),
        }}
      />,
    );
    expect(within(request()).getByText('Look again…')).toBeTruthy();
    expect(has(request(), `Decided by: ${reason}`)).toBe(true);
  });

  it('the kind check sets labTwist only when right, and the twist then shows', () => {
    render(<Harness initial={solvedUpTo(item, 'kind')} />);
    const kind = region('Authentication or authorisation')!;
    const wrong = (item.kindAnswer + 1) % item.kindOptions.length;
    fireEvent.click(within(kind).getByRole('radio', { name: item.kindOptions[wrong]! }));
    click(kind, 'Check answer');
    expect(within(kind).getByText('Look again…')).toBeTruthy();
    expect(saved[CASE_FIELDS.twist] ?? '').toBe('');
    expect(region('Twist')).toBeNull();
    fireEvent.click(within(kind).getByRole('radio', { name: item.kindOptions[item.kindAnswer]! }));
    expect(
      within(kind).getByRole('radio', { name: item.kindOptions[item.kindAnswer]! }),
    ).toHaveProperty('ariaChecked', 'true');
    click(kind, 'Check answer');
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    expect(within(kind).getByText(item.kindWhy)).toBeTruthy();
    expect(region('Twist')).not.toBeNull();
  });

  it('shows the twist only when labTwist is this case and kind is right', () => {
    const solved = solvedUpTo(item, 'twist');
    const cases: [Record<string, string>, boolean][] = [
      [solved, true],
      [{ ...solved, [CASE_FIELDS.twist]: '' }, false],
      [{ ...solved, [CASE_FIELDS.twist]: AUTH_CASES[1]!.id }, false],
      [{ ...solved, practiceKind: String((item.kindAnswer + 1) % item.kindOptions.length) }, false],
      [{ ...solved, practiceKindChecked: '' }, false],
    ];
    for (const [initial, shown] of cases) {
      const view = render(<Harness initial={initial} />);
      expect(region('Twist') !== null).toBe(shown);
      view.unmount();
    }
  });

  it('changing any earlier choice clears labTwist; choosing a twist option keeps it', () => {
    const solved = solvedUpTo(item, 'twist');
    const changes: (() => void)[] = [
      () => click(article('Field 1'), otherLabel(FIELD_VERDICTS, item.fields[0]!.verdict)),
      () => click(article('Step 1'), otherLabel(FLOW_VERDICTS, item.flow[0]!.verdict)),
      () => click(article('Request 1'), otherLabel(ACCESS_OUTCOMES, item.access[0]!.verdict)),
      () =>
        fireEvent.click(
          screen.getByRole('radio', {
            name: item.kindOptions[(item.kindAnswer + 1) % item.kindOptions.length]!,
          }),
        ),
    ];
    for (const change of changes) {
      const view = render(<Harness initial={solved} />);
      expect(region('Twist')).not.toBeNull();
      change();
      expect(saved[CASE_FIELDS.twist]).toBe('');
      expect(region('Twist')).toBeNull();
      view.unmount();
    }
    render(<Harness initial={solved} />);
    const twist = region('Twist')!;
    const wrong = (item.twistAnswer + 1) % item.twistOptions.length;
    fireEvent.click(within(twist).getByRole('radio', { name: item.twistOptions[wrong]! }));
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    expect(saved.practiceTwist).toBe(String(wrong));
    click(twist, 'Check ruling');
    expect(within(twist).getByText('Look again…')).toBeTruthy();
    expect(within(twist).queryByText(item.twistWhy)).toBeNull();
  });

  it('walks a case to its done states and the “Case complete” status', () => {
    render(<Harness initial={solvedUpTo(item, 'fields')} />);
    item.fields.forEach((row, index) =>
      click(article(`Field ${index + 1}`), labelOf(FIELD_VERDICTS, row.verdict)),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Check fields' }));
    expect(screen.getByText('✓ Fields judged')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Check fields' })).toBeNull();
    item.flow.forEach((row, index) => {
      expect(within(article(`Step ${index + 1}`)).getByText(row.flow)).toBeTruthy();
      click(article(`Step ${index + 1}`), labelOf(FLOW_VERDICTS, row.verdict));
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check steps' }));
    expect(screen.getByText('✓ Steps judged')).toBeTruthy();
    item.access.forEach((row, index) =>
      click(article(`Request ${index + 1}`), labelOf(ACCESS_OUTCOMES, row.verdict)),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Check requests' }));
    expect(screen.getByText('✓ Requests predicted')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: item.kindOptions[item.kindAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(screen.getByText('✓ Answered')).toBeTruthy();
    const twist = region('Twist')!;
    fireEvent.click(
      within(twist).getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }),
    );
    click(twist, 'Check ruling');
    expect(within(twist).getByText(item.twistWhy)).toBeTruthy();
    expect(within(twist).getByRole('status').textContent).toBe('Case complete — File my verdict');
    expect(screen.queryByRole('button', { name: 'Check ruling' })).toBeNull();
    expect(saved.practiceAttempts).toBe('5');
    expect(saved.practiceResult).toBe(authPracticeProgress(saved, item).summary);
    expect(authPracticeProgress(saved, item).twistRight).toBe(true);
  });

  it('hints by tier: shown at tier 1, behind a counted Hint button at tier 2, none at tier 3', () => {
    const tierOne = AUTH_CASES.find(
      (c) => c.tier === 1 && c.hints?.fields && c.access.some((row) => c.hints?.[row.id]),
    )!;
    const tierTwo = AUTH_CASES.find(
      (c) => c.tier === 2 && c.access.some((row) => c.hints?.[row.id]),
    )!;
    const tierThree = AUTH_CASES.find(
      (c) => c.tier === 3 && c.hints?.fields && c.access.some((row) => c.hints?.[row.id]),
    )!;

    const one = render(<Harness initial={solvedUpTo(tierOne, 'access')} />);
    const oneRow = tierOne.access.findIndex((row) => tierOne.hints?.[row.id]);
    expect(
      within(region('Judge the sign-up fields')!).getByText(`Hint: ${tierOne.hints!.fields!}`),
    ).toBeTruthy();
    expect(
      within(article(`Request ${oneRow + 1}`)).getByText(
        `Hint: ${tierOne.hints![tierOne.access[oneRow]!.id]!}`,
      ),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    one.unmount();

    const two = render(<Harness initial={solvedUpTo(tierTwo, 'access')} />);
    const twoRow = tierTwo.access.findIndex((row) => tierTwo.hints?.[row.id]);
    const twoText = `Hint: ${tierTwo.hints![tierTwo.access[twoRow]!.id]!}`;
    const request = () => article(`Request ${twoRow + 1}`);
    expect(within(request()).queryByText(twoText)).toBeNull();
    expect(screen.getByText('0 hints used')).toBeTruthy();
    click(request(), 'Hint');
    expect(within(request()).getByText(twoText)).toBeTruthy();
    expect(within(request()).queryByRole('button', { name: 'Hint' })).toBeNull();
    expect(saved.practiceHints).toBe(JSON.stringify([tierTwo.access[twoRow]!.id]));
    expect(screen.getByText('1 hints used')).toBeTruthy();
    expect(saved.practiceResult).toBe(authPracticeProgress(saved, tierTwo).summary);
    two.unmount();

    render(<Harness initial={solvedUpTo(tierThree, 'access')} />);
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    expect(screen.queryByText(/^Hint:/)).toBeNull();
  });

  it('debriefs a closed case with every answer and no check buttons', () => {
    render(
      <Harness
        initial={{
          ...solvedUpTo(item, 'fields'),
          practiceFields: wrongAll(item.fields, FIELD_VERDICTS),
          [CASE_FIELDS.log]: JSON.stringify([
            { caseId: item.id, tier: item.tier, score: 80, at: '2026-12-11T00:00:00.000Z' },
          ]),
        }}
      />,
    );
    const debrief = screen.getByRole('region', { name: 'Case debrief' });
    item.fields.forEach((row, index) => {
      const entry = within(debrief).getByRole('article', { name: `Field ${index + 1} debrief` });
      expect(has(entry, row.text)).toBe(true);
      expect(has(entry, `Your verdict: ${otherLabel(FIELD_VERDICTS, row.verdict)}`)).toBe(true);
      expect(has(entry, `Right verdict: ${labelOf(FIELD_VERDICTS, row.verdict)}`)).toBe(true);
      expect(has(entry, row.why)).toBe(true);
    });
    item.flow.forEach((row, index) => {
      const entry = within(debrief).getByRole('article', { name: `Step ${index + 1} debrief` });
      expect(has(entry, 'Your verdict: Not chosen')).toBe(true);
      expect(has(entry, `Right verdict: ${labelOf(FLOW_VERDICTS, row.verdict)}`)).toBe(true);
      expect(has(entry, row.why)).toBe(true);
    });
    item.access.forEach((row, index) => {
      const entry = within(debrief).getByRole('article', { name: `Request ${index + 1} debrief` });
      expect(has(entry, `Right outcome: ${labelOf(ACCESS_OUTCOMES, row.verdict)}`)).toBe(true);
      expect(has(entry, row.why)).toBe(true);
    });
    expect(within(debrief).getByText(item.kindQuestion)).toBeTruthy();
    expect(within(debrief).getByText(item.kindWhy)).toBeTruthy();
    expect(within(debrief).getByText(item.twistWhy)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Check / })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Case card' })).toBeNull();
    expect(screen.getByText('Closed')).toBeTruthy();
  });

  it('every practice save rebuilds practiceResult from the next values', () => {
    const other = AUTH_CASES[2]!;
    render(<Harness initial={solvedUpTo(other, 'fields')} />);
    click(article('Field 1'), labelOf(FIELD_VERDICTS, other.fields[0]!.verdict));
    expect(saved.practiceResult).toBe(authPracticeProgress(saved, other).summary);
    fireEvent.click(screen.getByRole('button', { name: 'Check fields' }));
    expect(saved.practiceResult).toBe(authPracticeProgress(saved, other).summary);
    expect(saved.practiceResult).toContain(`Practice case: ${other.title}`);
    expect(saved.practiceResult).toContain('Attempts: 1');
  });

  it('bad saved JSON is safe', () => {
    const bad = {
      labMode: 'practice',
      labCase: item.id,
      practiceFields: '{bad',
      practiceFlow: 'null',
      practiceAccess: '[1,2]',
      practiceHints: 'nope',
      practiceAttempts: 'x',
      practiceStepTries: '[',
      [CASE_FIELDS.log]: '{',
    };
    const progress = authPracticeProgress(bad, item);
    expect(progress.fieldsCount).toBe(0);
    expect(progress.accessCount).toBe(0);
    expect(progress.hintsUsed).toBe(0);
    expect(progress.attempts).toBe(0);
    expect(progress.closed).toBe(false);
    render(<Harness initial={bad} />);
    expect(screen.getByRole('button', { name: 'Check fields' })).toBeTruthy();
    expect(screen.getByText('0 attempts')).toBeTruthy();
    cleanup();
    render(<Harness initial={{ accessRuns: '{', checks: 'x', rules: '' }} />);
    stage('Confirm');
    for (const [, label] of AUTH_CHECK_ITEMS)
      expect(screen.getByRole('checkbox', { name: label })).toHaveProperty('checked', false);
  });

  it('Start over clears only practice fields, practiceStepTries and labTwist', () => {
    const initial: Record<string, string> = {
      ...solvedUpTo(item, 'twist'),
      practiceTwist: '1',
      practiceTwistChecked: 'true',
      practiceHints: JSON.stringify(['fields']),
      practiceAttempts: '7',
      practiceStepTries: JSON.stringify({ fields: 2, kind: 3 }),
      practiceResult: 'old',
      app: 'Kept own work',
      rules: 'GET /books: anyone',
    };
    render(<Harness initial={initial} />);
    expect(screen.getByText('7 attempts')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    for (const field of Object.keys(initial).filter((key) => key.startsWith('practice')))
      expect(saved[field]).toBe('');
    expect(saved[CASE_FIELDS.twist]).toBe('');
    expect(saved.labMode).toBe('practice');
    expect(saved.labCase).toBe(item.id);
    expect(saved.app).toBe('Kept own work');
    expect(saved.rules).toBe('GET /books: anyone');
    expect(screen.getByText('0 attempts')).toBeTruthy();
    expect(region('Judge the flow steps')).toBeNull();
  });

  it('renders the progress pane through LabSide when the lab has a side slot', () => {
    const slot = document.createElement('div');
    document.body.append(slot);
    render(
      <LabSlotsProvider value={{ side: slot, float: null }}>
        <Harness initial={solvedUpTo(item, 'fields')} />
      </LabSlotsProvider>,
    );
    expect(slot.querySelector('[aria-label="Practice progress"]')).not.toBeNull();
    expect(
      document.querySelector('.auth-practice-main [aria-label="Practice progress"]'),
    ).toBeNull();
    slot.remove();
  });

  it('gives every article a unique name and logs no React key warnings', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { unmount } = render(<Harness initial={solvedUpTo(item, 'twist')} />);
    const names = screen.getAllByRole('article').map((node) => node.getAttribute('aria-label'));
    expect(new Set(names).size).toBe(names.length);
    unmount();
    render(
      <Harness
        initial={{
          rules: 'GET /books: anyone\nGET /books: anyone',
          accessRuns: JSON.stringify([
            {
              user: 'Maya',
              session: 'valid',
              resource: 'GET /books',
              owner: '',
              outcome: 'allowed',
            },
            {
              user: 'Maya',
              session: 'valid',
              resource: 'GET /books',
              owner: '',
              outcome: 'allowed',
            },
          ]),
        }}
      />,
    );
    stage('Access');
    expect(error).not.toHaveBeenCalled();
  });
});

describe('Auth Flow Simulator own project', () => {
  it('has a rail of 8 stages, opening on the first', () => {
    render(<Harness />);
    const rail = screen.getByRole('list', { name: 'Auth stages' });
    expect(within(rail).getAllByRole('button')).toHaveLength(8);
    expect(activeStage().textContent).toContain(AUTH_STAGES[0]!.label);
    expect(screen.getByRole('complementary', { name: 'Auth checks' })).toBeTruthy();
  });

  it('each editor saves its field and result === authResult(saved)', () => {
    render(<Harness />);
    const editors: [string, string, string][] = [
      ['Data', 'App and purpose', 'app'],
      ['Data', 'Personal data I will collect, and why', 'collect'],
      ['Data', 'Personal data I will NOT collect', 'exclude'],
      ['Provider', 'Provider', 'provider'],
      ['Sign-up', 'Sign-up', 'signup'],
      ['Login', 'Login', 'login'],
      ['Session', 'When the session is valid', 'sessionValid'],
      ['Session', 'When it has expired or is invalid', 'sessionExpired'],
      ['Access', 'Access rules', 'rules'],
      ['Reset', 'Reset', 'reset'],
    ];
    for (const [stageLabel, label, field] of editors) {
      stage(stageLabel);
      const box = screen.getByRole('textbox', { name: label });
      expect(box.className).toContain('own-flow-area');
      const value = field === 'rules' ? 'GET /lists/:listId: owner only' : `${label} line`;
      fireEvent.change(box, { target: { value } });
      expect(saved[field]).toBe(value);
      expect(saved.result).toBe(authResult(saved));
    }
    stage('Sign-up');
    expect(screen.getByRole('textbox', { name: 'Sign-up' }).getAttribute('placeholder')).toBe(
      AUTH_STAGES.find((s) => s.id === 'signup')!.help,
    );
  });

  it('parses the rules and shows the first bad rule', () => {
    render(
      <Harness initial={{ rules: 'GET /lists/:listId: owner only\nGET /admin: role admin' }} />,
    );
    stage('Access');
    expect(screen.getByRole('textbox', { name: 'Access rules' }).getAttribute('placeholder')).toBe(
      'GET /lists/:listId: owner only',
    );
    const table = screen.getByRole('table', { name: 'Parsed access rules' });
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(within(table).getByText('GET /lists/:listId')).toBeTruthy();
    expect(within(table).getByText('role admin')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.change(screen.getByRole('textbox', { name: 'Access rules' }), {
      target: { value: 'GET /lists/:listId: owner only\nlists are private' },
    });
    expect(screen.getByRole('alert').textContent).toBe('Bad rule: lists are private');
    expect(within(table).getAllByRole('row')).toHaveLength(2);
  });

  it('a quick fill makes a whole request from blank fields', () => {
    render(<Harness initial={{ rules: 'GET /books: anyone\nGET /lists/:listId: owner only' }} />);
    stage('Access');
    const send = screen.getByRole('button', { name: 'Send' });
    fireEvent.click(screen.getByRole('button', { name: 'Signed out' }));
    expect(screen.getByRole('textbox', { name: 'Who' })).toHaveProperty('value', '');
    expect(screen.getByRole('textbox', { name: 'Resource' })).toHaveProperty(
      'value',
      'GET /lists/42',
    );
    expect(send).toHaveProperty('disabled', false);

    fireEvent.click(screen.getByRole('button', { name: 'Own item' }));
    expect(screen.getByRole('textbox', { name: 'Who' })).toHaveProperty('value', 'Maya');
    expect(screen.getByRole('combobox', { name: 'Session' })).toHaveProperty('value', 'valid');
    expect(screen.getByRole('textbox', { name: 'Owner' })).toHaveProperty('value', 'Maya');
    fireEvent.click(send);
    expect(testRuns(saved.accessRuns).at(-1)).toMatchObject({
      resource: 'GET /lists/42',
      outcome: 'allowed',
    });
  });

  it('the tester decides, saves each run and result, and logs newest first', () => {
    render(<Harness initial={{ rules: 'GET /lists/:listId: owner only\nGET /books: anyone' }} />);
    stage('Access');
    const send = () => fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    const lastRun = () => testRuns(saved.accessRuns).at(-1)!;
    expect(screen.getByRole('button', { name: 'Send' })).toHaveProperty('disabled', true);
    expect(screen.getByRole('textbox', { name: 'Who' })).toHaveProperty('value', 'Maya');
    fireEvent.change(screen.getByRole('textbox', { name: 'Resource' }), {
      target: { value: 'GET /lists/7' },
    });

    click(screen.getByRole('group', { name: 'Quick fill requests' }), 'Own item');
    send();
    expect(lastRun()).toEqual({
      user: 'Maya',
      session: 'valid',
      resource: 'GET /lists/7',
      owner: 'Maya',
      outcome: 'allowed',
    });
    expect(saved.result).toBe(authResult(saved));
    expect(screen.getByText('Allowed', { selector: '.tag.ok' })).toBeTruthy();
    expect(
      screen.getByText('Maya is signed in and owns this item, so authorisation allows it.'),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: "Someone else's item" }));
    expect(screen.getByRole('textbox', { name: 'Owner' })).not.toHaveProperty('value', 'Maya');
    send();
    expect(lastRun().outcome).toBe('denied');
    expect(screen.getByText('Denied', { selector: '.tag.er' })).toBeTruthy();
    expect(saved.result).toBe(authResult(saved));

    fireEvent.click(screen.getByRole('button', { name: 'Expired session' }));
    send();
    expect(lastRun()).toMatchObject({ session: 'expired', outcome: 'sign-in' });
    expect(screen.getByText('Sign in first', { selector: '.tag.wa' })).toBeTruthy();
    expect(saved.result).toBe(authResult(saved));

    fireEvent.change(screen.getByRole('textbox', { name: 'Resource' }), {
      target: { value: 'GET /nothing' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: 'Session' }), {
      target: { value: 'valid' },
    });
    send();
    expect(lastRun()).toMatchObject({ resource: 'GET /nothing', outcome: 'denied' });
    expect(saved.result).toBe(authResult(saved));

    fireEvent.change(screen.getByRole('textbox', { name: 'Resource' }), {
      target: { value: 'GET /lists/7' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Signed out' }));
    send();
    expect(lastRun()).toMatchObject({ user: '', session: 'none', outcome: 'sign-in' });
    expect(saved.result).toBe(authResult(saved));

    expect(testRuns(saved.accessRuns)).toHaveLength(5);
    const lines = within(screen.getByLabelText('Run log')).getAllByText(/→/);
    expect(lines.map((line) => line.textContent)).toEqual([
      'Nobody · No session · GET /lists/7 → Sign in first',
      'Maya · Valid session · GET /nothing → Denied',
      'Maya · Expired session · GET /lists/7 → Sign in first',
      'Maya · Valid session · GET /lists/7 → Denied',
      'Maya · Valid session · GET /lists/7 → Allowed',
    ]);
    expect(
      screen.getByText(
        'A local simulation of your rules: no account, session or request is created.',
      ),
    ).toBeTruthy();
  });

  it('confirm checkboxes save checks as a JSON array of ids', () => {
    render(<Harness />);
    stage('Confirm');
    const box = (id: string) =>
      screen.getByRole('checkbox', {
        name: AUTH_CHECK_ITEMS.find(([checkId]) => checkId === id)![1],
      });
    fireEvent.click(box('isolation'));
    expect(saved.checks).toBe('["isolation"]');
    fireEvent.click(box('provider'));
    expect(saved.checks).toBe('["provider","isolation"]');
    expect(box('provider')).toHaveProperty('checked', true);
    expect(saved.result).toBe(authResult(saved));
    fireEvent.click(box('isolation'));
    expect(saved.checks).toBe('["provider"]');
    expect(box('isolation')).toHaveProperty('checked', false);
    expect(saved.result).toBe(authResult(saved));
  });

  it('the walk-through buttons save flow and switch stage', () => {
    render(<Harness />);
    const walks: [string, string][] = [
      ['Sign up', 'Sign-up'],
      ['Login', 'Login'],
      ['Reset', 'Reset'],
    ];
    for (const [flow, stageLabel] of walks) {
      stage('Confirm');
      fireEvent.click(screen.getByRole('button', { name: `Walk through: ${flow}` }));
      expect(saved.flow).toBe(flow);
      expect(saved.result).toBe(authResult(saved));
      expect(activeStage().textContent).toContain(stageLabel);
      expect(screen.getByRole('textbox', { name: stageLabel })).toBeTruthy();
    }
  });

  it('an old save opens on confirm with its ticks and no warnings', () => {
    const { container } = render(
      <Harness initial={{ flow: 'Login', checks: '["provider","isolation"]' }} />,
    );
    expect(activeStage().textContent).toContain('Confirm');
    const ticked = AUTH_CHECK_ITEMS.map(
      ([, label]) => (screen.getByRole('checkbox', { name: label }) as HTMLInputElement).checked,
    );
    expect(ticked).toEqual([true, false, false, true]);
    expect(container.querySelectorAll('.warn')).toHaveLength(0);
    expect(saved.result).toBeUndefined();
  });

  it('a fake key in provider shows OwnStageFlow’s warning', () => {
    render(<Harness initial={{ provider: ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-') }} />);
    stage('Confirm');
    expect(screen.getAllByText(/looks like an API key/).length).toBeGreaterThan(0);
  });

  it('the sheet shows each stage and its sections switch stages', () => {
    render(
      <Harness
        initial={{
          app: 'StoryShelf: private reading lists\nmore',
          sessionValid: 'She stays signed in',
          rules: 'GET /books: anyone\nGET /lists/:listId: owner only',
          checks: '["session"]',
        }}
      />,
    );
    const sheet = screen.getByLabelText('Auth plan sheet');
    expect(
      within(sheet).getByText('Auth plan', { selector: '.own-flow-sheet-title strong' }),
    ).toBeTruthy();
    const section = (label: string) =>
      within(sheet).getByRole('button', { name: new RegExp(`^${label}`) });
    expect(within(sheet).getAllByRole('button')).toHaveLength(8);
    expect(has(section('Data'), 'StoryShelf: private reading lists')).toBe(true);
    expect(has(section('Data'), 'more')).toBe(false);
    expect(section('Data').getAttribute('aria-current')).toBe('true');
    expect(within(section('Provider')).getByText('Not written yet').className).toBe(
      'own-flow-sheet-empty',
    );
    expect(has(section('Access'), '2 rules · 0 test runs')).toBe(true);
    expect(has(section('Confirm'), '1 of 4 ticked')).toBe(true);
    fireEvent.click(section('Session'));
    expect(screen.getByRole('textbox', { name: 'When the session is valid' })).toBeTruthy();
    expect(section('Session').getAttribute('aria-current')).toBe('true');
    expect(section('Session').className).toContain(' on');
    expect(section('Data').getAttribute('aria-current')).toBeNull();
    expect(activeStage().textContent).toContain('Session');
  });
});
