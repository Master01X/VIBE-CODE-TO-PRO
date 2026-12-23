import { ask, defineWeeklyTest, task } from './define.js';

export const week19 = defineWeeklyTest({
  week: 19,
  choose: [
    {
      label: 'Local, staging and production',
      lessonIds: ['week-11-day-1'],
      questions: [
        ask(
          'Mei changes a button and wants to see the result within seconds, before anybody else does. Where does she run the app?',
          'In the local environment on her own computer.',
          [
            'In the staging environment that her team shares.',
            'In the production environment with a hidden link.',
            'In the backup environment of the hosting provider.',
          ],
        ),
        ask(
          'Which environment do the paying customers of an online shop use?',
          'Production, the environment that serves real users.',
          [
            'Staging, the environment that holds the newest code.',
            'Local, the environment that the developers control.',
            'Preview, the environment that shows each change first.',
          ],
        ),
        ask(
          'A team wants to try a finished version in a setup like the live one, before customers see it. Which environment is made for this?',
          'Staging, with its own services and test data.',
          [
            'Production, late at night when few users are online.',
            'Local, on the laptop of the fastest developer.',
            'Production, with a banner that asks for patience.',
          ],
        ),
      ],
    },
    {
      label: 'Data and services for testing',
      lessonIds: ['week-11-day-1'],
      questions: [
        ask(
          'The staging version of a hospital app needs patients to test with. What should the team use?',
          'Invented patients, made up only for testing.',
          [
            'Real patients, copied from production each night.',
            'Real patients, but only the ones from last year.',
            'The live database, opened by the testers with care.',
          ],
        ),
        ask(
          'Which mode should the payment service use in staging?',
          'The provider’s test mode, so that no real card is charged.',
          [
            'Live mode, so that staging is an exact copy of production.',
            'Live mode, with the money sent back at the end of the week.',
            'No mode at all, as payments are first tried after the launch.',
          ],
        ),
        ask(
          'A test in staging sent 300 emails to real customers. What would have prevented this best?',
          'A mail service in test mode, which sends nothing to customers.',
          [
            'A note in the team chat that asks everyone to test with care.',
            'A rule that tests with emails only run outside of office hours.',
            'A friendlier text, so that customers understand it is a test.',
          ],
        ),
      ],
    },
    {
      label: 'Picking a type of hosting',
      lessonIds: ['week-11-day-2'],
      questions: [
        ask(
          'A photographer’s site is a set of finished HTML, CSS and image files. Which hosting is the simplest fit?',
          'Static hosting, which only delivers the finished files.',
          [
            'A server of her own, which she updates and protects herself.',
            'Serverless functions, which run code for each new visitor.',
            'A managed app server, which keeps a program always running.',
          ],
        ),
        ask(
          'A static site now needs a little server code that runs when a form is sent, a few times a day. Which small step fits best?',
          'Add a serverless function that runs when the form arrives.',
          [
            'Rent a virtual machine and maintain its system for the form.',
            'Put the server code into the page, where the browser runs it.',
            'Buy a larger static plan, so that the files can run the code.',
          ],
        ),
        ask(
          'A team of two rents a plain virtual machine and runs it alone. Which work does the team take on?',
          'Updating the system, setting the firewall and watching it run.',
          [
            'Only the app code, as the provider keeps the system up to date.',
            'Only the design, because the server repairs its own faults.',
            'Only the monthly bill, because support does all the other work.',
          ],
        ),
      ],
    },
    {
      label: 'Comparing hosting providers',
      lessonIds: ['week-11-day-2'],
      questions: [
        ask(
          'An AI tells you that a host has a free plan with plenty of traffic. What do you do before you choose it?',
          'Look up the current limits on the provider’s own site.',
          [
            'Ask the AI again, and trust it if the answer is the same.',
            'Choose it right away, because free plans hardly change.',
            'Search for a blog post in which somebody praises the plan.',
          ],
        ),
        ask(
          'Why does a team ask how hard it is to move its app and data to another host?',
          'New prices or new needs may one day force it to leave.',
          [
            'Moving to a new host each year keeps an app secure.',
            'Hosts only accept apps that have been moved before.',
            'An app that is easy to move also loads faster for users.',
          ],
        ),
        ask(
          'Two hosts can both run your small app. One is simple, the other has many tools you may never use. Which is the better start?',
          'The simple one, and note what would make you choose again.',
          [
            'The big one, because a small app always becomes a large one.',
            'The big one, because more tools mean fewer faults later on.',
            'Both at once, so that you can leave the choice for later.',
          ],
        ),
      ],
    },
    {
      label: 'Previews before a release',
      lessonIds: ['week-11-day-3'],
      questions: [
        ask(
          'What is a preview deployment good for?',
          'Reviewing a proposed change before it reaches real users.',
          [
            'Serving the customers while production is being repaired.',
            'Keeping a copy of the live data in case the database fails.',
            'Trying out a change with the payments of real customers.',
          ],
        ),
        ask(
          'A preview has a long, random web address. What is true about the data in it?',
          'It should be test data, because the address can be shared.',
          [
            'It can be real data, because only the team knows the link.',
            'It can be real data, if the preview is deleted a week later.',
            'It needs no rules, because a preview runs on your laptop.',
          ],
        ),
        ask(
          'A form works in the preview, but fails in production after the release. What is a likely reason?',
          'A setting that the preview has is missing in production.',
          [
            'Production needs a full day before a new form can work.',
            'The preview has hidden the fault to let the change pass.',
            'The form was used in the preview, so it is now worn out.',
          ],
        ),
      ],
    },
    {
      label: 'What automatic checks prove',
      lessonIds: ['week-11-day-3'],
      questions: [
        ask(
          'All CI checks are green for a change. What do you know for sure?',
          'The checks that were set up passed for this change.',
          [
            'The change is free of mistakes and can go live now.',
            'The change is secure, as CI looks for every weakness.',
            'The change does exactly what the customer had in mind.',
          ],
        ),
        ask(
          'The CI only runs a type check and a build. Which mistake can still get through?',
          'A price that is calculated with the wrong tax rate.',
          [
            'A file that is imported but missing from the project.',
            'A bracket that was never closed in one of the files.',
            'A text that is passed to a function that needs a number.',
          ],
        ),
        ask(
          'When is the best moment for CI to run the tests?',
          'On each proposed change, before it is merged.',
          [
            'Once a month, when the next release is announced.',
            'After the release, when users report a problem.',
            'Only on the changes that their author finds risky.',
          ],
        ),
      ],
    },
    {
      label: 'Names and values of settings',
      lessonIds: ['week-11-day-4'],
      questions: [
        ask(
          'Which note about a mail key is safe to put in the project’s README?',
          'Its name, its purpose, and that the value is in the secret store.',
          [
            'Its name and its live value, with a request to keep it private.',
            'Its name and half of its value, with the other half in the chat.',
            'Its name and the old value, which will still work until next month.',
          ],
        ),
        ask(
          'Where does the live password of the production database belong?',
          'In the secret store of the hosting provider.',
          [
            'In a private file that is committed to Git.',
            'In a comment next to the code that uses it.',
            'In the release notes that only the team reads.',
          ],
        ),
        ask(
          'A new developer asks which settings the app needs. What do you send?',
          'The list of names, with what each one is for.',
          [
            'Your own .env file, sent in a private message.',
            'A screenshot of the settings page, with values.',
            'The production values, to be deleted after use.',
          ],
        ),
      ],
    },
    {
      label: 'Rights for each key',
      lessonIds: ['week-11-day-4'],
      questions: [
        ask(
          'A service only sends receipts by email. Which key should it get?',
          'A key that can send emails and do nothing else.',
          [
            'The owner’s key, so that it never lacks a right.',
            'A key with all rights, to be reduced after launch.',
            'The same key that the whole team uses for testing.',
          ],
        ),
        ask(
          'Preview and production use the same key for file storage, and the key leaks from the preview. What does this mean?',
          'Whoever has it can reach the production files as well.',
          [
            'Only preview files are at risk, as the leak happened there.',
            'The key stops working by itself once a stranger uses it.',
            'Nothing is at risk, as long as production stays online.',
          ],
        ),
        ask(
          'A reporting tool only reads orders. Why should its key lack the right to delete?',
          'A bug or a leak can then do far less damage.',
          [
            'A key with fewer rights makes the reports load faster.',
            'A key with fewer rights never has to be replaced.',
            'The database counts each right as a connection.',
          ],
        ),
      ],
    },
    {
      label: 'Domain names and DNS',
      lessonIds: ['week-11-day-5'],
      questions: [
        ask(
          'What does DNS do when someone types the address of your site?',
          'It finds out where the site with that name is hosted.',
          [
            'It encrypts the page on its way to the visitor.',
            'It checks that the visitor is allowed to open the page.',
            'It keeps a copy of the page for the visitor’s next visit.',
          ],
        ),
        ask(
          'You changed a DNS record ten minutes ago, and some visitors still reach the old site. What is the most likely reason?',
          'Old answers are kept for a while, so the change takes time.',
          [
            'The record is wrong, because a correct one works at once.',
            'The visitors use old computers that cannot read new names.',
            'The old host blocks the change until its contract has ended.',
          ],
        ),
        ask(
          'A colleague wants to delete all DNS records of the company domain and add one for the new website. What is the risk?',
          'Email may stop working, because it uses DNS records as well.',
          [
            'The website code may be lost, because DNS stores the files.',
            'The domain may be sold, because its name counts as free again.',
            'Customer passwords may leak, because DNS records hold them.',
          ],
        ),
      ],
    },
    {
      label: 'What HTTPS does',
      lessonIds: ['week-11-day-5'],
      questions: [
        ask('What does HTTPS protect?', 'The data on its way between the browser and the server.', [
          'The data in the database from people who know its password.',
          'The code of the page from being read by other developers.',
          'The server from visitors who send too many requests.',
        ]),
        ask(
          'After a new redirect rule, the browser says “too many redirects”. What probably happened?',
          'Two rules send the visitor back and forth without an end.',
          [
            'Too many visitors opened the new address at the same moment.',
            'The certificate has expired, so each page is loaded twice.',
            'The site has more pages than one certificate can cover.',
          ],
        ),
        ask(
          'A certificate covers only shop.example, but the app runs at app.shop.example. What do visitors of the app see?',
          'A browser warning, because the certificate lacks that name.',
          [
            'The normal page, because a certificate covers all its parts.',
            'The page of shop.example, because the browser corrects them.',
            'An empty page, because a domain can only have one address.',
          ],
        ),
      ],
    },
    {
      label: 'Limits on database connections',
      lessonIds: ['week-11-day-5'],
      questions: [
        ask(
          'The database allows 100 connections. Ten copies of the app open up to 20 each. What can happen in a busy hour?',
          'Some requests fail, as the database refuses more connections.',
          [
            'The database deletes old rows to make room for new ones.',
            'The database raises its limit by itself until it is quiet.',
            'All requests succeed, because the copies share one connection.',
          ],
        ),
        ask(
          'A new feature opens a database connection for every visitor and never closes it. What do you expect?',
          'The free connections run out, and new requests start to fail.',
          [
            'The app gets faster, because all connections are ready to use.',
            'Nothing changes, because one connection serves all visitors.',
            'The data gets mixed up, because each visitor sees all tables.',
          ],
        ),
        ask(
          'You want to run more copies of your app at the same time. What should you find out about the database first?',
          'How many connections it accepts in total.',
          [
            'How many tables it has in its schema now.',
            'How many developers have worked with it so far.',
            'How many letters the longest column name has.',
          ],
        ),
      ],
    },
    {
      label: 'Signals, logs and alerts',
      lessonIds: ['week-11-day-6'],
      questions: [
        ask(
          'An uptime check opens the home page each minute and is always green. What can be broken all the same?',
          'The payment step, which the check never opens.',
          [
            'The home page, which the check opens each minute.',
            'The domain name, which leads the check to the page.',
            'The web server, which sends the page to the check.',
          ],
        ),
        ask(
          'Which alert is the most useful for a small online shop?',
          '“5 orders failed in 10 minutes: check the payment log.”',
          [
            '“Something happened in the app: please look at it soon.”',
            '“A visitor opened the home page: one more for today.”',
            '“The app has written 100 lines to its log since noon.”',
          ],
        ),
        ask(
          'Which detail is good to keep in the log when a request fails?',
          'A request number, which connects the events.',
          [
            'The password, to see if it was typed wrongly.',
            'The full card number, to find the right customer.',
            'The login token, to repeat the request later.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'The path from a change to production',
      lessonIds: ['week-11-day-1', 'week-11-day-3'],
      tasks: [
        task(
          'Describe the path of a change from a developer’s computer to the live app. Name at least five steps in order, and say which two or more need a person.',
          'Five of: local change and commit, local test, pull request or review, automatic checks (CI), preview or staging check, approval or merge, production deploy, watching it after release. The order must make sense: checks come before production. Person: reviewing, trying the preview, approving. Five steps in order are worth 70 (14 each), two steps for a person 30.',
        ),
        task(
          'A friend’s app goes live with every push to Git, without any check. Name at least four steps that belong between the push and the live app, and say what each one catches.',
          'Four of: review of the diff (wrong or unwanted changes), automatic checks or tests (broken code, known faults), build (code that cannot be built), preview or staging (faults in a hosted setup, layout), approval by a responsible person (release at a bad time or by mistake). Each step with something fitting that it catches is worth a quarter; a step alone is worth half of that.',
        ),
        task(
          'Your small team has no staging environment. Name at least four steps a change still takes before it is live, in order, and explain what can take the place of staging.',
          'Four of: local test, commit, review or pull request, automatic checks, a try-out of the release version, approval, deploy. In place of staging: a safe preview or a similar test setup with test data, away from production; noting what it cannot show is a plus. The steps are worth 60 (15 each), the replacement 40. “No staging, so no check” is a serious fault.',
        ),
      ],
    },
    {
      label: 'When a secret has leaked',
      lessonIds: ['week-11-day-4'],
      tasks: [
        task(
          'A live key was committed to Git by mistake. Give at least three steps you take, in order, and explain why it is not enough to delete the line.',
          'Steps, three of: treat it as leaked and stop sharing it, revoke or replace the key soon, put the new one in the secret store, tell the owner or team, look for misuse, prevent a repeat. Deleting is not enough: the key stays in the history or copies and still works. Three steps are worth 60, the reason 40. Without revoking or replacing the key: at most 50.',
        ),
        task(
          'A colleague posts a screenshot in which the live database password can be read. Give at least three steps in order, and explain why deleting the picture does not solve it.',
          'Steps, three of: treat it as leaked and stop sharing it, change the password soon, update the secret store or app, tell the owner or team, look for misuse, prevent a repeat. Deleting does not solve it: somebody may have seen or saved it, and the password still works. Three steps are worth 60, the reason 40. Without changing the password: at most 50.',
        ),
        task(
          'A build log that many people can read shows a live mail key. Give at least three steps in order, and explain why hiding the log is not enough.',
          'Steps, three of: treat it as leaked and stop sharing it, revoke or replace the key soon, put the new one in the secret store, tell the owner or team, look for misuse, stop the build from printing it. Hiding is not enough: people may have copied the key, and it still works. Three steps are worth 60, the reason 40. Without revoking or replacing: at most 50.',
        ),
      ],
    },
    {
      label: 'A backup you can trust',
      lessonIds: ['week-11-day-5'],
      tasks: [
        task(
          'What must a backup plan state? Name at least three things. Then explain how you find out whether the backup really works.',
          'Three of: which data is included, how often it is made, how long copies are kept, who can access them, who is responsible for recovery, how much data may be lost. It really works only if somebody has restored it, in a safe place away from production, and checked the data. The three things are worth 60, the restore test 40. Without a restore: at most 60.',
        ),
        task(
          'The provider’s page says: “Backups are on.” Name three questions you still ask about them, and describe what you do to be sure that they help in an emergency.',
          'Three of: what is included, how often, how long copies are kept, who can access them, who does the recovery, how much could be lost. To be sure: restore a copy in a safe place away from production, and check that the data is complete. The three questions are worth 60, the restore test 40. Without a restore: at most 60.',
        ),
        task(
          'A backup is made each midnight. At 18:00 the database is lost. Which data is gone? Name two things the team should have agreed on before, and what it should have practised.',
          'Gone: everything new or changed since midnight, about 18 hours. Agreed on, two of: how much loss is acceptable, how often backups run, what is included, how long copies are kept, access, who does the recovery. Practised: restoring in a safe place away from production. The lost data is worth 30, the two agreements 30, the restore practice 40.',
        ),
      ],
    },
    {
      label: 'Keeping the costs under control',
      lessonIds: ['week-11-day-6'],
      tasks: [
        task(
          'Your app uses several paid services. Name at least four things you do so that the bill does not surprise you.',
          'Four of: list each paid service and who owns the billing account, read the current prices and free limits at the official source, set budgets, alerts, quotas or caps, check whether an alert really stops the spending, decide what to switch off or limit if use rises, look at the use and bills regularly. Each is worth a quarter.',
        ),
        task(
          'A friend has set a spending alert and feels safe. Explain what such an alert may fail to do, and name three more things your friend should do about the costs.',
          'An alert may only send a message: the service goes on and the bill grows. Three more of: read current prices and free limits, set a real cap or quota where one exists, name who owns the billing account or gets the alert, decide what to switch off, check use regularly. The weakness of the alert is worth 40, each further thing 20.',
        ),
        task(
          'A small app on a free plan becomes popular overnight. Explain what can happen to the bill or the app, and name three things that should have been prepared.',
          'Use can pass the free limits, so either costs rise fast or the service is limited or stopped; one of the two is enough. Three of: knowing current prices and limits, budgets, alerts, caps or quotas, a person who owns the billing account and gets the alerts, a decision on what to switch off, regular checks. The effect is worth 40, each preparation 20.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Find the unsafe settings', lessonIds: ['week-11-day-1', 'week-11-day-4'] },
      { label: 'Check a migration before it runs', lessonIds: ['week-11-day-5'] },
      { label: 'Decide: go or no-go', lessonIds: ['week-11-day-6'] },
      { label: 'Write a rollback note', lessonIds: ['week-11-day-6'] },
    ],
    problems: [
      {
        title: 'The dentist’s calendar',
        story:
          'Amara built an appointment app for a dentist in Lagos. Version 1.4 is live. She wants to release version 1.5 tonight.',
        material: [
          {
            heading: 'Settings',
            lines: [
              'production: DATABASE_URL → clinic-live, MAIL_MODE = live',
              'staging: DATABASE_URL → clinic-live, MAIL_MODE = live',
              'Git repository: the file .env.production, with the live mail key in it',
            ],
          },
          {
            heading: 'Migration for 1.5',
            lines: [
              '1. Add the column starts_at.  2. Copy visit_time into it.  3. Delete the column visit_time.',
              'Version 1.4 reads visit_time. Version 1.5 reads starts_at.',
              'Tested on an empty database. There is a daily backup that nobody has ever restored.',
            ],
          },
          {
            heading: 'Checks',
            lines: ['Build: green. Home page: opens. Booking a visit in 1.5: untested.'],
          },
        ],
        tasks: [
          task(
            'Find the three unsafe settings. For each one, say what could go wrong and how it should be.',
            'Staging uses the live database: tests can change real patients’ data; it needs its own database with test data. Staging sends live mail: patients get test mails; use a test mode. The live key is in Git: anyone with access can use it; replace the key and keep the new one in the secret store. Each setting with its danger and remedy is worth a third. Key only removed from the file, but never replaced: costs 10.',
          ),
          task(
            'Find three problems in the migration plan, and say what Amara should do about each one before it runs in production.',
            'Deleting visit_time breaks version 1.4, while it still runs or after going back: keep the old column for now and delete it in a later release. The test on an empty database proves little: test with realistic invented data. The backup was never restored: restore it in a safe place first. Another real problem in the plan also counts. Each problem with its remedy is worth a third; without the remedy, half of that.',
          ),
          task(
            'Should version 1.5 go live tonight? Decide, give three reasons from the case, and name two results you want to see first.',
            'No-go for tonight. Three reasons from the case, such as: booking is untested, the migration deletes a column that 1.4 needs, it was only tested on an empty database, no backup was ever restored, unsafe settings. Two results that can be observed, such as a booking that works in staging. Decision 20, reasons worth 50, results 30. “Go, the build is green”: at most 20.',
          ),
          task(
            'Write the rollback note for 1.5: the version to go back to, the sign that triggers it, who may act, what to know about the data, and how success is confirmed.',
            'Back to 1.4; a sign that users notice, with or without a number (such as bookings that fail); a person or role; the data: the old code does not bring visit_time back, so 1.4 fails if the column is gone, and it must be kept, filled again or restored; success: a test booking works in 1.4. Each part is worth a fifth. If the note says that the rollback also brings back the data: at most 60.',
          ),
        ],
      },
      {
        title: 'The ferry tickets',
        story:
          'Nikos runs a ticket app for a small ferry in Greece. Version 2.0 is live. It is Friday, and he wants to release 2.1.',
        material: [
          {
            heading: 'Settings',
            lines: [
              'production: PAYMENT_MODE = live. The app prints the full DATABASE_URL in the log at each start.',
              'preview: PAYMENT_MODE = live, with its own test database',
              'browser code: contains the secret key of the payment provider',
            ],
          },
          {
            heading: 'Migration for 2.1',
            lines: [
              'Changes each price from euros (12.50) to whole cents (1250) and overwrites the old value.',
              'Version 2.0 shows the number as euros. Version 2.1 reads it as cents.',
              'Tested with 20 invented tickets that cost 5, 10 or 20 euros. Backup: every Sunday.',
            ],
          },
          {
            heading: 'Checks',
            lines: [
              'Tests: green. Buying on a phone: untested. Database connections: 96 of 100 used.',
            ],
          },
        ],
        tasks: [
          task(
            'Three things under “Settings” are unsafe. Name each one, say what could go wrong, and how it should be.',
            'The log prints DATABASE_URL: readers of the log get the password; log only that it is set, and change the password. The preview takes live payments: a test charges a real card; use test mode. The secret key is in browser code: every visitor can read it; replace it and keep the new one on the server. Each with its danger and remedy is worth a third. Leaked values never replaced: costs 10.',
          ),
          task(
            'Find three problems in the migration plan, and say what Nikos should do about each one before it runs in production.',
            'Version 2.0 would show 1250 euros while it still runs or after going back: put cents in a new column, or plan the switch. The test has no prices like 12.50: test with such prices. The last backup is five days old, so this week’s sales could be lost: make a fresh backup and try to restore it. Overwriting old values also counts. Three problems with remedies are worth a third each; without the remedy, half of that.',
          ),
          task(
            'Should version 2.1 go live today? Decide, give three reasons from the case, and name two results you want to see first.',
            'No-go for today. Three reasons from the case, such as: buying on a phone is untested, only 4 connections are free, 2.0 and 2.1 read prices differently, the backup is old, the test prices are too simple, unsafe settings. Two results that can be observed, such as a test purchase on a phone. Decision 20, reasons worth 50, results 30. “Go, the tests are green”: at most 20.',
          ),
          task(
            'Write the rollback note for 2.1: the version to go back to, the sign that triggers it, who may act, what to know about the data, and how success is confirmed.',
            'Back to 2.0; a sign that users notice, with or without a number (such as wrong prices or failed purchases); a person or role; the data: prices stay in cents, so 2.0 would show 1250 euros, and they must be changed back or restored; success: 2.0 shows the right price for a known ticket. Each part is worth a fifth. If the note says that the rollback also changes the prices back: at most 60.',
          ),
        ],
      },
      {
        title: 'The food bank in Lima',
        story:
          'Lucía built an app in which volunteers note which families collect food. Version 3.2 is live, and 3.3 is ready.',
        material: [
          {
            heading: 'Settings',
            lines: [
              'production: the app uses the owner’s key, with all rights over the hosting account',
              'staging: its database is a copy of the live one, with names and addresses',
              'team chat: Lucía has posted the live database password, so that a friend can help',
            ],
          },
          {
            heading: 'Migration for 3.3',
            lines: [
              '1. Delete families without a visit for 12 months.  2. Make the field “phone” required.',
              'Version 3.2 still saves families without a phone. 60 live families have none.',
              'Tested: nowhere. Lucía wants to try it in production at night.',
            ],
          },
          {
            heading: 'Checks',
            lines: [
              'CI: green. Saving a new family: fails now and then. Error alerts: nobody gets them.',
            ],
          },
        ],
        tasks: [
          task(
            'Find the three unsafe settings or habits. For each one, say what could go wrong and how it should be.',
            'The app has the owner’s key: a bug or leak puts the whole account at risk; give it a key with only the rights it needs. Staging holds real families: testers see private data; use invented data. The live password is in the chat: anyone there can use it; change it and share no values. Each with its danger and remedy is worth a third. Password only deleted from the chat, but never changed: costs 10.',
          ),
          task(
            'Find three problems in the migration plan, and say what Lucía should do about each one before it runs in production.',
            'Deleted families cannot be brought back by undoing the migration: check who would go, make a backup and test the restore, or only mark them. The required phone clashes with 60 families and with version 3.2: fill or allow empty values first, and make it required later (these may count as two problems). It is untested: test it with realistic invented data, never first in production. Each problem with its remedy is worth a third; without the remedy, half of that.',
          ),
          task(
            'Should version 3.3 go live now? Decide, give three reasons from the case, and name two results you want to see first.',
            'No-go for now. Three reasons from the case, such as: saving a family fails at times, nobody gets the alerts, the migration is untested, it deletes data, 60 families have no phone, unsafe settings. Two results that can be observed, such as a test alert that arrives or many saves without a failure. Decision 20, reasons worth 50, results 30. “Go, CI is green”: at most 20.',
          ),
          task(
            'Write the rollback note for 3.3: the version to go back to, the sign that triggers it, who may act, what to know about the data, and how success is confirmed.',
            'Back to 3.2; a sign that users notice, with or without a number (such as families that cannot be saved); a person or role; the data: deleted families stay deleted without a restore, or 3.2 cannot save a family without a phone while the field is required (one is enough); success: saving a test family works in 3.2. Each part is worth a fifth. If the note says that the rollback also brings back the data: at most 60.',
          ),
        ],
      },
    ],
  },
});
