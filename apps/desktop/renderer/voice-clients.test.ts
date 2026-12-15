import { describe, expect, it } from 'vitest';
import { CLIENT_INTERVIEW_CASES } from './interview-cases.js';
import {
  clientReference,
  firstClientIndex,
  hasClientInterview,
  VOICE_CLIENTS,
} from './voice-clients.js';

const marcus = VOICE_CLIENTS.find(({ turnaround }) => turnaround)!;

describe('voice clients', () => {
  it('are new people, each with six facts and a question for every one', () => {
    const known = CLIENT_INTERVIEW_CASES.map(({ client }) => client.name);
    for (const client of VOICE_CLIENTS) {
      expect(known).not.toContain(client.name);
      expect(client.facts).toHaveLength(6);
      expect(new Set(client.facts.map(({ id }) => id)).size).toBe(6);
      for (const fact of client.facts) {
        expect(fact.question).toMatch(/\?$/);
        // What the learner sees first must not give a fact away.
        expect(`${client.card} ${client.opening}`).not.toContain(fact.text);
      }
    }
  });

  it('brings up the change of mind once, at the set question', () => {
    const { after, says } = marcus.turnaround!;
    expect(clientReference(marcus, after - 1, false)).not.toContain(says);
    expect(clientReference(marcus, after, false)).toContain('RIGHT NOW');
    const later = clientReference(marcus, after + 1, false);
    expect(later).toContain('He has already said');
    expect(later).not.toContain('RIGHT NOW');
  });

  it('does not blame the learner for a change of mind that never came up', () => {
    const { after, says } = marcus.turnaround!;
    expect(clientReference(marcus, after - 1, true)).toContain('leave that fact out');
    expect(clientReference(marcus, after, true)).toContain(
      `changed his mind during the interview and said: "${says}"`,
    );
  });

  it('is offered only where the lesson is about finding out what to build', () => {
    const offered = [
      [4, 1],
      [4, 4],
      [5, 1],
    ].map(([week, day]) => hasClientInterview({ week: week!, day: day! }));
    expect(offered).toEqual([true, true, true]);
    for (const [week, day] of [
      [1, 1],
      [4, 5],
      [5, 2],
    ])
      expect(hasClientInterview({ week: week!, day: day! })).toBe(false);
  });

  it('starts each lesson with another client, from easy to hard', () => {
    const lessons = [
      { week: 4, day: 1 },
      { week: 4, day: 2 },
      { week: 4, day: 3 },
      { week: 4, day: 4 },
      { week: 5, day: 1 },
    ];
    const first = lessons.map((lesson) => VOICE_CLIENTS[firstClientIndex(lesson)]!.name);
    expect(first).toEqual(['Dan', 'Ravi', 'Victor', 'Yusuf', 'Marcus']);
    const order = ['Easy', 'Medium', 'Hard'];
    const levels = VOICE_CLIENTS.map(({ level }) => order.indexOf(level));
    expect(levels).toEqual([...levels].sort());
  });
});
