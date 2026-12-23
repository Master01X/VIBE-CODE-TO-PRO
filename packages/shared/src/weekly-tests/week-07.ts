import { ask, defineWeeklyTest, task } from './define.js';

export const week7 = defineWeeklyTest({
  week: 7,
  choose: [
    {
      label: 'Telling the parts of a spec apart',
      lessonIds: ['week-4-day-1'],
      questions: [
        ask(
          '“Dog owners forget which vaccine is due, because the papers are in many places.” Which part of a spec is this?',
          'The user problem: what is hard for people today.',
          [
            'The core feature: what the first version must do.',
            'The scope: what this version has and leaves out.',
            'The success criterion: a sign that the app works.',
          ],
        ),
        ask(
          '“It has to run on the old tablets that the museum already owns.” Which part of a spec is this?',
          'A constraint: a limit that the project must respect.',
          [
            'A user problem: something that is hard for visitors.',
            'A success criterion: a sign that the version works.',
            'A core feature: the main thing that version 1 does.',
          ],
        ),
        ask(
          '“Visitors can see which tennis court is free right now.” Which part of a spec is this?',
          'The core feature: the main thing that version 1 does.',
          [
            'The user problem: the trouble that people have today.',
            'The target audience: the people that it is made for.',
            'The constraint: a limit that the project must respect.',
          ],
        ),
      ],
    },
    {
      label: 'Facts and guesses in a spec',
      lessonIds: ['week-4-day-1'],
      questions: [
        ask(
          'You believe that parents prefer a message to a phone call, but you have asked nobody. How do you write this in your spec?',
          'As an assumption, until you have asked some parents.',
          [
            'As a fact, because most people would surely agree.',
            'As a constraint, because it limits how the app works.',
            'As a success criterion, because parents will be happy.',
          ],
        ),
        ask(
          'Which of these is evidence for a spec about a shared laundry room?',
          'Five of the nine tenants said they often find it full.',
          [
            'Tenants would surely love to book a time on their phones.',
            'Most people in shared houses have trouble with laundry.',
            'A booking app will stop the arguments between tenants.',
          ],
        ),
        ask(
          'An AI adds “70% of cyclists want this feature” to your spec and names no source. What do you do?',
          'Mark it as a guess until you find where it comes from.',
          [
            'Keep it as a fact, as such a number comes from a study.',
            'Change it to “most cyclists”, and keep that as a fact.',
            'Ask the AI if it is sure, and keep it if it says yes.',
          ],
        ),
      ],
    },
    {
      label: 'Success you can measure',
      lessonIds: ['week-4-day-1'],
      questions: [
        ask(
          'Which success criterion can you really check for a parking app?',
          'Four of five testers find a free space within a minute.',
          [
            'Drivers feel that the search for a space is much easier.',
            'The app is fast, modern and pleasant for every driver.',
            'The app makes parking in the city less of a problem.',
          ],
        ),
        ask(
          '“The form should be quick to fill in.” How do you make this measurable?',
          'Name a time limit, and how many testers must meet it.',
          [
            'Write “very quick”, so that the goal sounds more serious.',
            'Add a progress bar, so that the form feels quicker.',
            'Ask the builder to promise that the form will be quick.',
          ],
        ),
        ask(
          'Why is “users will love it” weak as a success criterion?',
          'It leaves open what you should count or watch.',
          [
            'It promises too little, so the team stops early.',
            'It speaks of users, but criteria are about code.',
            'It is too short, as a criterion needs a paragraph.',
          ],
        ),
      ],
    },
    {
      label: 'What a PRD is for',
      lessonIds: ['week-4-day-2'],
      questions: [
        ask(
          'What does a one-page PRD give a team?',
          'Shared decisions on what to build, for whom and why.',
          [
            'A schedule for each day that shows who writes which code.',
            'Proof that people will use the product once it is out.',
            'A full list of the files and functions that are needed.',
          ],
        ),
        ask(
          'You learn that your app is used mostly by teachers. The PRD names pupils as the main users. What happens to the PRD?',
          'Update it, as it should show what you decide now.',
          [
            'Leave it, as a PRD is fixed once the team has read it.',
            'Delete it, as one wrong point makes the rest useless.',
            'Keep it, and tell only the developers about the change.',
          ],
        ),
        ask(
          'Which sentence belongs in a PRD for a recipe app?',
          'Home cooks can save a recipe and find it again later.',
          [
            'The save button calls a function named storeRecipe.',
            'On Tuesday, Ben writes the database code for recipes.',
            'The recipe table gets a text column of 200 characters.',
          ],
        ),
      ],
    },
    {
      label: 'Keeping the scope under control',
      lessonIds: ['week-4-day-2'],
      questions: [
        ask(
          'Halfway through, a colleague asks for “just one small extra”. What do you do first?',
          'Compare it with the goal, then decide on it openly.',
          [
            'Add it quietly, as small extras take almost no time.',
            'Add it at once, and move the date without a word.',
            'Refuse it, as a plan must stay the same to the end.',
          ],
        ),
        ask(
          'Why does a PRD list things that will be left out?',
          'So that everyone sees the limit and notices extras.',
          [
            'So that the AI can add them if there is time left.',
            'So that users can vote on what should be built first.',
            'So that the page looks complete to those who pay.',
          ],
        ),
        ask(
          'The goal of an app: neighbours can borrow tools from each other. Which item is a nice-to-have?',
          'Colour labels for the different kinds of tools',
          [
            'A list that shows which tools are free to borrow',
            'A way to ask the owner for a tool on a certain day',
            'A record of who has a tool and when it is due back',
          ],
        ),
      ],
    },
    {
      label: 'User need or developer task',
      lessonIds: ['week-4-day-3'],
      questions: [
        ask(
          'Which sentence describes the need of a user?',
          'A patient wants to move a visit without calling.',
          [
            'Build a calendar component for the visits page.',
            'Store all the visits in a table with a date field.',
            'Add an endpoint that changes the time of a visit.',
          ],
        ),
        ask(
          '“As a user, I want an index on the orders table.” What is wrong with this story?',
          'It names a technical job, and no gain for a person.',
          [
            'It is too short, as a story needs a full paragraph.',
            'It leaves out which database the team wants to use.',
            'It should name the developer who will do the work.',
          ],
        ),
        ask(
          'How do you turn the task “Add a search box” into a user story?',
          'Say who is looking for what, and how it helps them.',
          [
            'Say which file the box goes in, and who builds it.',
            'Say how large the box is, and which colour it has.',
            'Say how many days it takes, and when it will be done.',
          ],
        ),
      ],
    },
    {
      label: 'Happy path and other paths',
      lessonIds: ['week-4-day-3'],
      questions: [
        ask('What is the happy path of a flow?', 'The route on which every step goes as planned', [
          'The route that most of the testers say they enjoy',
          'The route with the fewest screens and clicks',
          'The route that shows a message after an error',
        ]),
        ask(
          'A flow says: “The user picks a seat. The user pays. The user leaves.” What does this flow lack most?',
          'What the system shows and does after each step',
          [
            'What the buttons look like on each of the screens',
            'Which language the ticket shop will be written in',
            'How many people will buy a ticket in the first week',
          ],
        ),
        ask(
          'Which step belongs to an error path in a flow for sending a parcel?',
          'The postcode is missing, so the form asks for it.',
          [
            'The address is complete, so the app shows the price.',
            'The payment goes through, so the app shows a label.',
            'The parcel is on its way, so the list shows its place.',
          ],
        ),
      ],
    },
    {
      label: 'What an MVP is',
      lessonIds: ['week-4-day-4'],
      questions: [
        ask(
          'What makes a small first version a good MVP?',
          'People can try the main idea, and you learn from it.',
          [
            'It has fewer features than any other app of its kind.',
            'It is built in a hurry, and errors are fixed later.',
            'It shows a small piece of every idea that is on the list.',
          ],
        ),
        ask(
          'The MVP of a quiz app crashes every few minutes, and the testers give up. What is the problem?',
          'You learn about the crashes and little about the idea.',
          [
            'The testers expected too much, as an MVP should be poor.',
            'The MVP has too few features to keep testers interested.',
            'The idea has failed, as people stopped using the app.',
          ],
        ),
        ask(
          'Your MVP test goes well: the testers use the main function again and again. What do you know now?',
          'One belief has support, so you can plan the next step.',
          [
            'The product is finished, so only the design is left.',
            'The product will earn money, as people come back to it.',
            'All the ideas on the old list are now worth building.',
          ],
        ),
      ],
    },
    {
      label: 'Entity, field or record',
      lessonIds: ['week-4-day-5'],
      questions: [
        ask(
          'An app for a football club stores players. What is the shirt number in this data model?',
          'A field: one detail that is kept about each player',
          [
            'An entity: a kind of thing that the app keeps track of',
            'A record: one player with all the details about them',
            'A relationship: the link between a player and a team',
          ],
        ),
        ask(
          'A clinic app keeps track of visits. What is “the visit of 3 May at 10:00 with Dr Lim” in the data model?',
          'A record: one actual example of a visit',
          [
            'An entity: the general type called visit',
            'A field: one detail stored for each visit',
            'An ID: the value that names just one visit',
          ],
        ),
        ask(
          'Which of these should be an entity in an app for a music school?',
          'Lesson: the school gives many, each with its details',
          [
            'Start time: every lesson begins at some point in the day',
            'First name: every pupil in the school has one of these',
            'Price: every lesson costs a certain amount of money',
          ],
        ),
      ],
    },
    {
      label: 'Storing only the data you need',
      lessonIds: ['week-4-day-5'],
      questions: [
        ask(
          'An app tells a walking club when and where the next walk starts, and how long it takes. Which field should you leave out?',
          'The home address of a member',
          [
            'The place where the walk starts',
            'The length of the walk in hours',
            'The date and time of the walk',
          ],
        ),
        ask(
          '“Let’s store the birthday of each user, we may need it one day.” What is the best answer?',
          'Leave it out until a feature really needs it.',
          [
            'Store it now, as it is hard to ask people later.',
            'Store it now, but hide it on all of the screens.',
            'Store it now, as a birthday is harmless to keep.',
          ],
        ),
        ask(
          'You need sample rows to show a colleague your table sketch. Which data do you use?',
          'Invented names and numbers that belong to nobody',
          [
            'Real customers, but only three or four of them',
            'Real customers, with the last names cut short',
            'Your own friends, as they will surely be fine with it',
          ],
        ),
      ],
    },
    {
      label: 'Architecture or stack',
      lessonIds: ['week-4-day-6'],
      questions: [
        ask(
          'Which question is about the stack rather than the architecture?',
          'Which framework do we use for the web pages?',
          [
            'Which part is responsible for saving an order?',
            'How does an order get from the form to storage?',
            'Which part checks that an order is complete?',
          ],
        ),
        ask(
          'Two teams both plan a web page, a backend and a database. One uses Python, the other Java. What do they share?',
          'The architecture: the main parts and their roles',
          [
            'The stack: the tools chosen for each of the parts',
            'The code: both languages lead to the same program',
            'Nothing: a different language changes every part',
          ],
        ),
        ask(
          'What do you do when you choose a stack?',
          'You pick the tools to build each part with.',
          [
            'You decide which parts the system should have.',
            'You draw how the data moves between the parts.',
            'You list the screens that the users will see.',
          ],
        ),
      ],
    },
    {
      label: 'Why “boring” tools are often a good start',
      lessonIds: ['week-4-day-6'],
      questions: [
        ask(
          'Why do experienced developers often prefer “boring” tools?',
          'Their limits are known, and help is easy to find.',
          [
            'They are old, and old tools have no security problems.',
            'They are simple, and so they never need an update.',
            'They are the best choice for every kind of project.',
          ],
        ),
        ask(
          'Which tool is “boring” in the good sense?',
          'One that many projects use and that has clear docs',
          [
            'One that few people use, so attackers leave it alone',
            'One that came out last month and is praised everywhere',
            'One that got its last update eight years ago, but runs',
          ],
        ),
        ask(
          'When is a newer, less common tool a good choice?',
          'When it meets a real need that the common ones miss',
          [
            'When many people on social media are talking about it',
            'When the team wants its first project to look modern',
            'When the AI puts it at the top of its list of tools',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'The three parts of a user story',
      lessonIds: ['week-4-day-3'],
      tasks: [
        task(
          'Name the three parts of a user story, and say what each one tells you. Then write one story of your own.',
          'User or persona: who needs it. Capability: what they want to be able to do. Benefit: why it matters to them. Other words with the same meaning count. Each part with its meaning is worth 20, a story that has all three parts 40. A story about a technical job: at most 70.',
        ),
        task(
          'A learner writes: “As a user, I want a button.” Say what is weak in each of the three parts of this story, then write a better one.',
          'Who: “a user” is too broad, a specific kind of person is needed. What: a button is a piece of the screen, not something the person wants to be able to do. Why: the benefit is missing. Each part is worth 20, a better story with all three parts 40.',
        ),
        task(
          'Write one user story for an app that you know. Then name its three parts, and say what a reader would miss if each part were left out.',
          'A story with a specific person, something they want to do, and a benefit. Without the person you do not know who it is for; without the capability you do not know what to build; without the benefit you do not know why it matters. The story is worth 40, each part with what is lost 20.',
        ),
      ],
    },
    {
      label: 'Four things to settle before features',
      lessonIds: ['week-4-day-4'],
      tasks: [
        task(
          'Name the four things you settle before you choose the features of an MVP. Say in a few words why each one matters.',
          'Core user (who it is for), core problem (what is hard for them), key assumption (the belief that must be true), and a learning or success criterion you can observe (how you will know). Other words with the same meaning count. Each one with a reason is worth a quarter; without a reason 15.',
        ),
        task(
          'Think of a small app. Before you list any features for its MVP, write down the four things you have to settle first, filled in for your app.',
          'Filled in for one app: a specific core user, the problem that user has, the key belief to test, and a sign of success that can be seen or counted. Each is worth a quarter. A vague entry, such as “everyone” or “people like it”, is worth 10. A feature list in place of these: at most 20.',
        ),
        task(
          'A friend starts an MVP with a list of ten features. Name the four things your friend should settle first, each with a question to ask.',
          'Core user (who exactly is it for?), core problem (what is hard for them?), key assumption (which belief must be true?), observable criterion (what will we see or count?). Other words with the same meaning count. Each one with a fitting question is worth a quarter; without a question 15.',
        ),
      ],
    },
    {
      label: 'IDs and links between tables',
      lessonIds: ['week-4-day-5'],
      tasks: [
        task(
          'Explain why each record needs its own ID, and how a record in one table can point to a record in another. Use an example with two tables.',
          'An ID tells records apart even when other details, such as names, are the same. A record points to another by storing that record’s ID in a field (foreign key). A fitting example with two tables, such as pets that store an owner_id. Each of the three is worth a third.',
        ),
        task(
          'One teacher gives many courses, and each course has one teacher. Which table holds the link, what is stored there, and why is a name a poor link?',
          'The link is in the course table (the “many” side). It stores the ID of the teacher, such as teacher_id. A name is poor because two teachers can share it, or it can change. Each of the three is worth a third. Link stored as a list in the teacher table: at most 50.',
        ),
        task(
          'What is a one-to-many relationship? Explain it with an example of your own, say which table holds the link, and what is stored in it.',
          'One record of one kind can belong with many records of another kind, while each of those belongs to one. A fitting example, such as one customer with many orders. The link is a field on the “many” side that holds the ID of the “one” record. Meaning, example and link are worth a third each.',
        ),
      ],
    },
    {
      label: 'Writing down a stack decision',
      lessonIds: ['week-4-day-6'],
      tasks: [
        task(
          'You have chosen the tools for a project. Name five things you write down about this decision, and say how such a note helps you later.',
          'Five of: the choice itself, the needs and limits behind it, other options compared, reasons, tradeoffs, assumptions or open questions, what would make you look at it again. It helps because you or others can see why it was chosen and when to change it. Each of the five is worth 16, the benefit 20.',
        ),
        task(
          'A decision note says only: “We use tool X, because it is popular.” Name four things that are missing, and explain why popularity is a weak reason.',
          'Four of: needs and limits of the project, other options compared, tradeoffs, assumptions or open questions, what would make them look at it again, a reason tied to the project. Popularity is weak because it does not show that the tool fits this project and team. Each of the four is worth 20, the reason 20.',
        ),
        task(
          'Why is a choice of tools only made “for now”? Explain it, give two examples of a change that should make you think again, and name two other things you write down.',
          'Needs and limits can change, and you learn more. Two specific changes, such as a new privacy rule, many more users, a higher price. Two more things for the note, such as reasons, limits, other options, tradeoffs, assumptions. The reason is worth 30, each change 20, each other thing 15.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Cut a wish list to a first version', lessonIds: ['week-4-day-2', 'week-4-day-4'] },
      { label: 'Write checks for a user story', lessonIds: ['week-4-day-3'] },
      { label: 'Repair a draft data model', lessonIds: ['week-4-day-5'] },
      { label: 'Review an architecture page', lessonIds: ['week-4-day-6'] },
    ],
    problems: [
      {
        title: 'The lost umbrellas',
        story: 'Mariam runs the lost property desk of a bus company in Tunis and plans an app.',
        material: [
          {
            heading: 'What she believes, and her wish list',
            lines: [
              '“If passengers can search the found items themselves, fewer of them will phone the desk.”',
              'Staff enter items · passengers search · count calls per day · accounts · chat · charts',
            ],
          },
          {
            heading: 'User story',
            lines: [
              'As a passenger, I want to search the found items so that I know if my bag is there.',
            ],
          },
          {
            heading: 'Draft table “Item”',
            lines: [
              'item_id | description | driver_name | driver_phone | photos',
              '7 | black umbrella | Sami | 555-0101 | front.jpg, side.jpg, handle.jpg',
              '7 | red bag | Sami | 555-0101 | bag.jpg',
            ],
          },
          {
            heading: 'Architecture page',
            lines: [
              'Parts: web page, application logic, storage. Outside services: none.',
              'Flow: 1. The page sends the word to the search robot. 2. A translation company translates it.',
            ],
          },
        ],
        tasks: [
          task(
            'Which of the six wishes belong in the first version, and which can wait? Give each one a reason that is tied to what Mariam believes.',
            'Keep: staff enter items, passengers search, count the calls (by hand is fine), as the belief cannot be tested without them. Later or out: accounts, chat, charts, as the test works without them. Each wish with a reason is worth a sixth. Reasons that never refer to the belief: at most 60.',
          ),
          task(
            'Write three checks that show whether the user story is fulfilled. Anyone should be able to see the result in the app. Include a search that finds nothing.',
            'Three checks with an action and a result you can see, such as: searching “bag” lists the red bag; each result shows its description; a search without a match shows a clear message. Each is worth a third. Vague checks (“search works well”) are worth nothing. No search without a match: at most 70.',
          ),
          task(
            'Find three faults in the draft table “Item”. Then list the tables you would use instead, with their columns.',
            'Faults: two items share the ID 7; several photos are in one field; the driver’s details are repeated in each row. Better: Item with its own ID and a driver_id, Driver with ID, name and phone, Photo with an item_id. The driver’s phone as data a search does not need also counts. Leaving out the driver or allowing one photo is fine if explained. Each fault is worth 20, the tables 40.',
          ),
          task(
            'Compare the parts with the flow. Name two places where they contradict each other, say which data leaves the system, and add the steps that are missing at the end.',
            'Contradictions: the search robot is not among the parts (or the listed application logic or storage is never used); “none” is wrong, as a translation company is used. The search word leaves the system. Missing: storage is searched, and the page shows the result to the passenger. Each of the four points is worth a quarter.',
          ),
        ],
      },
      {
        title: 'Routes without a driver',
        story: 'Ingrid runs a food charity in Bergen. Volunteers drive meals to older people.',
        material: [
          {
            heading: 'What she believes, and her wish list',
            lines: [
              '“If drivers can choose their routes online, fewer routes will be left without a driver.”',
              'Show open routes · take a route · count routes left over · badges · live map · monthly charts',
            ],
          },
          {
            heading: 'User story',
            lines: [
              'As a volunteer driver, I want to take an open route so that I can plan my evening.',
            ],
          },
          {
            heading: 'Draft table “Route”',
            lines: [
              'route_name | streets | driver_name | driver_passport_number',
              'North | Elm Street, Oak Street, Hill Road | Jonas | (number)',
              'North | Lake Street, Mill Road | Marit | (number)',
            ],
          },
          {
            heading: 'Architecture page',
            lines: [
              'Parts: phone page, application logic (allows one driver per route), storage. Outside services: none.',
              'Flow: 1. The page saves the choice straight in storage. 2. An SMS company texts the driver.',
            ],
          },
        ],
        tasks: [
          task(
            'Sort the six wishes: which ones does the first version need, and which can wait? Give each one a reason that is tied to what Ingrid believes.',
            'Keep: show open routes, take a route, count the routes left over (by hand is fine), as the belief cannot be tested without them. Later or out: badges, live map, monthly charts, as the test works without them. Each wish with a reason is worth a sixth. Reasons that never refer to the belief: at most 60.',
          ),
          task(
            'Write three checks that show whether the user story is fulfilled. Anyone should be able to see the result in the app. Include a route that someone else has just taken.',
            'Three checks with an action and a result you can see, such as: after taking a route, the driver sees it as theirs; it is gone from the open routes; if someone else was faster, a message says so and nothing is saved. Each is worth a third. Vague checks are worth nothing. Taken route missing: at most 70.',
          ),
          task(
            'Find three faults in the draft table “Route”. Then list the tables you would use instead, with their columns.',
            'Three of: no ID, and two routes are called North; several streets in one field; a passport number the app does not need; the driver is only a name and no link. Better: Route with an ID and a driver_id, Driver with an ID and a name, Street or Stop with a route_id. Each fault is worth 20, the tables 40.',
          ),
          task(
            'Compare the parts with the flow. Name two places where they contradict each other, say which data probably leaves the system, and write the corrected flow.',
            'Contradictions: the page skips the application logic, so nobody checks for one driver per route; “none” is wrong, as an SMS company is used. The phone number and the text leave the system. Corrected flow: page, logic checks, storage saves, result back to the page; the SMS service is named. Each of the four is worth a quarter.',
          ),
        ],
      },
      {
        title: 'The repair café',
        story:
          'Kofi runs a repair café in Accra. Visitors bring broken things, and helpers mend them.',
        material: [
          {
            heading: 'What he believes, and his wish list',
            lines: [
              '“If visitors describe the fault before they come, helpers will bring the right parts.”',
              'Describe a fault · helpers read the list · note if the parts were right · shop · stars · themes',
            ],
          },
          {
            heading: 'User story',
            lines: [
              'As a visitor, I want to describe my broken item so that a helper comes prepared.',
            ],
          },
          {
            heading: 'Draft table “Visit”',
            lines: [
              'visit_id | visitor_name | visitor_phone | home_address | items',
              '1 | Ama | 555-0110 | 4 Palm Road | radio, lamp, kettle',
              '2 | Ama | 555-0110 | 4 Palm Road | toaster',
            ],
          },
          {
            heading: 'Architecture page',
            lines: [
              'Parts: web form, application logic, storage. Outside services: none.',
              'Flow: 1. The form sends name, phone and fault to an AI company. 2. The helper app shows the tips.',
            ],
          },
        ],
        tasks: [
          task(
            'Go through the six wishes: what goes into the first version, and what can wait? Give each one a reason that is tied to what Kofi believes.',
            'Keep: describe a fault, helpers read the list, note if the parts were right (on paper is fine), as the belief cannot be tested without them. Later or out: shop, stars, themes, as the test works without them. Each wish with a reason is worth a sixth. Reasons that never refer to the belief: at most 60.',
          ),
          task(
            'Write three checks that show whether the user story is fulfilled. Anyone should be able to see the result in the app. Include a form that is sent without a description.',
            'Three checks with an action and a result you can see, such as: after sending, the visitor sees a confirmation; the helper sees the item and its fault in the list; without a description nothing is sent and a message asks for it. Each is worth a third. Vague checks are worth nothing. Empty form missing: at most 70.',
          ),
          task(
            'Find three faults in the draft table “Visit”. Then list the tables you would use instead, with their columns.',
            'Three of: several items in one field; the visitor’s details are repeated in each row; the home address is not needed, as visitors come to the café; the fault of an item has no place. Better: Visitor with ID, name and phone; Visit with a visitor_id; Item with a visit_id and the fault. Item linked straight to the visitor is fine. Each fault is worth 20, the tables 40.',
          ),
          task(
            'Compare the parts with the flow. Name two places where they contradict each other, say which data leaves the system, and add the step that keeps the request for later.',
            'Contradictions: “none” is wrong, as an AI company is used; the helper app is not among the parts (or the listed application logic or storage is never used). Name, phone and fault leave the system. Missing step: the application logic saves the request in storage. Each of the four points is worth a quarter.',
          ),
        ],
      },
    ],
  },
});
