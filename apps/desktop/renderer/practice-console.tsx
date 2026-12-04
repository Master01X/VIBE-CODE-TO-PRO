import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

/** A line of a practice console. add/del/meta colour diffs (git). */
export interface ConsoleLine {
  readonly kind: 'input' | 'output' | 'error' | 'info' | 'success' | 'add' | 'del' | 'meta';
  readonly text: string;
}

export const isConsoleLines = (value: unknown): value is ConsoleLine[] =>
  Array.isArray(value) &&
  value.every(
    (line) =>
      line &&
      typeof line === 'object' &&
      typeof (line as ConsoleLine).text === 'string' &&
      typeof (line as ConsoleLine).kind === 'string',
  );

/**
 * The screen of a practice shell (Terminal Sandbox, Git Playground): a dark terminal that follows
 * its newest output, with the prompt inline, Up/Down for earlier commands, Tab to complete,
 * Ctrl+L to clear and Ctrl+C to cancel. The tool owns what the commands do.
 */
export const PracticeConsole = ({
  lines,
  prompt,
  history,
  intro,
  onRun,
  onComplete,
  onClear,
  onCancel,
  label = 'Terminal',
}: {
  lines: readonly ConsoleLine[];
  prompt: string;
  /** Earlier commands, oldest first, for Up and Down. */
  history: readonly string[];
  /** Shown while the console is empty. */
  intro: ReactNode;
  onRun: (line: string) => void;
  /** Completes the line on Tab; omit to leave Tab alone. */
  onComplete?: ((line: string) => string) | undefined;
  onClear: () => void;
  /** Ctrl+C: the line as typed, to echo with ^C. */
  onCancel: (line: string) => void;
  label?: string;
}) => {
  const [draft, setDraft] = useState('');
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = `${label.toLowerCase().replace(/\W+/g, '-')}-input`;

  // A terminal follows its newest output, and stays at the bottom when its box resizes, unless
  // the learner scrolled up to read.
  const pinned = useRef(true);
  useLayoutEffect(() => {
    const output = outputRef.current;
    if (!output) return;
    output.scrollTop = output.scrollHeight;
    pinned.current = true;
  }, [lines, prompt]);
  useEffect(() => {
    const output = outputRef.current;
    if (!output || typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(() => {
      if (pinned.current) output.scrollTop = output.scrollHeight;
    });
    observer.observe(output);
    return () => observer.disconnect();
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const line = draft;
    setDraft('');
    setHistoryIndex(null);
    onRun(line);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowUp' && history.length) {
      event.preventDefault();
      const index = historyIndex === null ? history.length - 1 : Math.max(historyIndex - 1, 0);
      setHistoryIndex(index);
      setDraft(history[index] ?? '');
    } else if (event.key === 'ArrowDown' && historyIndex !== null) {
      event.preventDefault();
      const index = historyIndex + 1;
      setHistoryIndex(index >= history.length ? null : index);
      setDraft(index >= history.length ? '' : (history[index] ?? ''));
    } else if (event.key === 'Tab' && onComplete) {
      event.preventDefault();
      setDraft(onComplete(draft));
    } else if (event.key === 'l' && event.ctrlKey) {
      event.preventDefault();
      onClear();
    } else if (event.key === 'c' && event.ctrlKey && !window.getSelection()?.toString()) {
      event.preventDefault();
      onCancel(draft);
      setDraft('');
      setHistoryIndex(null);
    }
  };

  return (
    <div
      className="term-screen"
      onMouseUp={() => {
        if (!window.getSelection()?.toString()) inputRef.current?.focus();
      }}
    >
      <div
        className="term-output"
        ref={outputRef}
        role="log"
        aria-label={`${label} output`}
        onScroll={(event) => {
          const output = event.currentTarget;
          pinned.current = output.scrollHeight - output.scrollTop - output.clientHeight < 24;
        }}
      >
        {lines.length === 0 && <p className="term-line info">{intro}</p>}
        {lines.map((line, index) => (
          <p className={`term-line ${line.kind}`} key={index}>
            {line.text}
          </p>
        ))}
        <form className="term-input-row" onSubmit={submit}>
          <label className="term-prompt" htmlFor={inputId}>
            {prompt}
          </label>
          <input
            id={inputId}
            ref={inputRef}
            className="term-input"
            aria-label={`${label} command`}
            value={draft}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            onChange={(event) => {
              setDraft(event.target.value);
              setHistoryIndex(null);
            }}
            onKeyDown={onKeyDown}
          />
        </form>
      </div>
      <p className="term-keys mu sm">
        <kbd>Enter</kbd> run · <kbd>↑</kbd> <kbd>↓</kbd> earlier commands
        {onComplete && (
          <>
            {' '}
            · <kbd>Tab</kbd> complete a name
          </>
        )}{' '}
        · <kbd>Ctrl</kbd>+<kbd>L</kbd> clear · <kbd>Ctrl</kbd>+<kbd>C</kbd> cancel
      </p>
    </div>
  );
};

export interface MissionView {
  readonly title: string;
  readonly goal: string;
  readonly hint: string;
}

/** The mission checklist of a practice tool: done, current (goal and a hint on request), later. */
export const MissionList = ({
  missions,
  completed,
  doneMessage,
}: {
  missions: readonly MissionView[];
  completed: number;
  doneMessage: string;
}) => {
  const [hintShown, setHintShown] = useState<number | null>(null);
  const allDone = completed >= missions.length;
  return (
    <div className="term-card">
      <div className="term-card-head">
        <span className="lbl">Missions</span>
        <span className={`tag${allDone ? ' ok' : ''}`}>
          {completed} / {missions.length}
        </span>
      </div>
      <ol className="term-missions">
        {missions.map((mission, index) => {
          const status = index < completed ? 'done' : index === completed ? 'now' : 'later';
          return (
            <li key={mission.title} className={`term-mission ${status}`}>
              <span className="term-mission-mark" aria-hidden="true">
                {status === 'done' ? '✓' : index + 1}
              </span>
              <div>
                <span className="term-mission-title">
                  {mission.title}
                  {status === 'done' && <span className="sr-only"> (done)</span>}
                </span>
                {status === 'now' && (
                  <>
                    <p className="term-mission-goal">{mission.goal}</p>
                    {hintShown === index ? (
                      <code className="term-hint">{mission.hint}</code>
                    ) : (
                      <button
                        type="button"
                        className="term-hint-button"
                        onClick={() => setHintShown(index)}
                      >
                        Show a hint
                      </button>
                    )}
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {allDone && (
        <p className="msg ok term-all-done" role="status">
          {doneMessage}
        </p>
      )}
    </div>
  );
};

/** “Start over”, asked twice so a slip of the mouse does not wipe the practice. */
export const StartOver = ({ what, onConfirm }: { what: string; onConfirm: () => void }) => {
  const [asking, setAsking] = useState(false);
  return (
    <div className="term-reset">
      {asking ? (
        <>
          <span className="sm">Reset {what}?</span>
          <button
            type="button"
            className="bt sm er"
            onClick={() => {
              setAsking(false);
              onConfirm();
            }}
          >
            Start over
          </button>
          <button type="button" className="bt sm" onClick={() => setAsking(false)}>
            Cancel
          </button>
        </>
      ) : (
        <button type="button" className="bt sm" onClick={() => setAsking(true)}>
          Start over
        </button>
      )}
    </div>
  );
};

/** A command the learner typed, and whether it worked: the tool's command log. */
export interface CommandRecord {
  readonly command: string;
  readonly ok: boolean;
}

export const isCommandRecords = (value: unknown): value is CommandRecord[] =>
  Array.isArray(value) &&
  value.every(
    (entry) =>
      entry &&
      typeof entry === 'object' &&
      typeof (entry as CommandRecord).command === 'string' &&
      typeof (entry as CommandRecord).ok === 'boolean',
  );

/** Reads a saved JSON field, falling back when it is missing or not the expected shape. */
export const parseSaved = <T,>(
  raw: string | undefined,
  valid: (value: unknown) => value is T,
  fallback: T,
): T => {
  if (!raw) return fallback;
  try {
    const value: unknown = JSON.parse(raw);
    return valid(value) ? value : fallback;
  } catch {
    return fallback;
  }
};
