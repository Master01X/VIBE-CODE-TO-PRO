import { useState } from 'react';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import {
  FLOW_CASES,
  FLOW_GAPS,
  FLOW_OWN_FIELDS,
  applyFix,
  describeFix,
  isDeadEnd,
  movesFrom,
  type FlowCase,
  type FlowGap,
  type FlowStory,
  type FlowMap,
} from './flow-cases.js';
import './stories-flow.css';

export const buildStoryFlowArtifact = (
  storyText: string,
  flowText: string,
  terminalText: string,
): string => {
  const stories = storyText
    .split('\n')
    .map((value) => value.trim())
    .filter(Boolean);
  const storyIssues = stories.filter((story) => !/^as a .+,?\s+i can .+ so that .+$/i.test(story));
  const rawTransitions = flowText
    .split('\n')
    .map((value) => value.trim())
    .filter(Boolean);
  const transitions = rawTransitions.flatMap((line) => {
    const parts = line.split('->').map((part) => part.trim());
    return parts.length === 3 && parts.every(Boolean)
      ? [{ from: parts[0]!, action: parts[1]!, to: parts[2]! }]
      : [];
  });
  const screens = new Set(transitions.flatMap(({ from, to }) => [from, to]));
  const outgoing = new Map<string, string[]>();
  for (const { from, to } of transitions) outgoing.set(from, [...(outgoing.get(from) ?? []), to]);
  const reachable = new Set<string>();
  const start = transitions[0]?.from;
  if (start) {
    const queue = [start];
    while (queue.length) {
      const current = queue.shift()!;
      if (reachable.has(current)) continue;
      reachable.add(current);
      queue.push(...(outgoing.get(current) ?? []));
    }
  }
  const terminals = new Set(
    terminalText
      .split(',')
      .map((screen) => screen.trim())
      .filter(Boolean),
  );
  const disconnected = [...screens].filter((screen) => !reachable.has(screen));
  const unmarkedEnds = [...screens].filter(
    (screen) => !outgoing.get(screen)?.length && !terminals.has(screen),
  );
  const unusedTerminals = [...terminals].filter((screen) => !screens.has(screen));
  const checks = [
    stories.length > 0 && storyIssues.length === 0
      ? 'Stories use the requested format.'
      : `${storyIssues.length || 'No'} user stories need the “As a…, I can…, so that…” format.`,
    rawTransitions.length > 0 && rawTransitions.length === transitions.length
      ? 'Every flow row has a source, action, and destination.'
      : 'Add transitions as “Screen A -> action -> Screen B”.',
    screens.size > 0 && disconnected.length === 0
      ? 'Every screen is reachable from the first flow screen.'
      : `Connect these screens to the start: ${disconnected.join(', ') || 'add a flow'}.`,
    unmarkedEnds.length === 0
      ? 'Every end screen is explicitly marked.'
      : `Mark end screens or add a next step: ${unmarkedEnds.join(', ')}.`,
    unusedTerminals.length === 0
      ? 'All marked end screens appear in the flow.'
      : `These marked end screens are not in the flow: ${unusedTerminals.join(', ')}.`,
  ];
  return [
    '# User stories and flow',
    '',
    '## User stories',
    '',
    ...(stories.length ? stories.map((story) => `- ${story}`) : ['- No stories drafted.']),
    '',
    '## Screen transitions',
    '',
    ...(transitions.length
      ? transitions.map(({ from, action, to }) => `- ${from} — ${action} → ${to}`)
      : ['- No transitions drafted.']),
    '',
    `End screens: ${[...terminals].join(', ') || 'none marked'}`,
    '',
    '## Coverage checks',
    '',
    ...checks.map((check) => `- ${check}`),
  ].join('\n');
};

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

const readFixObject = (raw: string | undefined): Record<string, string> => {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(
          Object.entries(value)
            .filter(([, item]) => typeof item === 'string' || typeof item === 'number')
            .map(([key, item]) => [key, String(item)]),
        )
      : {};
  } catch {
    return {};
  }
};

export interface StoriesFlowProgress {
  readonly rulingsRight: boolean;
  readonly rulingCount: number;
  readonly rulingTotal: number;
  readonly fixesRight: boolean;
  readonly fixCount: number;
  readonly fixTotal: number;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const storiesFlowPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: FlowCase = FLOW_CASES[0]!,
): StoriesFlowProgress => {
  const gaps = readObject(next.practiceGaps);
  const fixes = readFixObject(next.practiceFixes);
  const affected = item.stories.filter((story) => story.gap !== 'supported');
  const rulingCount = item.stories.filter((story) => gaps[story.id] === story.gap).length;
  const rulingsRight = item.stories.every((story) => gaps[story.id] === story.gap);
  const fixCount = affected.filter((story) => {
    const index = Number.parseInt(fixes[story.id] ?? '', 10);
    return Number.isInteger(index) && index === story.fix;
  }).length;
  const fixesRight =
    next.practiceFixesChecked === 'true' &&
    rulingsRight &&
    affected.every((story) => {
      const index = Number.parseInt(fixes[story.id] ?? '', 10);
      return Number.isInteger(index) && index === story.fix;
    });
  const twistGap = gaps[item.twistStory.id] ?? next.practiceTwistGap;
  const twistGapRight = twistGap === item.twistStory.gap;
  const twistFixIndex = Number.parseInt(
    next.practiceTwistFix ?? fixes[item.twistStory.id] ?? '',
    10,
  );
  const twistFixRight =
    item.twistStory.gap === 'supported' ||
    (Number.isInteger(twistFixIndex) && twistFixIndex === item.twistStory.fix);
  const twistRight =
    next.practiceTwistGapChecked === 'true' &&
    twistGapRight &&
    (item.twistStory.gap === 'supported' ||
      (next.practiceTwistFixChecked === 'true' && twistFixRight));
  const attempts = Math.max(0, Number.parseInt(next.practiceAttempts ?? '', 10) || 0);
  const hintsUsed = readArray(next.practiceHints).length;
  const closed = caseClosed(readCaseLog(next), item.id);
  const summary = [
    `Practice case: ${item.title}`,
    `Stories ruled: ${rulingCount}/${item.stories.length}${rulingsRight ? ' (right)' : ''}`,
    `Map fixed: ${fixCount}/${affected.length}${fixesRight ? ' (right)' : ''}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwistGap ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    rulingsRight,
    rulingCount,
    rulingTotal: item.stories.length,
    fixesRight,
    fixCount,
    fixTotal: affected.length,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

export const flowPracticeProgress = storiesFlowPracticeProgress;

interface StoriesFlowMapperProps {
  readonly projectName: string;
  readonly session?: Record<string, string> | undefined;
  readonly onChangeField: (field: string, value: string) => void;
  readonly onChangeStoriesAndFlow?: (value: string) => void;
  readonly onChangeFlow?: (value: string) => void;
  readonly onChangeOutput?: (value: string) => void;
}

export const StoriesFlowMapper = ({
  projectName,
  session,
  onChangeField,
  onChangeStoriesAndFlow,
  onChangeFlow,
  onChangeOutput,
}: StoriesFlowMapperProps) => {
  const slots = useLabSlots();
  const mode = labModeOf({ keepFields: FLOW_OWN_FIELDS }, session) ?? 'own';
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const item =
    FLOW_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ?? FLOW_CASES[0]!;
  const gaps = readObject(session?.practiceGaps);
  const fixes = readFixObject(session?.practiceFixes);
  const hints = readArray(session?.practiceHints);
  const rulingsChecked = session?.practiceRulingsChecked === 'true';
  const fixesChecked = session?.practiceFixesChecked === 'true';
  const twistGapChecked = session?.practiceTwistGapChecked === 'true';
  const twistFixChecked = session?.practiceTwistFixChecked === 'true';
  const progress = storiesFlowPracticeProgress(session ?? {}, item);
  const [current, setCurrent] = useState(item.start);
  const [trail, setTrail] = useState<string[]>([item.start]);

  const map: FlowMap = {
    start: item.start,
    screens: item.screens,
    ends: item.ends,
    moves: item.moves,
  };
  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', storiesFlowPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="stories-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="stories-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const chooseGap = (storyId: string, gap: FlowGap) =>
    savePractice({
      practiceGaps: JSON.stringify({ ...gaps, [storyId]: gap }),
      practiceRulingsChecked: '',
    });
  const checkRulings = () =>
    savePractice({
      practiceRulingsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'rulings'),
    });
  const chooseFix = (storyId: string, index: number) =>
    savePractice({
      practiceFixes: JSON.stringify({ ...fixes, [storyId]: String(index) }),
      practiceFixesChecked: '',
    });
  const checkFixes = () => {
    const affected = item.stories.filter((story) => story.gap !== 'supported');
    const right = affected.every((story) => {
      const index = Number.parseInt(fixes[story.id] ?? '', 10);
      return Number.isInteger(index) && index === story.fix;
    });
    savePractice({
      practiceFixesChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'fixes'),
      ...(right ? { [CASE_FIELDS.twist]: item.id } : {}),
    });
  };
  const chooseTwistGap = (gap: FlowGap) =>
    savePractice({
      practiceTwistGap: gap,
      practiceGaps: JSON.stringify({ ...gaps, [item.twistStory.id]: gap }),
      practiceTwistGapChecked: '',
    });
  const checkTwistGap = () =>
    savePractice({
      practiceTwistGapChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'twist-gap'),
    });
  const chooseTwistFix = (index: number) =>
    savePractice({
      practiceTwistFix: String(index),
      practiceFixes: JSON.stringify({ ...fixes, [item.twistStory.id]: String(index) }),
      practiceTwistFixChecked: '',
    });
  const checkTwistFix = () =>
    savePractice({
      practiceTwistFixChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'twist-fix'),
    });

  const ownStory = session?.story ?? '';
  const ownFlow = session?.flow ?? '';
  const ownEnds = session?.terminalScreens ?? '';
  const ownResult = buildStoryFlowArtifact(ownStory, ownFlow, ownEnds);
  const updateOwn = (field: 'story' | 'flow' | 'terminalScreens', value: string) => {
    const next = { ...(session ?? {}), [field]: value };
    onChangeField(field, value);
    const result = buildStoryFlowArtifact(
      next.story ?? '',
      next.flow ?? '',
      next.terminalScreens ?? '',
    );
    onChangeField('result', result);
    onChangeStoriesAndFlow?.(result);
    onChangeFlow?.(result);
    onChangeOutput?.(result);
  };

  const practiceSide = (
    <aside className="stories-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>
          {progress.rulingCount}/{progress.rulingTotal} stories ruled right
        </p>
        <p>{progress.rulingsRight ? 'Stories ruled right' : 'Stories not right yet'}</p>
        {rulingsChecked && progress.rulingsRight && (
          <p>{progress.fixesRight ? 'Map fixed' : 'Map fixes not right yet'}</p>
        )}
        {session?.labTwist === item.id && (
          <p>{progress.twistRight ? 'Twist right' : 'Twist not right yet'}</p>
        )}
        <p>{progress.attempts} attempts</p>
        <p>{progress.hintsUsed} hints used</p>
        <button
          type="button"
          className="bt sm"
          onClick={() => {
            for (const field of [
              'practiceGaps',
              'practiceFixes',
              'practiceRulingsChecked',
              'practiceFixesChecked',
              'practiceTwistGap',
              'practiceTwistGapChecked',
              'practiceTwistFix',
              'practiceTwistFixChecked',
              'practiceHints',
              'practiceAttempts',
              'practiceResult',
            ])
              onChangeField(field, '');
            onChangeField(CASE_FIELDS.twist, '');
            onChangeField('practiceResult', '');
          }}
        >
          Start over
        </button>
      </div>
    </aside>
  );

  const walkFixed = (story: FlowStory) => {
    if (!story.path.length) return;
    const fixed = story.fixes?.[story.fix ?? -1];
    if (!fixed) return;
    const nextMap = applyFix(map, fixed);
    if (!nextMap.screens.includes(story.path[0]!)) return;
    setTrail([...story.path]);
    setCurrent(story.path[story.path.length - 1]!);
  };

  const practice = (
    <div className="stories-practice-layout">
      <div className="stories-practice-main">
        {progress.closed ? (
          <section className="stories-practice-debrief" aria-label="Case debrief">
            <h3>{item.title} debrief</h3>
            {[...item.stories, item.twistStory].map((story) => {
              const learnerGap = gaps[story.id];
              const learnerFix = Number.parseInt(fixes[story.id] ?? '', 10);
              const gapLabel = FLOW_GAPS.find((gap) => gap.id === learnerGap)?.label ?? 'Not ruled';
              const rightGap = FLOW_GAPS.find((gap) => gap.id === story.gap)!;
              return (
                <article className="stories-debrief-row" key={story.id}>
                  <p>
                    <strong>{story.text}</strong>
                  </p>
                  <p>Your ruling: {gapLabel}</p>
                  <p>
                    Right gap: {rightGap.label}. {story.why}
                  </p>
                  {story.fixes && story.fix !== undefined && (
                    <>
                      <p>
                        Your fix:{' '}
                        {Number.isInteger(learnerFix) && story.fixes[learnerFix]
                          ? describeFix(story.fixes[learnerFix]!)
                          : 'Not chosen'}
                      </p>
                      <p>
                        Right fix: {describeFix(story.fixes[story.fix]!)}. {story.fixWhy}
                      </p>
                    </>
                  )}
                </article>
              );
            })}
          </section>
        ) : (
          <>
            <article className="stories-practice-card" aria-label="Practice case">
              <span className="lbl">Client</span>
              <h3>{item.client.name}</h3>
              <p>{item.client.product}</p>
              <span className="tag tu">Level {item.tier}</span>
            </article>

            <section className="stories-map" aria-label="The map">
              <h3>The map</h3>
              <div className="stories-screen-list">
                {item.screens.map((screen) => (
                  <article className="stories-screen-card" key={screen}>
                    <h4>
                      {screen}
                      {screen === item.start && <span className="tag">Start</span>}
                      {item.ends.includes(screen) && <span className="tag ok">End</span>}
                    </h4>
                    {movesFrom(map, screen).length ? (
                      <ul>
                        {movesFrom(map, screen).map(([from, action, to]) => (
                          <li key={`${from}-${action}-${to}`}>
                            {action} → {to}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="sm mu">No outgoing moves</p>
                    )}
                  </article>
                ))}
              </div>
            </section>

            <section className="stories-walker" aria-label="Walk it">
              <h3>Walk it</h3>
              <p>
                <strong>Current screen:</strong> {current}
              </p>
              {isDeadEnd(map, current) && (
                <p className="stories-verdict wrong">No way on from here</p>
              )}
              <div className="stories-move-buttons">
                {movesFrom(map, current).map(([from, action, to]) => (
                  <button
                    type="button"
                    className="bt sm"
                    key={`${from}-${action}-${to}`}
                    onClick={() => {
                      setTrail((old) => [...old, to]);
                      setCurrent(to);
                    }}
                  >
                    {action} → {to}
                  </button>
                ))}
              </div>
              <p className="stories-trail">
                <strong>Trail:</strong> {trail.join(' → ')}
              </p>
              <div className="stories-walker-actions">
                <button
                  type="button"
                  className="bt sm"
                  onClick={() => {
                    setTrail((old) => (old.length > 1 ? old.slice(0, -1) : old));
                    setCurrent(trail.length > 1 ? trail[trail.length - 2]! : item.start);
                  }}
                >
                  Back one step
                </button>
                <button
                  type="button"
                  className="bt sm"
                  onClick={() => {
                    setCurrent(item.start);
                    setTrail([item.start]);
                  }}
                >
                  Restart
                </button>
              </div>
            </section>

            <section className="stories-rulings" aria-label="Rule the stories">
              <h3>Rule the stories</h3>
              {item.stories.map((story) => {
                const chosen = gaps[story.id];
                const right = chosen === story.gap;
                return (
                  <article className="stories-story-row" key={story.id}>
                    <p>
                      <strong>{story.text}</strong>
                    </p>
                    <div className="stories-gap-buttons" aria-label={`Rule ${story.id}`}>
                      {FLOW_GAPS.map((gap) => (
                        <button
                          type="button"
                          key={gap.id}
                          className={`bt sm${chosen === gap.id ? ' pr' : ''}`}
                          title={gap.meaning}
                          aria-pressed={chosen === gap.id}
                          onClick={() => chooseGap(story.id, gap.id)}
                        >
                          {gap.label}
                        </button>
                      ))}
                    </div>
                    {rulingsChecked && (
                      <div className={`stories-verdict ${right ? 'ok' : 'wrong'}`}>
                        <strong>{right ? 'Right' : 'Wrong'}</strong>
                        {right || stepRevealed(session, 'rulings') ? (
                          <span>
                            Right gap: {FLOW_GAPS.find((gap) => gap.id === story.gap)!.label}.{' '}
                            {story.why}
                          </span>
                        ) : (
                          <span>Look again…</span>
                        )}
                      </div>
                    )}
                    {hint(story.id)}
                  </article>
                );
              })}
              {rulingsChecked && progress.rulingsRight ? (
                <span className="tag ok">✓ All stories ruled right</span>
              ) : (
                <button type="button" className="bt pr" onClick={checkRulings}>
                  Check rulings
                </button>
              )}
            </section>

            {rulingsChecked && progress.rulingsRight && (
              <section className="stories-fixes" aria-label="Fix the map">
                <h3>Fix the map</h3>
                {item.stories
                  .filter((story) => story.gap !== 'supported')
                  .map((story) => {
                    const chosen = fixes[story.id];
                    const chosenIndex = Number.parseInt(chosen ?? '', 10);
                    const right = Number.isInteger(chosenIndex) && chosenIndex === story.fix;
                    return (
                      <article className="stories-fix-row" key={story.id}>
                        <p>
                          <strong>{story.text}</strong>
                        </p>
                        <div
                          className="stories-fix-options"
                          role="radiogroup"
                          aria-label={`Fix ${story.id}`}
                        >
                          {story.fixes?.map((fix, index) => (
                            <button
                              type="button"
                              role="radio"
                              aria-checked={chosenIndex === index}
                              key={describeFix(fix)}
                              className={`bt sm${chosenIndex === index ? ' pr' : ''}`}
                              onClick={() => chooseFix(story.id, index)}
                            >
                              {describeFix(fix)}
                            </button>
                          ))}
                        </div>
                        {fixesChecked && (
                          <div className={`stories-verdict ${right ? 'ok' : 'wrong'}`}>
                            <strong>{right ? 'Right' : 'Wrong'}</strong>
                            {!right && !stepRevealed(session, 'fixes') ? (
                              <span>Look again…</span>
                            ) : right ? (
                              <span>{story.fixWhy}</span>
                            ) : (
                              <span>
                                {describeFix(story.fixes![story.fix!]!)}. {story.fixWhy}
                              </span>
                            )}
                          </div>
                        )}
                        {right && (
                          <button type="button" className="bt sm" onClick={() => walkFixed(story)}>
                            Walk the fixed story
                          </button>
                        )}
                      </article>
                    );
                  })}
                {fixesChecked && progress.fixesRight ? (
                  <span className="tag ok">✓ Map fixed</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkFixes}>
                    Check fixes
                  </button>
                )}
              </section>
            )}

            {progress.fixesRight && (
              <section className="stories-twist" aria-label="Twist">
                <h3>Twist</h3>
                <p>{item.twist}</p>
                <div className="stories-gap-buttons" role="radiogroup" aria-label="Twist ruling">
                  {FLOW_GAPS.map((gap) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={
                        (session?.practiceTwistGap ?? gaps[item.twistStory.id]) === gap.id
                      }
                      className={`bt sm${(session?.practiceTwistGap ?? gaps[item.twistStory.id]) === gap.id ? ' pr' : ''}`}
                      key={gap.id}
                      title={gap.meaning}
                      onClick={() => chooseTwistGap(gap.id)}
                    >
                      {gap.label}
                    </button>
                  ))}
                </div>
                {twistGapChecked && (
                  <div
                    className={`stories-verdict ${(session?.practiceTwistGap ?? gaps[item.twistStory.id]) === item.twistStory.gap ? 'ok' : 'wrong'}`}
                  >
                    <strong>
                      {(session?.practiceTwistGap ?? gaps[item.twistStory.id]) ===
                      item.twistStory.gap
                        ? 'Right'
                        : 'Wrong'}
                    </strong>
                  </div>
                )}
                {(session?.practiceTwistGap ?? gaps[item.twistStory.id]) === item.twistStory.gap &&
                  item.twistStory.gap !== 'supported' && (
                    <div className="stories-fix-options" role="radiogroup" aria-label="Twist fix">
                      {item.twistStory.fixes?.map((fix, index) => (
                        <button
                          type="button"
                          role="radio"
                          aria-checked={
                            Number.parseInt(session?.practiceTwistFix ?? '', 10) === index
                          }
                          className={`bt sm${Number.parseInt(session?.practiceTwistFix ?? '', 10) === index ? ' pr' : ''}`}
                          key={describeFix(fix)}
                          onClick={() => chooseTwistFix(index)}
                        >
                          {describeFix(fix)}
                        </button>
                      ))}
                    </div>
                  )}
                {!twistGapChecked ? (
                  <button type="button" className="bt pr" onClick={checkTwistGap}>
                    Check twist ruling
                  </button>
                ) : (session?.practiceTwistGap ?? gaps[item.twistStory.id]) ===
                    item.twistStory.gap &&
                  item.twistStory.gap !== 'supported' &&
                  !twistFixChecked ? (
                  <button type="button" className="bt pr" onClick={checkTwistFix}>
                    Check twist fix
                  </button>
                ) : progress.twistRight ? (
                  <p className="stories-case-status" role="status">
                    Case complete — <strong>File my verdict</strong>
                  </p>
                ) : null}
              </section>
            )}
          </>
        )}
      </div>
      <LabSide>{practiceSide}</LabSide>
    </div>
  );

  return (
    <section className="pn stories-flow lab-fill" aria-label="Stories and Flow Mapper">
      <div className="ph">
        <span>User Stories and Flow Mapper</span>
        <div className="stories-mode-toggle" role="group" aria-label="Stories and Flow Mapper mode">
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
        {mode === 'own' && <span className="tag">Output: Stories and flow</span>}
      </div>
      {mode === 'practice' ? (
        practice
      ) : (
        <div className={`stories-own-body${slots.side ? '' : ' with-side'}`}>
          <div className="stories-own-main">
            <h2>{projectName.trim() || 'My project'}</h2>
            <label className="c">
              <span className="lbl">User stories · one per line</span>
              <span className="sm mu">As a [user], I can [action] so that [outcome].</span>
              <textarea
                className="in"
                rows={6}
                maxLength={8_000}
                value={ownStory}
                onChange={(event) => updateOwn('story', event.currentTarget.value)}
                aria-label="User stories"
              />
            </label>
            <label className="c">
              <span className="lbl">Screen flow · one transition per line</span>
              <span className="sm mu">Format: Screen A -&gt; action -&gt; Screen B</span>
              <textarea
                className="in"
                rows={5}
                maxLength={8_000}
                value={ownFlow}
                onChange={(event) => updateOwn('flow', event.currentTarget.value)}
                aria-label="Screen transitions"
              />
            </label>
            <label className="c">
              <span className="lbl">End screens</span>
              <span className="sm mu">Comma-separated screens where a journey can finish.</span>
              <input
                className="in"
                value={ownEnds}
                onChange={(event) => updateOwn('terminalScreens', event.currentTarget.value)}
                aria-label="End screens"
              />
            </label>
            <pre className="code stories-preview" aria-live="polite">
              {ownResult}
            </pre>
          </div>
          <LabSide>
            <aside className="term-side stories-own-side" aria-label="Flow checks">
              <span className="lbl">Flow validation</span>
              <p className="sm mu">Every row is parsed as a source, action, and destination.</p>
            </aside>
          </LabSide>
        </div>
      )}
    </section>
  );
};
