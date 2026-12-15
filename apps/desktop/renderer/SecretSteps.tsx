import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CopyButton } from './CopyButton.js';
import {
  ALLOW_MARKER,
  compareSeverity,
  MAX_SCAN_CHARS,
  SECRET_RULES,
  type SecretFinding,
  type SecretScanResult,
  type SecretSeverity,
} from './secret-scan.js';
import { count, focusOnMount } from './tool-kit.js';

const SEVERITY: Record<SecretSeverity, { label: string; dot: string; tag: string }> = {
  critical: { label: 'Critical', dot: 'failed', tag: 'er' },
  high: { label: 'High', dot: 'partly', tag: 'ac' },
  medium: { label: 'Medium', dot: '', tag: 'tu' },
};
const RULES = [...SECRET_RULES].sort((left, right) =>
  compareSeverity(left.severity, right.severity),
);

const bySeverity = (findings: readonly SecretFinding[]): SecretFinding[] =>
  [...findings].sort(
    (left, right) => compareSeverity(left.severity, right.severity) || left.start - right.start,
  );

export interface UniqueSecret {
  readonly value: string;
  readonly finding: SecretFinding;
  readonly lines: readonly number[];
}

/** One entry per secret, however often it appears: it only has to be replaced once. */
export const uniqueSecrets = (
  text: string,
  findings: readonly SecretFinding[],
): readonly UniqueSecret[] => {
  const secrets = new Map<string, { value: string; finding: SecretFinding; lines: number[] }>();
  for (const finding of bySeverity(findings)) {
    const value = text.slice(finding.start, finding.end);
    const known = secrets.get(value);
    if (known) known.lines.push(finding.line);
    else secrets.set(value, { value, finding, lines: [finding.line] });
  }
  return [...secrets.values()];
};

const Rules = () => (
  <details className="sc-more">
    <summary>What it checks: {RULES.length} kinds of secret</summary>
    <ul className="sc-rules">
      {RULES.map((rule) => (
        <li key={rule.id}>
          <span className={`tag ${SEVERITY[rule.severity].tag}`}>
            {SEVERITY[rule.severity].label}
          </span>{' '}
          {rule.label}
        </li>
      ))}
    </ul>
    <p className="tk-hint">A key in any other format will not be found.</p>
  </details>
);

export const StartPage = ({
  alert,
  focusText,
  onCheck,
  onFile,
  onSample,
}: {
  alert: ReactNode;
  focusText: boolean;
  onCheck: (text: string) => void;
  onFile: () => void;
  onSample: () => void;
}) => {
  const [text, setText] = useState('');
  return (
    <div className="tk-start">
      <div className="tk-hero">
        <h2>Is it safe to share?</h2>
        <p>Check a prompt, a log or a file for keys and passwords before it leaves your PC.</p>
      </div>
      {alert}
      <form
        className="sc-ask"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim()) onCheck(text);
        }}
      >
        <textarea
          ref={focusText ? focusOnMount : undefined}
          className="in"
          aria-label="Text to check"
          placeholder="Paste it here, or drop a file."
          spellCheck={false}
          value={text}
          onChange={(event) => {
            const value = event.currentTarget.value;
            // A paste into the empty box is the whole job, so it is checked at once.
            const pasted = (event.nativeEvent as InputEvent).inputType === 'insertFromPaste';
            if (pasted && !text && value.trim()) onCheck(value);
            else setText(value);
          }}
        />
        <div className="sc-ask-foot">
          <span className="tk-hint">Checked on this PC. Nothing is sent or saved.</span>
          <button type="button" className="bt tk-big" onClick={onFile}>
            Open a file
          </button>
          <button type="submit" className="bt tk-big pr" disabled={!text.trim()}>
            Check it
          </button>
        </div>
      </form>
      <button type="button" className="tk-example" aria-label="Try a sample" onClick={onSample}>
        <span className="tk-example-path" aria-hidden="true">
          <span className="tag er">4 secrets</span>
          <i />
          <span className="tag ok">Safe copy</span>
        </span>
        <span className="tk-example-text">
          <strong>Try a sample</strong>
          <span>A settings file with fake keys, about to be pasted into a chat.</span>
        </span>
        <span className="tk-arrow" aria-hidden="true">
          →
        </span>
      </button>
      <Rules />
    </div>
  );
};

/** Longer texts show only the lines around each secret, so the screen stays fast. */
const MAX_LINES_SHOWN = 1_500;
const MAX_SECRETS_SHOWN = 300;
const CONTEXT = 3;

const linesToShow = (
  total: number,
  findings: readonly SecretFinding[],
  selected: SecretFinding | undefined,
): readonly number[] => {
  if (total <= MAX_LINES_SHOWN) return Array.from({ length: total }, (_, index) => index);
  const near = findings.slice(0, MAX_SECRETS_SHOWN);
  if (selected) near.push(selected);
  const shown = new Set<number>();
  if (!near.length) for (let index = 0; index < 200; index += 1) shown.add(index);
  for (const { line } of near)
    for (let index = line - 1 - CONTEXT; index < line + CONTEXT; index += 1)
      if (index >= 0 && index < total) shown.add(index);
  return [...shown].sort((left, right) => left - right);
};

/** The text with line numbers, and every secret marked where it stands. */
const MarkedText = memo(function MarkedText({
  text,
  findings,
  selectedId,
  onSelect,
}: {
  text: string;
  findings: readonly SecretFinding[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selectedId)
      box.current
        ?.querySelector('mark.on')
        ?.scrollIntoView?.({ block: 'center', inline: 'nearest' });
  }, [selectedId]);

  const lines = useMemo(() => {
    let start = 0;
    return text.split('\n').map((content) => {
      const line = { content, start };
      start += content.length + 1;
      return line;
    });
  }, [text]);
  const shown = linesToShow(
    lines.length,
    findings,
    findings.find(({ id }) => id === selectedId),
  );

  const rows: ReactNode[] = [];
  // Both lists are in text order, so one pass over the findings serves every line.
  let first = 0;
  shown.forEach((index, position) => {
    const { content, start } = lines[index]!;
    const end = start + content.length;
    const skipped = index - (position ? shown[position - 1]! + 1 : 0);
    if (skipped > 0)
      rows.push(
        <div key={`gap-${index}`} className="sc-gap">
          {count(skipped, 'line')} not shown, all checked
        </div>,
      );
    while (first < findings.length && findings[first]!.end <= start) first += 1;
    const parts: ReactNode[] = [];
    let from = start;
    for (let at = first; at < findings.length && findings[at]!.start < end; at += 1) {
      const finding = findings[at]!;
      const markStart = Math.max(finding.start, start);
      const markEnd = Math.min(finding.end, end);
      parts.push(
        text.slice(from, markStart),
        <mark
          key={finding.id}
          className={`${finding.severity} ${finding.id === selectedId ? 'on' : ''}`}
          title={finding.label}
          onClick={() => onSelect(finding.id)}
        >
          {text.slice(markStart, markEnd)}
        </mark>,
      );
      from = markEnd;
    }
    parts.push(text.slice(from, end));
    rows.push(
      <div key={index} className="sc-line">
        <i aria-hidden="true">{index + 1}</i>
        <span>{parts}</span>
      </div>,
    );
  });
  const rest = lines.length - 1 - (shown.at(-1) ?? -1);
  if (rest > 0)
    rows.push(
      <div key="rest" className="sc-gap">
        {count(rest, 'line')} not shown, all checked
      </div>,
    );

  return (
    <div ref={box} className="sc-text" role="region" aria-label="Checked text" tabIndex={0}>
      {rows}
    </div>
  );
});

const NONE: readonly SecretFinding[] = [];

export const FindStep = ({
  text,
  scanned,
  result,
  editing,
  onEditing,
  onText,
}: {
  text: string;
  scanned: string;
  result: SecretScanResult | null;
  editing: boolean;
  onEditing: (editing: boolean) => void;
  onText: (text: string) => void;
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [edited, setEdited] = useState(false);
  const findings = result?.findings ?? NONE;
  const skipped = result?.skipped ?? [];
  return (
    <div className="tk-split sc-find">
      <section className="tk-panel" aria-label="Your text">
        <header className="sc-panel-head">
          <h3>Your text</h3>
          <button
            key={String(editing)}
            ref={edited && !editing ? focusOnMount : undefined}
            type="button"
            className="tk-link"
            onClick={() => {
              onEditing(!editing);
              setEdited(true);
            }}
          >
            {editing ? 'Done editing' : 'Edit text'}
          </button>
        </header>
        {editing ? (
          <textarea
            ref={focusOnMount}
            className="in tk-paste"
            aria-label="Edit the text"
            spellCheck={false}
            maxLength={MAX_SCAN_CHARS}
            value={text}
            onChange={(event) => onText(event.currentTarget.value)}
          />
        ) : (
          <MarkedText
            text={scanned}
            findings={findings}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        )}
      </section>
      <section className="tk-panel sc-scroll" aria-label="What was found">
        <header>
          <h3>{findings.length ? 'What was found' : 'Before you share it'}</h3>
        </header>
        {findings.length > 0 ? (
          <div className="sc-list">
            {bySeverity(findings).map((finding) => (
              <button
                key={finding.id}
                type="button"
                className={`tk-item ${SEVERITY[finding.severity].dot}`}
                aria-current={finding.id === selectedId ? 'true' : undefined}
                onClick={() => {
                  setEdited(false);
                  onEditing(false);
                  setSelectedId(finding.id);
                }}
              >
                <strong>{finding.label}</strong>
                <code>
                  {finding.keyName ? `${finding.keyName} = ` : ''}
                  {finding.preview}
                </code>
                <span>
                  {SEVERITY[finding.severity].label} · Line {finding.line}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p>
            Read it once yourself. This check knows common key formats, but not private names,
            addresses or customer data.
          </p>
        )}
        {skipped.length > 0 && (
          <details className="sc-more">
            <summary>{count(skipped.length, 'example or allowed value')} ignored</summary>
            <ul>
              {skipped.map((item) => (
                <li key={item.id}>
                  Line {item.line}: {item.label},{' '}
                  {item.reason === 'allowed' ? 'allowed by you' : 'looks like an example'}
                </li>
              ))}
            </ul>
          </details>
        )}
        {findings.length > 0 && (
          <details className="sc-more">
            <summary>One of these is not a secret</summary>
            <p>
              Choose Edit text and add <code>{ALLOW_MARKER}</code> in a comment on that line. It is
              then ignored.
            </p>
          </details>
        )}
        <Rules />
      </section>
    </div>
  );
};

const GIT_CHECKS = [
  {
    command: 'git check-ignore .env',
    label: 'Is .env ignored?',
    text: 'It must print .env. If it prints nothing, add .env to .gitignore.',
  },
  {
    command: 'git log --all --oneline -- .env',
    label: 'Was .env ever committed?',
    text: 'It must print nothing. If it lists a commit, treat every key in that file as leaked.',
  },
] as const;

export const FixStep = ({
  secrets,
  replaced,
  envExample,
  onReplaced,
}: {
  secrets: readonly UniqueSecret[];
  replaced: ReadonlySet<string>;
  envExample: string;
  onReplaced: (value: string, replaced: boolean) => void;
}) => {
  const ready = secrets.filter(({ value }) => replaced.has(value)).length;
  return (
    <div className="tk-split">
      <section className="tk-panel sc-scroll" aria-label="Replace each one">
        <header>
          <span className="tk-num" aria-hidden="true">
            1
          </span>
          <div>
            <h3>Replace each one</h3>
            <p>If it was ever pasted, sent or committed, deleting it is not enough.</p>
          </div>
        </header>
        <div>
          <div className="tk-meter">
            <strong role="status" aria-label="Replaced">
              {ready} of {secrets.length} replaced
            </strong>
          </div>
          {secrets.length <= 20 && (
            <div className="tk-bar" aria-hidden="true">
              {secrets.map(({ finding }, index) => (
                <i key={finding.id} className={index < ready ? 'on' : ''} />
              ))}
            </div>
          )}
        </div>
        <ul className="sc-fixes">
          {secrets.map(({ value, finding, lines }) => (
            <li key={finding.id}>
              <label>
                <input
                  type="checkbox"
                  checked={replaced.has(value)}
                  onChange={(event) => onReplaced(value, event.currentTarget.checked)}
                />
                <span>
                  <strong>{finding.label}</strong>
                  <code>
                    {finding.keyName ? `${finding.keyName} = ` : ''}
                    {finding.preview}
                  </code>
                </span>
              </label>
              <p>{finding.advice}</p>
              {lines.length > 1 && <p>It is in {lines.length} places. Change all of them.</p>}
            </li>
          ))}
        </ul>
      </section>
      <section className="tk-panel sc-scroll" aria-label="Keep the new ones out">
        <header>
          <span className="tk-num" aria-hidden="true">
            2
          </span>
          <div>
            <h3>Keep the new ones out</h3>
            <p>Real values go in .env, which stays on your PC.</p>
          </div>
        </header>
        <h4>.env.example, with names only</h4>
        <pre className="tk-preview tk-command" aria-label=".env.example">
          {envExample}
        </pre>
        <CopyButton text={envExample} label="Copy .env.example" />
        {GIT_CHECKS.map(({ command, label, text }) => (
          <div key={command} className="sc-check">
            <h4>{label}</h4>
            <pre className="tk-preview tk-command">{command}</pre>
            <p className="tk-hint">{text}</p>
            <CopyButton text={command} label="Copy command" />
          </div>
        ))}
      </section>
    </div>
  );
};

export const ShareStep = ({
  result,
  onCopied,
}: {
  result: SecretScanResult;
  onCopied: () => void;
}) => (
  <section className="tk-panel sc-share" aria-label="Safe copy">
    <header className="sc-panel-head">
      <div>
        <h3>Safe copy</h3>
        <p>Read it once before you send it. Only known key formats are hidden.</p>
      </div>
      <CopyButton text={result.redactedText} label="Copy safe copy" primary onCopied={onCopied} />
    </header>
    <pre className="tk-preview" aria-label="Safe copy text" tabIndex={0}>
      {result.redactedText
        .split(/(\[REDACTED: [^\]\n]+\])/)
        .map((part, index) => (index % 2 ? <ins key={index}>{part}</ins> : part))}
    </pre>
  </section>
);
