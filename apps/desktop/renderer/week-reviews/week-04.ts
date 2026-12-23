import type { WeekReview } from './define.js';

export const WEEK_04_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'Tracing a web project',
      text: 'Sort files into source, configuration and generated. Then follow the path: the HTML loads the CSS and the JavaScript, a click fires an event, the state changes, and the page is drawn again. Data that lives only in the page is gone after a refresh.',
    },
    {
      day: 2,
      title: 'Coding building blocks',
      text: 'Almost all code is made of variables, conditions, loops, functions, async steps and types. Name each block, put in real values and predict the result before you accept the code. Look for loops that run too far, `=` in place of `===`, a missing `await`, and text used as a number.',
    },
    {
      day: 3,
      title: 'Securing developer accounts',
      text: 'Protect your email first, because it can reset your other accounts. Use unique passwords, a second factor, and tokens that are narrow and expire. A secret that was committed to Git counts as leaked, so revoke it first and tidy up later.',
    },
  ],
  ideas: [
    'Follow the path: event, state, screen.',
    'Name the block, put in real values, predict the result.',
    'What comes from a form is text, even when it looks like a number.',
    'Your email is the master key to your other accounts.',
    'Revoke first, tidy later.',
  ],
  solid: 13,
  reread: 9,
  quiz: [
    {
      day: 1,
      ask: 'In the Habit Tracker, the browser tab and the big heading both say "Habit Tracker". Which file holds these two texts, and in which tags?',
      answer: '`index.html`. The tab text is in `<title>`, and the big heading is in `<h1>`.',
    },
    {
      day: 1,
      ask: 'The line `<script src="app.js"></script>` stands at the end of the body. Why does that help?',
      answer:
        'The browser reads the page from top to bottom. When the script runs, the input, the button and the list already exist, so the script can find them.',
    },
    {
      day: 1,
      ask: 'Decode: `if (input.value.trim() === "") return;` What happens when a user types only spaces and clicks **Add**?',
      answer:
        '`trim()` removes the spaces, so the text is empty and the function stops there. No habit is added.',
    },
    {
      day: 1,
      ask: 'Put these in the right order for a click on **Done**: the list is drawn again, the click event fires, `done` changes in the `habits` array.',
      answer:
        'The click event fires, `done` changes in the `habits` array, and then `render()` draws the list again.',
    },
    {
      day: 2,
      ask: 'Name the six building blocks of code.',
      answer: 'Variables, conditions, loops, functions, async steps and types.',
    },
    {
      day: 2,
      ask: 'The code says `const dailyGoal = 3;` and later `dailyGoal = 5;`. What is wrong?',
      answer:
        'A `const` name cannot be given a new value, so the second line causes an error. If the goal really has to change, it should be a `let`.',
    },
    {
      day: 2,
      ask: 'A loop goes through a list and removes items from the same list as it goes. What can go wrong?',
      answer:
        'It can skip some items, because the list changes while the loop is still moving through it.',
    },
    {
      day: 2,
      ask: 'What is the difference between a parameter and a return value?',
      answer:
        'A parameter is a named input that goes into a function. A return value is the result that the function hands back.',
    },
    {
      day: 2,
      ask: 'The function `loadHabits` has a `catch` for a lost connection. Why does it also check `response.ok`?',
      answer:
        'The server can be reached and still answer with an error, such as `500`. `fetch` does not treat that as a failure by itself, so the code has to check.',
    },
    {
      day: 2,
      ask: "A setting is stored as the text `'false'`. Does the block in `if (setting)` run?",
      answer:
        "Yes. `'false'` is text that is not empty, and such text counts as true in a condition. The setting should be the boolean `false`, without quotes.",
    },
    {
      day: 3,
      ask: 'You lose the phone with your authenticator app. What lets you back into your account, and where should you have kept it?',
      answer:
        'Your recovery codes. Keep them offline, for example printed, or in your password manager, and never in the project folder.',
    },
    {
      day: 3,
      ask: 'A tutorial tells you to create a token with "full access". What do you do?',
      answer:
        'Ask why it needs that, and look for a narrower token: only the projects and permissions the job needs, with an expiry date.',
    },
    {
      day: 3,
      ask: 'You want to make a private repository public. What do you review besides the current files?',
      answer:
        'The whole commit history, the issues and the settings. Public means that every file in every commit can be read.',
    },
    {
      day: 3,
      ask: 'You suspect that a token leaked, and you have just revoked it. Name two things to do next.',
      answer:
        'Any two of these: sign out other sessions, check recent activity, check what the token could reach and look for changes you did not make, write down what happened.',
    },
    {
      ask: 'Which building block do you still find hardest to read in code, and how will you practice it?',
      answer:
        'Your own answer. A good plan is small: one short piece of code, real values, and a prediction before you check.',
    },
  ],
  checks: [
    { day: 1, text: 'Sort the files of a small project into source, configuration and generated' },
    { day: 1, text: 'Show my trace of a click from the event to the state to the screen' },
    { day: 2, text: 'Name the building blocks in a short piece of code' },
    { day: 2, text: 'Trace a function with real values and predict what it returns' },
    { day: 2, text: 'Explain what a missing `await` or a missing error path does' },
    { day: 2, text: 'Show my fix request, limited to the bugs I found and with a check' },
    { day: 3, text: 'Explain why I protect my email account first' },
    { day: 3, text: 'Describe a narrow token that expires, and why it is safer' },
    { day: 3, text: "Show my ranked list of Jonah's risks with a fix for each one" },
    { day: 3, text: 'List the first steps after a suspected leak, in order' },
  ],
};
