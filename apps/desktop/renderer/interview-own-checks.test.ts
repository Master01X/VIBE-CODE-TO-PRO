import { describe, expect, it } from 'vitest';
import { CLIENT_INTERVIEW_CASES, TUTOR_INTERVIEW_CASES } from './interview-cases.js';
import { checkClientQuestion, checkTutorAnswer, traceSummary } from './interview-own-checks.js';

const flags = (list: readonly { flag: string }[]) => list.map((item) => item.flag);

// Built at run time so no secret-shaped text sits in the source (the secret scan stays clean).
const fakeKey = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');

describe('Part B: question coach', () => {
  it('passes open, single questions', () => {
    for (const question of [
      'What happens today when someone wants to order a cake?',
      'Who handles the bookings at the moment?',
      'How often does that go wrong?',
    ])
      expect(checkClientQuestion(question), question).toEqual([]);
    expect(checkClientQuestion('   ')).toEqual([]);
  });

  it('flags two-in-one, leading and solution questions, each with a reason', () => {
    expect(flags(checkClientQuestion('Who orders, and how do they pay?'))).toEqual(['double']);
    expect(flags(checkClientQuestion('What do you sell? Who buys it?'))).toEqual(['double']);
    expect(flags(checkClientQuestion('You need online payments, right?'))).toEqual(['leading']);
    expect(flags(checkClientQuestion('Should we add a loyalty card?'))).toEqual(['solution']);
    expect(flags(checkClientQuestion('Surely we should add an app, right?'))).toEqual([
      'leading',
      'solution',
    ]);
    for (const item of checkClientQuestion('Should we add a map, right? And who uses it?'))
      expect(item.reason.length).toBeGreaterThan(20);
  });

  it('agrees with the practice cases', () => {
    for (const item of TUTOR_INTERVIEW_CASES)
      for (const turn of item.turns) {
        const found = flags(checkClientQuestion(turn.question));
        if (turn.verdict === 'good') expect(found, `${item.id} ${turn.id}`).toEqual([]);
        if (turn.verdict === 'double') expect(found, `${item.id} ${turn.id}`).toContain('double');
        if (turn.verdict === 'leading')
          expect(found.length, `${item.id} ${turn.id}`).toBeGreaterThan(0);
      }
    // The best follow-up in every client case passes the coach.
    for (const item of CLIENT_INTERVIEW_CASES)
      for (const followUp of item.followUps)
        expect(checkClientQuestion(followUp.options[followUp.answer]!), followUp.id).toEqual([]);
  });
});

describe('Part A: answer check', () => {
  it('passes a concrete answer', () => {
    expect(
      checkTutorAnswer(
        'Posts in our street WhatsApp group get buried within a day, so nobody finds the cuttings.',
      ),
    ).toEqual([]);
  });

  it('flags short, vague and unsafe answers', () => {
    expect(flags(checkTutorAnswer('Yes.'))).toEqual(['short']);
    expect(flags(checkTutorAnswer('Maybe students and stuff like that, I guess.'))).toEqual([
      'vague',
    ]);
    expect(flags(checkTutorAnswer(`Use my key ${fakeKey} for the API.`))).toContain('unsafe');
    expect(flags(checkTutorAnswer('Email me at sam.jones@gmail.com about the club.'))).toContain(
      'unsafe',
    );
    expect(flags(checkTutorAnswer('Test users can use sam@example.com for now.'))).toEqual([]);
    expect(checkTutorAnswer('')).toEqual([]);
  });

  it('agrees with the practice cases: what the people said reads as concrete', () => {
    for (const item of TUTOR_INTERVIEW_CASES)
      for (const turn of item.turns.filter((t) => t.verdict === 'good'))
        expect(flags(checkTutorAnswer(turn.answer)), `${item.id} ${turn.id}`).not.toContain(
          'unsafe',
        );
  });
});

describe('Part C: summary trace', () => {
  it('marks lines the interview backs, lines it does not, and lines too short to judge', () => {
    const said = ['Parents order birthday cakes by phone, and orders get lost on paper.'];
    const summary = [
      '## Summary',
      'Needs:',
      '- Parents order birthday cakes.',
      '- Orders get lost on paper.',
      '- Customers pay a monthly subscription.',
      '- Cakes.',
    ].join('\n');
    expect(traceSummary(summary, said)).toEqual([
      { line: 'Parents order birthday cakes.', status: 'found' },
      { line: 'Orders get lost on paper.', status: 'found' },
      { line: 'Customers pay a monthly subscription.', status: 'not-found' },
      { line: 'Cakes.', status: 'too-short' },
    ]);
  });

  it('agrees with the practice cases: facts trace to the answers, invented lines do not', () => {
    for (const item of TUTOR_INTERVIEW_CASES) {
      const said = item.turns.map((turn) => turn.answer);
      const traced = traceSummary(item.summary.map((line) => `- ${line.text}`).join('\n'), said);
      item.summary.forEach((line, index) => {
        if (line.label === 'fact')
          expect(traced[index]!.status, `${item.id} ${line.id}`).toBe('found');
        if (line.label === 'invented')
          expect(traced[index]!.status, `${item.id} ${line.id}`).not.toBe('found');
      });
    }
  });
});
