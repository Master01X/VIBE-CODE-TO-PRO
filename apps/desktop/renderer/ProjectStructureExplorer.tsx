import { useMemo, useState } from 'react';
import { CASE_FIELDS, caseClosed, currentCase, readCaseLog, TIER_NAMES } from './lab-engine.js';
import { LabSide } from './lab-side-slot.js';
import { StartOver } from './practice-console.js';
import {
  projectFile,
  projectFiles,
  PROJECT_CASES,
  type ProjectCase,
  type ProjectFolder,
  type ProjectRole,
  type ProjectTicket,
} from './project-cases.js';
import './project-explorer.css';

const LEGACY_FIELDS = ['answer'] as const;

export const PROJECT_ROLES: readonly ProjectRole[] = [
  'Your code',
  'Config',
  'Docs',
  'Tests',
  "Generated (don't edit)",
  "Downloaded (don't edit)",
  'Secret (never share)',
];

interface TicketAnswer {
  readonly file: string;
  readonly line: number | null;
  readonly note: string;
  readonly noFile: boolean;
  readonly reason: string;
}

const parseAnswers = (raw: string | undefined): Record<string, TicketAnswer> => {
  try {
    const value: unknown = JSON.parse(raw ?? '{}');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).filter(([, answer]) => {
        if (!answer || typeof answer !== 'object') return false;
        const a = answer as Partial<TicketAnswer>;
        return (
          typeof a.file === 'string' &&
          (typeof a.line === 'number' || a.line === null) &&
          typeof a.note === 'string' &&
          typeof a.noFile === 'boolean' &&
          typeof a.reason === 'string'
        );
      }),
    ) as Record<string, TicketAnswer>;
  } catch {
    return {};
  }
};

const parseLabels = (raw: string | undefined): Record<string, ProjectRole> => {
  try {
    const value: unknown = JSON.parse(raw ?? '{}');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).filter(([, role]) =>
        PROJECT_ROLES.includes(role as ProjectRole),
      ),
    ) as Record<string, ProjectRole>;
  } catch {
    return {};
  }
};

const parseStrings = (raw: string | undefined): string[] => {
  try {
    const value: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
};

const fileLabel = (path: string): string => path.split('/').pop() ?? path;

const ticketOutcome = (
  closed: boolean,
  ticket: ProjectTicket,
  answer: TicketAnswer | undefined,
): 'right' | 'wrong' | 'trap avoided' | '' => {
  if (!closed) return '';
  if (ticket.trap) {
    if (answer?.noFile) return 'trap avoided';
    return 'wrong';
  }
  if (answer && ticket.answerFiles.includes(answer.file) && answer.line === ticket.evidenceLine)
    return 'right';
  if (answer) return 'wrong';
  return '';
};

const summary = (
  item: ProjectCase,
  tickets: readonly ProjectTicket[],
  answers: Readonly<Record<string, TicketAnswer>>,
  labels: Readonly<Record<string, ProjectRole>>,
  opened: readonly string[],
  searches: readonly string[],
  twisted: boolean,
): string =>
  [
    `Case: ${item.title} (${TIER_NAMES[item.tier]}).`,
    `Tickets: ${Object.keys(answers).length} answered; twist ${twisted ? 'landed' : 'not landed'}.`,
    ...tickets.map((ticket) => {
      const answer = answers[ticket.id];
      const body = answer
        ? answer.noFile
          ? `No file: ${answer.reason.trim() || "don't edit or share this"}`
          : `File: ${answer.file || 'none'}; line: ${answer.line ?? 'not cited'}; note: ${answer.note.trim() || 'none'}`
        : 'not answered';
      return `- ${ticket.prompt} → ${body}`;
    }),
    'Labels:',
    ...Object.entries(labels).map(([path, role]) => `- ${path}: ${role}`),
    `Files opened: ${opened.length}${opened.length ? ` (${opened.join(', ')})` : ''}.`,
    `Searches run: ${searches.length}${searches.length ? ` (${searches.join(' | ')})` : ''}.`,
  ].join('\n');

interface TreeProps {
  readonly folder: ProjectFolder;
  readonly path?: string;
  readonly expanded: ReadonlySet<string>;
  readonly labels: Readonly<Record<string, ProjectRole>>;
  readonly openPath: string;
  readonly onToggle: (path: string) => void;
  readonly onOpen: (path: string) => void;
}

const renderTree = ({
  folder,
  path = '',
  expanded,
  labels,
  openPath,
  onToggle,
  onOpen,
}: TreeProps) => (
  <ul className="px-tree-list" role="list">
    {Object.entries(folder.children)
      .sort(([a, an], [b, bn]) =>
        an.type === bn.type ? a.localeCompare(b) : an.type === 'dir' ? -1 : 1,
      )
      .map(([name, node]) => {
        const here = path ? `${path}/${name}` : name;
        const isDir = node.type === 'dir';
        const isExpanded = expanded.has(here);
        const role = labels[here];
        return (
          <li key={here}>
            {isDir ? (
              <button
                type="button"
                className={`px-tree-name dir${isExpanded ? ' open' : ''}`}
                aria-label={`${isExpanded ? 'Collapse' : 'Open'} ${name} folder`}
                aria-expanded={isExpanded}
                onClick={() => onToggle(here)}
              >
                <span aria-hidden="true">{isExpanded ? '▾' : '▸'}</span> {name}/
                {role && <span className="px-badge">{role}</span>}
              </button>
            ) : (
              <button
                type="button"
                className={`px-tree-name file${openPath === here ? ' active' : ''}`}
                aria-label={`Open ${here}`}
                aria-pressed={openPath === here}
                onClick={() => onOpen(here)}
              >
                {name}
                {role && <span className="px-badge">{role}</span>}
              </button>
            )}
            {isDir &&
              isExpanded &&
              renderTree({
                folder: node,
                path: here,
                expanded,
                labels,
                openPath,
                onToggle,
                onOpen,
              })}
          </li>
        );
      })}
  </ul>
);

export const initialProjectPath = (tree: ProjectFolder, saved: readonly string[]): string =>
  saved.at(-1) ??
  (projectFile(tree, 'README.md') ? 'README.md' : (projectFiles(tree)[0]?.path ?? ''));

export const ProjectStructureExplorer = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(PROJECT_CASES, session)!;
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const closed = caseClosed(readCaseLog(session), item.id);
  const answers = useMemo(() => parseAnswers(session?.answers), [session?.answers]);
  const labels = useMemo(() => parseLabels(session?.labels), [session?.labels]);
  const opened = useMemo(() => parseStrings(session?.opened), [session?.opened]);
  const searches = useMemo(() => parseStrings(session?.searches), [session?.searches]);
  const [openPath, setOpenPath] = useState(() => initialProjectPath(item.tree, opened));
  const [openLine, setOpenLine] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set(['']));
  const [selectedTicket, setSelectedTicket] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [ranQuery, setRanQuery] = useState('');
  const tickets = [...item.tickets, ...(twisted ? [item.key.twist] : [])];
  const openFile = projectFile(item.tree, openPath);
  const lineText = openFile?.content.split('\n') ?? [];

  const save = (
    nextAnswers: Record<string, TicketAnswer>,
    nextLabels: Record<string, ProjectRole>,
    nextOpened: string[],
    nextSearches: string[],
    nextTwisted = twisted,
  ) => {
    for (const field of LEGACY_FIELDS) if (session?.[field]) onChangeField(field, '');
    onChangeField('answers', JSON.stringify(nextAnswers));
    onChangeField('labels', JSON.stringify(nextLabels));
    onChangeField('opened', JSON.stringify(nextOpened));
    onChangeField('searches', JSON.stringify(nextSearches));
    onChangeField(
      'result',
      summary(item, tickets, nextAnswers, nextLabels, nextOpened, nextSearches, nextTwisted),
    );
  };

  const open = (path: string, line?: number) => {
    if (!projectFile(item.tree, path)) return;
    const nextOpened = opened.includes(path) ? opened : [...opened, path];
    setOpenPath(path);
    setOpenLine(line ?? null);
    save(answers, labels, nextOpened, searches);
  };

  const cite = (line: number) => {
    if (closed) return;
    setOpenLine(line);
    if (!selectedTicket) return;
    const old = answers[selectedTicket];
    const next = {
      ...answers,
      [selectedTicket]: {
        file: openPath,
        line,
        note: old?.note ?? '',
        noFile: false,
        reason: '',
      },
    };
    const nextTwisted = !twisted && Object.keys(next).length >= 2;
    save(next, labels, opened, searches, nextTwisted);
    if (nextTwisted) onChangeField(CASE_FIELDS.twist, item.id);
  };

  const answerWithFile = () => {
    if (!selectedTicket || closed) return;
    const old = answers[selectedTicket];
    const next = {
      ...answers,
      [selectedTicket]: {
        file: openPath,
        line: openLine,
        note: old?.note ?? '',
        noFile: false,
        reason: '',
      },
    };
    const nextTwisted = !twisted && Object.keys(next).length >= 2;
    save(next, labels, opened, searches, nextTwisted);
    if (nextTwisted) onChangeField(CASE_FIELDS.twist, item.id);
  };

  const noFile = (ticket: ProjectTicket) => {
    if (closed) return;
    const old = answers[ticket.id];
    const next = {
      ...answers,
      [ticket.id]: {
        file: '',
        line: null,
        note: '',
        noFile: true,
        reason: old?.reason ?? '',
      },
    };
    const nextTwisted = !twisted && Object.keys(next).length >= 2;
    save(next, labels, opened, searches, nextTwisted);
    if (nextTwisted) onChangeField(CASE_FIELDS.twist, item.id);
  };

  const changeAnswer = (ticket: ProjectTicket, field: 'note' | 'reason', value: string) => {
    if (closed) return;
    const old = answers[ticket.id];
    if (!old) return;
    const next = { ...answers, [ticket.id]: { ...old, [field]: value } };
    save(next, labels, opened, searches);
  };

  const changeLabel = (path: string, role: ProjectRole) => {
    if (closed) return;
    const next = { ...labels, [path]: role };
    save(answers, next, opened, searches);
  };

  const runSearch = () => {
    if (!query.trim()) return;
    const text = query.trim();
    const nextSearches = [...searches, text];
    setRanQuery(text);
    save(answers, labels, opened, nextSearches);
  };

  const searchResults = useMemo(
    () =>
      projectFiles(item.tree).flatMap(({ path, file }) =>
        ranQuery
          ? file.content
              .split('\n')
              .map((text, index) => ({ path, line: index + 1, text }))
              .filter(({ text }) => text.toLowerCase().includes(ranQuery.toLowerCase()))
          : [],
      ),
    [item, ranQuery],
  );

  const toggleFolder = (path: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  return (
    <section className="pn px-lab lab-fill" aria-label="Project Structure Explorer">
      <div className="ph">
        <span>Project Structure Explorer · {item.title}</span>
      </div>
      <div className="px-layout">
        <aside className="px-explorer" aria-label="Explorer">
          <div className="px-heading">Explorer</div>
          {renderTree({
            folder: item.tree,
            expanded,
            labels,
            openPath,
            onToggle: toggleFolder,
            onOpen: open,
          })}
        </aside>

        <div className="px-work" role="region" aria-label="Editor and search">
          <div className="px-search">
            <label className="lbl" htmlFor="px-search-input">
              Search file contents
            </label>
            <div className="px-search-row">
              <input
                id="px-search-input"
                className="in"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') runSearch();
                }}
                placeholder="Exact text, error or label"
              />
              <button type="button" className="bt sm pr" onClick={runSearch}>
                Search
              </button>
            </div>
            {ranQuery && (
              <div className="px-results" aria-label="Search results">
                {searchResults.length ? (
                  searchResults.map((result) => (
                    <button
                      type="button"
                      key={`${result.path}:${result.line}`}
                      className="px-search-result"
                      onClick={() => open(result.path, result.line)}
                    >
                      <code>
                        {result.path}:{result.line}: {result.text}
                      </code>
                    </button>
                  ))
                ) : (
                  <p className="sm mu">No exact text found.</p>
                )}
              </div>
            )}
          </div>

          <div className="px-editor" aria-label="Editor preview">
            <div className="px-tab">{openPath || 'No file open'}</div>
            {openFile ? (
              <ol className="px-lines" aria-label={`${openPath} lines`}>
                {lineText.map((text, index) => {
                  const line = index + 1;
                  return (
                    <li key={line}>
                      <button
                        type="button"
                        className={`px-line${openLine === line ? ' on' : ''}`}
                        aria-label={`Cite ${openPath} line ${line}`}
                        aria-pressed={openLine === line}
                        onClick={() => cite(line)}
                      >
                        <span className="px-line-number">{line}</span>
                        <code>{text || ' '}</code>
                      </button>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="px-empty">Choose a file in the explorer.</p>
            )}
          </div>

          {selectedTicket ? (
            <div className="px-answer" aria-label="Ticket answer">
              <span className="lbl">Your answer</span>
              <p className="sm mu">Clicking a line cites it for the selected ticket.</p>
              <p className="sm px-current" aria-live="polite">
                {answers[selectedTicket]
                  ? answers[selectedTicket].noFile
                    ? 'Answered: no file (don’t edit or share this).'
                    : `Answered: ${answers[selectedTicket].file}${
                        answers[selectedTicket].line
                          ? `, line ${answers[selectedTicket].line}`
                          : ', no line cited'
                      }.`
                  : 'Not answered yet.'}
              </p>
              <div className="px-answer-actions">
                <button
                  type="button"
                  className="bt sm pr"
                  disabled={closed}
                  onClick={answerWithFile}
                >
                  Answer with this file
                </button>
                <button
                  type="button"
                  className="bt sm"
                  disabled={closed}
                  onClick={() => noFile(tickets.find((ticket) => ticket.id === selectedTicket)!)}
                >
                  No file: don’t edit or share this
                </button>
              </div>
              {answers[selectedTicket]?.noFile && (
                <label className="px-field">
                  Why no file?
                  <input
                    className="in"
                    value={answers[selectedTicket]?.reason ?? ''}
                    onChange={(event) =>
                      changeAnswer(
                        tickets.find((ticket) => ticket.id === selectedTicket)!,
                        'reason',
                        event.target.value,
                      )
                    }
                  />
                </label>
              )}
              <label className="px-field">
                Short note (optional)
                <input
                  className="in"
                  value={answers[selectedTicket]?.note ?? ''}
                  onChange={(event) =>
                    changeAnswer(
                      tickets.find((ticket) => ticket.id === selectedTicket)!,
                      'note',
                      event.target.value,
                    )
                  }
                />
              </label>
            </div>
          ) : (
            <div className="px-answer px-answer-hint" role="status">
              Pick a ticket in the left pane, then click the line that proves it.
            </div>
          )}

          {closed && <Debrief item={item} tickets={tickets} answers={answers} labels={labels} />}
        </div>
      </div>

      <LabSide>
        <aside className="px-side" aria-label="Tickets and labels">
          <div className="px-card">
            <div className="px-card-head">
              <span className="lbl">Tickets</span>
              <span className="tag">
                {Object.keys(answers).length} / {tickets.length}
              </span>
            </div>
            <p className="sm mu">Click a line to cite it for the selected ticket.</p>
            {twisted && (
              <p className="px-twist" role="status">
                <span className="tag ac">Twist</span> {item.twist}
              </p>
            )}
            <ol className="px-tickets">
              {tickets.map((ticket, index) => {
                const answer = answers[ticket.id];
                return (
                  <li key={ticket.id}>
                    <button
                      type="button"
                      className={`px-ticket${selectedTicket === ticket.id ? ' on' : ''}${answer ? ' answered' : ''}`}
                      aria-pressed={selectedTicket === ticket.id}
                      onClick={() =>
                        setSelectedTicket(selectedTicket === ticket.id ? null : ticket.id)
                      }
                    >
                      <span className="px-ticket-num" aria-hidden="true">
                        {answer ? '✓' : index + 1}
                      </span>
                      <span>{ticket.prompt}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="px-card">
            <div className="px-card-head">
              <span className="lbl">Label key items</span>
            </div>
            {Object.entries(item.key.labels).map(([path, rightRole]) => (
              <label className="px-label-row" key={path}>
                <span>
                  <code>{fileLabel(path)}</code>
                  {closed && (
                    <span className={labels[path] === rightRole ? 'tag ok' : 'tag er'}>
                      {labels[path] === rightRole ? 'Right' : 'Wrong'}
                    </span>
                  )}
                </span>
                <select
                  className="in"
                  aria-label={`Label ${path}`}
                  value={labels[path] ?? ''}
                  disabled={closed}
                  onChange={(event) => changeLabel(path, event.target.value as ProjectRole)}
                >
                  <option value="">Choose role</option>
                  {PROJECT_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {!closed && (
            <StartOver
              what="this case’s answers, labels and searches"
              onConfirm={() => {
                save({}, {}, [], [], false);
                if (twisted) onChangeField(CASE_FIELDS.twist, '');
                setSelectedTicket(null);
                setOpenLine(null);
                setQuery('');
                setRanQuery('');
              }}
            />
          )}
        </aside>
      </LabSide>
    </section>
  );
};

const Debrief = ({
  item,
  tickets,
  answers,
  labels,
}: {
  item: ProjectCase;
  tickets: readonly ProjectTicket[];
  answers: Readonly<Record<string, TicketAnswer>>;
  labels: Readonly<Record<string, ProjectRole>>;
}) => (
  <section className="px-debrief" aria-label="Case closed · debrief">
    <div className="px-card-head">
      <span className="lbl">Case closed · debrief</span>
      <span className="tag ok">Verdict filed</span>
    </div>
    <h3>Tickets</h3>
    {tickets.map((ticket) => {
      const answer = answers[ticket.id];
      const outcome = ticketOutcome(true, ticket, answer);
      const outcomeClass =
        outcome === 'right' || outcome === 'trap avoided'
          ? 'tag ok'
          : outcome === 'wrong' || !answer
            ? 'tag er'
            : 'tag';
      return (
        <div className="px-debrief-row" key={ticket.id}>
          <span className={outcomeClass}>{outcome || 'not answered'}</span>
          <p>
            <strong>{ticket.prompt}</strong>
          </p>
          <p className="sm">
            You:{' '}
            {answer?.noFile
              ? `No file — ${answer.reason || "don't edit or share this"}`
              : answer
                ? `${answer.file || 'none'}:${answer.line ?? 'no line'}`
                : 'not answered'}
          </p>
          <p className="sm">
            Right:{' '}
            {ticket.trap
              ? "No file — don't edit or share this"
              : `${ticket.answerFiles.join(' or ')}:${ticket.evidenceLine}`}
            <br />
            Why: {ticket.trap ? ticket.noFileReason : ticket.why}
          </p>
        </div>
      );
    })}
    <h3>Labels</h3>
    {Object.entries(item.key.labels).map(([path, role]) => (
      <p className="sm" key={path}>
        <span className={labels[path] === role ? 'tag ok' : 'tag er'}>
          {labels[path] === role ? 'Right' : 'Wrong'}
        </span>{' '}
        {path}: {role}
      </p>
    ))}
  </section>
);
