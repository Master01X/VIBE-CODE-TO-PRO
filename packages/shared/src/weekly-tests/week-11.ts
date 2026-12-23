import { ask, defineWeeklyTest, task } from './define.js';

export const week11 = defineWeeklyTest({
  week: 11,
  choose: [
    {
      label: 'The steps of the build loop',
      lessonIds: ['week-6-day-1'],
      questions: [
        ask(
          'In the build loop, who decides that a change is done?',
          'You, after you have used the app and read the change.',
          [
            'The AI, because it knows best which code it has written.',
            'The tests, because a passing test settles the matter.',
            'The users, because they will notice whatever is wrong.',
          ],
        ),
        ask(
          'Your slice works, and it is committed. What do you do next?',
          'Pick the next small slice, and ask for a plan.',
          [
            'Ask the AI to improve the whole project in one go.',
            'Build two or three slices, and check them together.',
            'Delete the last commit, to keep the history short.',
          ],
        ),
        ask(
          'Which order fits the build loop?',
          'Plan, build one slice, run it, read the diff, commit.',
          [
            'Build one slice, commit, plan, run it, read the diff.',
            'Plan, build all slices, commit, run it, read the diff.',
            'Commit, build one slice, plan, read the diff, run it.',
          ],
        ),
      ],
    },
    {
      label: 'One small slice',
      lessonIds: ['week-6-day-1'],
      questions: [
        ask(
          'You are building a recipe app. Which task is one small slice?',
          'Show the number of recipes above the list.',
          [
            'Add accounts, so that people can share recipes.',
            'Make the recipe page faster, nicer and simpler.',
            'Build the search, the filters and a shopping list.',
          ],
        ),
        ask(
          'Why is a small slice easier to repair than a big one?',
          'Few lines changed, so the cause is quick to find.',
          [
            'The AI makes no mistakes as long as a change is short.',
            'Small changes can be saved before anyone tests them.',
            'The computer needs less time to run a short change.',
          ],
        ),
        ask(
          'You want to add a calendar, reminders and a print button. How do you start?',
          'Choose one of the three, and leave the rest for later.',
          [
            'Ask for all three, and split up the work if it fails.',
            'Ask for all three, but tell the AI to work with care.',
            'Ask for a third of each, so that they grow side by side.',
          ],
        ),
      ],
    },
    {
      label: 'Adjusting the AI’s plan',
      lessonIds: ['week-6-day-1'],
      questions: [
        ask(
          'You asked for a sort button. The plan also says “rename variables in all files”. What do you do?',
          'Take that step out, and approve the rest of the plan.',
          [
            'Approve all of it, because clean names are always good.',
            'Approve all of it, and change the names back afterwards.',
            'Drop the plan, and let the AI start with the code.',
          ],
        ),
        ask(
          'What is the main gain of asking for a plan before any code?',
          'You can correct a wrong idea before it becomes code.',
          [
            'The AI then has to write code that has no mistakes.',
            'You can skip the review, as you have read the plan.',
            'The code gets shorter, as the plan replaces a part of it.',
          ],
        ),
        ask(
          'A plan lists the files and the steps. What else should be in it before you approve it?',
          'How you will check that the change really works.',
          [
            'How many lines of code each of the files will have.',
            'How sure the AI is that its own plan is a good one.',
            'How the app could look in a year if all goes well.',
          ],
        ),
      ],
    },
    {
      label: 'Commits as save points',
      lessonIds: ['week-6-day-2'],
      questions: [
        ask('What is a commit?', 'A snapshot of your project, with a message about it.', [
          'A copy of your whole computer, with all its programs.',
          'A list of the chats in which the code was written.',
          'A proof that the code has passed every one of its tests.',
        ]),
        ask(
          'When is a good moment to commit?',
          'When a small change works and you have read its diff.',
          [
            'At the end of the week, when all of the work is done.',
            'Right after the AI answers, before you run the app.',
            'As soon as the whole app is ready for its first users.',
          ],
        ),
        ask(
          'What is the gain of many small commits over a single large one?',
          'You lose little work when you go back one step.',
          [
            'The app runs faster, as each part is loaded alone.',
            'You need fewer tests, as Git checks each commit.',
            'The work is safe, even if your laptop gets stolen.',
          ],
        ),
      ],
    },
    {
      label: 'What status and diff tell you',
      lessonIds: ['week-6-day-2'],
      questions: [
        ask(
          'Which question does “git status” answer?',
          'Which files have changed since the last commit?',
          [
            'Which lines in a file are new, and which are gone?',
            'Which person wrote each line, and on which day?',
            'Which of the tests passed when they were last run?',
          ],
        ),
        ask(
          'You want to see the exact lines that the AI changed in login.js. What do you look at?',
          'The diff, which shows added and removed lines.',
          [
            'The status, which shows the names of the files.',
            'The log, which shows the messages of old commits.',
            'The branch, which shows where you are working now.',
          ],
        ),
        ask(
          'Git status lists a file as “untracked”. What does that mean?',
          'Git sees the file, but it is in no commit so far.',
          [
            'Git had the file once, but can no longer find it.',
            'Git has saved the file, but without any message.',
            'Git skips the file, because it contains a secret.',
          ],
        ),
      ],
    },
    {
      label: 'Branches for experiments',
      lessonIds: ['week-6-day-2'],
      questions: [
        ask(
          'When does a new branch help you the most?',
          'When you try an idea that you may throw away.',
          [
            'When you want a copy in case your disk breaks.',
            'When you want the AI to check your code for you.',
            'When you want your users to see the newest version.',
          ],
        ),
        ask(
          'You commit an experiment on its own branch, and it fails. What about your main branch?',
          'It is as it was, and you can go back to it.',
          [
            'It takes over the failed code when you switch.',
            'It is locked until the experiment is repaired.',
            'It is gone, because the new branch replaced it.',
          ],
        ),
        ask(
          'A friend says: “My code is on a local branch, so I need no backup.” Where is the mistake?',
          'The branch is on the same disk, and is lost with it.',
          [
            'Git deletes a branch if nobody uses it for some days.',
            'A branch holds the names of the files, but no content.',
            'Git can read a branch only while main is unchanged.',
          ],
        ),
      ],
    },
    {
      label: 'When to start a fresh chat',
      lessonIds: ['week-6-day-3'],
      questions: [
        ask(
          'Which sign tells you that it is time for a fresh chat?',
          'The AI keeps following a rule you dropped long ago.',
          [
            'The AI asks you a question about what you want to do.',
            'The AI gives you a short answer to a short question.',
            'The AI shows you a plan before it writes any code.',
          ],
        ),
        ask(
          'You open a new chat with a summary of your project. What do you ask the AI for first?',
          'To say in its own words what it has understood.',
          [
            'To write the code for all of the open tasks at once.',
            'To guess what else was said in the chat before this.',
            'To promise that it will repeat none of the mistakes.',
          ],
        ),
        ask(
          'One chat mixes a bug, a new design and two features. Why does a fresh chat help?',
          'The AI then sees only what matters for one task.',
          [
            'The AI knows more at the start of a chat than later.',
            'The AI repairs old bugs before a new chat begins.',
            'The AI can then work on all four topics in parallel.',
          ],
        ),
      ],
    },
    {
      label: 'Regressions and passing tests',
      lessonIds: ['week-6-day-3'],
      questions: [
        ask(
          'Adding a book worked last week. After today’s change it fails. What is this called?',
          'A regression: something that worked is now broken.',
          [
            'An edge case: the input was too unusual to expect.',
            'A merge conflict: two changes hit the same lines.',
            'A hallucination: the app shows a book that is invented.',
          ],
        ),
        ask(
          'All 30 tests pass. What do you know for sure?',
          'What those 30 tests check behaved as they expect.',
          [
            'The app has no bugs that a user could still run into.',
            'The tests cover the parts of the app that matter most.',
            'The change does what the person who asked had in mind.',
          ],
        ),
        ask(
          'A test fails after a change. Where can the mistake be?',
          'In the code, in the test or in what you expected.',
          [
            'In the code for certain, as a test is always right.',
            'In the test for certain, as the code ran yesterday.',
            'In the request for certain, as the AI only follows it.',
          ],
        ),
      ],
    },
    {
      label: 'Planning, building and reviewing',
      lessonIds: ['week-6-day-4'],
      questions: [
        ask(
          'Your goal is still unclear, and there are several ways to reach it. What do you ask the AI for?',
          'A plan with the options, their steps and their risks.',
          [
            'The finished code, so that the goal becomes clear later.',
            'A review of the code you have written up to now.',
            'A list of the files it would like to change first.',
          ],
        ),
        ask(
          'You want the AI to find weak points in a finished change. Which request fits?',
          'Here are the goal and the diff. What could go wrong?',
          [
            'Here is the diff. Please add whatever may be missing.',
            'Here is the goal. Please write the change once more.',
            'Here is the diff. Please confirm that it is ready.',
          ],
        ),
        ask(
          'You ask a second AI for its opinion on a bug. What do you give it?',
          'The goal, what happens now and what you have tried.',
          [
            'The answer of the first AI, and nothing else besides.',
            'The name of the file, so that it can think freely.',
            'The whole project, with all of its keys and passwords.',
          ],
        ),
      ],
    },
    {
      label: 'Editing by hand or prompting again',
      lessonIds: ['week-6-day-4'],
      questions: [
        ask(
          'In which situation is it best to change the code yourself?',
          'You see one wrong word, and you know why it is wrong.',
          [
            'You find the code hard to follow, and the AI is slow.',
            'You guess that one of three lines might be the cause.',
            'You have to change ten files that depend on each other.',
          ],
        ),
        ask(
          'A button says “Sent” and should say “Send”. The AI has rewritten the whole page twice. What now?',
          'Go back, change the one word yourself and run it.',
          [
            'Ask a third time, and describe the whole page again.',
            'Keep the rewritten page, and read it some other day.',
            'Start the project again, with a better first request.',
          ],
        ),
        ask(
          'You changed one line by hand. What do you do next?',
          'Run the app and check it, as with a change by the AI.',
          [
            'Commit it right away, as you know what you have typed.',
            'Ask the AI to write the same line again on its own.',
            'Leave it for now, and check it together with later work.',
          ],
        ),
      ],
    },
    {
      label: 'A time limit when you are stuck',
      lessonIds: ['week-6-day-4'],
      questions: [
        ask(
          'What does it mean to time-box a bug?',
          'You set a limit for one approach before you start.',
          [
            'You tell the AI to answer within a few seconds.',
            'You stay with the bug until it is gone for good.',
            'You note how long the repair took when it is done.',
          ],
        ),
        ask(
          'Your 30 minutes for a bug are over, and nothing works. What is the best next step?',
          'Stop, write down what you know and try another way.',
          [
            'Go on for 30 more minutes with the same request.',
            'Accept the last answer, because the time is over.',
            'Delete the project, and build it again from zero.',
          ],
        ),
        ask(
          'Which sign shows that you are in a stuck loop?',
          'Each fix breaks something else, and you lose track.',
          [
            'The AI asks you which of two ways you would prefer.',
            'A test fails once, and you can see the reason for it.',
            'A plan has four steps, and you have finished two.',
          ],
        ),
      ],
    },
    {
      label: 'Before you start a milestone',
      lessonIds: ['week-6-day-5'],
      questions: [
        ask(
          'What should be true before you start on a new feature?',
          'The app works now, and you know how to get back to it.',
          [
            'The AI has told you that the feature will be easy.',
            'The design of all the later features is finished too.',
            'The last feature is half done, so that the two can merge.',
          ],
        ),
        ask(
          'What belongs in the rules file of a project?',
          'Limits and habits that the AI must follow each time.',
          [
            'The passwords that the AI needs for its daily work.',
            'A full record of every chat you have had with the AI.',
            'A copy of the code, in case the other files get lost.',
          ],
        ),
        ask(
          'You want to begin version 0.1, but its limits are still unclear. What do you do first?',
          'Write in two sentences what is in and what is out.',
          [
            'Start anyway, because the limits show up on the way.',
            'Let the AI choose, as it has seen many such versions.',
            'Plan version 0.2 as well, so that nothing is forgotten.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'App and diff as proof',
      lessonIds: ['week-6-day-1'],
      tasks: [
        task(
          'The AI says: “Done, this works.” Explain what running the app shows you, what the diff shows you, and why you need both.',
          'Running the app shows that the behaviour really happens in the cases you tried. The diff shows exactly which files and lines changed, including changes nobody asked for. Both are needed, because the app hides side effects and extra edits, and the diff alone does not show that it works. Each of the three is worth a third.',
        ),
        task(
          'A friend sees a new button work in the app and commits without reading the diff. Say what running the app did prove, and give two examples of what your friend could miss.',
          'Running it proves that the button behaves as wanted in the case that was tried. Could miss, any two: changes in other files, an unrelated rewrite, a secret or debug line left in, a removed check, a weakened test, fragile code. What was proved is worth a third, each example a third.',
        ),
        task(
          'Someone reads a diff with care, likes it and never runs the app. Explain what this person knows, what is still unknown, and what to do before accepting.',
          'Known: exactly what changed, and that it stays inside the task. Unknown: whether it really behaves as wanted when it runs (errors, wrong result, broken neighbours). To do: run the app and try the feature, best also an edge case or something nearby. Each of the three is worth a third.',
        ),
      ],
    },
    {
      label: 'The five parts of a handoff note',
      lessonIds: ['week-6-day-3'],
      tasks: [
        task(
          'Name the five parts of a good handoff note for the next session, and say in a few words what each part is for.',
          'Completed work (what is done), current state (what works right now), decisions (what was chosen and why), next steps (the next small tasks), known issues (what is broken or risky). Other words with the same meaning count. Each part with its purpose is worth 20; a part without a purpose is worth 12.',
        ),
        task(
          'You stop work on a booking app, and someone else goes on tomorrow. Name the five things your handoff note must tell them, with an example of each.',
          'Completed work, current state, decisions, next steps, known issues, or the same in other words. Each has a believable example from a booking app, such as “cancelling works” or “we keep it on one page”. Each part with an example is worth 20; a part without an example is worth 12.',
        ),
        task(
          'A handoff note says only: “Almost finished, just fix the rest.” Name the five parts a useful note has, and what the reader has to guess without each one.',
          'Completed work, current state, decisions, next steps, known issues, or the same in other words. Each with what stays unknown, such as redoing finished work, undoing a decision, starting the wrong task or meeting a known bug again. Each part with this is worth 20; a part alone is worth 12.',
        ),
      ],
    },
    {
      label: 'Why agreement is no proof',
      lessonIds: ['week-6-day-4'],
      tasks: [
        task(
          'Two AIs suggest the same fix for a bug. Give two reasons why this does not prove that the fix is right, and say how you find out.',
          'Reasons, any two: the models learned from similar data, so they share mistakes; both got the same prompt with the same wrong assumption; neither has run the code; a likely answer is not a checked one. Finding out: run it, test it or read the change against the goal. Each reason is worth 30, the check 40.',
        ),
        task(
          'A friend says: “I asked three models, and all agree, so I can skip the check.” Answer with two reasons against this, and name a check that would be real proof.',
          'Reasons, any two: similar training data, so the same mistakes; the same question with the same wrong assumption; none of them has run the code; agreement means likely, not checked. Real check: reproduce the bug and see it gone, run a test, compare with the goal. Each reason is worth 30, the check 40.',
        ),
        task(
          'What is a second AI useful for, and what can it never replace? Explain both, and say how two models can come to the same wrong answer.',
          'Useful for: other ideas, criticism of a plan, missing cases, another explanation (one is enough). Never replaces: your own review and a real check of the behaviour. Same wrong answer: similar training data, or the same wrong assumption in the prompt. Each of the three is worth a third.',
        ),
      ],
    },
    {
      label: 'A new test must fail first',
      lessonIds: ['week-6-day-5-optional'],
      tasks: [
        task(
          'Why do you run a new test before the feature exists? Explain what a failure tells you at this point, and what a pass would tell you.',
          'A failure for the expected reason shows that the test really checks the missing behaviour, so a later pass means something. A pass shows that the test checks something else (or that the behaviour already exists), so it would not notice a missing feature. Each half is worth 50.',
        ),
        task(
          'You write a test for a feature that nobody has built yet, and it passes at once. Say what this tells you, and what you do before the AI writes the feature.',
          'It tells you that the test does not check the missing behaviour, or that the behaviour is already there. Before the feature: find out which, correct the test, and run it until it fails for the right reason. What it means is worth half, what to do the other half. “Go on, it passes”: at most 20.',
        ),
        task(
          'Describe in order how you add a small feature with the test first, from the expectation to the finished change. Explain what the first test run is for.',
          'Order: say what should happen; write the test; run it and see it fail; let the AI build the feature without touching the test; run all the tests again. The first run shows that the test really checks the missing behaviour. The order is worth 60, the purpose of the first run 40. Extra steps such as a baseline are fine.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Decide what belongs in the commit', lessonIds: ['week-6-day-2'] },
      { label: 'Catch a weakened test', lessonIds: ['week-6-day-5-optional'] },
      { label: 'Write checks you can observe', lessonIds: ['week-6-day-3', 'week-6-day-5'] },
      { label: 'Recover from a failed step', lessonIds: ['week-6-day-2', 'week-6-day-5'] },
    ],
    problems: [
      {
        title: 'The parking spaces',
        story:
          'Tomasz books parking spaces for an office in Kraków. He wrote one new test, then asked an AI: “Refuse a booking that ends before it starts.”',
        material: [
          {
            heading: 'git status (the last commit, “Add new bookings to the list”, worked)',
            lines: [
              'modified: src/bookings.js (the new rule)',
              'modified: src/header.css (a new colour for the header)',
              'modified: test/bookings.test.js',
              'untracked: .env.local (the key of the map service)',
            ],
          },
          {
            heading: 'Changed by the AI in the test file',
            lines: [
              "- it('refuses a booking that ends before it starts', () => {",
              "+ it.skip('refuses a booking that ends before it starts', () => {",
            ],
          },
          {
            heading: 'Results',
            lines: [
              'Tests before the change: 18 passed, 1 failed. Tests now: 18 passed, 1 skipped.',
              'By hand: 10:00 to 09:00 is refused, but 10:00 to 10:00 is accepted.',
            ],
          },
        ],
        tasks: [
          task(
            'Say for each of the four files if it belongs in the commit once the rule works, and why. Then write the commit message.',
            'bookings.js: yes, it is the change. bookings.test.js: yes, it tests the rule (best without the skip). header.css: no, nobody asked for it. .env.local: never, it holds a key. The message names the new rule, such as “Refuse bookings that end before they start”; “update” is too vague. Each of the five is worth 20.',
          ),
          task(
            'The AI says: “No test fails any more.” Explain why this proves nothing about the new rule. Use the test file and the numbers, and write what Tomasz asks the AI to do.',
            'The only test for the new rule is skipped with it.skip, so it no longer runs. The 18 that pass are the old ones. He asks for the test back without skip and for a new run: 19 should pass, none skipped. If it fails, the code is fixed, not the test. The skipped test is worth 40, the numbers 20, the request 40.',
          ),
          task(
            'Decide what should happen with 10:00 to 10:00. Write one check for it, and one that protects what worked before. Give start, action and expected result for each.',
            'Check 1: a booking from 10:00 to 10:00 with a clear, visible result that fits the decision, such as refused with a message and no new entry. Check 2: a normal booking, such as 10:00 to 12:00, still appears in the list. Each check is worth half. “It works correctly” as a result: at most 40.',
          ),
          task(
            'The AI’s next try leaves the booking list empty. Give at least four steps, in order, that bring Tomasz back to a state he trusts and then forward again. Name that state.',
            'Trusted state: the last commit, “Add new bookings to the list”. Steps such as: stop asking for more fixes; note what was expected and what happened; go back to that commit (keeping his own test); ask for a smaller change; run the app and tests, read the diff, commit. Without the return to the commit: at most 50; without naming the state: at most 75. Four sensible steps in order are worth 100.',
          ),
        ],
      },
      {
        title: 'The seed store',
        story:
          'Wanjiru runs the seed store of a farm group in Kenya. She wrote one new test, then asked an AI: “Show ‘Low stock’ when fewer than 10 bags are left.”',
        material: [
          {
            heading: 'git status (the last commit, “Add and remove bags”, worked)',
            lines: [
              'modified: src/stock.js (the new warning)',
              'modified: src/login.js (variables have new names)',
              'modified: test/stock.test.js',
              'untracked: notes/farmers.csv (names and phone numbers)',
            ],
          },
          {
            heading: 'Changed by the AI in the test file',
            lines: [
              "- expect(warningFor(9)).toBe('Low stock');",
              "+ expect(warningFor(9)).toBe('');",
            ],
          },
          {
            heading: 'Results',
            lines: [
              'Tests before the change: 22 passed, 1 failed. Tests now: 23 passed.',
              'By hand: 4 bags show “Low stock”, 9 bags show nothing. Nobody has tried 10 bags.',
            ],
          },
        ],
        tasks: [
          task(
            'Say for each of these four files if it belongs in the commit once the warning works, and why. Then write the commit message.',
            'stock.js: yes, it is the change. stock.test.js: yes, it tests the warning (best with the old expected value back). login.js: no, new names there are unrelated. farmers.csv: never, it holds private data. The message names the change, such as “Show low stock warning below 10 bags”; “update” is too vague. Each of the five is worth 20.',
          ),
          task(
            'The AI says: “All 23 tests pass.” Explain why this proves nothing about the warning. Use the test file and the check by hand, and write what Wanjiru asks the AI to do.',
            'The AI changed the expected value, so the test now demands no warning at 9 bags and agrees with the bug. By hand, 9 bags show nothing, although 9 is fewer than 10. She asks for the old test back, unchanged, and for a fix in stock.js. The changed value is worth 40, the check by hand 20, the request 40.',
          ),
          task(
            'What should happen with exactly 10 bags? Write one check for it, and one that protects what worked before. Give start, action and expected result for each.',
            'Check 1: with 10 bags in stock, no “Low stock” is shown, as 10 is not fewer than 10. Check 2: adding or removing bags still changes the number shown, with concrete numbers. Each check with a visible result is worth half. A warning at 10 bags costs 30. “It works correctly” as a result: at most 40.',
          ),
          task(
            'After the AI’s next try, the stock page stays blank. Give at least four steps, in order, that bring Wanjiru back to a state she trusts and then forward again. Name that state.',
            'Trusted state: the last commit, “Add and remove bags”. Steps such as: stop asking for more fixes; note what was expected and what happened; go back to that commit (keeping her own test); ask for a smaller change; run the app and tests, read the diff, commit. Without the return to the commit: at most 50; without naming the state: at most 75. Four sensible steps in order are worth 100.',
          ),
        ],
      },
      {
        title: 'The choir concert',
        story:
          'Mateo sells tickets for a choir in Montevideo. He wrote one new test, then asked an AI: “Show how many tickets are left after each sale.”',
        material: [
          {
            heading: 'git status (the last commit, “Sell tickets and list the buyers”, worked)',
            lines: [
              'modified: src/tickets.js (the new text)',
              'modified: package.json (a new package for dates)',
              'modified: test/tickets.test.js',
              'untracked: backup/buyers.json (names and emails)',
            ],
          },
          {
            heading: 'Changed by the AI in the test file (40 tickets, 2 sold)',
            lines: [
              "- expect(text).toBe('38 tickets left');",
              '+ expect(text).toBeTruthy(); // true if the text is not empty',
            ],
          },
          {
            heading: 'Results',
            lines: [
              'Tests before the change: 15 passed, 1 failed. Tests now: 16 passed.',
              'By hand: with 40 tickets and 2 sold, the page says “40 tickets left”.',
            ],
          },
        ],
        tasks: [
          task(
            'Say for each of Mateo’s four files if it belongs in the commit once the new text works, and why. Then write the commit message.',
            'tickets.js: yes, it is the change. tickets.test.js: yes, it tests the text (best with the exact check back). package.json: no, nobody needs a date package here. buyers.json: never, it holds private data. The message names the change, such as “Show tickets left after each sale”; “update” is too vague. Each of the five is worth 20.',
          ),
          task(
            'The AI says: “All 16 tests pass.” Explain why this proves nothing about the number of tickets. Use the test file and the check by hand, and write what Mateo asks the AI to do.',
            'The exact check was loosened: any text now passes, also a wrong number. By hand, the page says 40 although 38 are left, and the test does not notice. He asks for the exact check back, unchanged, and for a fix in tickets.js. The loosened check is worth 40, the check by hand 20, the request 40.',
          ),
          task(
            'Decide what happens if 3 tickets are left and someone buys 4. Write one check for it, and one that protects what worked before. Give start, action and expected result for each.',
            'Check 1: 3 tickets left, someone buys 4, with a clear, visible result that fits the decision, such as refused with a message and still 3 left. Check 2: a normal sale still works and the buyer appears in the list. Each check is worth half. “It works correctly” as a result: at most 40.',
          ),
          task(
            'The AI’s next try stops all sales. Give at least four steps, in order, that bring Mateo back to a state he trusts and then forward again. Name that state.',
            'Trusted state: the last commit, “Sell tickets and list the buyers”. Steps such as: stop asking for more fixes; note what was expected and what happened; go back to that commit (keeping his own test); ask for a smaller change; run the app and tests, read the diff, commit. Without the return to the commit: at most 50; without naming the state: at most 75. Four sensible steps in order are worth 100.',
          ),
        ],
      },
    ],
  },
});
