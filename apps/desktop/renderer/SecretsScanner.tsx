import { useDeferredValue, useMemo, useRef, useState, type DragEvent } from 'react';
import { MAX_SCAN_CHARS, scanForSecrets } from './secret-scan.js';
import { FindStep, FixStep, ShareStep, StartPage, uniqueSecrets } from './SecretSteps.js';
import { sampleText } from './tool-examples.js';
import { count, focusOnMount } from './tool-kit.js';
import './tool-kit.css';
import './secrets-scanner.css';

const MAX_FILE_BYTES = 1_000_000;

const STEPS = [
  { id: 'find', label: 'Find', hint: 'Every secret' },
  { id: 'fix', label: 'Fix', hint: 'Replace the keys' },
  { id: 'share', label: 'Share', hint: 'Send a safe copy' },
] as const;
type StepId = (typeof STEPS)[number]['id'];

interface Source {
  readonly text: string;
  readonly name: string;
  readonly sample: boolean;
}

/**
 * Finds secrets in text before it is shared or committed, then helps to replace them and gives a
 * copy without them. Everything stays in memory on this PC: nothing is sent or saved.
 */
export const SecretsScanner = () => {
  const [source, setSource] = useState<Source | null>(null);
  const [stepId, setStepId] = useState<StepId>('find');
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [replaced, setReplaced] = useState<ReadonlySet<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const [dragging, setDragging] = useState(false);
  // What gets focus when the button that was pressed is gone afterwards.
  const [focus, setFocus] = useState<'start' | 'step' | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Scanning follows typing without blocking it: the scan reads the deferred text.
  const text = source?.text ?? '';
  const scanned = useDeferredValue(text);
  const result = useMemo(() => (scanned ? scanForSecrets(scanned) : null), [scanned]);
  const secrets = useMemo(() => uniqueSecrets(scanned, result?.findings ?? []), [scanned, result]);

  const check = (next: string, name: string, sample = false): void => {
    const clipped = next.length > MAX_SCAN_CHARS;
    setSource({ text: clipped ? next.slice(0, MAX_SCAN_CHARS) : next, name, sample });
    setNotice(
      clipped
        ? `Only the first ${MAX_SCAN_CHARS.toLocaleString()} characters were loaded and checked.`
        : null,
    );
    setStepId('find');
    setEditing(false);
    setReplaced(new Set());
    setCopied(false);
    setFocus('step');
  };

  const startAgain = (): void => {
    setSource(null);
    setNotice(null);
    setFocus('start');
  };

  const readFile = async (file: File): Promise<void> => {
    if (file.size > MAX_FILE_BYTES) {
      setNotice(`${file.name} is larger than 1 MB. Check the part you mean to share.`);
      return;
    }
    try {
      const content = await file.text();
      if (content.includes('\0'))
        setNotice(`${file.name} is not a text file, so it was not loaded.`);
      else if (!content.trim()) setNotice(`${file.name} is empty.`);
      else check(content, file.name);
    } catch {
      setNotice(`${file.name} could not be read.`);
    }
  };

  const onDragOver = (event: DragEvent): void => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    setDragging(true);
  };
  const onDragLeave = (event: DragEvent): void => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
  };
  const onDrop = (event: DragEvent): void => {
    const file = event.dataTransfer.files[0];
    setDragging(false);
    if (!file) return;
    event.preventDefault();
    void readFile(file);
  };

  const found = result?.findings.length ?? 0;
  const critical = result?.findings.filter(({ severity }) => severity === 'critical').length ?? 0;
  // Without a secret there is nothing to fix or hide, so only the first step is left.
  const step = found ? stepId : 'find';
  const next = found ? STEPS[STEPS.findIndex(({ id }) => id === step) + 1] : undefined;
  const done: Record<StepId, boolean> = {
    find: true,
    fix: found > 0 && secrets.every(({ value }) => replaced.has(value)),
    share: copied,
  };

  const alert = notice && (
    <p className="tk-alert" role="alert">
      {notice}
    </p>
  );

  let tone = '';
  let mark = '…';
  let verdict = text ? 'Checking…' : 'Nothing to check';
  if (result && step === 'share') {
    tone = 'worked';
    mark = '✓';
    verdict = `${count(found, 'secret')} hidden. Share this copy.`;
  } else if (result && found) {
    tone = 'failed';
    mark = '!';
    verdict = `${count(found, 'secret')} found. Do not share this.`;
  } else if (result) {
    tone = 'worked';
    mark = '✓';
    verdict = 'No secrets found';
  }

  const open = (current: Source) => (
    <div className="tk-main">
      {current.sample && (
        <div className="tk-note example">
          <span>Sample. Every key in it is fake, and nothing is saved.</span>
          <button type="button" className="bt" onClick={startAgain}>
            Close sample
          </button>
        </div>
      )}
      {alert}
      <div className="tk-head">
        <div className={`sc-verdict ${tone}`} role="status" aria-label="Scan result">
          <i aria-hidden="true">{mark}</i>
          <div>
            <h2>{verdict}</h2>
            <p className="tk-meta">
              {current.name} · {count(scanned ? scanned.split('\n').length : 0, 'line')}
              {critical > 0 && ` · ${critical} critical`}
            </p>
          </div>
        </div>
        {found > 0 && (
          <nav className="tk-steps" aria-label="Steps">
            {STEPS.map(({ id, label, hint }, position) => (
              <button
                key={id}
                type="button"
                className={done[id] ? 'done' : ''}
                aria-label={`${label}: ${done[id] ? 'done' : 'not done'}`}
                aria-current={id === step ? 'step' : undefined}
                onClick={() => {
                  setStepId(id);
                  setEditing(false);
                  setFocus(null);
                }}
              >
                <i aria-hidden="true">{done[id] ? '✓' : position + 1}</i>
                <span>
                  <strong>{label}</strong>
                  <small>{hint}</small>
                </span>
              </button>
            ))}
          </nav>
        )}
      </div>
      <div
        key={step}
        ref={focus === 'step' ? focusOnMount : undefined}
        className="tk-body"
        role="region"
        aria-label={STEPS.find(({ id }) => id === step)!.label}
        tabIndex={-1}
      >
        {step === 'find' && (
          <FindStep
            text={text}
            scanned={scanned}
            result={result}
            editing={editing}
            onEditing={setEditing}
            onText={(value) => {
              setSource({ ...current, text: value });
              setCopied(false);
            }}
          />
        )}
        {step === 'fix' && result && (
          <FixStep
            secrets={secrets}
            replaced={replaced}
            envExample={result.envExample}
            onReplaced={(value, on) =>
              setReplaced((before) => {
                const after = new Set(before);
                if (on) after.add(value);
                else after.delete(value);
                return after;
              })
            }
          />
        )}
        {step === 'share' && result && (
          <ShareStep result={result} onCopied={() => setCopied(true)} />
        )}
      </div>
      <div className="tk-foot">
        <button
          type="button"
          className={next ? 'tk-link' : 'bt tk-big sc-again'}
          onClick={startAgain}
        >
          Check something else
        </button>
        {next && (
          <button
            type="button"
            className="bt tk-big pr sc-next"
            onClick={() => {
              setStepId(next.id);
              setEditing(false);
              setFocus('step');
            }}
          >
            Next: {next.label} →
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div
      className={`tk sc-scan ${dragging ? 'dragging' : ''}`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <input
        ref={fileInput}
        type="file"
        hidden
        aria-label="Choose a file to check"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void readFile(file);
        }}
      />
      {source ? (
        <div className="tk-grid">{open(source)}</div>
      ) : (
        <StartPage
          alert={alert}
          focusText={focus === 'start'}
          onCheck={(value) => check(value, 'Pasted text')}
          onFile={() => fileInput.current?.click()}
          onSample={() => check(sampleText(), 'Sample', true)}
        />
      )}
    </div>
  );
};
