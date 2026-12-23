// What the Scorer reads for every case of every lab: each question in words, with the answer.
import { describe, expect, it } from 'vitest';
import { SpecPackContentSchema } from '@learn-to-vibe-code/shared';
import { apiPracticeProgress } from './ApiBuilder.js';
import { authPracticeProgress } from './AuthFlowSimulator.js';
import { buildLoopPracticeProgress } from './BuildLoopTracker.js';
import { componentPracticeProgress } from './ComponentPlayground.js';
import { dataModelPracticeProgress } from './DataModeler.js';
import { diffReviewPracticeProgress } from './DiffReviewer.js';
import { handoffPracticeProgress } from './HandoffNotes.js';
import { ideaPracticeProgress } from './IdeaToSpec.js';
import { mvpPracticeProgress } from './MvpCutter.js';
import { paymentPracticeProgress } from './PaymentSandbox.js';
import { prdPracticeProgress } from './PrdBuilder.js';
import { promptAnatomyPracticeProgress } from './PromptAnatomyBuilder.js';
import { promptGauntletPracticeProgress } from './PromptGauntlet.js';
import { promptLibraryPracticeProgress } from './PromptLibrary.js';
import { rulesFilePracticeProgress } from './RulesFileEditor.js';
import { schemaPracticeProgress } from './SchemaMigrationLab.js';
import { stackChooserPracticeProgress } from './StackChooser.js';
import { stackPracticeProgress } from './StackExplorer.js';
import { storiesFlowPracticeProgress } from './StoriesFlowMapper.js';
import { testWriterPracticeProgress } from './TestWriter.js';
import { wireframePracticeProgress } from './WireframeBoard.js';
import { practiceQuestions, practiceUnfinished, type PracticeQuestion } from './practice-work.js';
import { SPEC_PACK_LABS, describeToolWork, labFor, unfinishedWork } from './spec-pack-labs.js';

/** Each tool's own marking of a case: the judge of whether the table asks the right things. */
type Marking = (session: Record<string, string>, item: never) => object;
const MARKING: Partial<Record<string, Marking>> = {
  'api-builder': apiPracticeProgress,
  'auth-flow-simulator': authPracticeProgress,
  'build-loop-tracker': buildLoopPracticeProgress,
  'component-playground': componentPracticeProgress,
  'data-modeler': dataModelPracticeProgress,
  'diff-reviewer': diffReviewPracticeProgress,
  'handoff-notes': handoffPracticeProgress,
  'idea-to-spec': ideaPracticeProgress,
  'mvp-cutter': mvpPracticeProgress,
  'payment-sandbox': paymentPracticeProgress,
  'prd-builder': prdPracticeProgress,
  'prompt-anatomy': promptAnatomyPracticeProgress,
  'prompt-gauntlet': promptGauntletPracticeProgress,
  'prompt-library': promptLibraryPracticeProgress,
  'rules-file-editor': rulesFilePracticeProgress,
  'schema-migration-lab': schemaPracticeProgress,
  'stack-chooser': stackChooserPracticeProgress,
  'stack-explorer': stackPracticeProgress,
  'user-stories-flow': storiesFlowPracticeProgress,
  'test-writer': testWriterPracticeProgress,
  'wireframe-board': wireframePracticeProgress,
};

const wrong = ({ shape, options, right }: PracticeQuestion): string[] =>
  shape === 'order' ? [...right].reverse() : [options.find(({ id }) => !right.includes(id))!.id];

/** A saved session with every question answered, and every Check button pressed. */
const answered = (caseId: string, questions: readonly PracticeQuestion[], good: boolean) => {
  const rows: Record<string, Record<string, string>> = {};
  const session: Record<string, string> = { labCase: caseId, labMode: 'practice' };
  for (const question of questions) {
    const ids = good ? [...question.right] : wrong(question);
    session[`${question.field}Checked`] = 'true';
    if (question.row) (rows[question.field] ??= {})[question.row] = ids[0]!;
    else session[question.field] = question.shape === 'one' ? ids[0]! : JSON.stringify(ids);
  }
  for (const [field, value] of Object.entries(rows)) session[field] = JSON.stringify(value);
  // Two tools press one Check button for a list and a decision together.
  for (const field of ['practiceDiffChecked', 'practiceReviewChecked', 'practiceRulingsChecked'])
    session[field] = 'true';
  return session;
};

const work = (toolId: string, session: Record<string, string>, forScorer = true) =>
  describeToolWork(
    labFor(toolId as never)!,
    SpecPackContentSchema.parse({
      projectName: 'Test',
      toolSessions: { [toolId]: session },
      outputs: {
        pipelineSheet: '',
        prd: '',
        storiesAndFlow: '',
        mvpList: '',
        schemaSql: '',
        architecture: '',
        wireframes: '',
        interview: '',
      },
    }),
    forScorer,
  );

const labs = SPEC_PACK_LABS.filter((lab) => MARKING[lab.toolId]);
const cases = labs.flatMap((lab) =>
  lab.cases!.map((item) => [`${lab.toolId}: ${item.title}`, lab, item] as const),
);

describe('what the Scorer reads', () => {
  it('covers every lab that saves practice answers as codes', () => {
    expect(labs).toHaveLength(Object.keys(MARKING).length);
    // One definition for each lab: a second one would hold other questions.
    expect(new Set(SPEC_PACK_LABS.map(({ toolId }) => toolId)).size).toBe(SPEC_PACK_LABS.length);
    // Any other lab with an own project and cases marks its practice itself.
    const others = SPEC_PACK_LABS.filter(
      (lab) => lab.keepFields && lab.cases && !lab.localPractice && !MARKING[lab.toolId],
    );
    expect(others.map(({ toolId }) => toolId)).toEqual([]);
  });

  it.each(cases)('%s', (_, lab, item) => {
    const questions = practiceQuestions(lab.toolId, { labCase: item.id })!;
    for (const { right, options, ask } of questions) {
      expect(ask.trim()).not.toMatch(/^$|^undefined|: undefined|undefined$/);
      for (const id of right) expect(options.map((option) => option.id)).toContain(id);
    }

    const good = answered(item.id, questions, true);
    // The tool itself says that every step is right, so no question is missing or misread.
    const marks = Object.entries(MARKING[lab.toolId]!(good, item as never)).filter(([key]) =>
      key.endsWith('Right'),
    );
    expect(marks.length).toBeGreaterThan(1);
    for (const [step, right] of marks) expect(right, step).toBe(true);
    const best = work(lab.toolId, good);
    expect(best.match(/\(right\)$/gm)).toHaveLength(questions.length);
    expect(best).not.toMatch(/\(wrong\)|not answered|"[a-z]\d+":/);
    expect(best.length).toBeLessThan(20_000);
    const summary = 'Plan: 0/4\nAttempts: 3\nHints used: 1\nCase: open';
    const tried = work(lab.toolId, { ...good, practiceResult: summary });
    expect(tried).toMatch(/\nAttempts: 3\nHints used: 1$/);
    expect(tried).not.toContain('Case: open');
    for (const { ask } of questions) expect(best).toContain(ask);
    expect(unfinishedWork(lab, good)).toEqual([]);

    const bad = work(lab.toolId, answered(item.id, questions, false));
    expect(bad.match(/\(wrong\)$/gm)).toHaveLength(questions.length);
  });

  it('keeps an unfinished case from being scored, and says which step is left', () => {
    const lab = labFor('build-loop-tracker')!;
    const session = { labMode: 'practice', practicePlan: '{"p1":"keep"}' };
    expect(practiceUnfinished(lab.toolId, session)[0]).toBe('Plan (3 left)');
    expect(unfinishedWork(lab, session)).toHaveLength(3);
    // The learner's own project has no fixed end.
    expect(unfinishedWork(lab, { ...session, labMode: 'own' })).toEqual([]);
  });

  it('tells the Guide the answers but not which ones are wrong', () => {
    const session = { labMode: 'practice', practicePlan: '{"p1":"keep"}' };
    expect(work('build-loop-tracker', session)).toContain('(right)');
    expect(work('build-loop-tracker', session, false)).not.toMatch(/\(right\)|\(wrong\)/);
  });

  it('sends the drill questions, and only the summary where a tool keeps option numbers', () => {
    const drill = work('code-reader', {
      answers: '[{"id":"basket-print","answer":"27","right":true,"hint":true}]',
    });
    expect(drill).toMatch(
      /Question \(basket-print\): .+\n {2}Learner's answer: 27 \(right, with a hint\)/,
    );
    expect(work('check-runner', { sorts: '{"unused":0}', result: 'Findings: …' })).toBe(
      'Findings: …',
    );
    // A long log can never push the summary over the limit.
    expect(work('terminal-sandbox', { fs: 'x'.repeat(23_000), result: 'Missions' })).toMatch(
      /^result:\nMissions/,
    );
  });
});
