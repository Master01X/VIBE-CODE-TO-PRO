import type { WeekReview } from './define.js';

export const WEEK_08_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'What a wireframe is',
      text: 'A rough sketch of what is on a screen and what a person can do there. A mockup shows the look, a prototype simulates the interaction, and the implemented UI is the real thing in code.',
    },
    {
      day: 1,
      title: 'From goal to sketch',
      text: 'Choose one user goal, list the screens and states, draw the large areas, then add and label the controls. Show how people move, and compare the result with your scope.',
    },
    {
      day: 1,
      title: 'States of a screen',
      text: 'A screen is more than its default view. Plan what people see when it is empty, loading or showing an error, so that they know what is happening and what to do next.',
    },
    {
      day: 1,
      title: 'Labels and transitions',
      text: 'Buttons say what they do, and fields have visible labels. Each transition names the action and the screen it opens. Clear labels also help people who use a screen reader.',
    },
    {
      day: 1,
      title: 'Scope and open questions',
      text: 'Remove everything that the user goal does not need. If you are not sure about something, mark it with `?` and do not invent an answer.',
    },
    {
      day: 1,
      title: 'Handing it to an AI',
      text: 'Give the AI your goal, scope, sketches and open questions. Ask it to describe, question and check. Tell it not to invent features and not to write production code.',
    },
  ],
  ideas: [
    'Sketch first, because changes are cheap on paper.',
    'Structure now, colors later.',
    'Every screen has more than one state.',
    'A question mark is better than a hidden guess.',
    'The AI may question your sketch, but you decide.',
  ],
  solid: 10,
  reread: 7,
  quiz: [
    {
      day: 1,
      ask: 'What does "low-fidelity" mean for a sketch?',
      answer:
        'It is rough and simple on purpose: boxes, lines, labels and placeholder text, without final colors or fonts.',
    },
    {
      day: 1,
      ask: 'What is the difference between a prototype and an implemented UI?',
      answer:
        'A prototype only simulates how people move and interact. An implemented UI is the real interface, built in code with real behavior.',
    },
    {
      day: 1,
      ask: 'Before you sketch, you list the screens you need. What do you list together with them?',
      answer: 'The states that matter for each screen, such as default, empty, loading and error.',
    },
    {
      day: 1,
      ask: 'What is the difference between an empty state and an error state?',
      answer:
        'Empty means that everything works, but there is nothing to show yet. Error means that something went wrong or the input is not valid.',
    },
    {
      day: 1,
      ask: 'In the plant swap example, the empty screen has no "Request cutting" button. Why is that right?',
      answer:
        'There is no plant to request, so the button would lead nowhere. The text explains the situation and says what to do next.',
    },
    {
      day: 1,
      ask: 'Decode this note: `Tap "< Back to listings" -> Browse Listings`. Which part is the trigger, and which is the destination?',
      answer:
        'The trigger is the tap on "< Back to listings". The destination is the screen Browse Listings.',
    },
    {
      day: 1,
      ask: 'The request form shows an error at the top and another one at the name field. What does the second one add?',
      answer: 'It shows exactly which field needs attention, right where the person has to act.',
    },
    {
      day: 1,
      ask: 'Two plants in a list each have a button "Request cutting". What must a person with a screen reader be able to tell?',
      answer: 'Which plant each button belongs to. The same label twice is not enough on its own.',
    },
    {
      day: 1,
      ask: 'Name two questions you ask when you check a finished sketch against your plan.',
      answer:
        'Any two of these: Does it support the user goal? Is everything inside the MVP scope? Did I leave out what is out of scope? Is every move between screens visible?',
    },
    {
      day: 1,
      ask: 'Why do you ask the AI to describe your wireframe before you ask for anything else?',
      answer:
        'Its description shows whether it understood the sketch as you meant it. A wrong description points to an unclear place.',
    },
    {
      day: 1,
      ask: 'What does it mean that the wireframe is the "source of truth" for the AI?',
      answer:
        'Your sketch holds the decisions. The AI can ask questions and point out problems, but it does not change or add to them on its own.',
    },
    {
      ask: 'Which state or label did you forget at first in your own sketch, and how will you remember it next time?',
      answer:
        'Your own answer. If you forgot nothing, name the state you find hardest to plan and say why.',
    },
  ],
  checks: [
    { day: 1, text: 'Explain how a wireframe differs from a mockup, a prototype and the real UI' },
    { day: 1, text: 'Show my user goal with what is in scope and out of scope' },
    { day: 1, text: 'Show my sketches of at least two screens with labels' },
    { day: 1, text: 'Show the transition between my screens, with its action and destination' },
    { day: 1, text: 'Show one empty, error or alternate state and explain why it matters' },
    {
      day: 1,
      text: 'Point to a label or note in my sketch that helps people with a screen reader',
    },
    { day: 1, text: 'Show my AI prompt that asks for unclear points and forbids new features' },
  ],
};
