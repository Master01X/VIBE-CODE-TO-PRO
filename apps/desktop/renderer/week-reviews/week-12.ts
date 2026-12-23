import type { WeekReview } from './define.js';

export const WEEK_12_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'Component thinking',
      text: 'A screen is easier to build as parts with clear jobs. **Props** come in, **state** can change during use, and events report what the user did. Say what you can see, and mark the rest "to confirm" until you have read the project.',
    },
    {
      day: 2,
      title: 'Layout, accessibility and design rules',
      text: 'Decide what comes first, second and third, and keep that order at every width. Use elements that say what they are, keep focus visible, and never use color alone. A small design system gives the AI exact values that you can check.',
    },
    {
      day: 3,
      title: 'Routes, validation and errors',
      text: 'A route sends a request to its handler. The server checks the input where it enters, does the work, then answers clearly. Errors help the caller but show no secrets or internal details, and secrets live in environment variables.',
    },
    {
      day: 4,
      title: 'REST and outside APIs',
      text: 'The URL names the resource, the method names the action, and the status code tells what happened. Check outside APIs in their current official docs, respect rate limits, and keep keys on your server.',
    },
    {
      day: 5,
      title: 'Loading, success, empty, error',
      text: 'Waiting and failing are normal, so plan a clear message for all four states. Keep what the user typed, and give a real next step when something fails.',
    },
    {
      day: 6,
      title: 'Organize the whole app',
      text: 'Give every feature one home: a main section, a button on its screen, the menu of one item, or Settings. Ask how often it is used, what it acts on, and what happens by mistake. Group settings by purpose, put the most used first, and keep reset and delete last and apart.',
    },
  ],
  ideas: [
    'Data goes down, events go up.',
    'Say what you see, and confirm what you guess.',
    'Test the layout, do not imagine it.',
    'Check input where it enters the server.',
    'Show the true state, even when it is bad news.',
    'One feature, one home, one name.',
  ],
  solid: 15,
  reread: 11,
  quiz: [
    {
      day: 1,
      ask: 'A `RatingStars` part shows a score and lets the user pick a new one. What goes down to it, and what comes up from it?',
      answer:
        'Down: the current score, as a prop. Up: an event that says which score the user picked, so the part of the app that owns the score can update it.',
    },
    {
      day: 1,
      ask: 'Decode this line from a React project: `<EventCard name="Chess night" date="Friday" />`. What is the component, and what are the props?',
      answer:
        '`EventCard` is the component. `name` and `date` are props: values passed in so that this card shows this event.',
    },
    {
      day: 1,
      ask: 'Someone writes: "Clicking Help shows the help page, because the app uses file-based routing." Which half is a fact you can see, and which half is a guess?',
      answer:
        'You can see that the click shows the help page. File-based routing is a guess until you confirm it in the project files.',
    },
    {
      day: 2,
      ask: 'A wide screen has a lot of empty space, so the AI moves the "Add task" button far away from the task form. Why is this a bad change?',
      answer:
        'It breaks the link between things that belong together. Empty space is no reason to scatter them; a wide layout must keep the same order and meaning.',
    },
    {
      day: 2,
      ask: 'Turn "It looks good on my screen" into a check that someone else can answer with yes or no.',
      answer:
        'For example: "At 900px wide, I can reach the Add button with Tab and see a clear outline around it." It needs a width or an action, and a result you can see.',
    },
    {
      day: 2,
      ask: 'Your design system allows gaps of 4, 8, 16 and 24px. The AI delivers a gap of 13px. What do you tell it?',
      answer:
        '13px is not in the spacing scale, so it should use one of the allowed values, such as 8 or 16px. Fixed values make such mistakes easy to find.',
    },
    {
      day: 3,
      ask: 'Put these server steps in order: respond, handle, receive, validate.',
      answer:
        'Receive, validate, handle, respond. Bad input is stopped before the real work starts.',
    },
    {
      day: 3,
      ask: 'Name four kinds of checks that a server can make on a field.',
      answer:
        'Four of: is it there, is it the right type, does it have the right format, is it within the limits, is it one of the allowed values.',
    },
    {
      day: 3,
      ask: 'A server answers `400` with `"field": "minutes", "issue": "must be a number between 1 and 1440"`. Why is this a good error?',
      answer:
        'It names the field and says how to fix it, and it gives away nothing about the code, the database or any secret.',
    },
    {
      day: 4,
      ask: 'Read this request in plain words: `GET /v1/cities/sunvale/forecast?days=3`.',
      answer:
        'Read the forecast for the city Sunvale, for three days, from version 1 of the API. `GET` means it only reads and changes nothing.',
    },
    {
      day: 4,
      ask: 'What does the first digit of a status code tell you when it is 2, 4 or 5?',
      answer:
        '2 means success, 4 means a problem with the request, and 5 means a problem on the server.',
    },
    {
      day: 4,
      ask: 'Your page asks an outside API for the same data every second, although it changes once a day. What can go wrong?',
      answer:
        'You can reach the rate limit and get `429 Too Many Requests`. Avoid repeated calls that bring nothing new.',
    },
    {
      day: 5,
      ask: 'Name the four states of a search, and say which one comes right after the user presses Search.',
      answer:
        'Loading (also called pending), success, empty and error. Loading comes first, because there is no result yet.',
    },
    {
      day: 5,
      ask: 'A request fails. The page says "Something went wrong" and clears the text the user typed. Name two improvements.',
      answer:
        'Keep the typed text, and say what failed with a specific next step, such as a Retry button.',
    },
    {
      ask: 'Think of an app you use or build. Where does it wait or fail without telling you clearly, and what should it say?',
      answer:
        'Your own answer. A good one names the state (loading, empty or error), the exact message, and what the user can do next.',
    },
    {
      day: 6,
      ask: 'A computer app has six sections that people switch between all day. A website has three short pages. Which navigation fits each one?',
      answer:
        'A sidebar for the computer app, because it has room for six names that stay in view. A top bar for the website, because three pages fit in one row.',
    },
    {
      day: 6,
      ask: 'Give each feature a home: “Share this recipe”, “Text size”, “Add recipe”.',
      answer:
        'Share goes into the menu of that recipe, because it acts on one item. Text size goes to Settings, because it changes the whole app and is chosen rarely. Add recipe is a button on the recipe list, because it is the main action there.',
    },
    {
      day: 6,
      ask: 'A settings page starts with “Reset everything”, and its last group is called “Other”. Name two repairs.',
      answer:
        'Move the reset to the very end, apart from the rest, with a clear warning before it acts. Give each thing in “Other” a group that says what is inside.',
    },
  ],
  checks: [
    { day: 1, text: 'Show my component plan with data in and events out for at least three parts' },
    { day: 1, text: 'Explain props and state with an example of each' },
    { day: 2, text: 'Show my small design system with spacing, text sizes, colors and components' },
    { day: 2, text: 'Write layout checks that can be answered with yes or no' },
    { day: 3, text: 'Show my endpoint plan with its rules, a success answer and an error answer' },
    { day: 3, text: 'Name three things that must never appear in an error answer' },
    { day: 4, text: 'Read a request aloud: method, resource and what it asks for' },
    { day: 4, text: 'Show my list of facts to verify in the official API docs' },
    { day: 5, text: 'Show my messages for all four states of the recipe search' },
    { day: 5, text: 'Write an error message with a specific next step' },
    { day: 6, text: 'Show my table of features, each with one home and a reason' },
    { day: 6, text: 'Show my settings groups in order, with reset and delete last and apart' },
  ],
};
