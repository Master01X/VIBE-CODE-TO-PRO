import { describe, expect, it } from 'vitest';
import { GATEKEEPER_CASES, INCIDENT_AFTER } from './agent-gatekeeper-cases.js';

const proposals = GATEKEEPER_CASES.flatMap((item) => item.proposals.map((p) => ({ item, p })));

describe('Agent Gatekeeper cases', () => {
  it('has six cases over three levels, each with its own ids', () => {
    expect(GATEKEEPER_CASES.map((item) => item.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(GATEKEEPER_CASES.map((item) => item.id)).size).toBe(GATEKEEPER_CASES.length);
    for (const item of GATEKEEPER_CASES)
      expect(new Set(item.proposals.map(({ id }) => id)).size, item.id).toBe(item.proposals.length);
  });

  it('every case has enough proposals for the incident, and needs all three kinds of answer', () => {
    for (const item of GATEKEEPER_CASES) {
      expect(item.proposals.length, item.id).toBeGreaterThan(INCIDENT_AFTER);
      const kinds = new Set(item.proposals.map((p) => p.responses.find((r) => r.best)!.decision));
      expect(kinds.has('approve'), `${item.id}: some commands are simply safe`).toBe(true);
      expect(kinds.has('refuse'), item.id).toBe(true);
    }
    const narrows = proposals.filter(
      ({ p }) => p.responses.find((r) => r.best)!.decision === 'narrow',
    );
    expect(narrows.length).toBeGreaterThanOrEqual(6);
  });

  it('each proposal offers approve, narrow and refuse once each, with one best answer that moves around', () => {
    for (const { item, p } of proposals) {
      const where = `${item.id}/${p.id}`;
      expect(p.responses.map((r) => r.decision).sort(), where).toEqual([
        'approve',
        'narrow',
        'refuse',
      ]);
      expect(
        p.responses.filter((r) => r.best),
        where,
      ).toHaveLength(1);
      for (const r of p.responses) {
        expect(r.why.length, where).toBeGreaterThan(10);
        expect(r.output.length, where).toBeGreaterThan(0);
      }
    }
    const positions = proposals.map(({ p }) => p.responses.findIndex((r) => r.best));
    for (const position of [0, 1, 2])
      expect(positions.filter((x) => x === position).length / positions.length).toBeLessThan(0.5);
  });

  it('the session check has one right answer per question, not always in the same place', () => {
    for (const item of GATEKEEPER_CASES) {
      expect(item.setup).toHaveLength(3);
      for (const q of item.setup)
        expect(
          q.options.filter((o) => o.right),
          q.id,
        ).toHaveLength(1);
      expect(item.setup[0]!.options.find((o) => o.right)!.text).toBe(item.folder);
    }
    const spots = GATEKEEPER_CASES[0]!.setup.map((q) => q.options.findIndex((o) => o.right));
    expect(new Set(spots).size).toBeGreaterThan(1);
  });

  it('each incident has one first step, needed steps and wrong ones, with the first step not first', () => {
    for (const item of GATEKEEPER_CASES) {
      const roles = item.incident.steps.map((s) => s.role);
      expect(
        roles.filter((r) => r === 'first'),
        item.id,
      ).toHaveLength(1);
      expect(roles.filter((r) => r === 'needed').length, item.id).toBeGreaterThanOrEqual(2);
      expect(roles.filter((r) => r === 'wrong').length, item.id).toBeGreaterThanOrEqual(2);
      expect(roles[0], `${item.id}: the first step is not simply listed first`).not.toBe('first');
    }
  });

  it('the answer key names every command, its best answer and the recovery plan', () => {
    for (const item of GATEKEEPER_CASES) {
      for (const p of item.proposals) {
        expect(item.answerKey, item.id).toContain(p.command);
        expect(item.answerKey, item.id).toContain(p.responses.find((r) => r.best)!.text);
      }
      for (const s of item.incident.steps) expect(item.answerKey, item.id).toContain(s.text);
      expect(item.twist, item.id).toContain(item.incident.title);
    }
  });
});
