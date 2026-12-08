import { PASS_MARK, type PublicRubric, type SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackLab } from './spec-pack-labs.js';
import { IDEA_CASES, IDEA_OWN_FIELDS } from './idea-cases.js';
import { PRD_CASES, PRD_OWN_FIELDS } from './prd-cases.js';
import { FLOW_CASES, FLOW_OWN_FIELDS } from './flow-cases.js';
import { MVP_CASES, MVP_OWN_FIELDS } from './mvp-cases.js';
import { MODEL_CASES, MODEL_OWN_FIELDS } from './model-cases.js';
import { STACK_CASES, STACK_OWN_FIELDS } from './stack-cases.js';
import { CHOOSER_CASES, CHOOSER_OWN_FIELDS } from './chooser-cases.js';
import { WIREFRAME_CASES, WIREFRAME_OWN_FIELDS } from './wireframe-cases.js';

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
 * Labs for the Plan your project stage (week 4). These tools write the learner's own Spec Pack
 * documents; the Guide reviews the draft like a tutor and the Scorer grades it.
 */
export const PLAN_STAGE_LABS: readonly SpecPackLab[] = [
  {
    toolId: 'idea-to-spec',
    output: 'pipelineSheet',
    format: 'case-file',
    persona: {
      name: 'A product coach',
      voice:
        'A product coach who asks "how do you know?" and "what is the smallest thing that would help one person this week?" Never labels a statement for the learner.',
    },
    cases: IDEA_CASES,
    keepFields: IDEA_OWN_FIELDS,
    brief: {
      what: 'An idea is not yet a spec. A first spec pass names the problem (and whether you have seen it or only believe it), exactly who has it and one person you could ask, the smallest useful action, what is in, out and limiting, measurable success, and what you still assume or need to find out.',
      why: 'Building from a vague idea means the AI fills every gap. Sharp answers tell you what to build first, and labelled guesses tell you what to check before you build.',
      good: [
        'The problem describes what is hard for a person today, not your app, and says whether it is evidence or an assumption.',
        'The audience is a specific group, and you name one real person or role you could ask.',
        'The core feature is one small action; scope lists what is in, at least two things that are out, and a constraint.',
        'Every success check is something you could watch happen, with a number or a time; assumptions and open questions are listed.',
      ],
    },
    turn: {
      heading: 'Sharpen your idea',
      instructions:
        'Write your rough idea in one sentence, then move it through the six stages for your own project: problem, audience, core feature, scope, success and unknowns. Write every answer yourself. Work until the pipeline checks are met, and ask the Guide to push back on any answer that is still vague.',
    },
    rubric: rubric('idea-to-spec', [
      [
        'problem',
        'Specific problem',
        'Describes a concrete difficulty a person has today, not the product, and labels it as evidence or an assumption.',
        14,
      ],
      [
        'audience',
        'Specific audience',
        'Names a specific group in a specific situation, not a universal audience, and one real person or role the learner could ask.',
        11,
      ],
      [
        'core',
        'Smallest useful action',
        'The core feature is a single, small action that delivers value, not a list of features. In Practice cases, the learner chooses the smallest useful first version and explains it by the result for one person.',
        20,
      ],
      [
        'scope',
        'Clear scope',
        'Lists what is in, at least two explicit exclusions and at least one real constraint, consistent with the core feature. In Practice cases, also rules unrelated twist requests as out of scope.',
        20,
      ],
      [
        'success',
        'Measurable success',
        'Every success check is observable and measurable (who does what, with a number or a time), not a feeling.',
        20,
      ],
      [
        'unknowns',
        'Honest unknowns',
        'Separates evidence from assumptions and lists open questions instead of presenting guesses as facts. In Practice cases, the learner accurately separates pitch evidence, assumptions, solutions and success claims and completes a clear practice summary.',
        15,
      ],
    ]),
  },
  {
    toolId: 'prd-builder',
    output: 'prd',
    format: 'case-file',
    persona: {
      name: 'A product lead',
      voice:
        'Reviews like a product lead: asks "how would we test that?" and "what does the goal need?"; never names a line\'s flaw for the learner.',
    },
    cases: PRD_CASES,
    keepFields: PRD_OWN_FIELDS,
    brief: {
      what: 'A one-page PRD is a decision document: the problem and context, the target user, the goal, must-haves, nice-to-haves, what is explicitly out of scope, constraints and assumptions, risks and open questions, and measurable success, in about 500 words.',
      why: 'It is what you and the AI build against. Explicit exclusions stop scope creep, and labelled assumptions and open questions stop the AI from inventing requirements.',
      good: [
        'Every section is written for your own project, briefly, and the page stays within about 500 words.',
        'Must-haves are few (up to five) and testable; nothing is both planned and out of scope, and it agrees with your Pipeline sheet.',
        'Assumptions, risks and open questions are labelled honestly, and success criteria are measurable.',
      ],
    },
    turn: {
      heading: 'Write your one-page PRD',
      instructions:
        'Write all nine sections of the PRD for your project in your own words. You may bring in your own Pipeline sheet answers and sharpen them. Keep it to one page (about 500 words), work until the PRD checks are met, and ask the Guide to review it like a product lead would.',
    },
    rubric: rubric('prd-builder', [
      [
        'complete',
        'Complete and one page',
        'All nine sections are filled with content specific to the project, no placeholders, within about 500 words.',
        15,
      ],
      [
        'users-problem',
        'Users, problem and goal',
        'The target user is specific, the problem describes their situation rather than the solution, and the goal is an outcome, not a feature list.',
        20,
      ],
      [
        'must-haves',
        'Testable must-haves',
        'Must-haves are few (up to five), observable and needed for the goal, clearly separated from nice-to-haves.',
        20,
      ],
      [
        'scope',
        'Scope discipline',
        'Out-of-scope items are explicit, nothing is both planned and excluded, and the PRD is consistent with the Pipeline sheet.',
        15,
      ],
      [
        'risks',
        'Honest unknowns',
        'Constraints are separated from labelled assumptions, and real risks and open questions are listed instead of presenting guesses as facts.',
        15,
      ],
      [
        'success',
        'Measurable success',
        'Every success criterion can be checked with a number, a time or an observable behaviour.',
        15,
      ],
    ]),
  },
  {
    toolId: 'user-stories-flow',
    output: 'storiesAndFlow',
    format: 'case-file',
    persona: {
      name: 'A UX lead',
      voice:
        'Walks the map with you: asks "where does the user go next?" and "what do they see when it fails?"; never names a story\'s gap for the learner.',
    },
    cases: FLOW_CASES,
    keepFields: FLOW_OWN_FIELDS,
    brief: {
      what: 'A user story names a user, a capability and the benefit (“As a…, I can…, so that…”). A screen flow maps each move: screen, action, next screen, with the journey’s end screens marked.',
      why: 'Stories keep the build about user goals; the flow exposes missing screens and dead ends before the AI invents them.',
      good: [
        'Every story uses the “As a…, I can…, so that…” form and covers a must-have.',
        'The flow connects every screen from the start, one transition per line.',
        'End screens are marked and the coverage checks all pass.',
      ],
    },
    turn: {
      heading: 'Map stories and flow',
      instructions:
        'Write one user story per line for each must-have in your PRD. Then map the screen flow as “Screen A -> action -> Screen B”, one transition per line, and mark the end screens. Work until the coverage checks pass, and ask the Guide which states (empty, error) you have missed.',
    },
    rubric: rubric('user-stories-flow', [
      [
        'stories',
        'Well-formed stories',
        'Stories follow “As a…, I can…, so that…” with a specific user and a real benefit.',
        25,
      ],
      [
        'coverage',
        'Covers the must-haves',
        'The stories together cover the product’s core behaviour, not just one screen.',
        20,
      ],
      [
        'flow',
        'Connected flow',
        'Transitions are in “Screen -> action -> Screen” form and every screen is reachable from the start.',
        25,
      ],
      [
        'ends',
        'End screens',
        'End screens are marked and appear in the flow; the coverage checks report no gaps.',
        15,
      ],
      [
        'states',
        'Other states',
        'The flow includes at least one empty, error or alternate path, not only the happy path.',
        15,
      ],
    ]),
  },
  {
    toolId: 'mvp-cutter',
    output: 'mvpList',
    format: 'case-file',
    persona: {
      name: 'A product coach',
      voice:
        'Argues for the features you cut and asks "what would you learn without it?"; never tells you which group a feature belongs in.',
    },
    cases: MVP_CASES,
    keepFields: MVP_OWN_FIELDS,
    brief: {
      what: 'An MVP is the smallest useful version that shows the core value or tests your key assumption: not the fewest features, not low quality, not the final product.',
      why: 'First scopes are almost always too big. Cutting to what produces evidence gets you a working, testable product sooner.',
      good: [
        'Each feature has an honest value and effort rating.',
        'You keep no more than half, and the kept ones deliver the core value together.',
        'Every deferred feature has a reason it can wait.',
      ],
    },
    turn: {
      heading: 'Cut to the MVP',
      instructions:
        'Start from the features your PRD lists (add any that are missing). Rate each one’s value and effort, keep no more than half, and write why each deferred feature can wait. The Guide will argue for the features you cut: defend your choices.',
    },
    rubric: rubric('mvp-cutter', [
      [
        'ratings',
        'Honest ratings',
        'Value and effort ratings are plausible and not all the same.',
        20,
      ],
      [
        'limit',
        'Within the limit',
        'No more than half of the features are kept (the selection check passes).',
        20,
      ],
      [
        'core',
        'Core value kept',
        'The kept features together deliver the product’s core value and can be built first.',
        25,
      ],
      [
        'reasons',
        'Reasons for cuts',
        'Every deferred feature has a specific reason it can wait.',
        35,
      ],
    ]),
  },
  {
    toolId: 'data-modeler',
    output: 'schemaSql',
    format: 'case-file',
    persona: {
      name: 'A database reviewer',
      voice:
        'Reviews like a careful database engineer: asks "how would you find one record?" and "does any story need this?"; never names a line\'s flaw for the learner.',
    },
    cases: MODEL_CASES,
    keepFields: MODEL_OWN_FIELDS,
    brief: {
      what: 'A data model sketches the information your product needs: tables, their fields and types, an ID for each record, and relationships such as one-to-many with a foreign-key reference.',
      why: 'If the data model is wrong, every screen built on it is wrong too. Planning it first, and collecting only what you need, avoids painful changes and privacy risks later.',
      good: [
        'Each table your stories need is defined with typed fields and a primary key.',
        'Relationships use REFERENCES to the parent table’s id.',
        'Every line passes the checks, so the SQL is generated, and nothing unnecessary is stored.',
      ],
    },
    turn: {
      heading: 'Model your data',
      instructions:
        'Define one table per line in the format shown, for the data your user stories need. Give every table a primary key and use REFERENCES for relationships. Fix each check until the SQL appears. Ask the Guide whether you store anything you do not need.',
    },
    rubric: rubric('data-modeler', [
      [
        'valid',
        'Passes the checks',
        'Every table line is valid, so the tool generated SQL (no remaining line errors in the result).',
        25,
      ],
      [
        'entities',
        'Right tables',
        'The tables match the project’s stories and features; none is missing for the core flow.',
        25,
      ],
      [
        'keys',
        'Keys and relationships',
        'Each table has a primary key and relationships use a foreign key referencing the parent id.',
        25,
      ],
      [
        'types',
        'Sensible types',
        'Field types fit the data (dates as DATE/DATETIME, counts as INTEGER, flags as BOOLEAN).',
        10,
      ],
      [
        'minimal',
        'Only what is needed',
        'No unnecessary personal data and no passwords stored in plain fields.',
        15,
      ],
    ]),
  },
  {
    toolId: 'wireframe-board',
    output: 'wireframes',
    format: 'case-file',
    persona: {
      name: 'A UX designer',
      voice:
        'Asks "what does the user see when this goes wrong?" and "which story needs that?"; never sorts a block for the learner.',
    },
    cases: WIREFRAME_CASES,
    keepFields: WIREFRAME_OWN_FIELDS,
    brief: {
      what: 'A wireframe is a low-fidelity sketch of a screen: the blocks it is made of (header, list, form, button) and what each screen is for. It is not a visual design or code.',
      why: 'Wireframes catch missing screens and parts before the AI builds them, and give the AI a reference that limits what it invents.',
      good: [
        'Every screen from your flow is on the board.',
        'Each screen has the blocks it needs, including project-specific ones you name.',
        'The checks pass: all project screens defined, each with blocks.',
      ],
    },
    turn: {
      heading: 'Sketch your screens',
      instructions:
        'Add every screen from your flow (or let the board add the flow-mapped screens). For each screen, add the blocks it needs, and name project-specific blocks such as “Habit card” or “Empty state message”. Work until the checks pass, then ask the Guide which screen is missing a state.',
    },
    rubric: rubric('wireframe-board', [
      [
        'screens',
        'All screens',
        'The board includes every screen the project needs for its main flow.',
        25,
      ],
      [
        'blocks',
        'Blocks per screen',
        'Each screen has a sensible set of blocks for its purpose, not the same generic set everywhere.',
        30,
      ],
      [
        'specific',
        'Project-specific',
        'Named blocks are specific to the project (for example a habit card), not only the generic palette.',
        25,
      ],
      [
        'states',
        'Empty and error states',
        'At least one screen includes an empty, error or confirmation block.',
        20,
      ],
    ]),
  },
  {
    toolId: 'stack-explorer',
    format: 'case-file',
    persona: {
      name: 'A senior engineer',
      voice:
        'Walks the request with you: asks "where does this run?" and "what happens next?"; never names a job\'s layer for the learner.',
    },
    cases: STACK_CASES,
    keepFields: STACK_OWN_FIELDS,
    brief: {
      what: 'A technology stack is the set of tools you build with: frontend, backend, database, auth, hosting and extras. Each layer has a job, and “boring”, well-known options are often the smart default.',
      why: 'AI often recommends trendy stacks and too many moving parts. Knowing what each layer does lets you choose by your needs.',
      good: [
        'You open each layer and compare its options.',
        'You answer the quick check: which layer stores persistent data.',
        'You can say what each layer is responsible for in your project.',
      ],
    },
    turn: {
      heading: 'Explore the layers',
      instructions:
        'Open each layer card and compare the options: what each does, how hard it is to learn, and how well AI knows it. Then answer the quick check. Tell the Guide which option you lean towards for each layer and why.',
    },
    rubric: rubric('stack-explorer', [
      [
        'quiz',
        'Quick check correct',
        'The quick-check answer is Database: the layer that stores persistent application data.',
        45,
      ],
      [
        'explored',
        'Layers explored',
        'The work shows the learner moved through the layer cards, not only the first one.',
        25,
      ],
      [
        'beyond-frontend',
        'Looked past the screen',
        'The learner explored a layer behind the interface (backend, database, auth or hosting), not only the frontend.',
        15,
      ],
      [
        'completed',
        'Exercise completed',
        'The result is saved, so the exploration was finished rather than just opened.',
        15,
      ],
    ]),
  },
  {
    toolId: 'stack-chooser',
    output: 'architecture',
    format: 'case-file',
    persona: {
      name: 'A tech lead',
      voice:
        'Asks "which constraint is that choice for?" and "what would make you revisit it?"; never gives a line\'s verdict for the learner.',
    },
    cases: CHOOSER_CASES,
    keepFields: CHOOSER_OWN_FIELDS,
    brief: {
      what: 'An architecture one-pager records a choice for each part of the system (frontend, backend, database, auth, hosting, payments), why each was chosen over an alternative, and how data flows end to end.',
      why: 'It is the map you and the AI build against. Written reasons stop silent technology changes and show what data leaves your system.',
      good: [
        'Each of the six categories has a choice, or a reasoned “not needed”.',
        'Each choice says why this, and why not the alternative.',
        'The data flow follows one user action from the screen to stored data.',
      ],
    },
    turn: {
      heading: 'Choose your stack',
      instructions:
        'For each category, write your choice and why you picked it over a named alternative, based on your PRD (write “not needed” with a reason if a category does not apply). Then describe the end-to-end data flow of one main user action. Ask the Guide to challenge any choice made only because it is familiar.',
    },
    rubric: rubric('stack-chooser', [
      [
        'decisions',
        'All decisions',
        'All six categories have a choice or a reasoned “not needed”.',
        20,
      ],
      [
        'tradeoffs',
        'Trade-offs',
        'Each choice names an alternative and why it was not chosen.',
        30,
      ],
      [
        'fit',
        'Fits the project',
        'Choices follow the project’s needs and the learner’s skills, not trends; simple where possible.',
        20,
      ],
      [
        'data-flow',
        'Data flow',
        'Describes how one user action travels through the interface, logic, services and storage.',
        20,
      ],
      [
        'safety',
        'Safe choices',
        'Auth and payments use proven providers; secrets are not handled in the browser.',
        10,
      ],
    ]),
  },
];
