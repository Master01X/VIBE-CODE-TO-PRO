// @vitest-environment jsdom
import { existsSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PublicRubricSchema, type Score } from '@learn-to-vibe-code/shared';
import { CLIENT_QUESTIONS, FINAL_INTERVIEW } from './final-interview-rounds.js';
import { INTERVIEW_CLIENTS } from './final-interview-clients.js';
import { VOICE_CLIENTS } from './voice-clients.js';
import {
  answersIn,
  interviewAnswers,
  interviewPractice,
  interviewAccess,
  isReadyForWork,
  loadFinalInterview,
  markRound,
  readRoundResult,
  roundRubric,
  roundSubmission,
  saveFinalInterview,
  saysNoMoreQuestions,
  wantsQuestionAgain,
} from './final-interview.js';

const rounds = FINAL_INTERVIEW;
const client = rounds.find(({ id }) => id === 'client')!;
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
      expect(new Set(round.sets.map((set) => answersIn(set)))).toEqual(
        new Set([round === client ? 4 : 8]),
      );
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

describe('the round with a client', () => {
  const turn = (role: 'user' | 'assistant', content: string) => ({
    id: content,
    role,
    mode: 'final-interview' as const,
    content,
    createdAt: '2026-12-16T00:00:00.000Z',
  });

  it('has clients the learner never met, who keep six things to themselves', () => {
    const known = new Set(VOICE_CLIENTS.map(({ name }) => name));
    for (const { name, facts, card } of INTERVIEW_CLIENTS) {
      expect(known.has(name)).toBe(false);
      expect(card).toContain(name);
      expect(facts).toHaveLength(6);
      expect(facts.length).toBeLessThan(CLIENT_QUESTIONS);
    }
  });

  it('asks about the client after he has left, however many questions there were', () => {
    const set = client.sets[0]!;
    const practice = interviewPractice(client, set, 5);
    expect(practice.opening).toContain('The client has left');
    expect(practice.opening).toContain(set.questions[0]!.ask);
    expect([6, 7, 8, 9].map((said) => practice.scripted!(said))).toEqual([
      null,
      `Thank you. ${set.questions[1]!.ask}`,
      null,
      expect.stringContaining('last question'),
    ]);
    expect(practice.reference(6, false)).toContain('not the client');
    // The interviewer must not know what the learner missed.
    expect(practice.reference(6, false)).not.toContain(set.client!.facts[0]!.text);
  });

  it('keeps the client, the interviewer and the learner apart for the marking', () => {
    const answers = interviewAnswers(
      [
        turn('assistant', 'I need a website.'),
        turn('user', 'What is a normal day like?'),
        turn('assistant', 'I drive a lot.'),
        turn('assistant', interviewPractice(client, client.sets[0]!, 1).opening),
        turn('user', 'He needs his old customers back.'),
      ],
      1,
    );
    expect(answers).toEqual([
      { client: 'I need a website.', question: '', answer: 'What is a normal day like?' },
      {
        client: 'I drive a lot.',
        question: client.sets[0]!.questions[0]!.ask,
        answer: 'He needs his old customers back.',
      },
    ]);
    const submission = roundSubmission(client.sets[0]!, answers);
    expect(submission).toContain(
      'Client: I need a website.\n\nLearner: What is a normal day like?',
    );
    expect(submission).toContain('Interviewer: What does he need,');
    expect(submission).toContain(INTERVIEW_CLIENTS[0].facts[0].text);
  });

  it('hears that there are no more questions, and not in a question', () => {
    for (const said of [
      'No more questions.',
      'That’s all, thank you.',
      'Okay, that is everything for now.',
      'I have no more questions, thanks.',
      'Thank you, that was my last question.',
    ])
      expect(saysNoMoreQuestions(said), said).toBe(true);
    for (const said of [
      'Is that all you do on a Sunday?',
      'That is interesting. Why?',
      'What was the last one like?',
      'No, tell me about the school.',
    ])
      expect(saysNoMoreQuestions(said), said).toBe(false);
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
    const catalog = [{ id: 'week-1-day-1' }, { id: 'week-7-day-5-optional' }] as never;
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

  it('needs the former optional test lesson, which the course now requires', () => {
    const catalog = [{ id: 'week-1-day-1' }, { id: 'week-6-day-5-optional' }] as never;
    const tests = Object.fromEntries(
      Array.from({ length: 22 }, (_, index) => [index + 1, { score: 100 }]),
    );
    const first = [{ lessonId: 'week-1-day-1', passed: true }] as never;
    expect(interviewAccess(catalog, first, tests)).toMatchObject({
      open: false,
      lessons: { passed: 1, total: 2 },
    });
    const both = [
      { lessonId: 'week-1-day-1', passed: true },
      { lessonId: 'week-6-day-5-optional', passed: true },
    ] as never;
    expect(interviewAccess(catalog, both, tests).open).toBe(true);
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

  it('gives the badge only when all five rounds are passed', () => {
    const result = read(score(85, 'I tested saving'));
    const all = Object.fromEntries(rounds.map(({ id }) => [id, { attempts: 1, result }]));
    expect(rounds).toHaveLength(5);
    expect(isReadyForWork({ rounds: all, waiting: null })).toBe(true);
    const four = Object.fromEntries(Object.entries(all).slice(1));
    expect(isReadyForWork({ rounds: four, waiting: null })).toBe(false);
  });
});
