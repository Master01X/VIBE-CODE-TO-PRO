// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ApiBuilder, apiPracticeProgress } from './ApiBuilder.js';
import {
  API_CASES,
  API_OWN_FIELDS,
  VALIDATION_VERDICTS,
  REQUEST_VERDICTS,
  type ApiCase,
} from './api-cases.js';
import { apiResult } from './api-own-checks.js';
import { CASE_FIELDS } from './lab-engine.js';
import { keepsField, labFor } from './spec-pack-labs.js';

let saved: Record<string, string> = {};
const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <ApiBuilder
      projectName="Study Timer"
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

afterEach(() => {
  cleanup();
  saved = {};
});

const item = API_CASES[0]!;
const answers = (rows: readonly { id: string; verdict: string }[]) =>
  JSON.stringify(Object.fromEntries(rows.map((row) => [row.id, row.verdict])));

const solvedUpTo = (c: ApiCase, upTo: 'validation' | 'requests' | 'responses' | 'twist') => {
  const session: Record<string, string> = {
    labMode: 'practice',
    labCase: c.id,
    practiceEndpoint: String(c.endpointAnswer),
    practiceEndpointChecked: 'true',
  };
  if (upTo === 'validation') return session;
  Object.assign(session, {
    practiceValidation: answers(c.validation),
    practiceValidationChecked: 'true',
  });
  if (upTo === 'requests') return session;
  Object.assign(session, {
    practiceRequests: answers(c.requests),
    practiceRequestsChecked: 'true',
  });
  if (upTo === 'responses') return session;
  Object.assign(session, {
    practiceResponses: answers(c.responses),
    practiceResponsesChecked: 'true',
    [CASE_FIELDS.twist]: c.id,
  });
  return session;
};

const stage = (label: RegExp) =>
  fireEvent.click(
    within(screen.getByRole('list', { name: 'API stages' })).getByRole('button', {
      name: label,
    }),
  );

describe('API Builder lab', () => {
  it('uses the case-file lab and keeps own fields only', () => {
    const lab = labFor('api-builder')!;
    expect(lab.format).toBe('case-file');
    expect(lab.cases).toBe(API_CASES);
    for (const field of API_OWN_FIELDS) expect(keepsField(lab, field)).toBe(true);
    for (const field of [
      'practiceEndpoint',
      'practiceValidation',
      'practiceRequests',
      'practiceResponses',
      'practiceTwist',
      'practiceResult',
    ])
      expect(keepsField(lab, field)).toBe(false);
  });

  it('saves the mode toggle and practice has no rail', () => {
    render(<Harness />);
    expect(screen.getByRole('list', { name: 'API stages' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
    expect(screen.queryByRole('list', { name: 'API stages' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Practice cases' }).className).toBe('bt sm pr');
    expect(screen.getByRole('button', { name: 'Own project' }).className).toBe('bt sm');
  });
});

describe('API Builder practice', () => {
  it('reveals endpoint answers only after right or three checks', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    const wrong = (item.endpointAnswer + 1) % item.endpoints.length;
    fireEvent.click(screen.getByRole('radio', { name: item.endpoints[wrong]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check endpoint' }));
    fireEvent.click(screen.getByRole('button', { name: 'Check endpoint' }));
    expect(screen.queryByText(item.endpointWhy)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check endpoint' }));
    expect(screen.getByText(item.endpointWhy)).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Judge the validation rules' })).toBeNull();
  });

  it('opens later steps only after earlier steps are right', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    fireEvent.click(screen.getByRole('radio', { name: item.endpoints[item.endpointAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check endpoint' }));
    expect(screen.getByText('✓ Endpoint chosen')).toBeTruthy();

    for (const row of item.validation) {
      const article = screen.getByRole('article', { name: row.text });
      const right = VALIDATION_VERDICTS.find((choice) => choice.id === row.verdict)!;
      fireEvent.click(within(article).getByRole('button', { name: right.label }));
    }
    expect(screen.queryByRole('region', { name: 'Predict each status' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check rules' }));
    expect(screen.getByText('✓ Rules judged')).toBeTruthy();
  });

  it('shows a request response only after that row is right and the step is checked', () => {
    render(<Harness initial={solvedUpTo(item, 'requests')} />);
    const row = item.requests[0]!;
    const article = screen.getByRole('article', { name: `Request 1: ${row.method} ${row.path}` });
    expect(within(article).queryByLabelText('Response')).toBeNull();
    const right = REQUEST_VERDICTS.find((choice) => choice.id === row.verdict)!;
    fireEvent.click(within(article).getByRole('button', { name: right.label }));
    expect(within(article).queryByLabelText('Response')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check statuses' }));
    expect(within(article).queryByLabelText('Response')).not.toBeNull();
  });

  it('sets, keeps and clears the twist marker correctly', () => {
    render(<Harness initial={solvedUpTo(item, 'twist')} />);
    expect(screen.getByRole('region', { name: 'Twist' })).toBeTruthy();
    const twist = within(screen.getByRole('region', { name: 'Twist' }));
    const wrong = (item.twistAnswer + 1) % item.twistOptions.length;
    fireEvent.click(twist.getByRole('radio', { name: item.twistOptions[wrong]! }));
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    fireEvent.click(twist.getByRole('button', { name: 'Check ruling' }));
    expect(twist.getByText('Look again…')).toBeTruthy();

    const firstValidation = item.validation[0]!;
    const article = screen.getByRole('article', { name: firstValidation.text });
    const other = VALIDATION_VERDICTS.find((choice) => choice.id !== firstValidation.verdict)!;
    fireEvent.click(within(article).getByRole('button', { name: other.label }));
    expect(saved[CASE_FIELDS.twist]).toBe('');
  });

  it('uses tiered hints and Start over clears only practice fields', () => {
    const tierOne = API_CASES.find((c) => c.tier === 1 && c.hints?.validation)!;
    const tierTwo = API_CASES.find((c) => c.tier === 2 && c.hints?.validation)!;
    const tierThree = API_CASES.find((c) => c.tier === 3 && c.hints?.v2)!;
    const { unmount } = render(<Harness initial={solvedUpTo(tierTwo, 'validation')} />);
    const step = () => within(screen.getByRole('region', { name: 'Judge the validation rules' }));
    expect(step().queryByText(`Hint: ${tierTwo.hints!.validation!}`)).toBeNull();
    fireEvent.click(step().getAllByRole('button', { name: 'Hint' })[0]!);
    expect(step().getByText(`Hint: ${tierTwo.hints!.validation!}`)).toBeTruthy();
    expect(saved.practiceHints).toBe(JSON.stringify(['validation']));
    unmount();
    const three = render(<Harness initial={solvedUpTo(tierThree, 'validation')} />);
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    expect(screen.queryByText(/^Hint:/)).toBeNull();
    three.unmount();
    render(
      <Harness
        initial={{
          ...solvedUpTo(tierOne, 'validation'),
          screen: 'Kept own work',
          practiceAttempts: 'x',
          practiceHints: 'nope',
          practiceStepTries: JSON.stringify({ endpoint: 2 }),
        }}
      />,
    );
    expect(screen.getByText(`Hint: ${tierOne.hints!.validation!}`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.screen).toBe('Kept own work');
    expect(saved.practiceEndpoint).toBe('');
    expect(saved.practiceHints).toBe('');
    expect(saved.practiceStepTries).toBe('');
    expect(saved[CASE_FIELDS.twist]).toBe('');
  });

  it('reveals statuses only after that step is checked three times, not after other steps', () => {
    const base = solvedUpTo(item, 'requests');
    const row = item.requests[0]!;
    const wrong = REQUEST_VERDICTS.find((choice) => choice.id !== row.verdict)!.id;
    const wrongAll = JSON.stringify(Object.fromEntries(item.requests.map((r) => [r.id, wrong])));
    const checked = { ...base, practiceRequests: wrongAll, practiceRequestsChecked: 'true' };
    const article = () =>
      screen.getByRole('article', { name: `Request 1: ${row.method} ${row.path}` });
    const { unmount } = render(
      <Harness
        initial={{
          ...checked,
          practiceStepTries: JSON.stringify({ endpoint: 3, validation: 3, requests: 2 }),
        }}
      />,
    );
    expect(within(article()).queryByLabelText('Response')).toBeNull();
    expect(within(article()).queryByText((text) => text.includes(row.why))).toBeNull();
    unmount();
    render(
      <Harness initial={{ ...checked, practiceStepTries: JSON.stringify({ requests: 3 }) }} />,
    );
    expect(within(article()).queryByLabelText('Response')).not.toBeNull();
    expect(within(article()).getByText((text) => text.includes(row.why))).toBeTruthy();
  });

  it('shows the twist only when the lab has set it for this case', () => {
    const solved = solvedUpTo(item, 'twist');
    const { unmount } = render(<Harness initial={{ ...solved, [CASE_FIELDS.twist]: '' }} />);
    expect(screen.queryByRole('region', { name: 'Twist' })).toBeNull();
    unmount();
    render(<Harness initial={{ ...solved, [CASE_FIELDS.twist]: 'another-case' }} />);
    expect(screen.queryByRole('region', { name: 'Twist' })).toBeNull();
  });

  it('debriefs a closed case and exports the practice summary', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          [CASE_FIELDS.log]: JSON.stringify([
            { caseId: item.id, tier: item.tier, score: 80, at: '2026-12-11T00:00:00.000Z' },
          ]),
        }}
      />,
    );
    expect(screen.getByRole('region', { name: 'Case debrief' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Check endpoint' })).toBeNull();
  });

  it('bad saved JSON is safe', () => {
    expect(
      apiPracticeProgress({ practiceValidation: '{bad', practiceRequests: 'null' }, item)
        .validationCount,
    ).toBe(0);
  });
});

describe('API Builder own project', () => {
  it('renders eight stages and keeps old saves usable', () => {
    render(
      <Harness
        initial={{
          method: 'POST',
          route: '/habits',
          body: '{}',
          status: '201',
          message: 'Created',
        }}
      />,
    );
    expect(
      screen.getAllByRole('button', {
        name: /Endpoint|Fields|Trace|Responses|Test|Never include|Settings|Check/,
      }).length,
    ).toBeGreaterThanOrEqual(8);
    stage(/Test/);
    expect(screen.getByLabelText('Body')).toHaveProperty('value', '{}');
  });

  it('tests valid, broken JSON and wrong path', () => {
    render(
      <Harness
        initial={{
          method: 'POST',
          route: '/api/check-ins',
          fields: 'habitName: string, required, 1-60 chars\nminutes: integer, required, 1-1440',
        }}
      />,
    );
    stage(/Test/);
    fireEvent.click(screen.getByRole('button', { name: 'Valid example' }));
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(saved.status).toBe('201');
    expect(saved.runs).toBeTruthy();
    expect(saved.result).toBe(apiResult(saved));

    fireEvent.click(screen.getByRole('button', { name: 'Broken JSON' }));
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(saved.status).toBe('400');

    fireEvent.click(screen.getByRole('button', { name: 'Wrong path' }));
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(saved.status).toBe('404');
  });

  it('a body quick fill after Wrong path aims at the endpoint again', () => {
    render(
      <Harness
        initial={{
          method: 'POST',
          route: '/api/check-ins',
          fields: 'habitName: string, required, 1-60 chars',
        }}
      />,
    );
    stage(/Test/);
    fireEvent.click(screen.getByRole('button', { name: 'Wrong path' }));
    expect(screen.getByLabelText('Tester path')).toHaveProperty('value', '/api/check-ins-typo');
    fireEvent.click(screen.getByRole('button', { name: 'Missing field' }));
    expect(screen.getByLabelText('Tester path')).toHaveProperty('value', '/api/check-ins');
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(saved.status).toBe('400');
  });

  it('lists run history newest first and switches sheet stages', () => {
    render(
      <Harness
        initial={{
          method: 'POST',
          route: '/api/check-ins',
          fields: 'habitName: string, required, 1-60 chars',
        }}
      />,
    );
    stage(/Test/);
    fireEvent.click(screen.getByRole('button', { name: 'Valid example' }));
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    fireEvent.click(screen.getByRole('button', { name: 'Broken JSON' }));
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    const log = screen.getByLabelText('Run log');
    const lines = within(log).getAllByText(/→/);
    expect(lines[0]!.textContent).toMatch(/400$/);
    const sheet = screen.getByLabelText('API plan sheet');
    expect(within(sheet).getByRole('button', { name: /^Check/ }).textContent).toMatch(
      /\d+ of \d+ checks met$/,
    );
    fireEvent.click(within(sheet).getByRole('button', { name: /Fields/ }));
    expect(screen.getByLabelText('Fields')).toBeTruthy();
  });
});
