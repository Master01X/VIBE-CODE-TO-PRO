import { describe, expect, it } from 'vitest';
import {
  CLIENT_INTERVIEW_CASES,
  QUESTION_VERDICTS,
  REQUIREMENT_VERDICTS,
  SUMMARY_LABELS,
  TUTOR_INTERVIEW_CASES,
} from './interview-cases.js';

/** Words of four letters or more, for checking that a fact comes from what was said. */
const words = (text: string): string[] => text.toLowerCase().match(/[a-z’-]{4,}/g) ?? [];

/** Marks of a question that pushes an answer, a solution, or private details. */
const PUSHY = /should we|shall we|right\?|yes\?|isn’t|aren’t|surely|by name|names|numbers/i;

const notSorted = (values: readonly string[]) => values.join() !== [...values].sort().join();

describe('Interview practice cases', () => {
  it.each([
    ['tutor', TUTOR_INTERVIEW_CASES],
    ['client', CLIENT_INTERVIEW_CASES],
  ] as const)('%s bank: two cases per level, unique ids, varied twist answers', (_, bank) => {
    expect(bank.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(bank.map((c) => c.id)).size).toBe(bank.length);
    expect(new Set(bank.map((c) => c.twistAnswer)).size).toBeGreaterThanOrEqual(3);
    for (const item of bank) {
      expect(new Set(item.twistOptions).size, item.id).toBe(item.twistOptions.length);
      expect(item.twistOptions[item.twistAnswer], item.id).toBeDefined();
      expect(item.twistWhy.length, item.id).toBeGreaterThan(20);
      expect(item.twist.length, item.id).toBeGreaterThan(20);
    }
  });

  describe.each(TUTOR_INTERVIEW_CASES.map((c) => [c.id, c] as const))(
    'tutor case %s',
    (_, item) => {
      it('is well formed and gets harder by level', () => {
        expect(item.turns).toHaveLength(item.tier + 3);
        expect(item.summary).toHaveLength(item.tier + 3);
        const verdicts = new Set(QUESTION_VERDICTS.map((v) => v.id));
        const labels = new Set(SUMMARY_LABELS.map((l) => l.id));
        for (const turn of item.turns) {
          expect(verdicts.has(turn.verdict), turn.id).toBe(true);
          expect(turn.question.endsWith('?'), turn.id).toBe(true);
          expect(turn.why.length, turn.id).toBeGreaterThan(8);
        }
        for (const line of item.summary) {
          expect(labels.has(line.label), line.id).toBe(true);
          expect(line.why.length, line.id).toBeGreaterThan(8);
        }
        const used = new Set(item.turns.map((t) => t.verdict));
        expect(used.has('good')).toBe(true);
        expect(used.size).toBeGreaterThanOrEqual(item.tier === 3 ? 5 : 3);
        expect(new Set(item.summary.map((l) => l.label)).size).toBe(SUMMARY_LABELS.length);
        expect(new Set([...item.turns, ...item.summary].map((r) => r.id)).size).toBe(
          item.turns.length + item.summary.length,
        );
      });

      it('is consistent with the transcript', () => {
        const answers = item.turns.map((t) => t.answer.toLowerCase());
        // A fact is something the person said: it shares words with one answer.
        for (const line of item.summary.filter((l) => l.label === 'fact')) {
          const best = Math.max(
            ...answers.map((answer) => words(line.text).filter((w) => answer.includes(w)).length),
          );
          expect(best, line.id).toBeGreaterThanOrEqual(2);
        }
        // A made-up line says why it is made up.
        for (const line of item.summary.filter((l) => l.label === 'invented'))
          expect(line.why, line.id).toMatch(/never|made|nobody|refused|declined|AI’s/i);
        // A two-in-one question loses half its answer, which leaves an open question behind.
        if (item.turns.some((t) => t.verdict === 'double'))
          expect(item.summary.some((l) => l.label === 'open')).toBe(true);
        // An invented detail is corrected; an overstep is declined.
        for (const turn of item.turns.filter((t) => t.verdict === 'invents'))
          expect(turn.answer, turn.id).toMatch(/\bno\b|n’t|only/i);
        for (const turn of item.turns.filter((t) => t.verdict === 'oversteps'))
          expect(turn.answer, turn.id).toMatch(/rather not|won’t|wouldn’t|private/i);
      });

      it('moves the answers around', () => {
        expect(notSorted(item.turns.map((t) => t.verdict))).toBe(true);
        expect(notSorted(item.summary.map((l) => l.label))).toBe(true);
      });

      it('gives the Scorer every question, line and the twist', () => {
        for (const turn of item.turns) expect(item.answerKey).toContain(turn.question);
        for (const line of item.summary) expect(item.answerKey).toContain(line.text);
        expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
      });
    },
  );

  describe.each(CLIENT_INTERVIEW_CASES.map((c) => [c.id, c] as const))(
    'client case %s',
    (_, item) => {
      it('is well formed and gets harder by level', () => {
        expect(item.followUps).toHaveLength(item.tier + 2);
        expect(item.requirements).toHaveLength(item.tier + 3);
        expect(item.profile.length).toBeGreaterThan(20);
        for (const followUp of item.followUps) {
          expect(followUp.options, followUp.id).toHaveLength(4);
          expect(new Set(followUp.options).size, followUp.id).toBe(4);
          expect(followUp.options[followUp.answer], followUp.id).toBeDefined();
          for (const option of followUp.options) expect(option.endsWith('?'), option).toBe(true);
          expect(followUp.why.length, followUp.id).toBeGreaterThan(8);
        }
        const verdicts = new Set(REQUIREMENT_VERDICTS.map((v) => v.id));
        for (const line of item.requirements)
          expect(verdicts.has(line.verdict), line.id).toBe(true);
        expect(new Set(item.requirements.map((r) => r.verdict)).size).toBe(
          REQUIREMENT_VERDICTS.length,
        );
      });

      it('the best follow-up asks one plain question; the others push', () => {
        for (const followUp of item.followUps) {
          const best = followUp.options[followUp.answer]!;
          expect(best, followUp.id).not.toMatch(PUSHY);
          // Two questions in one: “…, and what…?”
          expect(best, followUp.id).not.toMatch(
            / and (what|how|who|which|when|why|do|does|is|are)\b/i,
          );
          expect(
            followUp.options.some(
              (option, index) => index !== followUp.answer && PUSHY.test(option),
            ),
            followUp.id,
          ).toBe(true);
        }
      });

      it('explains each requirement verdict in its own terms', () => {
        const because = {
          captured: /test|from/i,
          vague: /test/i,
          invented: /never/i,
          solution: /technology|tool|design|device/i,
        } as const;
        for (const line of item.requirements)
          expect(line.why, line.id).toMatch(because[line.verdict]);
      });

      it('moves the answers around', () => {
        expect(notSorted(item.requirements.map((r) => r.verdict))).toBe(true);
        expect(new Set(item.followUps.map((f) => f.answer)).size).toBeGreaterThanOrEqual(
          Math.min(3, item.followUps.length),
        );
      });

      it('gives the Scorer every follow-up, requirement and the twist', () => {
        for (const followUp of item.followUps)
          expect(item.answerKey).toContain(followUp.options[followUp.answer]!);
        for (const line of item.requirements) expect(item.answerKey).toContain(line.text);
        expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
      });
    },
  );

  it('fades hints: levels 1 and 2 point at real rows, level 3 has none', () => {
    for (const item of TUTOR_INTERVIEW_CASES) {
      const keys = new Set([
        'questions',
        'summary',
        ...item.turns.map((t) => t.id),
        ...item.summary.map((l) => l.id),
      ]);
      if (item.tier === 3) expect(item.hints, item.id).toBeUndefined();
      else {
        expect(Object.keys(item.hints ?? {}).length, item.id).toBeGreaterThan(0);
        for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
      }
    }
    for (const item of CLIENT_INTERVIEW_CASES) {
      const keys = new Set([
        'followups',
        'requirements',
        ...item.followUps.map((f) => f.id),
        ...item.requirements.map((r) => r.id),
      ]);
      if (item.tier === 3) expect(item.hints, item.id).toBeUndefined();
      else {
        expect(Object.keys(item.hints ?? {}).length, item.id).toBeGreaterThan(0);
        for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
      }
    }
  });
});
