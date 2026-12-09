import type { ReactNode } from 'react';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { stageState, type FlowState, type OwnFlow } from './own-flows.js';
import './own-stage-flow.css';

/**
 * The guided Own project layout shared by the Prompting tools, in the Idea to Spec style: an
 * optional top row, a rail of stages, the active stage's question, editor and notes with Back
 * and Next, a live sheet beside it, and the checks list in the lab's brief pane (or a third
 * column outside a lab). The tool owns its fields and its active stage; this only lays them out.
 */

const MARK: Record<FlowState, string> = { ok: '✓', warn: '!', todo: '' };
const SPOKEN: Record<FlowState, string> = { ok: 'met', warn: 'needs work', todo: 'to do' };

export interface OwnStageFlowProps {
  readonly flow: OwnFlow;
  readonly active: string;
  readonly onSelect: (stage: string) => void;
  /** Names the rail for screen readers, such as "Prompt parts". */
  readonly railLabel: string;
  /** Heading of the checks list, such as "Prompt checks". */
  readonly checksLabel: string;
  /** The active stage's editor: its text box, buttons or list. */
  readonly editor: ReactNode;
  /** The live document beside the editor. */
  readonly sheet: ReactNode;
  /** Optional row above the rail, such as a rough idea or a template picker. */
  readonly top?: ReactNode;
}

export const OwnStageFlow = ({
  flow,
  active,
  onSelect,
  railLabel,
  checksLabel,
  editor,
  sheet,
  top,
}: OwnStageFlowProps) => {
  const slots = useLabSlots();
  const index = Math.max(
    0,
    flow.stages.findIndex((stage) => stage.id === active),
  );
  const stage = flow.stages[index]!;
  const unmet = flow.checks.filter((check) => check.stage === stage.id && check.state !== 'ok');
  // An untouched stage gets one note, not a list of everything it still needs.
  const open = unmet.every((check) => check.state === 'todo') ? unmet.slice(0, 1) : unmet;
  const met = flow.checks.filter((check) => check.state === 'ok').length;
  const previous = flow.stages[index - 1];
  const next = flow.stages[index + 1];

  return (
    <div className="own-flow">
      <div className="own-flow-top">
        {top}
        <ol
          className="own-flow-rail"
          aria-label={railLabel}
          style={{ gridTemplateColumns: `repeat(${flow.stages.length}, minmax(0, 1fr))` }}
        >
          {flow.stages.map((item, position) => {
            const state = stageState(flow.checks, item.id);
            return (
              <li
                key={item.id}
                className={`own-flow-stage ${state}${item.id === stage.id ? ' on' : ''}`}
              >
                <button
                  type="button"
                  aria-current={item.id === stage.id ? 'step' : undefined}
                  onClick={() => onSelect(item.id)}
                >
                  <span className="own-flow-mark" aria-hidden="true">
                    {MARK[state] || position + 1}
                  </span>
                  <span className="own-flow-label">{item.label}</span>
                  <span className="sr-only"> ({SPOKEN[state]})</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <div className={`own-flow-body${slots.side ? '' : ' with-side'}`}>
        <div className="own-flow-editor">
          <div className="own-flow-head">
            <span className="tag">
              Stage {index + 1} of {flow.stages.length}
            </span>
            <h3>{stage.question}</h3>
            <p className="sm mu">{stage.help}</p>
          </div>
          {editor}
          {open.length ? (
            <ul className="own-flow-notes" aria-label="Notes on this stage" aria-live="polite">
              {open.map((check) => (
                <li key={check.id} className={`own-flow-note ${check.state}`}>
                  {check.hint}
                </li>
              ))}
            </ul>
          ) : (
            <p className="own-flow-note ok" role="status">
              This stage reads clearly. Ask the Guide to push on it anyway.
            </p>
          )}
          <div className="own-flow-nav">
            <button
              type="button"
              className="bt"
              disabled={!previous}
              onClick={() => previous && onSelect(previous.id)}
            >
              Back
            </button>
            {next && (
              <button type="button" className="bt pr" onClick={() => onSelect(next.id)}>
                Next: {next.label}
              </button>
            )}
          </div>
        </div>
        <div className="own-flow-sheet">{sheet}</div>
        <LabSide>
          <aside className="term-side own-flow-side" aria-label={checksLabel}>
            <div className="term-card own-flow-checks">
              <div className="term-card-head">
                <span className="lbl">{checksLabel}</span>
                <span className={`tag${met === flow.checks.length ? ' ok' : ''}`}>
                  {met} of {flow.checks.length}
                </span>
              </div>
              <p className="sm mu own-flow-checks-intro">
                Checks spot what is missing or vague. They never write it for you.
              </p>
              {flow.stages.map((item) => (
                <div className="own-flow-check-group" key={item.id}>
                  <button
                    type="button"
                    className="own-flow-check-stage"
                    onClick={() => onSelect(item.id)}
                  >
                    {item.label}
                  </button>
                  <ul>
                    {flow.checks
                      .filter((check) => check.stage === item.id)
                      .map((check) => (
                        <li key={check.id} className={`own-flow-check ${check.state}`}>
                          <span className="own-flow-check-mark" aria-hidden="true">
                            {MARK[check.state] || '○'}
                          </span>
                          <span>
                            {check.label}
                            <span className="sr-only"> ({SPOKEN[check.state]})</span>
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </aside>
        </LabSide>
      </div>
    </div>
  );
};
