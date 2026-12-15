import { describe, expect, it } from 'vitest';
import {
  changesFromParent,
  createPrompt,
  filterPrompts,
  findEvidence,
  fixRequest,
  isPromptSent,
  judgePrompt,
  markCheck,
  nextAdvice,
  openPart,
  promptCriteria,
  promptSections,
  promptTitle,
  promptVersions,
  removePrompt,
  reviewPrompt,
  selfCheckRequest,
  setOutput,
} from './prompt-notepad.js';
import {
  EXAMPLE_PROMPTS,
  nextBlank,
  promptBlanks,
  PROMPT_STARTERS,
  PROMPT_TEMPLATE,
} from './prompt-starters.js';
import { parseToolsData, emptyToolsData, type PromptNote } from './tool-storage.js';

const LESSON = `Role and goal:
You are a careful frontend helper. Help me make one settings section clearer.

Relevant context:
- Existing files: index.html, styles.css, app.js

One specific scoped task:
Rewrite the copy for the "Daily reminder" block only.

Constraints:
- Do not touch app.js

Concrete codebase example:
Current block:
<section class="settings-block"></section>

Acceptance criteria:
- A short helper text explains what the reminder does
- No files other than index.html and styles.css are changed
- Existing IDs remain the same

Requested output format:
1. The updated HTML for that section only`;

const note = (over: Partial<PromptNote> = {}): PromptNote => ({
  ...createPrompt([], { id: 'a', now: '2026-12-15T10:00:00.000Z', text: LESSON }),
  ...over,
});

describe('reading a prompt', () => {
  it('splits the lesson’s prompt into its parts', () => {
    const { parts, unlabelled } = promptSections(LESSON);
    expect(Object.keys(parts)).toEqual([
      'role',
      'context',
      'task',
      'constraints',
      'examples',
      'acceptance',
      'format',
    ]);
    expect(parts.examples).toContain('Current block:');
    expect(unlabelled).toBe('');
  });

  it('reads Markdown headings and text on the heading line', () => {
    const { parts } = promptSections('## Task\nAdd search\n**Constraints:** no new files');
    expect(parts.task).toBe('Add search');
    expect(parts.constraints).toBe('no new files');
  });

  it('finds checks under Acceptance criteria and Done when', () => {
    expect(promptCriteria(LESSON)).toEqual([
      'A short helper text explains what the reminder does',
      'No files other than index.html and styles.css are changed',
      'Existing IDs remain the same',
    ]);
    expect(promptCriteria('Add sort. Done when: A, B and C are sorted; order is kept')).toEqual([
      'A, B and C are sorted',
      'order is kept',
    ]);
    expect(
      promptCriteria('Done when:\n- [ ] first line\n  goes on\n2) second\n- second\nFormat:\nlist'),
    ).toEqual(['first line goes on', 'second']);
    expect(promptCriteria('Add sort')).toEqual([]);
  });

  it('does not count unfilled template text as a check or a filled part', () => {
    expect(promptCriteria(PROMPT_TEMPLATE)).toEqual([]);
    const review = reviewPrompt(PROMPT_TEMPLATE);
    expect(review.parts.map(({ status }) => status)).toEqual(Array(7).fill('empty'));
    const started = reviewPrompt(PROMPT_TEMPLATE.replace('[file paths]', 'src/app.ts'));
    expect(started.parts.find(({ part }) => part === 'context')?.status).not.toBe('empty');
  });

  it('reviews a prompt with no headings as one task', () => {
    const review = reviewPrompt('Add a delete button to the habit card.');
    expect(review.parts.find(({ part }) => part === 'task')?.status).toBe('good');
    expect(review.parts.find(({ part }) => part === 'constraints')?.status).toBe('empty');
  });

  it('names a prompt from its title, its task or its first line', () => {
    expect(promptTitle({ title: ' Reminder copy ', text: LESSON })).toBe('Reminder copy');
    expect(promptTitle({ text: LESSON })).toBe(
      'Rewrite the copy for the "Daily reminder" block only.',
    );
    expect(promptTitle({ text: '\n- Add search' })).toBe('Add search');
    expect(promptTitle({ text: 'x'.repeat(200) })).toHaveLength(80);
  });
});

describe('judging the reply', () => {
  it('points at the line that talks about a check, and only when enough of it matches', () => {
    const reply = 'Done.\nI added helper text that explains the reminder.\nHave fun.';
    expect(findEvidence('A short helper text explains what the reminder does', reply)).toEqual({
      line: 2,
      text: 'I added helper text that explains the reminder.',
    });
    expect(findEvidence('Existing IDs remain the same', reply)).toBeNull();
    expect(findEvidence('the', reply)).toBeNull();
  });

  it('never rules by itself, and suggests a result only when every check is ruled on', () => {
    const [first, second, third] = promptCriteria(LESSON) as [string, string, string];
    let current = note({ output: first });
    expect(judgePrompt(current)).toMatchObject({ met: 0, open: 3, suggested: null });
    current = markCheck(markCheck(current, first, 'met'), second, 'met');
    expect(judgePrompt(current)).toMatchObject({ met: 2, open: 1, suggested: null });
    expect(judgePrompt(markCheck(current, third, 'met')).suggested).toBe('worked');
    expect(judgePrompt(markCheck(current, third, 'missed')).suggested).toBe('partly');
    const failed = [first, second, third].reduce((n, c) => markCheck(n, c, 'missed'), current);
    expect(judgePrompt(failed).suggested).toBe('failed');
    expect(judgePrompt(markCheck(current, first, null))).toMatchObject({ met: 1, open: 2 });
    expect(judgePrompt(note({ text: 'Add sort' })).suggested).toBeNull();
  });

  it('clears the rulings when the reply changes', () => {
    const ruled = markCheck(note({ output: 'one' }), 'Existing IDs remain the same', 'met');
    expect(setOutput(ruled, 'one').marks).toEqual(ruled.marks);
    expect(setOutput(ruled, 'two')).toMatchObject({ output: 'two', marks: {} });
  });

  it('writes a fix request for the missed checks and protects the met ones', () => {
    const [first, second] = promptCriteria(LESSON) as [string, string];
    expect(fixRequest(markCheck(note(), first, 'met'))).toBe('');
    const text = fixRequest(markCheck(markCheck(note(), first, 'met'), second, 'missed'));
    const [missed, kept] = text.split('must stay as they are');
    expect(missed).toContain(`- ${second}`);
    expect(missed).not.toContain(first);
    expect(kept).toContain(`- ${first}`);
    expect(text).not.toContain('Existing IDs');
  });

  it('writes a self-check request only when there are checks', () => {
    expect(selfCheckRequest(note())).toContain('3. Existing IDs remain the same');
    expect(selfCheckRequest(note({ text: 'Add sort' }))).toBe('');
  });
});

describe('versions', () => {
  const first = note({ id: 'a', number: 1, text: 'Add sort' });
  const second = note({ id: 'b', number: 2, parentId: 'a', text: 'Add sort by date' });
  const third = note({ id: 'c', number: 3, parentId: 'b', text: 'Add sort by name' });
  const other = note({ id: 'd', number: 4, text: 'Other' });
  const all = [other, third, second, first];

  it('numbers new prompts after the highest and starts them untested', () => {
    const made = createPrompt(all, { id: 'e', now: 'now', text: ' hi ', parentId: 'a' });
    expect(made).toMatchObject({ number: 5, text: 'hi', result: 'not-tested', parentId: 'a' });
    expect(parseToolsData({ ...emptyToolsData(), prompts: [made] })).not.toBeNull();
  });

  it('lists every version oldest first, and survives a loop in saved data', () => {
    expect(promptVersions(second, all).map(({ id }) => id)).toEqual(['a', 'b', 'c']);
    expect(promptVersions(other, all).map(({ id }) => id)).toEqual(['d']);
    const loop = [{ ...first, parentId: 'b' }, second];
    expect(promptVersions(second, loop).map(({ id }) => id)).toContain('b');
  });

  it('joins the versions around a deleted one', () => {
    const left = removePrompt(all, 'b');
    expect(left.find(({ id }) => id === 'c')?.parentId).toBe('a');
    expect(promptVersions(first, left).map(({ id }) => id)).toEqual(['a', 'c']);
    expect(removePrompt(all, 'a').find(({ id }) => id === 'b')?.parentId).toBeNull();
  });

  it('shows what changed from the version before', () => {
    expect(changesFromParent(first, all)).toBeNull();
    const changes = changesFromParent(second, all);
    expect(changes?.parent.id).toBe('a');
    expect(
      changes?.parts
        .filter(({ kind }) => kind === 'added')
        .map(({ text }) => text)
        .join(''),
    ).toContain('by date');
  });

  it('locks a prompt once it was sent', () => {
    expect(isPromptSent(note())).toBe(false);
    expect(isPromptSent(note({ output: 'reply' }))).toBe(true);
    expect(isPromptSent(note({ result: 'failed' }))).toBe(true);
  });

  it('filters by result and searches title, text and number', () => {
    expect(filterPrompts(all, 'all', '').map(({ id }) => id)).toEqual(['d', 'c', 'b', 'a']);
    expect(filterPrompts(all, 'all', 'BY DATE').map(({ id }) => id)).toEqual(['b']);
    expect(filterPrompts(all, 'all', 'p-004').map(({ id }) => id)).toEqual(['d']);
    expect(filterPrompts([{ ...first, result: 'worked' }, other], 'worked', '')).toHaveLength(1);
  });
});

describe('saved data', () => {
  it('keeps prompts saved before titles, marks and versions existed', () => {
    const old = {
      id: 'x',
      number: 1,
      createdAt: 'then',
      text: 'Old',
      result: 'worked',
      checkpointId: null,
      output: '',
    };
    const data = { ...emptyToolsData(), prompts: [old] };
    expect(parseToolsData(data)?.prompts[0]).toEqual(old);
    expect(judgePrompt(old as PromptNote).rows).toEqual([]);
    expect(parseToolsData({ ...data, prompts: [{ ...old, marks: { a: 'maybe' } }] })).toBeNull();
  });
});

describe('starters, blanks and the next step', () => {
  it('opens every starter with blanks and checks that only need the learner’s words', () => {
    for (const { text } of PROMPT_STARTERS) {
      expect(promptBlanks(text).length).toBeGreaterThan(3);
      // With every blank filled in, all seven parts are there.
      const filled = text.replace(/\[[^\]\n]+\]/g, (_, at) => `saved.js shows ${at} recipes`);
      expect(reviewPrompt(filled).parts.filter((part) => part.status === 'empty')).toEqual([]);
      expect(promptCriteria(filled).length).toBeGreaterThan(1);
    }
  });

  it('does not take code in square brackets for a blank', () => {
    expect(promptBlanks('const first = items[index];')).toEqual([]);
  });

  it('goes to the next blank and starts again at the top', () => {
    const text = 'Add [the one part] near [file path].';
    const read = (from: number) => {
      const range = nextBlank(text, from)!;
      return text.slice(range.start, range.end);
    };
    expect(read(0)).toBe('[the one part]');
    expect(read(10)).toBe('[file path]');
    expect(read(text.length)).toBe('[the one part]');
    expect(nextBlank('done', 0)).toBeNull();
  });

  it('advises one thing: a secret, then a missing part, then a weak one', () => {
    expect(nextAdvice(reviewPrompt(''))?.part).toBe('task');
    expect(nextAdvice(reviewPrompt('Add a counter.'))?.part).toBe('acceptance');
    expect(nextAdvice(reviewPrompt(LESSON.replace('Do not touch app.js', 'Be brief')))?.part).toBe(
      'constraints',
    );
    expect(nextAdvice(reviewPrompt(EXAMPLE_PROMPTS[0]!.text))).toBeNull();
  });

  it('opens a part at its blank, at its end, or adds it', () => {
    const at = (text: string, part: Parameters<typeof openPart>[1]) => {
      const next = openPart(text, part);
      return [
        next.text,
        next.text.slice(next.range.start, next.range.end),
        next.range.end,
      ] as const;
    };
    expect(at(PROMPT_TEMPLATE, 'task').slice(0, 2)).toEqual([
      PROMPT_TEMPLATE,
      '[Do exactly one thing.]',
    ]);
    const [same, chosen, end] = at(LESSON, 'constraints');
    expect(same).toBe(LESSON);
    expect(chosen).toBe('');
    expect(LESSON.slice(0, end).endsWith('- Do not touch app.js')).toBe(true);
    expect(at('Add a counter.\n', 'format')[0]).toBe(
      'Add a counter.\n\nRequested output format:\n[For example: a short plan, then the changed code only.]\n',
    );
  });

  it('keeps the example honest: its rulings cover every check and match its results', () => {
    for (const example of EXAMPLE_PROMPTS) {
      const verdict = judgePrompt(example);
      expect(verdict.open).toBe(0);
      expect(verdict.suggested).toBe(example.result);
    }
  });
});
