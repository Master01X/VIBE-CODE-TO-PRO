// @vitest-environment jsdom
// Drives every field and button of every Spec Pack tool and checks that each tool saves its
// work, every output can be produced, and nothing throws.
import { useState, type ReactElement } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SPEC_PACK_TOOLS,
  SpecPackContentSchema,
  type SpecPackContent,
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
import { SpecPackToolAccessProvider } from './SpecPackToolFrame.js';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';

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

const saved = new Set<string>();
const outputs = new Set<string>();
const errors: string[] = [];

const Harness = ({ Phase }: { Phase: (props: SpecPackToolScreenProps) => ReactElement }) => {
  const [content, setContent] = useState<SpecPackContent>(empty);
  const props: SpecPackToolScreenProps = {
    content,
    onChangeToolField: (toolId, field, value) => {
      saved.add(toolId);
      setContent((current) => ({
        ...current,
        toolSessions: {
          ...current.toolSessions,
          [toolId]: { ...(current.toolSessions[toolId] ?? {}), [field]: value },
        },
      }));
    },
    onChangeOutput: (id, value) => {
      if (value.trim()) outputs.add(id);
      setContent((current) => ({ ...current, outputs: { ...current.outputs, [id]: value } }));
    },
    onChangeProjectName: () => undefined,
  };
  return (
    <SpecPackToolAccessProvider
      value={{ isUnlocked: () => true, lessonTitle: () => 'Lesson', openLesson: vi.fn() }}
    >
      <Phase {...props} />
    </SpecPackToolAccessProvider>
  );
};

const tutorApi = {
  sendTutorMessage: vi.fn(async () => Promise.reject(new Error('offline'))),
  onTutorStream: vi.fn(() => () => undefined),
  cancelTutorMessage: vi.fn(async () => undefined),
};

const phases: [string, (props: SpecPackToolScreenProps) => ReactElement][] = [
  ['one', PhaseOneTools],
  ['literacy', PhaseTwoLiteracyTools],
  ['developer', PhaseTwoDeveloperTools],
  ['pipeline', PhaseThreePipelineTools],
  ['data', PhaseThreeDataTools],
  ['stack', PhaseThreeStackTools],
  [
    'interview',
    (props) => (
      <PhaseThreeInterviewTools
        {...props}
        tutorApi={tutorApi as never}
        scorerApi={
          { submitForScore: vi.fn(async () => Promise.reject(new Error('offline'))) } as never
        }
        onExport={vi.fn()}
        onPass={vi.fn()}
        readyToPass={false}
      />
    ),
  ],
  ['four', PhaseFourTools],
  ['five', PhaseFiveTools],
  ['six', PhaseSixTools],
];

afterEach(cleanup);

describe('every Spec Pack tool', () => {
  for (const [name, Phase] of phases) {
    it(`drives ${name}`, async () => {
      const onError = (event: ErrorEvent) => errors.push(`${name}: ${event.message}`);
      window.addEventListener('error', onError);
      const { container } = render(<Harness Phase={Phase} />);
      // Prompting tools are tabs: visit each.
      const tabs = [...container.querySelectorAll('[role="tab"]')];
      const rounds = tabs.length ? tabs : [null];
      for (const tab of rounds) {
        if (tab) fireEvent.click(tab);
        for (const tool of [...container.querySelectorAll<HTMLElement>('[data-tool]')]) {
          for (const field of [...tool.querySelectorAll<HTMLElement>('input, textarea, select')]) {
            try {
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
            } catch (error) {
              errors.push(`${name}/${tool.dataset.tool}: ${String(error)}`);
            }
          }
          // Two passes: a tool can show more controls once one is used (a check desk for a
          // picked line); the second pass presses only the buttons that appeared.
          const pressed = new Set<HTMLButtonElement>();
          for (let pass = 0; pass < 2; pass += 1) {
            for (const button of [...tool.querySelectorAll<HTMLButtonElement>('button')]) {
              if (button.disabled || pressed.has(button) || !button.isConnected) continue;
              if (/open lesson/i.test(button.textContent ?? '')) continue;
              pressed.add(button);
              try {
                await act(async () => {
                  fireEvent.click(button);
                });
              } catch (error) {
                errors.push(
                  `${name}/${tool.dataset.tool} [${button.textContent}]: ${String(error)}`,
                );
              }
            }
          }
        }
      }
      window.removeEventListener('error', onError);
    }, 15000);
  }

  it('saves every tool and fills every output without errors', () => {
    const never = SPEC_PACK_TOOLS.filter(({ id }) => !saved.has(id as SpecPackToolId)).map(
      ({ id }) => id,
    );
    // Spec Pack review edits the outputs themselves, so it has no session of its own.
    expect(never).toEqual(['spec-pack-review']);
    expect([...outputs].sort()).toEqual([
      'architecture',
      'interview',
      'mvpList',
      'pipelineSheet',
      'prd',
      'schemaSql',
      'storiesAndFlow',
      'wireframes',
    ]);
    expect(errors).toEqual([]);
  });
});
