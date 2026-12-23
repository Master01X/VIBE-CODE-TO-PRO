import { ask, defineWeeklyTest, task } from './define.js';

export const week3 = defineWeeklyTest({
  week: 3,
  choose: [
    {
      label: 'The parts of a web address',
      lessonIds: ['week-2-day-1'],
      questions: [
        ask(
          'Look at https://shop.example/cart?sort=price. Which part tells the browser which server to contact?',
          'shop.example, the domain name',
          [
            '/cart, the path after the name',
            'sort=price, the query at the end',
            'https, the scheme at the front',
          ],
        ),
        ask(
          'You are on https://news.example/sport. Which address asks the same host for another page?',
          'https://news.example/weather',
          [
            'https://weather.example/sport',
            'https://example.news/sport',
            'https://news.weather/sport',
          ],
        ),
        ask(
          'An address ends with ?colour=red&size=40. What is this part for?',
          'It sends extra options to the server with the request.',
          [
            'It names the folder in which the server keeps the page.',
            'It jumps to a certain spot further down on the page.',
            'It tells the browser how to encrypt the connection.',
          ],
        ),
      ],
    },
    {
      label: 'What DNS does',
      lessonIds: ['week-2-day-1'],
      questions: [
        ask(
          'What does DNS do for your browser?',
          'It turns the name of a site into an IP address.',
          [
            'It turns the code of a page into text and images.',
            'It checks that a site is safe before you open it.',
            'It keeps a copy of every page that you have visited.',
          ],
        ),
        ask(
          'The browser reports an unknown name for tea-house.example, while other sites open. Which step has failed?',
          'The DNS lookup, so no request reached the server.',
          [
            'The server, because it answered with a wrong page.',
            'The rendering, because the HTML had a mistake in it.',
            'The response, because it arrived with no status code.',
          ],
        ),
        ask(
          'Why does a browser need an IP address, when you have already typed a name?',
          'Computers reach each other by number, so it looks one up.',
          [
            'The name is secret, so the number hides it from other people.',
            'The number says which page of the site you want to see.',
            'The name only works once the whole page has been loaded.',
          ],
        ),
      ],
    },
    {
      label: 'Requests and responses',
      lessonIds: ['week-2-day-1'],
      questions: [
        ask(
          'Your browser asks a site for its price list. Which message does the browser send?',
          'A GET request with the path of the page.',
          [
            'A 200 response with the path of the page.',
            'An HTML body with the text of the page.',
            'A status line with the name of the page.',
          ],
        ),
        ask(
          'Where in a response do you find the HTML of the page?',
          'In the body, after the headers and a blank line.',
          [
            'In the status line, before the three-digit code.',
            'In the Host header, next to the name of the site.',
            'In the path, right behind the name of the server.',
          ],
        ),
        ask(
          'A page uses a style file and ten images. How does the browser usually get them?',
          'It sends a request for the page and for each extra file.',
          [
            'It gets them all in one response, as one long HTML text.',
            'It makes the images itself from the words in the HTML.',
            'It asks DNS for the images, and the server for the text.',
          ],
        ),
      ],
    },
    {
      label: 'Which layer does the job',
      lessonIds: ['week-2-day-2'],
      questions: [
        ask(
          'A ticket app shows “Saving…” right after you click. Which part of the app does this?',
          'The frontend, as it shows what is going on.',
          [
            'The backend, as it decides who may buy a ticket.',
            'The database, as it remembers all the tickets.',
            'The DNS service, as it finds the right server.',
          ],
        ),
        ask(
          'A game library must still know next month who borrowed which game. Which part remembers it?',
          'The database, because it stores facts for later.',
          [
            'The frontend, because it shows the list of games.',
            'The backend, because it answers every request.',
            'The browser, because it keeps the page open.',
          ],
        ),
        ask(
          'A member asks to cancel a booking. Which part decides whether the club rules allow it?',
          'The backend, because it applies the rules.',
          [
            'The frontend, because it shows the button.',
            'The database, because it stores the booking.',
            'The browser, because the member is using it.',
          ],
        ),
      ],
    },
    {
      label: 'The way of one click through an app',
      lessonIds: ['week-2-day-2'],
      questions: [
        ask(
          'You tick a task as done, and the app saves it. Which way does the change take?',
          'Page, backend, database, and the answer comes back.',
          [
            'Page, database, backend, and the answer comes back.',
            'Backend, page, database, and the answer comes back.',
            'Database, backend, page, and the answer goes to the server.',
          ],
        ),
        ask(
          'The database has stored your new note. What has to happen before you see “Saved”?',
          'The backend sends a response to the frontend.',
          [
            'The database draws the message on your screen.',
            'The frontend asks the database for permission.',
            'The backend stores the note a second time.',
          ],
        ),
        ask(
          'The connection breaks while you save a note, and no answer arrives. What should the page tell you?',
          'That it could not confirm the save, so check it again.',
          [
            'That the note is saved, because you have clicked Save.',
            'That the note is deleted, because no answer has arrived.',
            'That your password is wrong, so you have to sign in again.',
          ],
        ),
      ],
    },
    {
      label: 'HTML, CSS or JavaScript',
      lessonIds: ['week-2-day-3'],
      questions: [
        ask(
          'A page needs one more heading above a photo. Which language has this job?',
          'HTML, because it says what is on the page.',
          [
            'CSS, because it says how the page should look.',
            'JavaScript, because it reacts to each click.',
            'CSS, because it sets the space above a photo.',
          ],
        ),
        ask(
          'You want more space around all buttons, and a softer red. Which language is made for this?',
          'CSS, because it controls how things look.',
          [
            'HTML, because it puts the buttons there.',
            'JavaScript, because it can react to a click.',
            'HTML, because it holds the text of a button.',
          ],
        ),
        ask(
          'A menu button is there and looks right, but a click on it does nothing. Where do you look first?',
          'In the JavaScript, which reacts to clicks.',
          [
            'In the HTML, which puts text on the page.',
            'In the CSS, which sets the colours and sizes.',
            'In the page title, which names the browser tab.',
          ],
        ),
      ],
    },
    {
      label: 'Reading HTML and CSS',
      lessonIds: ['week-2-day-3'],
      questions: [
        ask(
          'What does id="total" do in <p id="total">0</p>?',
          'It gives the paragraph a name other code can use.',
          [
            'It writes the word “total” in front of the zero.',
            'It adds up all the numbers it finds on the page.',
            'It sets the colour and the size of the number zero.',
          ],
        ),
        ask(
          'What does this CSS do? #price { color: red; }',
          'It makes the text of the element with the id “price” red.',
          [
            'It makes the text of all the paragraphs on the page red.',
            'It writes the word “red” next to the price on the page.',
            'It turns the text of the price red after the first click.',
          ],
        ),
        ask(
          'In h2 { font-size: 24px; }, what is h2?',
          'The selector: it says which elements to style.',
          [
            'The property: it says which setting to change.',
            'The value: it says how large the text will be.',
            'The attribute: it adds a detail to one HTML tag.',
          ],
        ),
      ],
    },
    {
      label: 'Where you are in the terminal',
      lessonIds: ['week-2-day-4'],
      questions: [
        ask(
          'The prompt shows PS C:\\Users\\Lena\\Music>. You run mkdir jazz. Where does the new folder appear?',
          'Inside the folder Music, as you are there now.',
          [
            'Directly on drive C, as all new folders do.',
            'Inside the folder Users, as everyone shares it.',
            'On the desktop, as you can see it best there.',
          ],
        ),
        ask('Which of these is an absolute path on Windows?', 'C:\\Photos\\2026\\summer', [
          '..\\Photos\\2026\\summer',
          '.\\Photos\\2026\\summer',
          'Photos\\2026\\summer\\sea',
        ]),
        ask(
          'You are in C:\\Work\\Shop\\src. What does the path .. mean there?',
          'The folder C:\\Work\\Shop, one level up.',
          [
            'The folder C:\\Work\\Shop\\src, where you are.',
            'The folder C:\\Work, which is two levels up.',
            'The whole drive C:\\, which is at the top.',
          ],
        ),
      ],
    },
    {
      label: 'Basic terminal commands',
      lessonIds: ['week-2-day-4'],
      questions: [
        ask(
          'You want to see which files are in the current folder. What do you type in PowerShell?',
          'ls, which lists the contents',
          [
            'cd, which opens each of the files',
            'mkdir, which shows the folder',
            '.\\, which prints all the names',
          ],
        ),
        ask(
          'You run mkdir notes and then cd notes, and both work. What is true now?',
          'The folder notes exists, and you are inside it.',
          [
            'The folder notes exists, and you are still above it.',
            'A file called notes is open in your text editor.',
            'Two folders called notes exist next to each other.',
          ],
        ),
        ask(
          'You run cd reports. It prints no text, but the prompt now ends in \\reports>. What happened?',
          'It worked: you are now in the folder reports.',
          [
            'It failed: a command always has to print something.',
            'It failed: the folder reports has no files in it.',
            'It worked: a new folder called reports was created.',
          ],
        ),
      ],
    },
    {
      label: 'Reading a project tree',
      lessonIds: ['week-2-day-5'],
      questions: [
        ask(
          'A file has the path src/pages/home.js. Where is it?',
          'In the folder pages, which is inside src.',
          [
            'In the folder src, next to the folder pages.',
            'In the folder home, which is inside pages.',
            'In the top folder, next to the folder src.',
          ],
        ),
        ask(
          'In a project tree, README.md stands on the same level as src/. What does this tell you?',
          'Both are directly inside the same folder.',
          [
            'README.md is one of the files inside src/.',
            'Both were last changed at the same time.',
            'README.md is the first file that the app runs.',
          ],
        ),
        ask(
          'What is the root folder of a project?',
          'The top folder, which holds all the others.',
          [
            'The src folder, which holds the code of the app.',
            'The largest folder, which holds the packages.',
            'The drive, which holds all of your projects.',
          ],
        ),
      ],
    },
    {
      label: 'Your files and downloaded code',
      lessonIds: ['week-2-day-5'],
      questions: [
        ask(
          'What is the difference between package.json and node_modules?',
          'The first lists what is needed, the second holds it.',
          [
            'The first holds the downloads, the second lists them.',
            'The first is for testing, the second is for real users.',
            'The first is made by a tool, the second is made by you.',
          ],
        ),
        ask(
          'You find a mistake in a file inside node_modules. Why should you avoid fixing it there?',
          'Your fix can be lost when the packages are installed again.',
          [
            'Your fix would also change the package for all other people.',
            'The app never uses any of the files that are in this folder.',
            'The folder is locked, so an editor cannot save changes in it.',
          ],
        ),
        ask(
          'A teammate gets your project without the folder node_modules. Is that a problem?',
          'No, a tool can download the packages once more.',
          [
            'No, the folder only holds notes for other people.',
            'Yes, because your own source code is in there.',
            'Yes, because somebody has to write it again by hand.',
          ],
        ),
      ],
    },
    {
      label: 'When a function runs',
      lessonIds: ['week-2-day-6'],
      questions: [
        ask(
          'A page defines a function called greet, but no other line or event ever uses it. What happens?',
          'Its steps stay unused, however often the page loads.',
          [
            'Its steps run one time, as soon as the page has loaded.',
            'Its steps run again and again until you close the page.',
            'Its steps cause an error, so the page will stay empty.',
          ],
        ),
        ask(
          'What does saveButton.addEventListener("click", save) do when the page loads?',
          'It arranges that save runs later, at each click.',
          [
            'It runs save once, and then waits for the next click.',
            'It clicks the button, so that save starts at once.',
            'It creates the button, and writes “save” on it.',
          ],
        ),
        ask(
          'The function showTime is defined on line 5. Its only call is on line 20. When do its steps run?',
          'When the program reaches the call on line 20.',
          [
            'When the program reads its definition on line 5.',
            'Twice: first on line 5, and then again on line 20.',
            'When the program has finished all the other lines.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'From the address to the page',
      lessonIds: ['week-2-day-1'],
      tasks: [
        task(
          'You type a web address and press Enter. Describe in order at least five steps that happen until you see the page.',
          'Five of: the browser splits the address into parts; DNS finds the IP address; the browser opens a connection; it sends a request; the server finds or builds the page; the server sends a response (status, headers, body); the browser draws the page; more requests for images or styles. Each step is worth a fifth. A clearly wrong order costs 15.',
        ),
        task(
          'A friend thinks that all web pages are already inside the browser. Explain what really happens. Use the words DNS, request, server and response.',
          'The page is fetched from another computer. DNS turns the name into an IP address; the browser sends a request to the server; the server handles it; it sends back a response, which the browser shows. Each of the four words used with its right meaning is worth a quarter. A list of the words without an explanation: at most 30.',
        ),
        task(
          'Compare opening a web page with sending a letter. Say what in the story stands for the browser, DNS, the request, the server and the response.',
          'Browser: the person who writes, sends and reads. DNS: looking up the postal address that belongs to a name. Request: the letter that is sent. Server: the person who receives it and answers. Response: the letter that comes back. Other fitting pictures count. Each of the five is worth a fifth.',
        ),
      ],
    },
    {
      label: 'Why the server must check again',
      lessonIds: ['week-2-day-2'],
      tasks: [
        task(
          'A page hides the Delete button from normal users. Explain why this alone does not protect the data, and what the backend must do.',
          'Why: the page runs on the user’s own computer, so a user can change it or send the delete request without the button. The backend must check at each request whether this user is allowed to delete, and refuse if not. The reason is worth 60, the job of the backend 40.',
        ),
        task(
          'A shop page works out the price in the browser and sends it to the backend. Explain how a buyer could misuse this, and what the backend should do instead.',
          'Misuse: the buyer controls the browser and can change the price or send a request with a lower one. The backend should work out the price itself from its own stored prices and rules, or at least check it, and never trust the price that was sent. The misuse is worth 50, the job of the backend 50.',
        ),
        task(
          'A form checks in the browser that a booking has at most four guests. Explain why the backend must check it too, and what the check in the browser is still good for.',
          'Backend: the user controls the browser and can change or skip its check, or send a request without the form, so only the backend can enforce the rule. The browser check is still good for fast, friendly feedback before sending. The reason for the backend is worth 60, the use of the browser check 40.',
        ),
      ],
    },
    {
      label: 'Keeping .env values private',
      lessonIds: ['week-2-day-5'],
      tasks: [
        task(
          'What kind of values does a .env file hold, and why must they stay private? Name two places where the real values must never appear.',
          'Values: settings of the app for one computer, and secrets such as keys, passwords or database addresses. Private because whoever has them can use your accounts or services. Two places such as an AI chat, Git or a repository, a screenshot, a README, the frontend code. Values, reason and places are worth a third each.',
        ),
        task(
          'A friend wants to paste the whole .env file into an AI chat to find a bug. Explain the danger, and describe a safe way to get the same help.',
          'Danger: the file can hold real keys and passwords; a chat can be stored or seen by others, who could then use the accounts. Safe way: describe the problem and share only the names of the values, with made-up placeholders in place of the real ones. The danger is worth half, the safe way the other half.',
        ),
        task(
          'You shared a screenshot that shows a real key from your .env file. What do you do first? Explain why deleting the picture is too little, and how you avoid this next time.',
          'First: replace the key at the service, so that the old one stops working. Deleting is too little, because somebody may have seen or copied the key, and it still works. Next time: close or hide the file, or use placeholders in what you share. Each of the three is worth a third. Without replacing the key: at most 50.',
        ),
      ],
    },
    {
      label: 'A method for reading code',
      lessonIds: ['week-2-day-6'],
      tasks: [
        task(
          'Describe a method for reading a code file you have never seen before. Name at least four steps, from the first look to the check that you understood it.',
          'Four of: find the purpose of the file (name, structure, texts); read it once from top to bottom; look for input, state and output; follow the function calls; test yourself, for example with “what changes if this line is removed?”. Running it to check a guess counts too. Each step is worth a quarter.',
        ),
        task(
          'When you read code, you look for input, state and output. Explain each of them, and give an example of each from a stopwatch page.',
          'Input: what comes in, such as a click on Start. State: what the program remembers and changes, such as the seconds so far or whether it is running. Output: what it produces, such as the time on the screen. Each one explained with a fitting example is worth a third; without an example it is worth half of that.',
        ),
        task(
          'An AI gives you 40 lines of code. Name at least four things you do to understand them before you accept them.',
          'Four of: say the purpose in one sentence; read from top to bottom; find input, state and output; follow the function calls or events; ask what would change without a line; explain the lines in your own words; mark guesses and check them; run it and compare. Each is worth a quarter. Only asking the AI whether it is right: at most 20.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Find where a web app fails', lessonIds: ['week-2-day-1', 'week-2-day-2'] },
      { label: 'Read a terminal error and recover', lessonIds: ['week-2-day-4'] },
      { label: 'Follow the code of a small page', lessonIds: ['week-2-day-3', 'week-2-day-6'] },
      { label: 'Choose the file for a change', lessonIds: ['week-2-day-5'] },
    ],
    problems: [
      {
        title: 'The plant diary',
        story:
          'Mei in Taipei built a web app that lists her plants and counts how often she waters them.',
        material: [
          {
            heading: 'Her project, in C:\\Users\\Mei\\plant-diary',
            lines: [
              'README.md, package.json, .env, src/index.html, src/styles.css, src/app.js, node_modules/',
            ],
          },
          {
            heading: 'What the browser reports',
            lines: [
              'She opens the list: GET /plants → 200 OK',
              'She adds “Fern” and clicks Save: POST /plants → 500 Internal Server Error',
            ],
          },
          {
            heading: 'What PowerShell reports',
            lines: [
              'PS C:\\Users\\Mei> cd plant-dairy',
              "Cannot find path 'C:\\Users\\Mei\\plant-dairy' because it does not exist.",
            ],
          },
          {
            heading: 'From src/app.js (label and button are on the page, label shows “Watered: 0”)',
            lines: [
              'let watered = 0;',
              'function water() { watered = watered + 1; label.textContent = "Watered: " + watered; }',
              'button.addEventListener("click", water);',
            ],
          },
        ],
        tasks: [
          task(
            'Mei thinks that her internet is broken. Use both requests to explain what works, where the fault is, and what she should look at next.',
            'Works: the internet and the server, because the list came back with 200. Fault: 500 means the server side failed while it handled the save, so it is in the backend or the database behind it. Next: the error message or log of the server, or the backend code that saves a plant. Each is worth a third. Blaming the internet or the address: at most 30.',
          ),
          task(
            'What is the cause of the PowerShell error? Write what Mei types to find the right name and to enter the folder, and how she knows that it worked.',
            'Cause: a typing mistake, “dairy” in place of “diary”, so no such folder exists. She types ls to see the real names, then cd plant-diary. It worked when the prompt ends in plant-diary, or when ls shows her project files. The cause is worth 40, the commands 40, the check 20. Creating a new folder plant-dairy is a serious fault: at most 40.',
          ),
          task(
            'Mei opens the page and clicks the button twice. What does the label show, and how did it get there? What would be different without the last line of the code?',
            'It shows “Watered: 2”. Each click runs water, which adds 1 to watered (0, 1, 2) and writes the new text. Without the last line, clicks no longer run water, so the label stays at “Watered: 0”. The result is worth 30, the way there 35, the missing line 35.',
          ),
          task(
            'Mei wants larger headings, new setup steps for a helper, and a place for the private key of a weather service. Name the right file for each one, and say why.',
            'Larger headings: src/styles.css, because CSS controls the look. Setup steps: README.md, because it explains the project to people. Private key: .env, because it holds private values and stays out of Git. Each file with a fitting reason is worth a third; a file without a reason is worth 20. Key in app.js or README: a serious fault, at most 50.',
          ),
        ],
      },
      {
        title: 'The recipe exchange',
        story:
          'Tomás in Porto built a web app in which neighbours share recipes. It has a home page with links.',
        material: [
          {
            heading: 'His project, in C:\\Users\\Tomas\\recipe-swap',
            lines: [
              'README.md, package.json, start.ps1, src/index.html, src/styles.css, src/app.js, node_modules/',
            ],
          },
          {
            heading: 'What the browser reports',
            lines: [
              'He clicks “Fish soup” on the home page: GET /recipe/12 → 404 Not Found',
              'He types the address himself: GET /recipes/12 → 200 OK, and the fish soup appears',
            ],
          },
          {
            heading: 'What PowerShell reports (he wrote start.ps1 himself)',
            lines: [
              'PS C:\\Users\\Tomas> .\\start.ps1',
              "The term '.\\start.ps1' is not recognized as the name of a cmdlet, function, script file…",
            ],
          },
          {
            heading: 'From src/app.js (box and plus are on the page, box shows “Serves 2”)',
            lines: [
              'let servings = 2;',
              'function more() { servings = servings + 2; box.textContent = "Serves " + servings; }',
              'plus.addEventListener("click", more);',
            ],
          },
        ],
        tasks: [
          task(
            'Tomás thinks that the server is down. Use both requests to explain what works, where the fault is, and what he should change.',
            'Works: the server, because it answers both times and sends the recipe with 200. Fault: 404 means there is nothing at this address; the link says /recipe/12 and the right path is /recipes/12. Change: the link on the home page (in the HTML or the code that makes it); a redirect counts too. Each is worth a third. Saying that the server is broken: at most 30.',
          ),
          task(
            'What is the cause of the PowerShell error? Write what Tomás types to reach the script and to run it, and how he can see that he is in the right place.',
            'Cause: he is in C:\\Users\\Tomas, but the script is in the folder recipe-swap, and .\\ means the current folder. He types cd recipe-swap, then .\\start.ps1. He is in the right place when the prompt ends in recipe-swap, or ls shows start.ps1. Using the full path to the script is fine too. The cause is worth 40, the commands 40, the check 20.',
          ),
          task(
            'Tomás opens the page and clicks plus three times. What does the box show, and how did it get there? What would he see if box.textContent = … were removed?',
            'It shows “Serves 8”. Each click runs more, which adds 2 to servings (2, 4, 6, 8) and writes the new text. Without that part, servings still grows, but nothing new is written, so the box stays at “Serves 2”. The result is worth 30, the way there 35, the removed part 35.',
          ),
          task(
            'Tomás wants a new text on a button that is always on the home page, a clearer guide for new helpers, and a different background colour. Name the file for each one, and say why.',
            'Button text: src/index.html, because HTML holds what is on the page. Guide: README.md, because it explains the project to people. Background colour: src/styles.css, because CSS controls the look. Each file with a fitting reason is worth a third; a file without a reason is worth 20.',
          ),
        ],
      },
      {
        title: 'The running club',
        story:
          'Amina in Nairobi built a web app for her running club: a member list and a lap counter.',
        material: [
          {
            heading: 'Her project, in C:\\Users\\Amina\\run-club',
            lines: [
              'README.md, package.json, .env, src/index.html, src/styles.css, src/app.js, node_modules/',
            ],
          },
          {
            heading: 'What the browser reports',
            lines: [
              'She adds “Joy” to the members: POST /members → 200 OK, and the name appears',
              'She refreshes the page: GET /members → 200 OK, and the list is empty',
            ],
          },
          {
            heading: 'What PowerShell reports',
            lines: [
              'PS C:\\Users\\Amina\\run-club\\src> cd src',
              "Cannot find path 'C:\\Users\\Amina\\run-club\\src\\src' because it does not exist.",
            ],
          },
          {
            heading: 'From src/app.js (text and lap are on the page, text shows “Laps: 0”)',
            lines: [
              'let laps = 0;',
              'function addLap() { laps = laps + 1; text.textContent = "Laps: " + laps; }',
              'lap.addEventListener("click", addLap);',
            ],
          },
        ],
        tasks: [
          task(
            'Amina thinks that her internet is broken. Use both requests to explain what works, where the fault most likely is, and what she should look at next.',
            'Works: the internet and the server, because both requests get an answer with 200. Fault: the name was shown but not kept, so it is in the storing: the backend does not save to the database, or does not read it back. Next: the backend code for adding a member, or whether “Joy” is in the database. Each is worth a third. Blaming the internet: at most 30.',
          ),
          task(
            'What is the cause of the PowerShell error? Say how Amina can see where she is and what is there, and write what she types to go back to the folder run-club.',
            'Cause: she is already in src, so PowerShell looks for a second src inside it. She sees where she is in the prompt (pwd counts too), and ls shows what is there. She goes up with cd .. (the full path is fine too). The cause is worth 40, prompt and ls 30, cd .. 30. Creating a new folder src is a serious fault: at most 40.',
          ),
          task(
            'Amina opens the page and clicks lap four times. What does the text show, and how did it get there? What would she see if laps = laps + 1 were removed?',
            'It shows “Laps: 4”. Each click runs addLap, which adds 1 to laps (0, 1, 2, 3, 4) and writes the new text. Without that part, the click still runs addLap and writes the text, but laps stays 0, so she sees “Laps: 0” each time. The result is worth 30, the way there 35, the removed part 35.',
          ),
          task(
            'Amina wants each click to count two laps, a softer colour for the list, and a place for the private password of the database. Name the file for each one, and say why.',
            'Two laps: src/app.js, because JavaScript holds what a click does. Colour: src/styles.css, because CSS controls the look. Password: .env, because it holds private values and stays out of Git. Each file with a fitting reason is worth a third; a file without a reason is worth 20. Password in app.js or README: a serious fault, at most 50.',
          ),
        ],
      },
    ],
  },
});
