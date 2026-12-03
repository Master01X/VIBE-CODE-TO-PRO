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

const interview = (topic: string, document: string): string =>
  `${topic} practice. Interview the learner about their own project, one focused question at a time, to help them write their ${document}. Ask about what is missing or vague, help them separate facts, assumptions and open questions, and push for specific, observable answers. Never write the ${document} or any part of it for them. Use fictional placeholders only; never ask for real keys, passwords or personal data.`;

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
    chat: {
      mode: 'interviewer',
      focus: interview('Idea to Spec', 'idea-to-spec sheet'),
      intro:
        'Describe your idea in a sentence. The interviewer asks one question at a time to sharpen it. Then write your idea-to-spec sheet in Your turn.',
      starters: [
        'I want an app that helps people stick to habits.',
        'I want a site where neighbours can lend each other tools.',
        'I want a tool that reminds students of assignment deadlines.',
      ],
      placeholder: 'Describe your idea…',
      offlineExample:
        'Interviewer: Who exactly has this problem — can you describe one real person? What do they do today instead, and what goes wrong? What is the one thing your app must do for them? How would you know, in a month, that it worked? What do you know for sure, and what are you assuming?',
    },
    turn: {
      heading: 'Write your idea-to-spec sheet',
      instructions:
        'Fill in each part for your project. Label each statement as evidence, assumption or open question.',
      placeholder: 'Your idea-to-spec sheet…',
      template:
        'Idea:\nUser problem:\nTarget audience:\nCore feature:\nIn scope:\nOut of scope:\nConstraints:\nSuccess criterion (measurable):\nEvidence:\nAssumptions:\nOpen questions:\n',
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
    chat: {
      mode: 'interviewer',
      focus: interview('One-page PRD', 'PRD'),
      intro:
        'Share your idea-to-spec or describe the project. The interviewer asks what a PRD needs. Then write your one-page PRD.',
      starters: [
        'Help me turn my habit app idea into a PRD.',
        'Which features should be must-haves for my tool-lending site?',
        'How do I write success measures for my deadline reminder app?',
      ],
      placeholder: 'Describe your project or paste your idea-to-spec…',
      offlineExample:
        'Interviewer: Which three things must the first version do, and why each? What will you deliberately not build yet? What could make this fail — users, time, data? What number would tell you it is working? Which of these are you sure about, and which are guesses?',
    },
    turn: {
      heading: 'Write your one-page PRD',
      instructions:
        'Write the PRD for your project on one page. Keep must-haves to the few the product needs; name what is out of scope.',
      placeholder: 'Your one-page PRD…',
      template:
        'Problem and context:\nTarget user:\nGoal:\nMust-haves:\n- \nNice-to-haves:\n- \nOut of scope:\n- \nConstraints and assumptions:\nRisks:\nSuccess measures:\nOpen questions:\n',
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
    chat: {
      mode: 'interviewer',
      focus: interview('User Stories and Flow', 'user stories and flow'),
      intro:
        'Describe the main thing a user does in your product. The interviewer asks about users, goals and what can go wrong. Then write your stories and flow.',
      starters: [
        'The main thing users do in my habit app is tick off a habit.',
        'In my lending site, a neighbour borrows a drill.',
        'A student adds an assignment deadline.',
      ],
      placeholder: 'Describe the main thing a user does…',
      offlineExample:
        'Interviewer: Who is doing this — what kind of user? Why do they want to? How would you check that it worked, from the screen? What do they see the very first time, when there is nothing yet? What happens if something fails, for example no internet?',
    },
    turn: {
      heading: 'Write your stories and flow',
      instructions:
        'Write 3 to 5 user stories with acceptance criteria, then the main flow step by step, including an empty or error state.',
      placeholder: 'Your user stories and flow…',
      template:
        'Story 1: As a [user], I want [capability], so that [benefit].\nAcceptance criteria:\n- \n\nStory 2:\n\nMain flow:\n1. Start state:\n2. User action:\n3. System response:\n4. Next screen:\n5. Done when:\n\nEmpty state:\nError state:\n',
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
    chat: {
      mode: 'critic',
      focus: `MVP Cutter practice. The learner shares their planned feature list. Challenge it like a critic: for each feature ask whether it produces evidence for the key assumption, point out features that can wait, and push for a "cut it in half" pass. Do not make the list for them. Use fictional placeholders only.`,
      intro:
        'Paste your planned feature list. The critic challenges what is really needed. Then write your prioritised MVP list.',
      starters: [
        'My habit app: habits, streaks, reminders, friends, badges, charts, dark mode, export.',
        'My lending site: listings, search, chat, ratings, maps, payments, insurance.',
        'My deadline app: deadlines, calendar sync, reminders, groups, file uploads, grades.',
      ],
      placeholder: 'Paste your planned feature list…',
      offlineExample:
        'Critic: Eight features for a first version. Which single assumption are you testing — that people will tick habits daily? Then do friends, badges, export and dark mode give you any evidence about that? If you cut the list in half, which four stay, and why is each one necessary?',
    },
    turn: {
      heading: 'Write your MVP list',
      instructions:
        'State the core user, problem, key assumption and learning criterion, then sort features into Essential (with a reason each), Nice-to-have and Out of scope.',
      placeholder: 'Your prioritised MVP list…',
      template:
        'Core user:\nCore problem:\nKey assumption:\nHow we will learn (observable):\n\nEssential (why each):\n- \nNice-to-have:\n- \nOut of scope:\n- \n',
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
    chat: {
      mode: 'interviewer',
      focus: interview('Data Modeler', 'data model'),
      intro:
        'Describe what your product needs to remember. The interviewer asks about the things, their details and how they connect. Then write your data model.',
      starters: [
        'My habit app needs to remember users, habits and each day a habit was done.',
        'My lending site has people, tools and loans.',
        'My deadline app has students, courses and assignments.',
      ],
      placeholder: 'Describe what your product needs to remember…',
      offlineExample:
        'Interviewer: What are the main "things" — users, habits, check-ins? For each, what details must you store, and which can you leave out? Can one user have many habits? How will a check-in point to its habit? Is there anything personal you could avoid storing?',
    },
    turn: {
      heading: 'Write your data model',
      instructions:
        'Write a table for each entity with its columns, an ID, and foreign keys for relationships. SQL or a simple table list are both fine. Note what you deliberately do not store.',
      placeholder: 'Your data model (SQL or tables)…',
      template:
        'CREATE TABLE users (\n  id INTEGER PRIMARY KEY,\n  display_name TEXT NOT NULL\n);\n\nCREATE TABLE ... (\n  id INTEGER PRIMARY KEY,\n  user_id INTEGER NOT NULL REFERENCES users(id)\n);\n\n-- Not stored on purpose:\n',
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
    chat: {
      mode: 'interviewer',
      focus: interview('Wireframe Board', 'wireframes'),
      intro:
        'Describe the main flow of your product. The interviewer asks about screens, controls and states. Then sketch your wireframes in text.',
      starters: [
        'The habit list screen and adding a new habit.',
        'Browsing tools and asking to borrow one.',
        'The deadline list and the add-deadline form.',
      ],
      placeholder: 'Describe the screens of your main flow…',
      offlineExample:
        'Interviewer: What is the first screen the user sees? What are its main regions — header, list, actions? What does a button do and where does it take them? What does the screen show when there is nothing yet, or when saving fails? How would a screen reader announce the main button?',
    },
    turn: {
      heading: 'Sketch your wireframes',
      instructions:
        'Sketch each screen of the main flow in text: regions, controls and what each control does. Add the empty and error states, and label controls for accessibility.',
      placeholder: 'Your text wireframes…',
      template:
        'Screen 1: [name]\n+---------------------------+\n| Header: [title]           |\n| [main region]             |\n| [Button: label] -> Screen 2 |\n+---------------------------+\nEmpty state:\nError state:\n\nScreen 2: [name]\n',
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
    chat: {
      mode: 'careless-assistant',
      focus:
        'Stack Explorer practice. For the learner project, confidently recommend a technology stack in a short list with one line each. Make it too complex for the need (for example microservices, several databases, Kubernetes for a small app), include one trendy or unverified package name, and give no trade-offs or alternatives. Never point out these problems.',
      intro:
        'Describe your project and its constraints. The AI recommends a stack that is too much. Then tell the Guide what you would really choose and why.',
      starters: [
        'A small habit tracker for me and a few friends, built by a beginner.',
        'A neighbourhood tool-lending site for about 200 people.',
        'A deadline reminder app for one school class.',
      ],
      placeholder: 'Describe your project and its constraints…',
      offlineExample:
        'For your habit tracker I recommend:\n- **Frontend:** Next.js with the brand-new `react-hyperstate` package\n- **Backend:** three microservices (users, habits, notifications)\n- **Databases:** PostgreSQL plus MongoDB plus Redis\n- **Hosting:** Kubernetes on AWS\n- **Messaging:** Kafka for reminders',
    },
    turn: {
      heading: 'Choose your stack',
      instructions:
        'Judge each suggestion against the project’s needs. Flag what is too complex or unverified. Compare two plausible options, make a provisional choice, and name the trade-offs and when you would revisit it.',
      placeholder: 'What is overkill and why · two options compared · your choice and trade-offs',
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
    chat: {
      mode: 'interviewer',
      focus: interview('Stack Chooser', 'architecture one-pager'),
      intro:
        'Describe your product and the stack you are leaning towards. The interviewer asks about parts, data flow and reasons. Then write your architecture one-pager.',
      starters: [
        'My habit app will be a web front end with a small backend and a database.',
        'My lending site needs accounts, listings and messages.',
        'My deadline app should send reminders by email.',
      ],
      placeholder: 'Describe your product and stack…',
      offlineExample:
        'Interviewer: What are the main parts of the system and what is each responsible for? Walk me through one request from the browser to the database and back. Which outside services are involved, and what data goes to them? Why this database rather than another? Which choices are still provisional?',
    },
    turn: {
      heading: 'Write your architecture one-pager',
      instructions:
        'Describe the purpose, the main parts and their responsibilities, a numbered data flow, third-party services and what data leaves the system, the stack with a reason for each choice, and what is provisional.',
      placeholder: 'Your architecture one-pager…',
      template:
        'Purpose:\nMain parts and responsibilities:\n- \nData flow:\n1. \n2. \nThird-party services (and data that leaves the system):\nStack and why:\n- \nConstraints:\nProvisional / to revisit:\n',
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
