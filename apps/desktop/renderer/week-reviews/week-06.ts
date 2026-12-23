import type { WeekReview } from './define.js';

export const WEEK_06_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'A role for each file',
      text: '`README.md` explains the project, `index.html` holds the structure, `styles.css` the look, `app.js` the behavior, and the data file the example items. You can explain the site because each file has one job.',
    },
    {
      day: 1,
      title: 'Meaningful commits',
      text: 'Each commit records one real step that you can explain and review. Check `git status` and `git diff` first, and write a message that says what changed and why. Never add empty steps to reach a number.',
    },
    {
      day: 1,
      title: 'A bug fix with evidence',
      text: 'Write down the symptom, the expected behavior and the actual behavior. Make one change, then repeat the same steps to confirm that the bug is gone.',
    },
    {
      day: 1,
      title: 'Data and an example request',
      text: 'The example file is a list of objects with the same fields: `id`, `title` and `done`. A request such as `GET /api/habits` is only described here, and the README says clearly that no service is connected.',
    },
    {
      day: 1,
      title: 'No dependency needed',
      text: 'HTML, CSS and JavaScript are enough for this small site. A package would add complexity and risk without a clear benefit, so you write down why you do not install one.',
    },
    {
      day: 1,
      title: 'What deploy-ready means',
      text: 'Here it means organized, readable and explainable. It does not mean hosted, public or connected to anything.',
    },
  ],
  ideas: [
    'One file, one job.',
    'A commit is a step you can explain.',
    'A bug is fixed when the same steps now give the right result.',
    'Say clearly what is real and what is only an example.',
    'The best dependency is often the one you do not need.',
  ],
  solid: 10,
  reread: 7,
  quiz: [
    {
      day: 1,
      ask: 'You open `index.html` straight from its folder. `app.js` tries to load the JSON file, and the list stays empty. The data is correct. What is the likely reason?',
      answer:
        'Most browsers block a page opened this way from loading the JSON file. Copy the example items into an array in `app.js`, or use a small local web server.',
    },
    {
      day: 1,
      ask: '`git status` lists `data/habits.example.json` as untracked. What does that mean?',
      answer:
        'The file is new and Git is not recording it yet. It goes into a commit only after you stage it with `git add`.',
    },
    {
      day: 1,
      ask: 'You staged all your changes, and now `git diff` shows nothing. Are your changes lost?',
      answer:
        'No. Plain `git diff` shows only changes that are not staged. Your changes are waiting for the next commit.',
    },
    {
      day: 1,
      ask: 'Decode this commit message: `docs: record bug symptom, fix, and confirmation`. What does `docs:` tell you?',
      answer:
        'The commit changes documentation, such as the README. The repair in the code has its own commit, marked `fix:`.',
    },
    {
      day: 1,
      ask: 'Why put the data file and the code that shows the data in two commits?',
      answer:
        'They are two separate steps. You can review, explain or undo each one without the other.',
    },
    {
      day: 1,
      ask: 'In a bug note, what is the difference between "expected" and "actual"?',
      answer:
        'Expected is what should happen. Actual is what really happens, including the exact error if there is one.',
    },
    {
      day: 1,
      ask: 'You have two ideas for fixing a bug. Why should you not try both at once?',
      answer:
        'If the bug disappears, you will not know which change fixed it. With one change at a time, the result tells you something clear.',
    },
    {
      day: 1,
      ask: 'What is wrong with this item? `{ "id": 2, "title": "Stretch", "done": "false" }`',
      answer:
        '`done` should be true or false without quotes. With quotes it is text, and the text `"false"` counts as true in a JavaScript condition.',
    },
    {
      day: 1,
      ask: '`GET /api/habits` and `POST /api/habits` use the same path. What is the difference?',
      answer:
        '`GET` asks for the list of habits. `POST` sends data, such as a title, to add a new habit.',
    },
    {
      day: 1,
      ask: 'You decide not to install a package. Why write that down if nothing changed?',
      answer:
        'A later reader, or you, can see that it was a choice with a reason, and can judge whether the reason still holds.',
    },
    {
      day: 1,
      ask: 'What does "deploy-ready" mean in this lesson?',
      answer:
        'The project is organized, readable and explainable. It is still local: not hosted, not public and not connected to a service.',
    },
    {
      ask: 'Which commit or planned step from your own site would be hardest to explain to a friend, and why?',
      answer:
        'Your own answer. If a step is hard to explain, it may hold more than one change or need a clearer message.',
    },
  ],
  checks: [
    { day: 1, text: 'Explain the job of each file in my small site' },
    { day: 1, text: 'Show my site folder or my written plan, with safe example data only' },
    { day: 1, text: 'Show my list of commits and explain what each one records' },
    { day: 1, text: 'Use `git status` and `git diff` to say what a commit will hold' },
    { day: 1, text: 'Show my bug note with symptom, expected, actual, change and confirmation' },
    { day: 1, text: 'Describe the fields of my example data and one example request' },
    { day: 1, text: 'Explain why my site needs no dependency' },
    { day: 1, text: 'Say what is still only local or an example in my project' },
  ],
};
