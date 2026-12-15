import { useState, type Dispatch, type SetStateAction } from 'react';
import {
  GRAVEYARD_STATUS,
  currentStage,
  graveyardStages,
  graveyardStatus,
  type GraveyardStageId,
  type GraveyardStatus,
} from './graveyard.js';
import {
  DecideStep,
  FindStep,
  Finished,
  RemoveStep,
  StartPage,
  VerifyStep,
} from './GraveyardSteps.js';
import { EXAMPLE_REMOVAL } from './tool-examples.js';
import { focusOnMount } from './tool-kit.js';
import type { GraveyardFeature, ToolsData } from './tool-storage.js';
import './tool-kit.css';
import './build-graveyard.css';

const STEP_HINTS: Record<GraveyardStageId, string> = {
  find: 'Every mention',
  decide: 'Keep or remove',
  remove: 'Let the AI do it',
  verify: 'Prove it is gone',
};
const STEPS = {
  find: FindStep,
  decide: DecideStep,
  remove: RemoveStep,
  verify: VerifyStep,
} as const;

/** Work first, then what is retired, then what stays. */
const ORDER: Record<GraveyardStatus, number> = { planning: 0, removing: 0, retired: 1, kept: 2 };
const DOTS: Record<GraveyardStatus, string> = {
  planning: '',
  removing: 'partly',
  retired: 'worked',
  kept: 'worked',
};

const NEW = 'new';

const inOrder = (features: readonly GraveyardFeature[]): GraveyardFeature[] =>
  [...features].sort((left, right) => ORDER[graveyardStatus(left)] - ORDER[graveyardStatus(right)]);

/**
 * Takes a feature out of the learner's project for good: find every mention, decide, remove,
 * and prove with a second search that it is gone. The app never touches the project.
 */
export const BuildGraveyard = ({
  data,
  setData,
  storageError,
  makeId,
}: {
  data: ToolsData;
  setData: Dispatch<SetStateAction<ToolsData>>;
  storageError: string | null;
  makeId: () => string;
}) => {
  const features = inOrder(data.graveyard);
  const [openId, setOpenId] = useState(features[0]?.id ?? NEW);
  const [stageId, setStageId] = useState<GraveyardStageId>(
    features[0] ? currentStage(features[0]) : 'find',
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  // What gets focus when the button that was pressed is gone afterwards.
  const [focus, setFocus] = useState<'start' | 'name' | 'step' | 'delete' | null>(null);

  const isExample = openId === EXAMPLE_REMOVAL.id;
  const feature = isExample ? EXAMPLE_REMOVAL : features.find(({ id }) => id === openId);
  const locked = Boolean(storageError) || isExample;

  const open = (next: GraveyardFeature | null, target: typeof focus, stage?: GraveyardStageId) => {
    setOpenId(next?.id ?? NEW);
    setStageId(stage ?? (next ? currentStage(next) : 'find'));
    setConfirmDelete(false);
    setFocus(target);
  };

  const add = (name: string): void => {
    const created: GraveyardFeature = {
      id: makeId(),
      name,
      decision: 'archive',
      archivePath: '',
      checks: [],
    };
    setData((current) => ({ ...current, graveyard: [created, ...current.graveyard] }));
    open(created, 'step');
  };

  const update = (change: Partial<GraveyardFeature>): void => {
    if (locked) return;
    setData((current) => ({
      ...current,
      graveyard: current.graveyard.map((item) =>
        item.id === openId ? { ...item, ...change } : item,
      ),
    }));
  };

  const remove = (): void => {
    if (locked) return;
    const index = features.findIndex(({ id }) => id === openId);
    const next = features[index + 1] ?? features[index - 1] ?? null;
    setData((current) => ({
      ...current,
      graveyard: current.graveyard.filter(({ id }) => id !== openId),
    }));
    open(next, next ? 'name' : 'start');
  };

  const stages = feature ? graveyardStages(feature) : [];
  const index = Math.max(
    0,
    stages.findIndex(({ id }) => id === stageId),
  );
  const stage = stages[index];
  const next = stages[index + 1];
  const finished = stages.every(({ ready }) => ready);

  const main = () => {
    if (!feature || !stage)
      return (
        <StartPage
          locked={locked}
          focusName={focus === 'start'}
          onAdd={add}
          onExample={() => open(EXAMPLE_REMOVAL, 'step', 'find')}
        />
      );
    const Step = STEPS[stage.id];
    const step = <Step feature={feature} locked={locked} onUpdate={update} />;
    return (
      <div className="tk-main">
        {isExample && (
          <div className="tk-note example">
            <span>Example. Walk through the four steps. Nothing here is saved.</span>
            <button type="button" className="bt" onClick={() => open(null, 'start')}>
              Close example
            </button>
          </div>
        )}
        <div className="tk-head">
          <div className="tk-name">
            <NameField
              key={feature.id}
              name={feature.name}
              locked={locked}
              focus={focus === 'name'}
              onSave={(name) => update({ name })}
            />
            <p className="tk-meta">{GRAVEYARD_STATUS[graveyardStatus(feature)].label}</p>
          </div>
          <nav className="tk-steps" aria-label="Steps">
            {stages.map(({ id, label, ready }, position) => (
              <button
                key={id}
                type="button"
                className={ready ? 'done' : ''}
                aria-label={`${label}: ${ready ? 'ready' : 'not ready'}`}
                aria-current={id === stage.id ? 'step' : undefined}
                onClick={() => {
                  setStageId(id);
                  setFocus(null);
                }}
              >
                <i aria-hidden="true">{ready ? '✓' : position + 1}</i>
                <span>
                  <strong>{label}</strong>
                  <small>{STEP_HINTS[id]}</small>
                </span>
              </button>
            ))}
          </nav>
        </div>
        <div
          key={`${feature.id}-${stage.id}`}
          ref={focus === 'step' ? focusOnMount : undefined}
          className="tk-body"
          role="region"
          aria-label={stage.label}
          tabIndex={-1}
        >
          {finished && !next ? (
            <div className="tk-stack">
              <Finished feature={feature} />
              {step}
            </div>
          ) : (
            step
          )}
        </div>
        {(!isExample || next) && (
          <div className="tk-foot">
            {confirmDelete ? (
              <div className="tk-confirm" role="group" aria-label="Confirm delete">
                <span>Delete this plan? Your project is not touched.</span>
                <button type="button" className="bt er" disabled={locked} onClick={remove}>
                  Delete
                </button>
                <button
                  type="button"
                  className="bt"
                  autoFocus
                  onClick={() => {
                    setConfirmDelete(false);
                    setFocus('delete');
                  }}
                >
                  Cancel
                </button>
              </div>
            ) : (
              !isExample && (
                <button
                  ref={focus === 'delete' ? focusOnMount : undefined}
                  type="button"
                  className="tk-link"
                  disabled={locked}
                  onClick={() => setConfirmDelete(true)}
                >
                  Delete plan
                </button>
              )
            )}
            <p className="tk-hint bg-todo" role="status" aria-label="Still to do">
              {stage.todo[0]}
              {stage.todo.length > 1 && ` And ${stage.todo.length - 1} more.`}
            </p>
            {next && (
              <button
                type="button"
                className="bt tk-big pr"
                disabled={!stage.ready}
                onClick={() => {
                  setStageId(next.id);
                  setFocus('step');
                }}
              >
                Next: {next.label} →
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="tk">
      <div className={`tk-grid ${features.length > 0 ? 'with-rail' : ''}`}>
        {features.length > 0 && (
          <aside className="tk-rail" aria-label="Your removals">
            <button type="button" className="bt tk-new" onClick={() => open(null, 'start')}>
              + New removal
            </button>
            <div className="tk-list">
              {features.map((item) => {
                const status = graveyardStatus(item);
                const itemStages = graveyardStages(item);
                const ready = itemStages.filter((itemStage) => itemStage.ready).length;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`tk-item ${DOTS[status]}`}
                    aria-current={item.id === feature?.id ? 'true' : undefined}
                    onClick={() => open(item, null)}
                  >
                    <strong>{item.name}</strong>
                    <span>
                      {GRAVEYARD_STATUS[status].label} · {ready} of {itemStages.length} steps done
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>
        )}
        {main()}
      </div>
    </div>
  );
};

/** A blank name is never saved: leaving the field brings the last one back. */
const NameField = ({
  name,
  locked,
  focus,
  onSave,
}: {
  name: string;
  locked: boolean;
  focus: boolean;
  onSave: (name: string) => void;
}) => {
  const [text, setText] = useState(name);
  return (
    <input
      ref={focus ? focusOnMount : undefined}
      className="tk-title"
      aria-label="Feature name"
      maxLength={120}
      value={text}
      disabled={locked}
      onChange={(event) => {
        const value = event.currentTarget.value;
        setText(value);
        if (value.trim()) onSave(value.trim());
      }}
      onBlur={() => setText(name)}
    />
  );
};
