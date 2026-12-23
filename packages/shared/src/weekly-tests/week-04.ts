import { ask, defineWeeklyTest, task } from './define.js';

export const week4 = defineWeeklyTest({
  week: 4,
  choose: [
    {
      label: 'Sorting the files of a project',
      lessonIds: ['week-2-day-7'],
      questions: [
        ask(
          'A tool creates a folder again each time you install packages. What kind of folder is it?',
          'Generated, so you leave its files alone.',
          [
            'Source, so you write its files yourself.',
            'Configuration, so you choose its values.',
            'Documentation, so you explain the app in it.',
          ],
        ),
        ask('What kind of file is .env?', 'Configuration: it holds settings for the app.', [
          'Source: it holds the steps that the app runs.',
          'Generated: it holds code that a tool downloaded.',
          'Documentation: it holds help for new people.',
        ]),
        ask(
          'You want to change what a click on a button does. Which kind of file do you open?',
          'A source file, as it holds your own code.',
          [
            'A generated file, as it holds all the code.',
            'A README file, as it explains the buttons.',
            'An .env file, as it holds the app settings.',
          ],
        ),
      ],
    },
    {
      label: 'What a page loads',
      lessonIds: ['week-2-day-7'],
      questions: [
        ask(
          'The HTML names a style file and a script file. What does the browser do when it reads those lines?',
          'It requests the two files from the server.',
          [
            'It waits until the user clicks on their names.',
            'It writes the two files itself from the HTML.',
            'It shows the two file names on the page.',
          ],
        ),
        ask(
          'In http://localhost:3000/index.html, where is the server that answers?',
          'On your own computer, at port 3000.',
          [
            'On a public site with the name localhost.',
            'In a data centre with 3000 computers.',
            'In the file index.html, on line 3000.',
          ],
        ),
        ask(
          'The style file of a page fails to load, but the HTML arrives. What do you see?',
          'The content, in the plain browser style.',
          [
            'An empty page, as text needs a style file.',
            'The buttons only, as they need no style.',
            'An error page, as the HTML is now broken.',
          ],
        ),
      ],
    },
    {
      label: 'Variables and their names',
      lessonIds: ['week-2-day-8'],
      questions: [
        ask(
          'Which value in a game should be a let rather than a const?',
          'The score, which goes up during the game.',
          [
            'The title, which stays the same all the time.',
            'The number of players, which is always four.',
            'The address of the server, which is fixed.',
          ],
        ),
        ask(
          'let points = 5; points = points + 3; What does points hold now?',
          '8, as the sum replaces the old value.',
          [
            '5, as the first value always stays.',
            '3, as the last number is the one kept.',
            '53, as the two numbers are joined.',
          ],
        ),
        ask(
          'The value 12 is the number of tickets you can still buy. Which name is best?',
          'ticketsLeft',
          ['currentValue', 'finalNumber', 'ticketData12'],
        ),
      ],
    },
    {
      label: 'Conditions: which path runs',
      lessonIds: ['week-2-day-8'],
      questions: [
        ask(
          'The code says if (age >= 18 && isMember). For whom is this true?',
          'Every member who is 18 or older.',
          [
            'Every person who is 18 or older.',
            'Every member, whatever their age.',
            'Every member who is older than 18.',
          ],
        ),
        ask('Entry is free from the age of 65 on. Which condition is right?', 'age >= 65', [
          'age > 65',
          'age === 65',
          'age <= 65',
        ]),
        ask(
          'The code checks if (points > 10), then else if (points > 50). What happens with 80 points?',
          'Only the first block runs, as it is true already.',
          [
            'Only the second block runs, as it is the closer match.',
            'Both blocks run, as both of the conditions are true.',
            'Neither block runs, as two matches cancel each other.',
          ],
        ),
      ],
    },
    {
      label: 'Loops and list helpers',
      lessonIds: ['week-2-day-8'],
      questions: [
        ask(
          'How often does this loop run? for (let i = 0; i < 4; i++)',
          'Four times, with i from 0 to 3.',
          [
            'Four times, with i from 1 to 4.',
            'Five times, with i from 0 to 4.',
            'Three times, with i from 1 to 3.',
          ],
        ),
        ask(
          'tries is 0. A loop says while (tries < 3), and no line in it changes tries. What happens?',
          'It goes on forever, as 0 stays below 3.',
          [
            'It runs three times, and then it stops.',
            'It runs one time, as tries is set only once.',
            'It is skipped, as tries has no new value.',
          ],
        ),
        ask(
          'You want a new list with only the unpaid bills. Which list helper is made for this?',
          'filter, which keeps the items that match',
          [
            'map, which makes a new item from each one',
            'reduce, which combines all items into one',
            'length, which tells you how many there are',
          ],
        ),
      ],
    },
    {
      label: 'What a function gives back',
      lessonIds: ['week-2-day-8'],
      questions: [
        ask(
          'function area(w, h) { return w * h; } What does area(3, 4) give back?',
          '12, because w is 3 and h is 4.',
          [
            '7, because the two are added up.',
            '34, because the two are joined.',
            'w * h, because it is a formula.',
          ],
        ),
        ask(
          'A call of a function has just reached a return. What happens to the lines below it?',
          'They are skipped, as this call has ended.',
          [
            'They still run, as each line must be used.',
            'They run first, as return comes at the end.',
            'They run later, when the page is refreshed.',
          ],
        ),
        ask(
          'A function divides a bill by the number of guests. Which input should it guard against?',
          'Zero guests, as the division makes no sense.',
          [
            'Two guests, as half a bill may be uneven.',
            'Ten guests, as large groups take much longer.',
            'One guest, as that person pays for everything.',
          ],
        ),
      ],
    },
    {
      label: 'Text, numbers and lists',
      lessonIds: ['week-2-day-8'],
      questions: [
        ask(
          "A form field gives you the text '7'. What is '7' + 2 in JavaScript?",
          "The text '72', as the two are joined.",
          [
            'The number 9, as the two are added up.',
            'An error, as text and numbers never mix.',
            "The text '9', as the sum turns into text.",
          ],
        ),
        ask(
          'A JavaScript list called colours holds three colours. What do you get from colours[3]?',
          'undefined, as the counting starts at 0.',
          [
            'The third colour, as you asked for number 3.',
            'The first colour, as the list starts again.',
            'All three colours, as you asked for three.',
          ],
        ),
        ask(
          'A user types an age into a form. What does your code do before it adds 1 to the age?',
          'Turn the text into a number, and check it.',
          [
            'Put the text in quotes, so it stays the same.',
            'Turn the 1 into text, so both types are equal.',
            'Save it in a const, so it becomes a number.',
          ],
        ),
      ],
    },
    {
      label: 'A second proof at sign-in',
      lessonIds: ['week-2-day-9'],
      questions: [
        ask(
          'A thief learns your password, but you use an authenticator app. What does the thief still need?',
          'The code that your app shows at that time.',
          [
            'The name of the app that you have installed.',
            'The date on which you chose the password.',
            'The day on which you last signed in.',
          ],
        ),
        ask(
          'Which second proof protects you best from a fake login page?',
          'A passkey, as it only works on the real site.',
          [
            'A text message, as it comes to your own phone.',
            'An app code, as it is new every thirty seconds.',
            'A secret question, as only you know the answer.',
          ],
        ),
        ask(
          'Someone calls, says they are from support and asks for your six-digit code. What do you do?',
          'Refuse, as real support never needs this code.',
          [
            'Read it out, as it is old in half a minute anyway.',
            'Read out half of it, and let the caller say the rest.',
            'Ask for the caller’s name, and then read it out.',
          ],
        ),
      ],
    },
    {
      label: 'Narrow access tokens',
      lessonIds: ['week-2-day-9'],
      questions: [
        ask(
          'A tool has to read one of your repositories. Which token do you give it?',
          'Read-only, for that repository, for 30 days.',
          [
            'Read-only, for all repositories, with no end.',
            'Full access, for that repository, for 30 days.',
            'Full access, for all repositories, for one day.',
          ],
        ),
        ask(
          'Why is it good that an access token expires?',
          'A lost token then stops working by itself.',
          [
            'A new token is always faster than an old one.',
            'A token with an end can be shared with others.',
            'A token with an end needs no safe place at all.',
          ],
        ),
        ask(
          'Where is a good place to keep an access token?',
          'In a password manager, like a password.',
          [
            'In the README, so that the team can find it.',
            'In the code, so that the app can always use it.',
            'In an AI chat, so that you can look it up.',
          ],
        ),
      ],
    },
    {
      label: 'Public and private repositories',
      lessonIds: ['week-2-day-9'],
      questions: [
        ask(
          'Who can read the code in a public repository?',
          'Everyone on the internet, even strangers.',
          [
            'Only people with an account on that site.',
            'Only people who have got the link from you.',
            'Everyone in your team, after you invite them.',
          ],
        ),
        ask(
          'You start a new project and are unsure whether to share the code. What do you choose?',
          'Private now, as you can still open it up later.',
          [
            'Public now, as hiding it later undoes everything.',
            'Public now, as strangers never find new projects.',
            'Private now, as public ones may never hold real code.',
          ],
        ),
        ask(
          'A designer needs to see your private repository. What is the best way?',
          'Invite the designer, with the lowest role that works.',
          [
            'Make the repository public until the work is finished.',
            'Give the designer your own password for a few days.',
            'Invite the designer as an owner, so nothing is blocked.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'Why data is gone after a refresh',
      lessonIds: ['week-2-day-7'],
      tasks: [
        task(
          'A shopping list app keeps its entries only in a JavaScript variable. Explain what a refresh does to the entries and why, and what the app needs so that they stay.',
          'The entries are gone, because the variable lives only in the memory of the open page, and a refresh runs the script from the start with an empty list. To stay, they must be saved outside the page: sent to a backend that stores them in a database. Storage in the browser counts too. What happens, why, and what is needed are worth a third each.',
        ),
        task(
          'You add a note and see it on the page, but after a refresh it is gone. Explain why you could see it at first, why it was lost, and what has to be added to the app.',
          'Seen: JavaScript put it in a variable and drew it on the page. Lost: that memory ends with a refresh, and the script starts again with an empty list. To add: saving it, with a request to a backend that stores it in a database, and loading it again at the start. Storage in the browser counts too. Each of the three is worth a third.',
        ),
        task(
          'Explain the difference between showing a new entry on a page and saving it. Say where the entry is in each case, and what a refresh does to it.',
          'Showing: the entry is only in the memory of the open page (a variable and the screen), and a refresh removes it. Saving: the entry is in a place that lasts, such as a database behind a backend (browser storage counts too), and after a refresh the page can load it again. Each case with its place and the effect of a refresh is worth half.',
        ),
      ],
    },
    {
      label: 'Waiting for slow work',
      lessonIds: ['week-2-day-8'],
      tasks: [
        task(
          'Explain what await does when code gets data from a server, and what goes wrong if it is missing.',
          'With await, the function waits until the slow work is done and then goes on with the real result; the rest of the app does not freeze. Without it, the code goes on at once with an unfinished result (a promise), so it shows wrong or empty data, or crashes, and a failure may go unnoticed. Each half is worth 50. The word “promise” is not needed.',
        ),
        task(
          'An app says “Saved!” although the connection was down. Name two things that are probably missing in its code, and explain what each one would change.',
          'One: waiting for the result (await), so the message comes only after the server has answered. Two: a path for failure (try/catch, or a check whether the response was a success), so the user reads that it was not saved. Each one with its effect is worth half. Other words with the same meaning count.',
        ),
        task(
          'Loading data from a server takes time and can fail. Explain what code should do about each of these two facts, and what the user may see if it does nothing.',
          'Time: wait for the result (await) before using it, without freezing the app; a loading message is a good extra. Failure: catch the error or check the response, and tell the user. If it does nothing: an empty page, wrong data, a crash or a false message. Each of the three is worth a third.',
        ),
      ],
    },
    {
      label: 'Why your email comes first',
      lessonIds: ['week-2-day-9'],
      tasks: [
        task(
          'Which of your accounts do you protect first, and why? Name two things you do to protect it.',
          'Email first, because the links to reset the passwords of other accounts go there, so whoever has it can take over the rest. Two of: a long password used nowhere else, a password manager, a second proof or passkey at sign-in, recovery codes in a safe place offline. The account with the reason is worth 60, each protection 20. Naming the password manager first, with the same kind of reason, counts too.',
        ),
        task(
          'A stranger gets into your email account. Explain how this can put your code and your live app at risk, and name two ways to keep a stranger out.',
          'The stranger asks other sites for a new password; the reset links arrive in the email, which opens the code and hosting accounts, where they can read or change code or replace the live app. Two of: a unique long password, a second proof or passkey, never sharing codes, safe recovery codes. The risk is worth 60, each way 20.',
        ),
        task(
          'A friend protects the account for the code well, but uses the same old password for email and a forum. Explain the danger, and name two things your friend should change.',
          'If the forum leaks the password, somebody can open the email too, and from there reset the password of the code account and others. Two of: a new long password only for email, a password manager, a second proof or passkey for email, a new password on the forum. The danger is worth 60, each change 20.',
        ),
      ],
    },
    {
      label: 'A secret in Git history',
      lessonIds: ['week-2-day-9'],
      tasks: [
        task(
          'You commit a file with a key and delete the file in the next commit. Is the key safe now? Explain why, and name three steps to repair this, the most urgent one first.',
          'No: Git keeps every commit, so the key can still be read in the older one. Steps: first revoke or replace the key at the service; then two of: keep the new key outside the code, add the file to .gitignore, clean the history, look for misuse. The explanation is worth 40, each step 20. Without replacing the key: at most 50.',
        ),
        task(
          'A teammate says: “I removed the password from the file and committed that, so the leak is fixed.” Explain what is wrong, and name three things to do, the most urgent one first.',
          'Wrong: the older commit still shows the password to anyone who can read the repository, and it still works. To do: first change the password at the service; then two of: keep the new one outside the code, add its file to .gitignore, clean the history, look for misuse. The explanation is worth 40, each step 20. Without a new password: at most 50.',
        ),
        task(
          'A key was committed to Git by mistake. Explain why you replace the key before you clean the history, and name two more steps that follow after replacing it.',
          'Older commits still show the key, and someone may already have copied it; cleaning the history cannot undo that, but a replaced key is useless to them. Two of: keep the new key outside the code, add the file to .gitignore, look for misuse, then clean the history if needed. The reason is worth 60, each step 20.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Follow code with real values', lessonIds: ['week-2-day-8'] },
      { label: 'Find the bugs in AI code', lessonIds: ['week-2-day-8'] },
      { label: 'Write a precise fix request', lessonIds: ['week-2-day-8'] },
      { label: 'Rank and fix account risks', lessonIds: ['week-2-day-9'] },
    ],
    problems: [
      {
        title: 'The stamp card',
        story:
          'Lucía in Bogotá is building a stamp card app for cafés. An AI wrote both functions.',
        material: [
          {
            heading: 'reward: works as she wants',
            lines: [
              'function reward(stamps) { if (stamps >= 10) { return "Free lunch"; }',
              'if (stamps >= 5) { return "Free coffee"; } return "Keep going"; }',
            ],
          },
          {
            heading: 'countVisits: should count the visits of one guest in a list',
            lines: [
              'function countVisits(visits, guest) { let count = 0;',
              'for (let i = 0; i <= visits.length; i++) {',
              'if (visits[i].name === guest) { count + 1; } }',
              'return count; }',
            ],
          },
          {
            heading: 'Her accounts',
            lines: [
              'Email: the same password as on a shopping site, and no second proof at sign-in.',
              'Token for the code account: full access, never expires. Posted in a public forum yesterday.',
              'Recovery codes for the code account: in the file codes.txt in her project.',
            ],
          },
        ],
        tasks: [
          task(
            'What does reward give back for 4, 5 and 12 stamps? Explain each result with the code, and say why 12 stamps do not also give a free coffee.',
            '4: “Keep going”, both conditions are false. 5: “Free coffee”, because 5 >= 5 is true and 5 >= 10 is false. 12: “Free lunch”, because the first condition is true. No coffee as well, because return ends the call. Each result with its reason is worth 25, the last question 25. Results without reasons: at most 50.',
          ),
          task(
            'Find the two bugs in countVisits. For each one, say what happens when the code runs, and how the line should be.',
            'Bug 1: i <= visits.length runs one time too many and reads a visit that does not exist, so it crashes; it should be i < visits.length (a for…of loop is fine). Bug 2: count + 1 is worked out but not kept, so count stays 0; it should be count = count + 1. Each bug is worth half: place, effect and correction. A claimed bug that is none costs 10.',
          ),
          task(
            'Write the request Lucía sends to the AI to repair countVisits. Name the faults, the result she expects, one check with example values, and what must stay as it is.',
            'Four pieces: both faults (the loop runs too far, the count is not kept); the expected result (the number of visits of this guest); a check with values, such as three visits, two by Ana, gives 2; a limit, such as change only countVisits. Each is worth a quarter. “Fix the bugs” without details: at most 20.',
          ),
          task(
            'Put Lucía’s three account problems in order, the most urgent first. For each one, say what could happen and how she fixes it.',
            'Token first: anyone can use it now to change her code; revoke it, and if needed make a narrow one that expires. Email: a leak at the shop opens it, and with it other accounts; new unique password and a second proof. Codes: whoever sees the project can pass the second proof; make new ones, keep them outside it. Each is worth 30, the order 10.',
          ),
        ],
      },
      {
        title: 'The shared rides',
        story:
          'Jonas in Tartu is building an app for shared rides to work. An AI wrote both functions.',
        material: [
          {
            heading: 'fare: works as he wants',
            lines: [
              'function fare(km) { let total = 3;',
              'for (let i = 0; i < km; i++) { total = total + 2; } return total; }',
            ],
          },
          {
            heading:
              'allSeats: should add the seats of all cars, plus extra seats typed into a form',
            lines: [
              'function allSeats(cars, extra) { let seats = 0;',
              'for (let i = 1; i < cars.length; i++) {',
              'seats = seats + cars[i].seats; }',
              "return seats + extra; } // extra comes from the form, for example '2'",
            ],
          },
          {
            heading: 'His accounts',
            lines: [
              'Payment service: he pasted the real key into an AI chat. The key still works.',
              'Code account: only a password, and no second proof at sign-in.',
              'Token for a tool: can change all his projects, never expires. The tool only reads one.',
            ],
          },
        ],
        tasks: [
          task(
            'What does fare give back for 0, 1 and 3 kilometres? Explain each result with the code, and say what the 3 in the first line is for.',
            '0: 3, because the loop does not run. 1: 5, because it runs once and adds 2. 3: 9, because it runs three times (3, 5, 7, 9). The 3 is the starting value, a basic price that everyone pays. Each result with its reason is worth 25, the last question 25. Results without reasons: at most 50.',
          ),
          task(
            'Find the two bugs in allSeats. For each one, say what happens when the code runs, and how to correct it.',
            "Bug 1: the loop starts at i = 1, so the first car is left out; it should start at 0 (a for…of loop is fine). Bug 2: extra is text, so 7 + '2' gives '72' and not 9; turn it into a number first, such as Number(extra). Each bug is worth half: place, effect and correction. A claimed bug that is none costs 10.",
          ),
          task(
            'Write the request Jonas sends to the AI to repair allSeats. Name the faults, the result he expects, one check with example values, and what must stay as it is.',
            "Four pieces: both faults (the first car is skipped, the form value is text); the expected result (the sum of all seats plus the extra ones, as a number); a check with values, such as cars with 4 and 3 seats and '2' gives 9; a limit, such as change only allSeats. Each is worth a quarter. “Fix the bugs” without details: at most 20.",
          ),
          task(
            'Put Jonas’s three account problems in order, the most urgent first. For each one, say what could happen and how he fixes it.',
            'Key first: it has left his control and works, so others could use the payment service; replace it there. Code account: a stolen password is enough to read or change the code; add a passkey or app code. Token: if it leaks, all projects are open; make a new one that only reads one project and expires. Each is worth 30, the order 10; the last two may swap.',
          ),
        ],
      },
      {
        title: 'The camera club',
        story:
          'Priya in Pune is building an app for a club that lends cameras. An AI wrote both functions.',
        material: [
          {
            heading: 'lateFee: works as she wants',
            lines: [
              'function lateFee(days) { if (days <= 0) { return 0; }',
              'const fee = days * 2; if (fee > 20) { return 20; } return fee; }',
            ],
          },
          {
            heading:
              'countLent: should count the cameras in a list that are lent out (lent is true)',
            lines: [
              'function countLent(cameras) { let count = 0;',
              'for (const camera of cameras) {',
              'if (camera.lent = true) { count = count + 1; }',
              'return count; } }',
            ],
          },
          {
            heading: 'Her accounts',
            lines: [
              'Code account: tonight her phone asked twice “Approve this sign-in?”. She was not signing in.',
              'Repository: public by mistake since today, with the phone numbers of all members in a file.',
              'Email: the same password as on two shopping sites. No second proof at sign-in.',
            ],
          },
        ],
        tasks: [
          task(
            'What does lateFee give back for 0, 4 and 15 days? Explain each result with the code, and say what the number 20 in the code is for.',
            '0: 0, because 0 <= 0 is true and the call ends there. 4: 8, because 4 * 2 is 8 and 8 is not over 20. 15: 20, because 30 is over 20. The 20 is the highest fee anyone pays. Each result with its reason is worth 25, the last question 25. Results without reasons: at most 50.',
          ),
          task(
            'Find the two bugs in countLent. For each one, say what happens when the code runs, and how to correct it.',
            'Bug 1: a single = sets lent to true for the camera and does not compare, so it always counts; it should be === true, or just camera.lent. Bug 2: return is inside the loop, so it ends after the first camera; it belongs after the loop. Each bug is worth half: place, effect and correction. A claimed bug that is none costs 10.',
          ),
          task(
            'Write the request Priya sends to the AI to repair countLent. Name the faults, the result she expects, one check with example values, and what must stay as it is.',
            'Four pieces: both faults (it sets lent where it should compare, and it returns inside the loop); the expected result (the number of cameras that are lent); a check with values, such as three cameras, two of them lent, gives 2; a limit, such as change only countLent. Each is worth a quarter. “Fix the bugs” without details: at most 20.',
          ),
          task(
            'Put Priya’s three account problems in order, the most urgent first. For each one, say what could happen and how she fixes it.',
            'Sign-in requests: someone probably has her password; refuse, change it, check recent activity. Repository: strangers can read private numbers; make it private at once (removing the file is a good extra). Either of these may come first. Email: a leak at a shop opens it, and with it other accounts; unique password and a second proof. Each is worth 30, the order 10.',
          ),
        ],
      },
    ],
  },
});
