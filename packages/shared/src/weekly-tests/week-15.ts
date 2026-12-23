import { ask, defineWeeklyTest, task } from './define.js';

export const week15 = defineWeeklyTest({
  week: 15,
  choose: [
    {
      label: 'Recognising sensitive data',
      lessonIds: ['week-9-day-1'],
      questions: [
        ask(
          'You want help from an AI with a bug. Which of these is safe to paste as it is?',
          'The error text “Cannot read file”, and the line it names.',
          [
            'The whole .env file, so that the AI can see each setting.',
            'The customer record that causes the bug, with its email.',
            'The login token of a colleague, as it expires in a week.',
          ],
        ),
        ask(
          'Which line of a config file has to be replaced before you share the file?',
          'DATABASE_URL, as it often holds a name and a password.',
          [
            'PAGE_SIZE, as it shows how many rows each page will load.',
            'APP_LANGUAGE, as it shows which language the pages use.',
            'LOG_LEVEL, as it shows how much detail the app writes.',
          ],
        ),
        ask(
          'A log shows four details about a failed order. Which one do you remove before you share it?',
          'The phone number of the person who placed the order.',
          [
            'The status code 500 that the server sent in its reply.',
            'The name of the function in which the order failed.',
            'The number of seconds that passed until it failed.',
          ],
        ),
      ],
    },
    {
      label: 'Where an app gets its keys',
      lessonIds: ['week-9-day-2'],
      questions: [
        ask(
          'An app on a server needs the key of a mail service. Where should the key come from?',
          'From an environment variable that is set on the server.',
          [
            'From a constant at the top of the file that sends mail.',
            'From a hidden field in the page that the browser loads.',
            'From a comment in the code, because comments never run.',
          ],
        ),
        ask(
          'A new teammate downloads the project. How should they learn which variables the app needs?',
          'From .env.example, which has the names and fake values.',
          [
            'From your own .env file, which you send them by email.',
            'From the Git history, where the first keys are still saved.',
            'From the live server, by printing all of its variables.',
          ],
        ),
        ask(
          'The app starts, but a key it needs is missing from the environment. What should the code do?',
          'Stop at once, and name the variable that is missing.',
          [
            'Use a spare key that is written in the code instead.',
            'Go on, and wait until a user reports a strange error.',
            'Show all the variables, so you can see which are there.',
          ],
        ),
      ],
    },
    {
      label: 'What .gitignore can do',
      lessonIds: ['week-9-day-2'],
      questions: [
        ask(
          'Git has never tracked your .env file. What does a line with .env in .gitignore do?',
          'It keeps the file from being added to a commit by accident.',
          [
            'It encrypts the file before it is added to the next commit.',
            'It removes the file from your computer after each commit.',
            'It stops other programs on your computer from opening the file.',
          ],
        ),
        ask(
          'You committed a key file last month. Today you add its name to .gitignore. What is true now?',
          'The key is still in the history, so it must be replaced.',
          [
            'The key is gone from the history, so it is safe again.',
            'The key is hidden from others, as Git now skips the file.',
            'The key is safe as soon as you push the new .gitignore.',
          ],
        ),
        ask(
          'Your .env file is listed in .gitignore. What do you still do before each commit?',
          'Look through the changes for keys in any other file.',
          [
            'Delete the .env file, and write it again afterwards.',
            'Copy the .env file to a folder that has another name.',
            'Take .env off the list, so that Git can check the file.',
          ],
        ),
      ],
    },
    {
      label: 'Separate keys for test and live',
      lessonIds: ['week-9-day-2'],
      questions: [
        ask(
          'Why should your laptop use a different payment key than the live app?',
          'A mistake on the laptop then cannot move any real money.',
          [
            'The payment service answers faster when it sees two keys.',
            'A key stops working as soon as two computers have used it.',
            'The live app can then run without having a key of its own.',
          ],
        ),
        ask(
          'The key of your test system has leaked. The live app has its own key. What do you do?',
          'Replace the test key, while the live app runs on as before.',
          [
            'Replace neither of them, because test keys are never misused.',
            'Take the live app offline until both keys have been replaced.',
            'Give the test system the live key until the leak is repaired.',
          ],
        ),
        ask(
          'Which setup is best for an app that has a test system and a live system?',
          'Each system has its own key, with only the rights it needs.',
          [
            'Both systems share a key, so there is only one to look after.',
            'The test system has the live key, so the tests are realistic.',
            'Each system has its own key, and both keys may do everything.',
          ],
        ),
      ],
    },
    {
      label: 'The accounts behind your keys',
      lessonIds: ['week-9-day-2'],
      questions: [
        ask(
          'Which account do you protect first, because it can reset the passwords of most others?',
          'The email account you signed up with.',
          [
            'The account where your code is stored.',
            'The account of the AI tool you use.',
            'The account where your app is hosted.',
          ],
        ),
        ask(
          'A script has to read the files of one project. Which token do you create for it?',
          'One that can only read this project, and that expires.',
          [
            'One that can also change files, in case you need it later.',
            'One for all your projects, so that you need no second one.',
            'One that never expires, so that the script keeps running.',
          ],
        ),
        ask(
          'Where do you keep the recovery codes for your two-step sign-in?',
          'Offline, for example on paper in a safe place at home.',
          [
            'In the project folder, next to the code they protect.',
            'In a chat with an AI, so that you can ask for them later.',
            'In a public note, because the codes have no name on them.',
          ],
        ),
      ],
    },
    {
      label: 'Checking a package before you use it',
      lessonIds: ['week-9-day-2'],
      questions: [
        ask(
          'An AI suggests the package “colour-piker”. You know one called “colour-picker”. What do you do?',
          'Compare its name, owner and source with the official docs.',
          [
            'Install it, because the AI has seen more packages than you.',
            'Install both, and keep the one that shows fewer errors.',
            'Ask the same AI if the package that it suggested is safe.',
          ],
        ),
        ask(
          'Which sign speaks for trusting a package?',
          'Its source is public, and its owners fix reported bugs.',
          [
            'Its name is very close to that of a well-known package.',
            'Its description promises that it is fast and fully secure.',
            'Its name came up twice when you asked an AI for advice.',
          ],
        ),
        ask(
          'A sign-in package had its last release six years ago, and nobody answers bug reports. What is the main risk?',
          'A security hole that is found in it may never be fixed.',
          [
            'The package will delete itself from your app some day.',
            'The package will send your code to its first owner.',
            'The package will make your own code run slower each year.',
          ],
        ),
      ],
    },
    {
      label: 'Lockfiles and audits',
      lessonIds: ['week-9-day-2'],
      questions: [
        ask(
          'What does a shared lockfile give your team?',
          'All of you can install the same versions of each package.',
          [
            'All of you get the newest version of each package at once.',
            'None of you can install a package that has a security hole.',
            'None of you has to download the packages from the internet.',
          ],
        ),
        ask(
          'An audit reports a serious problem in a package that your app uses. What do you do first?',
          'Read what it affects, and look for a version that fixes it.',
          [
            'Delete the lockfile, so that the audit has nothing to report.',
            'Close the report, because the app still starts without errors.',
            'Update every package, and put the app live straight after it.',
          ],
        ),
        ask(
          'A package audit finds no problems. What does that tell you?',
          'No known problem is listed for the versions you use.',
          [
            'No package in your project can ever harm your users.',
            'No line of your own code has a security mistake in it.',
            'No newer version exists for the packages that you use.',
          ],
        ),
      ],
    },
    {
      label: 'Error messages that help safely',
      lessonIds: ['week-9-day-3'],
      questions: [
        ask(
          'A visitor books a table for 40 guests. The limit is 12. Which message is best?',
          '“Choose a number of guests from 1 to 12.”',
          [
            '“Something is wrong with your booking.”',
            '“Error: guests_max failed in booking.ts.”',
            '“Your request was invalid. Please try again.”',
          ],
        ),
        ask(
          'Saving a form fails because the database is down. What should the visitor see?',
          'A short note that saving failed, and what to do next.',
          [
            'The full error text, so that they can send it to you.',
            'A note that all is saved, so that nobody gets worried.',
            'The name of the database, so that they know the cause.',
          ],
        ),
        ask(
          'You want to know how often people choose a password that is too short. What do you log?',
          'The rule that failed and the time, but no password.',
          [
            'The typed password, so that you see how short it was.',
            'The typed password and the email, to help that person.',
            'The first half of the password, as that part is harmless.',
          ],
        ),
      ],
    },
    {
      label: 'What HTTPS protects',
      lessonIds: ['week-9-day-5'],
      questions: [
        ask(
          'What does HTTPS do for a login form?',
          'It protects the password on its way to the server.',
          [
            'It checks that the password belongs to this person.',
            'It keeps the password safe inside the database.',
            'It stops people from choosing a password that is weak.',
          ],
        ),
        ask(
          'A shop uses HTTPS correctly. What can still go wrong?',
          'The server may show one customer the orders of another.',
          [
            'Others in the same café network can read the card number.',
            'Someone on the way can change the price without a trace.',
            'The browser has no way to check the address of the shop.',
          ],
        ),
        ask(
          'Someone says: “We use HTTPS, so our app is secure.” What is the best reply?',
          'It guards data on its way, but our code can have holes.',
          [
            'True, because the browser has checked our code for holes.',
            'True, as long as we renew the certificate at the right time.',
            'It only protects the pictures, so passwords are still open.',
          ],
        ),
      ],
    },
    {
      label: 'Settings of a session cookie',
      lessonIds: ['week-9-day-5'],
      questions: [
        ask(
          'Which setting keeps scripts on the page from reading a session cookie?',
          'HttpOnly, set by the server',
          [
            'Max-Age, set by the server',
            'Secure, set by the server',
            'SameSite, set by the server',
          ],
        ),
        ask(
          'What does the setting Secure do for a cookie?',
          'The browser sends the cookie over HTTPS only.',
          [
            'The browser encrypts the cookie on your disk.',
            'The server checks who has stolen the cookie.',
            'The cookie is deleted when you leave the page.',
          ],
        ),
        ask(
          'Why do you let a sign-in cookie expire after some time?',
          'A sign-in left open on a shared computer then ends.',
          [
            'The page then loads faster on the next few visits.',
            'The browser then hides the cookie from all scripts.',
            'The password then changes by itself after that time.',
          ],
        ),
      ],
    },
    {
      label: 'What CORS controls',
      lessonIds: ['week-9-day-5'],
      questions: [
        ask(
          'What does a CORS setting on your API tell the browser?',
          'Which other sites may read its replies in their pages.',
          [
            'Which signed-in users may change a record in the data.',
            'Which replies have to be encrypted before they are sent.',
            'Which programs on other servers may send it a request.',
          ],
        ),
        ask(
          'Your page at app.example.test needs data from api.example.test. The browser blocks it. What do you change on the API?',
          'Allow the address of your page, and the methods it needs.',
          [
            'Allow every address, so that this error never comes back.',
            'Switch off the sign-in check, as that is what blocks it.',
            'Remove HTTPS from the API, so that both sides can talk.',
          ],
        ),
        ask(
          'Through CORS, your API allows only your own site. Does it still need a sign-in check?',
          'Yes, because other programs can call it without a browser.',
          [
            'Yes, because CORS stops working when a page has many users.',
            'No, because CORS already tells the API who the user is.',
            'No, because now only people on your site can reach the API.',
          ],
        ),
      ],
    },
    {
      label: 'Limits and costs of an AI feature',
      lessonIds: ['week-9-day-6'],
      questions: [
        ask(
          'Your app offers AI summaries. Where do you enforce the daily limit for each user?',
          'On the server, which counts the requests of each account.',
          [
            'In the browser, which turns the button grey after ten uses.',
            'In the prompt, which tells the AI to stop after ten uses.',
            'In the help text, which asks people to be fair to others.',
          ],
        ),
        ask(
          'A paid AI call fails, and the app tries again at once, without end. What is the danger?',
          'Each try can cost money, so the bill may grow quickly.',
          [
            'The AI learns from each try, so its answers get worse.',
            'The browser keeps each try, so the disk is soon full.',
            'The service sends a new key each time, so the old one ends.',
          ],
        ),
        ask(
          'A user has reached the daily limit of your AI feature. What should the app do?',
          'Say so clearly, and tell when the feature works again.',
          [
            'Show an empty answer, so that the user tries once more.',
            'Send the request anyway, and hope that the bill is small.',
            'Make up a short answer, so that the user sees no limit.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'When a secret has leaked',
      lessonIds: ['week-9-day-1', 'week-9-day-2'],
      tasks: [
        task(
          'You pasted a real key into an AI chat by mistake. Name four things you do, in order, and explain why deleting the chat is not enough.',
          'Four of, in a sensible order: stop sharing and note where it went; revoke or replace the key at the provider; put the new key in the app; tell the team or follow its procedure; check usage or logs for misuse; prevent a repeat. Deleting is not enough because the key still works for anyone who has a copy. The steps are worth 70, the reason 30. Never revoking or replacing the key: at most 40.',
        ),
        task(
          'A teammate pushed a password to a public repository and removed it in the next commit. Is it safe now? Explain why, and name three things the team does next.',
          'No: the old commit still holds it, and others may have copied it. Three of: change the password so the old one stops working; update the systems that use it; check logs for misuse; report it to the team or follow its procedure; clean the history; prevent a repeat. The reason is worth 40, the steps 60. Never changing the password: at most 40.',
        ),
        task(
          'A key has leaked. Explain what it means to revoke it and to replace it, what you check afterwards, and one way to prevent the next leak.',
          'Revoke: the old key is made invalid and no longer works. Replace: a new key is created and put into the systems that need it. Check: usage or logs for misuse, or what the key could reach. Prevent: for example .gitignore, a template with fake values, fewer rights, a review before commits. Each of the four is worth a quarter.',
        ),
      ],
    },
    {
      label: 'Why the server checks again',
      lessonIds: ['week-9-day-3'],
      tasks: [
        task(
          'A form already checks every field in the browser. Explain why the server must check again, and what the browser check is still good for.',
          'The server must check because requests can come without the form or with the browser check changed or skipped, so nothing from a browser can be trusted; the server decides before saving. The browser check gives people quick feedback. The reason for the server is worth 65, the use of the browser check 35.',
        ),
        task(
          'A developer says: “The form has a list with three choices, so the server needs no check.” Explain the mistake, and say what the server does when a fourth value arrives.',
          'The list exists only in the browser; a request can be sent from another program, an old page or a changed form, so any value can arrive. The server compares it with the allowed values, rejects the fourth, saves nothing and returns a clear message. The mistake is worth 60, what the server does 40.',
        ),
        task(
          'Compare a check in the browser with a check on the server. What is each one for, and which one can an app never do without? Give the reason.',
          'Browser: quick, friendly feedback while typing. Server: the check that counts, before data is saved or used. The app can never do without the server check, because people or programs can skip or change the browser check. Each purpose is worth 30, the choice with its reason 40. Choosing the browser check: at most 30.',
        ),
      ],
    },
    {
      label: 'Signed in is not the same as allowed',
      lessonIds: ['week-9-day-4'],
      tasks: [
        task(
          'Explain the difference between authentication and authorization with an example of your own. Why is the first one alone not enough?',
          'Authentication: who is making the request. Authorization: what this person may do with this record. An example that shows both. The first alone is not enough because a signed-in person could then see or change the data of others. The difference is worth 50, the example 25, the reason 25. Both words mixed up: at most 40.',
        ),
        task(
          'A signed-in user opens the address of another user’s invoice. Which question has the app already answered, which one must it still ask, and where does that check belong?',
          'Answered: who the user is (authentication). Still to ask: may this user see this invoice, for example is it theirs (authorization). The check belongs on the server, where the invoice is loaded, not in the page or a hidden button. Each of the three is worth a third. The technical terms are not required.',
        ),
        task(
          'A developer says: “I hide the Delete button from people who may not delete, so the data is safe.” Explain the mistake, and describe the two questions the server must answer.',
          'Hiding a button changes only the page; the request can still reach the server another way. The server must answer: who is this (authentication), and may this person delete this record (authorization). If not, it refuses and changes nothing. The mistake is worth 40, each question 30.',
        ),
      ],
    },
    {
      label: 'Outside text is data, not orders',
      lessonIds: ['week-9-day-6'],
      tasks: [
        task(
          'What is prompt injection? Explain it in your own words, and name two protections that work outside the prompt.',
          'Text from outside (a user, a document, a web page) contains words that try to change what the AI does. Two of: the app checks access before loading data; only the needed data is sent; few or read-only tools; the output is checked; a person confirms important actions. The meaning is worth 50, each protection 25. Only better prompt wording as protection: at most 60.',
        ),
        task(
          'An AI feature reads emails from customers. Explain why the text of an email must never decide what the AI may do, and name two limits that you build into the app.',
          'Anyone can write an email, and its text may try to give the AI new orders; it is material to work on and has no authority. Two limits in the app, such as: only data this user may see, few or read-only tools, a person confirms changes, checked output. The reason is worth 50, each limit 25. Limits only in the prompt: at most 60.',
        ),
        task(
          'A developer writes in the prompt: “Never show private data.” Explain why this sentence is no real protection, and name two things the app should do instead.',
          'A prompt only guides the model; it can make mistakes or be led astray by text it reads, so it may still reveal what it was given. Instead, two of: check access in code before loading data; never send private data or secrets that are not needed; limit the tools; check the output; let a person confirm. The reason is worth 50, each thing 25.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Ask for help without leaking data', lessonIds: ['week-9-day-1'] },
      { label: 'Write the server’s rules for a form', lessonIds: ['week-9-day-3'] },
      { label: 'Plan tests for who may do what', lessonIds: ['week-9-day-4'] },
      { label: 'Limit what an AI feature may do', lessonIds: ['week-9-day-6'] },
    ],
    problems: [
      {
        title: 'The vet clinic in Tunis',
        story:
          'Amira builds an app for a vet clinic. Pet owners book visits in it. Today a booking fails.',
        material: [
          {
            heading: 'What she wants to paste into an AI chat',
            lines: [
              'POST /visits gives 500: “minutes is not a number”',
              'Sent: { pet: "Rex", date: "2027-05-03", minutes: "half an hour" }',
              'User: Leila Haddad, with her phone number. Mail key: (the real key)',
            ],
          },
          {
            heading: 'The form',
            lines: [
              'Pet name, date (up to 60 days ahead), minutes (15, 30 or 45), a message to the vet (optional).',
            ],
          },
          {
            heading: 'Who may do what',
            lines: [
              'Owners see and change only their own visits. Vets see all visits, and only vets write the medical note.',
            ],
          },
          {
            heading: 'Planned AI feature',
            lines: [
              'The AI reads messages from owners, then moves or cancels visits by itself. It gets the full list of visits.',
            ],
          },
        ],
        tasks: [
          task(
            'Write the message Amira should send to the AI instead. Keep everything the AI needs to help, and nothing private.',
            'Keeps the request (POST /visits), the 500 with its error text, and that “half an hour” was sent for minutes; asks a clear question. The name, phone number and key are left out or replaced by made-up values. Pet name and date may stay. Key, name or phone number still there: at most 30. Error text or the sent value missing: at most 60.',
          ),
          task(
            'Write the server’s rules for the four fields, so clear that two people would decide the same. Say what the server does with “half an hour”.',
            'Pet name: required text with a maximum length. Date: required, a real date, from today to 60 days ahead. Minutes: required, only 15, 30 or 45. Message: optional text with a maximum length. The lengths are a free choice. “half an hour” is rejected and not saved, with a message that names the allowed values. Each field is worth 20, the rejection 20.',
          ),
          task(
            'Write five test cases for who may do what in this app. Give the person, the action and the expected result, and include cases that must be refused.',
            'Five fitting cases, for example: an owner reads their own visit: allowed; reads another owner’s visit: refused; changes another owner’s visit: refused, visit unchanged; writes a medical note: refused; a vet reads any visit: allowed; someone signed out: refused. Each is worth a fifth. No case about another owner’s visit: at most 50.',
          ),
          task(
            'The planned AI feature may do too much. Set four limits for it, and explain why a sentence in the prompt cannot replace them.',
            'Four of: it gets only the visits of the signed-in owner; the app checks ownership in code; the owner or staff confirm before a visit is moved or cancelled; fewer or read-only tools; its output is checked; limits on requests or cost. A prompt only guides the AI, and a message could mislead it. Each limit is worth 20, the reason 20. Limits only in the prompt: at most 40.',
          ),
        ],
      },
      {
        title: 'The bike club in Bogotá',
        story: 'Mateo builds an app in which the members of a cycling club borrow bikes.',
        material: [
          {
            heading: 'What he wants to paste into an AI chat',
            lines: [
              'GET /loans gives 401: “token expired”. I signed in only five minutes ago.',
              'Header: Authorization: Bearer (the real token)',
              'Account: Camila Rojas, with her home address',
            ],
          },
          {
            heading: 'The form',
            lines: [
              'Bike number (1 to 35), start date, number of days (1 to 14), helmet size (S, M or L).',
              'Yesterday a loan with the helmet size “XXL” was saved.',
            ],
          },
          {
            heading: 'Who may do what',
            lines: [
              'Members see and end only their own loans. The bike manager sees all loans, and only she marks bikes as broken.',
            ],
          },
          {
            heading: 'Planned AI feature',
            lines: [
              'The AI reads reports of damage. It marks bikes as broken and charges the member at once.',
            ],
          },
        ],
        tasks: [
          task(
            'Write the message Mateo should send to the AI instead. Keep the facts that help to find the cause, and nothing private.',
            'Keeps the request (GET /loans), the 401 with “token expired”, and that the sign-in was only five minutes ago; may name the Authorization header without its value; asks a clear question. The token, name and address are left out or replaced by made-up values. Token, name or address still there: at most 30. Error text or the five minutes missing: at most 60.',
          ),
          task(
            'Write the server’s rules for the four fields, so clear that two people would decide the same. Say what the server does with “XXL”.',
            'Bike number: required whole number from 1 to 35. Start date: required, a real date, not in the past (or another stated limit). Days: required whole number from 1 to 14. Helmet: exactly S, M or L (required, or a stated rule for no helmet). “XXL” is rejected and not saved, with a message that names the allowed sizes. Each field is worth 20, the rejection 20.',
          ),
          task(
            'Write five test cases for who may do what with loans and bikes. Give the person, the action and the expected result, and include cases that must be refused.',
            'Five fitting cases, for example: a member sees their own loan: allowed; sees another member’s loan: refused; ends another member’s loan: refused, loan unchanged; marks a bike as broken: refused; the manager sees all loans or marks a bike: allowed; someone signed out: refused. Each is worth a fifth. No case about another member’s loan: at most 50.',
          ),
          task(
            'The planned AI feature may do too much. Set four limits for it, and explain what could happen if a member writes something false or tricky.',
            'Four of: the AI only suggests, and the manager confirms; it cannot charge anyone; it gets only the report and loan it needs; permissions are checked in the app’s code; its output is checked; limits on requests or cost. A false or tricky text could lead to a wrong charge or a bike wrongly marked. Each limit is worth 20, the danger 20. Limits only in the prompt: at most 40.',
          ),
        ],
      },
      {
        title: 'Repairs in a block of flats',
        story: 'Tomasz builds an app in which the tenants of a building in Gdańsk report repairs.',
        material: [
          {
            heading: 'What he wants to paste into an AI chat',
            lines: [
              'npm start stops with: connect ECONNREFUSED 127.0.0.1:5432, at db.js:12',
              'It worked yesterday. Since then I have restarted my laptop.',
              'My .env: DB_PASSWORD=(the real one). Last report: Ewa Nowak, flat 14, door code (the real one)',
            ],
          },
          {
            heading: 'The form',
            lines: [
              'Flat (1 to 48), kind (water, power, door or other), description, wished date (optional).',
              'Yesterday a report for flat 480 was saved.',
            ],
          },
          {
            heading: 'Who may do what',
            lines: [
              'Tenants see and edit only their own reports. The caretaker sees all reports, and only he closes them.',
            ],
          },
          {
            heading: 'Planned AI feature',
            lines: [
              'The AI reads each report and orders a firm at once. It gets all tenants’ names and door codes.',
            ],
          },
        ],
        tasks: [
          task(
            'Write the message Tomasz should send to the AI instead. Keep the facts that help to find the cause, and nothing private.',
            'Keeps the command, the error (ECONNREFUSED on port 5432, db.js:12), and that it worked before the laptop was restarted; asks a clear question. The password, the tenant’s name and flat, and the door code are left out or replaced by made-up values. Password, door code or name still there: at most 30. Error text or the restart missing: at most 60.',
          ),
          task(
            'Write the server’s rules for the four fields, so clear that two people would decide the same. Say what the server does with flat 480.',
            'Flat: required whole number from 1 to 48. Kind: required, exactly one of water, power, door, other. Description: required text with a maximum length (free choice). Wished date: optional; if given, a real date that is not in the past. Flat 480 is rejected and not saved, with a message that names the range 1 to 48. Each field is worth 20, the rejection 20.',
          ),
          task(
            'Write five test cases for who may do what with the reports. Give the person, the action and the expected result, and include cases that must be refused.',
            'Five fitting cases, for example: a tenant sees their own report: allowed; sees another tenant’s report: refused; edits another tenant’s report: refused, report unchanged; closes a report: refused; the caretaker sees or closes any report: allowed; someone signed out: refused. Each is worth a fifth. No case about another tenant’s report: at most 50.',
          ),
          task(
            'The planned AI feature may do too much. Set four limits for it, and name the part of the plan that worries you most, with a reason.',
            'Four of: it gets only the report, never door codes or the tenant list; the caretaker confirms before a firm is ordered; it only suggests how urgent a report is; permissions are checked in the app’s code; its output is checked; limits on orders, requests or cost. Worry: door codes could leak, or a report could trigger costly orders. Each limit is worth 20, the worry with a reason 20. Limits only in the prompt: at most 40.',
          ),
        ],
      },
    ],
  },
});
