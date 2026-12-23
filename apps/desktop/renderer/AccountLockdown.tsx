import { useMemo, useState } from 'react';
import {
  ALERT_AFTER_RATINGS,
  LOCKDOWN_CASES,
  URGENCY_LABELS,
  type AccountItem,
  type LockdownCase,
  type Urgency,
} from './account-lockdown-cases.js';
import { CASE_FIELDS, caseClosed, currentCase, readCaseLog } from './lab-engine.js';
import './account-lockdown.css';

interface Rating {
  readonly urgency?: Urgency | undefined;
  /** The index of the chosen fix. */
  readonly fix?: number | undefined;
  /** What someone could do with it, in the learner's words. */
  readonly note: string;
}

const URGENCIES: readonly Urgency[] = ['now', 'soon', 'fine'];
const PLAN_MAX = 4;
const ALERT = 'alert';

const readRatings = (raw: string | undefined): Record<string, Rating> => {
  try {
    const value: unknown = JSON.parse(raw ?? '{}');
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value as Record<string, Partial<Rating>>)
        .filter(([, rating]) => typeof rating === 'object' && rating !== null)
        .map(([id, rating]) => [
          id,
          {
            urgency: URGENCIES.includes(rating.urgency as Urgency) ? rating.urgency : undefined,
            fix: typeof rating.fix === 'number' ? rating.fix : undefined,
            note: typeof rating.note === 'string' ? rating.note : '',
          },
        ]),
    );
  } catch {
    return {};
  }
};

const readPlan = (raw: string | undefined, item: LockdownCase): number[] => {
  try {
    const value: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(value)
      ? value.filter(
          (index): index is number =>
            Number.isInteger(index) && index >= 0 && index < item.alert.steps.length,
        )
      : [];
  } catch {
    return [];
  }
};

/** The saved summary the Guide and the Scorer read. */
const summary = (
  item: LockdownCase,
  ratings: Readonly<Record<string, Rating>>,
  plan: readonly number[],
  twisted: boolean,
) =>
  [
    `Accounts of ${item.developer} (${item.project}):`,
    ...item.items.map((account) => {
      const rating = ratings[account.id];
      const fix = rating?.fix !== undefined ? account.fixes[rating.fix]?.text : undefined;
      return `- ${account.area}: ${account.title}. Urgency: ${rating?.urgency ? URGENCY_LABELS[rating.urgency] : 'not rated'}. Fix: ${fix ? `"${fix}"` : 'none chosen'}. What someone could do: ${rating?.note.trim() || 'not written'}.`;
    }),
    twisted
      ? `Alert: ${item.alert.title} Response plan, in order: ${
          plan.length
            ? plan.map((index, n) => `${n + 1}. ${item.alert.steps[index]!.text}`).join(' ')
            : 'none yet'
        }`
      : 'Alert: not arrived yet.',
  ].join('\n');

/**
 * Account Lockdown, a case file: a fictional developer's accounts and secrets. The learner rates
 * how urgent each one is (some are already fine), picks the fix that closes the risk and says what
 * someone could do with it. Once three are rated an alert lands (the twist), and they build the
 * response plan in order. After the verdict a debrief shows the right urgency, fix and plan.
 */
export const AccountLockdown = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(LOCKDOWN_CASES, session)!;
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const closed = caseClosed(readCaseLog(session), item.id);
  const ratings = useMemo(() => readRatings(session?.ratings), [session?.ratings]);
  const plan = useMemo(() => readPlan(session?.plan, item), [session?.plan, item]);
  const [selected, setSelected] = useState<string | null>(null);
  const account = item.items.find(({ id }) => id === selected) ?? null;
  const rated = item.items.filter(({ id }) => ratings[id]?.urgency).length;

  /** An account is done once it has its urgency, its fix and what someone could do with it. */
  const done = ({ id }: AccountItem) => {
    const rating = ratings[id];
    return Boolean(rating?.urgency && rating.fix !== undefined && rating.note.trim());
  };
  const nextAccount = item.items.find((entry) => !done(entry));

  const save = (next: { ratings?: Record<string, Rating>; plan?: number[] }) => {
    const nextRatings = next.ratings ?? ratings;
    const nextPlan = next.plan ?? plan;
    if (next.ratings) onChangeField('ratings', JSON.stringify(nextRatings));
    if (next.plan) onChangeField('plan', JSON.stringify(nextPlan));
    const lands =
      !twisted &&
      Object.values(nextRatings).filter((rating) => rating.urgency).length >= ALERT_AFTER_RATINGS;
    if (lands) onChangeField(CASE_FIELDS.twist, item.id);
    onChangeField('result', summary(item, nextRatings, nextPlan, twisted || lands));
  };

  const rate = (id: string, change: Partial<Rating>) => {
    if (closed) return;
    const old = ratings[id] ?? { note: '' };
    save({ ratings: { ...ratings, [id]: { ...old, ...change } } });
  };

  const togglePlan = (index: number) => {
    if (closed) return;
    if (plan.includes(index)) save({ plan: plan.filter((step) => step !== index) });
    else if (plan.length < PLAN_MAX) save({ plan: [...plan, index] });
  };

  const accountButton = (entry: AccountItem) => {
    const rating = ratings[entry.id];
    const result = closed ? (rating?.urgency === entry.urgency ? 'right' : 'wrong') : '';
    return (
      <li key={entry.id}>
        <button
          type="button"
          className={`lock-item${selected === entry.id ? ' on' : ''}${result ? ` ${result}` : ''}`}
          aria-pressed={selected === entry.id}
          onClick={() => setSelected(selected === entry.id ? null : entry.id)}
        >
          <span className="lock-area">{entry.area}</span>
          <span className="lock-title">{entry.title}</span>
          <span className="lock-marks">
            {rating?.urgency && (
              <span className={`lock-urgency ${rating.urgency}`}>
                {URGENCY_LABELS[rating.urgency]}
              </span>
            )}
            {rating?.fix !== undefined && <span className="lock-fixed">fix chosen</span>}
          </span>
        </button>
      </li>
    );
  };

  return (
    <section className="pn lock lab-fill" aria-label="Account Lockdown">
      <div className="ph">
        <span>Account Lockdown · {item.developer}</span>
        <span className="tag">
          {rated}/{item.items.length} rated
        </span>
      </div>
      <div className="lock-body">
        <div className="lock-list" aria-label="Accounts and secrets">
          <span className="lbl">
            {item.developer}’s accounts · {item.project}
          </span>
          {twisted && (
            <button
              type="button"
              className={`lock-alert${selected === ALERT ? ' on' : ''}`}
              aria-pressed={selected === ALERT}
              onClick={() => setSelected(selected === ALERT ? null : ALERT)}
            >
              <span className="lock-area">Alert</span>
              <span className="lock-title">{item.alert.title}</span>
              <span className="lock-marks">
                <span className="lock-fixed">
                  {plan.length} {plan.length === 1 ? 'step' : 'steps'} planned
                </span>
              </span>
            </button>
          )}
          <ol className="lock-items">{item.items.map(accountButton)}</ol>
        </div>

        <div className="lock-desk" aria-label="Security desk">
          {closed ? (
            <Debrief item={item} ratings={ratings} plan={plan} twisted={twisted} />
          ) : selected === ALERT && twisted ? (
            <>
              <span className="lbl">Alert · plan the response</span>
              <p className="lock-quote">{item.alert.title}</p>
              <p className="sm">{item.alert.detail}</p>
              <span className="lbl">Your plan, in order</span>
              {plan.length ? (
                <ol className="lock-plan" aria-label="Response plan">
                  {plan.map((index) => (
                    <li key={index}>
                      <span>{item.alert.steps[index]!.text}</span>
                      <button
                        type="button"
                        className="bt sm"
                        aria-label={`Remove step: ${item.alert.steps[index]!.text}`}
                        onClick={() => togglePlan(index)}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="sm mu">
                  Nothing planned yet. Click the steps below in the order you would do them.
                </p>
              )}
              {plan.length > 0 && nextAccount && (
                <button
                  type="button"
                  className="bt pr lock-next"
                  onClick={() => setSelected(nextAccount.id)}
                >
                  Back to the accounts
                </button>
              )}
              <span className="lbl">Possible steps · click to add ({PLAN_MAX} at most)</span>
              <div className="lock-options" role="group" aria-label="Possible steps">
                {item.alert.steps.map((alertStep, index) =>
                  plan.includes(index) ? null : (
                    <button
                      key={index}
                      type="button"
                      className="bt sm"
                      disabled={plan.length >= PLAN_MAX}
                      onClick={() => togglePlan(index)}
                    >
                      {alertStep.text}
                    </button>
                  ),
                )}
              </div>
            </>
          ) : account ? (
            <>
              <span className="lbl">{account.area}</span>
              <p className="lock-quote">{account.title}</p>
              <ul className="lock-facts">
                {account.facts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
              <span className="lbl">How urgent is it?</span>
              <div className="lock-options" role="group" aria-label="Urgency">
                {URGENCIES.map((urgency) => (
                  <button
                    key={urgency}
                    type="button"
                    className={`bt sm lock-pick ${urgency}`}
                    aria-pressed={ratings[account.id]?.urgency === urgency}
                    onClick={() => rate(account.id, { urgency })}
                  >
                    {URGENCY_LABELS[urgency]}
                  </button>
                ))}
              </div>
              <span className="lbl">Your fix</span>
              <div className="lock-options column" role="group" aria-label="Fix">
                {account.fixes.map((fix, index) => (
                  <button
                    key={fix.text}
                    type="button"
                    className="bt sm"
                    aria-pressed={ratings[account.id]?.fix === index}
                    onClick={() => rate(account.id, { fix: index })}
                  >
                    {fix.text}
                  </button>
                ))}
              </div>
              <label className="lbl" htmlFor={`lock-note-${account.id}`}>
                What could someone do with it?
              </label>
              <input
                id={`lock-note-${account.id}`}
                className="in"
                maxLength={300}
                value={ratings[account.id]?.note ?? ''}
                placeholder="e.g. reset my other passwords from it (or: nothing, it is fine)"
                onChange={(event) => rate(account.id, { note: event.currentTarget.value })}
              />
              {done(account) && (nextAccount || !plan.length) && (
                <button
                  type="button"
                  className="bt pr lock-next"
                  onClick={() => setSelected(nextAccount?.id ?? ALERT)}
                >
                  {nextAccount ? 'Next account' : 'Plan the response to the alert'}
                </button>
              )}
            </>
          ) : (
            <div className="lock-empty">
              <span className="lbl">Security desk</span>
              <p>
                Pick an account or secret from the list. Decide how urgent it is, choose the fix
                that really closes the risk, and say what someone could do with it.
              </p>
              <ul className="sm mu">
                <li>Some are already fine: leave those as they are.</li>
                <li>Deleting a secret is not the same as revoking or changing it.</li>
                <li>An alert will arrive once you are under way.</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

const Debrief = ({
  item,
  ratings,
  plan,
  twisted,
}: {
  item: LockdownCase;
  ratings: Readonly<Record<string, Rating>>;
  plan: readonly number[];
  twisted: boolean;
}) => {
  const urgencyRight = item.items.filter(
    ({ id, urgency }) => ratings[id]?.urgency === urgency,
  ).length;
  const fixRight = item.items.filter(
    ({ id, fixes }) => fixes[ratings[id]?.fix ?? -1]?.verdict === 'best',
  ).length;
  const steps = plan.map((index) => item.alert.steps[index]!);
  const needed = item.alert.steps.filter((s) => s.role !== 'wrong');
  const planned = needed.filter((s) => steps.includes(s)).length;
  const wrong = steps.filter((s) => s.role === 'wrong');
  return (
    <div className="lock-debrief" role="status">
      <span className="lbl">Case closed · debrief</span>
      <p>
        Urgency right on {urgencyRight} of {item.items.length}; the best fix on {fixRight} of{' '}
        {item.items.length}.
      </p>
      <ul>
        {item.items.map((account) => {
          const rating = ratings[account.id];
          const chosen = account.fixes[rating?.fix ?? -1];
          const best = account.fixes.find((fix) => fix.verdict === 'best')!;
          const ok = rating?.urgency === account.urgency && chosen?.verdict === 'best';
          return (
            <li key={account.id} className={ok ? 'hit' : 'miss'}>
              <strong>
                {ok ? '✓' : '✗'} {account.area}: {URGENCY_LABELS[account.urgency]}
              </strong>
              {rating?.urgency && rating.urgency !== account.urgency
                ? ` (you said ${URGENCY_LABELS[rating.urgency].toLowerCase()})`
                : ''}
              . {account.consequence} <span className="mu">Best fix: {best.text}.</span>
              {chosen && chosen.verdict !== 'best' && (
                <span className="mu">
                  {' '}
                  Your fix {chosen.verdict === 'harmful' ? 'makes it worse' : 'falls short'}:{' '}
                  {chosen.why}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <span className="lbl">The alert</span>
      {twisted ? (
        <p>
          Your plan had {planned} of the {needed.length} steps needed
          {steps[0]?.role === 'first' ? ', with the right first step' : ''}
          {wrong.length ? `, and ${wrong.length} wrong step(s)` : ''}. First:{' '}
          {item.alert.steps.find((s) => s.role === 'first')!.text}.{' '}
          {wrong.map((s) => `“${s.text}”: ${s.why}`).join(' ')}
        </p>
      ) : (
        <p className="mu">The alert never arrived: rate at least {ALERT_AFTER_RATINGS} items.</p>
      )}
      <p className="sm mu">
        Start a new case from the bar above. Every case is different, and a pass opens the next
        level.
      </p>
    </div>
  );
};
