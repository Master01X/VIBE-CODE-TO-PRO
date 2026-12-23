import { ask, defineWeeklyTest, task } from './define.js';

export const week20 = defineWeeklyTest({
  week: 20,
  choose: [
    {
      label: 'Starting with a small group',
      lessonIds: ['week-11-day-7'],
      questions: [
        ask(
          'Why do teams often give a first release to a few invited users?',
          'Problems show up while they affect only a few people.',
          [
            'A small group finds every fault that exists in an app.',
            'Invited users have agreed that their data may be lost.',
            'The public release then needs no more checks at all.',
          ],
        ),
        ask(
          'Which project carries the least risk if it starts with a public release right away?',
          'A page with opening hours that was checked on a phone.',
          [
            'An app that stores health records and has a brand-new login.',
            'A shop whose payments have been tested with a single card.',
            'A booking app whose backups have never been restored.',
          ],
        ),
        ask(
          'Invited testers will use an app in which one part is still experimental. What do you tell them?',
          'Which part is experimental, and how to report a problem.',
          [
            'That all parts are ready, so that they test without fear.',
            'Nothing, as they will notice the unfinished part themselves.',
            'That faults are normal, so there is no need to report them.',
          ],
        ),
      ],
    },
    {
      label: 'Questions that help you find a fault',
      lessonIds: ['week-11-day-7'],
      questions: [
        ask(
          'A tester writes: “The calendar is strange.” Which reply helps you the most?',
          '“What did you do, what did you expect, and what happened?”',
          [
            '“Thanks! Do you like the colours of the calendar otherwise?”',
            '“Could you please use the calendar less until we fix it?”',
            '“Is it the database? That is where such faults come from.”',
          ],
        ),
        ask(
          'A page breaks for one tester but works for you. What do you ask first?',
          'Which device and browser they use, and the steps they took.',
          [
            'Whether they are sure, as the page works well on your side.',
            'How many stars they would give the page despite the fault.',
            'Whether they can send their login, so you can look yourself.',
          ],
        ),
        ask(
          'Why do you ask what a person wanted to achieve, and what went wrong as well?',
          'The goal shows what the app should have helped them do.',
          [
            'The goal tells you which line of the code has the fault.',
            'The goal proves that the person has made the mistake.',
            'The goal replaces the steps, so nobody has to repeat them.',
          ],
        ),
      ],
    },
    {
      label: 'Private data in feedback',
      lessonIds: ['week-11-day-7'],
      questions: [
        ask(
          'Which request to your testers is safe?',
          '“Tell us the steps, and cover names in any screenshot.”',
          [
            '“Send us your password, so that we can repeat the fault.”',
            '“Export your customer list, so that we see all the data.”',
            '“Read us the code from your login text message, please.”',
          ],
        ),
        ask(
          'A tester sends a useful screenshot that also shows a customer’s home address. What do you do with it?',
          'Hide the address before you add the picture to the issue.',
          [
            'Add it unchanged, because only the team reads the issues.',
            'Post it in the group, so that others can look for the fault.',
            'Save the address too, because it might be useful one day.',
          ],
        ),
        ask(
          'Your feedback form asks for name, birthday, address and problem. You only need the problem and a way to reply. What is best?',
          'Ask for the problem and one contact, and drop the rest.',
          [
            'Keep all the fields, because more data may help one day.',
            'Keep all the fields, but mark the problem as important.',
            'Hide the other fields, and fill them in from other sources.',
          ],
        ),
      ],
    },
    {
      label: 'Observation or guess',
      lessonIds: ['week-11-day-7'],
      questions: [
        ask(
          'Which sentence is an observation?',
          '“After I pressed Save, the page stayed the same.”',
          [
            '“The server must have been too slow to save it.”',
            '“The last update has probably broken this form.”',
            '“The database seems to be full, so nothing is saved.”',
          ],
        ),
        ask(
          'A report says: “Your login server is down.” The person saw a blank page after signing in. What do you note as the fact?',
          'After signing in, the person saw a blank page.',
          [
            'The login server was down when the person signed in.',
            'The login server shows blank pages to some people.',
            'Signing in is broken, because of the login server.',
          ],
        ),
        ask(
          'Why do you keep a suspected cause apart from what was seen?',
          'A wrong guess could send the search in the wrong direction.',
          [
            'A suspected cause should be hidden from the rest of the team.',
            'The person who reports a fault always knows its real cause.',
            'What was seen matters less once a cause has been suggested.',
          ],
        ),
      ],
    },
    {
      label: 'From a report to a fix',
      lessonIds: ['week-11-day-7'],
      questions: [
        ask(
          'You have a clear report of a small fault. What do you do before you change the code?',
          'Follow the steps in the report, and see if it happens.',
          [
            'Tell all users that the fault has already been repaired.',
            'Rewrite the whole page, so the fault has no place to hide.',
            'Ask the AI for a fix, and release it if it looks right.',
          ],
        ),
        ask(
          'The cause of a fault is one wrong comparison in the code. Which change do you make?',
          'Correct the comparison, and repeat the steps that failed.',
          [
            'Correct it, and update all the packages in the same release.',
            'Rebuild the page with a new library that compares better.',
            'Hide the button, so that nobody meets the fault any more.',
          ],
        ),
        ask(
          'A reported fault only appears now and then. Where do you look for more evidence?',
          'In the logs from the times at which it appeared.',
          [
            'In the design of the page on which it appeared.',
            'In the reviews of people who never had the fault.',
            'In the feature lists of other apps of this kind.',
          ],
        ),
      ],
    },
    {
      label: 'When a check counts as done',
      lessonIds: ['week-11-day-7'],
      questions: [
        ask(
          'A checklist says “Alerts reach the owner”. When do you tick it?',
          'After a test alert has really arrived at the owner.',
          [
            'After the alert has been switched on in the settings.',
            'After the owner has promised to read every alert.',
            'After the provider has explained how alerts work.',
          ],
        ),
        ask(
          'Sign-in works in staging. What is still open for production?',
          'Whether sign-in works there with the production settings.',
          [
            'Whether staging has been deleted, so that sign-in can work.',
            'Whether the testers liked the colours of the sign-in page.',
            'Nothing, because staging gives the proof for both places.',
          ],
        ),
        ask(
          'The provider’s page says “Backup: OK”, but nobody has ever tried a restore. What do you write on the checklist?',
          '“Backup exists, restore unknown”, plus who will test it.',
          [
            '“Backup and restore done”, because the page says OK.',
            '“Restore done”, because the provider is large and well known.',
            'Nothing, because a restore is the provider’s problem.',
          ],
        ),
      ],
    },
    {
      label: 'An honest project status',
      lessonIds: ['week-11-day-7'],
      questions: [
        ask(
          'Your app runs in staging only. A form asks for its status. What do you write?',
          '“Tested in staging, public release still to come.”',
          [
            '“Live, as it already runs on a server of the host.”',
            '“Live, as the public release is planned for Monday.”',
            '“In production, with a small group of users so far.”',
          ],
        ),
        ask(
          'You have written a plan for a rollback, but you have never tried it. How do you report it?',
          '“Rollback planned on paper, still to be tried out.”',
          [
            '“Rollback tested, as each step has been thought through.”',
            '“Rollback works, as the provider has a button for it.”',
            '“Rollback done, as the note has been written and read.”',
          ],
        ),
        ask(
          'A status says “too early for the public”. What makes it most useful?',
          'The next step, and the person who will take it.',
          [
            'A long apology to all the people who are waiting.',
            'A list of all the tools that were used so far.',
            'A promise that the app will be perfect very soon.',
          ],
        ),
      ],
    },
    {
      label: 'Telling users about a problem',
      lessonIds: ['week-11-day-7'],
      questions: [
        ask(
          'You have repaired a fault that hid some invoices. Which message helps the users most?',
          '“Invoices are back. Please reload the page to see them.”',
          [
            '“We changed a query and an index. The deploy was a success.”',
            '“A small fault was found. There is nothing more to say.”',
            '“We work hard each day to give you the best service.”',
          ],
        ),
        ask(
          'A feature deletes notes for some users, and the cause is unknown. What do you do for the users now?',
          'Switch the feature off for the moment, and tell them why.',
          [
            'Wait until the cause is known, and stay silent till then.',
            'Ask them to use it more, so that the cause shows itself.',
            'Tell them that it is safe, so that nobody gets worried.',
          ],
        ),
        ask(
          'A fix only works after people sign in again. What should the message to them say?',
          'What was wrong, that it is fixed, and to sign in again.',
          [
            'That it is fixed, and that nobody has to do anything.',
            'Which developer caused the fault, and who has fixed it.',
            'That the app is now better, and which tools were used.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'What a launch decision rests on',
      lessonIds: ['week-11-day-7'],
      tasks: [
        task(
          'What do you need to know before you decide to launch an app? Name at least four things, and explain why a successful build is not enough.',
          'Four of: which version is released, the main user steps were checked, settings and services are in place, monitoring and alerts work, data, backup and recovery are clear, costs have an owner, the way back is known, open risks have an owner. A build only shows that the code could be built; the app can still fail for users. The four are worth 70, the build 30.',
        ),
        task(
          'A friend says: “The app is on the server, so we can invite everybody.” Explain why this is too early, and name at least four things to know first.',
          'Being on the server only shows that a version was deployed; it can still fail for users. Four of: which version it is, the main user steps were checked, settings and services are in place, monitoring and alerts work, data, backup and recovery are clear, costs have an owner, the way back is known, open risks have an owner. The reason is worth 30, the four 70.',
        ),
        task(
          'Explain why a launch is a decision by people and more than a click on a button. Name at least four things these people should have checked or agreed on.',
          'The click only publishes; people must judge whether the evidence is good enough and take responsibility for the open risks. Four of: the version, main user steps, settings and services, monitoring and alerts, data, backup and recovery, costs, the way back, open risks with an owner. The reason is worth 30, the four 70.',
        ),
      ],
    },
    {
      label: 'When an important check is still open',
      lessonIds: ['week-11-day-7'],
      tasks: [
        task(
          'On launch day, one important check is still open. Name three honest ways to go on, and say in which situation you would choose each one.',
          'The three: delay the launch; start with a smaller audience; go on with a risk that somebody accepts openly, with a plan to limit the harm. Leaving out the affected feature counts as a smaller launch. Each has a fitting situation (for example: delay when data could be lost). Each way with its situation is worth a third; a way alone is worth 20. Ticking the check as done is a serious fault: at most 40.',
        ),
        task(
          'Tomorrow is the launch, and nobody knows whether the error alerts arrive. Describe three honest ways to go on, and say what the checklist should show for this item.',
          'The three: delay until it is checked; launch to a smaller group or with fewer features; go on with a risk that a named person accepts openly, with a plan to limit the harm (such as watching the logs by hand). Testing the alert today counts as part of the first way. The checklist shows it as open or unknown, never as done. Each way is worth 25, the checklist 25.',
        ),
        task(
          'A team ignored an open check, launched to everybody and hoped for the best. Name three honest things it could have done instead, and say what each one needs or costs.',
          'The three: delay the launch until the check is done (costs time); start with a smaller audience or fewer features (needs a chosen group, and the rest wait); go on with a risk that is accepted openly (needs a responsible person and a plan to limit the harm). Each way with what it needs or costs is worth a third; a way alone is worth 20.',
        ),
      ],
    },
    {
      label: 'Maintenance that gets done',
      lessonIds: ['week-11-day-7'],
      tasks: [
        task(
          'Which three things must be fixed for each maintenance task, so that it really gets done? Then write two example tasks for a live app that have all three.',
          'The three: who does it (owner), how often or when (rhythm), and how you can see that it was done (evidence). Two tasks for a live app, such as updates, backups, alerts, costs, access or old data, each with all three. The three things are worth 40, each complete task 30.',
        ),
        task(
          'A maintenance plan says only: “Check the backups.” Name the three things that are missing. Then write this task and one more, so that both are complete.',
          'Missing: who does it (owner), how often or when (rhythm), and how you can see that it was done (evidence). Then two complete tasks: one about backups, best with a trial restore in a safe place, and one from another area such as updates, costs, access or alerts. The three things are worth 40, each complete task 30.',
        ),
        task(
          'A team wrote: “Update packages, watch costs, remove old accounts.” Months later nothing was done. Name the three things each task lacks, and rewrite two of the tasks.',
          'Missing: who does it (owner), how often or when (rhythm), and how you can see that it was done (evidence). Two of the three tasks are rewritten with all three, for example: on the first Monday of the month, Ana compares the bill with the budget and writes the amount in the log. The three things are worth 40, each complete task 30.',
        ),
      ],
    },
    {
      label: 'What belongs in a shipping packet',
      lessonIds: ['week-11-day-7'],
      tasks: [
        task(
          'What is a shipping packet for? Name at least five parts that belong in it, with a few words on each.',
          'It collects the facts and plans behind a responsible release in one place. Five of: environments, hosting and the way to release, domain and data plan (backup, migrations), readiness checklist, monitoring and costs, recovery or rollback, feedback and maintenance, launch status. The purpose is worth 25, each part 15. Bare words without any explanation: at most 70.',
        ),
        task(
          'A colleague will take over your app tomorrow. Name at least five parts of the shipping packet, with a few words on each, and say what must never be written in it.',
          'Five of: environments, hosting and the way to release, domain and data plan (backup, migrations), readiness checklist, monitoring and costs, recovery or rollback, feedback and maintenance, launch status. Never in it: secret values such as passwords and keys; private user data also counts. Each part is worth 15, the secrets 25. Bare words without any explanation: at most 70.',
        ),
        task(
          'You put together the shipping packet for your app. Name at least five parts, with a few words on each, and explain how you treat a part that nobody has checked yet.',
          'Five of: environments, hosting and the way to release, domain and data plan (backup, migrations), readiness checklist, monitoring and costs, recovery or rollback, feedback and maintenance, launch status. An unchecked part is openly marked as open, unknown or only simulated, never as done. Each part is worth 15, the honest marking 25. Bare words without any explanation: at most 70.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Decide how big the launch should be', lessonIds: ['week-11-day-7'] },
      { label: 'Turn a message into a clear issue', lessonIds: ['week-11-day-7'] },
      { label: 'Put the reports in the right order', lessonIds: ['week-11-day-7'] },
      { label: 'Choose the next step and its proof', lessonIds: ['week-11-day-7'] },
    ],
    problems: [
      {
        title: 'The shared garden in Bergen',
        story:
          'Ingrid built an app in which the members of a shared garden book turns for watering. Three friends have tried it.',
        material: [
          {
            heading: 'What is known',
            lines: [
              'Booking a turn: checked in staging, on a phone and a laptop.',
              'Test alert: sent on Monday, arrived at Ingrid’s phone.',
              'Backup: made each day, restore never tried.',
              '12 of the 300 members have offered to test the app first.',
            ],
          },
          {
            heading: 'Messages from the friends',
            lines: [
              'A. Olav: “Your server is rubbish!!! I booked Tuesday on my iPhone and pressed Save. After a reload it was gone.”',
              'B. Berit: “The green is ugly. This is my fifth message about it!”',
              'C. Per: “Under Contacts I can see the private phone numbers of all members.”',
            ],
          },
        ],
        tasks: [
          task(
            'All 300 members, only the 12, or nobody yet? Decide, support it with three facts from the case, and say what must be true before more people get the app.',
            'The 12 (best after the phone numbers are hidden) or nobody yet; both count with good reasons. Three facts, such as: booking checked in staging, alert arrived, restore never tried, a booking was lost, phone numbers are visible. Before more people: for example a restore that worked or both faults repaired; one clear condition is enough. Decision 20, facts worth 50, conditions 30. All 300 now: at most 20.',
          ),
          task(
            'Write Olav’s message as an issue: title, his goal, the steps, what he expected and what he saw. Add one question you still have for him.',
            'Title such as “Booked turn is gone after reload”. Goal: to book a turn on Tuesday. Steps: on an iPhone, choose Tuesday, Save, reload. Expected: the turn is still there. Seen: it was gone. A useful question, such as the browser, the time, or whether it happens again. Each of the six is worth a sixth. Stating the server as the cause costs 20.',
          ),
          task(
            'Put A, B and C in order, the most urgent first. Give a reason for each place, and say what Ingrid should do at once about the first one.',
            'C first: private data of all members is open. Then A: the main function loses bookings. B last: a matter of taste, even after five messages. At once: hide the contacts page or the numbers, or close the access until it is repaired. The order is worth 40, the reasons 30, the action 30. B first: at most 30. A before C with a good reason: at most 70.',
          ),
          task(
            'Which open item under “What is known” should Ingrid settle first? Say why it matters, who does what next, and what will prove that it is done.',
            'The open item is the restore: without it, nobody knows whether lost bookings could be brought back. A named person or role restores a copy in a safe place, away from the live data. Proof: the bookings can be seen there and are complete, with a date or note. The item with its reason, the person, the action and the proof are worth a quarter each. “Test everything”: at most 30.',
          ),
        ],
      },
      {
        title: 'The choir’s ticket sale',
        story:
          'Tomás built a page in Porto that sells tickets for the concerts of his choir. Three people have tried it.',
        material: [
          {
            heading: 'What is known',
            lines: [
              'Buying a ticket with a test card: works in staging.',
              'Buying a ticket with the production settings: never tried.',
              'Way back: written down and practised, version 1.0 is ready.',
              '30 singers are willing to buy first. The newsletter goes to 4,000 people.',
            ],
          },
          {
            heading: 'Messages',
            lines: [
              'A. Rita: “Your app hates Android! In Chrome on my phone I chose 2 tickets and pressed Pay. The basket said 3.”',
              'B. Hugo: “Please add a dark mode. I will ask every single day!”',
              'C. Ana: “When I signed in, I saw the order and the email address of a stranger.”',
            ],
          },
        ],
        tasks: [
          task(
            'The newsletter, only the 30 singers, or nobody yet? Decide, support it with three facts from the case, and say what must be true before more people get the page.',
            'The 30 singers (best after the stranger’s order is dealt with) or nobody yet; both count with good reasons. Three facts, such as: test card works in staging, production purchase never tried, way back is ready, wrong number of tickets, a stranger’s order was visible. Before more people: for example one purchase that worked in production or both faults repaired; one is enough. Decision 20, facts worth 50, conditions 30. Newsletter now: at most 20.',
          ),
          task(
            'Write Rita’s message as an issue: title, her goal, the steps, what she expected and what she saw. Add one question you still have for her.',
            'Title such as “Basket shows 3 tickets after choosing 2”. Goal: to buy 2 tickets. Steps: Chrome on an Android phone, choose 2, press Pay. Expected: 2 in the basket. Seen: 3. A useful question, such as whether it happens again, which concert, or whether she pressed twice. Each of the six is worth a sixth. Stating Android as the proven cause costs 20.',
          ),
          task(
            'Put A, B and C in order, the most urgent first. Give a reason for each place, and say what Tomás should do at once about the first one.',
            'C first: private data of another person is visible. Then A: people could pay for the wrong number of tickets. B last: a wish, even if he asks daily. At once: close the order page or the sign-in until it is repaired. The order is worth 40, the reasons 30, the action 30. B first: at most 30. A before C with a good reason: at most 70.',
          ),
          task(
            'Which open item under “What is known” should Tomás settle first? Say why it matters, who does what next, and what will prove that it is done.',
            'The open item is a purchase with the production settings: staging does not show that real sales work. A named person or role buys one ticket in production, by agreement, and refunds it if needed. Proof: the payment and the ticket both appear, with a date or note. The item with its reason, the person, the action and the proof are worth a quarter each. “Test everything”: at most 30.',
          ),
        ],
      },
      {
        title: 'The repair workshop',
        story:
          'Thandi built an app in Durban in which people book a repair for a broken device. Three people have tried it.',
        material: [
          {
            heading: 'What is known',
            lines: [
              'Booking a repair: works in staging on a laptop.',
              'Booking on a phone: never tried. Nine of ten visitors will use a phone.',
              'Backup: made each day, restored last week in a test database.',
              '20 regular visitors want to test. A radio station would tell the whole city.',
            ],
          },
          {
            heading: 'Messages',
            lines: [
              'A. Sipho: “I renamed my workshop, and all its 14 bookings disappeared.”',
              'B. Lerato: “Your calendar service is surely down. In Firefox on my laptop I clicked Thursday, and it booked Friday.”',
              'C. Kagiso: “The logo must be bigger. EVERYBODY says so!”',
            ],
          },
        ],
        tasks: [
          task(
            'The whole city, only the 20 visitors, or nobody yet? Decide, support it with three facts from the case, and say what must be true before more people get the app.',
            'The 20 visitors (best with renaming switched off) or nobody yet; both count with good reasons. Three facts, such as: works in staging on a laptop, phone never tried although most use one, restore worked, bookings disappeared, the wrong day was booked. Before more people: for example booking works on phones or both faults are repaired; one is enough. Decision 20, facts worth 50, conditions 30. Whole city now: at most 20.',
          ),
          task(
            'Write Lerato’s message as an issue: title, her goal, the steps, what she expected and what she saw. Add one question you still have for her.',
            'Title such as “Clicking Thursday books Friday”. Goal: to book a repair on Thursday. Steps: Firefox on a laptop, open the calendar, click Thursday. Expected: a booking on Thursday. Seen: a booking on Friday. A useful question, such as the date, her time zone, or whether it happens again. Each of the six is worth a sixth. Stating the calendar service as the cause costs 20.',
          ),
          task(
            'Put A, B and C in order, the most urgent first. Give a reason for each place, and say what Thandi should do at once about the first one.',
            'A first: 14 bookings are lost, and it can hit others. Then B: people come on the wrong day. C last: a matter of taste, however loud it is. At once: switch off renaming, or look for the bookings and bring them back from the backup. The order is worth 40, the reasons 30, the action 30. C first: at most 30. B before A with a good reason: at most 70.',
          ),
          task(
            'Which open item under “What is known” should Thandi settle first? Say why it matters, who does what next, and what will prove that it is done.',
            'The open item is booking on a phone: nine of ten visitors will use one, and nobody knows whether it works. A named person or role books a repair on one or more real phones, in staging or the preview. Proof: the booking is saved with the right day, noted with the device and date. The item with its reason, the person, the action and the proof are worth a quarter each. “Test everything”: at most 30.',
          ),
        ],
      },
    ],
  },
});
