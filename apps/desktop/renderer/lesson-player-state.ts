import {
  lessonStepSections,
  type LessonTabId,
  type LessonPlayerState,
  type MarkdownLessonContent,
  type MarkdownLessonSection,
} from '@learn-to-vibe-code/shared';

const lessonTabs: LessonTabId[] = ['lesson', 'practice', 'quiz', 'notes'];

export const nextLessonTab = (current: LessonTabId, key: string): LessonTabId | null => {
  const index = lessonTabs.indexOf(current);
  if (key === 'Home') return lessonTabs[0] ?? null;
  if (key === 'End') return lessonTabs[lessonTabs.length - 1] ?? null;
  if (key === 'ArrowRight') return lessonTabs[(index + 1) % lessonTabs.length] ?? null;
  if (key === 'ArrowLeft')
    return lessonTabs[(index - 1 + lessonTabs.length) % lessonTabs.length] ?? null;
  return null;
};

export const lessonSteps = (lesson: MarkdownLessonContent): MarkdownLessonSection[] =>
  lessonStepSections(lesson.sections);

export const moveLessonStep = (
  state: LessonPlayerState,
  steps: MarkdownLessonSection[],
  direction: -1 | 1,
): LessonPlayerState => {
  if (steps.length === 0) return state;
  const currentIndex = steps.findIndex((section) => section.id === state.activeSectionId);
  const index = currentIndex < 0 ? 0 : currentIndex;
  const completed = new Set(state.completedSectionIds);

  if (direction < 0) {
    const previous = steps[Math.max(0, index - 1)];
    return previous ? { ...state, activeSectionId: previous.id } : state;
  }

  const current = steps[index];
  if (current) completed.add(current.id);
  const next = steps[index + 1];
  if (!next) return { ...state, completedSectionIds: [...completed], activeTab: 'practice' };
  return { ...state, completedSectionIds: [...completed], activeSectionId: next.id };
};

export const updateQuizAnswer = (
  state: LessonPlayerState,
  questionId: string,
  update: Partial<NonNullable<LessonPlayerState['quizAnswers']>[number]>,
): LessonPlayerState => {
  const answers = [...(state.quizAnswers ?? [])];
  const index = answers.findIndex((answer) => answer.questionId === questionId);
  const current = answers[index] ?? {
    questionId,
    answer: '',
    modelAnswerRevealed: false,
    selfAssessment: null,
  };
  const updated = { ...current, ...update };
  if (index >= 0) answers[index] = updated;
  else answers.push(updated);
  return { ...state, quizAnswers: answers };
};
