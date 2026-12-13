import {
  useDeferredValue,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import {
  ALLOW_MARKER,
  compareSeverity,
  MAX_SCAN_CHARS,
  scanForSecrets,
  SECRET_RULES,
  type SecretFinding,
  type SecretSeverity,
} from './secret-scan.js';
import './secrets-scanner.css';

const MAX_FILE_BYTES = 1_000_000;

export const SEVERITY_LABELS: Record<SecretSeverity, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
};

const SEVERITY_TAGS: Record<SecretSeverity, string> = {
  critical: 'er',
  high: 'ac',
  medium: 'tu',
};

type View = 'findings' | 'safe' | 'env';

/**
 * A sample with fake keys, built at run time from pieces so no whole key-shaped string sits in
 * the source. It shows every kind of result: secrets, an example key, a reference to the
 * environment and an allowed line.
 */
export const sampleText = (): string => {
  const mix = 'Q7wR2tY9uP4zL6mN8vB3cK5hJ1gF0dS';
  const fake = (length: number): string =>
    Array.from({ length }, (_, index) => mix[(index * 5 + 2) % mix.length]).join('');
  return [
    '# .env for a habit tracker (every key here is fake)',
    `STRIPE_SECRET_KEY=${['sk', 'live', fake(24)].join('_')}`,
    `GITHUB_TOKEN=${['gh', 'p_', fake(36)].join('')}`,
    `DATABASE_URL=postgres://app:${fake(14)}@db.internal:5432/habits`,
    'ADMIN_PASSWORD=Summer2026!',
    `AWS_ACCESS_KEY_ID=${['AK', 'IA', 'IOSFODNN7', 'EXAMPLE'].join('')}`,
    '',
    '// app.ts',
    'const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);',
    `const testKey = "${['sk', 'test', fake(24)].join('_')}"; // ${ALLOW_MARKER}: checked, test only`,
  ].join('\n');
};

const describeSize = (text: string): string => {
  const lines = text ? text.split('\n').length : 0;
  return `${lines} ${lines === 1 ? 'line' : 'lines'} · ${text.length.toLocaleString()} characters`;
};

export const SecretsScanner = () => {
  const [source, setSource] = useState('');
  const [sourceName, setSourceName] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [view, setView] = useState<View>('findings');
  const [copied, setCopied] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const textArea = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Scanning follows typing without blocking it: the scan reads the deferred text.
  const scanned = useDeferredValue(source);
  const result = useMemo(() => (scanned ? scanForSecrets(scanned) : null), [scanned]);
  const stale = scanned !== source;
  const findings = result?.findings ?? [];
  const skipped = result?.skipped ?? [];
  const critical = findings.filter((finding) => finding.severity === 'critical').length;
  const groups = (['critical', 'high', 'medium'] as const)
    .map((severity) => ({
      severity,
      items: findings.filter((finding) => finding.severity === severity),
    }))
    .filter((group) => group.items.length > 0);

  const replaceText = (text: string, name: string | null, message: string | null = null) => {
    const clipped = text.length > MAX_SCAN_CHARS;
    setSource(clipped ? text.slice(0, MAX_SCAN_CHARS) : text);
    setSourceName(name);
    setNotice(
      clipped
        ? `Only the first ${MAX_SCAN_CHARS.toLocaleString()} characters were loaded and scanned.`
        : message,
    );
    setCopied(null);
    setView('findings');
  };

  const readFile = async (file: File) => {
    if (file.size > MAX_FILE_BYTES) {
      setNotice(`${file.name} is larger than 1 MB. Scan the part you mean to share.`);
      return;
    }
    try {
      const text = await file.text();
      if (text.includes('\0')) {
        setNotice(`${file.name} is not a text file, so it was not loaded.`);
        return;
      }
      replaceText(text, file.name);
    } catch {
      setNotice(`${file.name} could not be read.`);
    }
  };

  const onFileChosen = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file) void readFile(file);
  };

  const onDrop = (event: DragEvent<HTMLElement>) => {
    const file = event.dataTransfer.files[0];
    setDragging(false);
    if (!file) return;
    event.preventDefault();
    void readFile(file);
  };

  const showInText = (finding: SecretFinding) => {
    const area = textArea.current;
    if (!area || stale) return;
    area.focus();
    area.setSelectionRange(finding.start, finding.end);
    const lineHeight = Number.parseFloat(getComputedStyle(area).lineHeight) || 20;
    area.scrollTop = Math.max(0, (finding.line - 3) * lineHeight);
  };

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(`${what} copied.`);
    } catch {
      setCopied('Clipboard access was denied. Select the text and copy it yourself.');
    }
  };

  let verdict: { tone: string; title: string; detail: string };
  if (!result)
    verdict = {
      tone: 'idle',
      title: 'Paste text, open a file, or load the sample.',
      detail: 'The scan runs as you type, on this PC only. Nothing is sent or saved.',
    };
  else if (findings.length)
    verdict = {
      tone: 'bad',
      title: `Do not share or commit this: ${findings.length} ${findings.length === 1 ? 'secret' : 'secrets'} found${critical ? `, ${critical} critical` : ''}.`,
      detail:
        'Share the safe copy instead. Any key that has already left this PC must be revoked, not just deleted.',
    };
  else
    verdict = {
      tone: 'good',
      title: `No secrets found in ${describeSize(scanned).split(' · ')[0]}.`,
      detail: skipped.length
        ? `${skipped.length} example or allowed ${skipped.length === 1 ? 'value was' : 'values were'} set aside. It only knows the formats listed below, so still read before you share.`
        : 'It only knows the formats listed below, so still read before you share.',
    };

  return (
    <div className="sec-scan">
      <div className={`sec-verdict ${verdict.tone}`} role="status" aria-label="Scan result">
        <strong>{verdict.title}</strong>
        <span className="sm">{verdict.detail}</span>
      </div>

      <div className="sec-layout">
        <section
          className={`sec-input${dragging ? ' dragging' : ''}`}
          aria-label="Text to scan"
          onDragOver={(event) => {
            if (event.dataTransfer.types.includes('Files')) {
              event.preventDefault();
              setDragging(true);
            }
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <div className="sec-toolbar">
            <button className="bt sm" type="button" onClick={() => fileInput.current?.click()}>
              Open file…
            </button>
            <button
              className="bt sm"
              type="button"
              onClick={() => replaceText(sampleText(), 'Sample (fake keys)')}
            >
              Load sample
            </button>
            <button
              className="bt sm"
              type="button"
              disabled={!source}
              onClick={() => replaceText('', null)}
            >
              Clear
            </button>
            <span className="sp" />
            <span className="sm mu">
              {sourceName ? `${sourceName} · ` : ''}
              {describeSize(source)}
            </span>
            <input
              ref={fileInput}
              type="file"
              hidden
              aria-label="Choose a file to scan"
              onChange={onFileChosen}
            />
          </div>
          <textarea
            ref={textArea}
            className="in sec-text"
            aria-label="Text to scan"
            spellCheck={false}
            maxLength={MAX_SCAN_CHARS}
            value={source}
            onChange={(event) => {
              setSource(event.currentTarget.value);
              setCopied(null);
              if (!event.currentTarget.value) setSourceName(null);
            }}
            placeholder="Paste code, a .env file, a log or a prompt. Or drop a file here."
          />
          {notice && (
            <p className="sm sec-notice" role="alert">
              {notice}
            </p>
          )}
          <p className="sm mu sec-hint">
            Checked a line and it is safe, such as a test key? Add <code>{ALLOW_MARKER}</code> in a
            comment on it.
          </p>
        </section>

        <section className="sec-results" aria-label="Results">
          <div className="sec-views" role="group" aria-label="Result view">
            {(
              [
                ['findings', `Findings (${findings.length})`],
                ['safe', 'Safe copy'],
                ['env', '.env.example'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`bt sm${view === id ? ' pr' : ''}`}
                aria-pressed={view === id}
                onClick={() => {
                  setView(id);
                  setCopied(null);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {view === 'findings' && (
            <div className="sec-findings">
              {!result && <p className="mu sm">Findings will appear here.</p>}
              {result && !findings.length && (
                <p className="sm sec-ok">Nothing to fix in this text.</p>
              )}
              {groups.map((group) => (
                <div key={group.severity} className="sec-group">
                  <h3 className="sec-group-head">
                    {SEVERITY_LABELS[group.severity]} · {group.items.length}
                  </h3>
                  <ul>
                    {group.items.map((finding) => (
                      <li key={finding.id} className="sec-finding">
                        <div className="sec-finding-head">
                          <span className={`tag ${SEVERITY_TAGS[finding.severity]}`}>
                            {SEVERITY_LABELS[finding.severity]}
                          </span>
                          <strong>{finding.label}</strong>
                          <span className="sp" />
                          <button
                            type="button"
                            className="bt sm"
                            disabled={stale}
                            aria-label={`Show ${finding.label} on line ${finding.line} in the text`}
                            onClick={() => showInText(finding)}
                          >
                            Line {finding.line}, col {finding.column}
                          </button>
                        </div>
                        <code className="sec-preview">
                          {finding.keyName ? `${finding.keyName} = ` : ''}
                          {finding.preview}
                        </code>
                        <p className="sm">{finding.advice}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {findings.length > 0 && (
                <div className="sec-fix">
                  <h3 className="sec-group-head">Fix it in this order</h3>
                  <ol className="sm">
                    <li>
                      Revoke or roll each key above where it was issued, starting with the critical
                      ones.
                    </li>
                    <li>
                      Put the new values in <code>.env</code> and read them from the environment in
                      code. The <strong>.env.example</strong> view lists the names.
                    </li>
                    <li>
                      Check that <code>.gitignore</code> lists <code>.env</code> before your next
                      commit.
                    </li>
                    <li>
                      If a key was ever committed or pasted into a chat, removing it now does not
                      help: only the new key is safe.
                    </li>
                    <li>Scan again: this list should be empty.</li>
                  </ol>
                </div>
              )}
              {skipped.length > 0 && (
                <details className="sec-skipped">
                  <summary className="sm">
                    Set aside: {skipped.length} example or allowed{' '}
                    {skipped.length === 1 ? 'value' : 'values'}
                  </summary>
                  <ul>
                    {skipped.map((item) => (
                      <li key={item.id} className="sm">
                        Line {item.line}: {item.label} ·{' '}
                        {item.reason === 'allowed'
                          ? `marked ${ALLOW_MARKER}`
                          : 'looks like a documented example or placeholder'}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}

          {view === 'safe' && (
            <div className="sec-output">
              <p className="sm mu">
                Every secret replaced with a label. Use this copy in prompts, issues and chats.
              </p>
              <textarea
                className="in sec-text"
                aria-label="Safe copy"
                readOnly
                value={result?.redactedText ?? ''}
                placeholder="The safe copy appears here after a scan."
              />
              <div className="r">
                <span className="sm mu">{copied}</span>
                <span className="sp" />
                <button
                  className="bt sm pr"
                  type="button"
                  disabled={!result}
                  onClick={() => void copy(result?.redactedText ?? '', 'Safe copy')}
                >
                  Copy safe copy
                </button>
              </div>
            </div>
          )}

          {view === 'env' && (
            <div className="sec-output">
              <p className="sm mu">
                Names only, no values. Commit this file; keep the real values in <code>.env</code>.
              </p>
              {result?.envExample ? (
                <pre className="sec-env" aria-label=".env.example">
                  {result.envExample}
                </pre>
              ) : (
                <p className="sm mu">No secrets found, so there is nothing to move.</p>
              )}
              <div className="r">
                <span className="sm mu">{copied}</span>
                <span className="sp" />
                <button
                  className="bt sm pr"
                  type="button"
                  disabled={!result?.envExample}
                  onClick={() => void copy(result?.envExample ?? '', '.env.example')}
                >
                  Copy .env.example
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      <details className="sec-rules">
        <summary className="sm">What it checks: {SECRET_RULES.length} kinds of secret</summary>
        <ul>
          {[...SECRET_RULES]
            .sort((left, right) => compareSeverity(left.severity, right.severity))
            .map((rule) => (
              <li key={rule.id} className="sm">
                <span className={`tag ${SEVERITY_TAGS[rule.severity]}`}>
                  {SEVERITY_LABELS[rule.severity]}
                </span>{' '}
                {rule.label}
              </li>
            ))}
        </ul>
        <p className="sm mu">
          A key in a format not listed here will not be found. Keys that only look like examples
          (such as ones with EXAMPLE or xxxx in them) are set aside, not reported.
        </p>
      </details>
    </div>
  );
};
