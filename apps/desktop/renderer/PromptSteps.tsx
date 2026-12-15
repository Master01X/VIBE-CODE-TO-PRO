import { useMemo, useRef, type Ref } from 'react';
import { PROMPT_PARTS, type PromptPart } from './anatomy-cases.js';
import type { PartStatus } from './anatomy-own-checks.js';
import {
  changesFromParent,
  fixRequest,
  formatPromptDate,
  nextAdvice,
  promptCriteria,
  promptNumber,
  PROMPT_OUTPUT_MAX,
  PROMPT_RESULTS,
  resultMeta,
  reviewPrompt,
  type PromptVerdict,
} from './prompt-notepad.js';
import { PROMPT_STARTERS, type PromptStarter } from './prompt-starters.js';
import type { scanForSecrets } from './secret-scan.js';
import type { PromptMark, PromptNote, PromptResult } from './tool-storage.js';

/** The screens inside the Prompt Notepad: the start page and the four steps. */

const STARTER_ICONS: Readonly<Record<PromptStarter['id'], string>> = {
  feature: 'M12 5v14M5 12h14',
  bug: 'M8 9h8v6a4 4 0 0 1-8 0V9Zm1.5 0a2.5 2.5 0 0 1 5 0M4 8l4 3M20 8l-4 3M3 14h5M21 14h-5M5 20l3.5-3M19 20l-3.5-3',
  change: 'm4 20 1-4L16 5l3 3L8 19l-4 1ZM14 7l3 3',
  explain: 'M4 5h6a2 2 0 0 1 2 2v13a3 3 0 0 0-3-2H4V5Zm16 0h-6a2 2 0 0 0-2 2v13a3 3 0 0 1 3-2h5V5Z',
  template: 'M6 3h8l4 4v14H6V3Zm3 8h6M9 15h6',
};

export const StartPage = ({
  locked,
  headingRef,
  onStart,
  onExample,
}: {
  locked: boolean;
  headingRef: Ref<HTMLHeadingElement>;
  onStart: (text: string) => void;
  onExample: () => void;
}) => (
  <div className="np-start">
    <div className="np-hero">
      <h2 ref={headingRef} tabIndex={-1}>
        What do you want the AI to do?
      </h2>
      <p>Pick the closest job. You get a prompt that is half written, with blanks to fill in.</p>
    </div>
    <div className="np-starters">
      {PROMPT_STARTERS.map((starter) => (
        <button
          key={starter.id}
          type="button"
          className="np-starter"
          aria-label={starter.title}
          disabled={locked}
          onClick={() => onStart(starter.text)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={STARTER_ICONS[starter.id]} />
          </svg>
          <strong>{starter.title}</strong>
          <span>{starter.description}</span>
        </button>
      ))}
      <button
        type="button"
        className="np-starter plain"
        aria-label="Write from scratch"
        disabled={locked}
        onClick={() => onStart('')}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 6h14M5 12h9M5 18h5" />
        </svg>
        <strong>Write from scratch</strong>
        <span>An empty page, or paste a prompt you already have.</span>
      </button>
    </div>
    <button
      type="button"
      className="np-example"
      aria-label="See a finished example"
      onClick={onExample}
    >
      <span className="np-example-path" aria-hidden="true">
        <span className="tag ac">Version 1 · Partly worked</span>
        <i />
        <span className="tag ok">Version 2 · Worked</span>
      </span>
      <span className="np-example-text">
        <strong>See a finished example</strong>
        <span>The first prompt missed a check. The second one fixed it.</span>
      </span>
      <span className="np-arrow" aria-hidden="true">
        →
      </span>
    </button>
  </div>
);

const STATUS: Readonly<Record<PartStatus, { mark: string; label: string }>> = {
  good: { mark: '✓', label: 'good' },
  'needs-work': { mark: '!', label: 'needs work' },
  empty: { mark: '+', label: 'not there yet' },
  unsafe: { mark: '!', label: 'remove this' },
};

const strengthLabel = (good: number): string => {
  if (good === PROMPT_PARTS.length) return 'Ready to send';
  if (good >= 5) return 'Nearly ready';
  return good >= 3 ? 'Getting there' : 'Just started';
};

const partLabel = (part: PromptPart): string =>
  PROMPT_PARTS.find((item) => item.id === part)?.label ?? part;

/** One meter and one next step. The seven parts are there to click, not to read. */
export const PromptCoach = ({
  text,
  secretFindings,
  locked,
  onOpenPart,
}: {
  text: string;
  secretFindings: ReturnType<typeof scanForSecrets>['findings'];
  locked: boolean;
  onOpenPart: (part: PromptPart) => void;
}) => {
  const review = useMemo(() => reviewPrompt(text), [text]);
  const checks = useMemo(() => promptCriteria(text).length, [text]);
  const good = review.parts.filter((part) => part.status === 'good').length;
  const advice = nextAdvice(review);
  const missing = review.parts.find((part) => part.part === advice?.part)?.status === 'empty';
  return (
    <aside className="np-coach" aria-label="Prompt strength">
      {secretFindings.map((finding) => (
        <p className="np-secret" role="alert" key={finding.id}>
          This looks like it holds a secret ({finding.label}, line {finding.line}). Replace it
          before you send or save this prompt.
        </p>
      ))}
      <div className="np-strength">
        <strong>{strengthLabel(good)}</strong>
        <span>
          {good} of {PROMPT_PARTS.length} parts
        </span>
        <div className="np-bar" aria-hidden="true">
          {PROMPT_PARTS.map((part, index) => (
            <i key={part.id} className={index < good ? 'on' : ''} />
          ))}
        </div>
      </div>
      <ul className="np-parts">
        {review.parts.map(({ part, status }) => (
          <li key={part}>
            <button
              type="button"
              className={`np-part ${status}${advice?.part === part ? ' next' : ''}`}
              aria-label={`${partLabel(part)}: ${STATUS[status].label}`}
              disabled={locked}
              onClick={() => onOpenPart(part)}
            >
              <i aria-hidden="true">{STATUS[status].mark}</i>
              {partLabel(part)}
            </button>
          </li>
        ))}
      </ul>
      {advice ? (
        <div className="np-next">
          <span className="np-kicker">Do this next</span>
          <strong>{partLabel(advice.part)}</strong>
          <p>{advice.reason}</p>
          <button
            className="bt"
            type="button"
            disabled={locked}
            onClick={() => onOpenPart(advice.part)}
          >
            {missing ? 'Fill in this part' : 'Go to this part'}
          </button>
        </div>
      ) : (
        <div className="np-next done">
          <strong>All seven parts are there</strong>
          <p>Read it once more as if you knew nothing about the project.</p>
        </div>
      )}
      <p className="np-count">
        {checks > 0
          ? `${checks} acceptance ${checks === 1 ? 'check' : 'checks'} to judge the reply with`
          : 'No acceptance checks yet, so the reply will be hard to judge.'}
      </p>
    </aside>
  );
};

export const TestStep = ({
  note,
  locked,
  onCopy,
  onOutput,
}: {
  note: PromptNote;
  locked: boolean;
  onCopy: () => void;
  onOutput: (output: string) => void;
}) => {
  const replied = note.output.trim() !== '';
  const ruled = Object.keys(note.marks ?? {}).length > 0;
  return (
    <div className="np-split">
      <section className="np-panel" aria-label="Send the prompt">
        <header>
          <i className="np-num">1</i>
          <div>
            <h3>Send it to your AI tool</h3>
            <p>Copy the prompt and paste it into Claude Code, Cursor or the tool you use.</p>
          </div>
        </header>
        <pre className="np-preview">{note.text}</pre>
        <button className={`bt np-big${replied ? '' : ' pr'}`} type="button" onClick={onCopy}>
          Copy prompt
        </button>
      </section>
      <section className="np-panel" aria-label="Paste the reply">
        <header>
          <i className="np-num">2</i>
          <div>
            <h3>Paste what it answered</h3>
            <p>
              {ruled
                ? 'Changing the reply clears your rulings.'
                : 'The whole reply is best. It stays on this PC.'}
            </p>
          </div>
        </header>
        <textarea
          className="in np-reply-input"
          aria-label="The AI's reply"
          placeholder="Paste the AI's reply here"
          maxLength={PROMPT_OUTPUT_MAX}
          value={note.output}
          disabled={locked}
          onChange={(event) => onOutput(event.currentTarget.value)}
        />
      </section>
    </div>
  );
};

export const JudgeStep = ({
  note,
  verdict,
  locked,
  onMark,
  onResult,
  onCopySelfCheck,
}: {
  note: PromptNote;
  verdict: PromptVerdict;
  locked: boolean;
  onMark: (check: string, mark: PromptMark) => void;
  onResult: (result: PromptResult) => void;
  onCopySelfCheck: () => void;
}) => {
  const replyRef = useRef<HTMLOListElement>(null);
  const replied = note.output.trim() !== '';
  const cited = new Set(verdict.rows.map((row) => row.evidence?.line));
  return (
    <div className="np-split judge">
      <section className="np-panel" aria-label="The reply to check">
        <h3>The AI&apos;s reply</h3>
        {replied ? (
          <ol className="np-lines" ref={replyRef}>
            {note.output.split(/\r?\n/).map((line, index) => (
              <li key={index} className={cited.has(index + 1) ? 'cited' : ''}>
                {line || ' '}
              </li>
            ))}
          </ol>
        ) : (
          <p className="np-hint">
            No reply pasted. You can still judge the result by trying your app.
          </p>
        )}
      </section>
      <section className="np-panel" aria-label="Acceptance checks">
        <div className="np-check-head">
          <h3>Is each check really met?</h3>
          {verdict.rows.length > 0 && (
            <span role="status" aria-label="Verdict">
              {verdict.met} met · {verdict.missed} missed · {verdict.open} to check
            </span>
          )}
        </div>
        {verdict.rows.length > 0 ? (
          <>
            <p className="np-hint">
              Try it in your app first. The reply only tells you what the AI says it did.
            </p>
            <ul className="np-checks">
              {verdict.rows.map((row) => (
                <li key={row.text} className={row.mark ?? ''}>
                  <strong>{row.text}</strong>
                  {row.evidence ? (
                    <button
                      type="button"
                      className="np-evidence"
                      onClick={() =>
                        replyRef.current?.children[row.evidence!.line - 1]?.scrollIntoView({
                          block: 'center',
                        })
                      }
                    >
                      Look at line {row.evidence.line}: {row.evidence.text}
                    </button>
                  ) : (
                    replied && (
                      <span className="np-hint">
                        Nothing in the reply mentions this. Check the app itself.
                      </span>
                    )
                  )}
                  <span className="np-rule">
                    {(['met', 'missed'] as const).map((mark) => (
                      <button
                        key={mark}
                        type="button"
                        className={`np-mark ${mark}`}
                        aria-label={`${mark === 'met' ? 'Met' : 'Missed'}: ${row.text}`}
                        aria-pressed={row.mark === mark}
                        disabled={locked}
                        onClick={() => onMark(row.text, mark)}
                      >
                        {mark === 'met' ? '✓ Met' : '✕ Missed'}
                      </button>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
            <button type="button" className="np-link" onClick={onCopySelfCheck}>
              Not sure? Copy a request that makes the AI prove each check
            </button>
          </>
        ) : (
          <p className="np-hint">
            This prompt has no acceptance checks, so there is nothing to rule on. Choose the result
            yourself.
          </p>
        )}
        <div className="np-outcome" role="group" aria-label="Result">
          <span>
            {verdict.suggested
              ? `Adds up to: ${resultMeta(verdict.suggested).label}`
              : 'Overall result'}
          </span>
          <div>
            {PROMPT_RESULTS.filter(({ id }) => id !== 'not-tested').map((result) => (
              <button
                key={result.id}
                type="button"
                className={`np-result ${result.id}`}
                aria-pressed={note.result === result.id}
                disabled={locked}
                onClick={() => onResult(note.result === result.id ? 'not-tested' : result.id)}
              >
                {result.label}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

const outcomeText = (result: PromptResult, verdict: PromptVerdict): string => {
  if (result === 'worked') return 'Keep it. The next time you have a job like this, start here.';
  const total = verdict.rows.length;
  return verdict.missed > 0
    ? `${verdict.missed} of ${total} ${total === 1 ? 'check' : 'checks'} missed. Decide what to fix: the code or the prompt.`
    : 'Find what the prompt left open, then say it in a new version.';
};

export const ImproveStep = ({
  note,
  verdict,
  versions,
  isExample,
  locked,
  onCopy,
  onCopyFix,
  onVersion,
  onOpen,
}: {
  note: PromptNote;
  verdict: PromptVerdict;
  versions: readonly PromptNote[];
  isExample: boolean;
  locked: boolean;
  onCopy: () => void;
  onCopyFix: () => void;
  onVersion: () => void;
  onOpen: (id: string) => void;
}) => {
  const worked = note.result === 'worked';
  const fixes = worked ? '' : fixRequest(note);
  // The example already has its next version: show that one instead of writing it.
  const nextExample = isExample ? versions[versions.indexOf(note) + 1] : undefined;
  return (
    <div className="np-improve">
      <div className={`np-banner ${note.result}`}>
        <i aria-hidden="true">{worked ? '✓' : note.result === 'partly' ? '!' : '✕'}</i>
        <div>
          <strong>{resultMeta(note.result).label}</strong>
          <p>{outcomeText(note.result, verdict)}</p>
        </div>
      </div>
      <div className="np-split">
        {worked && (
          <section className="np-panel" aria-label="Use it again">
            <h3>Use it again</h3>
            <p className="np-hint">It stays in your list, with the reply and your rulings.</p>
            <button className="bt np-big pr" type="button" onClick={onCopy}>
              Copy prompt
            </button>
          </section>
        )}
        {fixes && (
          <section className="np-panel" aria-label="Ask for the fix">
            <h3>The prompt was clear, but the code is wrong</h3>
            <p className="np-hint">
              Send this in the same chat. It asks for the missed checks only.
            </p>
            <pre className="np-preview">{fixes}</pre>
            <button className="bt np-big pr" type="button" onClick={onCopyFix}>
              Copy fix request
            </button>
          </section>
        )}
        <section className="np-panel" aria-label="Write a new version">
          <h3>{worked ? 'Make it better still' : 'The prompt left something open'}</h3>
          <p className="np-hint">
            {worked
              ? 'Start a new version from this one. This one stays as it is.'
              : 'Say what was missing in a new version, then send it in a fresh chat. This version is kept, so you can see what made the difference.'}
          </p>
          {nextExample ? (
            <button className="bt np-big" type="button" onClick={() => onOpen(nextExample.id)}>
              See version {versions.indexOf(nextExample) + 1}
            </button>
          ) : (
            <button
              className={`bt np-big${worked || fixes ? '' : ' pr'}`}
              type="button"
              disabled={locked}
              onClick={onVersion}
            >
              Write version {versions.length + 1}
            </button>
          )}
        </section>
      </div>
      {versions.length > 1 && (
        <section className="np-versions" aria-label="Versions">
          <h3>How this prompt changed</h3>
          <ol>
            {versions.map((version, index) => (
              <VersionRow
                key={version.id}
                version={version}
                index={index}
                versions={versions}
                current={version.id === note.id}
                onOpen={onOpen}
              />
            ))}
          </ol>
        </section>
      )}
    </div>
  );
};

const VersionRow = ({
  version,
  index,
  versions,
  current,
  onOpen,
}: {
  version: PromptNote;
  index: number;
  versions: readonly PromptNote[];
  current: boolean;
  onOpen: (id: string) => void;
}) => {
  const meta = resultMeta(version.result);
  const change = useMemo(() => changesFromParent(version, versions), [version, versions]);
  return (
    <li className={version.result}>
      <div className="np-version-head">
        <strong>
          Version {index + 1} · {promptNumber(version)}
        </strong>
        <span className={`tag ${meta.tag}`}>{meta.label}</span>
        <span className="mu">{formatPromptDate(version.createdAt)}</span>
        {current ? (
          <span className="mu">Open now</span>
        ) : (
          <button className="np-link" type="button" onClick={() => onOpen(version.id)}>
            Open
          </button>
        )}
      </div>
      {change && (
        <details open={current}>
          <summary>What changed from {promptNumber(change.parent)}</summary>
          <pre className="np-diff" aria-label={`Diff from ${promptNumber(change.parent)}`}>
            {change.parts.map((part, key) =>
              part.kind === 'added' ? (
                <ins key={key}>{part.text}</ins>
              ) : part.kind === 'removed' ? (
                <del key={key}>{part.text}</del>
              ) : (
                <span key={key}>{part.text}</span>
              ),
            )}
          </pre>
        </details>
      )}
    </li>
  );
};
