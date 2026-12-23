import { describe, expect, it } from 'vitest';
import { LessonContentError, parseLessonMarkdown } from '../main/lesson-content.js';

const lesson = (...sections: string[]) =>
  ['# Week 1 · Day 1: Sample', '**Study time:** ~1 hr', ...sections].join('\n\n');
const parse = (...sections: string[]) =>
  parseLessonMarkdown('week-01/day-1.md', lesson(...sections)).sections;

describe('lesson section IDs', () => {
  it('a named section keeps its name and does not renumber the sections around it', () => {
    const before = parse('## One\n\nA', '## Two\n\nB');
    const after = parse('## One\n\nA', '## Added\n<!-- section: app-map -->\n\nNew', '## Two\n\nB');
    expect(after.map(({ id }) => id)).toEqual(['section-1', 'section-app-map', 'section-2']);
    expect(after.filter(({ title }) => title !== 'Added')).toEqual(before);
    // The name is for the app only: it is not part of the text on screen.
    expect(after[1]!.markdown.trim()).toBe('New');
  });

  it('reads a name only on the first line, and refuses the same name twice', () => {
    const [late] = parse('## One\n\nText\n\n<!-- section: late -->\n\nMore');
    expect(late!.id).toBe('section-1');
    const twice = '\n<!-- section: same -->\n\nText';
    expect(() => parse(`## One${twice}`, `## Two${twice}`)).toThrow(LessonContentError);
  });
});
