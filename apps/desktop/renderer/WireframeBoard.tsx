import { useState } from 'react';
import { LabSide } from './lab-side-slot.js';
import { StartOver } from './practice-console.js';
import {
  CASE_FIELDS,
  caseClosed,
  countStepTry,
  currentCase,
  readCaseLog,
  stepRevealed,
} from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import {
  BLOCK_KINDS,
  SCREEN_KINDS,
  WIREFRAME_CASES,
  WIREFRAME_OWN_FIELDS,
  screenTitle,
  type BlockKind,
  type ScreenKind,
  type WireframeCase,
} from './wireframe-cases.js';
import './wireframe-board.css';

const readPracticeObject = (raw: string | undefined): Record<string, string> => {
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

const readPracticeArray = (raw: string | undefined): string[] => {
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

export interface WireframePracticeProgress {
  readonly screensRight: boolean;
  readonly screensCount: number;
  readonly screensTotal: number;
  readonly blocksRight: boolean;
  readonly blocksCount: number;
  readonly blocksTotal: number;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const wireframePracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: WireframeCase = WIREFRAME_CASES[0]!,
): WireframePracticeProgress => {
  const screens = readPracticeObject(next.practiceScreens);
  const screensCount = item.screens.filter((screen) => screens[screen.id] === screen.kind).length;
  const screensRight =
    next.practiceScreensChecked === 'true' &&
    item.screens.every((screen) => screens[screen.id] === screen.kind);
  const blocks = readPracticeObject(next.practiceBlocks);
  const blocksCount = item.sketch.blocks.filter((block) => blocks[block.id] === block.kind).length;
  const blocksRight =
    next.practiceBlocksChecked === 'true' &&
    item.sketch.blocks.every((block) => blocks[block.id] === block.kind);
  const twistIndex = Number.parseInt(next.practiceTwist ?? '', 10);
  const twistRight =
    next.practiceTwistChecked === 'true' &&
    Number.isInteger(twistIndex) &&
    twistIndex === item.twistAnswer;
  const attempts = Math.max(0, Number.parseInt(next.practiceAttempts ?? '', 10) || 0);
  const hintsUsed = readPracticeArray(next.practiceHints).length;
  const closed = caseClosed(readCaseLog(next), item.id);
  const summary = [
    `Practice case: ${item.title}`,
    `Screens decided: ${screensCount}/${item.screens.length}${screensRight ? ' (right)' : ''}`,
    `Screen sketched: ${blocksCount}/${item.sketch.blocks.length}${blocksRight ? ' (right)' : ''}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    screensRight,
    screensCount,
    screensTotal: item.screens.length,
    blocksRight,
    blocksCount,
    blocksTotal: item.sketch.blocks.length,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

export const flowScreenNames = (flow: string): string[] => {
  const screens = new Set<string>();
  for (const line of flow.split('\n')) {
    const parts = line.split('->').map((part) => part.trim());
    if (parts.length !== 3 || !parts.every(Boolean)) continue;
    screens.add(parts[0]!);
    screens.add(parts[2]!);
  }
  return [...screens];
};

export const buildWireframeResult = (
  screenNames: readonly string[],
  activeScreen: string,
  blocksByScreen: Readonly<Record<string, readonly string[]>>,
): string =>
  screenNames.length
    ? screenNames
        .map((screen) => {
          const screenBlocks = blocksByScreen[screen] ?? [];
          return `${screen}:\n${screenBlocks.length ? screenBlocks.map((block) => `- ${block}`).join('\n') : '- No blocks added yet.'}`;
        })
        .join('\n\n')
    : 'Add screens in the flow mapper or create a screen below.';

interface WireframeBoardProps {
  projectName: string;
  flow?: string;
  session: Record<string, string> | undefined;
  onChangeField: (field: string, value: string) => void;
  onChangeOutput?: ((value: string) => void) | undefined;
}

export const WireframeBoard = ({
  projectName,
  flow = '',
  session,
  onChangeField,
  onChangeOutput,
}: WireframeBoardProps) => {
  const mode = labModeOf({ keepFields: WIREFRAME_OWN_FIELDS }, session) ?? 'own';
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const item = currentCase(WIREFRAME_CASES, session) ?? WIREFRAME_CASES[0]!;

  const [blockDraft, setBlockDraft] = useState('');
  const [screenDraft, setScreenDraft] = useState('');
  const savedActiveScreen = session?.activeScreen ?? '';
  const savedScreens = (session?.screens ?? '')
    .split('\n')
    .map((screen) => screen.trim())
    .filter(Boolean);
  const screens = [...new Set([...savedScreens, ...flowScreenNames(flow)])];
  const activeScreen = screens.includes(savedActiveScreen) ? savedActiveScreen : (screens[0] ?? '');
  const ownBlocks = (session?.[`blocks-${activeScreen}`] ?? '').split('\n').filter(Boolean);

  const blocksByScreen = Object.fromEntries(
    screens.map((screen) => [
      screen,
      screen === activeScreen
        ? ownBlocks
        : (session?.[`blocks-${screen}`] ?? '').split('\n').filter(Boolean),
    ]),
  );
  const ownResult = buildWireframeResult(screens, activeScreen, blocksByScreen);
  const saveOwnResult = (
    nextScreens: readonly string[],
    nextBlocks: Record<string, readonly string[]>,
  ) => {
    const result = buildWireframeResult(nextScreens, activeScreen, nextBlocks);
    onChangeField('result', result);
    onChangeOutput?.(result);
  };
  const updateBlocks = (nextBlocks: string[]) => {
    onChangeField(`blocks-${activeScreen}`, nextBlocks.join('\n'));
    const next = { ...blocksByScreen, [activeScreen]: nextBlocks };
    saveOwnResult(screens, next);
  };
  const addScreen = () => {
    const name = screenDraft.trim();
    if (!name || screens.some((screen) => screen.toLowerCase() === name.toLowerCase())) return;
    const nextScreens = [...screens, name];
    onChangeField('screens', nextScreens.join('\n'));
    onChangeField('activeScreen', name);
    saveOwnResult(nextScreens, { ...blocksByScreen, [name]: [] });
    setScreenDraft('');
  };

  const screensAnswers = readPracticeObject(session?.practiceScreens);
  const blocksAnswers = readPracticeObject(session?.practiceBlocks);
  const hints = readPracticeArray(session?.practiceHints);
  const progress = wireframePracticeProgress(session ?? {}, item);
  const screensChecked = session?.practiceScreensChecked === 'true';
  const blocksChecked = session?.practiceBlocksChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const screensRevealed = screensChecked && stepRevealed(session, 'screens');
  const sketchRevealed = blocksChecked && stepRevealed(session, 'sketch');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', wireframePracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="wireframe-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="wireframe-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const chooseScreen = (screenId: string, kind: ScreenKind) =>
    savePractice({
      practiceScreens: JSON.stringify({ ...screensAnswers, [screenId]: kind }),
      practiceScreensChecked: '',
    });
  const checkScreens = () =>
    savePractice({
      practiceScreensChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'screens'),
    });
  const chooseBlock = (blockId: string, kind: BlockKind) =>
    savePractice({
      practiceBlocks: JSON.stringify({ ...blocksAnswers, [blockId]: kind }),
      practiceBlocksChecked: '',
    });
  const checkSketch = () => {
    const right = item.sketch.blocks.every((block) => blocksAnswers[block.id] === block.kind);
    savePractice({
      practiceBlocksChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'sketch'),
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
    <aside className="wireframe-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.screensRight ? 'Screens decided' : 'Screens not decided yet'}</p>
        {progress.screensRight && (
          <p>{progress.blocksRight ? 'Screen sketched' : 'Screen not sketched yet'}</p>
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
              'practiceScreens',
              'practiceScreensChecked',
              'practiceBlocks',
              'practiceBlocksChecked',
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

  const sketchedScreen = item.screens.find((screen) => screen.id === item.sketch.screenId);
  const practice = (
    <div className="wireframe-practice-layout">
      <div className="wireframe-practice-main">
        {progress.closed ? (
          <section className="wireframe-practice-debrief" aria-label="Case debrief">
            <h3>{item.title} debrief</h3>
            {item.screens.map((screen) => {
              const learner = SCREEN_KINDS.find((kind) => kind.id === screensAnswers[screen.id]);
              const right = SCREEN_KINDS.find((kind) => kind.id === screen.kind);
              return (
                <article className="wireframe-debrief-row" key={screen.id}>
                  <p>
                    <strong>{screenTitle(screen)}</strong>
                  </p>
                  <p>Your choice: {learner?.label ?? 'Not decided'}</p>
                  <p>
                    Right kind: {right?.label}. {screen.why}
                  </p>
                </article>
              );
            })}
            {item.sketch.blocks.map((block) => {
              const learner = BLOCK_KINDS.find((kind) => kind.id === blocksAnswers[block.id]);
              const right = BLOCK_KINDS.find((kind) => kind.id === block.kind);
              return (
                <article className="wireframe-debrief-row" key={block.id}>
                  <p>
                    <strong>{block.text}</strong>
                  </p>
                  <p>Your choice: {learner?.label ?? 'Not decided'}</p>
                  <p>
                    Right kind: {right?.label}. {block.why}
                  </p>
                </article>
              );
            })}
            {sketchedScreen && (
              <article className="wireframe-debrief-row">
                <p>
                  <strong>Finished sketch: {screenTitle(sketchedScreen)}</strong>
                </p>
                <ul className="wireframe-live-list" aria-label="Finished sketch">
                  {item.sketch.blocks
                    .filter((block) => block.kind === 'belongs')
                    .map((block) => (
                      <li key={block.id}>{block.text}</li>
                    ))}
                </ul>
              </article>
            )}
            <article className="wireframe-debrief-row">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="wireframe-practice-card" aria-label="Case card">
              <h3>{item.title}</h3>
              <p>
                <strong>{item.client.name}</strong> — {item.client.product}
              </p>
              <p>
                <strong>{item.goal}</strong>
              </p>
              <ul>
                {item.stories.map((story) => (
                  <li key={story}>{story}</li>
                ))}
              </ul>
              <p>
                <strong>The MVP leaves out: {item.mvpExcludes}</strong>
              </p>
            </section>

            <section className="wireframe-screens" aria-label="Screens and states">
              <h3>1. Screens and states</h3>
              {hint('screens')}
              {item.screens.map((screen) => {
                const learnerKind = screensAnswers[screen.id];
                const rowRight = screensChecked && learnerKind === screen.kind;
                const rowWrong = screensChecked && learnerKind !== screen.kind;
                const revealRow = rowRight || screensRevealed;
                return (
                  <article
                    className="wireframe-screen-row"
                    key={screen.id}
                    aria-label={screenTitle(screen)}
                  >
                    <div className="wireframe-screen-head">
                      <strong>{screenTitle(screen)}</strong>
                      {hint(screen.id)}
                    </div>
                    <div
                      className="wireframe-kind-buttons"
                      role="group"
                      aria-label={`Kind for ${screenTitle(screen)}`}
                    >
                      {SCREEN_KINDS.map((kind) => (
                        <button
                          type="button"
                          className={`bt sm${learnerKind === kind.id ? ' pr' : ''}`}
                          title={kind.meaning}
                          aria-label={kind.label}
                          aria-pressed={learnerKind === kind.id}
                          key={kind.id}
                          onClick={() => chooseScreen(screen.id, kind.id)}
                        >
                          {kind.label}
                        </button>
                      ))}
                    </div>
                    {rowWrong && <p className="wireframe-verdict wrong">Look again…</p>}
                    {revealRow && (
                      <p className="wireframe-practice-reason">
                        <strong>
                          {SCREEN_KINDS.find((kind) => kind.id === screen.kind)?.label}
                        </strong>
                        . {screen.why}
                      </p>
                    )}
                  </article>
                );
              })}
              {progress.screensRight ? (
                <span className="wireframe-verdict ok">✓ Screens decided</span>
              ) : (
                <button type="button" className="bt pr" onClick={checkScreens}>
                  Check
                </button>
              )}
            </section>

            {progress.screensRight && sketchedScreen && (
              <section className="wireframe-sketch" aria-label="Sketch the screen">
                <h3>2. Sketch the screen</h3>
                <p>
                  <strong>Sketch: {screenTitle(sketchedScreen)}</strong>
                </p>
                {hint('blocks')}
                <div className="wireframe-sketch-columns">
                  <div className="wireframe-block-list" aria-label="Proposed wireframe blocks">
                    {item.sketch.blocks.map((block) => {
                      const learnerKind = blocksAnswers[block.id];
                      const rowRight = blocksChecked && learnerKind === block.kind;
                      const rowWrong = blocksChecked && learnerKind !== block.kind;
                      const revealRow = rowRight || sketchRevealed;
                      return (
                        <article
                          className="wireframe-block-row"
                          key={block.id}
                          aria-label={block.text}
                        >
                          <div className="wireframe-block-head">
                            <strong>{block.text}</strong>
                            {hint(block.id)}
                          </div>
                          <div
                            className="wireframe-kind-buttons"
                            role="group"
                            aria-label={`Kind for ${block.text}`}
                          >
                            {BLOCK_KINDS.map((kind) => (
                              <button
                                type="button"
                                className={`bt sm${learnerKind === kind.id ? ' pr' : ''}`}
                                title={kind.meaning}
                                aria-label={kind.label}
                                aria-pressed={learnerKind === kind.id}
                                key={kind.id}
                                onClick={() => chooseBlock(block.id, kind.id)}
                              >
                                {kind.label}
                              </button>
                            ))}
                          </div>
                          {rowWrong && <p className="wireframe-verdict wrong">Look again…</p>}
                          {revealRow && (
                            <p className="wireframe-practice-reason">
                              <strong>
                                {BLOCK_KINDS.find((kind) => kind.id === block.kind)?.label}
                              </strong>
                              . {block.why}
                            </p>
                          )}
                        </article>
                      );
                    })}
                    {progress.blocksRight ? (
                      <span className="wireframe-verdict ok">✓ Screen sketched</span>
                    ) : (
                      <button type="button" className="bt pr" onClick={checkSketch}>
                        Check sketch
                      </button>
                    )}
                  </div>
                  <div
                    className="wireframe-live-frame"
                    aria-label={`Sketch of ${screenTitle(sketchedScreen)}`}
                  >
                    <div className="wireframe-live-header">{screenTitle(sketchedScreen)}</div>
                    <ul className="wireframe-live-list">
                      {item.sketch.blocks
                        .filter((block) => blocksAnswers[block.id] === 'belongs')
                        .map((block) => (
                          <li key={block.id}>{block.text}</li>
                        ))}
                    </ul>
                    {!item.sketch.blocks.some((block) => blocksAnswers[block.id] === 'belongs') && (
                      <p className="wireframe-live-empty">Blocks you mark Belongs appear here</p>
                    )}
                  </div>
                </div>
              </section>
            )}

            {progress.blocksRight && session?.labTwist === item.id && (
              <section className="wireframe-practice-twist" aria-label="Twist">
                <h3>3. Twist</h3>
                <p>{item.twist}</p>
                <div
                  className="wireframe-twist-options"
                  role="radiogroup"
                  aria-label="Twist ruling"
                >
                  {item.twistOptions.map((option, index) => (
                    <button
                      type="button"
                      role="radio"
                      className={`bt${String(index) === session.practiceTwist ? ' pr' : ''}`}
                      aria-checked={String(index) === session.practiceTwist}
                      key={option}
                      onClick={() => chooseTwist(index)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                {twistChecked && (twistRevealed || progress.twistRight) && (
                  <p className="wireframe-practice-reason">
                    <strong>{item.twistOptions[item.twistAnswer]}</strong>. {item.twistWhy}
                  </p>
                )}
                {progress.twistRight ? (
                  <p className="wireframe-case-status" role="status">
                    ✓ Case complete — <strong>File my verdict</strong>
                  </p>
                ) : (
                  <button type="button" className="bt pr" onClick={checkTwist}>
                    Check ruling
                  </button>
                )}
              </section>
            )}
          </>
        )}
      </div>
      <LabSide>{practiceSide}</LabSide>
    </div>
  );

  const own = (
    <div className="wireframe-own">
      <div className="wireframe-own-layout">
        <div className="wireframe-own-controls">
          <span className="lbl">Screens and blocks</span>
          <div className="wireframe-own-screen-buttons" role="group" aria-label="Wireframe screen">
            {screens.map((screen) => (
              <button
                className={`tag${screen === activeScreen ? ' ac' : ''}`}
                type="button"
                aria-pressed={screen === activeScreen}
                key={screen}
                onClick={() => onChangeField('activeScreen', screen)}
              >
                {screen}
              </button>
            ))}
          </div>
          <form
            className="wireframe-own-add-screen"
            onSubmit={(event) => {
              event.preventDefault();
              addScreen();
            }}
          >
            <input
              className="in"
              value={screenDraft}
              onChange={(event) => setScreenDraft(event.currentTarget.value)}
              aria-label="New wireframe screen"
              placeholder="Add a screen from your project"
            />
            <button
              className="bt"
              type="submit"
              disabled={
                !screenDraft.trim() ||
                screens.some((screen) => screen.toLowerCase() === screenDraft.trim().toLowerCase())
              }
            >
              Add screen
            </button>
          </form>
          <span className="sm mu">Add flow-mapped screens automatically or define another.</span>
          <span className="lbl">UI blocks for {activeScreen || 'the selected screen'}</span>
          {['Header', 'List', 'Card', 'Form', 'Button'].map((block) => (
            <button
              className="card wireframe-own-block-button"
              type="button"
              key={block}
              disabled={!activeScreen}
              onClick={() => updateBlocks([...ownBlocks, block])}
            >
              {block}
            </button>
          ))}
          <form
            className="wireframe-own-add-block"
            onSubmit={(event) => {
              event.preventDefault();
              if (!blockDraft.trim() || !activeScreen) return;
              updateBlocks([...ownBlocks, blockDraft.trim()]);
              setBlockDraft('');
            }}
          >
            <input
              className="in"
              value={blockDraft}
              onChange={(event) => setBlockDraft(event.currentTarget.value)}
              aria-label="New wireframe block"
              placeholder="Name a project-specific UI block"
            />
            <button className="bt" type="submit" disabled={!blockDraft.trim() || !activeScreen}>
              Add
            </button>
          </form>
        </div>
        <div className="wireframe-own-canvas" aria-label="Wireframe screens">
          {screens.map((screen) => (
            <div className="wireframe-own-screen" key={screen}>
              <span className="lbl">{screen}</span>
              {(blocksByScreen[screen] ?? []).slice(0, 7).map((block, index) => (
                <div className="wireframe-own-element" key={`${block}-${index}`}>
                  <span>{block}</span>
                  {screen === activeScreen && (
                    <button
                      className="bt sm"
                      type="button"
                      aria-label={`Remove ${block} from ${screen}`}
                      onClick={() =>
                        updateBlocks(ownBlocks.filter((_, blockIndex) => blockIndex !== index))
                      }
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
              {!blocksByScreen[screen]?.length && <span className="sm mu">No blocks added.</span>}
            </div>
          ))}
          {!screens.length && (
            <p className="msg tu">Create a screen or add transitions in the flow mapper.</p>
          )}
        </div>
        <div className="wireframe-own-checks">
          <span className="lbl">Checks</span>
          <span className="r">
            <span className={`cb${screens.length ? ' on' : ''}`} aria-hidden="true">
              {screens.length ? '✓' : ''}
            </span>
            Project screens defined
          </span>
          <span className="r">
            <span
              className={`cb${screens.length && screens.every((screen) => blocksByScreen[screen]?.length) ? ' on' : ''}`}
              aria-hidden="true"
            >
              {screens.length && screens.every((screen) => blocksByScreen[screen]?.length)
                ? '✓'
                : ''}
            </span>
            Every project screen has a block
          </span>
          <pre className="code wireframe-own-preview">{ownResult}</pre>
        </div>
      </div>
    </div>
  );

  return (
    <section
      className="pn wireframe-board"
      aria-label={`${projectName || 'My project'} Wireframe Board`}
    >
      <div className="ph">
        <h2 className="h2">Wireframe Board</h2>
        <div className="wireframe-mode-toggle" role="group" aria-label="Wireframe Board mode">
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
        {mode === 'own' && <span className="tag">Output: Wireframe set</span>}
      </div>
      {mode === 'practice' ? practice : own}
    </section>
  );
};
