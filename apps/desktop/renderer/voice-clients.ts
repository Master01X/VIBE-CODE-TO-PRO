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
  readonly level: 'Easy' | 'Harder';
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
export const VOICE_CLIENTS: readonly VoiceClient[] = [
  {
    id: 'bike-repairs',
    name: 'Dan',
    level: 'Easy',
    card: 'Dan has a one-man bike repair shop. He wrote: “I need an app so customers can book repairs.”',
    opening:
      'Hi, thanks for seeing me. I need an app so my customers can book their repairs. What do you want to know?',
    manner: 'Friendly, practical and a little rushed. He knows bikes, not software.',
    vague: 'It just gets messy in here, and I think an app would sort it out.',
    facts: [
      {
        id: 'calls',
        text: 'Booking is not the real trouble. Customers ring all day to ask whether their bike is ready, about twenty calls a day, and he has to stop work each time.',
        reachedBy:
          'what takes up his day, why he wants the app, what annoys him most, or how a normal day goes',
        question: 'What interrupts you most on a normal day?',
      },
      {
        id: 'saturday',
        text: 'Last Saturday a customer came for a bike that was not finished. She had a race the next morning, and she has not come back.',
        reachedBy: 'a recent or a particular time when something went wrong',
        question: 'Can you tell me about the last time this went wrong?',
      },
      {
        id: 'tags',
        text: 'He keeps track with paper tags on the handlebars and a wall calendar. The tags fall off.',
        reachedBy: 'how he does it today or keeps track of the bikes',
        question: 'How do you keep track of the bikes today?',
      },
      {
        id: 'hands',
        text: 'He would use it on one old tablet on the workbench, with greasy hands, so anything that needs typing will not get done.',
        reachedBy: 'where, when or on what device he would use it',
        question: 'Where would you be standing when you use this, and on what?',
      },
      {
        id: 'phones',
        text: 'Plenty of his customers are older and do not install apps, but they all read text messages.',
        reachedBy: 'who his customers are or how he reaches them',
        question: 'Who are your customers, and how do they like to hear from you?',
      },
      {
        id: 'success',
        text: 'He would be happy if the calls dropped to about five a day.',
        reachedBy: 'how he would know it worked, or what good looks like',
        question: 'In three months, how would you know this had worked?',
      },
    ],
  },
  {
    id: 'football-league',
    name: 'Marcus',
    level: 'Harder',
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

export const clientPractice = (client: VoiceClient): SpokenPractice => ({
  title: `Client interview: ${client.name}`,
  opening: client.opening,
  speaker: client.name,
  mode: 'client-interview',
  reviewMode: 'client-interview-review',
  // The client has left, so any further questions are for the Tutor.
  modeAfterReview: 'coach',
  finishMessage:
    'The interview is over. What did I find out, what did I never ask, and how were my questions?',
  reviewLabels: [
    ['good', 'You found out'],
    ['gap', 'You never asked'],
    ['next', 'Best question'],
    ['gap', 'Ask differently'],
  ],
  reference: (asked, finishing) => clientReference(client, asked, finishing),
});
