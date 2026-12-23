import { useMemo, useState, type ReactNode } from 'react';
import {
  CASE_FIELDS,
  REVEAL_AFTER_TRIES,
  caseClosed,
  currentCase,
  readCaseLog,
} from './lab-engine.js';
import { LabSide } from './lab-side-slot.js';
import { parseSaved, StartOver } from './practice-console.js';
import {
  DATA_CASES,
  readPath,
  showValue,
  type DataCase,
  type DataTask,
  type Json,
} from './data-cases.js';
import './data-api-lab.css';

interface Answers {
  readonly [taskId: string]: string;
}

interface Attempts {
  readonly [taskId: string]: number;
}

interface TaskProgress {
  readonly task: DataTask;
  readonly passed: boolean;
  readonly attempts: number;
  readonly answer: string;
}

const LEGACY_FIELDS = ['jsonText', 'apiLimit', 'apiCalled'] as const;

const isStringMap = (value: unknown): value is Answers =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.values(value).every((item) => typeof item === 'string');

const isAttempts = (value: unknown): value is Attempts =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.values(value).every(
    (item) => typeof item === 'number' && Number.isInteger(item) && item >= 0,
  );

const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const validValueAnswer = (input: string, answer: string): boolean => {
  const trimmed = input.trim();
  if (trimmed === answer) return true;
  try {
    const expected: unknown = JSON.parse(answer);
    return typeof expected === 'string' && trimmed === expected;
  } catch {
    return false;
  }
};

const learnerAnswer = (task: DataTask, answer: string): string =>
  task.kind === 'choice'
    ? (task.options[Number(answer)] ?? (answer || '(blank)'))
    : answer || '(blank)';

const payloadFor = (item: DataCase, twist: boolean): Json =>
  twist ? item.twistPayload : item.payload;

/** One source of truth for both task rendering and the Scorer's saved summary. */
export const taskProgress = (
  item: DataCase,
  answers: Answers,
  attempts: Attempts,
  twisted: boolean,
  checkedAnswers: Answers = answers,
): TaskProgress[] =>
  item.tasks
    .filter((task) => !task.twist || twisted)
    .map((task) => {
      const answer = answers[task.id] ?? '';
      const checkedAnswer = checkedAnswers[task.id] ?? '';
      const attemptsForTask = attempts[task.id] ?? 0;
      let correct: boolean;
      if (task.kind === 'path') {
        const read = readPath(payloadFor(item, Boolean(task.twist)), checkedAnswer);
        correct = Boolean(read && !read.crash && showValue(read.value) === task.answer);
      } else if (task.kind === 'value') {
        correct = validValueAnswer(checkedAnswer, task.answer);
      } else {
        correct = checkedAnswer === String(task.correct);
      }
      return { task, passed: attemptsForTask > 0 && correct, attempts: attemptsForTask, answer };
    });

export const dataLabSummary = (
  item: DataCase,
  answers: Answers,
  attempts: Attempts,
  twisted: boolean,
  hintsUsed: readonly string[],
  checkedAnswers: Answers = answers,
): string => {
  const progress = taskProgress(item, answers, attempts, twisted, checkedAnswers);
  const passed = progress.filter((entry) => entry.passed).length;
  return [
    `Case: ${item.title}.`,
    `Tasks: ${passed}/${progress.length} correct.`,
    ...progress.map(
      ({ task, passed: right, attempts: count, answer }) =>
        `${right ? '✓' : '·'} ${task.prompt} (${task.id}): ${right ? 'correct' : count ? 'wrong' : 'not checked'}; ${count} attempt(s); learner answer: ${learnerAnswer(task, answer)}.`,
    ),
    `Twist: ${twisted ? 'landed' : 'not landed'}.`,
    `Hints used: ${hintsUsed.length}.`,
  ].join('\n');
};

const DataTree = ({
  value,
  path,
  label,
  onSelect,
}: {
  value: Json;
  path: string;
  label: string;
  onSelect: (path: string) => void;
}) => {
  const [open, setOpen] = useState(true);
  const entries = Array.isArray(value)
    ? value.map((child, index) => [String(index), child] as const)
    : value !== null && typeof value === 'object'
      ? Object.entries(value)
      : null;
  const shown = (child: Json) =>
    typeof child === 'string' ? `"${child}"` : child === null ? 'null' : String(child);
  const valueKind = (child: Json) =>
    child === null ? 'null' : Array.isArray(child) ? 'array' : typeof child;

  if (!entries || entries.length === 0) {
    const empty = Array.isArray(value)
      ? '[]'
      : value !== null && typeof value === 'object'
        ? '{}'
        : shown(value);
    return (
      <div className="data-tree-row">
        <button
          type="button"
          className="data-tree-node"
          aria-label={`Select ${label}, ${empty}`}
          onClick={() => path && onSelect(path)}
        >
          <span className={`data-tree-value ${valueKind(value)}`}>{empty}</span>
        </button>
      </div>
    );
  }

  const collectionLabel = Array.isArray(value)
    ? `Array(${value.length})`
    : `Object(${entries.length})`;
  return (
    <div className="data-tree-branch">
      <div className="data-tree-row">
        <button
          type="button"
          className="data-tree-toggle"
          aria-label={`${open ? 'Collapse' : 'Expand'} ${label}`}
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
        >
          {open ? '▾' : '▸'}
        </button>
        <button
          type="button"
          className="data-tree-node"
          aria-label={`Select ${label}, ${collectionLabel}`}
          onClick={() => path && onSelect(path)}
        >
          <span className="data-tree-value object">{collectionLabel}</span>
        </button>
      </div>
      {open && (
        <div className="data-tree-children">
          {entries.map(([key, child]) => {
            const childPath = Array.isArray(value)
              ? `${path}[${key}]`
              : path
                ? `${path}.${key}`
                : key;
            const scalar =
              child === null || typeof child !== 'object'
                ? `${key}: ${shown(child)}`
                : `${key}: ${Array.isArray(child) ? `Array(${child.length})` : `Object(${Object.keys(child).length})`}`;
            return (
              <div className="data-tree-entry" key={childPath}>
                {child === null || typeof child !== 'object' ? (
                  <button
                    type="button"
                    className="data-tree-node"
                    onClick={() => onSelect(childPath)}
                    aria-label={`Select ${key}, ${scalar}`}
                  >
                    <span className="data-tree-key">{key}</span>
                    <span className={`data-tree-value ${valueKind(child)}`}>{shown(child)}</span>
                  </button>
                ) : (
                  <>
                    <span className="data-tree-key">{key}</span>
                    <DataTree value={child} path={childPath} label={key} onSelect={onSelect} />
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const DataApiLab = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(DATA_CASES, session)!;
  const closed = caseClosed(readCaseLog(session), item.id);
  const answers = useMemo(
    () => parseSaved(session?.dataAnswers, isStringMap, {}),
    [session?.dataAnswers],
  );
  const attempts = useMemo(
    () => parseSaved(session?.dataAttempts, isAttempts, {}),
    [session?.dataAttempts],
  );
  const checkedAnswers = useMemo(
    () => parseSaved(session?.dataChecked, isStringMap, {}),
    [session?.dataChecked],
  );
  const hintsUsed = useMemo(
    () => parseSaved(session?.dataHints, isStrings, []),
    [session?.dataHints],
  );
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const progress = useMemo(
    () => taskProgress(item, answers, attempts, twisted || closed, checkedAnswers),
    [item, answers, attempts, twisted, closed, checkedAnswers],
  );
  const active = progress.find((entry) => !entry.passed);
  const activeTask = active?.task;
  const responseVersion =
    session?.dataVersion === 'v1' || session?.dataVersion === 'v2'
      ? session.dataVersion
      : twisted
        ? 'v2'
        : 'v1';
  const responseIsTwist = responseVersion === 'v2';
  const payload = payloadFor(item, responseIsTwist);
  const request = responseIsTwist ? item.twistRequest : item.request;
  const status = responseIsTwist ? item.twistStatus : item.status;
  const [previewPath, setPreviewPath] = useState('');

  const clearLegacy = () => {
    for (const field of LEGACY_FIELDS) if (session?.[field] !== undefined) onChangeField(field, '');
  };

  const save = (
    nextAnswers: Answers,
    nextAttempts: Attempts,
    nextHints = hintsUsed,
    nextVersion = responseVersion,
    nextCheckedAnswers = checkedAnswers,
  ) => {
    clearLegacy();
    const baseProgress = taskProgress(item, nextAnswers, nextAttempts, false, nextCheckedAnswers);
    const nextTwisted = !twisted && baseProgress.every((entry) => entry.passed);
    const landsTwist = twisted || nextTwisted;
    const finalVersion = nextTwisted ? 'v2' : nextVersion;
    onChangeField('dataAnswers', JSON.stringify(nextAnswers));
    onChangeField('dataAttempts', JSON.stringify(nextAttempts));
    onChangeField('dataChecked', JSON.stringify(nextCheckedAnswers));
    onChangeField('dataHints', JSON.stringify(nextHints));
    onChangeField('dataVersion', finalVersion);
    if (nextTwisted) onChangeField(CASE_FIELDS.twist, item.id);
    onChangeField(
      'result',
      dataLabSummary(item, nextAnswers, nextAttempts, landsTwist, nextHints, nextCheckedAnswers),
    );
  };

  const updateAnswer = (taskId: string, value: string) => {
    save({ ...answers, [taskId]: value }, attempts);
  };

  const checkTask = () => {
    if (closed || !activeTask) return;
    const nextAttempts = { ...attempts, [activeTask.id]: (attempts[activeTask.id] ?? 0) + 1 };
    save(answers, nextAttempts, hintsUsed, responseVersion, {
      ...checkedAnswers,
      [activeTask.id]: answers[activeTask.id] ?? '',
    });
  };

  const revealCorrect = active ? active.passed || active.attempts >= REVEAL_AFTER_TRIES : false;
  const pathRead =
    activeTask?.kind === 'path'
      ? readPath(payloadFor(item, Boolean(activeTask.twist)), answers[activeTask.id] ?? '')
      : null;
  const pathPreview =
    activeTask?.kind === 'path' && answers[activeTask.id]
      ? pathRead === null
        ? 'Not a plain path: use names, dots and [0]'
        : pathRead.crash
          ? `Real code would crash here: ${pathRead.crash}`
          : showValue(pathRead.value)
      : '';
  const selectedNode = (path: string) => {
    setPreviewPath(path);
    if (activeTask?.kind === 'path' && !closed) updateAnswer(activeTask.id, path);
  };

  const checkResult = (entry: TaskProgress) => {
    if (!entry.attempts) return null;
    if (entry.passed) return <span className="tag ok">Right · {entry.attempts} attempt(s)</span>;
    if (entry.attempts >= REVEAL_AFTER_TRIES)
      return <span className="tag er">Not yet · {entry.attempts} attempts</span>;
    return <span className="tag er">Try again · {entry.attempts} attempt(s)</span>;
  };

  const useHint = () => {
    if (!activeTask || item.tier !== 2 || hintsUsed.includes(activeTask.id)) return;
    save(answers, attempts, [...hintsUsed, activeTask.id]);
  };

  const startOver = () => {
    clearLegacy();
    for (const field of [
      'dataAnswers',
      'dataAttempts',
      'dataChecked',
      'dataHints',
      'dataVersion',
      'result',
    ])
      onChangeField(field, '');
    if (twisted) onChangeField(CASE_FIELDS.twist, '');
    setPreviewPath('');
  };

  const tree = (shownPayload: Json) => (
    <div className="data-tree" aria-label="JSON response tree">
      <DataTree value={shownPayload} path="" label="response" onSelect={selectedNode} />
    </div>
  );

  const taskField = (task: DataTask): ReactNode => {
    if (task.kind === 'choice') {
      return (
        <div className="data-options">
          {task.options.map((option, index) => (
            <button
              type="button"
              key={`${task.id}-${index}`}
              className={`bt data-option${answers[task.id] === String(index) ? ' pr' : ''}`}
              aria-pressed={answers[task.id] === String(index)}
              disabled={closed || active?.passed}
              onClick={() => {
                updateAnswer(task.id, String(index));
              }}
            >
              {option}
            </button>
          ))}
          <button
            type="button"
            className="bt pr"
            disabled={closed || active?.passed || !answers[task.id]}
            onClick={checkTask}
          >
            Check
          </button>
        </div>
      );
    }

    return (
      <div className="data-answer">
        <label className="lbl" htmlFor={`answer-${task.id}`}>
          {task.kind === 'path' ? 'Your path' : 'Your value'}
        </label>
        <div className="data-answer-row">
          <input
            id={`answer-${task.id}`}
            className="in mono"
            value={answers[task.id] ?? ''}
            disabled={closed || active?.passed}
            autoComplete="off"
            onChange={(event) => updateAnswer(task.id, event.target.value)}
            placeholder={task.kind === 'path' ? 'data[0].name' : 'Type the value'}
          />
          <button
            type="button"
            className="bt pr"
            disabled={closed || active?.passed}
            onClick={checkTask}
          >
            Check
          </button>
        </div>
        {task.kind === 'path' && (
          <p
            className={`data-preview${pathRead?.crash || pathRead === null ? ' error' : ''}`}
            aria-live="polite"
          >
            {answers[task.id] ? `Preview: ${pathPreview}` : 'Preview appears as you type.'}
          </p>
        )}
      </div>
    );
  };

  return (
    <section className="pn lab-fill data-lab" aria-label="Data and API Lab">
      <div className="data-lab-layout">
        <section className="data-response" aria-label="Response">
          <header className="data-panel-head">
            <div>
              <span className="lbl">Response</span>
              <code>{request}</code>
            </div>
            <span
              className={`tag ${status >= 200 && status < 300 ? 'ok' : status >= 400 ? 'er' : 'ac'}`}
            >
              {status}
            </span>
          </header>
          {twisted && (
            <div className="data-version-toggle" aria-label="Response version">
              <button
                type="button"
                className={`bt sm${!responseIsTwist ? ' pr' : ''}`}
                aria-pressed={!responseIsTwist}
                onClick={() => save(answers, attempts, hintsUsed, 'v1')}
              >
                v1 response
              </button>
              <button
                type="button"
                className={`bt sm${responseIsTwist ? ' pr' : ''}`}
                aria-pressed={responseIsTwist}
                onClick={() => save(answers, attempts, hintsUsed, 'v2')}
              >
                New response
              </button>
            </div>
          )}
          {tree(payload)}
          {previewPath && (
            <p className="data-selected-path" role="status">
              Selected path: <code>{previewPath}</code>
            </p>
          )}
        </section>

        <section className="data-tasks" aria-label="Tasks">
          {closed ? (
            <div className="data-debrief">
              <h3>Case debrief</h3>
              {progress.map(({ task, passed, attempts: count, answer }) => (
                <article className={`data-debrief-task${passed ? ' passed' : ''}`} key={task.id}>
                  <strong>{task.prompt}</strong>
                  <span>Your answer: {learnerAnswer(task, answer)}</span>
                  <span>
                    Right answer:{' '}
                    {task.kind === 'choice' ? task.options[task.correct] : task.answer}
                  </span>
                  <span>Attempts: {count}</span>
                  {task.kind === 'path' && <code>Canonical path: {task.path}</code>}
                </article>
              ))}
            </div>
          ) : (
            <>
              <header className="data-panel-head">
                <div>
                  <span className="lbl">Read the response</span>
                  <span>
                    {progress.filter((entry) => entry.passed).length} / {progress.length} correct
                  </span>
                </div>
                <span className="tag">{active ? 'Active task' : 'All tasks complete'}</span>
              </header>
              {twisted && (
                <div className="data-broken" aria-label="What broke">
                  <strong>What broke</strong>
                  {item.tasks
                    .filter(
                      (task) => task.kind === 'path' && !task.twist && Boolean(answers[task.id]),
                    )
                    .map((task) => {
                      if (task.kind !== 'path') return null;
                      const savedPath = answers[task.id]!;
                      const before = readPath(item.payload, savedPath);
                      const after = readPath(item.twistPayload, savedPath);
                      return (
                        <p key={task.id}>
                          <code>{savedPath}</code> → before{' '}
                          {before === null
                            ? 'invalid path'
                            : (before.crash ?? showValue(before.value))}
                          , now{' '}
                          {after === null
                            ? 'invalid path'
                            : (after.crash ?? showValue(after.value))}
                        </p>
                      );
                    })}
                </div>
              )}
              <ol className="data-task-list">
                {progress.map((entry, index) => (
                  <li
                    className={`data-task-item${entry.passed ? ' passed' : activeTask?.id === entry.task.id ? ' active' : ''}`}
                    key={entry.task.id}
                  >
                    <div className="data-task-heading">
                      <span className="data-task-mark" aria-hidden="true">
                        {entry.passed ? '✓' : index + 1}
                      </span>
                      <strong>{entry.task.prompt}</strong>
                      {checkResult(entry)}
                    </div>
                    {activeTask?.id === entry.task.id && (
                      <div className="data-task-active">
                        {taskField(entry.task)}
                        {revealCorrect && (
                          <p className="data-right-answer">
                            Right answer:{' '}
                            {entry.task.kind === 'choice'
                              ? entry.task.options[entry.task.correct]
                              : entry.task.answer}
                          </p>
                        )}
                        {item.tier === 1 && item.hints?.[entry.task.id] && (
                          <p className="data-hint">{item.hints[entry.task.id]}</p>
                        )}
                        {item.tier === 2 &&
                          item.hints?.[entry.task.id] &&
                          (hintsUsed.includes(entry.task.id) ? (
                            <p className="data-hint">{item.hints[entry.task.id]}</p>
                          ) : (
                            <button type="button" className="bt sm" onClick={useHint}>
                              Hint
                            </button>
                          ))}
                      </div>
                    )}
                    {entry.passed && (
                      <p className="data-task-answer">
                        Your answer: {learnerAnswer(entry.task, entry.answer)} · correct in{' '}
                        {entry.attempts} attempt(s)
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      </div>

      <LabSide>
        <aside className="data-side" aria-label="Data task progress">
          <section className="data-side-card">
            <div className="data-side-head">
              <span className="lbl">Case tasks</span>
              <span className="tag">
                {progress.filter((entry) => entry.passed).length} / {progress.length}
              </span>
            </div>
            <ol className="data-side-list">
              {progress.map((entry, index) => (
                <li
                  key={entry.task.id}
                  className={entry.passed ? 'passed' : entry === active ? 'current' : ''}
                >
                  <span>{entry.passed ? '✓' : index + 1}</span>
                  <span>{entry.task.prompt}</span>
                </li>
              ))}
            </ol>
          </section>
          <section className="data-side-card">
            <span>Attempts</span>
            <strong>{Object.values(attempts).reduce((total, count) => total + count, 0)}</strong>
          </section>
          <section className="data-side-card">
            <span>Hints used</span>
            <strong>{hintsUsed.length}</strong>
          </section>
          <StartOver what="this data case" onConfirm={startOver} />
        </aside>
      </LabSide>
    </section>
  );
};
