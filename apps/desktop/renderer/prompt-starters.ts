import type { PromptPart } from './anatomy-cases.js';
import type { PromptNote } from './tool-storage.js';

/**
 * Ready-made beginnings for the Prompt Notepad: the Week 5 Day 3 template, four starters for
 * everyday jobs, and one finished example. Text in [square brackets] is a blank to fill in.
 */

/** The template's sections, in order. Each one can also be added to a prompt on its own. */
export const TEMPLATE_SECTIONS: readonly { part: PromptPart; text: string }[] = [
  {
    part: 'role',
    text: 'Role and goal:\nYou are a [helpful role]. Help me [clear outcome].',
  },
  {
    part: 'context',
    text: 'Relevant context:\n- Project: [name or short description]\n- Stack and tools: [languages, frameworks]\n- Relevant files: [file paths]',
  },
  { part: 'task', text: 'One specific scoped task:\n[Do exactly one thing.]' },
  {
    part: 'constraints',
    text: 'Constraints:\n- Do not touch: [files that must stay unchanged]\n- Avoid: [libraries, approaches]',
  },
  {
    part: 'examples',
    text: 'Concrete codebase examples:\n[A small snippet or a file to follow. No secrets.]',
  },
  {
    part: 'acceptance',
    text: 'Acceptance criteria:\n- [Observable outcome 1]\n- [Observable outcome 2]',
  },
  {
    part: 'format',
    text: 'Requested output format:\n[For example: a short plan, then the changed code only.]',
  },
];

export const PROMPT_TEMPLATE = `${TEMPLATE_SECTIONS.map(({ text }) => text).join('\n\n')}\n`;

export interface PromptStarter {
  readonly id: 'feature' | 'bug' | 'change' | 'explain' | 'template';
  readonly title: string;
  readonly description: string;
  readonly text: string;
}

export const PROMPT_STARTERS: readonly PromptStarter[] = [
  {
    id: 'feature',
    title: 'Add a small feature',
    description: 'One new thing your app should do.',
    text: `Role and goal:
You are a careful developer working in my existing project. Help me add one small feature.

Relevant context:
- Project: [what your app does]
- Stack and tools: [languages, frameworks]
- Relevant files: [file paths]

One specific scoped task:
Add [the feature, in one sentence].

Constraints:
- Do not add new libraries
- Do not change: [files or features to leave alone]

Concrete codebase examples:
Follow the same pattern as [a file or component that already works].

Acceptance criteria:
- [When I do this, the page shows that]
- [What happens when the input is empty or wrong]
- Everything that worked before still works

Requested output format:
First a short plan. Then only the changed code, with the file name above each part.
`,
  },
  {
    id: 'bug',
    title: 'Fix a bug',
    description: 'Something works differently from what you expect.',
    text: `Role and goal:
You are a careful debugger. Help me find the cause of one bug and fix only that.

Relevant context:
- Stack and tools: [languages, frameworks]
- Relevant files: [file paths]
- What I did: [the exact steps]
- What I expected: [the expected result]
- What happened: [the actual result and the exact error text]

One specific scoped task:
Find why [the bug, in one sentence], then make the smallest fix.

Constraints:
- Do not rewrite code that is not part of the cause
- Do not hide the error instead of fixing it

Concrete codebase examples:
[The few lines of code around the problem. No secrets.]

Acceptance criteria:
- After the same steps, the page shows [the expected result]
- The error message no longer appears

Requested output format:
First explain the cause in two sentences. Then show only the changed lines.
`,
  },
  {
    id: 'change',
    title: 'Change how it looks',
    description: 'Wording, layout or styling, with the behaviour left alone.',
    text: `Role and goal:
You are a careful frontend developer. Help me change how one part of a page looks.

Relevant context:
- Page or component: [name and file path]
- How it looks now: [short description]

One specific scoped task:
Change [the one part] so that [how it should look].

Constraints:
- Do not change how anything works, only how it looks
- Use only the colours and spacing the project already has

Concrete codebase examples:
Match the style of [a page or component you like].

Acceptance criteria:
- [What I should see on a wide window]
- The layout still fits on a phone screen 390 px wide
- Every button still works

Requested output format:
Only the changed code, then a list of what I should look at.
`,
  },
  {
    id: 'explain',
    title: 'Explain some code',
    description: 'Understand a file before you change it.',
    text: `Role and goal:
You are a patient teacher. Help me understand one piece of code before I change it.

Relevant context:
- File: [file path]
- What I already know: [your level, in a few words]

One specific scoped task:
Explain what [the file or function] does and when it runs.

Constraints:
- Do not change any code
- Explain every technical word the first time you use it

Concrete codebase examples:
[Paste the code here. No secrets.]

Acceptance criteria:
- The explanation includes what goes in and what comes out
- It names one thing that breaks if the code is removed

Requested output format:
Five short numbered steps, then a one-sentence summary.
`,
  },
  {
    id: 'template',
    title: 'Blank template',
    description: 'All seven parts, ready for your own words.',
    text: PROMPT_TEMPLATE,
  },
];

const BLANK = /\[[^\]\n]+\]/g;

/** Only blanks this file wrote count, so `items[index]` in a pasted snippet is left alone. */
const KNOWN_BLANKS = new Set(PROMPT_STARTERS.flatMap((starter) => starter.text.match(BLANK) ?? []));

export interface TextRange {
  readonly start: number;
  readonly end: number;
}

/** Every blank still waiting for the learner's words, in order. */
export const promptBlanks = (text: string): TextRange[] =>
  [...text.matchAll(BLANK)]
    .filter((match) => KNOWN_BLANKS.has(match[0]))
    .map((match) => ({ start: match.index, end: match.index + match[0].length }));

export const hasBlank = (text: string): boolean => promptBlanks(text).length > 0;

/** The next blank at or after a position, starting again from the top when there is none. */
export const nextBlank = (text: string, from: number): TextRange | null => {
  const blanks = promptBlanks(text);
  return blanks.find((blank) => blank.start >= from) ?? blanks[0] ?? null;
};

const EXAMPLE_V1 = `Role and goal:
You are a careful frontend developer. Help me improve one page of my recipe app.

Relevant context:
- Stack: HTML, CSS and plain JavaScript
- Relevant files: saved.html, saved.js, styles.css

One specific scoped task:
Show a message on the Saved recipes page when the list is empty.

Constraints:
- Do not add new libraries

Acceptance criteria:
- With no saved recipes, the page shows "No saved recipes yet"
- The message disappears after I save a recipe
- A "Find recipes" link opens index.html`;

const EXAMPLE_V2 = `Role and goal:
You are a careful frontend developer. Help me improve one page of my recipe app.

Relevant context:
- Stack: HTML, CSS and plain JavaScript
- Relevant files: saved.html, saved.js, styles.css
- saved.js calls renderList() after every save and every delete

One specific scoped task:
Show a message on the Saved recipes page when the list is empty.

Constraints:
- Do not add new libraries
- Only change saved.html, saved.js and styles.css

Concrete codebase examples:
Follow the .search-empty block in index.html for the markup and the class names.

Acceptance criteria:
- With no saved recipes, the page shows "No saved recipes yet"
- The message disappears after I save a recipe, without a reload
- A "Find recipes" link opens index.html

Requested output format:
First a short plan. Then only the changed code, with the file name above each part.`;

/** A finished example to look through. It is never written to the learner's saved prompts. */
export const EXAMPLE_PROMPTS: readonly PromptNote[] = [
  {
    id: 'example-2',
    number: 2,
    createdAt: '2026-12-02T10:00:00.000Z',
    title: 'Empty message for saved recipes',
    text: EXAMPLE_V2,
    result: 'worked',
    checkpointId: null,
    output: `Plan: add one hidden block, then show or hide it inside renderList().

saved.html
<div class="saved-empty" hidden>No saved recipes yet. <a href="index.html">Find recipes</a></div>

saved.js
In renderList(), with no saved recipes the page now shows the "No saved recipes yet" message.
The message disappears after you save a recipe, without a reload, because renderList() runs again.
The "Find recipes" link opens index.html.`,
    marks: {
      'With no saved recipes, the page shows "No saved recipes yet"': 'met',
      'The message disappears after I save a recipe, without a reload': 'met',
      'A "Find recipes" link opens index.html': 'met',
    },
    parentId: 'example-1',
  },
  {
    id: 'example-1',
    number: 1,
    createdAt: '2026-12-01T10:00:00.000Z',
    title: 'Empty message for saved recipes',
    text: EXAMPLE_V1,
    result: 'partly',
    checkpointId: null,
    output: `I added an empty state to the Saved recipes page.

With no saved recipes, the page shows "No saved recipes yet".
The "Find recipes" link opens index.html.
Reload the page after saving to refresh the list.`,
    marks: {
      'With no saved recipes, the page shows "No saved recipes yet"': 'met',
      'The message disappears after I save a recipe': 'missed',
      'A "Find recipes" link opens index.html': 'met',
    },
    parentId: null,
  },
];
