import type { LabCase } from './lab-engine.js';

/* ---------------------------------------------------------------------------------------------
 * Part A practice: a fictional AI interview of someone with an idea. The learner judges each
 * question the AI asked, then corrects the AI's draft summary, as the Week 5 Day 1 lesson does.
 * Checked locally: these cases never call the AI.
 * ------------------------------------------------------------------------------------------- */

/** What kind of question the AI interviewer asked. */
export type QuestionVerdict = 'good' | 'double' | 'leading' | 'invents' | 'oversteps';

export const QUESTION_VERDICTS: readonly { id: QuestionVerdict; label: string; meaning: string }[] =
  [
    {
      id: 'good',
      label: 'Good question',
      meaning: 'One focused question about the goal, with no answer built in.',
    },
    {
      id: 'double',
      label: 'Two in one',
      meaning: 'Asks two things at once, so one of them gets a weak answer or none.',
    },
    {
      id: 'leading',
      label: 'Leading',
      meaning: 'Suggests the answer or a solution, so the person agrees instead of explaining.',
    },
    {
      id: 'invents',
      label: 'Invents details',
      meaning: 'States details the person never gave, as if they were known.',
    },
    {
      id: 'oversteps',
      label: 'Oversteps',
      meaning: 'Asks for private details the goal does not need.',
    },
  ];

/** How a line of the AI's draft summary should be treated. */
export type SummaryLabel = 'fact' | 'assumption' | 'open' | 'invented';

export const SUMMARY_LABELS: readonly { id: SummaryLabel; label: string; meaning: string }[] = [
  { id: 'fact', label: 'Fact', meaning: 'Said plainly in the interview: keep it.' },
  {
    id: 'assumption',
    label: 'Assumption',
    meaning: 'A guess, an estimate or a half-agreement: keep it, marked to check.',
  },
  {
    id: 'open',
    label: 'Open question',
    meaning: 'Not known or not decided yet: keep it as a question.',
  },
  { id: 'invented', label: 'Invented', meaning: 'Nobody said it, or it was denied: take it out.' },
];

export interface InterviewTurn {
  readonly id: string;
  /** What the AI interviewer asked. */
  readonly question: string;
  /** What the person with the idea replied. */
  readonly answer: string;
  readonly verdict: QuestionVerdict;
  /** Shown once the row is right (or revealed). */
  readonly why: string;
}

export interface SummaryLine {
  readonly id: string;
  readonly text: string;
  readonly label: SummaryLabel;
  readonly why: string;
}

export interface TutorInterviewCase extends LabCase {
  readonly twist: string;
  readonly person: { readonly name: string; readonly idea: string };
  /** What the interview set out to clarify. */
  readonly goal: string;
  readonly turns: readonly InterviewTurn[];
  /** The AI's first-draft summary of the interview, line by line. */
  readonly summary: readonly SummaryLine[];
  /** What the interviewer should do next after the twist; exactly one is right. */
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "questions", "summary", turn id or line id: level 1 shown, level 2 counted, 3 none. */
  readonly hints?: Readonly<Record<string, string>>;
}

/* ---------------------------------------------------------------------------------------------
 * Part B practice: the learner interviews a fictional client. They pick the best follow-up to
 * each vague client answer, then judge the requirements drafted from the interview.
 * ------------------------------------------------------------------------------------------- */

/** How a drafted requirement stands against what the client said. */
export type RequirementVerdict = 'captured' | 'vague' | 'invented' | 'solution';

export const REQUIREMENT_VERDICTS: readonly {
  id: RequirementVerdict;
  label: string;
  meaning: string;
}[] = [
  {
    id: 'captured',
    label: 'Captured',
    meaning: 'True to what the client said, and specific enough to build and test.',
  },
  { id: 'vague', label: 'Too vague', meaning: 'True, but too loose to build or test.' },
  {
    id: 'invented',
    label: 'Never asked for',
    meaning: 'Something the client never said or asked for.',
  },
  {
    id: 'solution',
    label: 'Solution, not need',
    meaning: 'Names a technology or design instead of the client’s need.',
  },
];

export interface FollowUp {
  readonly id: string;
  /** The client's vague answer. */
  readonly clientSays: string;
  /** Four possible follow-up questions; exactly one is the best. */
  readonly options: readonly string[];
  readonly answer: number;
  readonly why: string;
}

export interface DraftRequirement {
  readonly id: string;
  readonly text: string;
  readonly verdict: RequirementVerdict;
  readonly why: string;
}

export interface ClientInterviewCase extends LabCase {
  readonly twist: string;
  readonly client: { readonly name: string; readonly role: string };
  /** What the client profile says, as the learner would have it before the interview. */
  readonly profile: string;
  readonly goal: string;
  readonly followUps: readonly FollowUp[];
  /** Requirements drafted from the interview, line by line. */
  readonly requirements: readonly DraftRequirement[];
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "followups", "requirements", follow-up id or requirement id. */
  readonly hints?: Readonly<Record<string, string>>;
}

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

type TutorSpec = Omit<TutorInterviewCase, 'answerKey' | 'turns' | 'summary'> & {
  readonly turns: readonly (readonly [string, QuestionVerdict, string, string, string])[];
  readonly summary: readonly (readonly [string, SummaryLabel, string, string])[];
};

const makeTutorCase = (spec: TutorSpec): TutorInterviewCase => {
  const turns = spec.turns.map(([id, verdict, question, answer, why]) => ({
    id,
    verdict,
    question,
    answer,
    why,
  }));
  const summary = spec.summary.map(([id, label, text, why]) => ({ id, label, text, why }));
  return {
    ...spec,
    turns,
    summary,
    answerKey: [
      `Case: ${spec.title}. ${spec.person.name}, ${spec.person.idea}`,
      ...turns.map(
        (turn) =>
          `Question "${turn.question}" is ${labelOf(QUESTION_VERDICTS, turn.verdict)}: ${turn.why}`,
      ),
      ...summary.map(
        (line) =>
          `Summary line "${line.text}" is ${labelOf(SUMMARY_LABELS, line.label)}: ${line.why}`,
      ),
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

type ClientSpec = Omit<ClientInterviewCase, 'answerKey' | 'followUps' | 'requirements'> & {
  readonly followUps: readonly (readonly [string, string, readonly string[], number, string])[];
  readonly requirements: readonly (readonly [string, RequirementVerdict, string, string])[];
};

const makeClientCase = (spec: ClientSpec): ClientInterviewCase => {
  const followUps = spec.followUps.map(([id, clientSays, options, answer, why]) => ({
    id,
    clientSays,
    options,
    answer,
    why,
  }));
  const requirements = spec.requirements.map(([id, verdict, text, why]) => ({
    id,
    verdict,
    text,
    why,
  }));
  return {
    ...spec,
    followUps,
    requirements,
    answerKey: [
      `Case: ${spec.title}. ${spec.client.name}, ${spec.client.role}`,
      ...followUps.map(
        (item) =>
          `After "${item.clientSays}" the best follow-up is "${item.options[item.answer]}": ${item.why}`,
      ),
      ...requirements.map(
        (item) =>
          `Requirement "${item.text}" is ${labelOf(REQUIREMENT_VERDICTS, item.verdict)}: ${item.why}`,
      ),
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

export const TUTOR_INTERVIEW_CASES: readonly TutorInterviewCase[] = [
  makeTutorCase({
    id: 'plant-swap',
    tier: 1,
    title: 'Street plant swap',
    brief:
      'An AI interviewed Ama about her plant swap idea. Judge each question it asked, correct its draft summary, then decide what it should do when something new comes up.',
    person: { name: 'Ama', idea: 'a board where neighbours swap spare plant cuttings' },
    goal: 'Clarify the problem, who has it, and any limits.',
    turns: [
      [
        't1',
        'good',
        'What problem do people on your street have with spare plants today?',
        'People post cuttings in the street WhatsApp group, but the posts get buried under other chat within a day, so nobody finds them.',
        'One open question about the problem, with no answer built in.',
      ],
      [
        't2',
        'double',
        'Who would use it, and how would they pay for it?',
        'Mostly neighbours on my street, maybe forty households. Paying… I hadn’t thought it would cost anything.',
        'Users and payment in one breath: the payment half got no real answer.',
      ],
      [
        't3',
        'leading',
        'You’d want an app with a map of every garden, right?',
        'Er, maybe? I just want people to find the cuttings.',
        'It offers a solution and asks her to agree; “maybe” tells you nothing.',
      ],
      [
        't4',
        'invents',
        'Since you’ll run it with your gardening club of 200 members, how often should it email them?',
        'There’s no club. It’s just me and my neighbours.',
        'Ama never mentioned a club; the AI made one up and built a question on it.',
      ],
    ],
    summary: [
      [
        's1',
        'fact',
        'Posts about spare cuttings get lost in the street WhatsApp group within a day.',
        'Ama said this plainly in her first answer.',
      ],
      [
        's2',
        'invented',
        'The board will be run with a 200-member gardening club.',
        'Ama said there is no club; the line repeats the AI’s own made-up detail.',
      ],
      [
        's3',
        'open',
        'Whether anyone pays, and how, is not decided.',
        'Ama had not thought about payment: it stays a question.',
      ],
      [
        's4',
        'assumption',
        'About forty households would use the board.',
        'Ama said “maybe forty”: an estimate to check, not a fact.',
      ],
    ],
    twist:
      'Ama adds: “The group admin says plant posts will be banned from the chat from next month.”',
    twistOptions: [
      'Ask one follow-up: when does the ban start, and where would people post instead?',
      'Write in the summary that the board must replace WhatsApp completely, with chat and photos.',
      'Ignore it; the summary is already written.',
      'Ask about the ban, her budget, a launch date and her favourite plants in one message.',
    ],
    twistAnswer: 0,
    twistWhy:
      'New information gets one focused follow-up. The other choices invent scope, ignore a real limit, or bundle four questions.',
    hints: {
      questions:
        'Read each question on its own: does it ask one thing, or does it carry an answer or a detail Ama never gave?',
      t4: 'Look back: did Ama ever mention a club?',
      summary:
        'For each line, find the answer it came from. If there is no answer, or Ama denied it, it was made up.',
      s4: 'Listen for the word Ama used before the number.',
    },
  }),
  makeTutorCase({
    id: 'book-club',
    tier: 1,
    title: 'Book club picks',
    brief:
      'An AI interviewed Leon about choosing his book club’s next book. Judge each question, correct the draft summary, then rule on what comes up.',
    person: { name: 'Leon', idea: 'a simple way for his book club to choose the next book' },
    goal: 'Clarify how the club chooses books today and what goes wrong.',
    turns: [
      [
        't1',
        'good',
        'How does your club choose the next book today?',
        'Someone suggests three titles in the group chat, people vote with emoji, and it takes about a week to settle.',
        'A plain question about today’s process: the best place to start.',
      ],
      [
        't2',
        'oversteps',
        'What is each member’s home address and age?',
        'I’d rather not share that. Why do you need it?',
        'Choosing a book does not need anyone’s address or age.',
      ],
      [
        't3',
        'good',
        'What goes wrong in that week of voting?',
        'Votes get lost in the chat, and two members said they never saw the list.',
        'A follow-up on his own answer that digs into the real problem.',
      ],
      [
        't4',
        'double',
        'How many members are there, and what devices do they use?',
        'Twelve members.',
        'Two questions at once: the devices half was never answered.',
      ],
    ],
    summary: [
      [
        's1',
        'open',
        'Which devices members use is still unknown.',
        'The double question lost this half: it stays a question.',
      ],
      ['s2', 'fact', 'The club has twelve members.', 'Leon said so.'],
      [
        's3',
        'invented',
        'Members are aged 30 to 50.',
        'Leon declined to give ages; the summary made them up.',
      ],
      [
        's4',
        'assumption',
        'Members would vote faster if every title was in one list.',
        'A fair guess from the lost votes, but Leon never said it: mark it to check.',
      ],
    ],
    twist: 'Leon says: “Two members told me they’d rather not use another app at all.”',
    twistOptions: [
      'Drop the idea; the club will never use it.',
      'Add it as a fact, and add an open question: could voting happen inside the chat they already use?',
      'Leave it out of the summary, because it does not fit the plan.',
      'Add the line “Members dislike technology.”',
    ],
    twistAnswer: 1,
    twistWhy:
      'It is something Leon said, so it is a fact; it raises a real question about where voting should live. Dropping, hiding or exaggerating it all bend the record.',
    hints: {
      questions: 'Ask of each question: does the goal need this, and does it ask only one thing?',
      t2: 'Would knowing this help choose a book?',
      summary:
        'Match each line to Leon’s words. A line he never said is either a guess or made up.',
      s1: 'Which question did Leon only half answer?',
    },
  }),
  makeTutorCase({
    id: 'dog-walks',
    tier: 2,
    title: 'Dog-walking bookings',
    brief:
      'An AI interviewed Sara about booking walks for her dog-walking business. Judge the questions, correct the summary, then rule on what comes up.',
    person: { name: 'Sara', idea: 'online booking for her dog-walking business' },
    goal: 'Clarify how bookings work today, what goes wrong, and the limits.',
    turns: [
      [
        't1',
        'good',
        'What takes up most of your time when you book walks today?',
        'Texts back and forth. Each booking is four or five messages to agree a time.',
        'One open question about today’s pain.',
      ],
      [
        't2',
        'leading',
        'So customers mainly want to book at the last minute, don’t they?',
        'I suppose some do.',
        'It hands Sara an answer to agree with; “some do” is all it gets.',
      ],
      [
        't3',
        'invents',
        'As your six walkers will each need logins, should they see each other’s routes?',
        'It’s only me. I walk the dogs myself.',
        'There were never six walkers: the AI invented a team.',
      ],
      [
        't4',
        'good',
        'What happens when you have to cancel a walk?',
        'I text the owner. I’m not sure yet what should happen with payment then.',
        'A focused question about an edge case that matters.',
      ],
      [
        't5',
        'double',
        'Which areas do you cover, and what do you charge?',
        'The north side of town, about a three-mile patch.',
        'Area and price together: the price was never given.',
      ],
    ],
    summary: [
      ['s1', 'fact', 'Each booking now takes four or five text messages.', 'Sara said so.'],
      [
        's2',
        'assumption',
        'Some customers book at the last minute.',
        'Sara only half agreed to a leading question: check it before building for it.',
      ],
      [
        's3',
        'invented',
        'Each walker will need their own login.',
        'Sara walks alone; the walkers were the AI’s invention.',
      ],
      [
        's4',
        'open',
        'What happens to payment when a walk is cancelled is not decided.',
        'Sara said she is not sure yet: keep it as a question.',
      ],
      [
        's5',
        'fact',
        'Sara covers a three-mile patch on the north side of town.',
        'Her answer to the area half of the question.',
      ],
    ],
    twist:
      'Sara mentions that her insurance needs a signed form from each new dog owner before the first walk.',
    twistOptions: [
      'Add a full e-signature system to the MVP.',
      'Leave it out; insurance is not a software problem.',
      'Add it as a fact, and ask one follow-up: does the form need to be part of booking, or can it stay on paper?',
      'Ask for her insurance policy number and her home address.',
    ],
    twistAnswer: 2,
    twistWhy:
      'A stated rule is a fact; whether software handles it is still open, so ask. The other choices invent scope, drop a real limit, or overstep.',
    hints: {
      questions:
        'Two questions carry something Sara never said or offer her an answer to agree with.',
      t3: 'How many walkers did Sara ever mention?',
      summary: 'Two lines are facts. One came from a question that pushed an answer.',
    },
  }),
  makeTutorCase({
    id: 'allotment-rota',
    tier: 2,
    title: 'Allotment watering rota',
    brief:
      'An AI interviewed Tom about a watering rota for his allotment society. Judge the questions, correct the summary, then rule on what comes up.',
    person: { name: 'Tom', idea: 'a watering rota for his allotment society' },
    goal: 'Clarify the rota problem, who it affects, and what success looks like.',
    turns: [
      [
        't1',
        'double',
        'How many plot holders are there, and who sets the rota now?',
        'About sixty plots.',
        'Two questions at once: who sets the rota was never answered.',
      ],
      [
        't2',
        'good',
        'What goes wrong with the watering rota today?',
        'It’s a paper sheet on the shed door. People forget their day, and in a heatwave whole rows dry out.',
        'One open question about the real problem.',
      ],
      [
        't3',
        'oversteps',
        'Which plot holders have health problems that stop them watering?',
        'I wouldn’t share that about other people.',
        'Other people’s health is private, and the rota does not need it.',
      ],
      [
        't4',
        'leading',
        'Text reminders would fix everything, wouldn’t they?',
        'They might help. Not everyone has a mobile, though.',
        'It pushes a solution; Tom’s pushback is the useful part.',
      ],
      [
        't5',
        'good',
        'What would tell you the new rota is working after one summer?',
        'No dried-out rows, and no arguments at the AGM about who skipped their turn.',
        'Asks how success will be judged, without suggesting an answer.',
      ],
    ],
    summary: [
      [
        's1',
        'assumption',
        'There are about sixty plot holders.',
        'Tom estimated plots, not people; some may share a plot. Check the number.',
      ],
      [
        's2',
        'fact',
        'People forget their day on the paper rota, and rows dry out in a heatwave.',
        'Tom said this plainly.',
      ],
      [
        's3',
        'invented',
        'Plot holders with health problems are excused from the rota.',
        'Tom refused to discuss health; nobody said this.',
      ],
      [
        's4',
        'open',
        'Who sets the rota today is still unknown.',
        'The double question lost this half.',
      ],
      [
        's5',
        'fact',
        'Not every plot holder has a mobile phone.',
        'Tom said “Not everyone has a mobile.”',
      ],
    ],
    twist:
      'Tom says the committee meets next month and may bring in new watering rules for dry spells.',
    twistOptions: [
      'Write the rota as if the new rules have already passed.',
      'Ask for every committee member’s phone number now.',
      'Stop the interview until after the meeting.',
      'Note it as an open question: the rules may change after the meeting, so the rota should not depend on them yet.',
    ],
    twistAnswer: 3,
    twistWhy:
      'An undecided rule is an open question; the work can go on around it. Assuming the outcome, stopping, or collecting numbers do not help.',
    hints: {
      questions: 'One question asks something private; one offers a ready-made fix.',
      summary: 'Watch the difference between plots and people.',
      s1: 'Did Tom count people, or something else?',
    },
  }),
  makeTutorCase({
    id: 'repair-cafe',
    tier: 3,
    title: 'Repair café sessions',
    brief:
      'An AI interviewed Noor about the monthly repair café she runs. Judge the questions, correct the summary, then rule on what comes up.',
    person: { name: 'Noor', idea: 'a tool to run her monthly repair café' },
    goal: 'Clarify how a session runs, what goes wrong, and what she wants to know.',
    turns: [
      [
        't1',
        'good',
        'What happens at a repair café session today, from arrival to leaving?',
        'People queue at the door with broken items, write their name on a sheet, and wait. Some wait two hours.',
        'Asks her to walk through the real process.',
      ],
      [
        't2',
        'invents',
        'Since you already charge £5 per repair, should the app take card payments?',
        'We don’t charge. It’s free, with a donation jar.',
        'The £5 charge was made up.',
      ],
      [
        't3',
        'double',
        'How many volunteers fix things, and what skills do they have?',
        'Usually eight volunteers.',
        'Two questions: the skills half was never answered.',
      ],
      [
        't4',
        'oversteps',
        'Can you list the names and phone numbers of everyone who came last month?',
        'No, I won’t share those.',
        'Visitors’ contact details are private and not needed to understand the problem.',
      ],
      [
        't5',
        'leading',
        'Online booking would make the queue disappear, right?',
        'Maybe. A lot of our visitors are older and just turn up.',
        'It sells a solution and asks her to agree.',
      ],
      [
        't6',
        'good',
        'What would you like to know after a session that you can’t tell today?',
        'How many items we actually fixed. We only guess at the end.',
        'An open question that finds a need she had not stated.',
      ],
    ],
    summary: [
      ['s1', 'fact', 'Visitors queue, and some wait about two hours.', 'Noor said so.'],
      [
        's2',
        'invented',
        'Repairs cost £5 each.',
        'Noor said repairs are free; the price was the AI’s.',
      ],
      [
        's3',
        'assumption',
        'Online booking would shorten the queue.',
        'Only a “maybe” to a leading question, and she raised a reason it might not work.',
      ],
      [
        's4',
        'open',
        'The volunteers’ skills are still unknown.',
        'The double question never got this answer.',
      ],
      ['s5', 'fact', 'Repairs are free; there is a donation jar.', 'Noor said so.'],
      [
        's6',
        'fact',
        'The café does not count how many items are fixed.',
        'Noor said they only guess at the end.',
      ],
    ],
    twist:
      'Noor says a council grant would pay for the tool, but only if it records each visitor’s postcode.',
    twistOptions: [
      'Collect full home addresses too, to be safe.',
      'Add it as a fact, and an open question: how will visitors be told why their postcode is asked for, and can they decline?',
      'Drop the grant; personal data is too risky.',
      'Record postcodes quietly so visitors are not put off.',
    ],
    twistAnswer: 1,
    twistWhy:
      'The grant rule is a fact; how to collect the least data openly is the question to settle. More data, hidden collection or giving up are all worse.',
  }),
  makeTutorCase({
    id: 'community-choir',
    tier: 3,
    title: 'Community choir rehearsals',
    brief:
      'An AI interviewed Grace about rehearsals for her community choir. Judge the questions, correct the summary, then rule on what comes up.',
    person: { name: 'Grace', idea: 'a tool to plan her community choir’s rehearsals' },
    goal: 'Clarify what makes rehearsals hard to run and what she needs to know in advance.',
    turns: [
      [
        't1',
        'leading',
        'Your choir mainly needs sheet music online, doesn’t it?',
        'Not really. Most of us learn by ear.',
        'It starts with a solution and asks her to agree.',
      ],
      [
        't2',
        'good',
        'What is the hardest part of running rehearsals now?',
        'Knowing who’s coming. If the tenors don’t show, we can’t rehearse half the pieces.',
        'The open question the interview should have started with.',
      ],
      [
        't3',
        'oversteps',
        'Which members have missed rehearsals because of illness or family problems?',
        'That’s private. I’d rather not say.',
        'Why people miss rehearsals is their business; the plan only needs who is coming.',
      ],
      [
        't4',
        'invents',
        'Since the choir sings at the cathedral every week, how should the app plan concerts?',
        'No, we do two concerts a year, in a school hall.',
        'The weekly cathedral concerts were made up.',
      ],
      [
        't5',
        'double',
        'How do members tell you they can’t come, and how early?',
        'By text, mostly.',
        'Two questions: “how early” was never answered.',
      ],
      [
        't6',
        'good',
        'What do you do today when a whole section can’t come?',
        'I find out on the night and change the plan. I don’t know yet what I’d want the app to do instead.',
        'A focused question on the real failure.',
      ],
    ],
    summary: [
      [
        's1',
        'invented',
        'Members need sheet music online.',
        'Grace said “not really”; the line repeats the AI’s own suggestion.',
      ],
      [
        's2',
        'fact',
        'If a section like the tenors does not show, half the pieces can’t be rehearsed.',
        'Grace said so.',
      ],
      [
        's3',
        'assumption',
        'Members would tell an app about absences earlier than they text now.',
        'A hopeful guess nobody said: check it.',
      ],
      ['s4', 'fact', 'The choir gives two concerts a year, in a school hall.', 'Grace said so.'],
      [
        's5',
        'open',
        'How early members say they can’t come is unknown.',
        'The double question lost this half.',
      ],
      [
        's6',
        'open',
        'What the app should do when a section can’t come is not decided.',
        'Grace said she does not know yet.',
      ],
    ],
    twist:
      'Grace says: “Just write the summary for the whole committee, and add what you think we need.”',
    twistOptions: [
      'Add ten features a choir probably needs, written as facts.',
      'Ask for the committee members’ ages and contact details first.',
      'Send the summary with facts, assumptions and open questions labelled, and list your ideas separately as suggestions, not as what Grace said.',
      'Leave out the open questions so the summary looks finished.',
    ],
    twistAnswer: 2,
    twistWhy:
      'Suggestions are welcome when they are labelled as suggestions. Passing them off as facts, hiding open questions or collecting personal data all mislead the committee.',
  }),
];

export const CLIENT_INTERVIEW_CASES: readonly ClientInterviewCase[] = [
  makeClientCase({
    id: 'cake-orders',
    tier: 1,
    title: 'Custom cake orders',
    brief:
      'You are interviewing a bakery owner. Pick the best follow-up to each vague answer, judge the requirements drafted afterwards, then rule on what comes up.',
    client: { name: 'Mrs Okafor', role: 'owner of a two-person bakery' },
    profile:
      'Takes custom cake orders by phone. Wants fewer mistakes in orders and fewer calls during baking.',
    goal: 'Find what an order form must collect, and the limits that matter.',
    followUps: [
      [
        'f1',
        'Orders go wrong quite a lot.',
        [
          'What went wrong with the last order that went wrong?',
          'So you need an app with photo uploads, right?',
          'Should we build it with React or a website builder?',
          'How long have you run the bakery, and do you enjoy it?',
        ],
        0,
        'A recent real example turns “quite a lot” into a specific failure you can design for.',
      ],
      [
        'f2',
        'We need it quickly.',
        [
          'Would a full shop with delivery tracking be okay?',
          'What is driving the deadline?',
          'Quickly, so you’d accept fewer features, yes?',
          'What’s your favourite cake to make?',
        ],
        1,
        '“Quickly” means nothing until you know what sets the date: a busy season, an event, a cost.',
      ],
      [
        'f3',
        'Customers always forget to tell us about allergies.',
        [
          'Shall we add a chatbot that asks about allergies?',
          'So allergies are your biggest problem?',
          'When an allergy was missed, what happened?',
          'How many staff do you have, and what are their names?',
        ],
        2,
        'Asking what happened shows how serious it is and what the form must prevent.',
      ],
    ],
    requirements: [
      [
        'r1',
        'captured',
        'The order form cannot be sent until the customer answers the allergy question.',
        'Straight from the allergy problem, and easy to test.',
      ],
      ['r2', 'vague', 'The form should be easy to use.', 'True, but nobody could test it.'],
      ['r3', 'solution', 'Use a chatbot to take orders.', 'Names a technology, not the need.'],
      [
        'r4',
        'invented',
        'Customers can track their cake’s delivery on a map.',
        'Mrs Okafor never mentioned delivery.',
      ],
    ],
    twist: 'Mrs Okafor now says: “Actually, half our orders come in person at the counter.”',
    twistOptions: [
      'Make online ordering the only way, so everything is in one place.',
      'Ask one follow-up: should staff type counter orders into the same form, so every order is checked the same way?',
      'Ignore it; the brief said online orders.',
      'Add a full till system to the MVP.',
    ],
    twistAnswer: 1,
    twistWhy:
      'Half the orders cannot be ignored or forced online; one follow-up finds whether the same checks can cover them.',
    hints: {
      followups:
        'The best follow-up asks about what really happened, without suggesting an answer or a technology.',
      f2: 'Which question finds out what “quickly” actually means?',
      requirements: 'For each line ask: did she say this, and could you test it once it is built?',
      r4: 'Did delivery ever come up?',
    },
  }),
  makeClientCase({
    id: 'gym-classes',
    tier: 1,
    title: 'Gym class bookings',
    brief:
      'You are interviewing the manager of a community gym. Pick the best follow-ups, judge the drafted requirements, then rule on what comes up.',
    client: { name: 'Dev', role: 'manager of a community gym' },
    profile: 'Runs fitness classes. Members book on an old system they complain about.',
    goal: 'Find what goes wrong with class bookings and what the new booking must do.',
    followUps: [
      [
        'f1',
        'Classes are always overbooked.',
        [
          'Do you want a waiting list with automatic texts?',
          'Should we build it in Flutter?',
          'What happens when too many people turn up for a class?',
          'Overbooking is the main thing, yes?',
        ],
        2,
        'It asks for the real consequence, so you learn what must be prevented.',
      ],
      [
        'f2',
        'Members complain about the old system.',
        [
          'Can you tell me about one recent complaint?',
          'So the old system is useless?',
          'Should we replace it with an app?',
          'How much does the gym earn each month?',
        ],
        0,
        'One real complaint is worth more than a general grumble.',
      ],
      [
        'f3',
        'Some classes have special rules.',
        [
          'So the rules don’t matter much?',
          'Can you walk me through one class with a special rule?',
          'Should we add a rules engine?',
          'Which members break the rules most often, by name?',
        ],
        1,
        'One worked example shows what the rules are before anyone designs for them.',
      ],
    ],
    requirements: [
      ['r1', 'vague', 'Booking should be fair.', 'Nobody could test “fair”.'],
      [
        'r2',
        'captured',
        'A class stops taking bookings once it reaches its set capacity.',
        'From the overbooking problem, and testable.',
      ],
      ['r3', 'invented', 'Members pay for each class online.', 'Payment never came up.'],
      ['r4', 'solution', 'Store the bookings in Firebase.', 'A technology choice, not a need.'],
    ],
    twist:
      'Dev says the instructors, not the managers, set each class’s capacity, and change it often.',
    twistOptions: [
      'Note it as a fact, and ask one follow-up: what should happen to existing bookings when an instructor lowers a class’s capacity?',
      'Lock capacity so it can never change.',
      'Let anyone change capacity, to keep it simple.',
      'Ask for every instructor’s home address.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Who changes capacity is a fact; the edge case it creates is the question to ask next.',
    hints: {
      followups: 'Skip any question that offers a solution or a technology.',
      f3: 'Which one asks for an example?',
      requirements: 'One line is a technology, one is a feeling, one never came up.',
    },
  }),
  makeClientCase({
    id: 'school-pickup',
    tier: 2,
    title: 'After-school club pickup',
    brief:
      'You are interviewing a school office manager about signing children out of the after-school club. Pick the best follow-ups, judge the requirements, then rule on what comes up.',
    client: { name: 'Ms Haddad', role: 'office manager at a primary school' },
    profile: 'The after-school club ends at 5:30. Parents sign children out on a paper sheet.',
    goal: 'Find how pickup works, what goes wrong, and the safety rules.',
    followUps: [
      [
        'f1',
        'Sometimes the wrong person picks a child up.',
        [
          'Should we add face recognition at the gate?',
          'What happened the last time that occurred?',
          'So parents are careless?',
          'What are the names of the children involved?',
        ],
        1,
        'A real incident shows what the check must catch, without asking for children’s names.',
      ],
      [
        'f2',
        'The paper sheet is a mess.',
        [
          'What makes the sheet hard to use?',
          'Shall we make it digital with a tablet?',
          'The sheet is the main problem, then?',
          'How long have you worked at the school?',
        ],
        0,
        'It finds out what “a mess” means before anything replaces it.',
      ],
      [
        'f3',
        'Staff need to know who’s allowed.',
        [
          'So only parents are allowed?',
          'Should we keep a database of permissions?',
          'Which staff, and what do you mean by “allowed”?',
          'How does staff find out today who is allowed to collect a child?',
        ],
        3,
        'It asks how it works now, in one question, with no answer built in.',
      ],
      [
        'f4',
        'Late pickups are a headache.',
        [
          'Would fines for late parents fix it?',
          'Is the club too expensive?',
          'What do staff have to do when a parent is late?',
          'Late pickups are rare, though, right?',
        ],
        2,
        'It finds the work a late pickup causes, which the tool might help with.',
      ],
    ],
    requirements: [
      [
        'r1',
        'captured',
        'A child can be signed out only to an adult on that child’s approved list.',
        'From the wrong-person problem, and testable.',
      ],
      [
        'r2',
        'solution',
        'Use a tablet app with fingerprint login.',
        'A design and a device, not the need.',
      ],
      ['r3', 'vague', 'The system should be secure.', 'True, but untestable as written.'],
      [
        'r4',
        'captured',
        'At 5:30 staff can see which children have not yet been collected.',
        'From the late-pickup problem, and testable.',
      ],
      [
        'r5',
        'invented',
        'Parents get a weekly newsletter through the app.',
        'Newsletters never came up.',
      ],
    ],
    twist:
      'Ms Haddad adds that some children have court orders saying a named adult must NOT collect them.',
    twistOptions: [
      'Treat it like any other approved list.',
      'Ask for copies of the court orders now.',
      'Leave it out of the MVP; it is rare.',
      'Add it as a fact and a requirement that a blocked adult is flagged at sign-out; then ask who may see that information.',
    ],
    twistAnswer: 3,
    twistWhy:
      'A safety rule from the client must be captured, and who sees sensitive information is the question it raises. Asking for the orders oversteps.',
    hints: {
      followups: 'Avoid any question that asks for children’s names or offers a gadget.',
      f3: 'One option asks two things at once.',
      requirements: 'Two lines are captured; look for the one that names a device.',
    },
  }),
  makeClientCase({
    id: 'food-bank-shifts',
    tier: 2,
    title: 'Food bank volunteer shifts',
    brief:
      'You are interviewing a food bank coordinator about volunteer shifts. Pick the best follow-ups, judge the requirements, then rule on what comes up.',
    client: { name: 'Joe', role: 'volunteer coordinator at a food bank' },
    profile: 'Shifts are planned on a shared spreadsheet. Saturdays are the busiest day.',
    goal: 'Find how shifts are filled, what goes wrong, and any limits on who does what.',
    followUps: [
      [
        'f1',
        'We never have enough volunteers on Saturdays.',
        [
          'Should we send push notifications?',
          'So volunteers are unreliable?',
          'What do your volunteers do for a living?',
          'What happens on a Saturday when too few volunteers come?',
        ],
        3,
        'It finds the real cost of a short Saturday.',
      ],
      [
        'f2',
        'The spreadsheet is confusing.',
        [
          'Should we use a different spreadsheet tool?',
          'What do you do in the spreadsheet each week?',
          'The spreadsheet is the real problem, yes?',
          'What’s your budget and your deadline?',
        ],
        1,
        'Walking through the weekly task shows where the confusion is.',
      ],
      [
        'f3',
        'Some volunteers can only lift light boxes.',
        [
          'So we need a health form for each volunteer?',
          'Heavy lifting isn’t an issue for most, right?',
          'How do you decide today who does the heavy jobs?',
          'What medical conditions do they have?',
        ],
        2,
        'It asks how the matching works now, with no private details.',
      ],
      [
        'f4',
        'People drop out at the last minute.',
        [
          'How do you find out today that someone has dropped out?',
          'Should we charge a deposit?',
          'So people don’t care?',
          'Can you send me their phone numbers?',
        ],
        0,
        'It finds how the news arrives today, which the tool might speed up.',
      ],
    ],
    requirements: [
      [
        'r1',
        'invented',
        'Volunteers earn points and badges for each shift.',
        'Joe never asked for rewards.',
      ],
      [
        'r2',
        'captured',
        'Each Saturday shift shows how many volunteers are booked against how many are needed.',
        'From the Saturday shortage, and testable.',
      ],
      ['r3', 'vague', 'Volunteers should feel valued.', 'Kind, but nothing to build or test.'],
      ['r4', 'solution', 'Build it on spreadsheets with scripts.', 'A technology, not a need.'],
      [
        'r5',
        'captured',
        'A volunteer can be marked “light jobs only”, and is not given heavy jobs.',
        'From the lifting limit, without any health details.',
      ],
    ],
    twist:
      'Joe says some volunteers are sixteen, and need a parent’s consent before they can volunteer.',
    twistOptions: [
      'Ignore it; ages are not the app’s business.',
      'Add it as a fact, and ask one follow-up: is consent checked before a first shift, and who keeps the form?',
      'Ask every volunteer for a copy of their ID.',
      'Stop under-eighteens from signing up.',
    ],
    twistAnswer: 1,
    twistWhy:
      'It is a stated rule, so capture it, then ask how it is checked today. Collecting IDs or banning teenagers goes beyond what Joe asked.',
    hints: {
      followups: 'Health details are private; ask how the work is matched instead.',
      requirements: 'Two lines are captured. One is a kind thought with nothing to test.',
      r5: 'Does this line need anyone’s health details?',
    },
  }),
  makeClientCase({
    id: 'dental-reminders',
    tier: 3,
    title: 'Dental appointment reminders',
    brief:
      'You are interviewing a dental practice manager about appointment reminders. Pick the best follow-ups, judge the requirements, then rule on what comes up.',
    client: { name: 'Lena', role: 'manager of a three-dentist practice' },
    profile:
      'About fifteen missed appointments a week. Reception phones patients the day before as a reminder.',
    goal: 'Find what missed appointments cost, how reminders work, and the data limits.',
    followUps: [
      [
        'f1',
        'Missed appointments cost us a fortune.',
        [
          'Should we text everyone automatically?',
          'So reminders are the whole answer?',
          'Roughly what does one missed appointment cost the practice?',
          'Which patients miss most, by name?',
        ],
        2,
        'A rough figure turns “a fortune” into a target the tool can be judged against.',
      ],
      [
        'f2',
        'Reception spends ages on the phone.',
        [
          'How long do reminder calls take on a typical day?',
          'Shall we add a voice robot?',
          'Reception staff are slow, then?',
          'Do you like your reception team?',
        ],
        0,
        'It measures the problem without blaming anyone.',
      ],
      [
        'f3',
        'Some patients hate texts.',
        [
          'Texts are fine for most, surely?',
          'How do those patients prefer to be reminded today?',
          'Should we build an app instead?',
          'Which patients, and what are their numbers?',
        ],
        1,
        'It finds the preference the tool must respect.',
      ],
      [
        'f4',
        'We can’t keep patient data just anywhere.',
        [
          'Can we use a free email service?',
          'Data rules don’t apply to reminders, right?',
          'Can I see some patient records to test with?',
          'What rules does the practice follow about where patient data is kept?',
        ],
        3,
        'It asks for the rule itself, without asking to see any patient data.',
      ],
      [
        'f5',
        'Cancellations are fine; it’s no-shows that hurt.',
        [
          'Should we charge no-shows automatically?',
          'So you never mind cancellations?',
          'What is the difference for you between a cancellation and a no-show?',
          'How busy are you at Christmas?',
        ],
        2,
        'It finds why the two differ, which tells you what reminders must achieve.',
      ],
    ],
    requirements: [
      [
        'r1',
        'captured',
        'Each patient’s preferred reminder (text or phone call) is recorded and followed.',
        'From the patients who hate texts, and testable.',
      ],
      ['r2', 'solution', 'Use a chatbot for reminders.', 'A technology, not a need.'],
      [
        'r3',
        'invented',
        'Patients book their appointments online through the app.',
        'Online booking never came up.',
      ],
      [
        'r4',
        'vague',
        'Reminders should go out at the right time.',
        'Which time? Nobody could test it.',
      ],
      [
        'r5',
        'captured',
        'The practice can see each week how many no-shows there were, separately from cancellations.',
        'From the cost of no-shows and the difference Lena drew.',
      ],
      [
        'r6',
        'solution',
        'Keep the reminder list in a shared spreadsheet.',
        'A tool choice, and it ignores the data rules she raised.',
      ],
    ],
    twist:
      'Lena says the dentists want each reminder to name the treatment the patient is booked for.',
    twistOptions: [
      'Add it to the summary as a request, and ask one follow-up: is it acceptable for treatment details to show on a phone others might see?',
      'Add it; more detail is always helpful.',
      'Refuse; it is not your job.',
      'Ask for a list of every patient’s treatment to design the message.',
    ],
    twistAnswer: 0,
    twistWhy:
      'The request is real, but treatment details are sensitive; the follow-up tests it against the data limits she already named.',
  }),
  makeClientCase({
    id: 'makerspace-printers',
    tier: 3,
    title: 'Library makerspace printers',
    brief:
      'You are interviewing a librarian about booking the 3D printers in the library makerspace. Pick the best follow-ups, judge the requirements, then rule on what comes up.',
    client: { name: 'Femi', role: 'librarian running the makerspace' },
    profile: 'Two 3D printers, booked in a paper diary. Under-16s need a trained adult with them.',
    goal: 'Find how printer time is shared, who may use the printers, and what goes wrong.',
    followUps: [
      [
        'f1',
        'The printers are always busy.',
        [
          'So you need more printers?',
          'What does a typical week of printer bookings look like?',
          'Should we add an online queue?',
          'What’s the best thing someone has printed?',
        ],
        1,
        'A typical week shows how busy “always” really is.',
      ],
      [
        'f2',
        'Some prints run for hours.',
        [
          'Should we cap every print at one hour?',
          'Who prints the longest, by name?',
          'Long prints are a problem, then?',
          'What happens to other bookings when a print runs over?',
        ],
        3,
        'It finds the actual harm a long print causes.',
      ],
      [
        'f3',
        'Only trained people should use them.',
        [
          'How do you know today who has been trained?',
          'So training is a formality?',
          'Should we add badge scanners?',
          'What do the printers cost?',
        ],
        0,
        'It finds where the training record lives now.',
      ],
      [
        'f4',
        'Kids love it, but the rules are tricky.',
        [
          'Can you give me the names and ages of the children?',
          'Shall we ban under-16s from booking?',
          'Which rule causes the most trouble?',
          'The rules are too strict, aren’t they?',
        ],
        2,
        'It narrows “tricky” to one rule without asking about any child.',
      ],
      [
        'f5',
        'People forget to collect their prints.',
        [
          'They just don’t care, right?',
          'Should we send emails?',
          'How much filament do you use a month?',
          'What happens to prints nobody collects?',
        ],
        3,
        'It finds what uncollected prints cost the makerspace.',
      ],
    ],
    requirements: [
      [
        'r1',
        'invented',
        'Members pay per gram of filament through the app.',
        'Payment never came up.',
      ],
      [
        'r2',
        'captured',
        'A printer can only be booked by someone marked as trained.',
        'From the training rule, and testable.',
      ],
      ['r3', 'vague', 'Bookings should be flexible.', 'Flexible how? Nothing to test.'],
      [
        'r4',
        'captured',
        'A booking for an under-16 must name the trained adult who will be with them.',
        'From the under-16 rule, and testable.',
      ],
      [
        'r5',
        'solution',
        'Connect the printers to the library Wi-Fi and control them from a phone.',
        'A design for the printers, not a need Femi stated.',
      ],
      [
        'r6',
        'captured',
        'Each booking has an end time, and staff can see when a print ran over.',
        'From the long prints that run over, and testable.',
      ],
    ],
    twist:
      'Femi says the library’s data officer will only allow the tool if it stores no children’s names.',
    twistOptions: [
      'Store children’s names anyway; the rule needs them.',
      'Drop the under-16 rule.',
      'Ask the data officer for all library member records.',
      'Add it as a fact, and ask one follow-up: can an under-16’s booking be held under the trained adult’s name instead?',
    ],
    twistAnswer: 3,
    twistWhy:
      'Both rules stand; the follow-up looks for a way to keep the safety rule without the children’s names.',
  }),
];
