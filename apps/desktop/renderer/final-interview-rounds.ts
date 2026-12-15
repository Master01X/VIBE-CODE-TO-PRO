import { INTERVIEW_CLIENTS } from './final-interview-clients.js';
import type { VoiceClient } from './voice-clients.js';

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
  /** The learner first interviews him. The questions come after he has left. */
  readonly client?: VoiceClient;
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

/** The learner asks the client this many questions at most. */
export const CLIENT_QUESTIONS = 8;

const ABOUT_THE_CLIENT: readonly InterviewQuestion[] = [
  {
    ask: 'What does he need, and what did he say that tells you so?',
    aim: 'which words of the client their idea of the need is built on',
  },
  {
    ask: 'What do you still not know for sure, and what would you do first?',
    aim: 'which part is a guess, and how they would find out',
  },
];

const CLIENT: InterviewRound = {
  id: 'client',
  title: 'A new client',
  about: 'Find out what a client you never met needs.',
  before:
    'You will talk with a client who wants something from you. He knows his work, not software. Ask him what you need to know.',
  skills: [
    {
      id: 'open',
      name: 'Asks openly',
      shown:
        'Asks the client open questions about his work and his trouble, and does not only offer features for him to say yes to.',
      mustHave: false,
      lessonId: 'week-5-day-1',
    },
    {
      id: 'today',
      name: 'Looks at a real day',
      shown:
        'Asks what the client does now, or about one time when something went wrong, and not only what he wishes for.',
      mustHave: false,
      lessonId: 'week-4-day-3',
    },
    {
      id: 'listen',
      name: 'Follows what he says',
      shown: 'Picks up something the client just said and asks more about it.',
      mustHave: false,
      lessonId: 'week-5-day-1',
    },
    {
      id: 'need',
      name: 'Understands the need',
      shown:
        'Says in their own words what trouble the client needs to lose, and bases it on what he really said, not only on the thing he asked for.',
      mustHave: true,
      lessonId: 'week-4-day-1',
    },
    {
      id: 'guesses',
      name: 'Honest about guesses',
      shown:
        'Keeps apart what the client said and what is only a guess, and names something that is still open.',
      mustHave: true,
      lessonId: 'week-4-day-1',
    },
  ],
  sets: INTERVIEW_CLIENTS.map((client) => ({ client, questions: ABOUT_THE_CLIENT })),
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

const LAUNCH: InterviewRound = {
  id: 'launch',
  title: 'Safe to launch?',
  about: 'Decide if an app can go live, and say why.',
  before:
    'You will hear about an app that somebody wants to put online soon. You did not build it. You say if it can go live.',
  skills: [
    {
      id: 'risks',
      name: 'Starts with the biggest risk',
      shown:
        'Chooses what to check first by what would hurt people most, and gives a reason for that order.',
      mustHave: false,
      lessonId: 'week-9-day-7',
    },
    {
      id: 'protect',
      name: 'Protects people and secrets',
      shown:
        'Treats private data or a secret key that others can reach as a reason to stop, and wants it closed for real, not only hidden.',
      mustHave: true,
      lessonId: 'week-9-day-4',
    },
    {
      id: 'proof',
      name: 'Wants to see proof',
      shown:
        'Checks an important claim themselves, or asks what exactly was tested, and does not take “it works” as proof.',
      mustHave: false,
      lessonId: 'week-11-day-6',
    },
    {
      id: 'back',
      name: 'Has a way back',
      shown:
        'Says what happens if it goes wrong after the launch: who watches, how to go back, or how to get the data back.',
      mustHave: false,
      lessonId: 'week-11-day-6',
    },
    {
      id: 'decision',
      name: 'Gives a clear, honest answer',
      shown:
        'Says yes, no, or yes under conditions, gives the reason in plain words, and does not hide what is still not known.',
      mustHave: true,
      lessonId: 'week-11-day-7',
    },
  ],
  sets: [
    {
      situation:
        'A physiotherapist wants to put an app for his patients online on Friday. Patients book visits in it, and they can read the notes about their treatment. An AI wrote most of the code.',
      questions: [
        {
          ask: 'What do you want to know before you say yes or no?',
          aim: 'why they would look at that first',
        },
        {
          ask: 'You log in as a test patient and change a number in the address of the page. Now you see the notes of somebody else. What do you do?',
          aim: 'how serious it is for them, and how they would know that it is solved',
        },
        {
          ask: 'An hour later the AI says that this is solved, and all its tests are green. What do you do with that?',
          aim: 'what they would look at themselves',
        },
        {
          ask: 'It is Friday morning. He asks if the app goes online today. What do you tell him, and what happens if something goes wrong later?',
          aim: 'the reason for the decision, or the plan for when something goes wrong',
        },
      ],
    },
    {
      situation:
        'A school sells the tickets for its summer concert through a small web app. Sales open on Monday, and about six hundred parents will use it. A father built it in his free time.',
      questions: [
        {
          ask: 'You have two hours to look at it. Where do you look first, and why there?',
          aim: 'what could go wrong in the part they chose, and for whom',
        },
        {
          ask: 'You find the secret key of the payment service in the code that every browser downloads. What do you do?',
          aim: 'how serious it is for them, and how they would know that it is solved',
        },
        {
          ask: 'The father says that he bought a ticket on his own laptop and it worked. What do you say to him?',
          aim: 'what they would look at themselves',
        },
        {
          ask: 'The head teacher wants to open on Monday, whatever happens. What do you answer, and what if it breaks on Monday evening?',
          aim: 'the reason for the decision, or the plan for when something goes wrong',
        },
      ],
    },
    {
      situation:
        'A food bank has a new app for its volunteers. It shows them the families they deliver to, with names, addresses and phone numbers. The team wants to start tomorrow.',
      questions: [
        {
          ask: 'You have one afternoon. What do you look at, and in which order?',
          aim: 'why that comes first',
        },
        {
          ask: 'You find out that a volunteer who left last year can still log in and see every address. What do you make of that, and what do you do?',
          aim: 'how serious it is for them, and how they would know that it is solved',
        },
        {
          ask: 'You ask about backups. The team says: the computer does that every night. Is that all you need to hear?',
          aim: 'what they would look at themselves',
        },
        {
          ask: 'The team is waiting for your answer. Do they start tomorrow, and what if something goes wrong in the first days?',
          aim: 'the reason for the decision, or the plan for when something goes wrong',
        },
      ],
    },
  ],
};

const HARD_TALK: InterviewRound = {
  id: 'hard-talk',
  title: 'A hard conversation',
  about: 'The client wants more, and the deadline stays.',
  before:
    'You will hear what a client says to you. Answer as if he were sitting in front of you. You may be friendly and still say no.',
  skills: [
    {
      id: 'why',
      name: 'Takes the wish seriously',
      shown:
        'Asks what the client wants to reach, or says it back to him, before saying yes or no.',
      mustHave: false,
      lessonId: 'week-12-day-5',
    },
    {
      id: 'trade',
      name: 'Says what it costs',
      shown:
        'Makes clear that something new moves the date or pushes something else out, and offers the client a choice.',
      mustHave: false,
      lessonId: 'week-4-day-2',
    },
    {
      id: 'range',
      name: 'Gives a range, not a promise',
      shown:
        'Does not promise an exact date or price for work they do not know yet. Gives a range, or a small first step to find out.',
      mustHave: false,
      lessonId: 'week-12-day-5',
    },
    {
      id: 'expert',
      name: 'Knows when to call an expert',
      shown:
        'Says that a legal, medical or payment question is not theirs or the AI’s to decide, and names who should look at it or a safe, proven service to use.',
      mustHave: true,
      lessonId: 'week-12-day-6',
    },
    {
      id: 'honest',
      name: 'Tells bad news early',
      shown:
        'Tells the client about a delay or a mistake plainly and soon, without blaming others, and says what happens next.',
      mustHave: true,
      lessonId: 'week-12-day-6',
    },
  ],
  sets: [
    {
      situation:
        'You are building a booking app for the owner of a kayak school. You agreed on what the first version does, and it is due in two weeks.',
      questions: [
        {
          ask: 'He calls you and says: I want gift vouchers in it too, and the date stays the same. What do you say to him?',
          aim: 'how they would go on if he insists',
        },
        {
          ask: 'You have never built vouchers. He asks: how many days will that take, exactly? What do you answer?',
          aim: 'what their answer is based on',
        },
        {
          ask: 'Then he says: my customers have to sign that they join at their own risk. Let the AI write that text. What do you say?',
          aim: 'why they would or would not do it',
        },
        {
          ask: 'A few days later you see that the first version will be late, even without the vouchers. What do you do?',
          aim: 'the words they would use to him, and when',
        },
      ],
    },
    {
      situation:
        'You are building a website for a man who rents out party tents. You agreed on the pages and the order form, and he wants to open on the first of next month.',
      questions: [
        {
          ask: 'He writes to you: another company has a chat with AI on its website. I need one as well, before we open. What do you reply?',
          aim: 'how they would go on if he insists',
        },
        {
          ask: 'He calls and wants a price and a date for the chat, right now. You do not know yet how big that work is. What do you say?',
          aim: 'what their answer is based on',
        },
        {
          ask: 'He also wants to keep the card numbers of his customers in his own list, so that they type them only once. What do you tell him?',
          aim: 'why they would or would not do it',
        },
        {
          ask: 'While testing, you see that the order form you delivered last week loses some orders. He has not noticed it. What do you do?',
          aim: 'the words they would use to him, and when',
        },
      ],
    },
    {
      situation:
        'You are building a training app for a fitness coach. The first version has a login and one weekly plan for each member. He wants to show it to his members next Friday.',
      questions: [
        {
          ask: 'He says: add a food diary and a ranking of all members, it is only two small things. What do you say to him?',
          aim: 'how they would go on if he insists',
        },
        {
          ask: 'He asks: can you promise me that the food diary is ready in three weeks? You have not looked into it yet. What do you answer?',
          aim: 'what their answer is based on',
        },
        {
          ask: 'He wants the app to tell members with back pain which exercises to do. He says that the AI knows that. What do you answer?',
          aim: 'why they would or would not do it',
        },
        {
          ask: 'Yesterday you told him that the login was finished. Today you find out that it is not. What do you do?',
          aim: 'the words they would use to him, and when',
        },
      ],
    },
  ],
};

/** The whole interview, in the order of the screen. */
export const FINAL_INTERVIEW: readonly InterviewRound[] = [
  PROJECT,
  CLIENT,
  BROKEN,
  LAUNCH,
  HARD_TALK,
];
