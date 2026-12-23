import { ask, defineWeeklyTest, task } from './define.js';

export const week5 = defineWeeklyTest({
  week: 5,
  choose: [
    {
      label: 'Git on your computer, GitHub online',
      lessonIds: ['week-3-day-1'],
      questions: [
        ask(
          'You are on a train without internet. Which task has to wait?',
          'Sending your commits to the copy on GitHub.',
          [
            'Saving a snapshot of the files you changed.',
            'Starting a new branch for an experiment.',
            'Looking through the history of your commits.',
          ],
        ),
        ask(
          'Your commits are on your laptop, and a friend wants to see them on GitHub. Which step is missing?',
          'A push, which sends your commits to the remote.',
          [
            'A pull, which sends your commits to your friend.',
            'A commit, which uploads your files to GitHub.',
            'A branch, which makes your work open to friends.',
          ],
        ),
        ask(
          'What is the difference between Git and GitHub?',
          'Git tracks history; GitHub hosts repositories online.',
          [
            'Git is for one person; GitHub is the program for teams.',
            'Git stores the code; GitHub runs it for your visitors.',
            'Git is the older name; GitHub is the newer version.',
          ],
        ),
      ],
    },
    {
      label: 'Choosing what goes into a commit',
      lessonIds: ['week-3-day-1'],
      questions: [
        ask(
          'The AI changed three files, but only one of the changes is good. How do you save just that one?',
          'Stage that one file, and then make the commit.',
          [
            'Commit all three, and then rename the good file.',
            'Make the commit first, and then stage that file.',
            'Push that one file, and then stage the other two.',
          ],
        ),
        ask(
          'You edit a file that Git already tracks, and save it in your editor. You do nothing else. What does the history of Git hold?',
          'The old version, because no commit has the edit yet.',
          [
            'The new version, because Git records each time you save.',
            'Both versions, because Git keeps a copy of every edit.',
            'No version, because an edit takes the file out of Git.',
          ],
        ),
        ask(
          'What is the staging area in Git for?',
          'Choosing which changes go into the next commit.',
          [
            'Testing the changes before visitors can see them.',
            'Keeping a spare copy of the project for emergencies.',
            'Showing the changes to others before they are final.',
          ],
        ),
      ],
    },
    {
      label: 'What a branch is for',
      lessonIds: ['week-3-day-1'],
      questions: [
        ask(
          'You want to try a risky idea from the AI, while your main version stays clean. What do you do?',
          'Create a branch, and commit the idea there.',
          [
            'Commit the idea to main, and add a warning.',
            'Rename main, and commit the idea under that name.',
            'Stage the idea on main, and leave it there.',
          ],
        ),
        ask(
          'You are on the branch “new-menu” and make two commits. What happens to the branch “main”?',
          'It stays as it was, until you bring the commits over.',
          [
            'It gets both commits, as all branches share one history.',
            'It gets the second commit only, as that is the latest.',
            'It is locked, until the branch “new-menu” is deleted.',
          ],
        ),
        ask(
          'You tried an idea in three commits on its own branch, and it went badly. What is the easiest way back to good code?',
          'Switch to main, which never got those commits.',
          [
            'Push the branch, so that GitHub can repair it.',
            'Delete the project, and have the AI write it again.',
            'Undo three commits on main, one after the other.',
          ],
        ),
      ],
    },
    {
      label: 'Console tab or Network tab',
      lessonIds: ['week-3-day-2'],
      questions: [
        ask(
          'A page shows no products. You want to know what the server answered. Where do you look?',
          'In the Network tab, at the status and the response.',
          [
            'In the Console tab, at the list of installed packages.',
            'In the Network tab, at the colours of the page layout.',
            'In the page source, at the date of the last change.',
          ],
        ),
        ask(
          'A button should change a text on the page, without any request. A click does nothing. Where do you look first?',
          'In the Console, for an error that appears on the click.',
          [
            'In the Network tab, for the request that sends the text.',
            'In the Network tab, for the time the page took to load.',
            'In the browser history, for the pages you opened before.',
          ],
        ),
        ask(
          'You want to see which address the page called to load its data. What do you open?',
          'The Network tab, and then the request in its list.',
          [
            'The Console tab, and then the newest warning in it.',
            'The bookmarks, and then the address of the page.',
            'The style sheet, and then the first rule in the file.',
          ],
        ),
      ],
    },
    {
      label: 'Logging without leaking',
      lessonIds: ['week-3-day-2'],
      questions: [
        ask(
          'A login fails, and you want a log that helps you. What is safe to log?',
          'The step that failed, and the status code.',
          [
            'The email and the password that were typed.',
            'The session token, split into two halves.',
            'The whole request, with all of its headers.',
          ],
        ),
        ask(
          'You want to know if a function runs, and with how many items. Which log is best?',
          'One line with the function name and the item count.',
          [
            'One line for each customer, with name and address.',
            'One line with everything the app holds in its memory.',
            'One line with the user’s cookie, to see who called it.',
          ],
        ),
        ask(
          'You want to show a log to an AI. It holds a customer’s name and a token. What do you do first?',
          'Replace both with made-up values, then paste it.',
          [
            'Paste it, and tell the AI to ignore both of them.',
            'Shorten the token a little, and leave the name.',
            'Paste it in a new chat, and delete the chat later.',
          ],
        ),
      ],
    },
    {
      label: 'Reproducing a bug',
      lessonIds: ['week-3-day-2'],
      questions: [
        ask(
          'Which bug report helps a developer the most?',
          '“I open the cart and remove the only item. The total stays at 12.”',
          [
            '“The cart is broken again. Please look at it as soon as you can.”',
            '“I clicked around for a while, and then the total looked strange.”',
            '“The total is wrong. I am quite sure that the database is at fault.”',
          ],
        ),
        ask(
          'A bug appears each time after seven steps. You leave out step three, and it still appears each time. What do you learn?',
          'Step three can go, as the bug appears without it.',
          [
            'Step three is the cause, as it was the one you removed.',
            'The bug is random, as it should need all seven steps.',
            'The bug has moved, as it now appears one step earlier.',
          ],
        ),
        ask(
          'A bug appeared once, and now everything seems to work. What do you do first?',
          'Write down what you did, and try to trigger it again.',
          [
            'Close the report, because the bug has repaired itself.',
            'Change the code that looks odd, just to be on the safe side.',
            'Ask the AI for a fix, and describe the bug from memory.',
          ],
        ),
      ],
    },
    {
      label: 'Checking for regressions',
      lessonIds: ['week-3-day-3'],
      questions: [
        ask(
          'The price for members was wrong, and you fixed it. Which check looks for a regression?',
          'Buying as a guest, which worked before the fix.',
          [
            'Buying as a member, which was wrong before it.',
            'Reading the new code again, line by line.',
            'Asking the AI whether its fix was a good one.',
          ],
        ),
        ask(
          'Your fix repairs the search. The filter worked before, and now it is broken. What does that mean?',
          'The fix caused new damage, so the work goes on.',
          [
            'The filter is another feature, so the fix is complete.',
            'The filter had an old bug, so the fix is still fine.',
            'The search was never broken, so you can stop here.',
          ],
        ),
        ask(
          'When is a bug fix finished?',
          'When the old steps work, and nearby features still do.',
          [
            'When the new code looks right, and the AI agrees with it.',
            'When the error message is hidden, and the page is calm.',
            'When the app starts again, and the change has been saved.',
          ],
        ),
      ],
    },
    {
      label: 'Reading JSON',
      lessonIds: ['week-3-day-4'],
      questions: [
        ask(
          'What is “sizes” in this JSON? { "name": "Tea", "sizes": [2, 5] }',
          'A field that holds an array with two numbers.',
          [
            'An object that has two fields, called 2 and 5.',
            'A text that is made of the characters 2 and 5.',
            'An array that holds the name and both numbers.',
          ],
        ),
        ask('Which line is valid JSON?', '{ "city": "Lagos", "open": true }', [
          '{ city: "Lagos", open: true }',
          "{ 'city': 'Lagos', 'open': true }",
          '{ "city": "Lagos", "open": true, }',
        ]),
        ask(
          'You want to store five songs in JSON, each with a title and a length. Which shape fits best?',
          'An array of five objects, one for each song.',
          [
            'An object with five titles and a single length.',
            'An array of ten texts, in any order you like.',
            'A single text, with a comma after each song.',
          ],
        ),
      ],
    },
    {
      label: 'Tables, rows and columns',
      lessonIds: ['week-3-day-4'],
      questions: [
        ask(
          'A products table has the columns id, name and price. The shop starts to sell a new lamp. What changes?',
          'The table gets one more row.',
          [
            'The table gets one more column.',
            'The database gets a new table.',
            'The name column gets a new name.',
          ],
        ),
        ask(
          'The shop wants to store a phone number for each customer. What does the customers table need?',
          'One new column for the phone number.',
          [
            'One new row that holds all the numbers.',
            'One new table for each of the customers.',
            'One new database for each phone number.',
          ],
        ),
        ask(
          'What does one row in a table of bookings stand for?',
          'One booking, with a value for each column.',
          [
            'One kind of value, such as all of the dates.',
            'One day, with all the bookings made on it.',
            'One customer, with all the bookings they made.',
          ],
        ),
      ],
    },
    {
      label: 'The parts of an API request',
      lessonIds: ['week-3-day-5'],
      questions: [
        ask(
          'What does the end of this request most likely do? GET https://api.example.com/v1/books?limit=5',
          'It asks for five books at the most.',
          [
            'It allows five requests in a minute.',
            'It asks for the book with the ID 5.',
            'It sends five new books to the API.',
          ],
        ),
        ask(
          'An app only reads a list of train times from an API. Which method fits?',
          'GET, because it reads data and changes nothing.',
          [
            'POST, because it sends a question to the service.',
            'PUT, because it puts the train times into the app.',
            'DELETE, because it clears the old times out first.',
          ],
        ),
        ask(
          'An app wants its answer in JSON. Which part of the request usually says so?',
          'A header, which carries details about the request.',
          [
            'The method, which names the file format it expects.',
            'The status code, which the app sends with the request.',
            'The rate limit, which describes the form of the answer.',
          ],
        ),
      ],
    },
    {
      label: 'What a status code tells you',
      lessonIds: ['week-3-day-5'],
      questions: [
        ask(
          'An API answers with 404. What do you check first?',
          'The address, because that path may be wrong.',
          [
            'The speed, because you may have asked too often.',
            'The internet, because no answer has arrived.',
            'The screen, because the data has been hidden.',
          ],
        ),
        ask(
          'An API answers with 500. What does that tell you?',
          'Something went wrong on the side of the server.',
          [
            'You have sent more requests than the API allows.',
            'The key in your request has the wrong permissions.',
            'The request worked, and the list has 500 entries.',
          ],
        ),
        ask(
          'An API answers with 401. What is the most likely reason?',
          'The key is missing, or it is no longer valid.',
          [
            'The server is down, or it is being repaired.',
            'The item was deleted, or it never existed.',
            'The request worked, but the answer is empty.',
          ],
        ),
      ],
    },
    {
      label: 'Choosing a package with care',
      lessonIds: ['week-3-day-6'],
      questions: [
        ask(
          'You want to show a date as “3 May”. The AI suggests a large package for it. What do you ask first?',
          'Can a few lines of built-in code do the same job?',
          [
            'Can the AI install it now without asking me again?',
            'Does it have even more functions than I need today?',
            'Does it have a higher version number than the others?',
          ],
        ),
        ask(
          'A known package is called “date-formatter”. The AI suggests “date-formater”, with one t. What is the main risk?',
          'It may be a look-alike with harmful code inside.',
          [
            'It may be slower, because its name has a mistake.',
            'It may show dates with the same spelling mistake.',
            'It may be too small to work in a larger project.',
          ],
        ),
        ask(
          'You want to use a free package in a product you sell. Why do you read its license first?',
          'It says what you are allowed to do with the code.',
          [
            'It says how fast the code will run in your product.',
            'It shows which other companies have used the code.',
            'It proves that the code is safe and has no mistakes.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'Safe undo, and why you need backups',
      lessonIds: ['week-3-day-1'],
      tasks: [
        task(
          'You committed an AI change that broke your app. Explain what “git revert” does, what happens to the history, and why you still need a backup.',
          'git revert makes a new commit that undoes the changes of the earlier one. The history stays: both the old commit and the undo are visible. A backup is still needed because the repository is lost with the computer or folder (theft, damage, deletion). Each of the three is worth a third.',
        ),
        task(
          'A friend says: “I undo a commit by erasing it from the history. And with Git I need no backup.” Explain what is better in both cases, and why.',
          'Undo: use git revert, which adds a new commit that reverses the old one, so the history stays complete and shared work is not disturbed. Backup: Git on one computer is lost with that computer, so a copy elsewhere is needed. The undo with its reason is worth 60, the backup with its reason 40.',
        ),
        task(
          'Compare two accidents: a bad commit, and a stolen laptop with the only copy of your project. Say what helps in each case, and how it works.',
          'Bad commit: git revert adds a new commit that undoes it, and the history stays. Stolen laptop: the commits are gone with it, so only a copy kept elsewhere helps (a backup, or a copy already pushed to a remote). The first is worth 60 (how it works included), the second 40.',
        ),
      ],
    },
    {
      label: 'The six steps of debugging',
      lessonIds: ['week-3-day-3'],
      tasks: [
        task(
          'Name the six steps of the scientific debugging method in order, and say in a few words what you do in each one.',
          'Reproduce (make it happen reliably), isolate (smallest case), hypothesize (testable guess), test (change one thing, compare), fix (smallest repair of the cause), confirm (repeat the steps, look for regressions). Other words count. Each step with its meaning is worth a sixth; a step without a meaning half of that. Wrong order costs 10.',
        ),
        task(
          'A search button shows no results. Describe how you would work on this bug with the six debugging steps, in order.',
          'All six applied to the search: reproduce with exact steps, isolate to the smallest case, state a testable guess, change one thing and compare, make the smallest fix, confirm by repeating the steps and checking nearby features. Each step is worth a sixth. Step names without any link to the search: at most 50. Wrong order costs 10.',
        ),
        task(
          'A friend changes random lines until a bug is gone. Teach your friend the six steps to use instead, in order, and say why random changes are a problem.',
          'Six steps in order: reproduce, isolate, hypothesize, test one change, fix, confirm. Other words with the same meaning count. The problem: with many changes you never know which one helped, and new bugs can slip in. The steps are worth 80, the problem 20. A missing step costs about 13, a wrong order 10.',
        ),
      ],
    },
    {
      label: 'API keys, access and rate limits',
      lessonIds: ['week-3-day-5'],
      tasks: [
        task(
          'You get an API key for a service with bus times. Explain how you keep it safe, which rights it should have, and what you do when the API answers 429.',
          'Safe: treat it like a password; never in code, commits, chats or screenshots; keep it in an environment variable or similar. Rights: only what is needed, here reading. 429: too many requests, so wait (Retry-After if given) and then try again, no fast loop. Each of the three is worth a third.',
        ),
        task(
          'A teammate pastes an API key into a chat, gives it full rights “to be safe”, and repeats a request again and again after a 429. Correct each habit, and say why.',
          'Key: it is like a password, so never paste it; use a placeholder, or keep it in an environment variable (replacing the pasted key counts too). Rights: only those the task needs, so less harm is done if it leaks. 429: too many requests; wait before the next try, repeating makes it worse. Each correction with a reason is worth a third.',
        ),
        task(
          'Write three short rules for a team that uses an API: one about where keys may be kept, one about the rights of a key, and one about the rate limit. Give a reason for each.',
          'Keys: never in code, commits, chats or logs, because whoever has the key can use it. Rights: only the least that is needed, so a leaked key does less harm. Rate limit: wait after a 429 or save results, because repeating fast keeps you blocked and loads the service. Each rule with its reason is worth a third; without a reason 20.',
        ),
      ],
    },
    {
      label: 'package.json, lockfile and node_modules',
      lessonIds: ['week-3-day-6'],
      tasks: [
        task(
          'Explain what package.json, the lockfile and the folder node_modules each hold. Then say which of the three you commit to Git.',
          'package.json: the packages the project asks for directly. Lockfile: the exact versions that were installed, for all packages. node_modules: the downloaded code itself, made by the tool. Commit package.json and the lockfile, never node_modules. Each of the four points is worth a quarter.',
        ),
        task(
          'Someone deletes the folder node_modules. Explain why that is no disaster, what package.json and the lockfile each add, and which of the three you commit to Git.',
          'No disaster: the folder is generated, and an install creates it again. package.json says which packages the project asks for; the lockfile holds the exact versions, so everybody gets the same. Commit those two, not node_modules. Each of the four points is worth a quarter.',
        ),
        task(
          'package.json lists one package, but node_modules holds forty. Explain why, say which file records the exact versions, and which of the three you commit to Git.',
          'Why: the one direct package needs other packages, which need more (transitive dependencies). The lockfile records the exact versions of all of them. Commit package.json and the lockfile, not node_modules, which can be created again. Each of the three points is worth a third.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Reading an error and its trace', lessonIds: ['week-3-day-2'] },
      { label: 'From a clue to a one-change test', lessonIds: ['week-3-day-3'] },
      { label: 'Following records by their IDs', lessonIds: ['week-3-day-4'] },
      { label: 'Reviewing a change before you commit', lessonIds: ['week-3-day-1'] },
    ],
    problems: [
      {
        title: 'The bicycle repair list',
        story: 'Mateo built a list of repairs for his bicycle shop in Lima. Today it stays blank.',
        material: [
          {
            heading: 'Console',
            lines: [
              "TypeError: Cannot read properties of undefined (reading 'name')",
              '    at showRepair (repairs.js:12:19)',
              '    at showAll (repairs.js:20:3)',
            ],
          },
          {
            heading: 'Lines 11 and 12 of repairs.js',
            lines: [
              'const customer = customers.find((c) => c.id === repair.customerId);',
              "return customer.name + ': ' + repair.bike;",
            ],
          },
          {
            heading: 'Data (customers, then repairs)',
            lines: [
              '[{ "id": 1, "name": "Ana" }, { "id": 2, "name": "Luis" }]',
              '[{ "id": 51, "customerId": 2, "bike": "red" }, { "id": 52, "customerId": 3, "bike": "blue" }]',
            ],
          },
          {
            heading: 'Changed files, after the repair',
            lines: [
              'repairs.js (the fix), prices.js (the AI changed it unasked), .env (new, holds a key)',
            ],
          },
        ],
        tasks: [
          task(
            'Explain what the error message means. Which file and line does Mateo open first, and which function called the one that failed?',
            'Meaning: the code reads “name” from something that is undefined, here customer. Place: repairs.js, line 12 (in showRepair). Caller: showAll (line 20). Each of the three is worth a third. Repeating the message without saying that customer is empty: half for the meaning.',
          ),
          task(
            'Write a hypothesis about the cause, with the clue behind it. Then name one single change to test it, and the result Mateo should see if he is right.',
            'Cause: a repair has a customer that does not exist, so find returns undefined. Clue: repair 52 has customerId 3, but only 1 and 2 exist. One change, for example add customer 3 or set 52 to customer 2 in a test copy, or handle a missing customer. Result: the list appears, no error. Each of the four is worth a quarter. Several changes at once: at most 70.',
          ),
          task(
            'Which customer does each of the two repairs belong to? Say which fields you compared. Then write a new repair for Ana as one JSON object.',
            'Repair 51 belongs to Luis; repair 52 to nobody in the list, as there is no customer 3. Compared: customerId of the repair with id of the customer. JSON such as { "id": 53, "customerId": 1, "bike": "green" }: a new id, customerId 1, valid syntax. The owners are worth 40, the fields 20, the JSON 40.',
          ),
          task(
            'Mateo wants to type “git add .” and commit. Say what he checks first, what he does with each of the three files, and write a commit message.',
            'First git status or git diff. repairs.js goes in. prices.js stays out, or is undone or reviewed on its own. .env is never committed, because it holds a key (ignoring it with .gitignore is a good extra). A specific message, such as “Fix blank list when a customer is missing”. The check is worth 20, the files 60, the message 20. Committing .env: at most 40.',
          ),
        ],
      },
      {
        title: 'The choir’s concert page',
        story:
          'Zainab built a concert page for a choir in Kampala. Since today, it shows no concerts.',
        material: [
          {
            heading: 'Console',
            lines: [
              'TypeError: concerts.map is not a function',
              '    at showConcerts (concerts.js:8:25)',
              '    at loadPage (concerts.js:15:3)',
            ],
          },
          {
            heading: 'Lines 14 and 8 of concerts.js',
            lines: [
              'const concerts = JSON.parse(text); // line 14, then handed to showConcerts',
              'const rows = concerts.map(showRow); // line 8, in showConcerts',
            ],
          },
          {
            heading: 'The text that arrives (one JSON object)',
            lines: [
              '{ "concerts": [{ "id": 1, "title": "Joy", "hallId": 2 }, { "id": 2, "title": "Hope", "hallId": 1 }],',
              '"halls": [{ "id": 1, "name": "Town Hall" }, { "id": 2, "name": "Old Mill" }] }',
            ],
          },
          {
            heading: 'Changed, after the repair',
            lines: [
              'concerts.js (the fix, and a new line that logs visitors’ emails), node_modules/ (new)',
            ],
          },
        ],
        tasks: [
          task(
            'Explain what the error message means. Which file and line does Zainab open first, and which function called the one that failed?',
            'Meaning: the code calls map on concerts, but this value has no map function, so it is not an array. Place: concerts.js, line 8 (in showConcerts). Caller: loadPage (line 15). Each of the three is worth a third. “map does not exist in JavaScript” is wrong: nothing for the meaning.',
          ),
          task(
            'Write a hypothesis about the cause, with the clue behind it. Then name one single change to test it, and the result Zainab should see if she is right.',
            'Cause: concerts holds the whole object, not the list. Clue: the text starts with { and the array sits in its field “concerts”. One change: use that field, such as JSON.parse(text).concerts in line 14 (or concerts.concerts.map in line 8). Result: two concerts appear, no error. Each of the four is worth a quarter. Several changes at once: at most 70.',
          ),
          task(
            'In which hall is each of the two concerts? Say which fields you compared. Then write a new concert in the Old Mill as one JSON object.',
            'Joy is in the Old Mill, Hope in the Town Hall. Compared: hallId of the concert with id of the hall. JSON such as { "id": 3, "title": "Winter", "hallId": 2 }: a new id, hallId 2, valid syntax. The halls are worth 40, the fields 20, the JSON 40. Using the id of the concert as the hall: nothing for the halls.',
          ),
          task(
            'Zainab wants to type “git add .” and commit. Say what she checks first, what she does with the log and with node_modules, and write a commit message.',
            'First git status or git diff. The log line is removed before the commit, because it shows private data. node_modules stays out, because it is generated and can be installed again (.gitignore is a good extra). A specific message, such as “Fix empty concert list”. The check is worth 20, the log 30, node_modules 30, the message 20.',
          ),
        ],
      },
      {
        title: 'The swimming school timetable',
        story: 'Linh built a timetable for a swimming school in Hanoi. The page shows no lessons.',
        material: [
          {
            heading: 'Console',
            lines: [
              'ReferenceError: teacherName is not defined',
              '    at showLesson (lessons.js:9:36)',
              '    at showWeek (lessons.js:21:5)',
            ],
          },
          {
            heading: 'Lines 8 and 9 of lessons.js',
            lines: [
              'const teacher = teachers.find((t) => t.id === lesson.teacherId);',
              "return lesson.title + ' with ' + teacherName;",
            ],
          },
          {
            heading: 'Data (teachers, then lessons)',
            lines: [
              '[{ "id": 3, "name": "Minh" }, { "id": 8, "name": "Thu" }]',
              '[{ "id": 3, "title": "Diving", "teacherId": 8 }, { "id": 8, "title": "Crawl", "teacherId": 3 }]',
            ],
          },
          {
            heading: 'Changed files, after the repair',
            lines: [
              'lessons.js (the fix), config.js (a real key typed in), parents.csv (new, phone numbers)',
            ],
          },
        ],
        tasks: [
          task(
            'Explain what the error message means. Which file and line does Linh open first, and which function called the one that failed?',
            'Meaning: the code uses the name teacherName, which was never created (or is unknown at that place). Place: lessons.js, line 9 (in showLesson). Caller: showWeek (line 21). Each of the three is worth a third. “The teacher has no name in the data” is wrong: nothing for the meaning.',
          ),
          task(
            'Write a hypothesis about the cause, with the clue behind it. Then name one single change to test it, and the result Linh should see if she is right.',
            'Cause: line 9 uses a variable that does not exist. Clue: line 8 creates “teacher”, not “teacherName”. One change: write teacher.name in line 9 (or create teacherName from it). Result: the lessons appear with the teachers’ names, no error. Each of the four is worth a quarter. Several changes at once: at most 70.',
          ),
          task(
            'Who teaches each of the two lessons? Say which fields you compared. Then write a new lesson for Minh as one JSON object.',
            'Thu teaches Diving, Minh teaches Crawl. Compared: teacherId of the lesson with id of the teacher. JSON such as { "id": 9, "title": "Floating", "teacherId": 3 }: a new id, teacherId 3, valid syntax. The teachers are worth 40, the fields 20, the JSON 40. Using the id of the lesson as the teacher: nothing for the teachers.',
          ),
          task(
            'Linh wants to type “git add .”, commit, and push to a public repository on GitHub. Say what she checks first, what she does with each file, and write a commit message.',
            'First git status or git diff. lessons.js goes in. config.js stays out, or the key is taken out of it first. parents.csv stays out, because it is private data. A specific message, such as “Fix teacher name in timetable”. The check is worth 20, the files 60, the message 20. Committing the key or the phone numbers: at most 40.',
          ),
        ],
      },
    ],
  },
});
