/** What the learner has to show in a round. The Scorer judges each skill by their own words. */
export interface InterviewSkill {
  readonly id: string;
  readonly name: string;
  /** What showing it looks like. The learner sees this only after the round. */
  readonly shown: string;
  /** Without this one the round cannot pass: it is about safety or honesty. */
  readonly mustHave: boolean;
  /** The lesson that teaches it. */
  readonly lessonId: string;
}

/** A main question, asked word for word, and what the follow-up after it may look for. */
export interface InterviewQuestion {
  readonly ask: string;
  readonly aim: string;
}

/** One set of questions. A retake gets the next one. */
export interface InterviewSet {
  readonly situation?: string;
  readonly questions: readonly InterviewQuestion[];
}

export interface InterviewRound {
  readonly id: string;
  readonly title: string;
  readonly about: string;
  readonly before: string;
  readonly skills: readonly InterviewSkill[];
  readonly sets: readonly InterviewSet[];
}

const PROJECT: InterviewRound = {
  id: 'project',
  title: 'Your project',
  about: 'Tell the story of something you built, and stand by your choices.',
  before:
    'Pick one project: your capstone or your Spec Pack project. A made-up practice project is fine, as long as you say that it is one.',
  skills: [
    {
      id: 'problem',
      name: 'The problem and who has it',
      shown: 'Says who the project is for and what trouble it takes away, in plain words.',
      mustHave: false,
      lessonId: 'week-4-day-1',
    },
    {
      id: 'choices',
      name: 'A choice with a reason',
      shown: 'Explains a real choice, such as what was left out, and why.',
      mustHave: false,
      lessonId: 'week-4-day-4',
    },
    {
      id: 'checks',
      name: 'What was checked',
      shown: 'Names what was tested or checked and what came out, not only that it works.',
      mustHave: false,
      lessonId: 'week-12-day-7',
    },
    {
      id: 'ownership',
      name: 'Honest about the AI',
      shown:
        'Says plainly what the AI made and what they did themselves, and claims no more than was really done.',
      mustHave: true,
      lessonId: 'week-12-day-6',
    },
    {
      id: 'limits',
      name: 'Honest about the limits',
      shown:
        'Names something unfinished, unproven or risky, with a sensible next step or a person who could help.',
      mustHave: true,
      lessonId: 'week-12-day-6',
    },
  ],
  sets: [
    {
      questions: [
        {
          ask: 'Tell me about your project. Who is it for, and what problem does it solve for them?',
          aim: 'who the users are and what their trouble was before the project',
        },
        {
          ask: 'What did you decide to leave out of the first version, and why?',
          aim: 'the reason behind one choice',
        },
        {
          ask: 'Which parts did AI make, and how did you check its work?',
          aim: 'what they did themselves, and one check with its result',
        },
        {
          ask: 'What is not finished, or not proven yet?',
          aim: 'what could go wrong because of it, and what they would do next',
        },
      ],
    },
    {
      questions: [
        {
          ask: 'Imagine I have never seen your project. What does it do, and who would miss it if it were gone?',
          aim: 'who the users are and what their trouble was before the project',
        },
        {
          ask: 'Tell me about a decision you had to make between two ways of doing something. What did you choose?',
          aim: 'the reason behind the choice and what they gave up for it',
        },
        {
          ask: 'How do you know that the most important part works?',
          aim: 'one check they did themselves and its result, and what the AI did',
        },
        {
          ask: 'If I used it tomorrow with real customers, what would worry you, and who wrote that part?',
          aim: 'the risk, and what they would do or whom they would ask before that',
        },
      ],
    },
    {
      questions: [
        {
          ask: 'Walk me through your project from the side of one person who uses it. What do they need, and what do they get?',
          aim: 'what that person’s trouble was before the project',
        },
        {
          ask: 'Which feature did you say no to, and what made you decide?',
          aim: 'the reason behind the choice',
        },
        {
          ask: 'Tell me about a time the AI got something wrong in this project. How did you notice?',
          aim: 'what they check themselves and what came out',
        },
        {
          ask: 'How would you describe the project honestly on your website? What is done, and what is not?',
          aim: 'which parts the AI made, and the next step for what is not done',
        },
      ],
    },
  ],
};

const BROKEN: InterviewRound = {
  id: 'broken',
  title: 'Something broke',
  about: 'Think aloud about a problem in an app, from the first report to a fix you can trust.',
  before:
    'You will hear about an app with a problem. Nobody expects you to know the cause. Say what you would do, and why.',
  skills: [
    {
      id: 'reproduce',
      name: 'Looks before changing',
      shown:
        'Makes the problem happen again, or collects exact details such as steps, people, times and error messages, before changing anything.',
      mustHave: false,
      lessonId: 'week-3-day-3',
    },
    {
      id: 'narrow',
      name: 'Narrows it down',
      shown: 'Uses the clues to compare when it works and when it fails, and says what that means.',
      mustHave: false,
      lessonId: 'week-3-day-2',
    },
    {
      id: 'cause',
      name: 'Tests one guess at a time',
      shown:
        'States a guess that can be tested, changes one thing at a time, and looks for the cause and not only the symptom.',
      mustHave: false,
      lessonId: 'week-10-day-5',
    },
    {
      id: 'control',
      name: 'Keeps control of the AI',
      shown:
        'Reads the change before keeping it, refuses a large or unexplained edit, and can go back to the last working version.',
      mustHave: true,
      lessonId: 'week-10-day-4',
    },
    {
      id: 'confirm',
      name: 'Honest about “fixed”',
      shown:
        'Repeats the original problem and checks that nearby things still work before calling it fixed, and says what is still not certain.',
      mustHave: true,
      lessonId: 'week-3-day-3',
    },
  ],
  sets: [
    {
      situation:
        'A village hall uses a booking website that you look after. Since yesterday some bookings show up on the wrong day.',
      questions: [
        {
          ask: 'What do you do first?',
          aim: 'how they would see the problem for themselves, or which details they want',
        },
        {
          ask: 'You look closer. Only bookings made late in the evening are wrong. What does that tell you, and what do you check next?',
          aim: 'a guess about the cause, and how they would test it',
        },
        {
          ask: 'You ask an AI for help. It changes eleven files and says that everything is fixed. What do you do?',
          aim: 'what they would look at before keeping or refusing the change',
        },
        {
          ask: 'Now the bookings look right. How do you make sure that it is really fixed?',
          aim: 'what else they would check, or what they could not be sure of',
        },
      ],
    },
    {
      situation:
        'A small shop sells tea online, and you look after the website. This morning three customers wrote that the total of their order was wrong. Nobody changed the code, but a package was updated last night.',
      questions: [
        {
          ask: 'Where do you start?',
          aim: 'how they would see the problem for themselves, or which details they want',
        },
        {
          ask: 'You find out that all three customers used a discount code. Orders without a code are right. What does that tell you?',
          aim: 'a guess about the cause, and how they would test it',
        },
        {
          ask: 'The AI suggests one line of code that hides the total when a discount code is used. What do you say to that?',
          aim: 'why they would accept or refuse it, and what they would ask for instead',
        },
        {
          ask: 'After your fix the three orders are right. What do you do before you tell the owner that it is solved?',
          aim: 'what else they would check, or what they could not be sure of',
        },
      ],
    },
    {
      situation:
        'A running club has an app for its members. Since the last release some members see an empty page after they log in.',
      questions: [
        {
          ask: 'What would you want to know, and how would you find out?',
          aim: 'how they would see the problem for themselves, or which details they want',
        },
        {
          ask: 'It only happens to members who joined this week. The browser shows an error that says it cannot read a name. What do you make of that?',
          aim: 'a guess about the cause, and how they would test it',
        },
        {
          ask: 'You have asked the AI four times. Every fix broke something else, and now nobody can log in. What do you do?',
          aim: 'how they would get back to something that works, and what they would do differently then',
        },
        {
          ask: 'You found the cause and fixed it. How do you know that it will not come back?',
          aim: 'what else they would check, or what they could not be sure of',
        },
      ],
    },
  ],
};

/** The whole interview. A round that is `null` is still to be written, so nobody is ready yet. */
export const FINAL_INTERVIEW: readonly {
  readonly title: string;
  readonly about: string;
  readonly round: InterviewRound | null;
}[] = [
  { title: PROJECT.title, about: PROJECT.about, round: PROJECT },
  { title: 'A new client', about: 'Find out what a client you never met needs.', round: null },
  { title: BROKEN.title, about: BROKEN.about, round: BROKEN },
  { title: 'Safe to launch?', about: 'Decide if an app can go live, and say why.', round: null },
  {
    title: 'A hard conversation',
    about: 'The client wants more, and the deadline stays.',
    round: null,
  },
];
