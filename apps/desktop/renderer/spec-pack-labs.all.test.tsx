// @vitest-environment jsdom
// Every Spec Pack lab: a valid definition, its real tool as the only thing in the workspace,
// and a full round (work in the tool, then a saved score).
import { useState, type ComponentType } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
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
  PhaseThreePipelineTools,
  PhaseThreeStackTools,
} from './PhaseThreeTools.js';
import { PhaseFourTools } from './PhaseFourTools.js';
import { PhaseFiveTools } from './PhaseFiveTools.js';
import { PhaseSixTools } from './PhaseSixTools.js';
import { LAB_FORMATS, readCaseLog } from './lab-engine.js';
import { SpecPackLabPage } from './SpecPackLabPage.js';
import { SpecPackToolAccessProvider } from './SpecPackToolFrame.js';
import {
  LAB_PROMPTING_TABS,
  SPEC_PACK_LABS,
  readLabAttempts,
  type SpecPackLab,
} from './spec-pack-labs.js';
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
  prompting: PhaseFourTools,
  workflow: PhaseFiveTools,
  'full-stack': PhaseSixTools,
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

const Harness = ({ lab, scorer }: { lab: SpecPackLab; scorer: ScorerTestApi }) => {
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

afterEach(cleanup);

describe.each(SPEC_PACK_LABS.map((lab) => [lab.toolId, lab] as const))('lab %s', (toolId, lab) => {
  it('has a complete definition and a valid rubric', () => {
    expect(SPEC_PACK_TOOLS.some(({ id }) => id === toolId)).toBe(true);
    expect(PublicRubricSchema.safeParse(lab.rubric).success).toBe(true);
    expect(lab.rubric.id).toBe(`lab-${toolId}`);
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
          toolId === 'diff-reviewer'
          ? 6
          : 8,
      );
      expect(new Set(lab.cases.map((c) => c.id)).size).toBe(lab.cases.length);
      for (const tier of [1, 2, 3]) expect(lab.cases.some((c) => c.tier === tier)).toBe(true);
      for (const item of lab.cases) expect(item.answerKey.trim()).not.toBe('');
    }
  });

  it('shows only its own tool in the workspace, and scores the work done in it', async () => {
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
    if (lab.cases) {
      // A case lab scores against the case in play, and records it in the case log.
      expect(scored.submission).toContain('Grading key for this case');
      expect(readCaseLog(latest.toolSessions[toolId]).map((r) => r.score)).toEqual([75]);
    }
  });
});
