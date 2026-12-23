import { ask, defineWeeklyTest, task } from './define.js';

export const week18 = defineWeeklyTest({
  week: 18,
  choose: [
    {
      label: 'A safe start to a task',
      lessonIds: ['week-10-day-7'],
      questions: [
        ask(
          'The AI is about to change the login of an app that people use. What should exist before the first edit?',
          'A saved state with a working login that you can go back to.',
          [
            'A finished design of all the screens that may come later.',
            'A promise from the AI that the login will keep on working.',
            'A list of all the files in the project, sorted by their size.',
          ],
        ),
        ask(
          'You ask for a new sort order in a product list. Which extra line helps most against side effects?',
          '“The prices and the search must work exactly as before.”',
          [
            '“Please be very careful, because this list is important.”',
            '“Feel free to improve whatever else you find in the list.”',
            '“Work as fast as you can, because the shop opens soon.”',
          ],
        ),
        ask(
          'Before a task, why do you look for a similar feature in the project?',
          'The new code can then follow the way this project works.',
          [
            'The old feature can then be deleted when the new one is done.',
            'The AI can then skip the tests, as the old feature passed.',
            'The task can then grow, so that it changes both features.',
          ],
        ),
      ],
    },
    {
      label: 'When to pause during a task',
      lessonIds: ['week-10-day-7'],
      questions: [
        ask(
          'The AI’s third fix for a bug undoes what its first fix did. What do you do?',
          'Pause, list what you know, and ask for a diagnosis.',
          [
            'Ask for a fourth fix, and tell the AI to try harder.',
            'Keep all three fixes, so that no work of today is lost.',
            'Start a new feature, and come back to the bug later.',
          ],
        ),
        ask(
          'During a task the AI writes: “I also moved the user files to a new folder.” You never asked for that. What now?',
          'Stop, ask why, and decide whether it belongs to the task.',
          [
            'Go on, because moving files never affects how an app works.',
            'Go on, but ask the AI to list all such moves at the end.',
            'Stop, and begin the whole project again in an empty folder.',
          ],
        ),
        ask(
          'Halfway through a task, the AI says: “It must be the cache.” Nobody has looked at the cache. How do you treat this?',
          'As a guess: ask for a small check that could confirm it.',
          [
            'As a fact: ask the AI to rewrite the cache straight away.',
            'As an error: tell the AI that a cache never causes a bug.',
            'As a decision: write in the log that the cache must go.',
          ],
        ),
      ],
    },
    {
      label: 'The last look before you accept',
      lessonIds: ['week-10-day-7'],
      questions: [
        ask(
          'The new feature works, but the diff also shows a changed config file that puzzles you. What do you do?',
          'Hold the change until you know why that file was edited.',
          [
            'Accept the change, because the feature does what it should.',
            'Accept the change, and read the file after the release.',
            'Drop the feature for good, because the AI broke a rule.',
          ],
        ),
        ask(
          'The AI repaired the PDF export. What else is most worth a test before you accept the repair?',
          'The Excel export, because it shares code with the PDF one.',
          [
            'The colour of the logo, because it is shown on each page.',
            'The text of the help page, because it explains the export.',
            'The PDF export on ten more days, because bugs need time.',
          ],
        ),
        ask(
          'When is the best time to read the complete diff of an AI change?',
          'After the edit is made, and before you accept the work.',
          [
            'After the release, when the first users have tried it.',
            'After a test fails, as passing tests cover all the rest.',
            'Before the request, to know what the AI will change.',
          ],
        ),
      ],
    },
    {
      label: 'Notes that are out of date',
      lessonIds: ['week-10-day-7'],
      questions: [
        ask(
          'The overview says that your own mail module sends all emails. Since last month, an outside service does it. What can go wrong?',
          'The AI trusts the note and changes a module nobody uses now.',
          [
            'The app stops, because it reads the overview when it starts.',
            'The service stops, because the overview has another name.',
            'The emails go out twice, once for the note and once for real.',
          ],
        ),
        ask(
          'A project rule describes a folder that was removed on purpose. What is the best thing to do?',
          'Correct or remove the rule now, so that it misleads nobody.',
          [
            'Create the folder again, so that the rule is true once more.',
            'Leave the rule there, as old rules show how the project grew.',
            'Add a second rule that says the opposite of the first one.',
          ],
        ),
        ask(
          'The notes and the code disagree about who may delete a photo. What do you do first?',
          'Find out which one is intended, then correct the other.',
          [
            'Trust the notes, because someone took time to write them.',
            'Trust the code, because code that runs is always right.',
            'Delete both, and let the AI choose who may do it.',
          ],
        ),
      ],
    },
    {
      label: 'A practice run or real evidence',
      lessonIds: ['week-10-day-7'],
      questions: [
        ask(
          'You did a rescue on paper, with an invented app. How do you present it in your portfolio?',
          'As a simulation, with a note on what was never run.',
          [
            'As a real rescue, because the steps are just the same.',
            'As a real rescue, with the app’s name left out for privacy.',
            'As a success, with test results that fit the story.',
          ],
        ),
        ask(
          'In a paper exercise you planned three tests. What do you write next to them?',
          '“Planned, never run”, and what each one would show.',
          [
            '“Passed”, because the plan makes sense from start to end.',
            '“Probably passed”, so that readers can see your doubt.',
            '“Passed in 3 seconds”, because similar tests take so long.',
          ],
        ),
        ask(
          'Why is it a problem to present a practice run as real work?',
          'Others may rely on a result that nobody has checked.',
          [
            'Practice is private, so nobody else may read about it.',
            'Practice teaches you nothing, so it wastes their time.',
            'A practice run is too short to be written down at all.',
          ],
        ),
      ],
    },
    {
      label: 'Naming an open risk',
      lessonIds: ['week-10-day-7'],
      questions: [
        ask(
          'Which of these is an open risk?',
          'Nobody has ever tried to restore data from the backup.',
          [
            'The backup was restored last week, and no data was lost.',
            'The backup runs at night, because few people are online.',
            'The backup failed in May, and a new disk has solved it.',
          ],
        ),
        ask(
          'Your task is done, but you are unsure whether the page works on slow phones. What do you do with this doubt?',
          'Write it down as open, and say what could happen to users.',
          [
            'Leave it out, so that the finished task looks tidy to others.',
            'Mark it as solved, because the task itself has been finished.',
            'Keep it in your head, and mention it if a user complains.',
          ],
        ),
        ask(
          'Which sentence describes an open risk in the most useful way?',
          '“We tested 10 orders; 500 at once may be too slow.”',
          [
            '“The order page might have some problems in the future.”',
            '“The order page is safe, as all our 10 tests have shown.”',
            '“Somebody should take a look at the order page one day.”',
          ],
        ),
      ],
    },
    {
      label: 'Good habits for going live',
      lessonIds: ['week-10-day-7'],
      questions: [
        ask(
          'You put a new version of your app online tonight. What is a rollback plan?',
          'The steps that bring back the last version that worked.',
          [
            'The list of features that you will add after the release.',
            'The message that tells your users about the new version.',
            'The order in which you will delete all the old versions.',
          ],
        ),
        ask(
          'When do you decide how you would go back to the old version?',
          'Before the release, while you are calm and all still works.',
          [
            'During the first failure, when you can see what is wrong.',
            'After the first complaint, as most releases go well anyway.',
            'After the release, when you know how the new version runs.',
          ],
        ),
        ask(
          'Which version is the best one to go back to if tonight’s release fails?',
          'The last one that you have seen working, saved with a name.',
          [
            'The very first one, because it has the fewest lines of code.',
            'The one from this morning, which nobody has tried out yet.',
            'The failed one, with a quick fix typed on the live server.',
          ],
        ),
      ],
    },
    {
      label: 'Finding your way in unknown code',
      lessonIds: ['week-10-day-7-optional'],
      questions: [
        ask(
          'You join a project and have to change how a comment is saved. How do you find the right files?',
          'Follow one comment from the button to where it is stored.',
          [
            'Edit all the files that have “comment” in their name.',
            'Read each file in the project, from the first to the last.',
            'Ask the AI for a list, and edit those files unopened.',
          ],
        ),
        ask(
          'The AI names three files that “probably” handle the search. What do you do with this list?',
          'Open them, and check in the code how they are connected.',
          [
            'Change all three, so that the right one is among them.',
            'Ignore it, because an AI can never find the right file.',
            'Ask again, and trust the list if the same files come up.',
          ],
        ),
        ask(
          'The database holds the right price, but the product page shows a wrong one. Where do you look first?',
          'In the code between the database and the product page.',
          [
            'In the form where the shop owner first typed the price.',
            'In the login, because it decides who sees which page.',
            'In all the files, because the whole app needs a rewrite.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'What a checklist can and cannot do',
      lessonIds: ['week-10-day-7'],
      tasks: [
        task(
          'Explain why a good checklist is short, at which moments you use it, and why it is still no guarantee.',
          'Short: people really use it, and it reminds them to pause; a long form gets skipped or ticked blindly. Moments: at the start and end of tasks that matter, above all with several sessions or a bug that returns. No guarantee: a tick is no evidence, and new problems can be missing from the list. Each of the three is worth a third.',
        ),
        task(
          'A friend wants a list of 60 checks for each edit, even for a typo. Explain what will go wrong, and say how long a better list is and when to use it.',
          'Wrong: it costs too much time, so people skip it or tick boxes without looking. Better: a short list with only the items that help. When: at the start and end of tasks that matter, above all with several sessions or repeated fixes, and not for each tiny edit. Each of the three is worth a third.',
        ),
        task(
          '“I ticked every box, so the project is safe now.” Explain why this is wrong, what a checklist is good for, and what you do to keep it useful.',
          'Wrong: a tick is no proof; the evidence (diff, test results) counts, and the list may miss new problems. Good for: a reminder to pause and look at the right moment. Keep it useful: change it after new experiences, remove or rewrite vague items, keep it short (one is enough). Each of the three is worth a third.',
        ),
      ],
    },
    {
      label: 'What a handoff must hold',
      lessonIds: ['week-10-day-7'],
      tasks: [
        task(
          'You stop in the middle of a task, and someone else goes on tomorrow. Name at least six things your handoff must say.',
          'Six of: goal and scope; current state (what is unfinished); files changed; decisions with reasons; expected and actual behaviour; checks that ran with exact results; open questions or risks; the next smallest step. Other words with the same meaning count. Each is worth a sixth.',
        ),
        task(
          'Name five parts of a good handoff. For each one, say what the next person would have to guess if it were missing.',
          'Five of: goal and scope; current state; files changed; decisions with reasons; expected and actual behaviour; checks with exact results; open questions or risks; next small step. Each with a fitting guess (without results, they guess whether it was tested). Each part with its guess is worth a fifth; a part alone is worth 12.',
        ),
        task(
          'A handoff holds only the goal and the list of changed files. Name four parts that are missing, and explain what can go wrong without each one.',
          'Four of: current state or what is unfinished; decisions with reasons; expected and actual behaviour; checks with exact results; open questions or risks; next small step. Each with a fitting problem, such as undoing a decision whose reason is unknown. Each is worth a quarter; a part without a problem is worth 15.',
        ),
      ],
    },
    {
      label: 'The evidence behind a rescue',
      lessonIds: ['week-10-day-7'],
      tasks: [
        task(
          'You want to show others how you rescued a broken project. Name at least six things your report must contain.',
          'Six of: symptom (expected and actual); known-good state and what changed since; steps that reproduce it, or a note that this failed; facts kept apart from guesses, with evidence; the cause and the change made; the decision (repair, revert, investigate) with its reason; checks run with results; post-mortem; a prevention step; handoff or next task. Each is worth a sixth.',
        ),
        task(
          'A rescue report says only: “It was broken, now it works.” Name five things that are missing, each with a question that it would answer.',
          'Five of: symptom (what was wrong?); known-good state and changes (since when?); reproduction (how do I see it?); facts and guesses (how do we know?); cause and change made (what was it?); decision with reason (why this way?); checks with results (how was it tested?); prevention or post-mortem (will it return?); next task. Each with a question is worth a fifth; without one, 12.',
        ),
        task(
          'A reader missed your whole rescue. Name six parts your report needs, in a sensible order, and say which part helps to stop the same trouble from coming back.',
          'Six of: symptom; known-good state and changes; reproduction; facts and guesses with evidence; cause and change made; decision with reason; checks with results; post-mortem; prevention; next task. From the symptom towards the result. The prevention step (or the post-mortem, or a regression test) helps to stop a repeat. The parts are worth 80 together, the last answer 20.',
        ),
      ],
    },
    {
      label: 'Keeping project notes light',
      lessonIds: ['week-10-day-7'],
      tasks: [
        task(
          'When do you update the architecture note, the decision log and the list of technical debt? Name one reason for each, and one kind of change that needs no note.',
          'Architecture note: a module’s job or the path of data changes. Decision log: a choice that people may question or revisit later. Technical debt: a compromise accepted on purpose that could matter later. No note: small edits such as a typo or a colour. Each of the four is worth a quarter.',
        ),
        task(
          'A team updates every document after each small edit. Say what is wrong with that. Then name three kinds of change that deserve a note, each with the note it belongs in.',
          'Wrong: it costs time without helping the next decision, so people stop doing it or stop reading. Deserve a note: a new module job or data flow (architecture note); an important choice with its reason (decision log); a compromise accepted for now (technical debt). A new lasting convention (project rules) also counts. Each of the four is worth a quarter.',
        ),
        task(
          'This week you fixed a typo, moved emails to their own module, chose one of two payment services, and left a slow search for later. Which note does each one need, and why?',
          'Typo: none, it helps no later decision. Email module: architecture note, as a responsibility changed. Payment service: decision log, with the reason. Slow search: technical debt, as it is a known compromise to return to. Each is worth a quarter; the right note without a reason is worth 15.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Find what a handoff hides', lessonIds: ['week-10-day-7'] },
      { label: 'Write a handoff others can trust', lessonIds: ['week-10-day-7'] },
      { label: 'Add the check that was missing', lessonIds: ['week-10-day-7'] },
      { label: 'Choose the next smallest task', lessonIds: ['week-10-day-7'] },
    ],
    problems: [
      {
        title: 'The theatre seats',
        story:
          'Tomasz builds a ticket app for a small theatre in Gdańsk. On Monday, Ewa takes over with a fresh AI session.',
        material: [
          {
            heading: 'Tomasz’s handoff',
            lines: [
              '“Fixed the seat bug. Tests are good. Some small things left. Should be ready to go live.”',
            ],
          },
          {
            heading: 'What really happened on Friday',
            lines: [
              'Goal: two people can never buy the same seat. Saved before the work: “seats-before”.',
              'Changed: seats.ts and checkout.ts. The AI also edited refunds.ts, and nobody knows why.',
              'The seat test ran: 6 of 6 passed. The refund test did not run.',
              'Two buyers who click at the same moment: never tried.',
              'He holds a seat for 10 minutes, because people who pay slowly lost theirs.',
              'If a buyer closes the page, the seat stays held for ever.',
            ],
          },
        ],
        tasks: [
          task(
            'Compare the handoff with Friday. Name four things it hides or gets wrong, and say which one is the most dangerous for the theatre, with a reason.',
            'Four of: “tests are good” covers only the seat test; refund test not run; edit in refunds.ts without a reason; two buyers at once never tried; seats stay held for ever; the 10-minute decision and the saved state are not named; “ready to go live” is not supported. Any of the serious ones with a fitting reason counts as most dangerous. The four are worth 70, the choice with a reason 30.',
          ),
          task(
            'Write the handoff Ewa should get. Cover the goal, changed files, the decision and its reason, checks with results, open problems and the next step.',
            'Goal: no seat sold twice. Files: seats.ts, checkout.ts, and refunds.ts with an unknown reason. Decision: hold for 10 minutes, because slow payers lost seats. Checks: seat test 6 of 6, refund test not run. Open: two buyers at once untested, seats held for ever. One small next step. Each of the six is worth a sixth. Calling it finished or inventing results: at most 50.',
          ),
          task(
            'Write two checklist items that would have caught problems of this Friday before the handoff. Each needs a clear yes or no. Say which problem each one catches.',
            'Two items that can be answered with yes or no and fit the case, such as: “Can I explain each changed file?” (refunds.ts); “Did I list each test that ran and did not run?” (refund test); “Did I try two users at the same moment?”. Each item with its problem is worth half. Vague items such as “be careful” or “test well”: at most 30.',
          ),
          task(
            'Which one small task should Ewa do first on Monday? Say why it comes first, what must stay as it is, and how she knows that it is done.',
            'One small task from the open points, such as: find out why refunds.ts changed and run its test; test two buyers at the same moment; release seats after 10 minutes. With a reason, a limit (what stays) and a result she can observe. Each of the four is worth a quarter. Several tasks at once: at most 50. Going live first: at most 20.',
          ),
        ],
      },
      {
        title: 'The water meters',
        story:
          'Aisha repaired an app that stores the water meter readings of 90 flats in Amman. Today she hands it over to Yusuf.',
        material: [
          {
            heading: 'Aisha’s handoff',
            lines: [
              '“The import read some rows twice. Fixed. All checks pass. Next: improve the import, the charts and the login.”',
            ],
          },
          {
            heading: 'Her work log',
            lines: [
              'Expected: one reading per flat each day. Actual: 12 of 90 flats had two.',
              'Last good state: “import-ok”, 3 June. Since then: a new import job and new charts.',
              'Found: the old import job still ran next to the new one. She switched the old one off.',
              'After that: import test, 4 of 4 passed. Chart test, 1 of 3 failed, reason unknown.',
              'The AI calls the chart failure “harmless”. Nobody has checked that.',
              'The double readings from last week are still in the database.',
            ],
          },
        ],
        tasks: [
          task(
            'Compare the handoff with the log. Name four things that are wrong or left out, and say which one could harm the people in the flats most, with a reason.',
            'Four of: the cause is wrong (two jobs ran, no row was read twice); “all checks pass” is false, as a chart test failed; double readings are still stored; old job switched off, not named; “harmless” is unchecked; the last good state is missing; three next jobs at once. Most harm: best the double readings (wrong bills); another with a good reason counts. The four are worth 70, the choice with a reason 30.',
          ),
          task(
            'Write a better handoff for Yusuf. Cover the problem, the cause, what she changed, checks with exact results, open points and one next step.',
            'Problem: 12 of 90 flats had two readings a day. Cause: the old job ran next to the new one. Change: old job switched off. Checks: import 4 of 4 passed, charts 1 of 3 failed. Open: reason for the chart failure unknown, double readings still stored. One small next step. Each of the six is worth a sixth. “All checks pass” or “harmless” given as a fact: at most 50.',
          ),
          task(
            'Write two checklist items that would have caught problems from this case earlier. Each needs a clear yes or no. Say which problem each one catches.',
            'Two items that can be answered with yes or no and fit the case, such as: “When I add a new job, is the old one switched off?” (two jobs); “Does the handoff name each failed test?” (charts); “Is wrong data from the bug cleaned up?”. Each item with its problem is worth half. Vague items such as “check the import well”: at most 30.',
          ),
          task(
            'Aisha names three next jobs at once. Replace them with one small task for Yusuf. Say why it comes first, what must stay as it is, and how he knows that it is done.',
            'One small task from the open points, such as: list or remove the double readings (after a backup or on a copy); find out why the chart test fails. With a reason, a limit (such as the import job and correct readings stay) and a result he can observe. Each of the four is worth a quarter. Several tasks at once: at most 50. New features first: at most 30.',
          ),
        ],
      },
      {
        title: 'Back after two weeks',
        story:
          'Rafael runs a language school in Porto. After a break of two weeks, he pastes his old handoff into a new AI session.',
        material: [
          {
            heading: 'His handoff',
            lines: [
              '“Reminders by text message work now. I tested everything. The rest is clear.”',
            ],
          },
          {
            heading: 'The first answer of the new session',
            lines: ['“Great! Then I will remove the old email reminders now.”'],
          },
          {
            heading: 'His own notes, found later',
            lines: [
              'Goal: a text message one day before a lesson. Email reminders must stay.',
              'Tested: one pupil, one lesson, the message came. Cancelled lessons: never tried.',
              'Email reminders: on the last day, none arrived. Reason unknown.',
              'Messages go out at 18:00, because parents read them in the evening.',
              'Changed: reminders.ts and sms.ts. For a test, he set the daily limit from 50 to 5,000 messages, and it is still there.',
            ],
          },
        ],
        tasks: [
          task(
            'Compare the handoff with his notes. Name four things it hides or gets wrong, and explain how it led to the answer of the new session.',
            'Four of: “everything” was one pupil and one lesson; cancelled lessons never tried; emails did not arrive; the limit is still 5,000; the 18:00 decision is missing; changed files are missing; email reminders must stay. The link: the handoff never says that emails must stay, so the AI guessed that they are no longer needed. The four are worth 70, the link 30.',
          ),
          task(
            'Write the handoff the new session needs. Cover the goal and what must stay, changed files, the decision and its reason, checks with results, open problems and the next step.',
            'Goal: text message one day before; email reminders stay. Files: reminders.ts, sms.ts. Decision: 18:00, as parents read messages then. Checks: one pupil, one lesson worked; cancelled lessons not tried. Open: emails did not arrive, reason unknown; limit still 5,000. One small next step. Each of the six is worth a sixth. “Everything tested” or no word that emails stay: at most 60.',
          ),
          task(
            'Write two checklist items that would have caught problems of this case before his break. Each needs a clear yes or no. Say which problem each one catches.',
            'Two items that can be answered with yes or no and fit the case, such as: “Have I put back each setting I changed for a test?” (limit); “Does the handoff say what must stay?” (emails); “Did I list what I never tested?” (cancelled lessons). Each item with its problem is worth half. Vague items such as “write better notes”: at most 30.',
          ),
          task(
            'Rafael stops the new session. Which one small task comes first now? Say why, what must stay as it is, and how he knows that it is done.',
            'One small task from the open points, such as: set the limit back to 50 (high cost if something goes wrong); find out why no email arrived; test a cancelled lesson. With a reason, a limit (such as email reminders stay) and a result he can observe. Each of the four is worth a quarter. Several tasks at once: at most 50. Removing the emails: at most 20.',
          ),
        ],
      },
    ],
  },
});
