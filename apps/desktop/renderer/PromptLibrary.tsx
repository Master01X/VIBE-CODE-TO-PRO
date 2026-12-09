import { LabSide, useLabSlots } from './lab-side-slot.js';
import { StartOver } from './practice-console.js';
import {
  LIBRARY_CASES,
  LIBRARY_OWN_FIELDS,
  SLOT_VERDICTS,
  TEMPLATE_TYPES,
  type LibraryCase,
  type SlotVerdict,
  type TemplateType,
} from './library-cases.js';
import { checkLibrary, checkLibraryPrompt, LIBRARY_TEMPLATES } from './library-own-checks.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import './prompt-library.css';

type SavedPrompt = { readonly title: string; readonly body: string };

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

export const libraryResult = (items: readonly SavedPrompt[]): string =>
  items.map((item) => `## ${item.title}\n${item.body}`).join('\n\n');

const readSaved = (raw: string | undefined): SavedPrompt[] => {
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter(
          (item): item is SavedPrompt =>
            typeof item === 'object' &&
            item !== null &&
            typeof (item as { title?: unknown }).title === 'string' &&
            typeof (item as { body?: unknown }).body === 'string',
        )
      : [];
  } catch {
    return [];
  }
};

export interface LibraryPracticeProgress {
  readonly requestsRight: boolean;
  readonly requestsCount: number;
  readonly slotsRight: boolean;
  readonly slotsCount: number;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const promptLibraryPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: LibraryCase = LIBRARY_CASES[0]!,
): LibraryPracticeProgress => {
  const templates = readObject(next.practiceTemplates);
  const requestsCount = item.requests.filter(
    (request) => templates[request.id] === request.template,
  ).length;
  const requestsRight =
    next.practiceTemplatesChecked === 'true' &&
    item.requests.every((request) => templates[request.id] === request.template);
  const slots = readObject(next.practiceSlots);
  const slotsCount = item.filled.slots.filter((slot) => slots[slot.id] === slot.verdict).length;
  const slotsRight =
    requestsRight &&
    next.practiceSlotsChecked === 'true' &&
    item.filled.slots.every((slot) => slots[slot.id] === slot.verdict);
  const twistIndex = Number.parseInt(next.practiceTwist ?? '', 10);
  const twistRight =
    slotsRight &&
    next.practiceTwistChecked === 'true' &&
    Number.isInteger(twistIndex) &&
    twistIndex === item.twistAnswer;
  const attempts = Math.max(0, Number.parseInt(next.practiceAttempts ?? '', 10) || 0);
  const hintsUsed = readArray(next.practiceHints).length;
  const closed = caseClosed(readCaseLog(next), item.id);
  const summary = [
    `Practice case: ${item.title}`,
    `Templates: ${requestsCount}/${item.requests.length}${requestsRight ? ' (right)' : ''}`,
    `Slots: ${slotsCount}/${item.filled.slots.length}${slotsRight ? ' (right)' : ''}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    requestsRight,
    requestsCount,
    slotsRight,
    slotsCount,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

interface PromptLibraryProps {
  projectName: string;
  session: Record<string, string> | undefined;
  onChangeField: (field: string, value: string) => void;
}

export const PromptLibrary = ({ projectName, session, onChangeField }: PromptLibraryProps) => {
  const slots = useLabSlots();
  const mode = labModeOf({ keepFields: LIBRARY_OWN_FIELDS }, session) ?? 'own';
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const item =
    LIBRARY_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ??
    LIBRARY_CASES[0]!;
  const templates = readObject(session?.practiceTemplates);
  const filledSlots = readObject(session?.practiceSlots);
  const hints = readArray(session?.practiceHints);
  const progress = promptLibraryPracticeProgress(session ?? {}, item);
  const templatesChecked = session?.practiceTemplatesChecked === 'true';
  const slotsChecked = session?.practiceSlotsChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const templatesRevealed = templatesChecked && stepRevealed(session, 'requests');
  const slotsRevealed = slotsChecked && stepRevealed(session, 'slots');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', promptLibraryPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="prompt-library-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="prompt-library-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const chooseTemplate = (requestId: string, type: TemplateType) =>
    savePractice({
      practiceTemplates: JSON.stringify({ ...templates, [requestId]: type }),
      practiceTemplatesChecked: '',
    });
  const checkTemplates = () =>
    savePractice({
      practiceTemplatesChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'requests'),
    });
  const chooseSlot = (slotId: string, verdict: SlotVerdict) =>
    savePractice({
      practiceSlots: JSON.stringify({ ...filledSlots, [slotId]: verdict }),
      practiceSlotsChecked: '',
    });
  const checkSlots = () => {
    const right = item.filled.slots.every((slot) => filledSlots[slot.id] === slot.verdict);
    savePractice({
      practiceSlotsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'slots'),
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
    <aside className="prompt-library-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.requestsRight ? 'Templates picked' : 'Templates not picked yet'}</p>
        {progress.requestsRight && (
          <p>{progress.slotsRight ? 'Template checked' : 'Template not checked yet'}</p>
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
              'practiceTemplates',
              'practiceTemplatesChecked',
              'practiceSlots',
              'practiceSlotsChecked',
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

  const filledRequest =
    item.requests.find((request) => request.id === item.filled.requestId) ?? item.requests[0];
  const filledTemplate = filledRequest
    ? TEMPLATE_TYPES.find((type) => type.id === filledRequest.template)
    : undefined;

  const practice = (
    <div className={`prompt-library-practice-layout${slots.side ? ' has-side-slot' : ''}`}>
      <div className="prompt-library-practice-main">
        {progress.closed ? (
          <section className="prompt-library-practice-debrief" aria-label="Case debrief">
            <h3>{item.title} debrief</h3>
            {item.requests.map((request) => {
              const learner = TEMPLATE_TYPES.find((type) => type.id === templates[request.id]);
              const right = TEMPLATE_TYPES.find((type) => type.id === request.template);
              return (
                <article className="prompt-library-debrief-row" key={request.id}>
                  <p>
                    <strong>“{request.text}”</strong>
                  </p>
                  <p>Your template: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right template: {right?.label}. {request.why}
                  </p>
                </article>
              );
            })}
            {item.filled.slots.map((slot) => {
              const learner = SLOT_VERDICTS.find((verdict) => verdict.id === filledSlots[slot.id]);
              const right = SLOT_VERDICTS.find((verdict) => verdict.id === slot.verdict);
              return (
                <article className="prompt-library-debrief-row" key={slot.id}>
                  <p>
                    <strong>
                      {slot.slot}: {slot.text}
                    </strong>
                  </p>
                  <p>Your verdict: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right verdict: {right?.label}. {slot.why}
                  </p>
                </article>
              );
            })}
            <article className="prompt-library-debrief-row">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            {/* The lab's case bar already shows the title and brief; only the project is new. */}
            <section className="prompt-library-practice-card" aria-label="Case card">
              <p>
                <strong>Project: {item.project}</strong>
              </p>
            </section>

            <section className="prompt-library-requests" aria-label="Pick the template">
              <h3>1. Pick the template</h3>
              {hint('requests')}
              {item.requests.map((request) => {
                const learner = templates[request.id];
                const rowRight = templatesChecked && learner === request.template;
                const rowWrong = templatesChecked && learner !== request.template;
                const revealRow = rowRight || templatesRevealed;
                return (
                  <article
                    className="prompt-library-request-row"
                    key={request.id}
                    aria-label={request.text}
                  >
                    <div className="prompt-library-request-head">
                      <p>
                        <strong>“{request.text}”</strong>
                      </p>
                      {hint(request.id)}
                    </div>
                    <div
                      className="prompt-library-template-buttons"
                      role="group"
                      aria-label={`Template for ${request.text}`}
                    >
                      {TEMPLATE_TYPES.map((type) => (
                        <button
                          type="button"
                          className={`bt sm${learner === type.id ? ' pr' : ''}`}
                          title={type.meaning}
                          aria-pressed={learner === type.id}
                          key={type.id}
                          onClick={() => chooseTemplate(request.id, type.id)}
                        >
                          {type.label}
                        </button>
                      ))}
                    </div>
                    {rowWrong && <p className="prompt-library-verdict wrong">Look again…</p>}
                    {revealRow && (
                      <p className="prompt-library-practice-reason">
                        <strong>
                          {TEMPLATE_TYPES.find((type) => type.id === request.template)?.label}
                        </strong>
                        . {request.why}
                      </p>
                    )}
                  </article>
                );
              })}
              {progress.requestsRight ? (
                <span className="prompt-library-verdict ok">✓ Templates picked</span>
              ) : (
                <button type="button" className="bt pr" onClick={checkTemplates}>
                  Check templates
                </button>
              )}
            </section>

            {progress.requestsRight && (
              <section className="prompt-library-slots" aria-label="Check the filled template">
                <h3>
                  2. Check the filled template
                  {filledTemplate && filledRequest
                    ? ` — ${filledTemplate.label} for “${filledRequest.text}”`
                    : ''}
                </h3>
                {hint('slots')}
                {item.filled.slots.map((slot) => {
                  const learner = filledSlots[slot.id];
                  const rowRight = slotsChecked && learner === slot.verdict;
                  const rowWrong = slotsChecked && learner !== slot.verdict;
                  const revealRow = rowRight || slotsRevealed;
                  return (
                    <article
                      className="prompt-library-slot-row"
                      key={slot.id}
                      aria-label={`${slot.slot}: ${slot.text}`}
                    >
                      <div className="prompt-library-slot-head">
                        <div>
                          <strong>{slot.slot}</strong>
                          <p>{slot.text}</p>
                        </div>
                        {hint(slot.id)}
                      </div>
                      <div
                        className="prompt-library-verdict-buttons"
                        role="group"
                        aria-label={`Verdict for ${slot.slot}`}
                      >
                        {SLOT_VERDICTS.map((verdict) => (
                          <button
                            type="button"
                            className={`bt sm${learner === verdict.id ? ' pr' : ''}`}
                            title={verdict.meaning}
                            aria-pressed={learner === verdict.id}
                            key={verdict.id}
                            onClick={() => chooseSlot(slot.id, verdict.id)}
                          >
                            {verdict.label}
                          </button>
                        ))}
                      </div>
                      {rowWrong && <p className="prompt-library-verdict wrong">Look again…</p>}
                      {revealRow && (
                        <p className="prompt-library-practice-reason">
                          <strong>
                            {SLOT_VERDICTS.find((verdict) => verdict.id === slot.verdict)?.label}
                          </strong>
                          . {slot.why}
                        </p>
                      )}
                    </article>
                  );
                })}
                {progress.slotsRight ? (
                  <span className="prompt-library-verdict ok">✓ Template checked</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkSlots}>
                    Check slots
                  </button>
                )}
              </section>
            )}

            {progress.slotsRight && (
              <section className="prompt-library-practice-twist" aria-label="Twist">
                <h3>3. Twist</h3>
                <p>{item.twist}</p>
                <div
                  className="prompt-library-twist-options"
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
                  <p className="prompt-library-practice-reason">
                    <strong>{item.twistOptions[item.twistAnswer]}</strong>. {item.twistWhy}
                  </p>
                )}
                {progress.twistRight ? (
                  <p className="prompt-library-case-status" role="status">
                    ✓ Case complete — <strong>File my verdict</strong>
                  </p>
                ) : (
                  <>
                    {twistChecked && <p className="prompt-library-verdict wrong">Look again…</p>}
                    <button type="button" className="bt pr" onClick={checkTwist}>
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

  const saved = readSaved(session?.saved);
  const search = (session?.search ?? '').trim().toLowerCase();
  const visibleTemplates = LIBRARY_TEMPLATES.filter((template) =>
    `${template.title} ${template.note}`.toLowerCase().includes(search),
  );
  const draft = { title: session?.title ?? '', body: session?.selected ?? '' };
  const draftCheck = checkLibraryPrompt(draft);
  const libraryCheck = checkLibrary(saved);
  const needsWork = new Set(libraryCheck.needsWork);
  const typeLabels = libraryCheck.types
    .map((type) => TEMPLATE_TYPES.find((item) => item.id === type)?.label)
    .filter((label): label is string => Boolean(label));

  const own = (
    <div className="prompt-library-own">
      <div className="prompt-library-own-layout">
        <div className="prompt-library-own-editor">
          <div className="prompt-library-own-header">
            <label className="prompt-library-search">
              <span className="phase-four-tools__sr-only">Search prompt templates</span>
              <input
                className="in"
                placeholder="Search"
                value={session?.search ?? ''}
                onChange={(event) => onChangeField('search', event.currentTarget.value)}
              />
            </label>
          </div>
          <div className="prompt-library-template-list" aria-label="Prompt templates">
            {visibleTemplates.map((template) => (
              <button
                type="button"
                className="prompt-library-template"
                key={template.title}
                aria-label={template.title}
                onClick={() => {
                  onChangeField('selected', template.body);
                  onChangeField('result', libraryResult(saved));
                }}
              >
                <strong>{template.title}</strong>
                <span className="tag">{template.note}</span>
              </button>
            ))}
            {visibleTemplates.length === 0 && (
              <p className="sm mu">No templates match that search.</p>
            )}
          </div>

          <div className="pb">
            <label className="prompt-library-editor-label">
              <span className="lbl">Selected prompt</span>
              <textarea
                className="in prompt-library-area"
                aria-label="Selected prompt template"
                placeholder="Choose a template or write your own…"
                rows={10}
                value={session?.selected ?? ''}
                onChange={(event) => {
                  onChangeField('selected', event.currentTarget.value);
                  onChangeField('result', libraryResult(saved));
                }}
              />
            </label>
            <label className="prompt-library-title">
              <span className="lbl">Prompt title</span>
              <span className="sm mu">
                Say when to use it, e.g. “Bug report: wrong list on a page”.
              </span>
              <input
                className="in"
                aria-label="Prompt title"
                maxLength={120}
                value={session?.title ?? ''}
                onChange={(event) => {
                  onChangeField('title', event.currentTarget.value);
                  onChangeField('result', libraryResult(saved));
                }}
              />
            </label>
            <button
              className="bt pr prompt-library-save"
              type="button"
              disabled={!draft.title.trim() || !draft.body.trim()}
              onClick={() => {
                const next = [
                  ...saved.filter((item) => item.title !== draft.title.trim()),
                  { title: draft.title.trim(), body: draft.body },
                ];
                onChangeField('saved', JSON.stringify(next));
                onChangeField('result', libraryResult(next));
              }}
            >
              + Save prompt
            </button>
          </div>
        </div>

        <div className="prompt-library-own-right">
          <div className="prompt-library-checks" aria-label="Draft checks" aria-live="polite">
            {draft.body.trim() && (
              <>
                <span className="lbl">Parts</span>
                <ul>
                  {draftCheck.slots.map((slot) => (
                    <li key={slot.label}>
                      {slot.present ? `✓ ${slot.label}` : `Missing: ${slot.label}`}
                    </li>
                  ))}
                </ul>
                {draftCheck.findings.length > 0 && (
                  <>
                    <span className="lbl">Findings</span>
                    <ul>
                      {draftCheck.findings.map((finding) => (
                        <li key={finding.message}>{finding.message}</li>
                      ))}
                    </ul>
                  </>
                )}
                {draftCheck.unsafe && (
                  <div className="prompt-library-safety-notice" role="alert">
                    Remove keys, passwords, logins, emails and phone numbers before you save or send
                    this prompt. Use placeholders such as &lt;API_KEY&gt; or user@example.com.
                  </div>
                )}
              </>
            )}
          </div>
          <p className="prompt-library-own-limits">
            These checks catch keys, passwords, logins, emails, phone numbers and attack requests.
            They cannot spot every name or private detail.
          </p>
          <div className="prompt-library-summary">
            <span className="lbl">
              {libraryCheck.count
                ? `${libraryCheck.count} saved · covers ${typeLabels.join(', ') || 'no recognised types'}`
                : 'Nothing saved yet'}
            </span>
            {!libraryCheck.enough && (
              <p>Save at least two prompts, for example a bug report and a code review.</p>
            )}
          </div>
          {saved.length > 0 && (
            <div className="prompt-library-saved" aria-label="Saved locally" aria-live="polite">
              <span className="lbl">Saved locally</span>
              {saved.map((item) => (
                <span className="tag" key={item.title}>
                  {item.title}
                  {needsWork.has(item.title) && (
                    <span className="prompt-library-needs-work">Needs work</span>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <section
      className="pn prompt-library"
      aria-label={`${projectName || 'My project'} Prompt Library`}
    >
      <div className="ph">
        <h2 className="h2">Prompt Library</h2>
        <div className="prompt-library-mode-toggle" role="group" aria-label="Prompt Library mode">
          <button
            type="button"
            className={`bt sm${mode === 'own' ? ' pr' : ''}`}
            aria-pressed={mode === 'own'}
            onClick={() => setMode('own')}
          >
            Own project
          </button>
          <button
            type="button"
            className={`bt sm${mode === 'practice' ? ' pr' : ''}`}
            aria-pressed={mode === 'practice'}
            onClick={() => setMode('practice')}
          >
            Practice cases
          </button>
        </div>
        {mode === 'own' && <span className="tag">Output: Prompt library</span>}
      </div>
      {mode === 'practice' ? practice : own}
    </section>
  );
};
