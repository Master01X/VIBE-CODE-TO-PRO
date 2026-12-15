import type { VoiceClient } from './voice-clients.js';

/**
 * The clients of the final interview. Nobody meets them before: they are in no tool, no lesson and
 * not among the clients to practise with. One voice plays everybody, so all of them are men.
 */
export const INTERVIEW_CLIENTS = [
  {
    id: 'piano-tuner',
    name: 'Theo',
    level: 'Medium',
    card: 'Theo tunes and repairs pianos. He wrote: “I need a website where people can book me online.”',
    opening:
      'Hello. I tune pianos, and I need a website where people can book me online. What would you like to know?',
    manner: 'Calm and friendly. He likes to talk about pianos, and drifts away from the business.',
    vague: 'I have too many free days lately, and these days everybody books online, I suppose.',
    facts: [
      {
        id: 'forgotten',
        text: 'New customers find him easily. His free days come from old customers who do not come back: a piano needs tuning every year, and people simply forget.',
        reachedBy: 'why he has free days, which customers are missing, or why he wants the website',
        question: 'Why do you think you have more free days now?',
      },
      {
        id: 'school',
        text: 'Last month a music school called after three years. The piano was so bad that it took three visits. The head teacher said that nobody had reminded them.',
        reachedBy: 'a recent or a particular job, or an example of a customer who came back late',
        question: 'Can you tell me about the last customer who came back after a long time?',
      },
      {
        id: 'cards',
        text: 'He writes every customer on a paper card, in a box sorted by name. The date is on the card, but he would have to read them all to see who is due.',
        reachedBy: 'how he keeps track of customers, or what he does today',
        question: 'How do you keep track of your customers today?',
      },
      {
        id: 'sunday',
        text: 'He drives from home to home all day. His only office time is Sunday evening, about half an hour at the kitchen laptop.',
        reachedBy: 'when, where or on what device he would use it',
        question: 'When in your week would you use this, and on what?',
      },
      {
        id: 'phone',
        text: 'Most of his customers are over sixty. They phone him or answer a letter, and hardly any of them would book on a website.',
        reachedBy: 'who his customers are, or how they like to be in touch',
        question: 'Who are your customers, and how do they usually contact you?',
      },
      {
        id: 'success',
        text: 'He would be happy with ten old customers coming back each month. Now it is about three.',
        reachedBy: 'what success would look like, a goal, or how he would know that it worked',
        question: 'How would you know, in half a year, that this was worth the money?',
      },
    ],
  },
  {
    id: 'pedal-boats',
    name: 'Gabriel',
    level: 'Medium',
    card: 'Gabriel rents out pedal boats on a lake. He wrote: “I want an app so people can pay with their phone.”',
    opening:
      'Hi. I rent out pedal boats, and I want an app so people can pay with their phone. What do you need from me?',
    manner: 'Cheerful and quick. He answers before he has thought about it.',
    vague: 'On sunny days it is chaos at the jetty, so anything that speeds it up is good.',
    facts: [
      {
        id: 'late',
        text: 'Paying takes no time. The chaos comes from boats that come back late: he cannot tell the people in the queue when the next boat is free.',
        reachedBy: 'what causes the chaos, what takes long, or why he wants the app',
        question: 'What exactly makes it chaos on a sunny day?',
      },
      {
        id: 'sunday',
        text: 'Last Sunday a family waited forty minutes for a boat he had promised in ten. They left, and eight more people behind them left too.',
        reachedBy: 'a recent or a particular day when it went wrong',
        question: 'Can you tell me about the last day when it went wrong?',
      },
      {
        id: 'whiteboard',
        text: 'He writes the boat number and the start time on a whiteboard. When it is busy he forgets, and then nobody knows how long a boat has been out.',
        reachedBy: 'how he keeps track of the boats, or what he does today',
        question: 'How do you know today which boats are out, and since when?',
      },
      {
        id: 'signal',
        text: 'There is hardly any phone signal at the jetty, and his hands are often wet. His helper is sixteen and changes every summer.',
        reachedBy: 'where, with what device or by whom it would be used',
        question: 'Where would you stand when you use this, and who else would use it?',
      },
      {
        id: 'counting',
        text: 'At closing time he counts the boats by hand. Once one was missing, and he found the couple with a broken pedal on the far side after dark.',
        reachedBy: 'safety, closing time, or the worst thing that has happened',
        question: 'What is the worst thing that has happened with a boat?',
      },
      {
        id: 'success',
        text: 'He would be happy if nobody in the queue waited longer than he told them.',
        reachedBy: 'what success would look like, a goal, or how he would know that it worked',
        question: 'What would be different on a good day with this?',
      },
    ],
  },
  {
    id: 'barber',
    name: 'Oskar',
    level: 'Medium',
    card: 'Oskar has a barber shop with three chairs. He wrote: “I want online appointments, like the big salons.”',
    opening:
      'Good afternoon. I have a barber shop, and I want online appointments, like the big salons have. Where do we begin?',
    manner: 'Proud of his shop and a little impatient. He compares himself with the big salons.',
    vague: 'The big salons all have it, so people expect it. We have to keep up.',
    facts: [
      {
        id: 'walk-away',
        text: 'His customers like to walk in without an appointment. But on Saturdays they see a full shop through the window and walk on, as they cannot see how long the wait is.',
        reachedBy: 'why he wants it, what trouble he has now, or why customers leave',
        question: 'What happens now that you would like to stop?',
      },
      {
        id: 'saturday',
        text: 'Last Saturday he counted eleven people who looked in and left before noon. At one o’clock all three chairs were empty.',
        reachedBy: 'a recent or a particular day, or numbers about lost customers',
        question: 'Can you tell me about last Saturday, from opening time on?',
      },
      {
        id: 'tried',
        text: 'Two years ago he tried appointments with a paper diary. One in four did not show up, and the men who were waiting got angry.',
        reachedBy: 'what he has tried before, or how appointments worked out',
        question: 'Have you ever tried appointments before?',
      },
      {
        id: 'hands',
        text: 'Nobody sits at a desk. All three cut hair, and they can touch a screen for a second between two customers, not more.',
        reachedBy: 'who would use it in the shop, when, or on what device',
        question: 'Who in the shop would look after this, and at what moment?',
      },
      {
        id: 'regulars',
        text: 'Most customers live or work within ten minutes of the shop. They decide to come on the same day, often within the hour.',
        reachedBy: 'who his customers are, or when they decide to come',
        question: 'When do your customers decide to have a haircut?',
      },
      {
        id: 'success',
        text: 'He would be happy with five more haircuts on a Saturday. He does not need more on the other days.',
        reachedBy: 'what success would look like, a goal, or how he would know that it worked',
        question: 'What would tell you after a month that it works?',
      },
    ],
  },
] as const satisfies readonly VoiceClient[];
