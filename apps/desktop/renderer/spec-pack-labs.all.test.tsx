// @vitest-environment jsdom
// Every Spec Pack lab: a valid definition, its real tool as the only thing in the workspace,
// and a full round (work in the tool, then a saved score).
import { useState, type ComponentType, type ReactNode } from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  PublicRubricSchema,
  SPEC_PACK_TOOLS,
  SpecPackContentSchema,
  type SpecPackContent,
  type SpecPackPhaseId,
  type SpecPackToolId,
} from '@learn-to-vibe-code/shared';
import { PhaseOneTools } from './PhaseOneTools.js';
import { PhaseTwoDeveloperTools } from './PhaseTwoDeveloperTools.js';
import { PhaseTwoLiteracyTools } from './PhaseTwoLiteracyTools.js';
import {
  PhaseThreeDataTools,
  PhaseThreeInterviewTools,
  PhaseThreePipelineTools,
  PhaseThreeStackTools,
} from './PhaseThreeTools.js';
import { PhaseFourTools } from './PhaseFourTools.js';
import { PhaseFiveTools } from './PhaseFiveTools.js';
import { PhaseSixTools } from './PhaseSixTools.js';
import { PhaseSevenTools } from './PhaseSevenTools.js';
import { LAB_FORMATS, readCaseLog } from './lab-engine.js';
import { SpecPackLabPage } from './SpecPackLabPage.js';
import { SpecPackToolAccessProvider } from './SpecPackToolFrame.js';
import {
  LAB_PROMPTING_TABS,
  SPEC_PACK_LABS,
  labFor,
  readLabAttempts,
  unfinishedWork,
  type SpecPackLab,
} from './spec-pack-labs.js';
import { DATA_CASES } from './data-cases.js';
import { DEBUG_CASES } from './debug-cases.js';
import { GIT_CASES } from './git-cases.js';
import { HTTP_CASES, V2_MISSION } from './http-cases.js';
import { PROJECT_CASES } from './project-cases.js';
import { TERMINAL_CASES } from './terminal-cases.js';
import { practiceQuestions } from './practice-work.js';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import { updateUiMemory } from './ui-memory.js';
import type { ScorerTestApi } from './scorer-test.js';
import type { TutorTestApi } from './tutor-test.js';

const empty = SpecPackContentSchema.parse({
  projectName: 'Focus Garden',
  toolSessions: {},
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
});

const PHASE_TOOLS: Partial<Record<SpecPackPhaseId, ComponentType<SpecPackToolScreenProps>>> = {
  mindset: PhaseOneTools,
  literacy: PhaseTwoLiteracyTools,
  'developer-tools': PhaseTwoDeveloperTools,
  pipeline: PhaseThreePipelineTools,
  'data-wireframes': PhaseThreeDataTools,
  stack: PhaseThreeStackTools,
  interview: (props) => (
    <PhaseThreeInterviewTools
      {...props}
      onExport={vi.fn()}
      onPass={vi.fn()}
      readyToPass={false}
      tutorApi={tutor}
      scorerApi={{} as never}
    />
  ),
  prompting: PhaseFourTools,
  workflow: PhaseFiveTools,
  'full-stack': PhaseSixTools,
  security: PhaseSevenTools,
};

const tutor = {
  sendTutorMessage: vi.fn(async () => Promise.reject(new Error('offline'))),
  cancelTutorRequest: vi.fn(),
  onTutorStream: vi.fn(() => () => undefined),
} as unknown as TutorTestApi;

const fakeScorer = (lab: SpecPackLab) => ({
  submitForScore: vi.fn(async (request: { payload: { requestId: string } }) => ({
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: {
      status: 'scored',
      requestId: request.payload.requestId,
      score: {
        overallScore: 75,
        dimensions: lab.rubric.dimensions.map((dimension) => ({
          dimensionId: dimension.id,
          score: 75,
          evidence: 'practice',
        })),
        strengths: ['Clear.'],
        gaps: ['One item missed.'],
        nextAction: 'Look again at the last part.',
        verdict: 'pass',
      },
    },
  })),
});

let latest: SpecPackContent = empty;
let saveField: (toolId: SpecPackToolId, field: string, value: string) => void;

const Harness = ({
  lab,
  scorer,
  verdict,
}: {
  lab: SpecPackLab;
  scorer: ScorerTestApi;
  verdict?: ReactNode;
}) => {
  const [content, setContent] = useState(empty);
  latest = content;
  const phase = SPEC_PACK_TOOLS.find(({ id }) => id === lab.toolId)!.phase;
  const Phase = PHASE_TOOLS[phase]!;
  const onChangeToolField = (toolId: SpecPackToolId, field: string, value: string) =>
    setContent((current) => ({
      ...current,
      toolSessions: {
        ...current.toolSessions,
        [toolId]: { ...(current.toolSessions[toolId] ?? {}), [field]: value },
      },
    }));
  saveField = onChangeToolField;
  return (
    <SpecPackLabPage
      lab={lab}
      content={content}
      workspace={
        <SpecPackToolAccessProvider
          value={{
            isUnlocked: () => true,
            lessonTitle: () => 'Lesson',
            openLesson: vi.fn(),
            only: lab.toolId,
          }}
        >
          <Phase
            content={content}
            onChangeToolField={onChangeToolField}
            onChangeOutput={(id, value) =>
              setContent((current) => ({
                ...current,
                outputs: { ...current.outputs, [id]: value },
              }))
            }
            onChangeProjectName={() => undefined}
          />
        </SpecPackToolAccessProvider>
      }
      tutorApi={tutor}
      scorerApi={scorer}
      onChangeToolField={onChangeToolField}
      areaLabel="Work area"
      lessonTitle="Lesson"
      onBackToArea={vi.fn()}
      onOpenTeachingLesson={vi.fn()}
      onReturnToLesson={vi.fn()}
      verdict={verdict}
    />
  );
};

/** Fills every field and presses every button of the tool, like a learner trying it out. */
const workInTool = async (tool: HTMLElement) => {
  for (const field of [...tool.querySelectorAll<HTMLElement>('input, textarea, select')]) {
    if (field instanceof HTMLSelectElement) {
      const option = field.options[field.options.length - 1];
      if (option) fireEvent.change(field, { target: { value: option.value } });
    } else if ((field as HTMLInputElement).type === 'checkbox') {
      fireEvent.click(field);
    } else {
      fireEvent.change(field, { target: { value: 'Users plan tasks; title, due date' } });
      // Press Enter where the field is in a form (a terminal runs its command).
      if (field instanceof HTMLInputElement && field.form) fireEvent.submit(field.form);
    }
  }
  // Two passes: a tool can show more controls once one is used (a check desk for a picked
  // line), and the second pass presses only the buttons that appeared.
  const pressed = new Set<HTMLButtonElement>();
  for (let pass = 0; pass < 2; pass += 1) {
    for (const button of [...tool.querySelectorAll<HTMLButtonElement>('button')]) {
      if (button.disabled || pressed.has(button) || !button.isConnected) continue;
      pressed.add(button);
      await act(async () => {
        fireEvent.click(button);
      });
    }
  }
};

/** Saves an answer to every question of a practice case, as the tool would. */
const finishPractice = (toolId: SpecPackToolId) =>
  act(() => {
    const rows: Record<string, Record<string, string>> = {};
    for (const { field, row, shape, right } of practiceQuestions(
      toolId,
      latest.toolSessions[toolId],
    )!) {
      if (row) (rows[field] ??= {})[row] = right[0]!;
      else saveField(toolId, field, shape === 'one' ? right[0]! : JSON.stringify(right));
    }
    for (const [field, value] of Object.entries(rows))
      saveField(toolId, field, JSON.stringify(value));
  });

/** Older labs keep their own shapes: a finished case of each, as the tool saves it. */
const finishedSession = (toolId: SpecPackToolId): Record<string, unknown> => {
  const item = labFor(toolId)!.cases![0]!;
  const ids = (list: readonly { readonly id: string }[]) => list.map(({ id }) => id);
  const missions = (
    cases: readonly { missions: { id: string }[]; twistMissions: { id: string }[] }[],
  ) => ids([...cases[0]!.missions, ...cases[0]!.twistMissions]);
  const base = { labCase: item.id, labTwist: item.id };
  switch (toolId) {
    case 'assumption-hunter':
      return { ...base, flags: [{ id: 'a', text: 'x', question: 'Why?' }], rewrite: 'Build it' };
    case 'hallucination-spotter':
      return { ...base, rulings: { c: { verdict: 'fake', note: '' } } };
    case 'terminal-sandbox':
      return { ...base, done: missions(TERMINAL_CASES as never) };
    case 'git-playground':
      return { ...base, done: missions(GIT_CASES as never) };
    case 'http-explorer':
      return { ...base, missionsDone: ids([...HTTP_CASES[0]!.missions, V2_MISSION]) };
    case 'project-structure-explorer': {
      const { tickets, key } = PROJECT_CASES[0]!;
      const answer = { file: 'package.json', line: 1, note: '', noFile: false, reason: '' };
      return {
        ...base,
        answers: Object.fromEntries(ids([...tickets, key.twist]).map((id) => [id, answer])),
      };
    }
    case 'debug-lab': {
      const { causes, scenarios, patches, probes } = DEBUG_CASES[0]!;
      return {
        ...base,
        pinned: scenarios[0]!.id,
        probes: [{ line: probes[0]!.line, run: scenarios[0]!.id }],
        cause: causes[0],
        theory: 'I think it sets the count because of line 3.',
        tries: [{ patchId: patches[0]!.id, passCount: 1 }],
        kept: patches[0]!.id,
      };
    }
    default: {
      const { tasks } = DATA_CASES[0]!;
      const answers = Object.fromEntries(
        tasks.map((task) => [
          task.id,
          task.kind === 'path'
            ? task.path
            : task.kind === 'choice'
              ? String(task.correct)
              : task.answer,
        ]),
      );
      return {
        ...base,
        dataAnswers: answers,
        dataChecked: answers,
        dataAttempts: Object.fromEntries(ids(tasks).map((id) => [id, 1])),
      };
    }
  }
};

const FINISHED_BY_HAND = new Set<SpecPackToolId>([
  'assumption-hunter',
  'hallucination-spotter',
  'terminal-sandbox',
  'git-playground',
  'http-explorer',
  'project-structure-explorer',
  'debug-lab',
  'data-api-lab',
]);

const finishByHand = (toolId: SpecPackToolId) =>
  act(() => {
    for (const [field, value] of Object.entries(finishedSession(toolId)))
      saveField(toolId, field, typeof value === 'string' ? value : JSON.stringify(value));
  });

/** Plays a case to its end: one answer per question, every text box, then the next item. */
const finishCase = (tool: HTMLElement) => {
  const opened = new Set<Element>();
  for (let turn = 0; turn < 100 && screen.queryByText(/^Still to do: /); turn += 1) {
    const desk = tool.querySelector<HTMLElement>('.gate-desk, .lock-desk, .cr-prediction')!;
    if (desk.matches('.cr-prediction')) {
      const line = tool.querySelector('.cr-lines button[aria-pressed="false"]');
      const choice = desk.querySelector('.cr-options button:enabled');
      const forward = desk.querySelector('.bt.pr:enabled');
      if (forward) fireEvent.click(forward);
      else {
        // A code line, a choice, or both, depending on the round; then its Check button.
        if (choice) fireEvent.click(choice);
        const pick = line?.isConnected ? line : tool.querySelector('.cr-lines button');
        if (pick && !desk.querySelector('.cr-feedback')) fireEvent.click(pick);
        const reason = desk.querySelector('.cr-options button:enabled[aria-pressed="false"]');
        if (!choice && reason) fireEvent.click(reason);
      }
      continue;
    }
    const box = [...desk.querySelectorAll<HTMLInputElement>('input, textarea')].find(
      ({ value }) => !value,
    );
    const open = [...desk.querySelectorAll('[role="group"]')].find(
      (group) =>
        !group.querySelector('[aria-pressed="true"]') && group.querySelector('button:enabled'),
    );
    const elsewhere = [...tool.querySelectorAll('button:enabled')].find(
      (button) => !desk.contains(button) && !opened.has(button),
    );
    if (box) fireEvent.change(box, { target: { value: 'They could read my mail' } });
    else {
      const next =
        open?.querySelector('button:enabled') ??
        desk.querySelector('[data-many] button:enabled[aria-pressed="false"]') ??
        desk.querySelector('.bt.pr:enabled');
      if (!next && elsewhere) opened.add(elsewhere);
      fireEvent.click((next ?? elsewhere)!);
    }
  }
};

afterEach(cleanup);

describe.each(SPEC_PACK_LABS.map((lab) => [lab.toolId, lab] as const))('lab %s', (toolId, lab) => {
  it('has a complete definition and a valid rubric', () => {
    expect(SPEC_PACK_TOOLS.some(({ id }) => id === toolId)).toBe(true);
    expect(PublicRubricSchema.safeParse(lab.rubric).success).toBe(true);
    // An interview's own verdict is its interview score, on the interview rubric.
    if (lab.ownVerdict !== 'interview') expect(lab.rubric.id).toBe(`lab-${toolId}`);
    expect(lab.brief.what && lab.brief.why).toBeTruthy();
    expect(lab.brief.good.length).toBeGreaterThanOrEqual(3);
    expect(lab.turn.heading.trim()).not.toBe('');
    expect(lab.turn.instructions.trim()).not.toBe('');
    if (lab.cases) {
      // Enough cases to replay, at every level, each with its own id and grading key.
      expect(lab.cases.length).toBeGreaterThanOrEqual(
        toolId === 'data-api-lab' ||
          toolId === 'idea-to-spec' ||
          toolId === 'prd-builder' ||
          toolId === 'user-stories-flow' ||
          toolId === 'mvp-cutter' ||
          toolId === 'data-modeler' ||
          toolId === 'stack-explorer' ||
          toolId === 'stack-chooser' ||
          toolId === 'wireframe-board' ||
          toolId === 'prompt-anatomy' ||
          toolId === 'prompt-library' ||
          toolId === 'prompt-gauntlet' ||
          toolId === 'rules-file-editor' ||
          toolId === 'build-loop-tracker' ||
          toolId === 'tutor-interview' ||
          toolId === 'client-interview' ||
          toolId === 'final-spec-summary' ||
          toolId === 'spec-pack-review' ||
          toolId === 'diff-reviewer' ||
          toolId === 'test-writer' ||
          toolId === 'component-playground' ||
          toolId === 'api-builder' ||
          toolId === 'auth-flow-simulator' ||
          toolId === 'schema-migration-lab' ||
          toolId === 'payment-sandbox' ||
          toolId === 'handoff-notes' ||
          toolId === 'account-lockdown' ||
          toolId === 'agent-gatekeeper' ||
          toolId === 'check-runner' ||
          toolId === 'pull-request-desk' ||
          toolId === 'test-bench' ||
          toolId === 'flaw-spotter' ||
          toolId === 'privacy-desk' ||
          toolId === 'app-organizer'
          ? 6
          : 8,
      );
      expect(new Set(lab.cases.map((c) => c.id)).size).toBe(lab.cases.length);
      for (const tier of [1, 2, 3]) expect(lab.cases.some((c) => c.tier === tier)).toBe(true);
      for (const item of lab.cases) expect(item.answerKey.trim()).not.toBe('');
    }
  });

  it.skipIf(lab.ownVerdict === 'interview')(
    'shows only its own tool in the workspace, and scores the work done in it',
    async () => {
      const tab = LAB_PROMPTING_TABS[toolId];
      if (tab) updateUiMemory({ promptingToolTab: tab });
      const scorer = fakeScorer(lab);
      render(<Harness lab={lab} scorer={scorer as never} />);
      fireEvent.click(screen.getByRole('button', { name: 'Open the workspace' }));

      const tools = [...document.querySelectorAll<HTMLElement>('.lab-workspace [data-tool]')];
      expect(tools.map((tool) => tool.dataset.tool)).toEqual([toolId]);
      // Nothing else from the work area: every panel in the workspace belongs to this tool.
      const stray = [...document.querySelectorAll<HTMLElement>('.lab-workspace .pn')].filter(
        (panel) => !panel.closest('.sp-tool-solo'),
      );
      expect(stray.map((panel) => panel.textContent?.slice(0, 40))).toEqual([]);
      await workInTool(tools[0]!);
      if (unfinishedWork(lab, latest.toolSessions[toolId]).length) {
        // Part of a case is never scored: the page says what is left, and the button stays off.
        const verdict = screen.getByRole('button', {
          name: LAB_FORMATS[lab.format!].scoreAction,
        }) as HTMLButtonElement;
        expect(verdict.disabled).toBe(true);
        expect(screen.getByText(/^Still to do: /)).toBeTruthy();
        if (FINISHED_BY_HAND.has(toolId)) finishByHand(toolId);
        else if (lab.unfinished) finishCase(tools[0]!);
        else finishPractice(toolId);
        expect(screen.queryByText(/^Still to do: /)?.textContent).toBeUndefined();
      }
      // Pressing every button opens the practice cases; a lab that scores practice in the
      // tool shows its Scorer button only for the own project.
      if (lab.localPractice) {
        fireEvent.click(within(tools[0]!).getByRole('button', { name: 'Own project' }));
        // Its own notes sit on later stages of the guided flow: write in each stage.
        for (const stage of [
          ...tools[0]!.querySelectorAll<HTMLButtonElement>('.own-flow-stage button'),
        ]) {
          fireEvent.click(stage);
          for (const field of [
            ...tools[0]!.querySelectorAll<HTMLTextAreaElement>('.own-flow-editor textarea'),
          ]) {
            if (!field.disabled) {
              fireEvent.change(field, { target: { value: 'Users plan tasks; title, due date' } });
            }
          }
        }
      }

      const scoreButton = screen.getByRole('button', {
        name: lab.format ? LAB_FORMATS[lab.format].scoreAction : 'Score my work',
      });
      expect((scoreButton as HTMLButtonElement).disabled).toBe(false);
      fireEvent.click(scoreButton);
      await screen.findByRole('region', { name: 'Review and score' });
      const scored = scorer.submitForScore.mock.calls[0]![0].payload as unknown as {
        rubric: { id: string };
        submission: string;
      };
      expect(scored.rubric.id).toBe(lab.rubric.id);
      expect(scored.submission).toContain(
        `work in the ${SPEC_PACK_TOOLS.find(({ id }) => id === toolId)!.title} tool`,
      );
      expect(readLabAttempts(latest.toolSessions[toolId]).map((a) => a.score)).toEqual([75]);
      if (lab.cases && !lab.localPractice) {
        // A case lab scores against the case in play, and records it in the case log.
        expect(scored.submission).toContain('Grading key for this case');
        // No bare option codes: the Scorer reads questions and answers in words. (The terminal
        // and Git labs also send their files and commits, which are not option codes.)
        if (!FINISHED_BY_HAND.has(toolId) || lab.summaryOnly)
          expect(scored.submission).not.toMatch(/^ "[\w-]+": (0|1|2|3|"[a-z-]+"),?$/m);
        expect(readCaseLog(latest.toolSessions[toolId]).map((r) => r.score)).toEqual([75]);
      }
    },
  );
});

describe.each(
  SPEC_PACK_LABS.filter((lab) => lab.ownVerdict === 'interview').map(
    (lab) => [lab.toolId, lab] as const,
  ),
)('interview lab %s', (toolId, lab) => {
  it('shows only its own tool, and debriefs with the interview score, not the lab Scorer', () => {
    const scorer = fakeScorer(lab);
    render(<Harness lab={lab} scorer={scorer as never} verdict={<p>Interview score panel</p>} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open the workspace' }));
    const tools = [...document.querySelectorAll<HTMLElement>('.lab-workspace [data-tool]')];
    expect(tools.map((tool) => tool.dataset.tool)).toEqual([toolId]);
    const debrief = screen.getByRole('button', { name: 'Debrief me' }) as HTMLButtonElement;
    expect(debrief.disabled).toBe(false);
    fireEvent.click(debrief);
    expect(
      within(screen.getByRole('region', { name: 'Interview debrief' })).getByText(
        'Interview score panel',
      ),
    ).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Review and score' })).toBeNull();
    expect(scorer.submitForScore).not.toHaveBeenCalled();
  });

  it('scores practice cases in the workspace, with no lab Scorer button', () => {
    const scorer = fakeScorer(lab);
    render(<Harness lab={lab} scorer={scorer as never} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open the workspace' }));
    const tool = document.querySelector<HTMLElement>('.lab-workspace [data-tool]')!;
    fireEvent.click(within(tool).getByRole('button', { name: 'Practice cases' }));
    expect(screen.queryByRole('button', { name: 'Debrief me' })).toBeNull();
    expect(screen.getAllByText(/Practice cases are scored here in the workspace/)).toHaveLength(1);
    expect(scorer.submitForScore).not.toHaveBeenCalled();
  });
});
