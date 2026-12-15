import { useMemo, useState, type ReactNode } from 'react';
import {
  REFERENCE_AREAS,
  REMOVAL_CHECKS,
  SCAN_MAX,
  VERIFY_CHECK,
  defaultTerms,
  parseScan,
  removalVerdict,
  restoreTag,
  retirementPrompt,
  retirementRecord,
  searchCommand,
  searchTerms,
  type ReferenceScan,
} from './graveyard.js';
import { scanForSecrets } from './secret-scan.js';
import { count, focusOnMount } from './tool-kit.js';
import type { GraveyardFeature, RetirementChoice } from './tool-storage.js';

interface StepProps {
  readonly feature: GraveyardFeature;
  readonly locked: boolean;
  readonly onUpdate: (update: Partial<GraveyardFeature>) => void;
}

export const StartPage = ({
  locked,
  focusName,
  onAdd,
  onExample,
}: {
  locked: boolean;
  focusName: boolean;
  onAdd: (name: string) => void;
  onExample: () => void;
}) => {
  const [name, setName] = useState('');
  return (
    <div className="tk-start">
      <div className="tk-hero">
        <h2>What do you want to remove?</h2>
        <p>
          Old code that nobody uses still breaks, confuses and costs you. Take it out for good, with
          a way back.
        </p>
      </div>
      <form
        className="tk-ask"
        onSubmit={(event) => {
          event.preventDefault();
          if (!locked && name.trim()) onAdd(name.trim());
        }}
      >
        <input
          ref={focusName ? focusOnMount : undefined}
          className="in"
          aria-label="Feature to retire"
          placeholder="Weekly digest email"
          maxLength={120}
          value={name}
          disabled={locked}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <button type="submit" className="bt tk-big pr" disabled={locked || !name.trim()}>
          Find it
        </button>
      </form>
      <ol className="tk-points">
        <li>
          <strong>Find</strong> every place that mentions it.
        </li>
        <li>
          <strong>Decide</strong> whether it goes, and how you get it back.
        </li>
        <li>
          <strong>Remove</strong> it with your AI tool.
        </li>
        <li>
          <strong>Verify</strong> with a second search that it is gone.
        </li>
      </ol>
      <button
        type="button"
        className="tk-example"
        aria-label="See a finished example"
        onClick={onExample}
      >
        <span className="tk-example-path" aria-hidden="true">
          <span className="tag ac">7 mentions</span>
          <i />
          <span className="tag ok">Retired</span>
        </span>
        <span className="tk-example-text">
          <strong>See a finished example</strong>
          <span>A weekly email nobody read, taken out of an app.</span>
        </span>
        <span className="tk-arrow" aria-hidden="true">
          →
        </span>
      </button>
    </div>
  );
};

const CopyButton = ({
  text,
  label,
  primary = false,
}: {
  text: string;
  label: string;
  primary?: boolean;
}) => {
  const [status, setStatus] = useState<string | null>(null);
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied.');
    } catch {
      setStatus('Clipboard access was denied. Select the text and copy it yourself.');
    }
  };
  return (
    <div className="bg-copy">
      <button
        type="button"
        className={`bt tk-big ${primary ? 'pr' : ''}`}
        disabled={!text}
        onClick={() => void copy()}
      >
        {label}
      </button>
      {status && (
        <span className="tk-hint" role="status" aria-label="Copy status">
          {status}
        </span>
      )}
    </div>
  );
};

const Panel = ({
  number,
  title,
  text,
  children,
}: {
  number: number;
  title: string;
  text: string;
  children: ReactNode;
}) => (
  <section className="tk-panel bg-panel" aria-label={title}>
    <header>
      <span className="tk-num" aria-hidden="true">
        {number}
      </span>
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
    </header>
    {children}
  </section>
);

/** What the search found, by area. With `onKeep`, each file can be marked as kept on purpose. */
const Files = ({
  scan,
  kept = [],
  locked = false,
  onKeep,
}: {
  scan: ReferenceScan;
  kept?: readonly string[];
  locked?: boolean;
  onKeep?: (files: string[]) => void;
}) => (
  <div className="bg-files">
    {REFERENCE_AREAS.map((area) => {
      const files = scan.files.filter((file) => file.area === area.id);
      return (
        files.length > 0 && (
          <section key={area.id} className={area.id === 'data' ? 'risky' : ''}>
            <h4>{area.label}</h4>
            <p className="tk-hint">{area.risk}</p>
            {files.map(({ path, lines }) => (
              <div key={path} className="bg-file">
                <details>
                  <summary>
                    <code>{path}</code> <span>{count(lines.length, 'mention')}</span>
                  </summary>
                  <pre>{lines.map(({ line, text }) => `${line}: ${text}`).join('\n')}</pre>
                </details>
                {onKeep && (
                  <label>
                    <input
                      type="checkbox"
                      aria-label={`Kept on purpose: ${path}`}
                      checked={kept.includes(path)}
                      disabled={locked}
                      onChange={(event) =>
                        onKeep(
                          event.currentTarget.checked
                            ? [...kept, path]
                            : kept.filter((item) => item !== path),
                        )
                      }
                    />
                    Kept on purpose
                  </label>
                )}
              </div>
            ))}
          </section>
        )
      );
    })}
  </div>
);

/**
 * The box for a search result. A paste that can be read gives way to what it says (`children`);
 * the text itself is kept, so the learner can always go back and change it.
 */
const ScanBox = ({
  label,
  text,
  done,
  locked,
  nothing,
  onChange,
  children,
}: {
  label: string;
  text: string;
  done: boolean;
  locked: boolean;
  /** Said once the learner reports that the search found nothing. */
  nothing: string;
  onChange: (text: string, done: boolean) => void;
  children?: ReactNode;
}) => {
  // Typing keeps the box open until the learner asks for the result; a paste shows it at once.
  const [mode, setMode] = useState<'result' | 'typing' | 'pasted'>('result');
  const scan = useMemo(() => parseScan(text), [text]);
  const secret = useMemo(() => scanForSecrets(text).findings[0], [text]);
  const readable = scan.mentions > 0;
  return (
    <>
      {readable && mode !== 'typing' ? (
        <>
          <p
            ref={mode === 'pasted' ? focusOnMount : undefined}
            className="bg-count"
            tabIndex={-1}
            role="status"
            aria-label="Search result"
          >
            {count(scan.mentions, 'mention')} in {count(scan.files.length, 'file')}
          </p>
          {children}
          <button
            type="button"
            className="tk-link"
            disabled={locked}
            onClick={() => setMode('typing')}
          >
            Change the pasted text
          </button>
        </>
      ) : (
        <>
          <textarea
            ref={mode === 'typing' ? focusOnMount : undefined}
            className="in tk-paste"
            aria-label={label}
            placeholder="src/app.ts:12:import { weeklyDigest } from './digest';"
            spellCheck={false}
            maxLength={SCAN_MAX}
            value={text}
            disabled={locked}
            onChange={(event) => {
              const pasted = (event.nativeEvent as InputEvent).inputType === 'insertFromPaste';
              setMode(pasted ? 'pasted' : 'typing');
              onChange(event.currentTarget.value, event.currentTarget.value.trim() !== '');
            }}
          />
          <div className="bg-copy">
            {readable ? (
              <button type="button" className="bt tk-big" onClick={() => setMode('pasted')}>
                Show the result
              </button>
            ) : (
              <button
                type="button"
                className="bt tk-big"
                disabled={locked}
                onClick={() => onChange('', true)}
              >
                The search found nothing
              </button>
            )}
            {done && !text.trim() && <span className="tk-hint">{nothing}</span>}
          </div>
        </>
      )}
      {secret && (
        <p className="tk-alert" role="alert">
          The pasted text holds what looks like a secret ({secret.label}, line {secret.line}).
          Remove that line here, and deal with the key in your project.
        </p>
      )}
      {text.length >= SCAN_MAX && (
        <p className="tk-alert" role="alert">
          The paste was cut off at {SCAN_MAX.toLocaleString()} characters, so some mentions are
          missing. Search for a more exact name.
        </p>
      )}
      {text.trim() && !readable && (
        <p className="tk-alert" role="alert">
          This does not look like the command’s output. Each line should read like
          src/app.ts:12:code.
        </p>
      )}
      {readable && scan.unread > 0 && (
        <p className="tk-hint">
          {scan.unread === 1
            ? '1 pasted line was not a search result and was ignored.'
            : `${scan.unread} pasted lines were not search results and were ignored.`}
        </p>
      )}
    </>
  );
};

const Command = ({ feature, primary }: { feature: GraveyardFeature; primary: boolean }) => {
  const command = searchCommand(feature);
  return (
    <>
      <pre className="tk-preview bg-command" aria-label="Search command">
        {command}
      </pre>
      <CopyButton text={command} label="Copy command" primary={primary} />
    </>
  );
};

export const FindStep = ({ feature, locked, onUpdate }: StepProps) => {
  const scan = useMemo(() => parseScan(feature.scan ?? ''), [feature.scan]);
  return (
    <div className="tk-split">
      <Panel
        number={1}
        title="Search your project"
        text="Run this in a terminal, in your project’s folder. It only reads."
      >
        <Command feature={feature} primary={!feature.scanDone} />
        <details className="bg-names">
          <summary>
            Change the names it searches for ({count(searchTerms(feature).length, 'name')})
          </summary>
          <textarea
            className="in"
            aria-label="Names to search for"
            rows={4}
            value={(feature.terms ?? []).join('\n')}
            placeholder={defaultTerms(feature.name).join('\n')}
            disabled={locked}
            onChange={(event) => onUpdate({ terms: event.currentTarget.value.split('\n') })}
          />
          <p className="tk-hint">One name per line. Leave it empty to use the usual spellings.</p>
        </details>
      </Panel>
      <Panel number={2} title="Paste what it found" text="All of it. Each line is one mention.">
        <ScanBox
          label="What the search found"
          text={feature.scan ?? ''}
          done={feature.scanDone === true}
          locked={locked}
          nothing="The search found no mention. Check the names before you trust that."
          onChange={(text, done) => onUpdate({ scan: text, scanDone: done })}
        >
          <Files scan={scan} />
        </ScanBox>
      </Panel>
    </div>
  );
};

const CHOICES: readonly { id: RetirementChoice; label: string; text: string }[] = [
  { id: 'archive', label: 'Archive', text: 'Copy its files somewhere else first.' },
  { id: 'delete', label: 'Delete', text: 'Git history is the only copy.' },
  { id: 'keep', label: 'Keep', text: 'It stays, and you write down why.' },
];

const Field = ({ label, hint, children }: { label: string; hint: string; children: ReactNode }) => (
  <div className="bg-field">
    <strong aria-hidden="true">{label}</strong>
    <p className="tk-hint">{hint}</p>
    {children}
  </div>
);

export const DecideStep = ({ feature, locked, onUpdate }: StepProps) => {
  const keep = feature.decision === 'keep';
  const tag = restoreTag(feature);
  return (
    <div className="tk-stack">
      <fieldset className="bg-choices">
        <legend className="bg-legend">What happens to it?</legend>
        {CHOICES.map(({ id, label, text }) => (
          <label key={id}>
            <input
              type="radio"
              name={`decision-${feature.id}`}
              checked={feature.decision === id}
              disabled={locked}
              onChange={() => onUpdate({ decision: id })}
            />
            <span>
              <strong>{label}</strong>
              <span>{text}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="bg-fields">
        <Field
          label="Why"
          hint={
            keep
              ? 'What would be lost if it went? You will wonder again.'
              : 'A fact you can check, such as how few people use it.'
          }
        >
          <textarea
            className="in"
            aria-label="Why"
            rows={3}
            value={feature.reason ?? ''}
            disabled={locked}
            onChange={(event) => onUpdate({ reason: event.currentTarget.value })}
          />
        </Field>
        {!keep && (
          <>
            <Field
              label="What must still work afterwards"
              hint="Anything that shares its code, data or settings."
            >
              <textarea
                className="in"
                aria-label="What must still work afterwards"
                rows={3}
                value={feature.mustKeep ?? ''}
                disabled={locked}
                onChange={(event) => onUpdate({ mustKeep: event.currentTarget.value })}
              />
            </Field>
            <Field
              label="Restore point"
              hint="The commit or tag that still has it. Run this to make one now:"
            >
              <pre className="tk-preview bg-command" aria-label="Tag command">
                git tag {tag}
              </pre>
              <div className="bg-copy">
                <CopyButton text={`git tag ${tag}`} label="Copy command" />
                <button
                  type="button"
                  className="tk-link"
                  disabled={locked}
                  onClick={() => onUpdate({ restorePoint: tag })}
                >
                  Use this tag
                </button>
              </div>
              <input
                className="in"
                aria-label="Restore point"
                value={feature.restorePoint ?? ''}
                disabled={locked}
                onChange={(event) => onUpdate({ restorePoint: event.currentTarget.value })}
              />
            </Field>
            {feature.decision === 'archive' && (
              <Field label="Archive location" hint="A folder outside the project.">
                <input
                  className="in"
                  aria-label="Archive location"
                  value={feature.archivePath}
                  disabled={locked}
                  onChange={(event) => onUpdate({ archivePath: event.currentTarget.value })}
                />
              </Field>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const CheckRow = ({
  check,
  feature,
  locked,
  onUpdate,
}: StepProps & { readonly check: { readonly id: string; readonly label: string } }) => {
  const checked = feature.checks.includes(check.id);
  return (
    <label className="bg-check">
      <input
        type="checkbox"
        checked={checked}
        disabled={locked}
        onChange={() =>
          onUpdate({
            checks: checked
              ? feature.checks.filter((id) => id !== check.id)
              : [...feature.checks, check.id],
          })
        }
      />
      <span>{check.label}</span>
    </label>
  );
};

export const RemoveStep = (props: StepProps) => {
  const { feature } = props;
  const prompt = retirementPrompt(feature);
  const ready = REMOVAL_CHECKS.every(({ id }) => feature.checks.includes(id));
  return (
    <div className="tk-split">
      <Panel
        number={1}
        title="Give this to your AI tool"
        text="It asks for a plan first. Nothing changes until you approve it."
      >
        <pre className="tk-preview" aria-label="Removal prompt">
          {prompt}
        </pre>
        <CopyButton text={prompt} label="Copy removal prompt" primary={!ready} />
      </Panel>
      <Panel number={2} title="Check what it did" text="Tick a line only after you looked.">
        <div>
          {REMOVAL_CHECKS.map((check) => (
            <CheckRow key={check.id} check={check} {...props} />
          ))}
        </div>
      </Panel>
    </div>
  );
};

export const VerifyStep = (props: StepProps) => {
  const { feature, locked, onUpdate } = props;
  const verdict = removalVerdict(feature);
  const scan = useMemo(() => parseScan(feature.finalScan ?? ''), [feature.finalScan]);
  return (
    <div className="tk-split">
      <Panel number={1} title="Search again" text="The same search, now that it is removed.">
        <Command feature={feature} primary={!feature.finalScanDone} />
        <ScanBox
          label="What the search finds now"
          text={feature.finalScan ?? ''}
          done={feature.finalScanDone === true}
          locked={locked}
          nothing="Nothing found."
          onChange={(text, done) => onUpdate({ finalScan: text, finalScanDone: done })}
        />
      </Panel>
      <Panel
        number={2}
        title="What is left"
        text="Each file left is a mistake, or kept for a reason."
      >
        <p
          className={`bg-verdict ${verdict ? (verdict.clean ? 'worked' : 'failed') : ''}`}
          role="status"
          aria-label="Removal check"
        >
          {verdict?.text ?? 'Run the search to see.'}
        </p>
        {scan.mentions > 0 && (
          <Files
            scan={scan}
            kept={feature.keptFiles ?? []}
            locked={locked}
            onKeep={(keptFiles) => onUpdate({ keptFiles })}
          />
        )}
        <CheckRow check={VERIFY_CHECK} {...props} />
      </Panel>
    </div>
  );
};

/** Shown above the last step once every step is done. */
export const Finished = ({ feature }: { feature: GraveyardFeature }) => {
  const record = retirementRecord(feature);
  const kept = feature.decision === 'keep';
  return (
    <>
      <div className="tk-banner worked">
        <i aria-hidden="true">✓</i>
        <div>
          <strong>{kept ? 'Kept' : 'Retired'}</strong>
          <p>
            {kept
              ? 'You decided it stays, and wrote down why.'
              : 'You proved it is gone, and you know how to bring it back.'}
          </p>
        </div>
      </div>
      <section className="tk-panel" aria-label="Record for your project notes">
        <h3>Record for your project notes</h3>
        <pre className="tk-preview bg-record" aria-label="Retirement record">
          {record}
        </pre>
        <CopyButton text={record} label="Copy record" primary />
      </section>
    </>
  );
};
