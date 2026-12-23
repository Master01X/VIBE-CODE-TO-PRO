import { ask, defineWeeklyTest, task } from './define.js';

export const week21 = defineWeeklyTest({
  week: 21,
  choose: [
    {
      label: 'The least access an agent needs',
      lessonIds: ['week-12-day-1'],
      questions: [
        ask(
          'You want an agent to find out why a report shows the wrong total. You will fix it yourself. Which access is enough?',
          'Read the files that build the report.',
          [
            'Read and edit the files of the report.',
            'Edit any file, but only on a new branch.',
            'Run any command, but only for one hour.',
          ],
        ),
        ask(
          'You want to see a suggested change before any file is touched. Which access fits?',
          'Read the files, and show a patch for approval.',
          [
            'Edit the files, and send you a summary later.',
            'Edit the files, and undo the change if you object.',
            'Read the files, and publish the patch when it is done.',
          ],
        ),
        ask(
          'An agent should correct one form and run its tests. Which access fits best?',
          'Edit the files of the form, and run its tests.',
          [
            'Edit the whole project, and run any command.',
            'Edit the files of the form, and deploy the result.',
            'Read the whole project, and change the test data.',
          ],
        ),
      ],
    },
    {
      label: 'A pull request that is easy to review',
      lessonIds: ['week-12-day-5'],
      questions: [
        ask(
          'Which text about checks helps a reviewer the most?',
          'Ran the 14 cart tests: 13 passed, 1 failed on empty carts.',
          [
            'Tested the cart with great care, and it all looks fine now.',
            'The AI has confirmed that the cart code works as expected.',
            'The cart is a small change, so there is little to test here.',
          ],
        ),
        ask(
          'You fixed a date bug and also renamed 40 files. How do you hand this over for review?',
          'As two pull requests, one for the fix and one for the names.',
          [
            'As one pull request, so the reviewer sees all of it at once.',
            'As one pull request, with the renamed files left unmentioned.',
            'As 41 pull requests, with one for each file that has changed.',
          ],
        ),
        ask(
          'Your change works, but very long names still break the layout. What do you write in the pull request?',
          'That long names still break the layout, and what you plan.',
          [
            'That the layout is finished, as few people have long names.',
            'Nothing yet, and you answer if the reviewer notices it.',
            'Only that some small details may be improved at a later time.',
          ],
        ),
      ],
    },
    {
      label: 'Approving actions with a big effect',
      lessonIds: ['week-12-day-2'],
      questions: [
        ask(
          'An assistant is connected to four services. Which action most needs a person’s approval first?',
          'Sending a price change by email to all customers.',
          [
            'Searching the public help pages for a setting.',
            'Drafting a reply that stays in the drafts folder.',
            'Listing the open tasks of a small test project.',
          ],
        ),
        ask(
          'A window asks: “Allow the assistant to continue?” What must it also show to make your approval useful?',
          'Which action will run, and on which data or account.',
          [
            'How sure the assistant is that the action is right.',
            'How many other people have pressed the same button.',
            'How much time the assistant will save you with this.',
          ],
        ),
        ask(
          'An assistant wants to give a new colleague admin rights. Who should approve this?',
          'A person who is responsible for access to that system.',
          [
            'The assistant itself, if it can explain the reason well.',
            'The new colleague, because the rights are meant for them.',
            'Any person in the team who happens to be online just then.',
          ],
        ),
      ],
    },
    {
      label: 'Sharing only what the AI needs',
      lessonIds: ['week-12-day-2'],
      questions: [
        ask(
          'The AI should help with a slow query on a table of patients. What do you share?',
          'The query, the table columns and a few invented rows.',
          [
            'The query and a full export, as real data is precise.',
            'The query and the password, so it can look for itself.',
            'The query and fifty real rows, with a request for secrecy.',
          ],
        ),
        ask(
          'A login to a mail service fails. How do you tell the AI about the key you use?',
          'Say what type of key it is and where it is configured.',
          [
            'Paste the key, and delete the chat when you are finished.',
            'Paste half of the key, so the AI can check how it starts.',
            'Send a picture of the key, as a picture is hard to copy.',
          ],
        ),
        ask(
          'You are unsure whether a customer’s complaint may be pasted into an AI tool. What do you do?',
          'Wait, and ask the person responsible for that data.',
          [
            'Paste it, as the customer sent the text to you anyway.',
            'Ask the AI tool whether it is allowed to read the text.',
            'Paste it, and remove the text if somebody objects later.',
          ],
        ),
      ],
    },
    {
      label: 'Work that can run side by side',
      lessonIds: ['week-12-day-3'],
      questions: [
        ask(
          'Which two tasks can two people safely start at the same time?',
          'Correct the help page, and make the logo file smaller.',
          [
            'Rename the price field, and build a page that reads it.',
            'Rewrite the login form, and add a field to that same form.',
            'Choose the database, and write the queries that will use it.',
          ],
        ),
        ask(
          'Task B needs the data format that task A is still deciding. What is the best plan?',
          'Agree on the format first, and then start task B.',
          [
            'Start both now, and let task B guess the format.',
            'Start both now, and give each its own data format.',
            'Give both to two agents, as they will work it out.',
          ],
        ),
        ask(
          'Two agents would both have to change checkout.ts in many places. What is the best choice?',
          'Do the two tasks one after the other.',
          [
            'Start both and keep the one that ends first.',
            'Start both and join the files by hand later.',
            'Let a third agent edit the file as well.',
          ],
        ),
      ],
    },
    {
      label: 'What a separate branch gives you',
      lessonIds: ['week-12-day-3'],
      questions: [
        ask(
          'Two changes were made on separate branches. Each one passes its tests. What do you know about them together?',
          'Little: they can still clash once they are combined.',
          [
            'They fit together, because both sets of tests passed.',
            'They fit together, because each had its own branch.',
            'They will clash, because branches can never share code.',
          ],
        ),
        ask(
          'What is the main benefit of giving each agent its own branch and working folder?',
          'One agent’s edits cannot overwrite the other’s files.',
          [
            'The work of each agent counts as reviewed and approved.',
            'The agents will always choose the same names and rules.',
            'The finished branches can be merged without any conflict.',
          ],
        ),
        ask(
          'Git reports a conflict between your change and a colleague’s. What do you do first?',
          'Find out what each of the two changes wanted to achieve.',
          [
            'Keep your own version, because you know that it works.',
            'Keep the newer version, because it has the latest ideas.',
            'Keep both versions of the lines, so that no work is lost.',
          ],
        ),
      ],
    },
    {
      label: 'When a check turns red',
      lessonIds: ['week-12-day-4'],
      questions: [
        ask(
          'You made a page faster, and now a test for the sort order fails. What do you do first?',
          'Find out why the sort order is different now.',
          [
            'Delete the test, because the page is faster now.',
            'Change the expected order to match the new result.',
            'Skip the test, and come back when users complain.',
          ],
        ),
        ask(
          'The AI turns off a linter rule, and the warning is gone. What has really changed?',
          'The code is the same, and the warning is now hidden.',
          [
            'The code is repaired, as the linter finds no fault now.',
            'The code is safer, as the AI has judged the rule for you.',
            'The code is faster, as the linter has less work to do.',
          ],
        ),
        ask(
          'The business rule has changed, so an old test now expects the wrong price. What is the right step?',
          'Update the test to the new rule, and write down why.',
          [
            'Remove the test, because prices will change again soon.',
            'Accept any price in the test, so that it stays green.',
            'Leave the test red, because a test must stay as it was.',
          ],
        ),
      ],
    },
    {
      label: 'What each quality tool catches',
      lessonIds: ['week-12-day-4'],
      questions: [
        ask(
          'A function expects a number, but one file passes it a text. Which tool is made to find this?',
          'The type checker',
          ['The code formatter', 'The spell checker', 'The page profiler'],
        ),
        ask(
          'Every developer uses different spaces and line breaks, so changes are hard to read. Which tool solves this?',
          'A formatter',
          ['A type checker', 'A unit test', 'A build tool'],
        ),
        ask(
          'Shipping should be free from 50 euros, but the code says 60. Which check can find this?',
          'A test that orders for 50 euros and checks the shipping.',
          [
            'A type check that confirms that the limit is a number.',
            'A formatter that puts the limit on a line of its own.',
            'A build that shows that the project can be put together.',
          ],
        ),
      ],
    },
    {
      label: 'Using official documentation',
      lessonIds: ['week-12-day-5', 'week-12-day-2'],
      questions: [
        ask(
          'The AI shows how to call a library, but your project uses an older version of it. What do you check?',
          'The official docs for the version that you have installed.',
          [
            'The newest blog post that explains how the library works.',
            'The answer of a second AI that knows the same library well.',
            'The official docs for the newest version that is available.',
          ],
        ),
        ask(
          'The AI says: “This setting is on by default.” How do you check that well?',
          'Look the setting up in the official reference yourself.',
          [
            'Ask the AI how sure it is, and accept a high number.',
            'Ask the AI again in a new chat, and compare the answers.',
            'Look for a forum post in which somebody says the same.',
          ],
        ),
        ask(
          'What is the best way to start reading the long documentation of a payment service?',
          'With one clear question, such as “how do I test a refund?”',
          [
            'With the first page, and then each page in the given order.',
            'With the code examples, which you copy into your project.',
            'With an AI summary, which replaces the pages for your work.',
          ],
        ),
      ],
    },
    {
      label: 'Estimates that admit doubt',
      lessonIds: ['week-12-day-5'],
      questions: [
        ask(
          'Your team asks how long an export button will take. You have built similar ones, but this data is new. Which answer is best?',
          'One to three days, if the data can be read as it is now.',
          [
            'Exactly 11 hours and 20 minutes, with breaks included.',
            'It will be ready tomorrow, because it is only a button.',
            'Nobody can ever know that, so please wait until it is done.',
          ],
        ),
        ask(
          'A task depends on an outside service that you have never used. What do you do before you give an estimate?',
          'Try the service briefly, to see what it can do.',
          [
            'Double the first number that comes to your mind.',
            'Ask the AI for a number, and pass it on as yours.',
            'Promise a short time, so the team stays motivated.',
          ],
        ),
        ask(
          'Halfway through a task you find a problem that will add two days. What do you do?',
          'Tell the team now, and give a new range with the reason.',
          [
            'Drop some of the tests quietly, so the date can stay.',
            'Say nothing yet, because you may still catch up later on.',
            'Tell the team on the last day, when you know the exact delay.',
          ],
        ),
      ],
    },
    {
      label: 'When to bring in an expert',
      lessonIds: ['week-12-day-6'],
      questions: [
        ask(
          'Which question should go to a qualified person before you act?',
          'May we store the health data of our users abroad?',
          [
            'Which of these two greens looks better on a button?',
            'How do I sort a list of names from A to Z in code?',
            'What is a clear name for the page with the settings?',
          ],
        ),
        ask(
          'An AI writes a contract for your first paying client, and it looks complete. What is it worth?',
          'It is a draft that a lawyer should check before use.',
          [
            'It is legal advice, as the AI has read many contracts.',
            'It is valid everywhere, as contract law is all the same.',
            'It is safe to sign, if a second AI finds no mistake in it.',
          ],
        ),
        ask(
          'Strangers may have opened customer accounts in your live shop. You have never handled this before. What is the best step?',
          'Get a security expert, and keep the logs as they are.',
          [
            'Delete the logs, so that the strangers learn no more.',
            'Post all the details online, and ask who can help you.',
            'Wait a week, and see if any customer reports a problem.',
          ],
        ),
      ],
    },
    {
      label: 'Honest words about your project',
      lessonIds: ['week-12-day-6'],
      questions: [
        ask(
          'Your app runs on your laptop, and only you have used it. How do you describe it in your portfolio?',
          'A working prototype that I have tested myself.',
          [
            'A live product that is ready for its first users.',
            'A popular app that people enjoy using every day.',
            'A proven service with a growing number of users.',
          ],
        ),
        ask(
          'Your app feels faster after a change, but you measured nothing. What may you write?',
          'I made the images smaller, and I took no measurements.',
          [
            'I made the app about 40% faster with smaller images.',
            'I made the app twice as fast, as anyone can easily see.',
            'I made the app faster for all users on every device.',
          ],
        ),
        ask(
          'An AI wrote most of the code, and you planned, reviewed and tested it. What do you write?',
          'Planned, reviewed and tested by me; code mostly by an AI.',
          [
            'Written by me from the first line to the last, by hand.',
            'Made by a team of developers under my personal direction.',
            'Built by me, and I will name the AI only if someone asks.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'What a checkpoint report holds',
      lessonIds: ['week-12-day-1'],
      tasks: [
        task(
          'An agent works on a long task in several steps. What should it report when it pauses at a checkpoint? Name at least four things.',
          'Four of: what is completed, which files changed, which checks ran and their exact results, open questions or doubts, the next proposed action, the approval it needs. Other words with the same meaning count. Each is worth a quarter. Only “a summary” or “the status”: at most 30.',
        ),
        task(
          'What is a checkpoint in the work of an agent? Explain what it is for, and name three things that the agent should report there.',
          'A pause at which a person reviews the work and approves, redirects or stops it before the next or riskier step. Three of: work done, files changed, checks with results, open questions, next action, approval needed. The meaning and purpose are worth 40, each reported thing 20.',
        ),
        task(
          'An agent pauses and writes only: “Going well. Shall I continue?” Name four things that are missing, and explain why you cannot decide without them.',
          'Four of: what is done, files changed, checks run with exact results, open questions or doubts, the next planned action, what approval it asks for. Reason: without them you cannot see what happened or what you would be approving. The four things are worth 70, the reason 30.',
        ),
      ],
    },
    {
      label: 'Agreeing on a contract first',
      lessonIds: ['week-12-day-3'],
      tasks: [
        task(
          'Two people build two parts that must work together. What is a contract between the parts, and what should it settle? Name at least three points.',
          'A contract is a shared agreement on how the parts meet, made before the building starts. Three of: inputs and outputs (names, formats, values), who owns what, error or empty cases, what must stay stable, an example or test. The meaning is worth 40, each point 20.',
        ),
        task(
          'One agent builds a search page, and another builds the service behind it. Name three things they must agree on first, and describe one thing that breaks if they do not.',
          'Three of: what the page sends, what comes back (field names, formats), what happens with no result or an error, who owns which part, what may not change, an example or test. One believable break, such as different field names or an unhandled error. Each of the four parts is worth a quarter.',
        ),
        task(
          'A teammate says: “Let us both start now, and we will fit the parts together at the end.” Explain the risk with an example, and name two things to settle first.',
          'Risk: each side guesses names, formats or behaviour, so the parts do not fit and joining them costs more time than was saved. A concrete example of a mismatch. Two of: inputs and outputs, error or empty cases, owner of each part, what stays stable, a test. Risk with example is worth half, each thing a quarter.',
        ),
      ],
    },
    {
      label: 'Making something faster, step by step',
      lessonIds: ['week-12-day-4'],
      tasks: [
        task(
          'A page is slow. Describe the way from the complaint to a change that you keep. Name at least five steps in order.',
          'Five of: reproduce the slow behaviour; measure it first (baseline, with the environment); find the biggest cause with evidence; make the smallest change for it; check that all still works; measure again in the same way; keep it only if it helped. Another sensible step, such as reviewing the change, also counts. Each is worth a fifth. No measurement before the change: at most 60.',
        ),
        task(
          'What is a baseline, and why do you need one before you make an app faster? Also say what must stay the same when you measure again.',
          'A baseline is a measurement taken before the change. It is needed to compare, so you can see whether the change helped. The second measurement uses the same action in similar conditions (device, data, network or environment; one or two are enough). Each of the three parts is worth a third.',
        ),
        task(
          'The AI says: “The app is slow, so I will add a cache.” Explain what should happen before that, and name one risk that a cache brings.',
          'First: reproduce and measure the slow action, and find the real cause with evidence, because the cache may not touch it; then choose the smallest change that fits. A risk: old (stale) data, hard rules for when to refresh, more cost or complexity. Measuring and finding the cause are worth 70, the risk 30.',
        ),
      ],
    },
    {
      label: 'Preparing a question for an expert',
      lessonIds: ['week-12-day-6'],
      tasks: [
        task(
          'You ask a security expert for help with a problem in your app. What do you prepare? Name at least four things, and one thing you leave out.',
          'Four of: the decision or problem, the app and affected users, relevant setup or versions, what was seen and when, what was tried with results, known risks, the deadline, exact questions. Leaves out: passwords, keys or private data that is not needed. Each of the four is worth 20, the part left out 20.',
        ),
        task(
          'You write to a lawyer: “Is my app legal?” Explain why this message helps little, and name four things that would make it useful.',
          'It is too vague: the lawyer cannot see what must be decided. Four of: what the app does and for whom, which data it stores, the country, the exact question or decision, what was done so far, known risks, the deadline. The reason is worth 20, each thing 20.',
        ),
        task(
          'Data has vanished from your live app, and a specialist will help. What do you write to them? Name four kinds of information, and say what you do not send.',
          'Four of: what happened and when, which users or data are affected, the setup or versions, what was tried and with what result, evidence such as logs, risks or deadline, exact questions. Not sent: passwords, keys or customer records that are not needed; one is enough. Each of the four is worth 20, the part not sent 20.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Turn a wish into a small task', lessonIds: ['week-12-day-5'] },
      { label: 'Judge the access a tool asks for', lessonIds: ['week-12-day-2'] },
      { label: 'Set the limits for an agent', lessonIds: ['week-12-day-1'] },
      { label: 'Check what the agent really did', lessonIds: ['week-12-day-1'] },
    ],
    problems: [
      {
        title: 'The garden with the watering plan',
        story:
          'Ingrid runs an app for a shared garden in Bergen. It shows who waters the plants on which day.',
        material: [
          {
            heading: 'Message from Per, who missed his turn twice',
            lines: [
              '“The app does not work for me. Please add a chat robot that runs the whole garden!”',
            ],
          },
          {
            heading: 'A calendar tool she wants to connect, to show the public holidays',
            lines: [
              'It asks to: read all her calendars, change and delete events, and see her contacts.',
            ],
          },
          {
            heading: 'Her request to an agent',
            lines: ['“Fix plan.ts, the week must show all 7 days. Do whatever is needed.”'],
          },
          {
            heading: 'The agent’s answer, and what Ingrid sees in the change',
            lines: [
              '“Fixed! All tests pass.” Files changed: plan.ts, plan.test.ts, login.ts',
              'plan.test.ts, old line: expect(days).toHaveLength(7)',
              'plan.test.ts, new line: expect(days).toBeDefined()',
            ],
          },
        ],
        tasks: [
          task(
            'Write two questions that Ingrid asks Per before she builds anything. Then suggest one small improvement she could test, and say what stays out for now.',
            'Two open questions about Per’s problem (what he tried or expected, where he got lost, how he missed his turn). One small, testable improvement to the plan page, such as showing his next turn clearly. Left out: the chat robot. Questions are worth 40, the improvement 40, what stays out 20. Building the robot: at most 40.',
          ),
          task(
            'Which access is more than the calendar tool needs, and why is that a risk? Suggest a narrower setup.',
            'Too much: reading all calendars, changing and deleting events, seeing contacts; the job is only to show public holidays. Risk: private dates or contacts can leak, or events can be changed or lost. Narrower: read the public holiday calendar only, or use no private account at all. Too much access is worth 40, the risk 30, the setup 30.',
          ),
          task(
            'Rewrite her request to the agent. Include the goal, the files it may change, how she can tell that it is done, and two situations in which it must stop and ask.',
            'Goal: the week shows all 7 days. Files: plan.ts only, or with its test file. Done: a result she can see or test, such as 7 days on the page. Two stops, such as other files needed, a test would have to change, a secret or a delete command appears. Each of the four parts is worth a quarter. Keeping “whatever is needed”: at most 50.',
          ),
          task(
            'Why does “All tests pass” prove little here? Name two problems in the change, and say what Ingrid does next.',
            'The test was made weaker: it now only checks that days exists, not that there are 7. login.ts was changed although it has nothing to do with the task. Next: she does not accept it; she restores the old test, undoes or closely reviews login.ts, and runs the test again. Each problem is worth 35, the next step 30.',
          ),
        ],
      },
      {
        title: 'The reminders of the animal clinic',
        story:
          'Kwame builds an app for an animal clinic in Accra. It reminds pet owners of their visits.',
        material: [
          {
            heading: 'Message from Efua at the front desk',
            lines: ['“Too many people miss their visit. Make the app call everyone each morning!”'],
          },
          {
            heading: 'A mail assistant he wants to connect, to write drafts of reminders',
            lines: ['It asks to: read the whole mailbox, send mail to anyone, and manage users.'],
          },
          {
            heading: 'His request to an agent',
            lines: ['“Reminders show the wrong time. Look at remind.ts and sort it out.”'],
          },
          {
            heading: 'The agent’s answer, and what Kwame sees',
            lines: [
              '“Done. I ran the reminder tests and everything is green.”',
              'Output of the test command: No test files found.',
              'Files changed: remind.ts, prices.ts',
            ],
          },
        ],
        tasks: [
          task(
            'Write two questions that Kwame asks Efua before he builds anything. Then suggest one small step he could test, and say what stays out for now.',
            'Two open questions about the problem (who misses visits, do they get or read the reminder, when it arrives, what they say). One small, testable step, such as a clearer reminder or another sending time for some visits. Left out: calling everyone each day. Questions are worth 40, the step 40, what stays out 20. Building the calls: at most 40.',
          ),
          task(
            'Which access is more than the mail assistant needs, and what could go wrong with it? Suggest a narrower setup.',
            'Too much: reading the whole mailbox, sending to anyone, managing users; it only has to write drafts. Danger: private mail is exposed, wrong mail goes to customers, or accounts are changed. Narrower: drafts only, a person sends them, perhaps a test mailbox. Too much access is worth 40, the danger 30, the setup 30.',
          ),
          task(
            'Kwame first wants to know the cause, and no file may change. Rewrite his request: the goal, what the agent may do, what it must report, and two reasons to stop and ask.',
            'Goal: find why reminders show the wrong time. May only read files such as remind.ts (running checks is fine), no edits. Report: the likely cause with evidence, facts apart from guesses. Two stops, such as a key or customer data appears, or it needs to edit or to use the live system. Each of the four is worth a quarter. Allowing edits: at most 60.',
          ),
          task(
            'What does the output say about the agent’s claim? Name one more problem in its work, and say what Kwame does next.',
            'No test was run at all, so “everything is green” is false or proves nothing. Also, prices.ts was changed, which has nothing to do with reminders. Next: he does not accept it, undoes or reviews prices.ts, and checks the reminder time with a real test or by hand. The claim is worth 40, the other problem 30, the next step 30.',
          ),
        ],
      },
      {
        title: 'One bike, two customers',
        story:
          'Lucía runs a bike rental in Valparaíso. Last Saturday two customers had booked the same bike.',
        material: [
          {
            heading: 'Message from Diego, who works in the shop',
            lines: ['“Bookings are chaos. We need a completely new app with a map and chat!”'],
          },
          {
            heading: 'A database assistant she wants to connect, to explain one table',
            lines: ['It asks to: read and change all tables of the live database.'],
          },
          {
            heading: 'Her request to an agent',
            lines: ['“Stop double bookings in booking.ts. You can change anything you like.”'],
          },
          {
            heading: 'The agent’s answer, and what Lucía sees',
            lines: [
              '“Double bookings are now impossible. 8 of 8 tests pass.”',
              'The 8 tests: open the page, show prices, change the language, and 5 more on the page design.',
              'Files changed: booking.ts, and a new file that deletes old bookings.',
            ],
          },
        ],
        tasks: [
          task(
            'Write two questions that Lucía asks Diego before she builds anything. Then name one small task for the real problem, and say what stays out for now.',
            'Two open questions about the problem (what happened on Saturday, how the two bookings were made, how often it happens). One small task: a bike that is taken cannot be booked again for that time, or staff see a warning. Left out: new app, map, chat. Questions are worth 40, the task 40, what stays out 20. Building the new app: at most 40.',
          ),
          task(
            'Which access is more than the database assistant needs, and what could go wrong with it? Suggest a safer setup.',
            'Too much: all tables, the right to change them, and the live data; the job is to explain one table. Danger: customer data is exposed, or bookings are changed or lost. Safer: only the structure of that table, invented rows or a test copy, read-only. Too much access is worth 40, the danger 30, the setup 30.',
          ),
          task(
            'Rewrite her request to the agent. Include the goal, what it may change, how she can test the result, and two situations in which it must stop and ask.',
            'Goal: the same bike cannot be booked twice for the same time. May change booking.ts, or with its tests, nothing else. Test: a second booking for the same bike and time is refused. Two stops, such as data would be deleted, the database or other files must change. Each of the four is worth a quarter. Keeping “anything you like”: at most 50.',
          ),
          task(
            'Do the 8 tests prove the agent’s claim? Explain, name the most dangerous part of the change, and say what Lucía does next.',
            'No: none of the tests books the same bike twice, so the claim is not shown. Most dangerous: the new file that deletes old bookings, which nobody asked for. Next: she does not accept or run it, removes that file, and tests two bookings for the same bike and time. Each of the three is worth a third.',
          ),
        ],
      },
    ],
  },
});
