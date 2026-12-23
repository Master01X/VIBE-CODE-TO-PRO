import type { WeekReview } from './define.js';

export const WEEK_07_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'From idea to first spec',
      text: 'An idea is not a spec yet. A first spec names the user problem, the target audience, one core feature, the scope, the constraints and success criteria you can check. Keep evidence, assumptions and open questions apart.',
    },
    {
      day: 2,
      title: 'The One-Page PRD',
      text: 'A PRD collects your decisions on one page: what to build, for whom, why, and where you stop. Must-haves are needed for the goal, nice-to-haves can wait, and a written out-of-scope list stops scope creep.',
    },
    {
      day: 3,
      title: 'User stories and flows',
      text: 'A story says who needs what, and why: "As a [user], I want [capability] so that [benefit]." Acceptance criteria are checks you can see. A flow pairs each user action with a system response, and shows at least one path where something goes wrong or is empty.',
    },
    {
      day: 4,
      title: 'MVP thinking',
      text: 'An MVP is the smallest useful version that tests a key assumption or shows the core value. Settle the user, the problem, the assumption and the sign of success first. Then keep only what you need to learn the answer.',
    },
    {
      day: 5,
      title: 'Data modeling',
      text: 'A data model is a sketch of the information a product needs. An **entity** is a type of thing, a **field** is one detail about it, and a **record** is one actual example. Each record has its own ID, and other records can point to that ID.',
    },
    {
      day: 6,
      title: 'Architecture and stack',
      text: 'The architecture is the map: the parts, their jobs and how data moves between them. The stack is the set of tools you pick for those parts. Choose from needs and constraints, name the tradeoffs, and write down what would make you choose again.',
    },
  ],
  ideas: [
    'Name the problem before the features.',
    'If you cannot check it, it is not a success criterion yet.',
    'A guess is fine, as long as you label it as a guess.',
    'Keep the scope small, but do the work with care.',
    'Needs first, tools second.',
  ],
  solid: 13,
  reread: 9,
  quiz: [
    {
      day: 1,
      ask: 'A spec begins with "It needs reminders, profiles and AI tips." What is missing before these features?',
      answer:
        'The user problem. Without it, you cannot tell which feature matters most, or if any of them helps.',
    },
    {
      day: 1,
      ask: 'Your draft spec has four core features. What do you do?',
      answer:
        'Keep the one that solves the user problem most directly, and decide what can wait. If everything is core, nothing comes first.',
    },
    {
      day: 1,
      ask: 'What is the difference between an assumption and an open question?',
      answer:
        'An assumption is something you believe but have not confirmed. An open question is something you still need to find out or decide.',
    },
    {
      day: 2,
      ask: 'Name two things that a PRD is not.',
      answer:
        'Any two: a guarantee of success, a step-by-step build plan, a schedule, a promise that every detail is final, or proof that your assumptions are true.',
    },
    {
      day: 2,
      ask: 'How can you tell if a feature is a must-have?',
      answer:
        'Imagine the version without it. If the goal can no longer be met, it is a must-have. If the goal is still met, it can wait.',
    },
    {
      day: 3,
      ask: 'Decode: "Given an empty task list, when the student opens it, then the text \'No tasks yet\' appears." What is this sentence called?',
      answer:
        'An acceptance criterion: a starting situation, an action, and a result that anyone can see.',
    },
    {
      day: 3,
      ask: 'Rewrite this so that you can check it: "The booking page feels intuitive."',
      answer:
        'For example: "From the booking page, the user can open the form for a new booking in one step." Any result that a person can see is fine.',
    },
    {
      day: 3,
      ask: 'Your flow shows only the path where everything goes well. What do you add?',
      answer:
        'At least one empty, error or other path. For example, the name is missing, so the app shows a message and the user stays on the form.',
    },
    {
      day: 4,
      ask: 'An app has only two features. Why can it still be a poor MVP?',
      answer:
        'If those two features do not test the key assumption or show the core value, you learn nothing important from it. A low number of features is not enough.',
    },
    {
      day: 4,
      ask: 'An MVP tests if people will write a meal plan for the week. Is a print button essential?',
      answer:
        'No. You can see if people write a plan without it, so it is a nice-to-have for a later version.',
    },
    {
      day: 5,
      ask: 'Decode: in a `Pet` table, the row `pet_3` has `owner_id = owner_2`. What does this tell you?',
      answer:
        'This pet belongs to the owner whose ID is `owner_2`. The field `owner_id` is a foreign-key reference: it points to a record in another table.',
    },
    {
      day: 5,
      ask: 'A row in a `Loan` table has `member_id = member_9`, but no member has that ID. What is wrong?',
      answer:
        'The link points to nothing, so you cannot tell whose loan it is. Every reference must match an ID that exists in the other table.',
    },
    {
      day: 6,
      ask: 'An architecture page says "Back end: Not decided". Why can that be a good entry?',
      answer:
        'It shows honestly that the choice is still open, so nobody takes a guess for a decision. It should come with a short reason.',
    },
    {
      day: 6,
      ask: 'An AI suggests a package for your stack that you have never heard of. What do you do before you use it?',
      answer:
        'Check that it really exists, read its official documentation, and find out if it is maintained, safe and fits your project. AI tools can invent names.',
    },
    {
      ask: 'Which guess in your own spec should you check first?',
      answer:
        'Your own answer. A good choice is the belief that would make the whole idea fail if it turned out to be wrong.',
    },
  ],
  checks: [
    { day: 1, text: 'Show my first spec, with guesses and open questions labeled' },
    { day: 1, text: 'Write a success criterion with a number or a result you can see' },
    { day: 2, text: 'Show my One-Page PRD with at least three things that are out of scope' },
    { day: 3, text: 'Write a user story with two checks that anyone can observe' },
    { day: 3, text: 'Show my flow with a happy path and one empty or error state' },
    { day: 4, text: 'Show my MVP scope, cut in half, with a reason for each item I kept' },
    { day: 5, text: 'Explain entity, field and record with one example' },
    { day: 5, text: 'Show my two table sketches with IDs and a link between them' },
    { day: 6, text: 'Explain the difference between architecture and stack' },
    { day: 6, text: 'Show my stack decision with a tradeoff and a reason to look at it again' },
  ],
};
