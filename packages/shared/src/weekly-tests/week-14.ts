import { ask, defineWeeklyTest, task } from './define.js';

export const week14 = defineWeeklyTest({
  week: 14,
  choose: [
    {
      label: 'A source you can rely on',
      lessonIds: ['week-8-day-7'],
      questions: [
        ask(
          'You need the exact fields for a request to a file service. Where do you look first?',
          'In the current reference that the service publishes.',
          [
            'In a popular forum post that has many positive votes.',
            'In the answer of an AI that has read many manuals.',
            'In a video course on the service from last spring.',
          ],
        ),
        ask(
          'An AI and the official docs give two different size limits. Which one do you build for?',
          'The one in the docs, for the version that you use.',
          [
            'The one from the AI, as its answer is more recent.',
            'The average of both, as the truth lies in between.',
            'The higher one, as you can still lower it later on.',
          ],
        ),
        ask(
          'What is an AI summary of a long manual good for?',
          'Finding the parts that you then read for yourself.',
          [
            'Replacing the manual, as it has the same content.',
            'Proving to your team that a limit has been checked.',
            'Learning the prices, as they rarely change over time.',
          ],
        ),
      ],
    },
    {
      label: 'The right version of the docs',
      lessonIds: ['week-8-day-7'],
      questions: [
        ask(
          'You find sample code for version 1 of a service. The official docs describe version 3. What do you do?',
          'Follow the docs for version 3, and treat the code as old.',
          [
            'Use the code as it is, because it worked for its author.',
            'Mix both versions, so that one of them will surely work.',
            'Trust the code more, because code is newer than any text.',
          ],
        ),
        ask(
          'Why do you write down the date when you read a page of the docs?',
          'Docs change, so you can tell how old your notes are.',
          [
            'The service asks for this date with the first request.',
            'Docs close after a year, so you must pay to read them.',
            'The date shows how long the work has taken you so far.',
          ],
        ),
        ask(
          'The docs mark a function as “deprecated”. What does that mean for your new app?',
          'It may be removed later, so use its replacement.',
          [
            'It is brand new, so wait until others have tried it.',
            'It is the best choice, as it has been used longest.',
            'It is part of the paid plan, so ask for the price.',
          ],
        ),
      ],
    },
    {
      label: 'What the docs leave open',
      lessonIds: ['week-8-day-7'],
      questions: [
        ask(
          'The docs say nothing about how long uploaded files are kept. What do you write in your notes?',
          '“Unknown: ask the service before we build.”',
          [
            '“Kept forever, because no limit is mentioned.”',
            '“Kept for 30 days, as most services do it.”',
            '“No problem, or the docs would have said so.”',
          ],
        ),
        ask(
          'An AI tells you the price of a service, and the price page is offline. How do you treat the number?',
          'As unverified, until you can read the official page.',
          [
            'As correct, because the AI gave an exact number.',
            'As correct, because there is no source that disagrees.',
            'As wrong, because an AI always invents its prices.',
          ],
        ),
        ask(
          'One question about the service is still open, and you want to start work. What is best?',
          'Note the gap, and start with a part it does not touch.',
          [
            'Guess the answer, and correct it once a user complains.',
            'Ask three AI tools, and go with the answer of most.',
            'Leave the gap out, so that the plan looks finished.',
          ],
        ),
      ],
    },
    {
      label: 'Limits and error codes',
      lessonIds: ['week-8-day-7'],
      questions: [
        ask(
          'A service answers with 429 and “retry after 20 seconds”. What should your server do?',
          'Wait 20 seconds, and then send the request again.',
          [
            'Send it again at once, until the service accepts it.',
            'Replace the key, because the old one has expired.',
            'Drop the request, because the service is closed.',
          ],
        ),
        ask(
          'A service answers with 401 to each of your requests. What do you check first?',
          'Whether the key is correct and is sent the right way.',
          [
            'Whether you have sent too many requests in a minute.',
            'Whether the service is down for repairs at the moment.',
            'Whether the file you have sent is larger than allowed.',
          ],
        ),
        ask(
          'The docs allow 60 requests a minute. You must send 600 reminders, one per request. What do you plan?',
          'Send them in small groups, spread over ten minutes.',
          [
            'Send them all at once, and repeat the ones that fail.',
            'Send them all at once, as reminders are very short.',
            'Send the first 60, and drop the others silently.',
          ],
        ),
      ],
    },
    {
      label: 'Where a secret key may live',
      lessonIds: ['week-8-day-7'],
      questions: [
        ask(
          'Your web page needs data from a paid service with a secret key. Which design is safe?',
          'The page asks your server, and your server uses the key.',
          [
            'The page holds the key, but under a name nobody guesses.',
            'The page holds the key, and a comment warns people off.',
            'The page gets the key from your server when it opens.',
          ],
        ),
        ask(
          'Where should a secret key of your live app be kept?',
          'In the secret settings of the server it runs on.',
          [
            'In the code, next to the line that needs the key.',
            'In the README, so that the whole team can find it.',
            'In the page’s script, in a file with an odd name.',
          ],
        ),
        ask(
          'Why is a secret key unsafe in the code of a web page?',
          'Each visitor can open that code and read the key.',
          [
            'The browser deletes the key when the page closes.',
            'The key makes the page load slower for each visitor.',
            'The key stops working when two visitors use it.',
          ],
        ),
      ],
    },
    {
      label: 'When a key has leaked',
      lessonIds: ['week-8-day-7'],
      questions: [
        ask(
          'A secret key was in a public repository for five minutes. What do you do first?',
          'Switch off the key at the service, and make a new one.',
          [
            'Delete the file, as nobody would find it that quickly.',
            'Make the repository private, and keep using the key.',
            'Wait for a week, and see if the bill of the service grows.',
          ],
        ),
        ask(
          'Your screenshot in a public chat showed a full secret key. You deleted it after a minute. Is the key safe again?',
          'No: someone may have copied it, so it must be replaced.',
          [
            'Yes: a deleted picture can no longer be seen by anyone.',
            'Yes: a key in a picture is useless, as it must be typed.',
            'No: but it will be safe again once the chat is closed.',
          ],
        ),
        ask(
          'You use one key for testing and another for the live app. How does this help when the test key leaks?',
          'You replace the test key, and the live app stays safe.',
          [
            'You need no action, as a test key can never do any harm.',
            'You move the live key to the tests, and work goes on.',
            'You use the live key twice, so the leak has no effect.',
          ],
        ),
      ],
    },
    {
      label: 'What may go into a log',
      lessonIds: ['week-8-day-7'],
      questions: [
        ask(
          'The app failed to send a message. Which entry belongs in the log?',
          '“send failed”, the event ID and the status code',
          [
            '“send failed”, the event ID and the secret key',
            '“send failed”, the full text and the phone number',
            '“send failed”, the password and the user’s name',
          ],
        ),
        ask(
          'Why should an API key stay out of your logs?',
          'Many people and tools can read logs, and copy the key.',
          [
            'Logs cannot hold special characters, so the key breaks.',
            'The key makes the log longer, and long logs cost more.',
            'The service changes a key as soon as a log contains it.',
          ],
        ),
        ask(
          'You want to find out why some calls to a service fail. What do you log for each call?',
          'The request ID, the time and the error code.',
          [
            'The request ID, the time and the access token.',
            'The full request, with all of its headers.',
            'The full answer, and the customer’s address.',
          ],
        ),
      ],
    },
    {
      label: 'Sending only the data needed',
      lessonIds: ['week-8-day-7'],
      questions: [
        ask(
          'A service prints name badges for an event. Which data do you send for each guest?',
          'The name that should appear on the badge.',
          [
            'The name, email and phone, to be complete.',
            'The whole guest record, as that is easier.',
            'The name and birthday, to avoid mix-ups.',
          ],
        ),
        ask(
          'A service turns addresses into points on a map. The AI’s code sends it the full customer record. What do you change?',
          'Send the address alone, and leave out the rest.',
          [
            'Send the full record, but over a safe connection.',
            'Send the full record, but only once for each customer.',
            'Send the address and the name, to keep them together.',
          ],
        ),
        ask(
          'What is the best reason to send an outside service as little data as possible?',
          'What it never receives, it can never lose or misuse.',
          [
            'Small requests are always free of charge at a service.',
            'Services refuse each request that has a name in it.',
            'With less data, the service gives you better answers.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'What to look up in the docs',
      lessonIds: ['week-8-day-7'],
      tasks: [
        task(
          'You want to add an email service to your app. Name four things you look up in its official documentation, and say why each one matters.',
          'Four of: the supported version (old examples may fail); how your server signs in and which key is secret; limits (requests, sizes); errors and which ones to try again; which data is needed and how long it is kept. Price is also fair. Each with a fitting reason is worth a quarter; without a reason, half of that.',
        ),
        task(
          'Write four questions that the official docs of a map service must answer before you build with it. Add what could go wrong without each answer.',
          'Four different questions, on: the current version; how to sign in and where the key may be used; limits or quotas; error codes and trying again; data sent and stored. Price is also fair. Each with a fitting problem (such as calls that fail, a leaked key, a blocked app) is worth a quarter; without a problem, half of that.',
        ),
        task(
          'A teammate has read only the page “Send your first request” of a payment service. Name four facts he still has to look up, each with the harm if he skips it.',
          'Four of: which version is current; which key is secret and server-only; limits; error codes and which are safe to repeat (or how to avoid a double charge); how payment events are verified; what data is sent and kept. Each with a fitting harm is worth a quarter; without a harm, half of that.',
        ),
      ],
    },
    {
      label: 'Risks of an outside service',
      lessonIds: ['week-8-day-7'],
      tasks: [
        task(
          'What is different when your app uses an outside service instead of only your own code? Name three risks, with a short example for each.',
          'You do not control the service. Three of: it changes its version, price or limits; it is down or slow; your code must match its rules exactly; keys or personal data can leak; extra features delay the main work. Each risk with a fitting example is worth a third; without an example, half of that.',
        ),
        task(
          'A friend says: “I use a ready-made service, so nothing can go wrong there.” Name three things that can go wrong, and what your friend can do about each.',
          'Three of: the service changes or ends a version (follow its docs); it is down (main task works without it); a limit is reached (wait, spread requests); a key leaks (keep it on the server, replace it); too much data is shared (send less); it costs more time than planned (keep the scope small). Each with a fitting action is worth a third.',
        ),
        task(
          'Your app has used an outside file service for a year, and your code has stayed the same. Name three ways in which it can still cause trouble, and one habit that helps.',
          'Three of: an old version is switched off; prices or limits change; the service is down; a key leaks; it loses or shares data; your use grows past the limit. A habit: read the official docs or change notes regularly, note the version and date, watch errors, or replace keys. Each of the four pieces is worth a quarter.',
        ),
      ],
    },
    {
      label: 'The required core of version 0.5',
      lessonIds: ['week-8-day-7'],
      tasks: [
        task(
          'Name the four parts that a full-stack app with user accounts must have working for version 0.5. Say how you would show that each one works.',
          'The four: a data model changed through migrations; a proven sign-in; each user reaches only their own data; the main task works from start to end without extras. Each with believable proof (migration files, a tested sign-in, a refused request for another user’s record, a full run) is worth a quarter; without proof, 12.',
        ),
        task(
          'Think of an app you would like to build, with user accounts. Describe the four foundations it needs for version 0.5, each with an example from your app.',
          'The four: tables that fit the main task, changed through migrations; a proven sign-in; each user sees and changes only their own data; the main task works from start to end without optional services. Each with an example from the named app is worth a quarter; without an example, 12. Payment or email as a foundation costs 10.',
        ),
        task(
          'An app has payments, emails and a modern design. Which four foundations do you check before you call it version 0.5? Write one question for each.',
          'Questions on: the data model and its migrations (can it be changed in a controlled way?); a proven sign-in (is the user’s identity sure?); access per user (can A open B’s data?); the main task from start to end (does it work without payments and emails?). Each foundation with a fitting question is worth a quarter; without a question, 12.',
        ),
      ],
    },
    {
      label: 'When an outside service fails',
      lessonIds: ['week-8-day-7'],
      tasks: [
        task(
          'A user places an order. The order is saved, but the confirmation email fails. What happens to the order, what does the user see, and what does the app do about the email?',
          'The order stays saved and valid. The user sees in the app that the order worked (perhaps that the email comes later). The app tries again later or marks the mail for a person, best with a limit and without sending twice. Each of the three is worth a third. Cancelling the order because of the email: at most 40.',
        ),
        task(
          'Why should the main task of an app keep working when an optional service is down? Explain it with an example, and name two ways to deal with the failure.',
          'Reason: the user came for the main task, and you do not control the service, so its failure must not lose or block their work. A fitting example. Two of: save first and call the service after, try again later with a limit, tell the user honestly, show a simpler version, log the error. Reason and example are worth 50, each way 25.',
        ),
        task(
          'The map service of a delivery app is down for an hour. Describe how a well-built app behaves: the drivers’ work, the message on the screen, and new requests to the service.',
          'Work goes on: drivers still see their deliveries and addresses and can mark them as done. The message is short and honest, without technical details (the map is missing for now). Requests: wait longer between tries and stop at a limit, no endless repeats. Each of the three is worth a third.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Check an AI plan against the docs', lessonIds: ['week-8-day-7'] },
      { label: 'Repair how a service is used', lessonIds: ['week-8-day-7'] },
      { label: 'Keep the scope small', lessonIds: ['week-8-day-7'] },
      { label: 'Judge if a milestone is reached', lessonIds: ['week-8-day-7'] },
    ],
    problems: [
      {
        title: 'Reminders for the dentist',
        story:
          'Priya builds an app for a dentist in Pune. Its main task: patients book a visit, see their own visits and cancel them. She wants to add text messages with the service TextPing.',
        material: [
          {
            heading: 'Official docs of TextPing, read today',
            lines: [
              'Current version: v3. Version v2 has been switched off.',
              'The key is secret. Use it only on your server.',
              'Limit: 30 messages a minute. Above it: error 429 with “retry_after_seconds”.',
            ],
          },
          {
            heading: 'The AI’s plan',
            lines: [
              '“Call v2 straight from the booking page, with the key in the page. There is no limit. If a message fails, delete the booking. Log the key, the phone number and the text.”',
            ],
          },
          {
            heading: 'The app today',
            lines: [
              'Booking and cancelling work. Sign-in uses a proven provider. Tables change through migrations.',
              'Signed in as patient 5, Priya changed the address to /visits/9 and saw the visit of patient 8.',
              'Wish list for version 0.5: text messages, online payment, upload of X-ray pictures.',
            ],
          },
        ],
        tasks: [
          task(
            'Compare the AI’s plan with the docs. Name three claims or steps that contradict them, and give the correct fact for each.',
            'The three: v2 is switched off, v3 is current; the key may be used only on the server, not in the page; there is a limit of 30 messages a minute, above it comes 429. Logging the secret key also counts as one. Each with the correct fact is worth a third; a wrong point named without the fact, half of that.',
          ),
          task(
            'Write a better plan for the text messages: where does the call run, what happens to the booking if a message fails, and what goes into the log?',
            'The call runs on Priya’s server, with the key in its secret settings. The booking stays; the message is tried again later (after the waiting time for 429, with a limit). The log holds only things such as an ID, time and status, with no key, phone number or text. Each of the three is worth a third. Deleting the booking: at most 60.',
          ),
          task(
            'Go through the three items on Priya’s wish list. Decide for each one whether it belongs in version 0.5, and give a reason from her app.',
            'None is needed for the main task (book, see, cancel), so all three can wait (writing this down is a good extra). Reasons fit the item, such as: X-rays are very private health data; payment needs careful checks; messages are only an extra. Text messages in 0.5 are fine if the core is finished first. Each item is worth a third. All three in now: at most 30.',
          ),
          task(
            'Can Priya call her app version 0.5 today? Judge it by “The app today”. Name the next step and a test that proves it is done.',
            'No: a patient can see the visits of others, so access per user is missing. Next step: the server checks for each visit that it belongs to the signed-in patient. Test: signed in as patient 5, /visits/9 is refused, while own visits still open. The judgement with its reason is worth 40, the step 30, the test 30. “Yes, ready”: at most 20.',
          ),
        ],
      },
      {
        title: 'Maps for the hiking club',
        story:
          'Jonas builds an app for a hiking club in Norway. Its main task: members plan a walk, see their own walks and mark them as done. He wants to add maps with the service TrailMap.',
        material: [
          {
            heading: 'Official docs of TrailMap, read today',
            lines: [
              'A request may hold up to 25 points. Above that: error 400 “too_many_points”.',
              'Error 400 means that the request is wrong. Change it before you send it again.',
              'The key is secret. Use it only on your server. A request needs only the points.',
            ],
          },
          {
            heading: 'The AI’s plan',
            lines: [
              '“Put the key in the phone app. Send up to 100 points, with each member’s name and phone number. On error 400, repeat the same request until it works. Save the walk only when the map has loaded.”',
            ],
          },
          {
            heading: 'The app today',
            lines: [
              'Planning, viewing and marking walks work. Sign-in uses a proven provider. Access was tested.',
              'Jonas adds columns by hand in the live database. Nobody has written down which ones.',
              'Wish list for version 0.5: maps, a T-shirt shop with payment, photo upload.',
            ],
          },
        ],
        tasks: [
          task(
            'Compare the AI’s plan with the docs. Name three steps that contradict them, and give the correct fact for each.',
            'The three: the key belongs only on the server, not in the phone app; at most 25 points, not 100; after a 400 the request must be changed, repeating it never helps. Sending names and phone numbers, though only the points are needed, also counts. Three with the correct fact are worth a third each; without the fact, half of that.',
          ),
          task(
            'Write a better plan for the maps: where does the call run, which data is sent, and what happens to the walk if the map does not load?',
            'The call runs on Jonas’s server, with the key in its secret settings. Only the points of the walk are sent (at most 25), no names or phone numbers. The walk is saved in any case, and the member sees a short note that the map is missing. Each of the three is worth a third. Saving that depends on the map: at most 60.',
          ),
          task(
            'Go through the three items on Jonas’s wish list. Decide for each one whether it belongs in version 0.5, and give a reason from his app.',
            'None is needed for the main task (plan, see, mark as done), so all three can wait (writing this down is a good extra). Reasons fit the item, such as: the shop has nothing to do with walks; photos need storage and access rules; walks work without a map. Maps in 0.5 are fine if the core is finished first. Each item is worth a third. All three in now: at most 30.',
          ),
          task(
            'Can Jonas call his app version 0.5 today? Judge it by “The app today”. Name the next step and a test that proves it is done.',
            'Not yet: tables are changed by hand with no record, so migrations are missing. Next step: write down the current tables as a first migration, and make each later change as a migration. Test: build an empty database from the migrations, and the app’s main task runs on it. The judgement with its reason is worth 40, the step 30, the test 30. “Yes, ready”: at most 20.',
          ),
        ],
      },
      {
        title: 'Invoices as PDF files',
        story:
          'Aisha builds an app for freelancers in Nairobi. Its main task: users write an invoice, see their own invoices and mark them as paid. She wants to add PDF files with the service PaperPress.',
        material: [
          {
            heading: 'Official docs of PaperPress, read today',
            lines: [
              'Send documents to /v2/documents. The address /v1/documents is closed.',
              'Send the secret key in a header, from your server. A key in the address is refused: 401.',
              'Error 500 is a temporary fault on our side. Wait, then try again, at most 3 times.',
            ],
          },
          {
            heading: 'The AI’s plan',
            lines: [
              '“Send to /v1/documents, with the key in the address. A 500 means that your invoice is wrong, so delete it. Log the key and the whole invoice.”',
            ],
          },
          {
            heading: 'The app today',
            lines: [
              'Sign-in uses a proven provider. Access was tested with two users. Tables change through migrations.',
              'Writing and viewing invoices work. “Mark as paid” turns green, and is grey after a reload.',
              'Wish list for version 0.5: PDF files, reminders by email, card payment.',
            ],
          },
        ],
        tasks: [
          task(
            'Compare the AI’s plan with the docs. Name three claims or steps that contradict them, and give the correct fact for each one.',
            'The three: /v1 is closed, /v2/documents is right; the key goes in a header, in the address it is refused with 401; a 500 is a temporary fault of the service, so wait and try again up to 3 times. Logging the secret key also counts as one. Each with the correct fact is worth a third; a wrong point named without the fact, half of that.',
          ),
          task(
            'Write a better plan for the PDF files: how is the key kept and sent, what happens to the invoice after an error 500, and what goes into the log?',
            'The key stays in the secret settings of Aisha’s server and is sent in a header. The invoice stays saved; the app waits and tries again, at most 3 times, then tells the user. The log holds only things such as an ID, time and status, with no key or invoice. Each of the three is worth a third. Deleting the invoice: at most 60.',
          ),
          task(
            'Go through the three items on Aisha’s wish list. Decide for each one whether it belongs in version 0.5, and give a reason from her app.',
            'None is needed for the main task (write, see, mark as paid), so all three can wait (writing this down is a good extra). Reasons fit the item, such as: card payment needs careful checks; reminders are an extra; an invoice can be seen without a PDF. PDFs in 0.5 are fine if the core is finished first. Each item is worth a third. All three in now: at most 30.',
          ),
          task(
            'Can Aisha call her app version 0.5 today? Judge it by “The app today”. Name the next step and a test that proves it is done.',
            'No: “Mark as paid” is not saved, so the main task does not work from start to end. Next step: save the status in the database through the server, only for the user’s own invoice. Test: mark an invoice, reload or sign in again, and it is still paid. The judgement with its reason is worth 40, the step 30, the test 30. “Yes, ready”: at most 20.',
          ),
        ],
      },
    ],
  },
});
