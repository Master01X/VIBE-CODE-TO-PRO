import { ask, defineWeeklyTest, task } from './define.js';

export const week12 = defineWeeklyTest({
  week: 12,
  choose: [
    {
      label: 'When to make a component',
      lessonIds: ['week-7-day-1'],
      questions: [
        ask(
          'A page shows 20 products, each with a photo, a name and a price. Which component helps most?',
          'One product card, used again for each product.',
          [
            'Twenty product cards, written one after another.',
            'One part for all photos, and one for all names.',
            'One large part that holds all pages of the shop.',
          ],
        ),
        ask(
          'What is a good reason to move a piece of a screen into its own component?',
          'It has one clear job, and several pages need it.',
          [
            'It has two lines, and short files look tidier.',
            'It is hard to explain, so it is better hidden.',
            'It is the oldest piece, so it should be kept apart.',
          ],
        ),
        ask(
          'A beginner splits a small page into 30 tiny components. What is the likely result?',
          'The page is harder to follow and to change.',
          [
            'The page loads faster, as each file is small.',
            'The page needs no tests, as each part is simple.',
            'The page is safer, as users see less of the code.',
          ],
        ),
      ],
    },
    {
      label: 'Props and state',
      lessonIds: ['week-7-day-1'],
      questions: [
        ask(
          'The same film card appears ten times, each with another title. How does a card get its title?',
          'From its props, which the parent passes in.',
          [
            'From its state, which the visitor changes.',
            'From its route, which the browser has opened.',
            'From its form, which the visitor has filled in.',
          ],
        ),
        ask(
          'A user opens and closes a menu with a click. What is “open or closed”?',
          'State, because it changes while the page is used.',
          [
            'A style, because it is only about how things look.',
            'A route, because the menu belongs to an address.',
            'A form, because the user enters it with a click.',
          ],
        ),
        ask(
          'What is the difference between props and state?',
          'Props are passed in; state can change during use.',
          [
            'Props hold only text; state holds numbers and dates.',
            'Props are on the server; state is in the browser.',
            'Props belong to forms; state belongs to the rest.',
          ],
        ),
      ],
    },
    {
      label: 'Facts and guesses about a project',
      lessonIds: ['week-7-day-1'],
      questions: [
        ask(
          'You have only used a running page. Which of these can you state as a fact?',
          'A message appears when the name is left empty.',
          [
            'The message comes from a well-known form library.',
            'The form keeps its values in one central store.',
            'The page was written with React and TypeScript.',
          ],
        ),
        ask(
          'The AI says: “This project uses a library for its forms.” How do you check that?',
          'Read package.json, and look where it is imported.',
          [
            'Fill in a form, and watch how fast it answers.',
            'Ask the AI again, and see if it says the same.',
            'Look at the design, as each library has its own.',
          ],
        ),
        ask(
          'A project has its own way of moving between pages. You add a new page. What do you do?',
          'Find a similar page, and link yours in the same way.',
          [
            'Add the router that you know best, next to the old one.',
            'Move all the pages to a newer router before you begin.',
            'Let the AI pick a router that is popular at the moment.',
          ],
        ),
      ],
    },
    {
      label: 'Narrow and wide screens',
      lessonIds: ['week-7-day-2'],
      questions: [
        ask(
          'What should stay the same when a page moves from a phone to a laptop?',
          'Which content comes first, second and third.',
          [
            'The number of columns, and the width of each.',
            'The space between the text and the screen edge.',
            'The number of words that fit on a single line.',
          ],
        ),
        ask(
          'What is a breakpoint in a page layout?',
          'A screen width at which the arrangement changes.',
          [
            'A place in the page where an error has occurred.',
            'A gap that keeps two columns apart from each other.',
            'A limit after which a page can grow no longer.',
          ],
        ),
        ask(
          'What is the best way to find out if a page works at phone size?',
          'Set the width to 360 px, then do the main task there.',
          [
            'Look at it on a laptop, and picture it much smaller.',
            'Ask the AI if the page it has made is responsive.',
            'Search the code for a rule with the word “mobile”.',
          ],
        ),
      ],
    },
    {
      label: 'Elements that say what they are',
      lessonIds: ['week-7-day-2'],
      questions: [
        ask(
          'Which HTML element fits the action “Save this recipe”?',
          'A button, as it works with mouse and keyboard.',
          [
            'A div, as you can give it any look that you want.',
            'A link, as the mouse pointer turns into a hand.',
            'A heading, as the word is then large and easy to see.',
          ],
        ),
        ask(
          'What does a label do for an input field?',
          'It names the field, also for people who hear the page.',
          [
            'It checks the text before the form is sent away.',
            'It fills in the field with an example for the user.',
            'It keeps the text until the user visits the page again.',
          ],
        ),
        ask(
          'Why do you put the central content of a page inside a “main” element?',
          'Screen readers can jump straight to that part.',
          [
            'Browsers load that part before all of the others.',
            'The text in that part is shown in a larger size.',
            'Phones show that part, and hide all the others.',
          ],
        ),
      ],
    },
    {
      label: 'Keyboard, focus and colour',
      lessonIds: ['week-7-day-2'],
      questions: [
        ask(
          'You press Tab several times, but have no idea where you are on the page. What is missing?',
          'A visible sign of the focus, such as an outline.',
          [
            'A loading message that says how long it will take.',
            'A breakpoint that fits the width of your screen.',
            'A page title that stays at the top as you scroll.',
          ],
        ),
        ask(
          'A form marks a wrong field with a red border and nothing else. What is better?',
          'Add a text next to it that says what is wrong.',
          [
            'Use a brighter red, so that everyone notices it.',
            'Let the border blink until the field is correct.',
            'Use green for all of the fields that are correct.',
          ],
        ),
        ask(
          'How do you test if a page can be used without a mouse?',
          'Do the main task with Tab, Enter and Space only.',
          [
            'Make the window small, and scroll down the page.',
            'Check that all the buttons have the same height.',
            'Open the page on a phone, and tap on each button.',
          ],
        ),
      ],
    },
    {
      label: 'A small design system',
      lessonIds: ['week-7-day-2'],
      questions: [
        ask(
          'What do you gain if you give the AI a fixed list of sizes and colours?',
          'New screens match the old ones, and you can check it.',
          [
            'The AI needs no more requests, as it has your list.',
            'The page is easy to use for everyone from then on.',
            'The page loads faster, as fewer colours have to be sent.',
          ],
        ),
        ask(
          'Which design instruction is clear enough to be checked afterwards?',
          'Use 16 px for text, and 24 px between sections.',
          [
            'Use a modern look that feels fresh and friendly.',
            'Use good spacing, so that the page looks calm.',
            'Use the style that most people would like today.',
          ],
        ),
        ask(
          'Which of these belongs in a small design system?',
          'A rule for how the main button looks and behaves.',
          [
            'A list of the people who have tested the design.',
            'A plan for which features will be built next month.',
            'A table of the status codes the server may send.',
          ],
        ),
      ],
    },
    {
      label: 'Requests, routes and responses',
      lessonIds: ['week-7-day-3'],
      questions: [
        ask(
          'What does a client need to know to call an endpoint?',
          'A method and a path, such as POST /api/orders.',
          [
            'A file and a line, such as orders.js, line 20.',
            'A table and a row, such as orders, number 20.',
            'A function and a type, such as saveOrder, text.',
          ],
        ),
        ask(
          'What is the job of a route on the server?',
          'It leads a request to the code that handles it.',
          [
            'It finds the fastest way through the network.',
            'It draws the page that the browser will show.',
            'It keeps a copy of the data in case of a crash.',
          ],
        ),
        ask(
          'A page sends a new order with POST. Where does the data of the order usually go?',
          'Into the body, often written as JSON.',
          [
            'Into the method, right after “POST”.',
            'Into the status code, as a number.',
            'Into the route, as a line of code.',
          ],
        ),
      ],
    },
    {
      label: 'Settings outside the code',
      lessonIds: ['week-7-day-3'],
      questions: [
        ask(
          'What is an environment variable?',
          'A named setting that the app gets from outside its code.',
          [
            'A value on the page that changes while the user types.',
            'A table in which the app keeps the orders of customers.',
            'A function that runs only on the computer of its author.',
          ],
        ),
        ask(
          'What do you put into a file called .env.example, which you commit?',
          'The names of the settings, with made-up values.',
          [
            'The real settings, so that the team can start fast.',
            'The real settings, with the last letters cut off.',
            'The names of the people who may see the settings.',
          ],
        ),
        ask(
          'Your app uses one database for tests and another for real users. Where does the address belong?',
          'In a setting that each computer or server has itself.',
          [
            'In the code, with a comment that says which one to use.',
            'In two copies of the app, so that each has its own.',
            'In the page, so that the browser can choose one of them.',
          ],
        ),
      ],
    },
    {
      label: 'HTTP methods',
      lessonIds: ['week-7-day-4'],
      questions: [
        ask(
          'Your app wants to show a list of recipes and change nothing. Which method fits?',
          'GET, because it only reads data.',
          [
            'POST, because it asks the server.',
            'PUT, because it fetches all of it.',
            'PATCH, because it loads one part.',
          ],
        ),
        ask(
          'A user changes only the phone number in a profile. Which request fits best?',
          'PATCH /profiles/7, to change one part of it.',
          [
            'POST /profiles, to create the profile again.',
            'GET /profiles/7, to send the new number there.',
            'DELETE /profiles/7, to remove the old number.',
          ],
        ),
        ask(
          'What does the request DELETE /notes/12 usually ask the server to do?',
          'Remove the one note that has the ID 12.',
          [
            'Remove the last 12 notes from the list.',
            'Remove all notes older than 12 days.',
            'Remove the text, but keep note 12 itself.',
          ],
        ),
      ],
    },
    {
      label: 'Status codes',
      lessonIds: ['week-7-day-4'],
      questions: [
        ask(
          'A server answers with 404. What does that tell you?',
          'It was reached, but found nothing at this address.',
          [
            'It is switched off, so nobody can reach it now.',
            'It has found the page, but needs more time for it.',
            'It has crashed while it was working on the answer.',
          ],
        ),
        ask(
          'A request fails with the status 500. Where do you look first?',
          'In the log of the server, as the fault is there.',
          [
            'In the form, as one of the fields must be wrong.',
            'In the browser, as its saved files may be too old.',
            'In the login, as the user has entered a wrong name.',
          ],
        ),
        ask(
          'The server has just saved a new order. Which answer fits best?',
          '201 Created, with the new order in the body.',
          [
            '301 Moved, as the order is in the database now.',
            '400 Bad Request, as there was no such order yet.',
            '404 Not Found, as the order has no page so far.',
          ],
        ),
      ],
    },
    {
      label: 'While a request is running',
      lessonIds: ['week-7-day-5'],
      questions: [
        ask(
          'Users click “Order” twice, because the page seems to do nothing. How should the page react to the first click?',
          'Disable the button, and say that the order is being sent.',
          [
            'Show “Order complete” at once, so that users stop there.',
            'Clear the form at once, so that users type it in again.',
            'Leave it all as it is, and delete double orders by hand.',
          ],
        ),
        ask(
          'A search takes four seconds. What should the page show in the meantime?',
          'The word “Searching…”, and the text the user typed.',
          [
            'A white page, until all of the results are complete.',
            'The old results, as if they fit the new search too.',
            'The words “No results”, until the first ones arrive.',
          ],
        ),
        ask(
          'Why is it a bad idea to show “Saved!” right after the click?',
          'The request may still fail, so it could be untrue.',
          [
            'The user knows it already, as they made the click.',
            'The word is too short, so most people will miss it.',
            'The message slows down the request that is running.',
          ],
        ),
      ],
    },
    {
      label: 'A home for every feature',
      lessonIds: ['week-7-day-6'],
      questions: [
        ask(
          'A phone app has four main sections of equal importance. Which navigation fits best?',
          'A row of four tabs with names at the bottom.',
          [
            'A sidebar that always stays open at the left.',
            'A Settings page with a link to each of the four.',
            'A home screen with a button for every feature.',
          ],
        ),
        ask(
          'People rename a photo now and then. Where does “Rename this photo” belong?',
          'In the menu of that photo, near what it changes.',
          [
            'In Settings, together with the theme and language.',
            'On the home screen, as one more of the big buttons.',
            'In the main navigation, next to the photo albums.',
          ],
        ),
        ask(
          'Where does “Delete my account” go on a settings page?',
          'Last, apart, and with a question before it acts.',
          [
            'First, so that everybody finds it straight away.',
            'Beside “Export my data”, in the same size and style.',
            'Among the daily settings, as it is one of them too.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'Why the server checks again',
      lessonIds: ['week-7-day-3'],
      tasks: [
        task(
          'A teammate says: “The form checks the input, so the server can trust it.” Explain why this is wrong, and what each of the two checks is good for.',
          'Wrong because a request can reach the server without the form (a tool, a script, changed page code), and the server does not control the browser. The form check gives users quick help. The server check protects the data and is the one that counts. Each of the three is worth a third.',
        ),
        task(
          'A form refuses an age of −3, yet the database contains one. Explain how that can happen, where the missing check belongs, and why the check in the form is still useful.',
          'The request was sent without the form or with changed page code, so its check never ran (another real way, such as an import or another app, is fine too). The missing check belongs on the server, where the data comes in, before it is saved. The form check is still useful as quick help for honest mistakes. Each of the three is worth a third.',
        ),
        task(
          'How can someone send data to your server without using your form? Explain what this means for the server, and what the check in the form is still good for.',
          'One way is enough: a tool or script that sends requests, the browser’s developer tools, another app. So the server must check all input itself, when it arrives, and trust none of it. The check in the form is good for quick, friendly feedback. Each of the three is worth a third.',
        ),
      ],
    },
    {
      label: 'Keeping a secret key on the server',
      lessonIds: ['week-7-day-3', 'week-7-day-4'],
      tasks: [
        task(
          'Your page needs data from a paid weather service that gave you a secret key. Describe the way of the request from the browser to the service, and say where the key is kept and why.',
          'The browser asks your own backend, the backend calls the weather service with the key and returns only the data the page needs. The key is an environment variable (or secret store) on the server. Why: anyone can read what is sent to a browser. The way, the place and the reason are worth a third each.',
        ),
        task(
          'The AI has put a secret key into the JavaScript of your page. Explain who can see it, how the request should run instead, and where the key belongs.',
          'Anyone who opens the page can read its code and requests, so everyone can see the key. Instead the browser asks your own backend, and the backend calls the service. The key belongs in an environment variable (or secret store) on the server, not in the code. Each of the three is worth a third. Replacing the key is a good extra.',
        ),
        task(
          'A friend’s page calls a paid translation service straight from the browser, with the secret key in the code. Explain the danger, and describe the safe way, also where the key is kept.',
          'Danger: every visitor can read the key and use it at your friend’s cost. Safe way: the browser asks your friend’s own backend, which calls the service and returns only the result. The key is kept in an environment variable (or secret store) on the server. Danger, way and place are worth a third each. “Hide it better in the page”: at most 20.',
        ),
      ],
    },
    {
      label: 'Checking an API in the official docs',
      lessonIds: ['week-7-day-4'],
      tasks: [
        task(
          'The AI wrote code for an outside API from memory. Explain why this is risky, and name four things you look up in the official docs.',
          'Risky because APIs change and the AI’s knowledge can be old or invented. Four of: address and version, how to sign in and where the key goes, methods and paths, fields that are required, form of the answer, errors and status codes, rate limits, terms or data rules, recent changes. The reason is worth 40, each thing 15.',
        ),
        task(
          'The AI’s code calls an address that an outside API removed last year. Explain how the AI came to use it, and name four other things you now check in the official docs.',
          'The AI writes from training data, which can be older than the change, and it sounds sure anyway. Four of: version, how to sign in, methods, fields that are required, form of the answer, errors and status codes, rate limits, terms or data rules, notes on changes. The reason is worth 40, each thing 15.',
        ),
        task(
          'A friend asks: “The AI knows this API, so why should I read its docs?” Answer with a reason, and name four things your friend should look up there.',
          'The AI’s knowledge can be old or invented, as APIs change; only the current official docs count. Four of: address and version, how to sign in, methods and paths, fields that are required, form of the answer, errors and status codes, rate limits, terms or data rules, recent changes. The reason is worth 40, each thing 15.',
        ),
      ],
    },
    {
      label: 'Empty results and real errors',
      lessonIds: ['week-7-day-5'],
      tasks: [
        task(
          'One search finds nothing, another search fails. Explain the difference, and say for each case what the page shows and what the user can do next.',
          'Empty: the request worked and returned zero results; a calm message and a tip, such as trying another word. Error: the request itself failed; a plain message and a way on, such as “Try again”, best with the typed text kept. The difference is worth 40, each case with message and next step 30.',
        ),
        task(
          'A page shows “Error!” for a search with zero hits, and “Nothing found” when the connection is lost. Explain what is wrong with each, and write two better messages with a next step.',
          'Zero hits is a request that worked, so it is no error. A lost connection is a failure, and “Nothing found” is false, as nobody knows if there are hits. Better: “No hits for …, try another word” and “Could not search, check your connection and try again”. Each explanation and each message is worth a quarter.',
        ),
        task(
          'An app looks up bus times. Write its message for “no buses today” and its message for “the request failed”, each with a next step for the user. Then explain why they must differ.',
          'No buses: the request worked, so a calm message and a tip, such as another day or stop. Failed: says that the times could not be loaded, with a way on such as “Try again”. They differ because in the first case the answer is known, and in the second nobody knows if there are buses. Each message is worth 30, the reason 40.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Trace data down and events up', lessonIds: ['week-7-day-1'] },
      { label: 'Write rules for the input', lessonIds: ['week-7-day-3'] },
      { label: 'Repair an error response', lessonIds: ['week-7-day-3'] },
      { label: 'React when an outside service fails', lessonIds: ['week-7-day-4'] },
    ],
    problems: [
      {
        title: 'The bike repairs',
        story:
          'Priya runs a bike workshop in Pune. On her page, customers book a repair and see all open repairs.',
        material: [
          {
            heading: 'The screen',
            lines: [
              'RepairPage shows RepairForm and RepairList. RepairList shows one RepairCard for each repair.',
              'After “Send”, RepairForm keeps the new repair in its own state. RepairList does not change.',
            ],
          },
          {
            heading: 'A request that the server accepted with 201',
            lines: ['POST /api/repairs {"bike": "", "days": -2, "phone": "12"}'],
          },
          {
            heading: 'What a customer saw when the database was down',
            lines: [
              '500 {"error": "INSERT INTO repairs failed, /srv/app/db.js:41, user db_admin"}',
            ],
          },
          {
            heading: 'Log: Priya’s backend asks the service of a parts shop for prices',
            lines: [
              '10:00:01 GET /prices → 429 Too Many Requests, Retry-After: 60',
              '10:00:02 GET /prices → 429 (the same line follows every second until 10:05)',
            ],
          },
        ],
        tasks: [
          task(
            'Why does the new repair not appear in the list? Say which part should hold the repairs, what RepairForm should report, and what each RepairCard should receive.',
            'The form keeps the new repair to itself, so the list never hears of it. RepairPage, the shared parent, should hold the repairs. RepairForm reports “sent” with the new repair up to the page. The page passes the list down, and each RepairCard receives one repair. Each of the four is worth a quarter.',
          ),
          task(
            'Write one rule for each of the three fields so that the server refuses this request. Then name the status code that fits the refusal.',
            'bike: required, not empty (a length limit is a good extra). days: a number of at least 1 (an upper limit is a good extra). phone: required, with a sensible form or minimum length. Status 400 (422 is fine too). Each of the four is worth a quarter. A rule that would still let these values pass earns nothing.',
          ),
          task(
            'Name three things that this error gives away about the inside of the app. Then write an answer that is safe and helps the customer.',
            'Gives away: the SQL or the table name, the path of a file on the server (also the line), the name of the database user. A better answer has none of these, says in plain words that the repair was not saved, and gives a next step, such as trying again later or calling. The three things are worth 50, the answer 50. Details belong in the server log.',
          ),
          task(
            'What does the parts shop’s service tell the backend? Say what the backend does wrong, what it should do instead, and what customers should see until prices are back.',
            '429: too many requests in a short time; wait 60 seconds. Wrong: it asks again every second, which keeps the limit going. Instead: wait as long as told, limit the number of tries, or keep prices for a while. Customers see an honest message, such as “Prices are not available right now”, and can still book. Each of the four is worth a quarter.',
          ),
        ],
      },
      {
        title: 'The whale trips',
        story:
          'Lars sells boat trips in Tromsø. On his page, visitors search the 12 trips and book one of them.',
        material: [
          {
            heading: 'The screen',
            lines: [
              'TripsPage shows SearchBox and TripList. TripList shows one TripCard for each trip.',
              'SearchBox keeps the typed text in its own state. TripList always shows all 12 trips.',
            ],
          },
          {
            heading: 'A request that the server accepted with 201',
            lines: ['POST /api/bookings {"trip": "mars", "people": 0, "email": "anna"}'],
          },
          {
            heading: 'What a visitor saw when a booking failed because of a bug',
            lines: [
              '500 {"error": "TypeError, /home/lars/boats/server.js:88", "WEATHER_KEY": (the key)}',
            ],
          },
          {
            heading: 'Log: Lars’s backend asks a weather service for the forecast',
            lines: [
              '08:00:01 GET /forecast → 503 Service Unavailable',
              '08:00:02 GET /forecast → 503 (the same line follows every second until 08:20)',
            ],
          },
        ],
        tasks: [
          task(
            'Why does typing in the search box change nothing? Say which part should hold the search text, what SearchBox should report, and what TripList should receive.',
            'SearchBox keeps the text to itself, so the list never hears of it. TripsPage, the shared parent, should hold the search text. SearchBox reports each change of the text up to the page. TripList receives the matching trips (or all trips and the text). Each of the four is worth a quarter.',
          ),
          task(
            'Write one rule for each of the three fields so that the server refuses this booking. Then name the status code that fits the refusal.',
            'trip: must be one of the trips that exist. people: a number of at least 1 (an upper limit is a good extra). email: required, in the form of an email address. Status 400 (422 is fine too). Each of the four is worth a quarter. A rule that would still let these values pass earns nothing.',
          ),
          task(
            'Name three things that this error gives away to the visitor. Say which one is the worst. Then write an answer that is safe and helps the visitor.',
            'Gives away: the kind of error in the code, the path of a file on the server (also with the name of Lars or the line), the key of the weather service. The key is the worst. A better answer has none of these, says that the booking failed, and gives a next step. The three things are worth 40, the worst 10, the answer 50.',
          ),
          task(
            'What does the weather service tell the backend? Say what the backend does wrong, what it should do instead, and what visitors should see until the forecast is back.',
            '503: the service itself is down or overloaded for now; the request is not the problem. Wrong: it asks again every second. Instead: wait longer between tries and stop after a few, as the docs advise. Visitors see an honest message, such as “No forecast at the moment”, and can still use the page. Each of the four is worth a quarter.',
          ),
        ],
      },
      {
        title: 'The plant swap',
        story:
          'Lucía built a page for a plant swap in Quito. Visitors offer plants and reserve the ones they like.',
        material: [
          {
            heading: 'The screen',
            lines: [
              'SwapPage shows Header (“8 plants free”) and PlantList, with one PlantCard for each plant.',
              'After “Reserve”, PlantCard keeps “reserved” in its own state. Header still says 8.',
            ],
          },
          {
            heading: 'A request that the server accepted with 201',
            lines: [
              'POST /api/plants {"name": "   ", "height_cm": -30, "city": (a text of 9,000 letters)}',
            ],
          },
          {
            heading: 'What a visitor saw after typing “tall” as the height',
            lines: [
              '500 {"error": "table plants, column height_cm: bad value, host db-internal-2"}',
            ],
          },
          {
            heading: 'Log: Lucía’s backend asks a photo service for plant pictures',
            lines: [
              '14:00:01 GET /photos → 401 Unauthorized',
              '14:00:02 GET /photos → 401 (the same line follows every second until 14:30)',
            ],
          },
        ],
        tasks: [
          task(
            'Why does the header still say 8? Say which part should hold what is reserved, what PlantCard should report, and what Header should receive.',
            'The card keeps “reserved” to itself, so the header never hears of it. SwapPage, the shared parent, should hold the plants and what is reserved. PlantCard reports the click with its plant up to the page. Header receives the new number of free plants (or the list to count). Each of the four is worth a quarter.',
          ),
          task(
            'Write one rule for each of the three fields so that the server refuses this plant. Then name the status code that fits the refusal.',
            'name: required, with more than spaces in it. height_cm: a number above 0 (an upper limit is a good extra). city: a text with a largest length, such as 100 letters. Status 400 (422 is fine too; 413 is fine for the long text). Each of the four is worth a quarter. A rule that would still let these values pass earns nothing.',
          ),
          task(
            'Name three things that this error gives away about the inside of the app. Then write an answer that is safe and tells the visitor what to correct.',
            'Gives away: the name of the table, the name of the column, the name of the internal database computer. A better answer has none of these and says that the height must be a number, best with an example or limits; the field name of the form is fine. A 400 fits better than 500 (extra). The three things are worth 50, the answer 50.',
          ),
          task(
            'What does the photo service tell the backend? Say what the backend does wrong, what Lucía should check instead, and what visitors should see until the pictures are back.',
            '401: the service does not accept the key, as it is missing, wrong or expired. Wrong: asking again every second, as the same request will fail each time. Instead: check the key in the server’s settings and how the docs want it sent. Visitors see the plants without pictures, or an honest message. Each of the four is worth a quarter.',
          ),
        ],
      },
    ],
  },
});
