import type { MarkdownLessonContent } from '@learn-to-vibe-code/shared';

export interface PracticeTask {
  readonly title: string;
  readonly markdown: string;
}

export interface PracticePlan {
  /** Each with the title of the lesson section it comes from. */
  readonly tasks: readonly (PracticeTask & { readonly section?: string })[];
  /** What every task needs: the scenario, the rules, a template to fill in. */
  readonly background: readonly PracticeTask[];
  /** For after the tasks: the checklist, the answer key, the lab to practise in. */
  readonly afterwards: readonly PracticeTask[];
}

/** The learner's answers: one per task, and what was written before tasks had their own box. */
export interface PracticeAnswers {
  readonly earlier: string;
  readonly answers: readonly string[];
}

const TASK_TITLE = /^(?:(?:Step|Part|Task|Exercise|Experiment|Round) (?:\d+|[A-Z])\b|[A-Z]\. )/;
const AFTERWARDS_TITLE =
  /checklist|criteria|checks\b|done when|^use |answer key|self-review|check your thinking/i;
const HEADING = /^(#{3,6}) +(.+?)\s*$/;
const BOLD_START = /^\*\*(.+?)\*\*\s*(.*)$/;
const NUMBERED_BOLD = /^\d+\. +\*\*(.+?)\*\*\s*(.*)$/;

const withoutEnd = (title: string): string => title.trim().replace(/[.:]$/, '');
const tidy = (lines: readonly string[]): string =>
  lines
    .join('\n')
    .replace(/(?:\s*\n---)?\s*$/, '')
    .replace(/^\s*\n/, '');

/** Each line with whether it is inside a code block, where nothing is a heading. */
const markLines = (markdown: string): { line: string; code: boolean }[] => {
  let code = false;
  return markdown.split(/\r?\n/).map((line) => {
    const fence = /^\s*(?:```|~~~)/.test(line);
    const inside = code || fence;
    if (fence) code = !code;
    return { line, code: inside };
  });
};

interface Part {
  title: string;
  level: number;
  task: boolean;
  lines: string[];
}

const splitSection = (title: string, markdown: string): Part[] => {
  const lines = markLines(markdown);
  const headingTasks = lines.some(({ line, code }) => {
    const heading = code ? null : HEADING.exec(line);
    return heading !== null && TASK_TITLE.test(heading[2]!);
  });
  const boldTasks =
    !headingTasks &&
    lines.filter(({ line, code }) => !code && TASK_TITLE.test(BOLD_START.exec(line)?.[1] ?? ''))
      .length > 1;
  // A numbered list is a list of tasks only when it is the whole section and every item has a title.
  const numbered = lines.filter(({ line, code }) => !code && /^\d+\. /.test(line));
  const listTasks =
    !headingTasks &&
    !boldTasks &&
    !lines.some(({ line, code }) => !code && HEADING.test(line)) &&
    numbered.length > 1 &&
    numbered.every(({ line }) => NUMBERED_BOLD.test(line));
  const split = headingTasks || boldTasks || listTasks;

  const parts: Part[] = [{ title, level: 2, task: !split, lines: [] }];
  for (const { line, code } of lines) {
    const current = parts.at(-1)!;
    const heading = code ? null : HEADING.exec(line);
    if (heading) {
      const level = heading[1]!.length;
      const name = heading[2]!;
      if (headingTasks && TASK_TITLE.test(name)) {
        parts.push({ title: withoutEnd(name), level, task: true, lines: [] });
        continue;
      }
      // A heading deeper than the task belongs to it; one that is not a task ends it.
      const ends = split ? !current.task || level <= current.level || !headingTasks : false;
      if (ends || AFTERWARDS_TITLE.test(name)) {
        parts.push({ title: name, level, task: false, lines: [] });
        continue;
      }
    }
    const start = code
      ? null
      : boldTasks
        ? BOLD_START.exec(line)
        : listTasks
          ? NUMBERED_BOLD.exec(line)
          : null;
    if (start && (listTasks || TASK_TITLE.test(start[1]!)))
      parts.push({ title: withoutEnd(start[1]!), level: 6, task: true, lines: [start[2]!] });
    // The rest of a list item is indented under its number.
    else current.lines.push(listTasks && current.task ? line.replace(/^ {1,3}/, '') : line);
  }
  return parts;
};

/** Splits a lesson's practice into its tasks. Everything in the lesson lands in one of the three. */
export const practicePlan = (lesson: Pick<MarkdownLessonContent, 'sections'>): PracticePlan => {
  const tasks: (PracticeTask & { section?: string })[] = [];
  const background: PracticeTask[] = [];
  const afterwards: PracticeTask[] = [];
  for (const section of lesson.sections.filter(({ kind }) => kind === 'practice')) {
    if (/answer key/i.test(section.title)) {
      afterwards.push({ title: section.title, markdown: tidy([section.markdown]) });
      continue;
    }
    for (const part of splitSection(section.title, section.markdown)) {
      const entry = { title: part.title, markdown: tidy(part.lines) };
      if (part.task) tasks.push({ ...entry, section: section.title });
      else if (!entry.markdown) continue;
      else if (AFTERWARDS_TITLE.test(part.title)) afterwards.push(entry);
      else background.push(entry);
    }
  }
  return {
    tasks: tasks.length > 0 ? tasks : [{ title: 'Practice', markdown: '' }],
    background,
    afterwards,
  };
};

const marker = (task: PracticeTask): string => `## ${task.title}`;

/**
 * The answers are saved and scored as one text, with each task's title above its answer. Text
 * before the first title is from before the tasks were split, and stays exactly as it was.
 */
export const readAnswers = (tasks: readonly PracticeTask[], draft: string): PracticeAnswers => {
  if (tasks.length === 1) return { earlier: '', answers: [draft] };
  const found: { task: number; start: number; end: number }[] = [];
  let position = 0;
  for (const line of draft.split('\n')) {
    const task = tasks.findIndex(
      (candidate, index) => index > (found.at(-1)?.task ?? -1) && marker(candidate) === line,
    );
    if (task >= 0) found.push({ task, start: position, end: position + line.length + 1 });
    position += line.length + 1;
  }
  // Up to the next title, without the empty line that stands before it.
  const until = (next: number): number => {
    if (!found[next]) return draft.length;
    let end = found[next].start;
    for (let line = 0; line < 2 && end > (found[next - 1]?.end ?? 0); line += 1)
      if (draft[end - 1] === '\n') end -= 1;
    return end;
  };
  const answers = tasks.map(() => '');
  found.forEach(({ task, end }, index) => {
    answers[task] = draft.slice(end, until(index + 1));
  });
  return { earlier: draft.slice(0, until(0)), answers };
};

export const writeAnswers = (
  tasks: readonly PracticeTask[],
  { earlier, answers }: PracticeAnswers,
): string => {
  if (tasks.length === 1) return answers[0] ?? '';
  return [
    ...(earlier ? [earlier] : []),
    ...tasks.flatMap((task, index) =>
      answers[index] ? [`${marker(task)}\n${answers[index]}`] : [],
    ),
  ].join('\n\n');
};

export const countWords = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;

/** A quote from the answers without the task titles that the app adds between them. */
export const withoutTitles = (tasks: readonly PracticeTask[], quote: string): string =>
  quote
    .split('\n')
    .filter((line) => !tasks.some((task) => marker(task) === line.trim()))
    .join('\n')
    .trim();

const squash = (text: string): string => text.replace(/\s+/g, ' ').trim().toLowerCase();

/** The task a piece of feedback names, such as "Task 3" or "Part B"; none when it names several. */
export const taskNamedIn = (tasks: readonly PracticeTask[], text: string): number | null => {
  const labels = new Set(
    [...text.matchAll(/\b(?:step|part|task|exercise|experiment|round) (\d+|[A-Z])\b/gi)]
      .map((match) => match[1]!)
      .filter((label) => /\d|[A-Z]/.test(label)),
  );
  if (labels.size !== 1) return null;
  const [label] = labels;
  const own = tasks.map(({ title }) =>
    TASK_TITLE.test(title) ? /^(?:[A-Za-z]+ )?(\d+|[A-Z])\b/.exec(title)?.[1] : undefined,
  );
  // Tasks without a number of their own are counted from the top.
  const index = own.some(Boolean) ? own.indexOf(label) : Number(label) - 1;
  return tasks[index] ? index : null;
};

/** The task whose answer the Scorer quoted, or none when the quote is not from one task. */
export const taskQuotedIn = (answers: readonly string[], quote: string): number | null => {
  const lines = quote
    .split('\n')
    .map((line) => squash(line).replace(/^["“'…]+|["”'…]+$/g, ''))
    .filter((line) => line.length > 7);
  if (lines.length === 0) return null;
  const matches = answers.flatMap((answer, index) => {
    const text = squash(answer);
    return lines.some((line) => text.includes(line)) ? [index] : [];
  });
  return matches.length === 1 ? matches[0]! : null;
};
