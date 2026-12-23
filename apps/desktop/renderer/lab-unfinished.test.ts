import { describe, expect, it } from 'vitest';
import { LOCKDOWN_CASES } from './account-lockdown-cases.js';
import { GATEKEEPER_CASES } from './agent-gatekeeper-cases.js';
import { ORGANIZER_CASES, settingsOf } from './app-organizer-cases.js';
import { BUG_HUNT_CASES } from './bug-hunt-cases.js';
import { CHECK_CASES } from './check-runner-cases.js';
import {
  appOrganizerUnfinished,
  checkRunnerUnfinished,
  drillUnfinished,
  gatekeeperUnfinished,
  lockdownUnfinished,
  assumptionUnfinished,
  dataApiUnfinished,
  debugUnfinished,
  gitUnfinished,
  hallucinationUnfinished,
  httpUnfinished,
  projectUnfinished,
  terminalUnfinished,
} from './lab-unfinished.js';

const all = (items: readonly { readonly id: string }[], value: unknown = 0) =>
  JSON.stringify(Object.fromEntries(items.map(({ id }) => [id, value])));

describe('what is left in a case', () => {
  it('Agent Gatekeeper: the session checks alone are not a finished case', () => {
    const item = GATEKEEPER_CASES[1]!;
    const checks = { labCase: item.id, setup: all(item.setup) };
    expect(gatekeeperUnfinished(checks)).toEqual(['6 agent commands', 'the recovery plan']);
    const answered = { ...checks, answers: all(item.proposals) };
    expect(gatekeeperUnfinished(answered)).toEqual(['the recovery plan']);
    expect(gatekeeperUnfinished({ ...answered, plan: '[1]' })).toEqual([]);
  });

  it('Account Lockdown: each account needs its urgency, fix and consequence', () => {
    const item = LOCKDOWN_CASES[0]!;
    const rated = { urgency: 'now', fix: 0, note: 'Read my mail' };
    const session = { labCase: item.id, ratings: all(item.items, rated), plan: '[0]' };
    expect(lockdownUnfinished(session)).toEqual([]);
    expect(
      lockdownUnfinished({ ...session, ratings: all(item.items, { ...rated, note: ' ' }) })[0],
    ).toContain(`${item.items.length} accounts`);
    expect(lockdownUnfinished({ ...session, plan: '' })).toEqual(['the alert plan']);
  });

  it('Check Runner: findings, the agent’s changes and the request', () => {
    const item = CHECK_CASES[0]!;
    expect(checkRunnerUnfinished(undefined)).toEqual([
      '4 findings',
      '3 agent changes',
      'your request to the agent',
    ]);
    expect(
      checkRunnerUnfinished({
        labCase: item.id,
        fixes: all(item.findings),
        calls: all(item.changes),
        request: 'Redo it',
      }),
    ).toEqual([]);
  });

  it('App Organizer: every decision and the written answer', () => {
    const item = ORGANIZER_CASES[3]!;
    const session = {
      labCase: item.id,
      nav: all([item.nav]),
      homes: all(item.features),
      groups: all(settingsOf(item).slice(1)),
      labels: all(item.labels),
      steps: all(item.steps),
      reply: ' ',
    };
    expect(appOrganizerUnfinished(session)).toEqual(['1 setting to group', 'your written answer']);
    expect(
      appOrganizerUnfinished({ ...session, groups: all(settingsOf(item)), reply: 'Not a tab.' }),
    ).toEqual([]);
  });

  it('Bug Hunt and Code Reader: every round of the set', () => {
    const left = drillUnfinished(BUG_HUNT_CASES);
    const rounds = BUG_HUNT_CASES[0]!.snippets.flatMap((snippet) => snippet.rounds);
    const answers = rounds.map(({ id }) => ({ id }));
    expect(left(undefined)).toEqual([`${rounds.length} rounds`]);
    expect(left({ answers: '{' })).toEqual([`${rounds.length} rounds`]);
    expect(left({ answers: JSON.stringify(answers.slice(1)) })).toEqual(['1 round']);
    expect(left({ answers: JSON.stringify(answers) })).toEqual([]);
  });

  it('the older labs say what is left from the first visit, and keep earned missions', () => {
    expect(assumptionUnfinished(undefined)).toEqual([
      '2 parts of the reply to flag',
      'your rewritten request',
    ]);
    expect(hallucinationUnfinished(undefined)).toEqual(['2 lines to rule on']);
    expect(debugUnfinished(undefined)).toHaveLength(5);
    expect(projectUnfinished(undefined)[0]).toMatch(/^\d tickets$/);
    expect(dataApiUnfinished(undefined)[0]).toMatch(/^\d tasks$/);
    expect(terminalUnfinished(undefined)[0]).toMatch(/missions$/);
    expect(gitUnfinished(undefined)[0]).toMatch(/missions$/);
    expect(httpUnfinished(undefined)).toEqual(['6 missions']);
    // An empty log with earned missions: the old requests were dropped, not the work.
    expect(httpUnfinished({ log: '[]', missionsDone: '["list","one"]' })).toEqual(['4 missions']);
  });

  it('a cleared or unreadable session counts as nothing done', () => {
    const cleared = { setup: '', answers: '', plan: '', ratings: '{', fixes: '', calls: '' };
    expect(gatekeeperUnfinished(cleared)).toHaveLength(3);
    expect(lockdownUnfinished(cleared)).toHaveLength(2);
    expect(checkRunnerUnfinished(cleared)).toHaveLength(3);
  });
});
