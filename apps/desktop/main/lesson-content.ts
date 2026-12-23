import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  MarkdownLessonCatalogSchema,
  MarkdownLessonContentSchema,
  type MarkdownLessonCatalogEntry,
  type MarkdownLessonContent,
  type MarkdownLessonSection,
} from '@learn-to-vibe-code/shared';

type LessonSectionKind = MarkdownLessonSection['kind'];

export class LessonContentError extends Error {
  constructor(
    readonly source: string,
    problem: string,
  ) {
    super(`${source}: ${problem}`);
    this.name = 'LessonContentError';
  }
}

interface MarkdownSection {
  readonly title: string;
  readonly markdown: string;
  /** From a `<!-- section: name -->` line under the heading (see `sectionIds`). */
  readonly name?: string;
}

interface MarkdownDocument {
  readonly introMarkdown?: string;
  readonly sections: MarkdownSection[];
}

const sectionKind = (title: string): LessonSectionKind => {
  if (/\bquiz\b/i.test(title)) return 'quiz';
  // "Experiments (≈45 min)" is Week 1 Day 3's practice block; anchored so headings that only
  // mention experiments (e.g. "Branches: a safe place for risky experiments") stay lesson text.
  // Words in brackets ("(read before the exercise)") and "practice data" only mention the
  // practice; an answer key for the practice belongs with it.
  const heading = title.replace(/\([^)]*\)/g, ' ');
  if (
    (/\bpractice\b|\bexercise\b|\bmanifesto\b|^\s*(?:\d+\.\s*)?experiments?\b/i.test(heading) &&
      !/\bpractice data\b/i.test(heading)) ||
    /\banswer key\b.*\bpractice\b/i.test(title)
  )
    return 'practice';
  // "Key terms (add to your notes)" is lesson content: it closes the Lesson steps instead of
  // sitting in the Notes tab.
  if (/\bkey terms?\b/i.test(title)) return 'lesson';
  if (/\bnotes?\b|\breflection\b/i.test(title)) return 'notes';
  return 'lesson';
};

const SECTION_NAME = /^<!-- section: ([a-z]+(?:-[a-z]+)*) -->\s*$/;

/**
 * Sections are numbered by position, and saved progress and phone recordings point at those
 * numbers. A section added to a lesson later has a name instead, and is not counted, so the
 * sections around it keep their IDs.
 */
const sectionIds = (sections: readonly MarkdownSection[]): string[] => {
  let position = 0;
  return sections.map(({ name }) => `section-${name ?? (position += 1)}`);
};

const splitMarkdownSections = (source: string): MarkdownDocument => {
  const sections: MarkdownSection[] = [];
  const intro: string[] = [];
  let title: string | undefined;
  let body: string[] = [];
  let fence: { marker: '`' | '~'; length: number } | undefined;

  const finish = (): void => {
    if (title === undefined) return;
    const first = body.findIndex((line) => line.trim() !== '');
    const name = SECTION_NAME.exec(body[first] ?? '')?.[1];
    sections.push({
      title,
      markdown: (name ? body.slice(first + 1) : body).join('\n'),
      ...(name ? { name } : {}),
    });
  };

  for (const line of source.split(/\r?\n/)) {
    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1]![0] as '`' | '~';
      if (!fence) {
        fence = { marker, length: fenceMatch[1]!.length };
      } else if (fence.marker === marker && fenceMatch[1]!.length >= fence.length) {
        fence = undefined;
      }
    }

    const heading = fence ? undefined : line.match(/^##\s+(.+?)\s*#*\s*$/);
    if (heading) {
      finish();
      title = heading[1]!.trim();
      body = [];
    } else if (title !== undefined) {
      body.push(line);
    } else {
      intro.push(line);
    }
  }
  finish();
  const introMarkdown = intro
    .filter(
      (line) =>
        !/^#\s+Week\s+\d+\b/i.test(line) &&
        !/^\*\*Study time:\*\*/i.test(line) &&
        !/^\s*---+\s*$/.test(line),
    )
    .join('\n');
  return {
    ...(introMarkdown.trim() ? { introMarkdown } : {}),
    sections,
  };
};

const extractListItems = (markdown: string): string[] => {
  const items: string[] = [];
  for (const line of markdown.split(/\r?\n/)) {
    const item = line.match(/^\s{0,3}[-*+]\s+(.+?)\s*$/);
    if (item) items.push(item[1]!.trim());
  }
  return items;
};

const parseNumberedItems = (markdown: string): string[] => {
  const items: string[] = [];
  let current: string[] | undefined;
  let listIndentation: number | undefined;
  let fence: { marker: '`' | '~'; length: number } | undefined;

  const finish = (): void => {
    if (!current) return;
    const text = current.join('\n').trim();
    if (text) items.push(text);
    current = undefined;
  };

  for (const line of markdown.split(/\r?\n/)) {
    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1]![0] as '`' | '~';
      if (!fence) {
        fence = { marker, length: fenceMatch[1]!.length };
      } else if (fence.marker === marker && fenceMatch[1]!.length >= fence.length) {
        fence = undefined;
      }
    }

    if (!fence) {
      const heading = line.match(/^#{1,6}\s+/);
      if (heading) {
        finish();
        continue;
      }

      const item = line.match(/^(\s{0,3})(\d{1,2})[.)]\s+(.+?)\s*$/);
      if (item && (listIndentation === undefined || item[1]!.length === listIndentation)) {
        finish();
        listIndentation ??= item[1]!.length;
        current = [item[3]!.trim()];
        continue;
      }
    }

    if (current && line.trim()) current.push(line.trim());
  }
  finish();
  return items;
};

const splitQuizAnswers = (
  markdown: string,
  source: string,
  title: string,
): { questions: string; answers: string } => {
  const detailsStart = markdown.search(/<details\b[^>]*>/i);
  if (detailsStart >= 0) {
    const details = markdown.slice(detailsStart);
    const summaryEnd = details.search(/<\/summary\s*>/i);
    const detailsEnd = details.search(/<\/details\s*>/i);
    if (summaryEnd < 0 || detailsEnd < summaryEnd) {
      throw new LessonContentError(source, `quiz "${title}" has malformed answer details.`);
    }
    const summaryLength = details.match(/<\/summary\s*>/i)![0].length;
    return {
      questions: markdown.slice(0, detailsStart),
      answers: details.slice(summaryEnd + summaryLength, detailsEnd),
    };
  }

  const answerHeading = /^#{1,6}\s+answers?\b.*$/im.exec(markdown);
  if (!answerHeading || answerHeading.index === undefined) {
    throw new LessonContentError(source, `quiz "${title}" is missing its model answers.`);
  }
  return {
    questions: markdown.slice(0, answerHeading.index),
    answers: markdown.slice(answerHeading.index + answerHeading[0].length),
  };
};

const parseQuizQuestions = (
  sections: readonly MarkdownSection[],
  source: string,
): MarkdownLessonContent['quizQuestions'] => {
  const questions: NonNullable<MarkdownLessonContent['quizQuestions']> = [];
  let quizNumber = 0;

  for (const section of sections) {
    if (sectionKind(section.title) !== 'quiz') continue;
    quizNumber += 1;
    const { questions: questionMarkdown, answers: answerMarkdown } = splitQuizAnswers(
      section.markdown,
      source,
      section.title,
    );
    const prompts = parseNumberedItems(questionMarkdown);
    const modelAnswers = parseNumberedItems(answerMarkdown);
    if (prompts.length === 0 || prompts.length !== modelAnswers.length) {
      throw new LessonContentError(
        source,
        `quiz "${section.title}" has ${prompts.length} questions and ${modelAnswers.length} model answers.`,
      );
    }

    for (const [index, prompt] of prompts.entries()) {
      questions.push({
        id: `quiz-${quizNumber}-question-${index + 1}`,
        prompt,
        modelAnswer: modelAnswers[index]!,
      });
    }
  }

  return questions.length ? questions : undefined;
};

const extractDoneWhen = (
  sections: readonly MarkdownSection[],
): MarkdownLessonContent['doneWhen'] => {
  for (const section of sections) {
    if (!/\byou are done when\b|\bdone when\b/i.test(`${section.title}\n${section.markdown}`)) {
      continue;
    }
    const labels = section.markdown
      .split(/\r?\n/)
      .map((line) => line.match(/^\s{0,3}[-*+]\s+\[[ xX]\]\s+(.+?)\s*$/)?.[1]?.trim())
      .filter((label): label is string => label !== undefined);
    if (labels.length === 4) {
      return labels.map((label, index) => ({ id: `done-when-${index + 1}`, label }));
    }
  }
  return undefined;
};

const extractKeyIdea = (markdown: string): string | undefined => {
  const ideas = [
    ...markdown.matchAll(/^\s*(?:>\s*)?(?:\*\*)?(?:the\s+)?key idea:?(?:\*\*)?\s*(.+?)\s*$/gim),
  ].map((match) => match[1]!.trim());
  return ideas.length ? ideas.join('\n\n') : undefined;
};

const extractNextLesson = (
  markdown: string,
  sections: readonly MarkdownSection[],
): string | undefined => {
  for (const line of markdown.split(/\r?\n/)) {
    const text = line.replace(/\*\*/g, '').trim();
    const next = text.match(
      /^(?:tomorrow(?:\/next)?(?:\s*\([^)]*\))?|next week(?:\s*\([^)]*\))?):\s*(.+)$/i,
    );
    if (next) return next[1]!.trim();
  }
  const nextSection = sections.find((section) => /^next(?: week)?$/i.test(section.title));
  return nextSection?.markdown || undefined;
};

const extractInlineField = (markdown: string, label: string): string | undefined => {
  const expression = new RegExp(
    `^\\s*(?:>\\s*)?(?:\\*\\*)?${label}:?(?:\\*\\*)?\\s*(.+?)\\s*$`,
    'i',
  );
  return markdown
    .split(/\r?\n/)
    .map((line) => line.match(expression)?.[1]?.trim())
    .find((value): value is string => value !== undefined);
};

const parseStudyMinutes = (markdown: string, source: string): number => {
  const studyLine = markdown.match(/^\*\*Study time:\*\*(.*)$/im)?.[1];
  if (!studyLine) throw new LessonContentError(source, 'missing "**Study time:**" metadata.');

  const hours = studyLine.match(/~?\s*(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/i);
  if (hours) return Math.round(Number(hours[1]) * 60);
  const minutes = studyLine.match(/~?\s*(\d+)\s*(?:minutes?|mins?|m)\b/i);
  if (minutes) return Number(minutes[1]);
  throw new LessonContentError(source, 'could not parse the study time in minutes or hours.');
};

const parseLessonCoordinates = (
  source: string,
  markdown: string,
): { id: string; week: number; day: number; title: string } => {
  const file = source.replace(/\\/g, '/').match(/^week-(\d+)\/day-(\d+)(-optional)?\.md$/i);
  if (!file) {
    throw new LessonContentError(source, 'expected a path shaped like week-NN/day-N.md.');
  }

  const week = Number(file[1]);
  const day = Number(file[2]);

  // Optional lessons are titled "# Week N · Optional: Title". Their position comes from the
  // file name (day-N-optional.md sits after day N), so the heading carries no day number.
  if (file[3]) {
    const optionalHeading = markdown.match(
      /^#\s+Week\s+(\d+)\b[^:\n]*?\bOptional\s*:\s*(.+?)\s*$/imu,
    );
    if (!optionalHeading) {
      throw new LessonContentError(
        source,
        'missing an optional lesson title like "# Week 1 · Optional: Lesson title".',
      );
    }
    if (Number(optionalHeading[1]) !== week) {
      throw new LessonContentError(
        source,
        `path identifies Week ${week}, but the title identifies Week ${optionalHeading[1]}.`,
      );
    }
    return {
      id: `week-${week}-day-${day}-optional`,
      week,
      day,
      title: optionalHeading[2]!.trim(),
    };
  }

  const heading = markdown.match(/^#\s+Week\s+(\d+)\b.*?\bDay\s+(\d+)\s*:\s*(.+?)\s*$/imu);
  if (!heading) {
    throw new LessonContentError(source, 'missing a title like "# Week 1 · Day 1: Lesson title".');
  }
  if (Number(heading[1]) !== week || Number(heading[2]) !== day) {
    throw new LessonContentError(
      source,
      `path identifies Week ${week} Day ${day}, but the title identifies Week ${heading[1]} Day ${heading[2]}.`,
    );
  }

  return {
    id: `week-${week}-day-${day}`,
    week,
    day,
    title: heading[3]!.trim(),
  };
};

export const parseLessonMarkdown = (source: string, input: string): MarkdownLessonContent => {
  const markdown = input.replace(/^\uFEFF/, '');
  const coordinates = parseLessonCoordinates(source, markdown);
  const document = splitMarkdownSections(markdown);
  const sourceSections = document.sections;
  if (sourceSections.length === 0) {
    throw new LessonContentError(source, 'lesson has no level-two Markdown sections.');
  }

  const objectivesSection = sourceSections.find((section) =>
    /^what you'll (?:learn|do) today$/i.test(section.title),
  );
  const learningObjectives = objectivesSection ? extractListItems(objectivesSection.markdown) : [];
  const nextLesson = extractNextLesson(markdown, sourceSections);
  const keyIdea = extractKeyIdea(markdown);
  const doneWhen = extractDoneWhen(sourceSections);
  const microChallenge = extractInlineField(markdown, 'micro[- ]challenge');
  const hint = extractInlineField(markdown, 'hint');
  const quizQuestions = parseQuizQuestions(sourceSections, source);
  const ids = sectionIds(sourceSections);
  if (new Set(ids).size !== ids.length) {
    throw new LessonContentError(source, 'two sections have the same name.');
  }
  const sections: MarkdownLessonSection[] = sourceSections.map((section, index) => ({
    id: ids[index]!,
    kind: sectionKind(section.title),
    title: section.title,
    markdown: section.markdown,
  }));
  const candidate = {
    ...coordinates,
    estimatedMinutes: parseStudyMinutes(markdown, source),
    learningObjectives,
    sections,
    ...(document.introMarkdown ? { introMarkdown: document.introMarkdown } : {}),
    ...(nextLesson ? { nextLesson } : {}),
    ...(keyIdea ? { keyIdea } : {}),
    ...(doneWhen ? { doneWhen } : {}),
    ...(microChallenge ? { microChallenge } : {}),
    ...(hint ? { hint } : {}),
    ...(quizQuestions ? { quizQuestions } : {}),
  };
  const parsed = MarkdownLessonContentSchema.safeParse(candidate);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'lesson'}: ${issue.message}`)
      .join('; ');
    throw new LessonContentError(source, problems);
  }
  return parsed.data;
};

export const loadLessonCatalog = async (lessonRoot: string): Promise<MarkdownLessonContent[]> => {
  let weekEntries;
  try {
    weekEntries = await readdir(lessonRoot, { withFileTypes: true });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'unreadable lesson directory';
    throw new LessonContentError(lessonRoot, detail);
  }

  const lessons: MarkdownLessonContent[] = [];
  const weekDirectories = weekEntries
    .filter((entry) => entry.isDirectory() && /^week-\d{2}$/i.test(entry.name))
    .sort((left, right) => left.name.localeCompare(right.name, undefined, { numeric: true }));

  for (const weekDirectory of weekDirectories) {
    const weekPath = join(lessonRoot, weekDirectory.name);
    let dayEntries;
    try {
      dayEntries = await readdir(weekPath, { withFileTypes: true });
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'unreadable week directory';
      throw new LessonContentError(weekDirectory.name, detail);
    }

    for (const entry of dayEntries) {
      if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.md')) continue;
      if (!/^day-\d+(?:-optional)?\.md$/i.test(entry.name)) {
        throw new LessonContentError(
          `${weekDirectory.name}/${entry.name}`,
          'expected a Markdown filename shaped like day-N.md or day-N-optional.md.',
        );
      }
      const relativePath = `${weekDirectory.name}/${entry.name}`;
      let markdown: string;
      try {
        markdown = await readFile(join(weekPath, entry.name), 'utf8');
      } catch (error) {
        const detail = error instanceof Error ? error.message : 'unreadable lesson file';
        throw new LessonContentError(relativePath, detail);
      }
      lessons.push(parseLessonMarkdown(relativePath, markdown));
    }
  }

  const parsed = lessons.sort(
    (left, right) =>
      left.week - right.week ||
      left.day - right.day ||
      Number(left.id.endsWith('-optional')) - Number(right.id.endsWith('-optional')),
  );
  const ids = new Set<string>();
  for (const lesson of parsed) {
    if (ids.has(lesson.id)) {
      throw new LessonContentError(lesson.id, 'duplicate lesson ID.');
    }
    ids.add(lesson.id);
  }

  const catalog = MarkdownLessonCatalogSchema.safeParse(parsed.map(toLessonCatalogEntry));
  if (!catalog.success) {
    const problems = catalog.error.issues
      .map((issue) => `${issue.path.join('.') || 'catalog'}: ${issue.message}`)
      .join('; ');
    throw new LessonContentError(lessonRoot, problems);
  }

  return parsed;
};

export const toLessonCatalogEntry = (
  lesson: MarkdownLessonContent,
): MarkdownLessonCatalogEntry => ({
  id: lesson.id,
  week: lesson.week,
  day: lesson.day,
  title: lesson.title,
  estimatedMinutes: lesson.estimatedMinutes,
  learningObjectives: lesson.learningObjectives,
});
