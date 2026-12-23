import { useState } from 'react';
import {
  caseBest,
  caseStats,
  drawCase,
  highestOpenTier,
  isRetry,
  TIER_NAMES,
  tierOpen,
  type CaseRecord,
  type CaseTier,
  type LabCase,
} from './lab-engine.js';
import { PASS_MARK } from '@learn-to-vibe-code/shared';
import { InlineMarkdown } from './InlineMarkdown.js';
import './lab-case-bar.css';

const TIERS: readonly CaseTier[] = [1, 2, 3];

/**
 * The case in play above a lab's workspace: its brief, the three levels (a level opens when the
 * level below is passed), a new case at any open level, the learner's case record, and the
 * twist once it lands. Starting a new case clears the work on this one (its score stays in the
 * record), so it asks first when there is work.
 */
export const LabCaseBar = <C extends LabCase>({
  cases,
  current,
  log,
  twisted,
  hasWork,
  onStart,
}: {
  cases: readonly C[];
  current: C;
  log: readonly CaseRecord[];
  twisted: boolean;
  hasWork: boolean;
  onStart: (next: C) => void;
}) => {
  const [pending, setPending] = useState<C | null>(null);
  const stats = caseStats(log);
  const best = caseBest(log, current.id);
  const request = (tier: CaseTier) => {
    const next = drawCase(cases, tier, log, current.id);
    if (!next) return;
    if (hasWork) setPending(next);
    else onStart(next);
  };
  const atTier = (tier: CaseTier) => cases.filter((item) => item.tier === tier);

  return (
    <section className="case-bar" aria-label="Case">
      <div className="case-bar-row">
        <div className="case-bar-title">
          <span className={`tag case-tier t${current.tier}`}>{TIER_NAMES[current.tier]}</span>
          <strong>{current.title}</strong>
          {best !== null && (
            <span className={`tag${best >= PASS_MARK ? ' ok' : ''}`}>Verdict {best}</span>
          )}
        </div>
        <div className="case-bar-levels" role="group" aria-label="Levels">
          {TIERS.filter((tier) => atTier(tier).length).map((tier) => {
            const open = tierOpen(log, tier);
            return (
              <button
                key={tier}
                type="button"
                className={`case-level${tier === current.tier ? ' on' : ''}`}
                disabled={!open}
                title={
                  open
                    ? `Start a new ${TIER_NAMES[tier]} case`
                    : `Pass a ${TIER_NAMES[(tier - 1) as CaseTier]} case to open it`
                }
                onClick={() => request(tier)}
              >
                {open ? '' : '🔒 '}
                {TIER_NAMES[tier]}
              </button>
            );
          })}
          <button type="button" className="bt sm pr" onClick={() => request(current.tier)}>
            New case
          </button>
        </div>
      </div>
      <p className="case-bar-brief">
        <InlineMarkdown text={current.brief} />
      </p>
      {twisted && current.twist && (
        <p className="case-twist" role="status">
          <span className="tag ac">Twist</span>{' '}
          <span>
            <InlineMarkdown text={current.twist} />
          </span>
        </p>
      )}
      <p className="case-bar-record mu sm">
        {stats.played === 0
          ? `${cases.length} cases in this lab across ${new Set(cases.map((c) => c.tier)).size} levels. Each new case is one you have not done, until you have done them all.`
          : `${stats.solved} of ${cases.length} cases solved${stats.best !== null ? ` · best ${stats.best}` : ''} · highest level open: ${TIER_NAMES[highestOpenTier(log)]}`}
      </p>
      {pending && (
        <div className="case-confirm" role="alertdialog" aria-label="Start a new case?">
          <span className="sm">
            Start “{pending.title}”? Your work on this case is cleared; its scores stay in your
            record.
            {isRetry(cases, log, pending) &&
              ' You have done every case at this level, so this is a retry: your new score counts.'}
          </span>
          <button
            type="button"
            className="bt sm pr"
            onClick={() => {
              onStart(pending);
              setPending(null);
            }}
          >
            Start it
          </button>
          <button type="button" className="bt sm" onClick={() => setPending(null)}>
            Keep working
          </button>
        </div>
      )}
    </section>
  );
};
