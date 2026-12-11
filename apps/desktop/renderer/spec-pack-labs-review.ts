import { PASS_MARK, type PublicRubric, type SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackLab } from './spec-pack-labs.js';
import { CLIENT_INTERVIEW_CASES, TUTOR_INTERVIEW_CASES } from './interview-cases.js';
import { REVIEW_CASES, SUMMARY_CASES } from './spec-review-cases.js';
import { CLIENT_INTERVIEW_RUBRIC, TUTOR_INTERVIEW_RUBRIC } from './interview-rubrics.js';
import {
  CLIENT_OWN_FIELDS,
  REVIEW_OWN_FIELDS,
  SUMMARY_OWN_FIELDS,
  TUTOR_OWN_FIELDS,
} from './review-own-flows.js';

type Dimension = [id: string, name: string, description: string, weight: number];

const rubric = (toolId: SpecPackToolId, dimensions: Dimension[]): PublicRubric => ({
  id: `lab-${toolId}`,
  passMark: PASS_MARK,
  dimensions: dimensions.map(([id, name, description, weight]) => ({
    id,
    name,
    description,
    weight,
  })),
});

/**
 * Labs for the Review and validation area (Week 5 Days 1 and 2). Practice cases are scored in
 * the tool, as before. On the learner's own project the two interviews keep their one interview
 * score, which still opens the next part; the summary and the review get a lab score that opens
 * nothing.
 */
export const REVIEW_STAGE_LABS: readonly SpecPackLab[] = [
  {
    toolId: 'tutor-interview',
    format: 'role-play',
    localPractice: true,
    ownVerdict: 'interview',
    persona: {
      name: 'A product discovery coach',
      voice:
        'Asks "is that a fact or a guess?" and "what would you say if you did not know?"; never answers the Tutor\'s questions for the learner.',
    },
    cases: TUTOR_INTERVIEW_CASES,
    keepFields: TUTOR_OWN_FIELDS,
    brief: {
      what: 'Flip the usual prompt: the AI asks you one focused question at a time, you answer or say “unknown”, and it ends with a summary of facts, assumptions and open questions that you correct.',
      why: 'An AI that builds from half an idea fills the gaps with guesses. An interview finds the missing context first, and correcting its summary keeps guesses out of your spec.',
      good: [
        'You state the goal and share only need-to-know, safe context.',
        'Your answers are concrete, and you say “unknown” rather than guess.',
        'You correct the summary, saying why for each change, and decide whether it is ready for a solution.',
      ],
    },
    turn: {
      heading: 'Be interviewed about your idea',
      instructions:
        'Write the goal of the interview and two or three safe facts. Answer the Tutor one question at a time, and say “unknown” when you do not know. Ask it to summarize, then correct the summary and reflect on what it uncovered. Finish with the interview score: passing it opens the client interview.',
    },
    rubric: TUTOR_INTERVIEW_RUBRIC,
  },
  {
    toolId: 'client-interview',
    format: 'role-play',
    localPractice: true,
    ownVerdict: 'interview',
    persona: {
      name: 'A senior product manager',
      voice:
        'Asks "what did they actually say?" and "is that their need or your solution?"; never writes the learner\'s questions.',
    },
    cases: CLIENT_INTERVIEW_CASES,
    keepFields: CLIENT_OWN_FIELDS,
    brief: {
      what: 'Now you run the interview: you ask a client open questions, one at a time, follow up on what they say, and turn the answers into facts, assumptions and open questions for your spec.',
      why: 'Clients describe solutions and skip the need behind them. Open, single questions and real follow-ups find the need; leading questions only confirm what you already thought.',
      good: [
        'Your client profile is made up, specific and gives facts the client knows.',
        'Your questions are open, one at a time, about the need, with at least one follow-up.',
        'What you learned is sorted into facts, assumptions and open questions, with the change it makes to your spec.',
      ],
    },
    turn: {
      heading: 'Interview a client',
      instructions:
        'Describe a made-up client, plan your opening questions, then interview them one question at a time and follow up on what they say. Write what you learned as facts, assumptions and open questions, and what changes in your spec. Finish with the interview score: passing it opens the final summary.',
    },
    rubric: CLIENT_INTERVIEW_RUBRIC,
  },
  {
    toolId: 'final-spec-summary',
    format: 'studio',
    localPractice: true,
    persona: {
      name: 'A product lead',
      voice:
        'Asks "which interview said that?" and "is that decided or still open?"; never writes the summary for the learner.',
    },
    cases: SUMMARY_CASES,
    keepFields: SUMMARY_OWN_FIELDS,
    output: 'interview',
    brief: {
      what: 'The final spec summary says what the interviews settled and what is still open. You write yours first, then compare it with the AI’s summary of the same material.',
      why: 'A summary is where guesses turn into “facts” without anyone noticing. Tracing each fact to what was said, and checking the AI’s version for inventions, keeps the spec honest.',
      good: [
        'Confirmed facts and decisions are kept apart from assumptions and open questions.',
        'Every fact traces back to something said in an interview.',
        'You compare with the AI summary, decide which version to keep, and note anything it invented.',
      ],
    },
    turn: {
      heading: 'Write and check the final summary',
      instructions:
        'Write your final spec summary from the two interviews: confirmed facts and decisions, then assumptions and open questions. Generate the AI summary and compare: for each difference, say which version you keep and why, and note anything the AI invented.',
    },
    rubric: rubric('final-spec-summary', [
      [
        'separated',
        'Facts apart from open questions',
        'Confirmed facts and decisions are in a separate section from assumptions and open questions.',
        25,
      ],
      [
        'traced',
        'Traced to the interviews',
        'Every confirmed fact matches something said in the Tutor or client interview; nothing is invented.',
        30,
      ],
      [
        'compared',
        'Compared with the AI summary',
        'At least two differences with the AI summary, each saying which version is kept and why.',
        25,
      ],
      [
        'invention',
        'Inventions caught',
        'The comparison checks the AI summary for facts nobody said and names any it found.',
        20,
      ],
    ]),
  },
  {
    toolId: 'spec-pack-review',
    format: 'case-file',
    localPractice: true,
    persona: {
      name: 'A staff engineer reviewing the spec',
      voice:
        'Asks "which section says that?" and "does the data model support this story?"; reports, never rewrites, and never decides a finding for the learner.',
    },
    cases: REVIEW_CASES,
    keepFields: REVIEW_OWN_FIELDS,
    brief: {
      what: 'A Spec Pack review checks that the artifacts describe the same product: you trace one goal through every artifact, run a critic review, and decide accept, revise or reject for each finding.',
      why: 'Each document can look fine alone while the pack contradicts itself: a flow that needs a “Later” feature, a screen with no data behind it. Those contradictions become bugs once building starts.',
      good: [
        'All eight outputs are drafted.',
        'One MVP goal is traced through the PRD, stories, wireframes, feature list, data and architecture.',
        'At least three findings each name the artifact section and get accept, revise or reject with a reason.',
      ],
    },
    turn: {
      heading: 'Review your Spec Pack',
      instructions:
        'Check all eight outputs are drafted. Trace one MVP goal through every artifact and note where a link breaks. Run the AI cross-artifact review, then mark each finding accept, revise or reject with the artifact section and a reason. Export your Spec Pack and complete the review.',
    },
    rubric: rubric('spec-pack-review', [
      ['coverage', 'All outputs present', 'All eight Spec Pack outputs are drafted.', 15],
      [
        'trace',
        'One goal traced',
        'One MVP goal is followed through at least four artifacts, saying where the chain holds or breaks.',
        30,
      ],
      [
        'cited',
        'Findings cite evidence',
        'Each finding names the artifact and section it comes from, and at least one is a gap or contradiction.',
        25,
      ],
      [
        'decided',
        'Decisions with reasons',
        'Each finding is marked accept, revise or reject with a one-sentence reason; the learner owns the decision.',
        30,
      ],
    ]),
  },
];
