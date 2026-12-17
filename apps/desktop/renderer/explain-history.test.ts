// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { loadExplainHistory, missedSteps, saveExplainHistory } from './explain-history.js';

const STEPS = [
  'What an AI coding tool is',
  'Tokens: what the model reads and writes',
  'Context: the desk the model works at',
  'Agents versus chat',
];

describe('what Explain it back remembers', () => {
  afterEach(() => window.localStorage.clear());

  it('finds the missed steps by number or by their own words', () => {
    expect(
      missedSteps(
        STEPS,
        'You did not explain why tools measure input and output in tokens, which was step two.',
      ),
    ).toEqual([1]);
    expect(missedSteps(STEPS, 'You stopped before steps 3 and 4.')).toEqual([2, 3]);
    expect(missedSteps(STEPS, 'Agents and chat were mixed up.')).toEqual([3]);
    expect(missedSteps(STEPS, 'Nothing is missing. All six steps were clear.')).toEqual([]);
    expect(missedSteps(STEPS, 'Step nine.')).toEqual([]);
  });

  it('keeps attempts and missed steps per lesson, and survives bad or missing data', () => {
    expect(loadExplainHistory('week-1-day-1')).toEqual({ attempts: 0, missed: [] });
    saveExplainHistory('week-1-day-1', { attempts: 2, missed: [1] });
    expect(loadExplainHistory('week-1-day-1')).toEqual({ attempts: 2, missed: [1] });
    expect(loadExplainHistory('week-1-day-2')).toEqual({ attempts: 0, missed: [] });
    window.localStorage.setItem('vibely.explain-back.bad', '{"attempts":"x","missed":[-1,2,"a"]}');
    expect(loadExplainHistory('bad')).toEqual({ attempts: 0, missed: [2] });
    window.localStorage.setItem('vibely.explain-back.broken', '{');
    expect(loadExplainHistory('broken')).toEqual({ attempts: 0, missed: [] });
  });
});
