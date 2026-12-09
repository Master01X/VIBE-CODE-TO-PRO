import { useState } from 'react';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { OwnStageFlow } from './OwnStageFlow.js';
import { stagesReady, rulesFlow, RULES_FILE_STAGE } from './own-flows.js';
import { StartOver } from './practice-console.js';
import {
  RULES_CASES,
  RULE_SECTIONS,
  RULE_VERDICTS,
  missingSections,
  type RuleSection,
  type RuleVerdict,
  RULES_OWN_FIELDS,
  type RulesCase,
} from './rules-cases.js';
import {
  checkRulesFile,
  rulesSectionBody,
  rulesSectionHeading,
  setRulesSection,
  sectionsOf,
} from './rules-own-checks.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import './rules-file-editor.css';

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

export const rulesFileResult = (text: string): string => text;

export interface RulesFilePracticeProgress {
  readonly rulesRight: boolean;
  readonly rulesCount: number;
  readonly sectionsRight: boolean;
  readonly sectionsCount: number;
  readonly sectionsTotal: number;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const rulesFilePracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: RulesCase = RULES_CASES[0]!,
): RulesFilePracticeProgress => {
  const verdicts = readObject(next.practiceRules);
  const rulesCount = item.rules.filter((rule) => verdicts[rule.id] === rule.verdict).length;
  const rulesRight =
    next.practiceRulesChecked === 'true' &&
    item.rules.every((rule) => verdicts[rule.id] === rule.verdict);
  const missing = missingSections(item);
  const chosen = new Set(readArray(next.practiceSections));
  const sectionsCount = missing.filter((section) => chosen.has(section)).length;
  const sectionsRight =
    rulesRight &&
    next.practiceSectionsChecked === 'true' &&
    chosen.size === missing.length &&
    missing.every((section) => chosen.has(section));
  const twistIndex = Number.parseInt(next.practiceTwist ?? '', 10);
  const twistRight =
    sectionsRight &&
    next.practiceTwistChecked === 'true' &&
    Number.isInteger(twistIndex) &&
    twistIndex === item.twistAnswer;
  const attempts = Math.max(0, Number.parseInt(next.practiceAttempts ?? '', 10) || 0);
  const hintsUsed = readArray(next.practiceHints).length;
  const closed = caseClosed(readCaseLog(next), item.id);
  const summary = [
    `Practice case: ${item.title}`,
    `Rules judged: ${rulesCount}/${item.rules.length}${rulesRight ? ' (right)' : ''}`,
    `Sections found: ${sectionsCount}/${missing.length}${sectionsRight ? ' (right)' : ''}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    rulesRight,
    rulesCount,
    sectionsRight,
    sectionsCount,
    sectionsTotal: missing.length,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

interface RulesFileEditorProps {
  projectName: string;
  session: Record<string, string> | undefined;
  onChangeField: (field: string, value: string) => void;
}

export const RulesFileEditor = ({ projectName, session, onChangeField }: RulesFileEditorProps) => {
  const slots = useLabSlots();
  const mode = labModeOf({ keepFields: RULES_OWN_FIELDS }, session) ?? 'own';
  const [active, setActive] = useState<string>(RULE_SECTIONS[0]!.id);
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const item =
    RULES_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ??
    RULES_CASES[0]!;
  const verdicts = readObject(session?.practiceRules);
  const chosenSections = readArray(session?.practiceSections);
  const hints = readArray(session?.practiceHints);
  const progress = rulesFilePracticeProgress(session ?? {}, item);
  const rulesChecked = session?.practiceRulesChecked === 'true';
  const sectionsChecked = session?.practiceSectionsChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const rulesRevealed = rulesChecked && stepRevealed(session, 'rules');
  const sectionsRevealed = sectionsChecked && stepRevealed(session, 'sections');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', rulesFilePracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="rules-file-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="rules-file-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const chooseRule = (ruleId: string, verdict: RuleVerdict) =>
    savePractice({
      practiceRules: JSON.stringify({ ...verdicts, [ruleId]: verdict }),
      practiceRulesChecked: '',
      [CASE_FIELDS.twist]: '',
    });
  const checkRules = () =>
    savePractice({
      practiceRulesChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'rules'),
    });
  const chooseSection = (sectionId: RuleSection) => {
    const next = chosenSections.includes(sectionId)
      ? chosenSections.filter((id) => id !== sectionId)
      : [...chosenSections, sectionId];
    savePractice({
      practiceSections: JSON.stringify(next),
      practiceSectionsChecked: '',
      [CASE_FIELDS.twist]: '',
    });
  };
  const checkSections = () => {
    const missing = missingSections(item);
    const right =
      chosenSections.length === missing.length &&
      missing.every((section) => chosenSections.includes(section));
    savePractice({
      practiceSectionsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'sections'),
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
    <aside className="rules-file-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.rulesRight ? 'Rules judged' : 'Rules not judged yet'}</p>
        {progress.rulesRight && (
          <p>{progress.sectionsRight ? 'Sections found' : 'Sections not found yet'}</p>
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
              'practiceRules',
              'practiceRulesChecked',
              'practiceSections',
              'practiceSectionsChecked',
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

  const practice = (
    <div className={`rules-file-practice-layout${slots.side ? ' has-side-slot' : ''}`}>
      <div className="rules-file-practice-main">
        {progress.closed ? (
          <section className="rules-file-practice-debrief" aria-label="Case debrief">
            <h3>Case debrief</h3>
            {item.rules.map((rule) => {
              const learner = RULE_VERDICTS.find((verdict) => verdict.id === verdicts[rule.id]);
              const right = RULE_VERDICTS.find((verdict) => verdict.id === rule.verdict);
              return (
                <article className="rules-file-debrief-row" key={rule.id}>
                  <p>
                    <strong>{rule.text}</strong>
                  </p>
                  <p>Your verdict: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right verdict: {right?.label}. {rule.why}
                  </p>
                </article>
              );
            })}
            {missingSections(item).map((sectionId) => {
              const section = RULE_SECTIONS.find((candidate) => candidate.id === sectionId)!;
              return (
                <article className="rules-file-debrief-row" key={sectionId}>
                  <p>
                    <strong>{section.label}</strong>
                  </p>
                  <p>{item.suggestions[sectionId]}</p>
                </article>
              );
            })}
            <article className="rules-file-debrief-row">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="rules-file-practice-card" aria-label="Case card">
              <p>
                <strong>Project: {item.project}</strong>
              </p>
              <div>
                <strong>What is true about this project</strong>
                <ul>
                  {item.facts.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="rules-file-rules" aria-label="Judge each rule">
              <h3>1. Judge each rule</h3>
              {hint('rules')}
              {item.rules.map((rule) => {
                const learner = verdicts[rule.id];
                const rowRight = rulesChecked && learner === rule.verdict;
                const rowWrong = rulesChecked && learner !== rule.verdict;
                const revealRow = rowRight || rulesRevealed;
                return (
                  <article className="rules-file-rule-row" key={rule.id} aria-label={rule.text}>
                    <div className="rules-file-rule-head">
                      <strong>{rule.text}</strong>
                      {hint(rule.id)}
                    </div>
                    <div
                      className="rules-file-verdict-buttons"
                      role="group"
                      aria-label={`Verdict for ${rule.text}`}
                    >
                      {RULE_VERDICTS.map((verdict) => (
                        <button
                          type="button"
                          className={`bt sm${learner === verdict.id ? ' pr' : ''}`}
                          title={verdict.meaning}
                          aria-pressed={learner === verdict.id}
                          key={verdict.id}
                          onClick={() => chooseRule(rule.id, verdict.id)}
                        >
                          {verdict.label}
                        </button>
                      ))}
                    </div>
                    {rowWrong && <p className="rules-file-verdict wrong">Look again…</p>}
                    {revealRow && (
                      <p className="rules-file-practice-reason">
                        <strong>
                          {RULE_VERDICTS.find((verdict) => verdict.id === rule.verdict)?.label}
                        </strong>
                        . {rule.why}
                      </p>
                    )}
                  </article>
                );
              })}
              {progress.rulesRight ? (
                <span className="rules-file-verdict ok">✓ Rules judged</span>
              ) : (
                <button type="button" className="bt pr" onClick={checkRules}>
                  Check rules
                </button>
              )}
            </section>

            {progress.rulesRight && (
              <section className="rules-file-sections" aria-label="Find the missing sections">
                <h3>2. Find the missing sections</h3>
                <p>Which sections does the file still need?</p>
                {hint('sections')}
                <div
                  className="rules-file-section-buttons"
                  role="group"
                  aria-label="Missing sections"
                >
                  {RULE_SECTIONS.map((section) => (
                    <div className="rules-file-section-option" key={section.id}>
                      <button
                        type="button"
                        className={`bt sm${chosenSections.includes(section.id) ? ' pr' : ''}`}
                        title={section.meaning}
                        aria-pressed={chosenSections.includes(section.id)}
                        onClick={() => chooseSection(section.id)}
                      >
                        {section.label}
                      </button>
                      {hint(section.id)}
                    </div>
                  ))}
                </div>
                {sectionsChecked && !progress.sectionsRight && (
                  <p className="rules-file-verdict wrong">Look again…</p>
                )}
                {(progress.sectionsRight || sectionsRevealed) &&
                  missingSections(item).map((sectionId) => {
                    const section = RULE_SECTIONS.find((candidate) => candidate.id === sectionId)!;
                    return (
                      <p className="rules-file-practice-reason" key={sectionId}>
                        <strong>{section.label}</strong>: {item.suggestions[sectionId]}
                      </p>
                    );
                  })}
                {progress.sectionsRight ? (
                  <span className="rules-file-verdict ok">✓ Sections found</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkSections}>
                    Check sections
                  </button>
                )}
              </section>
            )}

            {progress.sectionsRight && (
              <section className="rules-file-practice-twist" aria-label="Twist">
                <h3>3. Twist</h3>
                <p>{item.twist}</p>
                <div
                  className="rules-file-twist-options"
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
                  <p className="rules-file-practice-reason">
                    <strong>{item.twistOptions[item.twistAnswer]}</strong>. {item.twistWhy}
                  </p>
                )}
                {progress.twistRight ? (
                  <p className="rules-file-case-status" role="status">
                    ✓ Case complete — <strong>File my verdict</strong>
                  </p>
                ) : (
                  <>
                    {twistChecked && <p className="rules-file-verdict wrong">Look again…</p>}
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

  const text = session?.text ?? '';
  const ownChecks = checkRulesFile(text);
  const flow = rulesFlow(text);
  const section = RULE_SECTIONS.find((item) => item.id === active);
  let ownEditor;
  if (section) {
    const heading = rulesSectionHeading(text, section.id);
    const covered = heading ? sectionsOf(heading) : [];
    const other = covered.find((id) => id !== section.id);
    const otherLabel = other
      ? RULE_SECTIONS.find((candidate) => candidate.id === other)?.label
      : undefined;
    ownEditor = (
      <>
        {heading ? (
          <p className="sm mu">Written under “{heading}” in your file.</p>
        ) : (
          <p className="sm mu">Typing here adds “## {section.label}” to the end of your file.</p>
        )}
        {otherLabel && <p className="sm mu">This heading also covers {otherLabel}.</p>}
        <textarea
          aria-label={`${section.label} rules`}
          className="in own-flow-area"
          placeholder={`Write your ${section.label.toLowerCase()} rules…`}
          value={rulesSectionBody(text, section.id)}
          onChange={(event) => {
            const next = setRulesSection(text, section.id, event.currentTarget.value);
            onChangeField('text', next);
            onChangeField('result', rulesFileResult(next));
          }}
        />
      </>
    );
  } else {
    ownEditor = (
      <>
        <textarea
          aria-label="Rules file contents"
          className="in own-flow-area"
          placeholder={
            '- Stack: React, Postgres, managed auth\n- Follow existing patterns in src/components\n- Never edit files outside the task\n- Run tests before saying done'
          }
          value={text}
          onChange={(event) => {
            const next = event.currentTarget.value;
            onChangeField('text', next);
            onChangeField('result', rulesFileResult(next));
          }}
        />
        <p className="sm mu">
          These checks look for the lesson&apos;s sections and for vague, one-off or unsafe rules.
          They cannot tell whether a rule is true for your project: ask the Guide.
        </p>
      </>
    );
  }

  const sheetLines = text.split('\n');
  const sheet = (
    <div>
      <div className="own-flow-sheet-title">
        <strong>Your rules file</strong>
      </div>
      {active !== RULES_FILE_STAGE &&
        RULE_SECTIONS.map((item) => (
          <button
            type="button"
            key={item.id}
            className={`own-flow-sheet-section${active === item.id ? ' on' : ''}`}
            aria-current={active === item.id ? 'true' : undefined}
            onClick={() => setActive(item.id)}
          >
            <span className="own-flow-sheet-h">{item.label}</span>
            <span className="own-flow-sheet-body">
              {rulesSectionBody(text, item.id) || 'Not written yet'}
            </span>
          </button>
        ))}
      <button
        type="button"
        className={`own-flow-sheet-section${active === RULES_FILE_STAGE ? ' on' : ''}`}
        aria-current={active === RULES_FILE_STAGE ? 'true' : undefined}
        onClick={() => setActive(RULES_FILE_STAGE)}
      >
        <span className="own-flow-sheet-h">Whole file</span>
      </button>
      {active !== RULES_FILE_STAGE ? null : !text.trim() ? (
        <p className="own-flow-sheet-empty">Nothing written yet</p>
      ) : (
        <pre className="own-flow-sheet-body" aria-label="Rules file with line numbers">
          {sheetLines.map((line, index) => {
            const lineNumber = index + 1;
            const finding = ownChecks.flagged.find((item) => item.line === lineNumber);
            return (
              <span
                key={`${lineNumber}-${line}`}
                title={finding ? `Line ${lineNumber}: ${finding.message}` : undefined}
              >
                {finding ? '! ' : '  '}
                {lineNumber}: {line}
                {'\n'}
              </span>
            );
          })}
        </pre>
      )}
    </div>
  );

  const own = (
    <div className="pb">
      {ownChecks.unsafe && (
        <p className="rules-file-safety-notice" role="alert">
          Remove keys, passwords, logins, emails and phone numbers. A rules file is shared with
          every AI you use; use placeholders such as &lt;API_KEY&gt;.
        </p>
      )}
      <OwnStageFlow
        flow={flow}
        active={active}
        onSelect={setActive}
        railLabel="Rules file sections"
        checksLabel="Rules checks"
        editor={ownEditor}
        sheet={sheet}
      />
    </div>
  );

  return (
    <section
      className="pn rules-file-editor"
      aria-label={`${projectName || 'My project'} Rules File Editor`}
    >
      <div className="ph">
        <h2>Rules File Editor</h2>
        <div className="rules-file-mode-toggle" role="group" aria-label="Editor mode">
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
        {mode === 'own' && (
          <>
            <span className="tag">Output: Rules file</span>
            <span className="tag">{stagesReady(flow)} of 8 stages ready</span>
          </>
        )}
      </div>
      {mode === 'practice' ? practice : own}
    </section>
  );
};
