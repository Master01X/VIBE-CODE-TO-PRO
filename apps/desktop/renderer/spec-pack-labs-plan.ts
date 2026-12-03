import { PASS_MARK, type PublicRubric, type SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackLab } from './spec-pack-labs.js';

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
 * Labs for the Plan your project stage (week 4). Most are project builders: the learner writes
 * one Spec Pack output in Your turn, the Guide reviews the draft, and the Scorer grades it.
 */
export const PLAN_STAGE_LABS: readonly SpecPackLab[] = [
  {
    toolId: 'idea-to-spec',
    output: 'pipelineSheet',
    brief: {
      what: 'An idea is not yet a spec. A first spec names the user problem, the target audience, the core feature, the scope, the constraints and a measurable success criterion, with evidence, assumptions and open questions labelled.',
      why: 'Building from a vague idea means the AI fills every gap. A compact, testable first spec tells you what to build first and what you still need to find out.',
      good: [
        'The problem, audience and core feature are specific.',
        'Success is measurable, and scope and constraints are stated.',
        'Evidence, assumptions and open questions are labelled, not guessed.',
      ],
    },
    turn: {
      heading: 'Write your idea-to-spec sheet',
      instructions:
        'Fill in each part for your project. Label each statement as evidence, assumption or open question.',
    },
    rubric: rubric('idea-to-spec', [
      [
        'problem',
        'Problem and audience',
        'States a specific user problem and target audience.',
        25,
      ],
      [
        'feature',
        'Core feature and scope',
        'Names one core feature with clear in and out of scope.',
        25,
      ],
      [
        'success',
        'Measurable success',
        'Gives a measurable success criterion and real constraints.',
        25,
      ],
      [
        'labels',
        'Evidence vs assumptions',
        'Separates evidence, assumptions and open questions.',
        25,
      ],
    ]),
  },
  {
    toolId: 'prd-builder',
    output: 'prd',
    brief: {
      what: 'A one-page PRD is a communication and decision document: problem and context, target user, goal, must-haves, nice-to-haves, explicit out-of-scope items, constraints and assumptions, risks and measurable success.',
      why: 'It is what you and the AI build against. Explicit exclusions stop scope creep, and labelled uncertainty stops the AI from inventing requirements.',
      good: [
        'Must-haves are few and justified; nice-to-haves and out-of-scope are explicit.',
        'Success is measurable and risks are named.',
        'Facts, assumptions and open questions are labelled.',
      ],
    },
    turn: {
      heading: 'Write your one-page PRD',
      instructions:
        'Write the PRD for your project on one page. Keep must-haves to the few the product needs; name what is out of scope.',
    },
    rubric: rubric('prd-builder', [
      [
        'problem',
        'Problem, user and goal',
        'States the problem, target user and goal clearly.',
        20,
      ],
      [
        'scope',
        'Prioritised scope',
        'Separates few justified must-haves from nice-to-haves and explicit out-of-scope items.',
        35,
      ],
      ['success', 'Risks and success', 'Names risks and measurable success measures.', 25],
      ['labels', 'Labelled uncertainty', 'Marks facts, assumptions and open questions.', 20],
    ]),
  },
  {
    toolId: 'user-stories-flow',
    output: 'storiesAndFlow',
    brief: {
      what: 'A user story names a specific user, a capability and the benefit. Acceptance criteria are observable checks. A user flow maps start state, user action, system response and next screen, including alternate, empty and error states.',
      why: 'Stories keep the build about user goals, not tasks; the flow exposes missing screens and states before the AI invents them.',
      good: [
        'Stories follow “As a…, I want…, so that…” with a real user and benefit.',
        'Each story has observable acceptance criteria.',
        'The flow covers the happy path and at least one empty or error state.',
      ],
    },
    turn: {
      heading: 'Write your stories and flow',
      instructions:
        'Write 3 to 5 user stories with acceptance criteria, then the main flow step by step, including an empty or error state.',
    },
    rubric: rubric('user-stories-flow', [
      [
        'stories',
        'Well-formed stories',
        'Stories name a specific user, a capability and a benefit, not implementation tasks.',
        30,
      ],
      ['criteria', 'Acceptance criteria', 'Each story has observable acceptance criteria.', 25],
      [
        'flow',
        'Complete flow',
        'Maps start state, action, response, next state and completion.',
        25,
      ],
      [
        'states',
        'Empty and error states',
        'Includes at least one alternate, empty or error state.',
        20,
      ],
    ]),
  },
  {
    toolId: 'mvp-cutter',
    output: 'mvpList',
    brief: {
      what: 'An MVP is the smallest useful version that tests your key assumption or shows the core value: not the fewest features, not low quality, not the final product.',
      why: 'First scopes are almost always too big. Cutting to what produces evidence gets you a working, testable product sooner.',
      good: [
        'You name the core user, problem, key assumption and how you will learn.',
        'You sort features into essential, nice-to-have and out of scope.',
        'Each remaining feature has a reason it is necessary.',
      ],
    },
    turn: {
      heading: 'Write your MVP list',
      instructions:
        'State the core user, problem, key assumption and learning criterion, then sort features into Essential (with a reason each), Nice-to-have and Out of scope.',
    },
    rubric: rubric('mvp-cutter', [
      [
        'assumption',
        'Assumption and learning',
        'Names the core user, problem, key assumption and an observable learning criterion.',
        30,
      ],
      [
        'cut',
        'Cut to essentials',
        'Essential list is small and each item is justified by the assumption.',
        40,
      ],
      ['sorted', 'Sorted scope', 'Nice-to-haves and out-of-scope items are explicit.', 20],
      ['quality', 'Still usable', 'The MVP is still clear and reliable enough to learn from.', 10],
    ]),
  },
  {
    toolId: 'data-modeler',
    output: 'schemaSql',
    brief: {
      what: 'A data model sketches the information your product needs: entities, their fields, an ID for each record, and relationships such as one-to-many with a foreign-key reference.',
      why: 'If the data model is wrong, every screen built on it is wrong too. Planning it first, and collecting only what you need, avoids painful changes and privacy risks later.',
      good: [
        'Entities and fields match your user stories.',
        'Each table has an ID and relationships use foreign keys where needed.',
        'You collect only what the product needs, with no passwords or real personal data.',
      ],
    },
    turn: {
      heading: 'Write your data model',
      instructions:
        'Write a table for each entity with its columns, an ID, and foreign keys for relationships. SQL or a simple table list are both fine. Note what you deliberately do not store.',
    },
    rubric: rubric('data-modeler', [
      ['entities', 'Entities and fields', 'Entities and fields match the product’s stories.', 30],
      [
        'keys',
        'IDs and relationships',
        'Each table has an ID and relationships use correct foreign keys.',
        35,
      ],
      [
        'minimal',
        'Collects only what is needed',
        'Avoids unnecessary or sensitive data such as passwords or real personal data.',
        20,
      ],
      ['clarity', 'Clear', 'Readable names and structure.', 15],
    ]),
  },
  {
    toolId: 'wireframe-board',
    output: 'wireframes',
    brief: {
      what: 'A wireframe is a low-fidelity sketch of a screen: labelled regions and controls, how you move between screens, and the empty, error and alternate states. It is not a visual design or code.',
      why: 'Wireframes catch missing screens and states before the AI builds them, and give the AI a reference that limits what it invents.',
      good: [
        'Each screen of the main flow is sketched with labelled regions and controls.',
        'Transitions between screens are shown.',
        'Empty, error and alternate states and accessible labels are included.',
      ],
    },
    turn: {
      heading: 'Sketch your wireframes',
      instructions:
        'Sketch each screen of the main flow in text: regions, controls and what each control does. Add the empty and error states, and label controls for accessibility.',
    },
    rubric: rubric('wireframe-board', [
      [
        'screens',
        'Screens of the flow',
        'Sketches each screen of the main flow with labelled regions and controls.',
        35,
      ],
      ['transitions', 'Transitions', 'Shows how controls move between screens.', 20],
      ['states', 'Empty and error states', 'Includes empty, error or alternate states.', 30],
      [
        'access',
        'Accessible labels',
        'Labels controls so they can be understood without seeing them.',
        15,
      ],
    ]),
  },
  {
    toolId: 'stack-explorer',
    brief: {
      what: 'A technology stack is the set of tools you build with; architecture is how the parts fit together. A good choice follows real needs and constraints, and “boring”, well-known tools are often the smart default.',
      why: 'AI often recommends trendy stacks, too many moving parts and packages it has not checked. Choosing by your needs keeps the project buildable and maintainable.',
      good: [
        'You judge each suggested tool against the project’s real needs and constraints.',
        'You catch unnecessary complexity and unverified package claims.',
        'You compare at least two options and name the trade-offs.',
      ],
    },
    turn: {
      heading: 'Choose your stack',
      instructions:
        'Judge each suggestion against the project’s needs. Flag what is too complex or unverified. Compare two plausible options, make a provisional choice, and name the trade-offs and when you would revisit it.',
    },
    rubric: rubric('stack-explorer', [
      [
        'needs',
        'Judged against needs',
        'Evaluates each suggestion against real needs and constraints.',
        30,
      ],
      [
        'critique',
        'Catches overkill and claims',
        'Flags unnecessary complexity and unverified packages.',
        30,
      ],
      [
        'compare',
        'Compares options',
        'Compares at least two plausible options with trade-offs.',
        25,
      ],
      [
        'decision',
        'Provisional decision',
        'Makes a provisional choice and says when to revisit it.',
        15,
      ],
    ]),
  },
  {
    toolId: 'stack-chooser',
    output: 'architecture',
    brief: {
      what: 'An architecture one-pager records the system’s purpose, main parts and responsibilities, data flow, third-party services, constraints and the reasons for each choice, with provisional items marked.',
      why: 'It is the map you and the AI build against. Written reasons and marked assumptions stop silent technology changes and show what data leaves your system.',
      good: [
        'Main parts, responsibilities and the data flow agree with each other.',
        'Each choice has a reason tied to the product’s needs.',
        'Third-party services, provisional choices and trade-offs are stated.',
      ],
    },
    turn: {
      heading: 'Write your architecture one-pager',
      instructions:
        'Describe the purpose, the main parts and their responsibilities, a numbered data flow, third-party services and what data leaves the system, the stack with a reason for each choice, and what is provisional.',
    },
    rubric: rubric('stack-chooser', [
      [
        'parts',
        'Parts and data flow',
        'Main parts, responsibilities and a numbered data flow that agree.',
        30,
      ],
      [
        'reasons',
        'Justified choices',
        'Each stack choice has a reason tied to product needs and constraints.',
        30,
      ],
      [
        'services',
        'Third parties and data',
        'States third-party services and what data leaves the system.',
        20,
      ],
      [
        'provisional',
        'Provisional and trade-offs',
        'Marks provisional choices and trade-offs.',
        20,
      ],
    ]),
  },
];
