import { describe, expect, it } from 'vitest';
import { stageState, stagesReady, type OwnFlow } from './own-flows.js';
import {
  TUTOR_START_PROMPT,
  clientFlow,
  clientResult,
  interviewScoreLine,
  noteItems,
  reviewFlow,
  reviewResult,
  summaryFlow,
  summaryResult,
  tutorFlow,
  keepInterviewNotes,
  tutorResult,
  untracedFacts,
  type ChatMessage,
} from './review-own-flows.js';

const fakeKey = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');

const state = (flow: OwnFlow, id: string) => {
  const found = flow.checks.find((check) => check.id === id);
  if (!found) throw new Error(`no check ${id}`);
  return found.state;
};
const hint = (flow: OwnFlow, id: string) => flow.checks.find((check) => check.id === id)!.hint;
const allOk = (flow: OwnFlow) =>
  flow.checks.filter((check) => check.state !== 'ok').map((check) => check.id);

const user = (content: string): ChatMessage => ({ role: 'user', content });
const ai = (content: string): ChatMessage => ({ role: 'assistant', content });

const scored = JSON.stringify({
  status: 'scored',
  score: { overallScore: 84, verdict: 'pass', nextAction: 'Start the client interview.' },
});

describe('Tutor interview flow', () => {
  const goodSession = {
    goal: 'Goal: clarify who the main user is and the problem. It is a plant watering reminder. It is for busy adults with a few houseplants. It must not need location data.',
    corrections:
      'Removed “phone reminders” from facts: I never said it.\nRelabelled “more than five plants” as wrong because I only said a few.',
    reflect:
      'It uncovered that I had not decided how to measure success. I said unknown instead of guessing. Not yet ready for a solution: reminder timing is still open.',
  };
  const goodChat = [
    user(TUTOR_START_PROMPT),
    ai('Who is the main user of this app?'),
    user('Busy adults who keep a few houseplants at home.'),
    ai('How will you know the product is helping?'),
    user('Unknown for now, I have not decided on a measure.'),
    ai(
      'Summary. Confirmed facts: busy adults. Assumptions: fewer dead plants. Open questions: timing?',
    ),
  ];

  it('is all to do when nothing is written', () => {
    const flow = tutorFlow({}, []);
    expect(flow.stages.map((stage) => stage.id)).toEqual([
      'goal',
      'interview',
      'correct',
      'reflect',
    ]);
    expect(flow.checks.every((check) => check.state === 'todo')).toBe(true);
    expect(stagesReady(flow)).toBe(0);
  });

  it('is all met for a good interview', () => {
    const flow = tutorFlow(goodSession, goodChat);
    expect(allOk(flow)).toEqual([]);
    expect(stagesReady(flow)).toBe(4);
  });

  it('ignores the automatic first message and asks for two answers and an honest unknown', () => {
    const flow = tutorFlow({}, [
      user(TUTOR_START_PROMPT),
      ai('Who is it for?'),
      user('Busy adults with a few houseplants.'),
    ]);
    expect(state(flow, 'interview-answers')).toBe('warn');
    const two = tutorFlow({}, [
      ...goodChat.slice(0, 4),
      user('People would water plants more often.'),
    ]);
    expect(state(two, 'interview-unknown')).toBe('warn');
    expect(state(two, 'interview-summary')).toBe('warn');
  });

  it('flags vague answers but not an honest unknown', () => {
    const flow = tutorFlow({}, [
      ai('Who uses it?'),
      user('Maybe everyone, stuff like that.'),
      user('Unknown, not decided.'),
    ]);
    expect(state(flow, 'interview-clear')).toBe('warn');
    expect(hint(flow, 'interview-clear')).toContain('vague');
    const honest = tutorFlow({}, [ai('Who uses it?'), user('Unknown, not decided.')]);
    expect(state(honest, 'interview-clear')).toBe('ok');
  });

  it('notices the Tutor asking two questions at once, but not in its summary', () => {
    const flow = tutorFlow({}, [
      ai('Who is it for? And what do they need?'),
      user('Busy adults with houseplants at home.'),
    ]);
    expect(state(flow, 'interview-one')).toBe('warn');
    const summary = tutorFlow({}, [
      ai('Summary. Open questions: timing? device?'),
      user('Thanks, that is right.'),
    ]);
    expect(state(summary, 'interview-one')).toBe('ok');
  });

  it('wants a reason for each correction and a ready decision', () => {
    const flow = tutorFlow(
      { corrections: 'Removed phone reminders.', reflect: 'It was useful.' },
      [],
    );
    expect(state(flow, 'correct-change')).toBe('ok');
    expect(state(flow, 'correct-why')).toBe('warn');
    expect(state(flow, 'reflect-uncovered')).toBe('warn');
    expect(state(flow, 'reflect-ready')).toBe('warn');
  });

  it('keeps the goal short and asks for facts', () => {
    const long = tutorFlow({ goal: `Goal: clarify the user. ${'word '.repeat(130)}` }, []);
    expect(state(long, 'goal-need')).toBe('warn');
    const thin = tutorFlow({ goal: 'A plant app.' }, []);
    expect(state(thin, 'goal-named')).toBe('warn');
    expect(state(thin, 'goal-context')).toBe('warn');
  });

  it('warns about keys in answers and notes', () => {
    const flow = tutorFlow({ goal: `Goal: clarify. Key ${fakeKey}` }, [
      user(`My key is ${fakeKey}`),
    ]);
    expect(state(flow, 'goal-safe')).toBe('warn');
    expect(state(flow, 'interview-safe')).toBe('warn');
    expect(hint(flow, 'goal-safe')).not.toContain(fakeKey);
  });

  it('exports the score and the notes', () => {
    const result = tutorResult({ ...goodSession, scoreResponse: scored });
    expect(result).toMatch(
      /^Interview score: 84\/100 \(pass\)\.\nNext action: Start the client interview\./,
    );
    expect(result).toContain('Goal and context:\nGoal: clarify');
    expect(result).toContain('Corrections to the summary:\nRemoved');
    expect(result).toContain('Reflection:\nIt uncovered');
    expect(tutorResult({})).toBe('');
  });

  it('keeps the notes in the result when the interview score saves its own line', () => {
    const saved: [string, string][] = [];
    const save = keepInterviewNotes(tutorResult, goodSession, (_tool: string, field, value) => {
      saved.push([field, value]);
    });
    save('tutor-interview', 'scoreResponse', scored);
    save('tutor-interview', 'scoreSubmission', 'submission');
    save('tutor-interview', 'result', 'Interview score: 84/100 (pass).');
    expect(saved.map(([field]) => field)).toEqual(['scoreResponse', 'scoreSubmission', 'result']);
    expect(saved[0]![1]).toBe(scored);
    expect(saved[2]![1]).toBe(tutorResult({ ...goodSession, scoreResponse: scored }));
    expect(saved[2]![1]).toContain('Reflection:\nIt uncovered');
  });
});

describe('interview score line', () => {
  it('matches the scoring text, and survives bad data', () => {
    expect(interviewScoreLine(scored)).toBe(
      'Interview score: 84/100 (pass).\nNext action: Start the client interview.',
    );
    expect(interviewScoreLine(JSON.stringify({ status: 'pending', reason: 'x' }))).toBe(
      'Interview score pending.',
    );
    expect(interviewScoreLine('{bad')).toBe('');
    expect(interviewScoreLine('null')).toBe('');
    expect(interviewScoreLine(undefined)).toBe('');
  });
});

describe('client interview flow', () => {
  const goodSession = {
    profile:
      'Sam runs a small bakery stall at the weekend market. Orders arrive by text and some get lost. Sam wants fewer missed orders and has no budget for staff.',
    plan: 'What happens to an order after it arrives?\nWhen did an order last get lost?\nWho else handles orders?',
    learned:
      'Facts:\n- Orders arrive by text and some get lost.\nAssumptions:\n- A simple order list would help.\nOpen questions:\n- How many orders a week?\nChange: add an order list story to the PRD.',
  };
  const goodChat = [
    user('What happens to an order after it arrives?'),
    ai('Orders arrive by text and I write them in a notebook. Some texts get lost.'),
    user('When did a text order last get lost?'),
    ai('Last Saturday, two orders were missed.'),
    user('Who else reads the orders?'),
    ai('Only me.'),
  ];

  it('is to do and closed until the Tutor interview passes', () => {
    const flow = clientFlow({}, [], false);
    expect(state(flow, 'profile-open')).toBe('todo');
    expect(stageState(flow.checks, 'profile')).toBe('todo');
  });

  it('is all met for a good interview', () => {
    expect(allOk(clientFlow(goodSession, goodChat, true))).toEqual([]);
  });

  it('checks the question plan', () => {
    const flow = clientFlow({ plan: 'Should we add an app? And what about reminders?' }, [], true);
    expect(state(flow, 'plan-three')).toBe('warn');
    expect(state(flow, 'plan-open')).toBe('warn');
    expect(hint(flow, 'plan-open')).toMatch(/solution|Two questions/);
    expect(state(clientFlow({ plan: 'Notes without questions' }, [], true), 'plan-open')).toBe(
      'warn',
    );
  });

  it('checks the questions asked and wants a follow-up', () => {
    const leading = clientFlow({}, [user('You want a mobile app, right?'), ai('Maybe.')], true);
    expect(state(leading, 'interview-asked')).toBe('warn');
    expect(state(leading, 'interview-clean')).toBe('warn');
    const noFollow = clientFlow(
      {},
      [user('What do you sell?'), ai('Cakes and bread.'), user('What is your budget?')],
      true,
    );
    expect(state(noFollow, 'interview-follow')).toBe('warn');
  });

  it('wants facts traced to what the client said', () => {
    const flow = clientFlow(
      {
        learned:
          'Facts:\n- Customers want delivery drones tomorrow.\nAssumptions: none\nOpen questions: budget',
      },
      goodChat,
      true,
    );
    expect(state(flow, 'learned-traced')).toBe('warn');
    expect(hint(flow, 'learned-traced')).toContain('delivery drones');
  });

  it('exports the score and the notes', () => {
    const result = clientResult({ ...goodSession, scoreResponse: scored });
    expect(result.startsWith('Interview score: 84/100')).toBe(true);
    expect(result).toContain('Client profile:\nSam runs');
    expect(result).toContain('Question plan:\nWhat happens');
    expect(result).toContain('What I learned:\nFacts:');
  });
});

describe('untraced facts', () => {
  it('traces fact lines only, not assumptions or open questions', () => {
    const said = ['Busy adults keep a few houseplants and forget watering.'];
    const note =
      'Confirmed facts:\n- Busy adults forget watering houseplants.\n- Users want drone delivery service.\nAssumptions:\n- Users want weekly email reports.\nOpen questions:\n- Which device works offline?';
    expect(untracedFacts(note, said)).toEqual(['Users want drone delivery service.']);
  });

  it('traces the text after a fact label on the same line', () => {
    expect(untracedFacts('Facts: users want drone delivery service', ['plants'])).toEqual([
      'users want drone delivery service',
    ]);
  });
});

describe('final spec summary flow', () => {
  const said = [
    'Busy adults keep a few houseplants and forget watering.',
    'Orders arrive by text and get lost.',
  ];
  const summary =
    'Confirmed decisions:\n- Busy adults forget watering houseplants.\n- Text orders arrive and get lost.\nOpen questions:\n- Reminder timing?';
  const compare =
    'The AI says “daily reminders”: I keep mine, nobody said daily, so it was invented.\nThe AI merged the two users: I keep both because they are separate.';

  it('is closed until the client interview passes', () => {
    const flow = summaryFlow(
      {},
      { summary: '', projectName: '', said: [], aiSummary: false, clientPassed: false },
    );
    expect(state(flow, 'summary-open')).toBe('todo');
    expect(flow.checks.every((check) => check.state === 'todo')).toBe(true);
  });

  it('is all met for a good summary and comparison', () => {
    const flow = summaryFlow(
      { compare },
      { summary, projectName: 'Plant Pal', said, aiSummary: true, clientPassed: true },
    );
    expect(allOk(flow)).toEqual([]);
  });

  it('wants sections, traced facts, two decided differences and an invention check', () => {
    const flow = summaryFlow(
      { compare: 'The AI wording is different.' },
      {
        summary: 'Users want drone delivery service.',
        projectName: 'P',
        said,
        aiSummary: true,
        clientPassed: true,
      },
    );
    expect(state(flow, 'summary-sections')).toBe('warn');
    expect(state(flow, 'summary-traced')).toBe('warn');
    expect(state(flow, 'compare-two')).toBe('warn');
    expect(state(flow, 'compare-decided')).toBe('warn');
    expect(state(flow, 'compare-invented')).toBe('warn');
  });

  it('exports the summary then the comparison', () => {
    expect(summaryResult(summary, compare)).toBe(
      `${summary}\n\nCompared with the AI summary:\n${compare}`,
    );
    expect(summaryResult(summary, '')).toBe(summary);
  });
});

describe('Spec Pack review flow', () => {
  const done = { missing: [], hasReview: true, hasSummary: true, readyToPass: true, passed: true };
  const session = {
    trace:
      'PRD goal “log a watering” → story step 2 → wireframe Today screen → MVP feature list row 1 → data field watered_at → architecture component Storage. The chain holds, but the wireframe is missing the undo button the story needs.',
    decisions:
      '1. Gap: story step 4 saves drafts but the MVP list marks drafts Later. Revise: move drafts into MVP because the flow needs them.\n2. Contradiction: PRD §Non-goals excludes sharing but wireframe 3 shows Share. Accept: remove the button since sharing is out of scope.\n3. Risk: data model has no timestamps for stories. Reject: the MVP does not sort by time yet.',
  };

  it('is all met for a complete review', () => {
    expect(allOk(reviewFlow(session, done))).toEqual([]);
  });

  it('lists the outputs still empty', () => {
    const flow = reviewFlow({}, { ...done, missing: ['PRD', 'Wireframes'] });
    expect(state(flow, 'outputs-all')).toBe('warn');
    expect(hint(flow, 'outputs-all')).toBe('Still empty: PRD, Wireframes.');
    expect(state(reviewFlow({}, { ...done, missing: Array(8).fill('x') }), 'outputs-all')).toBe(
      'todo',
    );
  });

  it('wants a trace through four artifacts and a verdict on it', () => {
    const flow = reviewFlow({ trace: 'PRD goal to the story.' }, done);
    expect(state(flow, 'trace-links')).toBe('warn');
    expect(state(flow, 'trace-verdict')).toBe('warn');
  });

  it('wants three decided, reasoned, cited findings with a gap', () => {
    const flow = reviewFlow({ decisions: 'Accept it.\nReject.' }, done);
    expect(state(flow, 'decide-three')).toBe('warn');
    expect(hint(flow, 'decide-three')).toContain('decided 2');
    expect(state(flow, 'decide-reason')).toBe('warn');
    expect(state(flow, 'decide-cited')).toBe('warn');
    expect(state(flow, 'decide-gap')).toBe('warn');
  });

  it('mirrors the existing finish gate, without adding to it', () => {
    const flow = reviewFlow(session, {
      ...done,
      hasSummary: false,
      readyToPass: false,
      passed: false,
    });
    expect(state(flow, 'finish-summary')).toBe('todo');
    expect(state(flow, 'finish-saved')).toBe('todo');
    expect(state(flow, 'finish-passed')).toBe('todo');
  });

  it('exports the trace and the decisions', () => {
    expect(reviewResult(session)).toBe(
      `Goal traced through the Spec Pack:\n${session.trace}\n\nReview findings and decisions:\n${session.decisions}`,
    );
    expect(reviewResult({})).toBe('');
  });
});

describe('note items', () => {
  it('drops blanks, headings and labels, and bullets', () => {
    expect(noteItems('# Title\nFacts:\n- one thing\n\n2) two things')).toEqual([
      'one thing',
      'two things',
    ]);
  });
});
