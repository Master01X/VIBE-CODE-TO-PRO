import { useState } from 'react';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { OwnStageFlow } from './OwnStageFlow.js';
import { gauntletFlow, stagesReady } from './own-flows.js';
import { StartOver } from './practice-console.js';
import {
  GAUNTLET_CASES,
  GAUNTLET_LEVELS,
  GAUNTLET_OWN_FIELDS,
  OUTPUT_ISSUES,
  type GauntletCase,
  type GauntletLevel,
  type OutputIssue,
} from './gauntlet-cases.js';
import { checkGauntlet, promptField } from './gauntlet-own-checks.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import './prompt-gauntlet.css';

const readObject = (raw: string | undefined): Record<string, string> => {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).filter(([, item]) => typeof item === 'string'))
      : {};
  } catch {
    return {};
  }
};

const readArray = (raw: string | undefined): string[] => {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
};

export const gauntletResult = (prompts: readonly string[]): string =>
  prompts
    .map((text, promptIndex) => {
      const checks = [
        ['task', /\b(add|build|change|fix|create|implement)\b/i.test(text)],
        ['scope', /\b(only|one file|one component|do not|don't)\b/i.test(text)],
        ['acceptance', /\b(done when|acceptance|test|should)\b/i.test(text)],
      ];
      const signals = checks.filter(([, met]) => met).map(([label]) => label);
      return `L${promptIndex + 1}: ${text || '(empty)'}\nLocal practice signals: ${signals.join(', ') || 'none detected'}`;
    })
    .join('\n\n');

export interface GauntletPracticeProgress {
  readonly levelsRight: boolean;
  readonly levelsCount: number;
  readonly outputsRight: boolean;
  readonly outputsCount: number;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const promptGauntletPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: GauntletCase = GAUNTLET_CASES[0]!,
): GauntletPracticeProgress => {
  const levels = readObject(next.practiceLevels);
  const levelsCount = item.prompts.filter(
    (prompt) => Number.parseInt(levels[prompt.id] ?? '', 10) === prompt.level,
  ).length;
  const levelsRight =
    next.practiceLevelsChecked === 'true' &&
    item.prompts.every((prompt) => Number.parseInt(levels[prompt.id] ?? '', 10) === prompt.level);
  const outputs = readObject(next.practiceOutputs);
  const outputsCount = item.outputs.filter((output) => outputs[output.id] === output.issue).length;
  const outputsRight =
    levelsRight &&
    next.practiceOutputsChecked === 'true' &&
    item.outputs.every((output) => outputs[output.id] === output.issue);
  const twistIndex = Number.parseInt(next.practiceTwist ?? '', 10);
  const twistRight =
    outputsRight &&
    next.practiceTwistChecked === 'true' &&
    Number.isInteger(twistIndex) &&
    twistIndex === item.twistAnswer;
  const attempts = Math.max(0, Number.parseInt(next.practiceAttempts ?? '', 10) || 0);
  const hintsUsed = readArray(next.practiceHints).length;
  const closed = caseClosed(readCaseLog(next), item.id);
  const summary = [
    `Practice case: ${item.title}`,
    `Levels: ${levelsCount}/${item.prompts.length}${levelsRight ? ' (right)' : ''}`,
    `Outputs: ${outputsCount}/${item.outputs.length}${outputsRight ? ' (right)' : ''}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    levelsRight,
    levelsCount,
    outputsRight,
    outputsCount,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

interface PromptGauntletProps {
  projectName: string;
  session: Record<string, string> | undefined;
  onChangeField: (field: string, value: string) => void;
}

export const PromptGauntlet = ({ projectName, session, onChangeField }: PromptGauntletProps) => {
  const slots = useLabSlots();
  const mode = labModeOf({ keepFields: GAUNTLET_OWN_FIELDS }, session) ?? 'own';
  const [activeLevel, setActiveLevel] = useState('level-1');
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const item =
    GAUNTLET_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ??
    GAUNTLET_CASES[0]!;
  const levels = readObject(session?.practiceLevels);
  const outputs = readObject(session?.practiceOutputs);
  const hints = readArray(session?.practiceHints);
  const progress = promptGauntletPracticeProgress(session ?? {}, item);
  const levelsChecked = session?.practiceLevelsChecked === 'true';
  const outputsChecked = session?.practiceOutputsChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const levelsRevealed = levelsChecked && stepRevealed(session, 'levels');
  const outputsRevealed = outputsChecked && stepRevealed(session, 'outputs');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', promptGauntletPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="prompt-gauntlet-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="prompt-gauntlet-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const chooseLevel = (promptId: string, level: GauntletLevel) =>
    savePractice({
      practiceLevels: JSON.stringify({ ...levels, [promptId]: String(level) }),
      practiceLevelsChecked: '',
      [CASE_FIELDS.twist]: '',
    });
  const checkLevels = () =>
    savePractice({
      practiceLevelsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'levels'),
    });
  const chooseOutput = (outputId: string, issue: OutputIssue) =>
    savePractice({
      practiceOutputs: JSON.stringify({ ...outputs, [outputId]: issue }),
      practiceOutputsChecked: '',
      [CASE_FIELDS.twist]: '',
    });
  const checkOutputs = () => {
    const right = item.outputs.every((output) => outputs[output.id] === output.issue);
    savePractice({
      practiceOutputsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'outputs'),
      ...(right ? { [CASE_FIELDS.twist]: item.id } : {}),
    });
  };
  const chooseTwist = (index: number) =>
    savePractice({ practiceTwist: String(index), practiceTwistChecked: '' });
  const checkTwist = () =>
    savePractice({
      practiceTwistChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'twist'),
    });

  const practiceSide = (
    <aside className="prompt-gauntlet-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.levelsRight ? 'Levels placed' : 'Levels not placed yet'}</p>
        {progress.levelsRight && (
          <p>{progress.outputsRight ? 'Outputs judged' : 'Outputs not judged yet'}</p>
        )}
        {session?.labTwist === item.id && (
          <p>{progress.twistRight ? 'Twist right' : 'Twist not ruled yet'}</p>
        )}
        <p>{progress.attempts} attempts</p>
        <p>{progress.hintsUsed} hints used</p>
        <StartOver
          what="this practice"
          onConfirm={() => {
            for (const field of [
              'practiceLevels',
              'practiceLevelsChecked',
              'practiceOutputs',
              'practiceOutputsChecked',
              'practiceTwist',
              'practiceTwistChecked',
              'practiceHints',
              'practiceAttempts',
              'practiceResult',
              'practiceStepTries',
            ])
              onChangeField(field, '');
            onChangeField(CASE_FIELDS.twist, '');
          }}
        />
      </div>
    </aside>
  );

  const practice = (
    <div className={`prompt-gauntlet-practice-layout${slots.side ? ' has-side-slot' : ''}`}>
      <div className="prompt-gauntlet-practice-main">
        {progress.closed ? (
          <section className="prompt-gauntlet-practice-debrief" aria-label="Case debrief">
            <h3>Case debrief</h3>
            {item.prompts.map((prompt) => {
              const learner = GAUNTLET_LEVELS.find(
                (level) => level.id === Number.parseInt(levels[prompt.id] ?? '', 10),
              );
              const right = GAUNTLET_LEVELS.find((level) => level.id === prompt.level);
              return (
                <article className="prompt-gauntlet-debrief-row" key={prompt.id}>
                  <p>
                    <strong>“{prompt.text}”</strong>
                  </p>
                  <p>Your level: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right level: {right?.label}. {prompt.why}
                  </p>
                </article>
              );
            })}
            {item.outputs.map((output) => {
              const learner = OUTPUT_ISSUES.find((issue) => issue.id === outputs[output.id]);
              const right = OUTPUT_ISSUES.find((issue) => issue.id === output.issue);
              return (
                <article className="prompt-gauntlet-debrief-row" key={output.id}>
                  <p>
                    <strong>“{output.text}”</strong>
                  </p>
                  <p>Your judgement: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right judgement: {right?.label}. {output.why}
                  </p>
                </article>
              );
            })}
            <article className="prompt-gauntlet-debrief-row">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="prompt-gauntlet-practice-card" aria-label="Case card">
              <p>
                <strong>Project: {item.project}</strong>
              </p>
              <p>
                <strong>Feature: {item.feature}</strong>
              </p>
            </section>

            <section className="prompt-gauntlet-levels" aria-label="Put each prompt at its level">
              <h3>1. Put each prompt at its level</h3>
              {hint('levels')}
              {item.prompts.map((prompt) => {
                const learner = Number.parseInt(levels[prompt.id] ?? '', 10);
                const rowRight = levelsChecked && learner === prompt.level;
                const rowWrong = levelsChecked && learner !== prompt.level;
                const revealRow = rowRight || levelsRevealed;
                return (
                  <article
                    className="prompt-gauntlet-prompt-row"
                    key={prompt.id}
                    aria-label={prompt.text}
                  >
                    <div className="prompt-gauntlet-prompt-head">
                      <p>
                        <strong>“{prompt.text}”</strong>
                      </p>
                      {hint(prompt.id)}
                    </div>
                    <div
                      className="prompt-gauntlet-level-buttons"
                      role="group"
                      aria-label={`Level for ${prompt.text}`}
                    >
                      {GAUNTLET_LEVELS.map((level) => (
                        <button
                          type="button"
                          className={`bt sm${learner === level.id ? ' pr' : ''}`}
                          title={level.meaning}
                          aria-pressed={learner === level.id}
                          key={level.id}
                          onClick={() => chooseLevel(prompt.id, level.id)}
                        >
                          {level.label}
                        </button>
                      ))}
                    </div>
                    {rowWrong && <p className="prompt-gauntlet-verdict wrong">Look again…</p>}
                    {revealRow && (
                      <p className="prompt-gauntlet-practice-reason">
                        <strong>
                          {GAUNTLET_LEVELS.find((level) => level.id === prompt.level)?.label}
                        </strong>
                        . {prompt.why}
                      </p>
                    )}
                  </article>
                );
              })}
              {progress.levelsRight ? (
                <span className="prompt-gauntlet-verdict ok">✓ Levels placed</span>
              ) : (
                <button type="button" className="bt pr prompt-gauntlet-check" onClick={checkLevels}>
                  Check levels
                </button>
              )}
            </section>

            {progress.levelsRight && (
              <section className="prompt-gauntlet-outputs" aria-label="Judge the sample outputs">
                <h3>2. Judge the sample outputs</h3>
                {hint('outputs')}
                {item.outputs.map((output) => {
                  const learner = outputs[output.id];
                  const rowRight = outputsChecked && learner === output.issue;
                  const rowWrong = outputsChecked && learner !== output.issue;
                  const revealRow = rowRight || outputsRevealed;
                  return (
                    <article
                      className="prompt-gauntlet-output-row"
                      key={output.id}
                      aria-label={output.text}
                    >
                      <div className="prompt-gauntlet-output-head">
                        <p>
                          <strong>“{output.text}”</strong>
                        </p>
                        {hint(output.id)}
                      </div>
                      <div
                        className="prompt-gauntlet-output-buttons"
                        role="group"
                        aria-label={`Judgement for ${output.text}`}
                      >
                        {OUTPUT_ISSUES.map((issue) => (
                          <button
                            type="button"
                            className={`bt sm${learner === issue.id ? ' pr' : ''}`}
                            title={issue.meaning}
                            aria-pressed={learner === issue.id}
                            key={issue.id}
                            onClick={() => chooseOutput(output.id, issue.id)}
                          >
                            {issue.label}
                          </button>
                        ))}
                      </div>
                      {rowWrong && <p className="prompt-gauntlet-verdict wrong">Look again…</p>}
                      {revealRow && (
                        <p className="prompt-gauntlet-practice-reason">
                          <strong>
                            {OUTPUT_ISSUES.find((issue) => issue.id === output.issue)?.label}
                          </strong>
                          . {output.why}
                        </p>
                      )}
                    </article>
                  );
                })}
                {progress.outputsRight ? (
                  <span className="prompt-gauntlet-verdict ok">✓ Outputs judged</span>
                ) : (
                  <button
                    type="button"
                    className="bt pr prompt-gauntlet-check"
                    onClick={checkOutputs}
                  >
                    Check outputs
                  </button>
                )}
              </section>
            )}

            {progress.outputsRight && (
              <section className="prompt-gauntlet-practice-twist" aria-label="Twist">
                <h3>3. Twist</h3>
                <p>{item.twist}</p>
                <div
                  className="prompt-gauntlet-twist-options"
                  role="radiogroup"
                  aria-label="Twist ruling"
                >
                  {item.twistOptions.map((option, index) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={session?.practiceTwist === String(index)}
                      className={`bt${session?.practiceTwist === String(index) ? ' pr' : ''}`}
                      key={option}
                      onClick={() => chooseTwist(index)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                {twistChecked && (twistRevealed || progress.twistRight) && (
                  <p className="prompt-gauntlet-practice-reason">
                    <strong>{item.twistOptions[item.twistAnswer]}</strong>. {item.twistWhy}
                  </p>
                )}
                {progress.twistRight ? (
                  <p className="prompt-gauntlet-case-status" role="status">
                    ✓ Case complete — <strong>File my verdict</strong>
                  </p>
                ) : (
                  <>
                    {twistChecked && <p className="prompt-gauntlet-verdict wrong">Look again…</p>}
                    <button
                      type="button"
                      className="bt pr prompt-gauntlet-check"
                      onClick={checkTwist}
                    >
                      Check ruling
                    </button>
                  </>
                )}
              </section>
            )}
          </>
        )}
      </div>
      <LabSide>{practiceSide}</LabSide>
    </div>
  );

  const ownChecks = checkGauntlet(session ?? {});
  const gauntletFlowValue = gauntletFlow(session ?? {});
  const activeId = Number.parseInt(activeLevel.replace('level-', ''), 10) || 1;
  const activeGauntletLevel =
    GAUNTLET_LEVELS.find((level) => level.id === activeId) ?? GAUNTLET_LEVELS[0]!;
  const l2Text = session?.[promptField(2)] ?? '';

  const gauntletSheet = (
    <>
      <div className="own-flow-sheet-title">
        <strong>Your five prompts</strong>
      </div>
      {GAUNTLET_LEVELS.map((level) => {
        const text = session?.[promptField(level.id)] ?? '';
        const check = ownChecks.levels.find((item) => item.level === level.id)!;
        const status =
          check.status === 'empty'
            ? 'Empty'
            : check.status === 'needs-work'
              ? 'Needs work'
              : check.status === 'good'
                ? 'Good'
                : 'Unsafe';
        return (
          <button
            type="button"
            key={level.id}
            className={`own-flow-sheet-section${level.id === activeId ? ' on' : ''}`}
            aria-current={level.id === activeId ? 'true' : undefined}
            onClick={() => setActiveLevel(`level-${level.id}`)}
          >
            <span className="own-flow-sheet-h">
              {level.label} — {status}
            </span>
            <span className={text ? 'own-flow-sheet-body' : 'own-flow-sheet-empty'}>
              {text || 'Not written yet'}
            </span>
          </button>
        );
      })}
      <p className="prompt-gauntlet-own-limits">
        These checks look for the parts each level adds and catch keys, passwords, logins, emails
        and phone numbers. They cannot judge whether a prompt fits your project: ask the Guide.
      </p>
    </>
  );

  const own = (
    <div className="prompt-gauntlet-own">
      {ownChecks.unsafe && (
        <div className="prompt-gauntlet-safety-notice" role="alert">
          Remove keys, passwords, logins, emails and phone numbers before you send these prompts.
          Use placeholders such as &lt;API_KEY&gt;.
        </div>
      )}
      <OwnStageFlow
        flow={gauntletFlowValue}
        active={activeLevel}
        onSelect={setActiveLevel}
        railLabel="Prompt levels"
        checksLabel="Level checks"
        editor={
          <>
            {activeId >= 3 && (
              <p className="prompt-gauntlet-l2-line">
                {l2Text
                  ? `Same feature as your L2: “${l2Text}”`
                  : 'Write L2 first: it names the feature.'}
              </p>
            )}
            <textarea
              aria-label={activeGauntletLevel.label}
              className="in own-flow-area"
              placeholder={`Write ${activeGauntletLevel.label}…`}
              value={session?.[promptField(activeGauntletLevel.id)] ?? ''}
              onChange={(event) => {
                const value = event.currentTarget.value;
                const next = { ...(session ?? {}), [promptField(activeGauntletLevel.id)]: value };
                onChangeField(promptField(activeGauntletLevel.id), value);
                onChangeField(
                  'result',
                  gauntletResult(GAUNTLET_LEVELS.map((item) => next[promptField(item.id)] ?? '')),
                );
              }}
            />
          </>
        }
        sheet={gauntletSheet}
      />
    </div>
  );

  return (
    <section
      className="pn prompt-gauntlet"
      aria-label={`${projectName || 'My project'} Prompt Gauntlet`}
    >
      <div className="ph">
        <h2>Prompt Gauntlet</h2>
        <div className="prompt-gauntlet-mode-toggle" role="group" aria-label="Prompt Gauntlet mode">
          <button
            type="button"
            className={mode === 'own' ? 'bt sm pr' : 'bt sm'}
            aria-pressed={mode === 'own'}
            onClick={() => setMode('own')}
          >
            Own project
          </button>
          <button
            type="button"
            className={mode === 'practice' ? 'bt sm pr' : 'bt sm'}
            aria-pressed={mode === 'practice'}
            onClick={() => setMode('practice')}
          >
            Practice cases
          </button>
        </div>
        {mode === 'own' && (
          <>
            <span className="tag">Output: Prompt comparison</span>
            <span className="tag">{stagesReady(gauntletFlowValue)} of 5 levels ready</span>
          </>
        )}
      </div>
      {mode === 'practice' ? practice : own}
    </section>
  );
};
