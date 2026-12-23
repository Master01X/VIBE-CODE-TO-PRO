// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  WEEKLY_TEST_CONCEPTS,
  WEEKLY_TEST_PARTS,
  computeScore,
  type MarkdownLessonCatalogEntry,
  type TutorMessage,
} from '@learn-to-vibe-code/shared';
import { LabChat } from './LabChat.js';
import { labFor } from './spec-pack-labs.js';
import { TutorPanel } from './TutorPanel.js';
import { WeeklyTestScreen } from './WeeklyTestScreen.js';
import { OPEN_WEEKLY_TEST_EVENT } from './WeeklyTestNotice.js';
import {
  endWeeklyTest,
  noteLessonOpened,
  readWeeklyTests,
  startWeeklyTest,
} from './weekly-test-session.js';
import { loadWeeklyTestPasses } from './weekly-test-storage.js';

type ScorerRequest = Parameters<Window['learnToVibeCode']['submitForScore']>[0];
const concepts = (week: number) => WEEKLY_TEST_CONCEPTS[week]!;
const catalog = [
  ...Object.values(WEEKLY_TEST_CONCEPTS).flat(),
  ...Object.values(WEEKLY_TEST_PARTS).flatMap(({ write, solve }) => [...write, ...solve.topics]),
]
  .flatMap(({ lessonIds }) => lessonIds)
  .map((id) => ({ id, week: 1, day: 1, title: `Title of ${id}` })) as MarkdownLessonCatalogEntry[];

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const open = (week: number) => {
  const calls = { onBack: vi.fn(), onOpenLesson: vi.fn() };
  render(<WeeklyTestScreen week={week} catalog={catalog} {...calls} />);
  return calls;
};
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));

/** Answers one question at a time, as a learner would. */
const answerAll = (right: boolean) => {
  const { questions } = readWeeklyTests().current!.attempt;
  questions.forEach((question, index) => {
    const option = question.options.find(({ id }) => (id === question.correctOptionId) === right)!;
    screen.getByRole('group', { name: question.prompt });
    click(option.text);
    if (index < questions.length - 1) click('Next question');
  });
};
const ANSWER = 'I decide the rule on a calm day, so that nothing is left to decide at night.';
/** A Scorer that gives every answer the same mark. */
const scorer = (mark: number, fail?: (call: number) => boolean) => {
  let call = 0;
  const submitForScore = vi.fn(async (request: ScorerRequest) => {
    call += 1;
    const { requestId, rubric, submission } = request.payload;
    const output = {
      dimensions: rubric.dimensions.map(({ id }) => ({
        dimensionId: id,
        score: mark,
        evidence: ANSWER,
      })),
      strengths: ['Clear moment.'],
      gaps: ['The check is missing.'],
      nextAction: 'Add a check to your rule.',
    };
    return {
      schemaVersion: request.schemaVersion,
      payload: fail?.(call)
        ? { status: 'pending' as const, requestId, reason: 'offline' as const }
        : {
            status: 'scored' as const,
            requestId,
            score: computeScore(output, rubric, submission),
          },
    };
  });
  vi.stubGlobal('learnToVibeCode', { submitForScore });
  return submitForScore;
};
const write = (text: string) =>
  fireEvent.change(screen.getByRole('textbox'), { target: { value: text } });
const writeAll = () => {
  for (let index = 0; index < 4; index += 1) {
    write(ANSWER);
    if (index < 3) click('Next question');
  }
};
const reachTheEnd = (right = true) => {
  click(/^(Start the test|Retake the test|Practise again)$/);
  answerAll(right);
  click('Go to part 2');
  writeAll();
  click('Go to part 3');
  click('Go to the questions');
  writeAll();
};
/** A whole test: parts 2 and 3 get the same mark from a stand-in Scorer. */
const take = async (right: boolean, mark = right ? 100 : 0) => {
  scorer(mark);
  reachTheEnd(right);
  await act(async () => click('Submit test'));
};

describe('weekly test page', () => {
  it('shows what the test covers first, and goes back to the course map', () => {
    const { onBack } = open(4);
    for (const { label } of concepts(4)) expect(screen.getByText(label)).toBeTruthy();
    expect(screen.getByText('The rules')).toBeTruthy();
    expect(readWeeklyTests().current).toBeNull();
    // In the side pane, in the title row (narrow windows only) and in the bottom row.
    const back = screen.getAllByRole('button', { name: /Course map$/ });
    for (const item of back) fireEvent.click(item);
    expect(back).toHaveLength(3);
    expect(onBack).toHaveBeenCalledTimes(3);
  });

  it('asks one question at a time and lists what is left before the next part', () => {
    open(4);
    click('Start the test');
    const all = concepts(4).length;
    expect(screen.getByText(`Question 1 of ${all}`)).toBeTruthy();
    expect(screen.getAllByRole('group')).toHaveLength(1);
    expect(screen.queryByText('The rules')).toBeNull();
    expect(button('Go to part 2').disabled).toBe(true);
    expect(screen.getAllByRole('button', { name: /^Go to question/ })).toHaveLength(all);
    click('Go to question 3');
    expect(screen.getByText(`Question 3 of ${all}`)).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('group'));
    click('Go to question 1');
    answerAll(true);
    expect(button('Go to part 2').disabled).toBe(false);
  });

  it.each(Object.keys(WEEKLY_TEST_CONCEPTS).map(Number))(
    'passes week %i with every right answer, and saves the pass',
    async (week) => {
      open(week);
      await take(true);
      expect(screen.getByText('Score: 100% · Passed')).toBeTruthy();
      expect(loadWeeklyTestPasses()[week]).toMatchObject({ score: 100, attemptNumber: 1 });
      expect(readWeeklyTests().current).toBeNull();
    },
  );

  it('keeps the answers when the learner leaves, and opens on the next question', () => {
    open(4);
    click('Start the test');
    const [first] = readWeeklyTests().current!.attempt.questions;
    click(first!.options[0]!.text);
    cleanup();
    open(4);
    expect(screen.getByText(`Question 2 of ${concepts(4).length}`)).toBeTruthy();
    click('Previous question');
    expect(button(first!.options[0]!.text).getAttribute('aria-pressed')).toBe('true');
  });

  it('opens the retake only after a named lesson is opened, and hides right answers', async () => {
    const { onOpenLesson } = open(4);
    await take(false);
    expect(screen.getByText('Score: 0% · Not passed')).toBeTruthy();
    expect(loadWeeklyTestPasses()[4]).toBeUndefined();
    for (const { correct } of concepts(4).flatMap(({ questions }) => questions))
      expect(screen.queryByText(correct)).toBeNull();
    expect(button('Retake the test').disabled).toBe(true);

    const lessonId = concepts(4)[0]!.lessonIds[0]!;
    click(/^Week 4 Day 1 ·/);
    expect(onOpenLesson).toHaveBeenCalledWith(lessonId);
    act(() => noteLessonOpened('week-12-day-7'));
    expect(button('Retake the test').disabled).toBe(true);
    act(() => noteLessonOpened(lessonId));
    expect(button('Retake the test').disabled).toBe(false);

    const before = readWeeklyTests().weeks[4]!.last.questions.map(({ prompt }) => prompt);
    await take(true);
    readWeeklyTests().weeks[4]!.last.questions.forEach(({ prompt }, index) =>
      expect(prompt).not.toBe(before[index]),
    );
    expect(loadWeeklyTestPasses()[4]).toMatchObject({ score: 100, attemptNumber: 2 });
    expect(readWeeklyTests().weeks[4]!.tries.map(({ score }) => score)).toEqual([0, 100]);
  });

  it('never locks a retake behind lessons the course does not have', async () => {
    render(<WeeklyTestScreen week={4} catalog={[]} onBack={vi.fn()} onOpenLesson={vi.fn()} />);
    await take(false);
    expect(button('Retake the test').disabled).toBe(false);
  });

  it('keeps a pass when a practice run fails', async () => {
    open(7);
    await take(true);
    await take(false);
    expect(loadWeeklyTestPasses()[7]?.score).toBe(100);
    expect(button('Practise again').disabled).toBe(false);
  });

  it('asks before it ends a test, and records it without a score', () => {
    open(7);
    click('Start the test');
    click('End the test');
    expect(readWeeklyTests().current).not.toBeNull();
    click('Yes, end the test');
    expect(readWeeklyTests().weeks[7]!.tries).toEqual([{ attemptNumber: 1, score: null }]);
    expect(button('Start the test')).toBeTruthy();
  });

  it('keeps an open test for each week, with its answers', () => {
    open(7);
    click('Start the test');
    const kept = readWeeklyTests().current!.attempt.questions[0]!.options[0]!.text;
    click(kept);
    cleanup();

    // Another week starts at once; the first test waits.
    open(5);
    click('Start the test');
    expect(readWeeklyTests().current!.attempt.week).toBe(5);
    expect(readWeeklyTests().waiting.map(({ attempt }) => attempt.week)).toEqual([7]);
    cleanup();

    open(7);
    click('Continue the test');
    expect(screen.getByText(`Question 2 of ${concepts(7).length}`)).toBeTruthy();
    click('Previous question');
    expect(button(kept).getAttribute('aria-pressed')).toBe('true');
    // Ending one leaves the other open, so the Tutor stays off.
    click('End the test');
    click('Yes, end the test');
    expect(readWeeklyTests().current!.attempt.week).toBe(5);
    expect(readWeeklyTests().waiting).toEqual([]);
  });

  it('starts new questions at once after an old fail, beside an open test, and labels the old score', () => {
    open(1);
    click('Start the test');
    act(() => endWeeklyTest());
    const key = 'learn-to-vibe-code:weekly-test-sessions:v1';
    const saved = JSON.parse(window.localStorage.getItem(key)!);
    delete saved.weeks[1].last.set;
    saved.weeks[1].tries = [{ attemptNumber: 1, score: 67 }];
    saved.weeks[1].result = {
      passed: false,
      score: 67,
      passMark: 80,
      missedLessonIds: ['week-1-day-3'],
      missedConceptIds: ['week-1-concept-2'],
    };
    window.localStorage.setItem(key, JSON.stringify(saved));
    act(() => startWeeklyTest(2));
    cleanup();
    open(1);
    expect(screen.getByText('67% (old test)')).toBeTruthy();
    click('Start the test');
    expect(screen.getByText('Question 1 of 12')).toBeTruthy();
    expect(screen.getByText('67% (old test)')).toBeTruthy();
  });

  it('starts fresh when the week got new questions, and keeps the attempts and the pass', () => {
    startWeeklyTest(2);
    const key = 'learn-to-vibe-code:weekly-test-sessions:v1';
    const saved = JSON.parse(window.localStorage.getItem(key)!);
    // A test from before the week had three parts.
    delete saved.current.attempt.set;
    delete saved.weeks[2].last.set;
    saved.weeks[2].tries = [{ attemptNumber: 1, score: 33 }];
    saved.weeks[2].result = {
      passed: false,
      score: 33,
      passMark: 80,
      missedLessonIds: ['week-1-day-7'],
      missedConceptIds: ['week-2-concept-1'],
    };
    window.localStorage.setItem(key, JSON.stringify(saved));

    open(2);
    expect(readWeeklyTests().current).toBeNull();
    expect(button('Start the test').disabled).toBe(false);
    expect(screen.getByText('33% (old test)')).toBeTruthy();
    click('Start the test');
    expect(screen.getByText('Question 1 of 8')).toBeTruthy();
    expect(readWeeklyTests().current!.attempt.attemptNumber).toBe(2);
  });

  it('starts clean when the saved test is damaged', () => {
    window.localStorage.setItem(
      'learn-to-vibe-code:weekly-test-sessions:v1',
      '{"current":{"attempt":{"week":1}},"weeks":{"1":{"last":null}}}',
    );
    open(7);
    expect(button('Start the test')).toBeTruthy();
  });

  it('keeps the test going when this PC cannot save it, and says so', () => {
    const save = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    open(7);
    click('Start the test');
    expect(screen.getByRole('alert').textContent).toContain('could not be saved');
    expect(screen.getByText(`Question 1 of ${concepts(7).length}`)).toBeTruthy();
    save.mockRestore();
    act(() => endWeeklyTest());
    expect(readWeeklyTests().current).toBeNull();
  });
});

describe('weekly test in three parts', () => {
  it('tests every topic once, in one part', () => {
    for (const [week, parts] of Object.entries(WEEKLY_TEST_PARTS)) {
      const labels = [...concepts(Number(week)), ...parts!.write, ...parts!.solve.topics].map(
        ({ label }) => label,
      );
      expect(new Set(labels).size).toBe(labels.length);
      open(Number(week));
      for (const label of labels) expect(screen.getByText(label)).toBeTruthy();
      cleanup();
    }
  });

  it('opens one part at a time, and only counts an answer that is long enough', () => {
    open(2);
    click('Start the test');
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(button('Go to part 2').disabled).toBe(true);
    answerAll(true);
    click('Go to part 2');
    write('Too short.');
    expect(screen.getByText('2 of at least 10 words')).toBeTruthy();
    expect(button('Go to part 3').disabled).toBe(true);
    writeAll();
    click('Go to part 3');
    expect(screen.getByRole('article', { name: 'The case' })).toBeTruthy();
    expect(button('Submit test').disabled).toBe(true);
    // The case comes first, alone; every question can open it again.
    expect(screen.queryByRole('textbox')).toBeNull();
    const { set } = readWeeklyTests().current!.attempt;
    const { story } = WEEKLY_TEST_PARTS[2]!.solve.problems[set! - 1]!;
    click('Go to the questions');
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
    expect(screen.queryByText(story)).toBeNull();
    click('Show the case');
    expect(screen.getByText(story)).toBeTruthy();
    click('Back to the case');
    expect(screen.getByRole('article', { name: 'The case' })).toBeTruthy();
    click('Back to part 2');
    expect(screen.queryByRole('article')).toBeNull();
    // Leaving and coming back opens the first part that is unfinished.
    cleanup();
    open(2);
    expect(screen.getByRole('article', { name: 'The case' })).toBeTruthy();
  });

  it('sends each question with its answer, then shows one score from the three parts', async () => {
    const submitForScore = scorer(80);
    open(2);
    reachTheEnd();
    await act(async () => click('Submit test'));

    expect(submitForScore).toHaveBeenCalledTimes(2);
    for (const [request] of submitForScore.mock.calls) {
      const { submission, rubric } = request.payload;
      expect(submission.match(/^Question \d: .+$/gm)).toHaveLength(4);
      expect(submission.split(ANSWER)).toHaveLength(5);
      for (const { description } of rubric.dimensions) expect(description).toContain('full answer');
    }
    expect(submitForScore.mock.calls[1]![0].payload.submission).toContain('The case');
    // 100 x 30% + 80 x 30% + 80 x 40%
    expect(screen.getByText('Score: 86% · Passed')).toBeTruthy();
    expect(screen.getAllByText('The check is missing.')).toHaveLength(2);
    expect(loadWeeklyTestPasses()[2]?.score).toBe(86);
  });

  it('never passes on part 1 alone', async () => {
    scorer(20);
    open(2);
    reachTheEnd();
    await act(async () => click('Submit test'));
    expect(screen.getByText('Score: 44% · Not passed')).toBeTruthy();
    expect(loadWeeklyTestPasses()[2]).toBeUndefined();
  });

  it('keeps the test and the first marks when the Scorer cannot be reached', async () => {
    const submitForScore = scorer(90, (call) => call === 2);
    open(2);
    reachTheEnd();
    await act(async () => click('Submit test'));
    expect(screen.getByRole('alert').textContent).toContain('Your answers are saved.');
    expect(readWeeklyTests().current).not.toBeNull();

    await act(async () => click('Submit test'));
    expect(submitForScore).toHaveBeenCalledTimes(3);
    const ids = submitForScore.mock.calls.map(([request]) => request.payload.rubric.id);
    expect(ids).toEqual(['week-2-test-write', 'week-2-test-solve', 'week-2-test-solve']);
    expect(screen.getByText('Score: 93% · Passed')).toBeTruthy();
  });

  it('asks for a new mark when a marked answer changes', async () => {
    const submitForScore = scorer(90, (call) => call === 2);
    open(2);
    reachTheEnd();
    await act(async () => click('Submit test'));
    click('Back to part 2');
    write(`${ANSWER} And I check it.`);
    click('Go to part 3');
    await act(async () => click('Submit test'));
    expect(submitForScore).toHaveBeenCalledTimes(4);
  });

  it('brings a new problem and new questions on each retake', async () => {
    scorer(20);
    open(2);
    const seen = new Set<string>();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      reachTheEnd(false);
      const { set } = readWeeklyTests().current!.attempt;
      seen.add(WEEKLY_TEST_PARTS[2]!.solve.problems[set! - 1]!.title);
      await act(async () => click('Submit test'));
      act(() => noteLessonOpened('week-1-day-7'));
    }
    expect(seen.size).toBe(3);
  });
});

describe('Tutor and Lab Guide during a weekly test', () => {
  const api = {
    sendTutorMessage: vi.fn(),
    cancelTutorRequest: vi.fn(),
    onTutorStream: () => () => {},
  };
  const lab = labFor('privacy-desk')!;
  const panels: [string, () => React.ReactElement][] = [
    [
      'The Tutor',
      () => (
        <TutorPanel
          api={api}
          lesson={
            { id: 'week-1-day-1', week: 1, day: 1, title: 'One', sections: [] } as unknown as null
          }
        />
      ),
    ],
    [
      'The Lab Guide',
      () => (
        <LabChat
          api={api}
          lab={lab}
          mode="coach"
          context=""
          saved=""
          onSave={(saved: string | TutorMessage[]) => void saved}
          label="Guide"
          assistantLabel="Guide"
          placeholder="Ask"
          empty={() => null}
        />
      ),
    ],
  ];

  it.each(panels)('%s is off until the test ends, and links back to it', (who, panel) => {
    startWeeklyTest(3);
    const opened = vi.fn();
    const listen = (event: Event) => opened((event as CustomEvent<number>).detail);
    window.addEventListener(OPEN_WEEKLY_TEST_EVENT, listen);
    render(panel());
    const box = screen.getByRole<HTMLTextAreaElement>('textbox');
    expect(box.disabled).toBe(true);
    expect(screen.getByText(`${who} is off while your Week 3 test is in progress.`)).toBeTruthy();
    click('Back to the test');
    expect(opened).toHaveBeenCalledWith(3);
    click('End the test');
    expect(box.disabled).toBe(true);
    click('Yes, end the test');
    expect(box.disabled).toBe(false);
    window.removeEventListener(OPEN_WEEKLY_TEST_EVENT, listen);
  });
});
