import { describe, expect, it } from 'vitest';
import { WEEKLY_TESTS } from './index.js';

const count = (text: string) => text.trim().split(/\s+/).length;

describe.each(WEEKLY_TESTS.map((test) => [`week ${test.week}:`, test] as const))(
  '%s',
  (_, test) => {
    const { choose, write, solve } = test;
    const topics = [...choose, ...write, ...solve.topics];
    const asks = choose.flatMap(({ questions }) => questions);
    const tasks = [
      ...write.flatMap((topic) => topic.tasks),
      ...solve.problems.flatMap((problem) => problem.tasks),
    ];

    it('has three parts, with each topic in one of them', () => {
      expect(choose.length).toBeGreaterThanOrEqual(8);
      expect(choose.length).toBeLessThanOrEqual(13);
      expect(write).toHaveLength(4);
      expect(solve.topics).toHaveLength(4);
      expect(solve.problems).toHaveLength(3);
      expect(new Set(topics.map(({ label }) => label)).size).toBe(topics.length);
      for (const { label } of topics) expect(label.length, label).toBeLessThanOrEqual(44);
      for (const { questions } of choose) expect(questions).toHaveLength(3);
      for (const topic of write) expect(topic.tasks).toHaveLength(3);
      for (const problem of solve.problems) expect(problem.tasks).toHaveLength(4);
    });

    it('never repeats a question', () => {
      const prompts = [...asks, ...tasks].map(({ prompt }) => prompt);
      expect(new Set(prompts).size).toBe(prompts.length);
      expect(new Set(solve.problems.map(({ title }) => title)).size).toBe(3);
    });

    it('gives no hint in the length of the options', () => {
      const longest = asks.filter(({ prompt, correct, distractors }) => {
        const options = [correct, ...distractors];
        const lengths = options.map((text) => text.length);
        expect(new Set(options).size, prompt).toBe(4);
        expect(
          Math.max(...lengths) / Math.min(...lengths),
          `${prompt} (option lengths ${lengths.join(', ')}; the right one is first)`,
        ).toBeLessThan(1.3);
        expect(Math.max(...lengths), prompt).toBeLessThanOrEqual(90);
        return correct.length === Math.max(...lengths);
      });
      expect(
        longest.length,
        `right option is the longest in: ${longest.map(({ prompt }) => prompt).join(' | ')}`,
      ).toBeLessThanOrEqual(asks.length / 4);
    });

    it('asks short questions without a negative', () => {
      for (const { prompt } of asks) {
        expect(prompt).not.toMatch(/\bnot\b|n['’]t\b|\bexcept\b/i);
        expect(prompt.length, prompt).toBeLessThanOrEqual(170);
      }
      for (const { prompt } of tasks) expect(prompt.length, prompt).toBeLessThanOrEqual(190);
    });

    it('tells the Scorer what a full answer holds', () => {
      for (const { prompt, guide } of tasks) {
        expect(count(guide), prompt).toBeGreaterThanOrEqual(20);
        expect(guide.length, prompt).toBeLessThanOrEqual(600);
        expect(guide, `${prompt} (say what the points are worth)`).toMatch(
          /worth|at most \d|fault|costs?\b/i,
        );
      }
    });

    it('keeps each case short enough for one screen', () => {
      for (const { title, story, material } of solve.problems) {
        const lines = material.flatMap((block) => block.lines);
        const rows = [story, ...lines].reduce((sum, text) => sum + Math.ceil(text.length / 100), 0);
        expect(rows + material.length * 1.4, title).toBeLessThanOrEqual(15);
        expect(material.length, title).toBeGreaterThanOrEqual(1);
      }
    });

    it('uses typographic quotes in the text', () => {
      const texts = [
        ...topics.map(({ label }) => label),
        ...solve.problems.flatMap(({ title, story }) => [title, story]),
      ];
      for (const text of texts) expect(text).not.toMatch(/\w'\w|"/);
    });
  },
);
