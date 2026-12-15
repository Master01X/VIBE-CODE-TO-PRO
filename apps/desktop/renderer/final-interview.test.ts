// @vitest-environment jsdom
import { existsSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PublicRubricSchema, type Score } from '@learn-to-vibe-code/shared';
import { FINAL_INTERVIEW } from './final-interview-rounds.js';
import {
  answersIn,
  interviewPractice,
  interviewAccess,
  isReadyForWork,
  loadFinalInterview,
  markRound,
  readRoundResult,
  roundRubric,
  saveFinalInterview,
  wantsQuestionAgain,
} from './final-interview.js';

const rounds = FINAL_INTERVIEW.flatMap(({ round }) => (round ? [round] : []));
const project = rounds.find(({ id }) => id === 'project')!;
const broken = rounds.find(({ id }) => id === 'broken')!;
const answers = [
  { question: 'Who is it for?', answer: 'It is for my aunt, who forgets her orders.' },
  { question: 'Which parts did AI make?', answer: 'The AI wrote the list and I tested saving.' },
];

/** The same points for every skill, with one quote, unless a skill says otherwise. */
const score = (
  points: number,
  evidence: string,
  other: Record<string, { readonly score?: number; readonly evidence?: string }> = {},
): Score => ({
  overallScore: points,
  dimensions: project.skills.map(({ id }) => ({
    dimensionId: id,
    score: points,
    evidence,
    ...other[id],
  })),
  strengths: ['Clear.'],
  gaps: ['Say more.'],
  nextAction: 'Name one check.',
  verdict: points >= 70 ? 'pass' : 'revise',
});
const read = (given: Score) => readRoundResult(project, answers, given, new Date(0));

describe('the interview rounds', () => {
  it('have three sets of questions, a valid rubric and real lessons', () => {
    for (const round of rounds) {
      expect(round.sets).toHaveLength(3);
      expect(new Set(round.sets.map((set) => answersIn(set)))).toEqual(new Set([8]));
      expect(() => PublicRubricSchema.parse(roundRubric(round))).not.toThrow();
      expect(round.skills.some(({ mustHave }) => mustHave)).toBe(true);
      for (const { lessonId } of round.skills) {
        const [, week, day] = /^week-(\d+)-day-(\d+)$/.exec(lessonId)!;
        const path = `packages/content/lessons/week-${week!.padStart(2, '0')}/day-${day}.md`;
        expect(existsSync(path), path).toBe(true);
      }
    }
  });

  it('ask the written questions word for word, with one follow-up after each', () => {
    const set = broken.sets[0]!;
    const practice = interviewPractice(broken, set);
    expect(practice.opening).toBe(`${set.situation} ${set.questions[0]!.ask}`);
    const said = Array.from({ length: 8 }, (_, index) => practice.scripted!(index + 1));
    expect(said.filter((line) => line === null)).toHaveLength(4);
    expect(said[1]).toBe(`Thank you. ${set.questions[1]!.ask}`);
    expect(said[5]).toBe(`Thank you. ${set.questions[3]!.ask}`);
    expect(said[7]).toContain('last question');
    // The follow-up belongs to the question that was just answered.
    expect(practice.reference(3, false)).toContain(set.questions[1]!.ask);
    expect(practice.reference(7, false)).toContain(set.questions[3]!.aim);
  });

  it('say the question again instead of taking that for an answer', () => {
    for (const said of [
      'Can you repeat that?',
      'Sorry, could you please say that again?',
      'I didn’t catch that.',
      'What was the question?',
      'Um.',
      'Okay, so',
    ])
      expect(wantsQuestionAgain(said), said).toBe(true);
    for (const said of [
      'I don’t know.',
      'Yes.',
      'I would repeat that test.',
      'Nothing.',
      'So I ask the customer to say it again and write it down.',
    ])
      expect(wantsQuestionAgain(said), said).toBe(false);
  });
});

describe('marking', () => {
  const quote = 'I tested saving';

  it('passes when every skill is shown in the learner’s own words', () => {
    const result = read(score(85, `Learner: ${quote}`));
    expect(result.passed).toBe(true);
    expect(result.skills[0]).toEqual({ skillId: 'problem', level: 'shown', quote });
  });

  it('does not count what the interviewer said', () => {
    const result = read(score(85, quote, { ownership: { evidence: 'Which parts did AI make?' } }));
    expect(result.passed).toBe(false);
    expect(result.skills.find(({ skillId }) => skillId === 'ownership')).toEqual({
      skillId: 'ownership',
      level: 'partly',
      quote: '',
    });
  });

  it('lets a good total hide neither a must-have nor a missing skill', () => {
    expect(read(score(90, quote, { limits: { score: 60 } })).passed).toBe(false);
    expect(read(score(90, quote, { choices: { score: 20 } })).passed).toBe(false);
    expect(read(score(90, quote, { choices: { score: 60 } })).passed).toBe(true);
  });

  it('tells the learner why a round could not be marked', async () => {
    const pending = vi.fn(async ({ payload }: { payload: { requestId: string } }) => ({
      schemaVersion: 4 as const,
      payload: { status: 'pending', requestId: payload.requestId, reason: 'missing_key' },
    }));
    const mark = (submitForScore: unknown) =>
      markRound({ submitForScore } as never, project, project.sets[0]!, answers);
    await expect(mark(pending)).rejects.toThrow(/key/i);
    await expect(mark(() => Promise.reject(new Error('secret detail')))).rejects.toThrow(
      'Scoring failed',
    );
    const { submission } = pending.mock.calls[0]![0].payload as unknown as { submission: string };
    expect(submission).toContain('Learner: It is for my aunt');
    expect(submission).not.toContain(project.sets[0]!.questions[0]!.aim);
  });
});

describe('when it opens', () => {
  it('needs every required lesson and every weekly test', () => {
    const catalog = [{ id: 'week-1-day-1' }, { id: 'week-6-day-5-optional' }] as never;
    const lessons = [{ lessonId: 'week-1-day-1', passed: true }] as never;
    const tests = Object.fromEntries(
      Array.from({ length: 22 }, (_, index) => [index + 1, { score: 100 }]),
    );
    expect(interviewAccess(catalog, lessons, tests).open).toBe(true);
    expect(interviewAccess(catalog, [], {})).toEqual({
      open: false,
      lessons: { passed: 0, total: 1 },
      tests: { passed: 0, total: 22 },
    });
    expect(interviewAccess(catalog, [], tests).open).toBe(false);
    expect(interviewAccess(catalog, lessons, { ...tests, 22: { score: 0 } }).open).toBe(false);
    expect(interviewAccess([], [], tests).open).toBe(false);
  });
});

describe('what is kept', () => {
  beforeEach(() => window.localStorage.clear());

  it('survives a restart and broken storage', () => {
    const state = {
      rounds: { project: { attempts: 1, result: read(score(85, 'I tested saving')) } },
      waiting: null,
    };
    expect(saveFinalInterview(state)).toBe(true);
    expect(loadFinalInterview()).toEqual(state);
    window.localStorage.setItem('learn-to-vibe-code:final-interview:v1', '{oops');
    expect(loadFinalInterview()).toEqual({ rounds: {}, waiting: null });
  });

  it('gives no badge while rounds are still to be written', () => {
    const result = read(score(85, 'I tested saving'));
    const all = Object.fromEntries(rounds.map(({ id }) => [id, { attempts: 1, result }]));
    expect(isReadyForWork({ rounds: all, waiting: null })).toBe(
      FINAL_INTERVIEW.every(({ round }) => round !== null),
    );
  });
});
