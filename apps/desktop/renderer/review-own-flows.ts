import type { FlowCheck, FlowStage, FlowState, OwnFlow } from './own-flows.js';
import {
  checkClientQuestion,
  checkTutorAnswer,
  contentWords,
  traceSummary,
} from './interview-own-checks.js';
import { sensitiveReason } from './sensitive-text.js';

/**
 * The guided Own project flows of the Review and validation area (Week 5 Days 1 and 2): the
 * Tutor interview, the client interview, the final spec summary and the Spec Pack review. Each
 * is a rail of stages in the Idea to Spec style. The AI conversations themselves do not change
 * (AGENTS.md 2.2): a stage only reads what they saved. Everything here is local and pure: no AI
 * calls, and nothing here ever blocks saving or the existing pass gates.
 */

/** One saved chat message, as SpecPackAiConversation saves it. */
export interface ChatMessage {
  readonly role: 'user' | 'assistant';
  readonly content: string;
}

type Session = Readonly<Record<string, string | undefined>>;

const text = (session: Session, field: string): string => session[field]?.trim() ?? '';

const written = (stage: string, value: string, hint: string): FlowCheck => ({
  id: `${stage}-written`,
  stage,
  label: 'Written',
  state: value ? 'ok' : 'todo',
  hint,
});

const safe = (stage: string, values: readonly string[]): FlowCheck => {
  const reason = values.map((value) => sensitiveReason(value)).find(Boolean);
  return {
    id: `${stage}-safe`,
    stage,
    label: 'No keys or personal data',
    state: values.every((value) => !value.trim()) ? 'todo' : reason ? 'warn' : 'ok',
    hint: reason
      ? `This ${reason}. Remove it and use a placeholder or a made-up example.`
      : 'Write this stage first.',
  };
};

/** ok when met, todo while nothing is written, otherwise warn. */
const met = (value: string, ok: boolean): FlowState => (!value ? 'todo' : ok ? 'ok' : 'warn');

/** The content lines of a note: no blanks, headings or "Label:" lines, bullets removed. */
export const noteItems = (value: string): string[] =>
  value
    .split('\n')
    .map((line) => line.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim())
    .filter((line) => line && !line.startsWith('#') && !/^[^.?!]{1,40}:$/.test(line));

const excerpt = (value: string): string =>
  value.length > 60 ? `“${value.slice(0, 60)}…”` : `“${value}”`;

const sentences = (value: string): number =>
  value.split(/[.!?\n]+/).filter((part) => part.trim().split(/\s+/).length >= 3).length;

const words = (value: string): number => (value ? value.split(/\s+/).length : 0);

const UNKNOWN =
  /\b(unknown|don[’']t know|do not know|not sure yet|not decided|undecided|prefer not|no idea yet|haven[’']t decided|have not decided|tbd)\b/i;

/** The interview's open sections: lines under these are not facts, so they need no trace. */
const OPEN_SECTION = /\b(assum|open|question|unknown|unclear|risk|later|todo)/i;
const FACT_SECTION = /\b(fact|confirm|decision|decided|known|agreed)/i;

/**
 * The fact lines of a summary or note that nothing said in the interviews backs. A line under an
 * assumptions or open-questions heading is not a fact, so it is never flagged.
 */
export const untracedFacts = (note: string, said: readonly string[]): string[] => {
  let inOpen = false;
  const flagged: string[] = [];
  for (const raw of note.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const heading = line.startsWith('#') || /^[^.?!]{1,40}:/.test(line);
    if (heading) {
      if (OPEN_SECTION.test(line.split(':')[0]!)) inOpen = true;
      else if (FACT_SECTION.test(line.split(':')[0]!)) inOpen = false;
      // "Facts: the client sells cakes" keeps the text after the label as a line to trace.
      const rest = line.startsWith('#') ? '' : line.slice(line.indexOf(':') + 1).trim();
      if (!rest || inOpen) continue;
      if (traceSummary(rest, said)[0]?.status === 'not-found') flagged.push(rest);
      continue;
    }
    if (inOpen) continue;
    if (traceSummary(line, said)[0]?.status === 'not-found')
      flagged.push(line.replace(/^\s*([-*•]|\d+[.)])\s*/, ''));
  }
  return flagged;
};

/** The learner's own messages, without the chat's automatic first message. */
export const learnerTurns = (messages: readonly ChatMessage[], initialPrompt = ''): string[] => {
  const mine = messages.filter((m) => m.role === 'user').map((m) => m.content);
  return initialPrompt && mine[0]?.trim() === initialPrompt.trim() ? mine.slice(1) : mine;
};

const replies = (messages: readonly ChatMessage[]): string[] =>
  messages.filter((m) => m.role === 'assistant').map((m) => m.content);

interface SavedScore {
  readonly status?: string;
  readonly score?: { overallScore?: number; verdict?: string; nextAction?: string };
}

/** The interview score line, as the interview scoring writes it, from its saved response. */
export const interviewScoreLine = (raw: string | undefined): string => {
  if (!raw) return '';
  try {
    const parsed = JSON.parse(raw) as SavedScore;
    if (parsed?.status === 'scored' && parsed.score)
      return `Interview score: ${parsed.score.overallScore}/100 (${parsed.score.verdict}).\nNext action: ${parsed.score.nextAction}`;
    return parsed?.status ? 'Interview score pending.' : '';
  } catch {
    return '';
  }
};

const block = (title: string, value: string): string => (value ? `${title}:\n${value}` : '');

const joinBlocks = (blocks: readonly string[]): string => blocks.filter(Boolean).join('\n\n');

// ---------------------------------------------------------------- Part A: the Tutor interview

/** Fields the Tutor interview keeps as own-project work. */
export const TUTOR_OWN_FIELDS = [
  'conversation',
  'scoreResponse',
  'scoreSubmission',
  'result',
  'goal',
  'corrections',
  'reflect',
];

export const TUTOR_STAGES: readonly FlowStage[] = [
  {
    id: 'goal',
    label: 'Goal and context',
    question: 'What should the interview clarify, and what can you safely share?',
    help: 'One line on the goal (the problem, the user, the constraints or a rough MVP), then two or three safe facts.',
  },
  {
    id: 'interview',
    label: 'Interview',
    question: 'Answer the Tutor, one question at a time.',
    help: 'Answer with real detail, or say “unknown”. When you have enough, ask it to stop and summarize.',
  },
  {
    id: 'correct',
    label: 'Correct the summary',
    question: 'What in the Tutor’s summary did you change, remove or relabel, and why?',
    help: 'One line per correction, such as “Removed ‘phone reminders’: I never said it.”',
  },
  {
    id: 'reflect',
    label: 'Reflect',
    question: 'What did the interview uncover, and is the idea ready for a solution yet?',
    help: 'The missing context it found, where you stopped it inventing, and ready or not yet, with why.',
  },
];

export const TUTOR_FIELDS: Readonly<Record<string, string>> = {
  goal: 'goal',
  correct: 'corrections',
  reflect: 'reflect',
};

export const TUTOR_START_PROMPT =
  'Start by asking me one focused question about the problem this product should solve.';

export const tutorFlow = (session: Session, messages: readonly ChatMessage[]): OwnFlow => {
  const goal = text(session, 'goal');
  const corrections = text(session, 'corrections');
  const reflect = text(session, 'reflect');
  const answers = learnerTurns(messages, TUTOR_START_PROMPT);
  const asked = replies(messages);
  const honest = answers.filter((answer) => UNKNOWN.test(answer));
  const weak = answers
    .filter((answer) => !UNKNOWN.test(answer))
    .flatMap((answer) =>
      checkTutorAnswer(answer)
        .filter((flag) => flag.flag !== 'unsafe')
        .map((flag) => `${excerpt(answer)}: ${flag.reason}`),
    );
  // A summary turn lists open questions, so it may hold several question marks.
  const doubled = asked.filter(
    (reply) =>
      (reply.match(/\?/g) ?? []).length > 1 && !/\b(summary|assumption|open question)/i.test(reply),
  );
  const summarized = asked.some((reply) => /\bfacts?\b/i.test(reply) && /\bassum/i.test(reply));
  const interview = answers.length ? 'x' : '';

  const checks: FlowCheck[] = [
    written('goal', goal, 'Not written yet. Say what the interview should clarify.'),
    {
      id: 'goal-named',
      stage: 'goal',
      label: 'Says what to clarify',
      state: met(
        goal,
        /\b(goal|clarify|figure out|work out|understand|decide|find out|pin down)\b/i.test(goal),
      ),
      hint: 'Start with the goal: “Goal: clarify who the user is and the main problem.”',
    },
    {
      id: 'goal-context',
      stage: 'goal',
      label: 'Two or three safe facts',
      state: met(goal, sentences(goal) >= 3),
      hint: 'Add two or three facts the Tutor can build on, such as who it is for and one constraint.',
    },
    {
      id: 'goal-need',
      stage: 'goal',
      label: 'Need-to-know only',
      state: met(goal, words(goal) <= 120),
      hint: 'This is long. Keep only what helps clarify the user, problem, goal or constraints.',
    },
    safe('goal', [goal]),
    {
      id: 'interview-answers',
      stage: 'interview',
      label: 'At least two answers',
      state: answers.length >= 2 ? 'ok' : answers.length ? 'warn' : 'todo',
      hint: 'Answer at least two of the Tutor’s questions.',
    },
    {
      id: 'interview-unknown',
      stage: 'interview',
      label: 'An honest “unknown”',
      state: honest.length ? 'ok' : answers.length >= 2 ? 'warn' : 'todo',
      hint: 'When you do not know yet, say “unknown”. A guess becomes a fake fact in your spec.',
    },
    {
      id: 'interview-clear',
      stage: 'interview',
      label: 'Answers are concrete',
      state: met(interview, weak.length === 0),
      hint: weak[0] ?? 'Answer the Tutor first.',
    },
    {
      id: 'interview-one',
      stage: 'interview',
      label: 'One question per turn',
      state: !asked.length ? 'todo' : doubled.length ? 'warn' : 'ok',
      hint: 'The Tutor asked more than one question at once. Answer one, and ask it to keep to one question per turn.',
    },
    {
      id: 'interview-summary',
      stage: 'interview',
      label: 'A summary to review',
      state: summarized ? 'ok' : answers.length >= 2 ? 'warn' : 'todo',
      hint: 'When you have enough, ask the Tutor to stop and summarize: facts, assumptions and open questions.',
    },
    safe('interview', answers),
    written(
      'correct',
      corrections,
      'Not written yet. Make at least one correction to the summary.',
    ),
    {
      id: 'correct-change',
      stage: 'correct',
      label: 'At least one correction',
      state: met(
        corrections,
        /\b(remov|delet|chang|relabel|mov|wrong|correct|fix|replac|add|drop|split|merg)\w*/i.test(
          corrections,
        ),
      ),
      hint: 'Name what you changed, removed or relabelled. The summary is a draft, not an answer.',
    },
    {
      id: 'correct-why',
      stage: 'correct',
      label: 'Each correction says why',
      state: met(
        corrections,
        noteItems(corrections).every((item) =>
          /\b(because|since|never said|only said|i said|not said|didn[’']t say|did not say|wasn[’']t|was not|is a guess|assum)/i.test(
            item,
          ),
        ),
      ),
      hint: 'Say why for each one, such as “I never said it” or “I only said a few”.',
    },
    safe('correct', [corrections]),
    written('reflect', reflect, 'Not written yet. Three short answers are enough.'),
    {
      id: 'reflect-uncovered',
      stage: 'reflect',
      label: 'Names what it uncovered',
      state: met(
        reflect,
        /\b(missing|uncover|didn[’']t (know|think)|did not (know|think)|hadn[’']t|had not|forgot|realis|realiz|learn|gap|unclear)/i.test(
          reflect,
        ),
      ),
      hint: 'What missing context did the interview uncover?',
    },
    {
      id: 'reflect-ready',
      stage: 'reflect',
      label: 'Ready for a solution, or not yet',
      state: met(reflect, /\b(ready|not yet)\b/i.test(reflect)),
      hint: 'Is the summary ready for a solution proposal? Say “ready” or “not yet”, and why.',
    },
    safe('reflect', [reflect]),
  ];
  return { stages: TUTOR_STAGES, checks };
};

/** What the Tutor interview exports: the score, then the learner's notes. */
export const tutorResult = (session: Session): string =>
  joinBlocks([
    interviewScoreLine(session.scoreResponse),
    block('Goal and context', text(session, 'goal')),
    block('Corrections to the summary', text(session, 'corrections')),
    block('Reflection', text(session, 'reflect')),
  ]);

// ---------------------------------------------------------------- Part B: the client interview

export const CLIENT_OWN_FIELDS = [
  'conversation',
  'profile',
  'scoreResponse',
  'scoreSubmission',
  'result',
  'plan',
  'learned',
];

export const CLIENT_STAGES: readonly FlowStage[] = [
  {
    id: 'profile',
    label: 'Client profile',
    question: 'Who is your fictional client, and what do they know?',
    help: 'Their role and situation, their goals and limits, and the facts they can tell you. Made up, never a real person.',
  },
  {
    id: 'plan',
    label: 'Question plan',
    question: 'Which questions will you open with?',
    help: 'Three or more, one per line: open, one at a time, about their need, not your solution.',
  },
  {
    id: 'interview',
    label: 'Interview',
    question: 'Interview the client.',
    help: 'One question at a time. Follow up on what they just said before moving on.',
  },
  {
    id: 'learned',
    label: 'What you learned',
    question: 'What did you learn, and what changes in your spec?',
    help: 'Facts the client confirmed, your assumptions, the open questions, and the change it makes to your spec.',
  },
];

export const CLIENT_FIELDS: Readonly<Record<string, string>> = {
  profile: 'profile',
  plan: 'plan',
  learned: 'learned',
};

export const clientFlow = (
  session: Session,
  messages: readonly ChatMessage[],
  tutorPassed: boolean,
): OwnFlow => {
  const profile = text(session, 'profile');
  const plan = text(session, 'plan');
  const learned = text(session, 'learned');
  const planned = plan
    .split('\n')
    .map((line) => line.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim())
    .filter((line) => line.endsWith('?'));
  const planFlags = planned.flatMap((question) =>
    checkClientQuestion(question).map((flag) => `${excerpt(question)}: ${flag.reason}`),
  );
  const questions = learnerTurns(messages);
  const askedFlags = questions.flatMap((question) =>
    checkClientQuestion(question).map((flag) => `${excerpt(question)}: ${flag.reason}`),
  );
  // A follow-up builds on the client's last reply: it reuses at least one of its words.
  const followedUp = messages.some((message, index) => {
    if (message.role !== 'user' || index === 0) return false;
    const before = messages
      .slice(0, index)
      .reverse()
      .find((m) => m.role === 'assistant');
    if (!before) return false;
    const heard = new Set(contentWords(before.content));
    return contentWords(message.content).some((word) => heard.has(word));
  });
  const said = replies(messages);
  const untraced = untracedFacts(learned, said);
  const labels = [/\bfacts?\b|\bconfirmed\b/i, /\bassum/i, /\bopen\b|\bunknown\b|\bquestions?\b/i];
  const labelled = labels.filter((pattern) => pattern.test(learned)).length;
  const interview = questions.length ? 'x' : '';

  const checks: FlowCheck[] = [
    {
      id: 'profile-open',
      stage: 'profile',
      label: 'Tutor interview passed',
      state: tutorPassed ? 'ok' : 'todo',
      hint: 'Pass the Tutor interview first (its Debrief step). Then this interview opens.',
    },
    written('profile', profile, 'Not written yet. Describe a made-up client.'),
    {
      id: 'profile-who',
      stage: 'profile',
      label: 'Who they are and their situation',
      state: met(profile, words(profile) >= 12),
      hint: 'Say who they are, what they do, and the problem they have.',
    },
    {
      id: 'profile-facts',
      stage: 'profile',
      label: 'Facts the client knows',
      state: met(profile, sentences(profile) >= 2),
      hint: 'Give two or more facts the client can tell you. The simulation will not invent the rest.',
    },
    safe('profile', [profile]),
    written('plan', plan, 'Not written yet. Write your first questions, one per line.'),
    {
      id: 'plan-three',
      stage: 'plan',
      label: 'At least three questions',
      state: met(plan, planned.length >= 3),
      hint: `You have ${planned.length} question${planned.length === 1 ? '' : 's'} ending in “?”. Plan at least three.`,
    },
    {
      id: 'plan-open',
      stage: 'plan',
      label: 'Open, single, no solutions',
      state: met(plan, planned.length > 0 && planFlags.length === 0),
      hint: planFlags[0] ?? 'Write each question on its own line, ending in “?”.',
    },
    safe('plan', [plan]),
    {
      id: 'interview-asked',
      stage: 'interview',
      label: 'At least three questions asked',
      state: questions.length >= 3 ? 'ok' : questions.length ? 'warn' : 'todo',
      hint: `You have asked ${questions.length}. Ask at least three.`,
    },
    {
      id: 'interview-clean',
      stage: 'interview',
      label: 'No two-in-one, leading or solution questions',
      state: met(interview, askedFlags.length === 0),
      hint: askedFlags[0] ?? 'Ask the client a question first.',
    },
    {
      id: 'interview-follow',
      stage: 'interview',
      label: 'At least one follow-up',
      state: followedUp ? 'ok' : questions.length >= 2 ? 'warn' : 'todo',
      hint: 'Ask about something the client just said, such as “You said orders get lost: when does that happen?”',
    },
    safe('interview', questions),
    written('learned', learned, 'Not written yet. Write what you learned.'),
    {
      id: 'learned-labelled',
      stage: 'learned',
      label: 'Facts, assumptions, open questions',
      state: met(learned, labelled === 3),
      hint: 'Sort what you learned into confirmed facts, assumptions and open questions.',
    },
    {
      id: 'learned-traced',
      stage: 'learned',
      label: 'Facts come from the client',
      state: met(learned, untraced.length === 0),
      hint: untraced[0]
        ? `${excerpt(untraced[0])} is not in what the client said. Move it to assumptions, or ask the client.`
        : 'Write the facts the client confirmed.',
    },
    {
      id: 'learned-change',
      stage: 'learned',
      label: 'What changes in your spec',
      state: met(
        learned,
        /\b(prd|stor(y|ies)|mvp|spec|data model|wireframe|feature|scope|change|update|add|remove)/i.test(
          learned,
        ),
      ),
      hint: 'Say what you will change in your spec because of this interview.',
    },
    safe('learned', [learned]),
  ];
  return { stages: CLIENT_STAGES, checks };
};

export const clientResult = (session: Session): string =>
  joinBlocks([
    interviewScoreLine(session.scoreResponse),
    block('Client profile', text(session, 'profile')),
    block('Question plan', text(session, 'plan')),
    block('What I learned', text(session, 'learned')),
  ]);

// ---------------------------------------------------------------- Part C: the final spec summary

export const SUMMARY_OWN_FIELDS = ['conversation', 'result', 'compare'];

export const SUMMARY_STAGES: readonly FlowStage[] = [
  {
    id: 'summary',
    label: 'Your summary',
    question: 'What did the interviews settle, and what is still open?',
    help: 'Confirmed facts and decisions in one section, assumptions and open questions in another.',
  },
  {
    id: 'ai',
    label: 'AI summary',
    question: 'Generate the AI’s summary of the same material.',
    help: 'It reads your Spec Pack and saved interviews. You compare it with yours next.',
  },
  {
    id: 'compare',
    label: 'Compare',
    question: 'Where does the AI’s summary differ from yours, and which do you keep?',
    help: 'One line per difference: what differs, which version you keep, and why. Note anything it invented.',
  },
];

export interface SummaryInputs {
  readonly summary: string;
  readonly projectName: string;
  readonly said: readonly string[];
  readonly aiSummary: boolean;
  readonly clientPassed: boolean;
}

export const summaryFlow = (session: Session, inputs: SummaryInputs): OwnFlow => {
  const summary = inputs.summary.trim();
  const compare = text(session, 'compare');
  const facts = /\b(facts?|confirmed|decisions?|decided)\b/i.test(summary);
  const open = /\b(open|questions?|unknown|assum)/i.test(summary);
  const untraced = untracedFacts(summary, inputs.said);
  const items = noteItems(compare);
  const undecided = items.find(
    (item) =>
      !/\b(keep|kept|mine|my version|ai[’']s|use|using|drop|dropped|because|since|both)\b/i.test(
        item,
      ),
  );

  const checks: FlowCheck[] = [
    {
      id: 'summary-open',
      stage: 'summary',
      label: 'Client interview passed',
      state: inputs.clientPassed ? 'ok' : 'todo',
      hint: 'Pass the client interview first. Then the summary opens.',
    },
    {
      id: 'summary-project',
      stage: 'summary',
      label: 'Project named',
      state: inputs.projectName.trim() ? 'ok' : 'todo',
      hint: 'Give your project a name.',
    },
    written('summary', summary, 'Not written yet. Start with what the interviews confirmed.'),
    {
      id: 'summary-sections',
      stage: 'summary',
      label: 'Decisions apart from open questions',
      state: met(summary, facts && open),
      hint: facts
        ? 'Add a section for assumptions and open questions.'
        : 'Add a section for confirmed facts and decisions.',
    },
    {
      id: 'summary-traced',
      stage: 'summary',
      label: 'Facts backed by the interviews',
      state: met(summary, untraced.length === 0),
      hint: untraced[0]
        ? `${excerpt(untraced[0])} is not in either interview. Move it to open questions, or check it.`
        : 'Write your summary first.',
    },
    safe('summary', [summary]),
    {
      id: 'ai-generated',
      stage: 'ai',
      label: 'AI summary generated',
      state: inputs.aiSummary ? 'ok' : 'todo',
      hint: 'Generate the AI summary, then compare it with yours.',
    },
    written('compare', compare, 'Not written yet. Read both summaries side by side.'),
    {
      id: 'compare-two',
      stage: 'compare',
      label: 'At least two differences',
      state: met(compare, items.length >= 2),
      hint: 'Find at least two places where the summaries differ, even in wording or emphasis.',
    },
    {
      id: 'compare-decided',
      stage: 'compare',
      label: 'Which version you keep, and why',
      state: met(compare, items.length > 0 && !undecided),
      hint: undecided
        ? `${excerpt(undecided)}: say which version you keep, and why.`
        : 'Write the differences first.',
    },
    {
      id: 'compare-invented',
      stage: 'compare',
      label: 'Checked the AI for invented facts',
      state: met(
        compare,
        /\b(invent|made up|never said|not said|nobody said|not in the interview|added)/i.test(
          compare,
        ),
      ),
      hint: 'Did the AI add anything nobody said? Say so, even if it is “nothing invented”.',
    },
    safe('compare', [compare]),
  ];
  return { stages: SUMMARY_STAGES, checks };
};

/** What the final spec summary exports: the summary, then the comparison. */
export const summaryResult = (summary: string, compare: string): string =>
  joinBlocks([summary.trim(), block('Compared with the AI summary', compare.trim())]);

// ---------------------------------------------------------------- The Spec Pack review

export const REVIEW_OWN_FIELDS = ['conversation', 'passedAt', 'trace', 'decisions', 'result'];

export const REVIEW_STAGES: readonly FlowStage[] = [
  {
    id: 'outputs',
    label: 'Outputs',
    question: 'Are all eight Spec Pack outputs drafted?',
    help: 'Open each one to check or edit it. A short, honest draft beats an empty one.',
  },
  {
    id: 'trace',
    label: 'Trace a goal',
    question: 'Pick one MVP goal and follow it through every artifact.',
    help: 'PRD goal → story step → wireframe element → feature list item → data fields → architecture component. Note where a link is missing.',
  },
  {
    id: 'review',
    label: 'AI review',
    question: 'Run the AI’s cross-artifact review.',
    help: 'It reports gaps and contradictions with evidence. It does not rewrite your work.',
  },
  {
    id: 'decide',
    label: 'Decide',
    question: 'For each finding: accept, revise or reject, and why?',
    help: 'One line per finding: the artifact and section, your decision, and a one-sentence reason.',
  },
  {
    id: 'finish',
    label: 'Finish',
    question: 'Export your Spec Pack and complete the review.',
    help: 'Completing the review opens the next module.',
  },
];

export interface ReviewInputs {
  /** Titles of the outputs still empty. */
  readonly missing: readonly string[];
  readonly hasReview: boolean;
  readonly hasSummary: boolean;
  readonly readyToPass: boolean;
  readonly passed: boolean;
}

const ARTIFACTS = [
  /\bprd\b|\bgoal/i,
  /\bstor(y|ies)\b|\bflow\b/i,
  /\bwireframe|\bscreen\b/i,
  /\bfeature|\bmvp\b/i,
  /\bdata\b|\bfields?\b|\btables?\b|\bentit/i,
  /\barchitecture\b|\bcomponents?\b|\bservices?\b/i,
];

const cites = (value: string): boolean =>
  ARTIFACTS.some((pattern) => pattern.test(value)) ||
  /§|\bsection\b|\bstep \d|\brow \d/i.test(value);

export const reviewFlow = (session: Session, inputs: ReviewInputs): OwnFlow => {
  const trace = text(session, 'trace');
  const decisions = text(session, 'decisions');
  const linked = ARTIFACTS.filter((pattern) => pattern.test(trace)).length;
  const decided = noteItems(decisions).filter((item) => /\b(accept|revis|reject)\w*/i.test(item));
  const unreasoned = decided.find((item) => {
    const reason = item.replace(/.*\b(accept|revis|reject)\w*\b/i, '');
    return (
      !/\b(because|since|as|so)\b/i.test(item) && reason.split(/\s+/).filter(Boolean).length < 4
    );
  });
  const uncited = decided.find((item) => !cites(item));
  const drafted = 8 - inputs.missing.length;

  const checks: FlowCheck[] = [
    {
      id: 'outputs-all',
      stage: 'outputs',
      label: 'All eight outputs drafted',
      state: inputs.missing.length === 0 ? 'ok' : drafted > 0 ? 'warn' : 'todo',
      hint: `Still empty: ${inputs.missing.join(', ')}.`,
    },
    written('trace', trace, 'Not written yet. Pick one MVP goal.'),
    {
      id: 'trace-links',
      stage: 'trace',
      label: 'Followed through four or more artifacts',
      state: met(trace, linked >= 4),
      hint: 'Follow the goal into the stories, wireframes, feature list, data and architecture.',
    },
    {
      id: 'trace-verdict',
      stage: 'trace',
      label: 'Says where a link holds or breaks',
      state: met(
        trace,
        /\b(missing|gap|conflict|contradict|breaks?|holds|consistent|matches|no gap|all present)/i.test(
          trace,
        ),
      ),
      hint: 'Say where the chain holds, and where a link is missing or contradicts another.',
    },
    safe('trace', [trace]),
    {
      id: 'review-run',
      stage: 'review',
      label: 'Cross-artifact review run',
      state: inputs.hasReview ? 'ok' : 'todo',
      hint: 'Run the AI review to get findings with evidence.',
    },
    written('decide', decisions, 'Not written yet. One line per finding.'),
    {
      id: 'decide-three',
      stage: 'decide',
      label: 'A decision on three or more findings',
      state: met(decisions, decided.length >= 3),
      hint: `You have decided ${decided.length}. Mark at least three findings accept, revise or reject.`,
    },
    {
      id: 'decide-reason',
      stage: 'decide',
      label: 'Each decision has a reason',
      state: met(decisions, decided.length > 0 && !unreasoned),
      hint: unreasoned
        ? `${excerpt(unreasoned)}: add a one-sentence reason.`
        : 'Write a decision for a finding first.',
    },
    {
      id: 'decide-cited',
      stage: 'decide',
      label: 'Each finding names its artifact',
      state: met(decisions, decided.length > 0 && !uncited),
      hint: uncited
        ? `${excerpt(uncited)}: name the artifact and section, such as “MVP list, row 3”.`
        : 'Write a decision for a finding first.',
    },
    {
      id: 'decide-gap',
      stage: 'decide',
      label: 'At least one gap or contradiction',
      state: met(
        decisions,
        /\b(gap|contradict|conflict|inconsisten|missing|mismatch)/i.test(decisions),
      ),
      hint: 'A strong review finds at least one gap or contradiction. Look again if there is none.',
    },
    safe('decide', [decisions]),
    {
      id: 'finish-summary',
      stage: 'finish',
      label: 'AI summary ready',
      state: inputs.hasSummary ? 'ok' : 'todo',
      hint: 'Generate the AI summary in the Final spec summary first.',
    },
    {
      id: 'finish-saved',
      stage: 'finish',
      label: 'All changes saved',
      state: inputs.readyToPass ? 'ok' : 'todo',
      hint: 'Wait for your changes to save.',
    },
    {
      id: 'finish-passed',
      stage: 'finish',
      label: 'Project review complete',
      state: inputs.passed ? 'ok' : 'todo',
      hint: 'Complete the project review to open the next module.',
    },
  ];
  return { stages: REVIEW_STAGES, checks };
};

export const reviewResult = (session: Session): string =>
  joinBlocks([
    block('Goal traced through the Spec Pack', text(session, 'trace')),
    block('Review findings and decisions', text(session, 'decisions')),
  ]);

/**
 * Wraps the interview score's save: the score writes its own one-line result last, and this
 * rebuilds that result from the learner's notes plus the new score, so the notes stay in it.
 */
export const keepInterviewNotes = <T extends string>(
  build: (session: Session) => string,
  session: Session,
  save: (toolId: T, field: string, value: string) => void,
) => {
  let scored: string | undefined;
  return (toolId: T, field: string, value: string): void => {
    if (field === 'scoreResponse') scored = value;
    if (field !== 'result') {
      save(toolId, field, value);
      return;
    }
    save(
      toolId,
      'result',
      build(scored === undefined ? session : { ...session, scoreResponse: scored }),
    );
  };
};
