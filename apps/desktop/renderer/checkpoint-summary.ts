import type { LessonPlayerState, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import { diffWords, type DiffPart } from './manifesto-lint.js';

/** The parts of a lesson that a checkpoint can hold, in plain words. */
export interface CheckpointFact {
  key: string;
  label: string;
  value: string;
}

type LessonOutline = Pick<MarkdownLessonContent, 'sections'>;

const TAB_LABELS: Record<LessonPlayerState['activeTab'], string> = {
  lesson: 'Lesson',
  practice: 'Practice',
  quiz: 'Quiz',
  notes: 'Notes',
};

export const countWords = (text: string | undefined): number =>
  (text ?? '').trim().split(/\s+/).filter(Boolean).length;

const words = (text: string | undefined): string => {
  const count = countWords(text);
  return count === 0 ? 'Empty' : `${count} ${count === 1 ? 'word' : 'words'}`;
};

const stepTitle = (lesson: LessonOutline, id: string | null): string =>
  id === null ? 'Not started' : (lesson.sections.find((s) => s.id === id)?.title ?? id);

const lessonSteps = (lesson: LessonOutline) =>
  lesson.sections.filter((section) => section.kind === 'lesson');

const quizSummary = (state: LessonPlayerState): string => {
  const answers = state.quizAnswers ?? [];
  const answered = answers.filter((answer) => answer.answer.trim()).length;
  if (answered === 0) return 'None answered';
  const gotIt = answers.filter((answer) => answer.selfAssessment === 'got_it').length;
  return `${answered} answered · ${gotIt} marked got it`;
};

/** What a checkpoint holds, one line per part, for showing beside it and comparing two. */
export const describeCheckpoint = (
  state: LessonPlayerState,
  lesson: LessonOutline,
): CheckpointFact[] => {
  const steps = lessonSteps(lesson);
  const done = steps.filter((step) => state.completedSectionIds.includes(step.id)).length;
  return [
    { key: 'tab', label: 'Open tab', value: TAB_LABELS[state.activeTab] },
    { key: 'step', label: 'Current step', value: stepTitle(lesson, state.activeSectionId) },
    {
      key: 'done',
      label: 'Steps done',
      value: steps.length ? `${done} of ${steps.length}` : `${state.completedSectionIds.length}`,
    },
    { key: 'practice', label: 'Practice answers', value: words(state.practiceDraft) },
    { key: 'notes', label: 'Lesson notes', value: words(state.notes) },
    { key: 'quiz', label: 'Quiz', value: quizSummary(state) },
  ];
};

/**
 * The parts that differ between two checkpoints. Practice answers and notes count as
 * changed when their text differs, even if the word count is the same.
 */
export const compareCheckpoints = (
  earlier: LessonPlayerState,
  later: LessonPlayerState,
  lesson: LessonOutline,
): { label: string; earlier: string; later: string }[] => {
  const before = describeCheckpoint(earlier, lesson);
  const after = describeCheckpoint(later, lesson);
  const textChanged: Record<string, boolean> = {
    practice: (earlier.practiceDraft ?? '') !== (later.practiceDraft ?? ''),
    notes: (earlier.notes ?? '') !== (later.notes ?? ''),
    quiz: JSON.stringify(earlier.quizAnswers ?? []) !== JSON.stringify(later.quizAnswers ?? []),
    done:
      JSON.stringify([...earlier.completedSectionIds].sort()) !==
      JSON.stringify([...later.completedSectionIds].sort()),
  };
  return before.flatMap((fact, index) => {
    const other = after[index]!;
    const changed = fact.value !== other.value || textChanged[fact.key] === true;
    if (!changed) return [];
    const sameSummary = fact.value === other.value;
    return [
      {
        label: fact.label,
        earlier: fact.value,
        later: sameSummary ? `${other.value} (text edited)` : other.value,
      },
    ];
  });
};

export const CHECKPOINT_NAME_MAX = 80;

export interface CheckpointText {
  readonly key: string;
  readonly label: string;
  readonly parts: readonly DiffPart[];
}

/** The written work that differs, word by word: practice answers, notes and each quiz answer. */
export const compareCheckpointText = (
  earlier: LessonPlayerState,
  later: LessonPlayerState,
  lesson: Pick<MarkdownLessonContent, 'quizQuestions'>,
): CheckpointText[] => {
  const answer = (state: LessonPlayerState, id: string) =>
    state.quizAnswers?.find((item) => item.questionId === id)?.answer ?? '';
  const quiz = (lesson.quizQuestions ?? []).map((question, index) => ({
    key: `quiz-${question.id}`,
    label: `Quiz answer ${index + 1}`,
    before: answer(earlier, question.id),
    after: answer(later, question.id),
  }));
  return [
    {
      key: 'practice',
      label: 'Practice answers',
      before: earlier.practiceDraft ?? '',
      after: later.practiceDraft ?? '',
    },
    { key: 'notes', label: 'Lesson notes', before: earlier.notes ?? '', after: later.notes ?? '' },
    ...quiz,
  ]
    .filter(({ before, after }) => before !== after)
    .map(({ key, label, before, after }) => ({ key, label, parts: diffWords(before, after) }));
};

/** The learner's work in a state, without which tab or step happens to be open. */
const workOf = (state: LessonPlayerState): string =>
  JSON.stringify([
    state.practiceDraft ?? '',
    state.notes ?? '',
    [...state.completedSectionIds].sort(),
    [...(state.doneWhenCompletedIds ?? [])].sort(),
    (state.quizAnswers ?? [])
      .filter((item) => item.answer || item.modelAnswerRevealed)
      .map((item) => [item.questionId, item.answer, item.modelAnswerRevealed, item.selfAssessment])
      .sort(([left], [right]) => (String(left) < String(right) ? -1 : 1)),
  ]);

/** Whether two states hold the same work, so going from one to the other loses nothing. */
export const isSameWork = (left: LessonPlayerState, right: LessonPlayerState): boolean =>
  workOf(left) === workOf(right);
