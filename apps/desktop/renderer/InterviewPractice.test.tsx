// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TutorInterviewPractice } from './TutorInterviewPractice.js';
import { ClientInterviewPractice } from './ClientInterviewPractice.js';
import {
  CLIENT_INTERVIEW_CASES,
  QUESTION_VERDICTS,
  REQUIREMENT_VERDICTS,
  SUMMARY_LABELS,
  TUTOR_INTERVIEW_CASES,
} from './interview-cases.js';

let tutorSaved: Record<string, string> = {};
let clientSaved: Record<string, string> = {};

const TutorHarness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState(initial);
  tutorSaved = session;
  return (
    <TutorInterviewPractice
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const ClientHarness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState(initial);
  clientSaved = session;
  return (
    <ClientInterviewPractice
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

afterEach(() => {
  cleanup();
  tutorSaved = {};
  clientSaved = {};
});

describe('Tutor interview practice', () => {
  it('reveals step 1 at right or three tries and does not open step 2 after three tries', () => {
    const item = TUTOR_INTERVIEW_CASES[0]!;
    const turn = item.turns[0]!;
    render(<TutorHarness initial={{ labMode: 'practice', labCase: item.id }} />);
    const row = screen.getByRole('article', { name: turn.id });
    const wrong = QUESTION_VERDICTS.find((verdict) => verdict.id !== turn.verdict)!;
    for (let tries = 0; tries < 3; tries += 1) {
      fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
      fireEvent.click(screen.getByRole('button', { name: 'Check questions' }));
    }
    expect(within(row).getByText(/Look again/)).toBeTruthy();
    expect(within(row).getByText(turn.why, { exact: false })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Correct the summary' })).toBeNull();
  });

  it('blocks step 2, closes on the twist, and records a local score', () => {
    const item = TUTOR_INTERVIEW_CASES[0]!;
    render(<TutorHarness initial={{ labMode: 'practice', labCase: item.id }} />);
    for (const turn of item.turns) {
      const row = screen.getByRole('article', { name: turn.id });
      const verdict = QUESTION_VERDICTS.find((candidate) => candidate.id === turn.verdict)!;
      fireEvent.click(within(row).getByRole('button', { name: verdict.label }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check questions' }));
    expect(screen.getByRole('region', { name: 'Correct the summary' })).toBeTruthy();
    expect(tutorSaved.practiceFirstChecks).toContain('"questions"');

    for (const line of item.summary) {
      const row = screen.getByRole('article', { name: line.id });
      const label = SUMMARY_LABELS.find((candidate) => candidate.id === line.label)!;
      fireEvent.click(within(row).getByRole('button', { name: label.label }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check summary' }));
    expect(tutorSaved.labTwist).toBe(item.id);
    fireEvent.click(screen.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('region', { name: 'Case debrief' })).toBeTruthy();
    expect(tutorSaved.labCaseLog).toContain(item.id);
    expect(tutorSaved.practiceResult).toContain('Case: closed');
  });

  it('uses tier hints and clear practice fields without clearing own fields', () => {
    const levelTwo = TUTOR_INTERVIEW_CASES.find(
      (item) => item.tier === 2 && item.hints?.questions,
    )!;
    render(
      <TutorHarness
        initial={{
          labMode: 'practice',
          labCase: levelTwo.id,
          conversation: 'own interview',
          result: 'own result',
        }}
      />,
    );
    fireEvent.click(screen.getAllByRole('button', { name: 'Hint' })[0]!);
    expect(screen.getByText(`Hint: ${levelTwo.hints!.questions}`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(tutorSaved.conversation).toBe('own interview');
    expect(tutorSaved.result).toBe('own result');
  });
});

describe('Client interview practice', () => {
  it('blocks requirements until follow-ups are right and closes with a score', () => {
    const item = CLIENT_INTERVIEW_CASES[0]!;
    render(<ClientHarness initial={{ labMode: 'practice', labCase: item.id }} />);

    for (const followUp of item.followUps) {
      const row = screen.getByRole('article', { name: followUp.id });
      fireEvent.click(
        within(row).getByRole('radio', {
          name: followUp.options[followUp.answer]!,
        }),
      );
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check follow-ups' }));
    expect(screen.getByRole('region', { name: 'Judge the requirements' })).toBeTruthy();
    expect(clientSaved.practiceFirstChecks).toContain('"followups"');

    for (const requirement of item.requirements) {
      const row = screen.getByRole('article', { name: requirement.id });
      const verdict = REQUIREMENT_VERDICTS.find(
        (candidate) => candidate.id === requirement.verdict,
      )!;
      fireEvent.click(within(row).getByRole('button', { name: verdict.label }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check requirements' }));
    expect(clientSaved.labTwist).toBe(item.id);

    fireEvent.click(screen.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('region', { name: 'Case debrief' })).toBeTruthy();
    expect(clientSaved.labCaseLog).toContain(item.id);
  });

  it('reveals follow-up answers after three checks and hides why before that', () => {
    const item = CLIENT_INTERVIEW_CASES[0]!;
    const followUp = item.followUps[0]!;
    render(<ClientHarness initial={{ labMode: 'practice', labCase: item.id }} />);
    const row = screen.getByRole('article', { name: followUp.id });
    const wrongIndex = followUp.options.findIndex((_, index) => index !== followUp.answer);
    for (let tries = 0; tries < 3; tries += 1) {
      fireEvent.click(within(row).getByRole('radio', { name: followUp.options[wrongIndex]! }));
      fireEvent.click(screen.getByRole('button', { name: 'Check follow-ups' }));
    }
    expect(within(row).getByText(/Look again/)).toBeTruthy();
    expect(within(row).getByText(followUp.why, { exact: false })).toBeTruthy();
  });
});
