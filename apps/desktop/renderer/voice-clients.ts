import type { MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import type { SpokenPractice } from './spoken-practice.js';

/** Something the client knows and only tells when a question reaches it. */
export interface ClientFact {
  readonly id: string;
  readonly text: string;
  /** What a question must be about for the client to tell it. */
  readonly reachedBy: string;
  /** A question that would have uncovered it, shown after the interview. */
  readonly question: string;
}

export interface VoiceClient {
  readonly id: string;
  readonly name: string;
  readonly level: 'Easy' | 'Medium' | 'Hard';
  /** Who they are and what they asked for, before the first question. */
  readonly card: string;
  readonly opening: string;
  readonly manner: string;
  /** What they say to a broad or vague question. */
  readonly vague: string;
  readonly facts: readonly ClientFact[];
  /** Said after this many questions, whatever was asked. */
  readonly turnaround?: { readonly after: number; readonly says: string; readonly topic: string };
}

// One voice plays them all, so every client is a man. None of them is in the Client Interview
// tool: whoever did its cases must not know these answers.
// From easy to hard.
export const VOICE_CLIENTS: readonly VoiceClient[] = [
  {
    id: 'chip-van',
    name: 'Dan',
    level: 'Easy',
    card: 'Dan sells fish and chips from a van. He wrote: “I need an app so customers can see my menu.”',
    opening:
      'Hi, thanks for seeing me. I need an app so my customers can see my menu. What do you want to know?',
    manner: 'Friendly, practical and a little rushed. He knows food, not software.',
    vague: 'Some nights are just too quiet, and I think an app would sort it out.',
    facts: [
      {
        id: 'where',
        text: 'The menu is not the real trouble, as it hardly ever changes. He parks in a different village each evening, and people do not know where he is.',
        reachedBy: 'why some nights are quiet, why he wants the app, or how a normal evening goes',
        question: 'Why do you think some nights are quiet?',
      },
      {
        id: 'roadworks',
        text: 'Last Thursday roadworks blocked his usual spot, so he parked behind the church. Hardly anyone found him, and he threw away thirty portions of fish.',
        reachedBy: 'a recent or a particular evening when something went wrong',
        question: 'Can you tell me about the last evening that went badly?',
      },
      {
        id: 'sign',
        text: 'He tells people with a paper list on the side of the van, so they have to be at the van to read it.',
        reachedBy: 'how customers find out where he is today, or what he does now',
        question: 'How do people find out where you will be today?',
      },
      {
        id: 'alone',
        text: 'He works alone, and once the fryer is on his hands are busy. He has about one minute with his phone, just after he parks.',
        reachedBy: 'when, where or on what device he would use it, or who would keep it up to date',
        question: 'When in your evening could you update this, and on what?',
      },
      {
        id: 'families',
        text: 'Most customers are families who decide about dinner at home at around five o’clock. They look at their phones, but they will not install an app for one van.',
        reachedBy: 'who his customers are, or when and how they decide to come',
        question: 'Who are your customers, and when do they decide to come?',
      },
      {
        id: 'success',
        text: 'He would be happy to sell out on four evenings out of five. Now it is two.',
        reachedBy: 'how he would know it worked, or what good looks like',
        question: 'In three months, how would you know this had worked?',
      },
    ],
  },
  {
    id: 'guest-house',
    name: 'Ravi',
    level: 'Easy',
    card: 'Ravi has a guest house with nine rooms. He wrote: “I want an app so guests can check in by themselves.”',
    opening: 'Good morning. I want an app so guests can check in by themselves. Ask me anything.',
    manner:
      'Polite and brief. He gives short answers and stops, so the learner has to ask the next question.',
    vague: 'It would just make life easier for me.',
    facts: [
      {
        id: 'nights',
        text: 'The real trouble is his sleep. Guests who arrive late ring him, and he gets up for them three or four nights a week.',
        reachedBy: 'why he wants this, what is hard about check-in, or how it affects him',
        question: 'What does a late check-in mean for you?',
      },
      {
        id: 'thursday',
        text: 'Last Thursday he slept through the phone, and a guest stood outside for forty minutes in the rain. The guest left a bad review.',
        reachedBy: 'a recent or a particular time when check-in went wrong',
        question: 'When did check-in last go badly, and what happened?',
      },
      {
        id: 'notebook',
        text: 'Bookings come by email from two booking sites, and he copies them into a notebook by hand.',
        reachedBy: 'how bookings reach him or what he does today',
        question: 'What happens between a booking coming in and the guest arriving?',
      },
      {
        id: 'workers',
        text: 'Most guests stay one night for work and arrive after ten in the evening. They will not install an app for one night.',
        reachedBy: 'who the guests are, when they arrive, or whether they would use an app',
        question: 'Who stays with you, and what are they like when they arrive?',
      },
      {
        id: 'keys',
        text: 'The doors have ordinary metal keys, which he hands over himself. No app can open them.',
        reachedBy: 'the doors, the keys, or how a guest gets into the room',
        question: 'How does a guest get from the street into their room?',
      },
      {
        id: 'success',
        text: 'He would be happy to sleep through every night from Monday to Friday.',
        reachedBy: 'how he would know it worked, or what good looks like',
        question: 'What would be different for you if this worked?',
      },
    ],
  },
  {
    id: 'flat-repairs',
    name: 'Victor',
    level: 'Medium',
    card: 'Victor manages a building with sixty flats for its owner. He wrote: “The tenants need an app to report repairs.”',
    opening:
      'Hello. The tenants need an app to report repairs, so I would like you to build one. What should I tell you?',
    manner:
      'Confident and formal. He talks about what the tenants want as if he knew it, and admits it is a guess only when asked how he knows.',
    vague: 'The tenants want something modern. Everybody has an app these days.',
    facts: [
      {
        id: 'guess',
        text: 'He has not asked any tenant. The app was his own idea.',
        reachedBy: 'how he knows what the tenants want, or whether he has spoken to them',
        question: 'How do you know that the tenants want this? Who have you asked?',
      },
      {
        id: 'caretaker',
        text: 'The person who would really use it every day is the caretaker, Ben. Nobody has asked Ben either.',
        reachedBy: 'who handles the repairs, who else is involved, or who would use it every day',
        question: 'Who does something with a report once it comes in?',
      },
      {
        id: 'leak',
        text: 'Last month a leak was reported on time but nobody acted for nine days, and the ceiling below came down. The owner was furious.',
        reachedBy: 'why this matters now, or a particular repair that went wrong',
        question: 'Which repair went wrong most recently, and where did it get stuck?',
      },
      {
        id: 'paper',
        text: 'Reports already arrive, by phone, on notes under the door and in the corridor. Nobody writes them in one place, so Ben cannot see which one is urgent.',
        reachedBy: 'how repairs are reported today, or what happens to a report',
        question: 'What happened to the last report, from the tenant to the repair?',
      },
      {
        id: 'languages',
        text: 'Many tenants speak little English, so long forms do not work. Some already send Ben photos.',
        reachedBy: 'who the tenants are, or what would make reporting hard for them',
        question: 'What could stop a tenant from using this?',
      },
      {
        id: 'success',
        text: 'The owner wants every urgent repair looked at within one day, and a list of open repairs each month.',
        reachedBy: 'how success is measured, or what the owner expects',
        question: 'How will the owner judge whether this worked?',
      },
    ],
  },
  {
    id: 'driving-school',
    name: 'Yusuf',
    level: 'Medium',
    card: 'Yusuf runs a driving school with four instructors. He wrote: “We need an app with booking, payments, progress, chat and reviews.”',
    opening:
      'Hi there. We need an app with booking, payments, progress, chat and reviews. How soon can you do all that?',
    manner:
      'Enthusiastic and in a hurry. He calls every feature important until he is made to choose.',
    vague: 'All of it, really. The big schools have all of it.',
    facts: [
      {
        id: 'cancel',
        text: 'If he could have only one thing, it would be filling lessons that are cancelled late. Payments and reviews can wait.',
        reachedBy: 'which one matters most, what to do first, or what could wait',
        question: 'If you could have only one of these next month, which would it be, and why?',
      },
      {
        id: 'lost',
        text: 'They lose about six lessons a week to late cancellations, and nobody else hears that the hour is free.',
        reachedBy:
          'what the problem costs, how often it happens, or what goes wrong in a normal week',
        question: 'What goes wrong in a normal week, and how often?',
      },
      {
        id: 'diary',
        text: 'Each instructor has a paper diary, and learners text the instructor directly. Yusuf cannot see any of it from the office.',
        reachedBy: 'how lessons are booked or tracked today',
        question: 'How does a lesson get booked today, step by step?',
      },
      {
        id: 'car',
        text: 'Instructors have five minutes between lessons, sitting in the car with a phone.',
        reachedBy: 'when, where or on what the instructors would use it',
        question: 'When would an instructor have time to use this, and where?',
      },
      {
        id: 'private',
        text: 'The diaries also hold private notes, such as a learner’s eyesight or panic attacks. Other instructors and parents must not see those.',
        reachedBy: 'what information they keep about learners, or who may see it',
        question: 'What do you write down about a learner, and who must not see it?',
      },
      {
        id: 'success',
        text: 'He would call it a success if they lost no more than two lessons a week.',
        reachedBy: 'how he would know it worked, or a number to aim for',
        question: 'Which number should change, and to what?',
      },
    ],
  },
  {
    id: 'football-league',
    name: 'Marcus',
    level: 'Hard',
    card: 'Marcus runs a Sunday five-a-side football league with eight teams. He wrote: “We need a website with everything about the league on it.”',
    opening:
      'Hello, good to meet you. We need a website for our football league, with everything on it. Where shall we start?',
    manner:
      'Cheerful, talkative and easily carried away by new ideas, but honest when asked directly.',
    vague: 'Oh, you know, everything: the teams, the tables, photos, the lot.',
    facts: [
      {
        id: 'pitch',
        text: 'Two weeks ago two teams went to the wrong pitch, because the change was posted in the group chat and half of them missed it.',
        reachedBy: 'a recent problem, what goes wrong, or why they need this now',
        question: 'What happened recently that made you want this now?',
      },
      {
        id: 'chat',
        text: 'The fixtures are in a spreadsheet on his laptop, and every change goes into a group chat with about ninety people.',
        reachedBy: 'how it works today, or where the fixtures and changes are kept',
        question: 'How do teams find out about a change today?',
      },
      {
        id: 'captains',
        text: 'Only the eight captains really need it. They look on their phones on Sunday morning, on the way to the game.',
        reachedBy: 'who would use it, when, or on what',
        question: 'Who would open this, and at what moment?',
      },
      {
        id: 'hour',
        text: 'He is a volunteer with about one hour a week for this, and nobody else will help to keep it up to date.',
        reachedBy: 'who would keep it up to date, or how much time he has',
        question: 'Who will keep it up to date, and how long do they have each week?',
      },
      {
        id: 'season',
        text: 'The new season starts in six weeks, with two new teams.',
        reachedBy: 'a deadline or when it must be ready',
        question: 'Is there a date that this has to be ready for, and why that date?',
      },
      {
        id: 'kit',
        text: 'Selling kit was one captain’s idea at last night’s meeting. No player has asked for it, and it would not stop anyone going to the wrong pitch.',
        reachedBy:
          'why he now wants to sell kit, who asked for it, or which of the two matters more, and only after he has brought up selling kit',
        question: 'What changed since we started, and who is asking for the kit?',
      },
    ],
    turnaround: {
      after: 4,
      topic: 'selling kit',
      says: 'Actually, forget the website for a moment. I think we should sell team kit online first.',
    },
  },
  {
    id: 'window-cleaning',
    name: 'Henrik',
    level: 'Hard',
    card: 'Henrik has a window cleaning firm with five cleaners. He wrote: “My sister says we need an app. I am not so sure.”',
    opening: 'Right. My sister says we need an app. I am not so sure, so go on, ask.',
    manner:
      'Blunt and wary of software people. He shrugs off talk about features with "if you say so". He opens up when the question is about his work or his bad experience.',
    vague: 'Business is fine. I do not see what an app would do for us.',
    facts: [
      {
        id: 'burned',
        text: 'Two years ago he paid a developer four thousand pounds for an app. It took ten taps to record one job, and the cleaners stopped using it after a week.',
        reachedBy: 'why he doubts it, or what he has tried before',
        question: 'What have you tried before, and what happened to it?',
      },
      {
        id: 'gates',
        text: 'The thing that costs him money is locked side gates. About eight times a week a cleaner arrives and cannot get in.',
        reachedBy: 'what wastes time or money, or what goes wrong on a normal day',
        question: 'What wastes the most time in a normal week?',
      },
      {
        id: 'texts',
        text: 'His sister Ingrid texts some customers the evening before, by hand. Those gates are nearly always open, so a reminder text may be all they need.',
        reachedBy:
          'what they do about locked gates, what works already, or how customers know that a cleaner is coming',
        question: 'Is there anything you already do that helps, even a little?',
      },
      {
        id: 'sheets',
        text: 'Ingrid prints a route sheet for each cleaner every morning. The cleaners like the paper and want to keep it.',
        reachedBy: 'how the day is planned, or what the cleaners use now',
        question: 'How does a cleaner know where to go each morning?',
      },
      {
        id: 'budget',
        text: 'He will spend at most five hundred pounds, and only after he has seen it work with one cleaner for two weeks.',
        reachedBy: 'money, what he would risk, or what would convince him',
        question: 'What would you need to see before you spent money on this?',
      },
      {
        id: 'success',
        text: 'He would be convinced by two wasted visits a week instead of eight.',
        reachedBy: 'how he would know it worked, or a number to aim for',
        question: 'How many wasted visits a week would you call good?',
      },
    ],
  },
];

/** What the Tutor knows about the client. `asked` counts the learner's questions, this one too. */
export const clientReference = (client: VoiceClient, asked: number, finishing: boolean): string => {
  const { turnaround } = client;
  const cameUp = turnaround !== undefined && asked >= turnaround.after;
  let now = '';
  if (turnaround && finishing)
    now = cameUp
      ? `He changed his mind during the interview and said: "${turnaround.says}"`
      : `The interview ended before he brought up ${turnaround.topic}, so leave that fact out.`;
  else if (asked === turnaround?.after)
    now = `RIGHT NOW: answer the question in a few words, then say in the same reply: "${turnaround.says}"`;
  else if (cameUp)
    now = `He has already said: "${turnaround.says}" He still means it, unless the learner helps him see otherwise.`;
  return [
    `Client: ${client.name}. ${client.card}`,
    `Manner: ${client.manner}`,
    `Answer to a broad or vague question: "${client.vague}"`,
    ...client.facts.map(
      ({ text, reachedBy }) => `- FACT: ${text}\n  Told only when asked about: ${reachedBy}.`,
    ),
    ...(now ? [now] : []),
  ].join('\n');
};

/** The lessons about finding out what to build: Week 4, Days 1 to 4, and Week 5, Day 1. */
export const hasClientInterview = ({
  week,
  day,
}: Pick<MarkdownLessonContent, 'week' | 'day'>): boolean =>
  (week === 4 && day <= 4) || (week === 5 && day === 1);

/** Each of those lessons starts with another client, from easy to hard. */
export const firstClientIndex = ({
  week,
  day,
}: Pick<MarkdownLessonContent, 'week' | 'day'>): number => (week === 4 ? day - 1 : 4);

/** A talk with a client, without the review. */
export const clientTalk = (client: VoiceClient): SpokenPractice => ({
  title: `Client interview: ${client.name}`,
  opening: client.opening,
  speaker: client.name,
  mode: 'client-interview',
  reference: (asked, finishing) => clientReference(client, asked, finishing),
});

export const clientPractice = (client: VoiceClient): SpokenPractice => ({
  ...clientTalk(client),
  review: {
    mode: 'client-interview-review',
    // The client has left, so any further questions are for the Tutor.
    modeAfter: 'coach',
    message:
      'The interview is over. What did I find out, what did I never ask, and how were my questions?',
    labels: [
      ['good', 'You found out'],
      ['gap', 'You never asked'],
      ['next', 'Best question'],
      ['gap', 'Ask differently'],
    ],
    again: false,
  },
});
