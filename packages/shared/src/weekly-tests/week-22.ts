import { ask, defineWeeklyTest, task } from './define.js';

const lessonIds = ['week-12-day-7'];

export const week22 = defineWeeklyTest({
  week: 22,
  choose: [
    {
      label: 'The one-page brief',
      lessonIds,
      questions: [
        ask(
          'A brief should say who the project is for. Which line does this best?',
          'Parents who share the drive to football training.',
          [
            'Everyone who owns a phone and likes good apps.',
            'People of any age who want to be more organised.',
            'Users who need a modern and simple solution.',
          ],
        ),
        ask(
          'Which line belongs under “out of scope” in the brief of a small reading list app?',
          'This version has no sharing between readers.',
          [
            'A reader can add a book and mark it as read.',
            'The list is still there after a new login.',
            'The app stores the title and the reading date.',
          ],
        ),
        ask(
          'The brief asks: “What evidence will show that it works?” Which answer is best for a packing list app?',
          'A saved list is complete when I open it again.',
          [
            'The code is modern and follows good practice.',
            'The AI says that the packing list is finished.',
            'The app has more functions than similar ones.',
          ],
        ),
      ],
    },
    {
      label: 'A smaller version in reserve',
      lessonIds,
      questions: [
        ask('What is a fallback scope?', 'A smaller version that you can still finish.', [
          'A copy of the project on a second computer.',
          'A list of extra features for a later version.',
          'A second AI tool in case the first one fails.',
        ]),
        ask(
          'You planned a quiz app with accounts, ten subjects and rankings. Which is a good fallback version?',
          'One subject, with questions and a score at the end.',
          [
            'All ten subjects, with half of each page finished.',
            'The accounts and rankings, with the quiz added later.',
            'The same plan, but with fewer tests for each part.',
          ],
        ),
        ask(
          'When is the best time to decide on your fallback version?',
          'At the start, before time gets short.',
          [
            'At the end, when you see what is missing.',
            'After the launch, when users complain.',
            'Halfway, when the first feature breaks.',
          ],
        ),
      ],
    },
    {
      label: 'Planning before the AI builds',
      lessonIds,
      questions: [
        ask(
          'You start the first task of your final project with an AI. What do you ask for first?',
          'A look at the existing code, and a plan for you to review.',
          [
            'All the features in one go, so you can test them together.',
            'A new folder structure, so the project looks professional.',
            'The code for the hardest part, and a plan once it works.',
          ],
        ),
        ask(
          'The AI’s plan says: “I assume that each user has one team.” In your app, users can have several. What do you do?',
          'Correct the plan now, before any code is written.',
          [
            'Let it build, and repair the teams in the next task.',
            'Accept it, because the AI has studied your project.',
            'Say nothing, and check whether users notice it later.',
          ],
        ),
        ask(
          'Which material helps an AI the most when it plans a change in your project?',
          'Your project rules, a map of the code and progress notes.',
          [
            'A long list of all the features you may want one day.',
            'A request to work like a senior developer with experience.',
            'The full history of every chat you had about the project.',
          ],
        ),
      ],
    },
    {
      label: 'Saving a known-good state',
      lessonIds,
      questions: [
        ask(
          'Which version of your project is a known-good state?',
          'A saved version whose main functions you have checked.',
          [
            'The latest version, because it has the newest changes.',
            'Any version that the AI has described as finished work.',
            'A version with no open tasks, checked or still unchecked.',
          ],
        ),
        ask(
          'The save function works and is tested. Next, the AI will rebuild the page layout. What do you do before that?',
          'Commit the working version, so you can return to it.',
          [
            'Ask the AI to remember how the save function works now.',
            'Start the layout at once, while the AI has the context.',
            'Commit after the layout, so that both are in one step.',
          ],
        ),
        ask(
          'A large AI change broke three pages, and you cannot see why. You have a commit from an hour ago that worked. What is the best step?',
          'Go back to that commit, and try again in smaller steps.',
          [
            'Ask for more changes on top, until the pages work again.',
            'Delete the three pages, and let the AI write new ones.',
            'Commit the broken pages, and go on with the next feature.',
          ],
        ),
      ],
    },
    {
      label: 'Loading, empty and error screens',
      lessonIds,
      questions: [
        ask(
          'A new user opens a trip planner and has no trips yet. What should the page show?',
          'A short text that there are no trips, and how to add one.',
          [
            'A blank page, because there is no data to show there yet.',
            'An error message, because the list of trips came back empty.',
            'A loading sign that stays until the first trip is added.',
          ],
        ),
        ask(
          'Saving a note fails because the network is down. Which message helps the user most?',
          'Your note is not saved yet. Check your network and try again.',
          [
            'Error 0x51: the request was ended in module net, line 212.',
            'Everything went well. Your note will appear a little later.',
            'Something went wrong here. Please contact the developer now.',
          ],
        ),
        ask(
          'A report takes six seconds to load, and the page stays blank in that time. What is the likely effect?',
          'Users think the page is broken and press things again.',
          [
            'Users wait calmly, because a blank page means progress.',
            'Users get wrong numbers, because the report came late.',
            'Users lose their account, because the page has no text.',
          ],
        ),
      ],
    },
    {
      label: 'What a passing check proves',
      lessonIds,
      questions: [
        ask(
          'All 12 tests of your app pass. What does this prove?',
          'The 12 tested cases behave as the tests expect.',
          [
            'The app has no faults that a user could ever find.',
            'The app is secure, as attacks would fail a test.',
            'The app is ready for launch, as all tests are green.',
          ],
        ),
        ask(
          'The build of your app finishes without an error. What do you know now?',
          'The tools could turn the project into its output files.',
          [
            'The calculations in the project give the right results.',
            'The users of the project will understand each page well.',
            'The private data in the project is safe from strangers.',
          ],
        ),
        ask(
          'A test opens the page “My orders” and checks only that the title is there. Which fault would it miss?',
          'The page shows the orders of another customer.',
          [
            'The page has lost its title after a redesign.',
            'The page opens with a different title by mistake.',
            'The page cannot be opened, so no title appears.',
          ],
        ),
      ],
    },
    {
      label: 'Proven services for risky parts',
      lessonIds,
      questions: [
        ask(
          'Your final project needs a login. What is the best choice for a beginner?',
          'Use a well-known login service, and set it up with care.',
          [
            'Let the AI invent a new way to store the passwords safely.',
            'Keep the passwords in a text file that only you can open.',
            'Leave the login page open until the app has enough users.',
          ],
        ),
        ask(
          'Your app should accept card payments. How do you handle the card numbers?',
          'Let a known payment provider collect and process them.',
          [
            'Store them in your database, with a note to delete them.',
            'Collect them by email, and enter each payment by hand.',
            'Save them in the browser, so your server never sees them.',
          ],
        ),
        ask(
          'For which part of a recipe app is it wisest to use a proven outside service?',
          'Resetting forgotten passwords by email',
          [
            'Sorting the recipes by cooking time',
            'Showing the ingredients as a list',
            'Counting the steps of each recipe',
          ],
        ),
      ],
    },
    {
      label: 'When you find a serious problem',
      lessonIds,
      questions: [
        ask(
          'You are adding a new chart. By chance you see that any visitor can open the private messages. What do you do first?',
          'Stop the chart, and close the access to the messages.',
          [
            'Finish the chart, and add the problem to your task list.',
            'Finish the chart, and ask the AI to hide the messages link.',
            'Stop the chart, and write a post about what you have found.',
          ],
        ),
        ask(
          'You found a security problem that is beyond your knowledge. The app is online for ten testers. What is the best step?',
          'Take the affected part offline, and ask for expert help.',
          [
            'Keep it online, because ten testers are a small number.',
            'Keep it online, and ask the AI to say that it is harmless.',
            'Take the warning out of the log, so the testers stay calm.',
          ],
        ),
        ask(
          'Nobody has tested the security of your project. A friend asks about it. What do you say?',
          'It has had no security review yet, and I plan to get one.',
          [
            'It is secure, because an AI wrote the code with great care.',
            'It is secure, because nobody has reported a problem so far.',
            'It has passed a review, because I have used the app myself.',
          ],
        ),
      ],
    },
    {
      label: 'Comparing with your first attempt',
      lessonIds,
      questions: [
        ask(
          'You repeat a challenge from the start of the course to see your progress. How do you make the comparison fair?',
          'Use the same task, and judge both by the same questions.',
          [
            'Use a harder task, so that your progress is easier to see.',
            'Repair the old result first, so that both look equally good.',
            'Judge the new result only, as you know the old one was weak.',
          ],
        ),
        ask(
          'Which sentence shows best what you have learned since your first attempt?',
          'This time I tested the empty form, and I found a fault.',
          [
            'This time the AI wrote 900 lines, where it wrote 200 before.',
            'This time I feel like a real developer, and it was more fun.',
            'This time the page has more colours, and it looks modern.',
          ],
        ),
        ask(
          'Your first attempt has embarrassing faults. What do you do with it?',
          'Keep it as it was, so the comparison stays honest.',
          [
            'Delete it, because only the final result matters.',
            'Correct the worst faults, and then compare the two.',
            'Keep it, but say that the AI made all of the faults.',
          ],
        ),
      ],
    },
    {
      label: 'A project others can follow',
      lessonIds,
      questions: [
        ask(
          'A new developer joins your project. Which note helps most to explain why it uses one database for all shops?',
          'A short record of the decision and the reasons for it.',
          [
            'A list of all the files with the date of each change.',
            'A picture of the start page with the names of the shops.',
            'A copy of the whole chat in which the AI wrote the code.',
          ],
        ),
        ask(
          'Which history of commits helps another person most?',
          'Small commits, and each message names one change.',
          [
            'One big commit at the end with the message “done”.',
            'Many commits, and each one has the message “update”.',
            'One commit per day with everything from that day.',
          ],
        ),
        ask(
          'Your project has no backups yet. What do you write in the project papers?',
          'That backups are missing, and what the next step is.',
          [
            'That backups are planned, so readers feel no worry.',
            'Nothing, because a missing part needs no description.',
            'That backups work, because you will add them quite soon.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'The loop for each small task',
      lessonIds,
      tasks: [
        task(
          'Describe how you work through one small task with an AI, from the first idea to the saved result. Name at least five steps in order.',
          'Five of: state one goal with limits and what counts as done; review a plan and clear up assumptions; build a small change; read the whole diff and ask for an explanation; run checks and read the results; save the working state and update the notes. Each is worth a fifth. A clearly wrong order costs about 20.',
        ),
        task(
          'The AI has just finished a small change. Name the three things you do between this moment and the next task, and say what each one is good for.',
          'Read the diff (and have it explained): you see what changed and understand it. Run the checks and read the results: you see whether it works. Save the working state, with notes: you can go back or continue later. Each step with its use is worth a third; without its use half of that.',
        ),
        task(
          'What do you do before the AI writes any code for a small task, and what do you do after it? Name two steps for before and three for after.',
          'Before: state one goal with limits and what counts as done; review a plan and clear up assumptions. After: read the diff or have it explained; run the checks and read the results; save the working state or update the notes. Each step is worth a fifth.',
        ),
      ],
    },
    {
      label: 'Before you add the next feature',
      lessonIds,
      tasks: [
        task(
          'The main function of your app seems to work. Name four questions you ask yourself before you add another feature.',
          'Four of: does the main path work from start to end; are bad input, loading, empty and error cases clear; does each user see only their own data; are keys and outside services set up safely; can another person find the decisions and run the checks. Each is worth a quarter. Two separate cases, such as empty and error, may count as two.',
        ),
        task(
          'Explain why one complete path through an app is worth more than five half-built features. Name two things that belong to a complete path besides the normal case.',
          'A complete path can really be used, tested and explained; half-built features help nobody and hide faults. Two of: a clear message when something fails, handling of bad input, an empty state, a loading state, data that is still there later, only allowed users see the data. The reason is worth half, each thing a quarter.',
        ),
        task(
          'A friend can create a plan in their app and now wants to add a calendar. Name four things your friend should check in the first function before that.',
          'Four of: the plan is saved and can be opened again; bad or missing input is handled; a failed save shows a clear message; empty and loading states are clear; other users cannot see the plan; keys are kept safe; notes and checks are there for others. Each is worth a quarter.',
        ),
      ],
    },
    {
      label: 'Security as part of each feature',
      lessonIds,
      tasks: [
        task(
          'You build a form in which users save private notes. Name four security points you check for it, and say what could happen without each one.',
          'Four of: checking the input; access control (only the owner reads a note); no private data shown or logged; keys kept out of the code; safe packages; limits on use; errors logged without private data. Each point with a fitting danger is worth a quarter; without the danger half of that.',
        ),
        task(
          'Why should you think about security while you build a feature, and not only on the last day? Give a reason, and name three points you check.',
          'Reason: late problems are costly to repair, are missed under time pressure, or are already built into the design. Three of: input checks, access control, exposed data, keys and secrets, risky packages, limits on use, error logs. The reason is worth 40, each point 20.',
        ),
        task(
          'A teammate says: “I will run a security scan at the end, that is enough.” Explain what is wrong with this, and name three points to check for each feature.',
          'A scan finds only some known faults; it often misses rules of the app, such as who may see what, and late repairs are costly. One good reason is enough. Three of: input checks, access control, exposed data, secrets, risky packages, limits on use, error logs. The reason is worth 40, each point 20.',
        ),
      ],
    },
    {
      label: 'What a launch needs besides code',
      lessonIds,
      tasks: [
        task(
          'The code of your app is finished. Name four other things that must be ready before a public launch, and say what each one is for.',
          'Four of: hosting and settings, domain, database and its migrations, monitoring, cost limits, backups with a tested recovery, a way to go back (rollback), a person responsible. Security or privacy checks also count. Each with its purpose is worth a quarter; without the purpose half of that.',
        ),
        task(
          'After a launch, the app can be down without your knowledge, data can be lost, or a new version can be broken. What do you prepare for each case, and how does it help?',
          'App down: monitoring or alerts, so you hear of it quickly. Lost data: a backup, best with a tested recovery, to bring the data back. Broken version: a way to return to the last working version (rollback). Each with how it helps is worth a third; without the help 20.',
        ),
        task(
          'It is the first night after your launch, and something goes wrong. Which four things do you wish you had prepared? Say how each one helps you.',
          'Four of: monitoring or alerts, a backup that was tested, a way back to the last version, a cost limit, a named person who is responsible, notes on settings and hosting, logs, a contact for users. Each with how it helps is worth a quarter; without the help half of that.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Cut a project down to one path', lessonIds },
      { label: 'Plan the next small task', lessonIds },
      { label: 'Separate evidence from claims', lessonIds },
      { label: 'Decide if a project can launch', lessonIds },
    ],
    problems: [
      {
        title: 'The choir that wants everything',
        story:
          'Hana builds an app for her choir in Brno as her final project. She has eight hours left.',
        material: [
          {
            heading: 'Her list of ideas',
            lines: [
              'Singers say if they come to a rehearsal, a chat, ticket sales by card, a shop for sheet music',
            ],
          },
          {
            heading: 'What exists today',
            lines: [
              'A singer can press “I will come” (reply.ts). The code has no message for a failed save.',
              'The chat page opens, but messages cannot be sent.',
            ],
          },
          {
            heading: 'Checks and setup',
            lines: [
              'Ran today: 9 tests of the reply button, all passed. The app runs only on her laptop.',
              'Never tried: a second account, a failed save. There is no backup.',
            ],
          },
          {
            heading: 'Her text for the project page',
            lines: ['“Fully tested and secure. Ready for all choirs!”'],
          },
        ],
        tasks: [
          task(
            'Choose the one path that Hana should finish in eight hours, and describe its steps. Say what she leaves out, and name a smaller version in case time runs short.',
            'Path: a singer opens a rehearsal, replies, and the reply is saved and seen later. Left out: chat, ticket sales, shop. A smaller version, such as one rehearsal with a simple list of replies. The path with its steps is worth 40, what is left out 30, the smaller version 30. Keeping card payments or the chat: at most 50.',
          ),
          task(
            'Write the next small task for the AI about the failed save. Include the goal, the file it may change, how Hana tests it, and one reason to stop and ask.',
            'Goal: a clear message when a reply is not saved. File: reply.ts (with its test is fine). Test: make a save fail, such as with the network off, and see the message. One stop, such as other files must change or a new package is needed. Each of the four is worth a quarter. Adding other features: at most 60.',
          ),
          task(
            'Compare her project text with the checks. What has really been shown, and which claims have no evidence? Then write one honest sentence for the page.',
            'Shown: 9 tests of the reply button passed, on her laptop. No evidence: “fully tested” (failed save and second account never tried), “secure”, “ready for all choirs”. The sentence is honest, such as a prototype that runs locally with the reply button tested. Shown is worth 30, the claims 40, the sentence 30.',
          ),
          task(
            'What is the status of Hana’s app: ready for a limited preview, ready for public launch, or not ready? Give two reasons from the case, and name the next smallest step.',
            'Not ready. Two of: runs only on her laptop, no second account tried, no message for a failed save, no backup. A small next step, such as trying a second account or repairing the failed save. The decision is worth 30, each reason 20, the step 30. Limited preview: at most 50. Public launch: at most 20.',
          ),
        ],
      },
      {
        title: 'Borrow a drill from next door',
        story:
          'Tomás builds an app in Porto in which neighbours lend tools to each other. He has one weekend left.',
        material: [
          {
            heading: 'Still on his list',
            lines: ['Star ratings, a map, deposits by card, a reminder on the day a tool is due'],
          },
          {
            heading: 'What works online today',
            lines: [
              'Borrow a tool, see it in your list, give it back. The due date is saved but never shown (loan.ts).',
            ],
          },
          {
            heading: 'Checks and setup',
            lines: [
              'Done: two test accounts, each sees only its own loans. A backup was restored once.',
              'Done: went back to the older version once. Not set up: alerts for errors, a cost limit.',
              'Six neighbours know that it is a trial and have agreed to use it for two weeks.',
            ],
          },
          {
            heading: 'What the AI wrote',
            lines: ['“The app is production-ready and can serve the whole city.”'],
          },
        ],
        tasks: [
          task(
            'Tomás has one weekend. Describe the one path the app must do well, and decide for each of the four items on his list: now or later? Give a reason for each.',
            'Path: borrow a tool, see it with its due date, give it back. Later: ratings, map, and card deposits (complex and risky). The reminder may be now or later with a reason, as it fits the path; showing the date may come first. The path is worth 40, the four decisions with reasons 60. Card deposits now: at most 60.',
          ),
          task(
            'Write the next small task for the AI, about the due date. Include the goal, the file it may change, how Tomás tests it, and one reason to stop and ask.',
            'Goal: the borrower sees the due date in the list of loans. File: loan.ts (with its test is fine). Test: borrow a tool and compare the date shown with the saved one. One stop, such as other files or the database must change. Each of the four is worth a quarter. Adding the map or payments: at most 60.',
          ),
          task(
            'Test the AI’s sentence against the facts. Name two things that have really been checked, two that are missing or unknown, and write an honest sentence instead.',
            'Checked, two of: accounts see only their own loans, a backup was restored, going back worked. Missing or unknown, two of: alerts, cost limit, use by many people, real users so far, a security review. Honest sentence, such as a trial for six neighbours. Checked is worth 30, missing 40, the sentence 30.',
          ),
          task(
            'What is the status of Tomás’s app: ready for a limited preview, ready for public launch, or not ready? Give two reasons from the case, and name the next smallest step.',
            'Limited preview: six people know that it is a trial, and access, backup and going back were tried. Public launch is not possible: no alerts, no cost limit. Next step: set up alerts or the cost limit, or show the due date. Decision 40, each reason 15, step 30. “Not ready” with good reasons: at most 70. Public launch: at most 20.',
          ),
        ],
      },
      {
        title: 'The notes of the other pupil',
        story:
          'Aisha builds an app in Nairobi in which pupils book a tutor. She wants to show it on Friday, in three days.',
        material: [
          {
            heading: 'Planned for Friday',
            lines: ['Book a tutor, video lessons, an AI that corrects homework, payments, a blog'],
          },
          {
            heading: 'Her test log from today, on the test server',
            lines: [
              '10:05 Pupil A books a tutor and writes a private note. Both are saved.',
              '10:20 Pupil B changes the number in the address of the page and reads A’s note (notes.ts).',
              '10:40 Booking without a date: a clear message appears. Payments: not tried.',
            ],
          },
          {
            heading: 'What she tells the school',
            lines: ['“All tests went well. Pupils can start on Friday, and payments work.”'],
          },
        ],
        tasks: [
          task(
            'Choose the one path that Aisha should show on Friday, and describe its steps. Say what she leaves out, and name a smaller version in case time runs short.',
            'Path: a pupil chooses a tutor and a date, books, and sees the booking. Left out: video lessons, AI homework, payments, blog. A smaller version, such as booking one tutor without notes. The path with its steps is worth 40, what is left out 30, the smaller version 30. Keeping video or payments: at most 50.',
          ),
          task(
            'Write the next small task for the AI, for the problem at 10:20. Include the goal, the file it may change, how Aisha tests it, and one reason to stop and ask.',
            'Goal: only the pupil who owns a note (and allowed people, such as the tutor) can read it. Saying that the server checks this is good, but not needed. File: notes.ts (with its test is fine). Test: pupil B opens A’s note again and is refused. One stop, such as login code or other files must change. Each of the four is worth a quarter. Only hiding the link or number: at most 50.',
          ),
          task(
            'Compare what she tells the school with her log. What has been shown, what is wrong, and what is unknown? Then write the honest version in one or two sentences.',
            'Shown: booking and saving work, and a missing date gives a clear message. Wrong: “all tests went well”, as pupil B could read A’s note. Unknown: payments were never tried. Honest version names the open problem and that it is not ready for pupils. Each of the four is worth a quarter.',
          ),
          task(
            'What is the status of Aisha’s app: ready for a limited preview, ready for public launch, or not ready? Give two reasons from the case, and name the next smallest step.',
            'Not ready for pupils. Two reasons: B can read A’s private note; payments were not tried; it was tested only on a test server; or another real gap in the case. Next step: close the access to notes and test it again with two accounts. Decision 30, each reason 20, step 30. A demo by Aisha with invented data is fine. A preview or launch with real pupils: at most 30.',
          ),
        ],
      },
    ],
  },
});
