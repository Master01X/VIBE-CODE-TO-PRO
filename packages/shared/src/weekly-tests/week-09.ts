import { ask, defineWeeklyTest, task } from './define.js';

export const week9 = defineWeeklyTest({
  week: 9,
  choose: [
    {
      label: 'One focused question at a time',
      lessonIds: ['week-5-day-1'],
      questions: [
        ask(
          'An AI interviews you to understand your idea for a dog-walking app. Which question is the best one to start with?',
          'Who is the main person that will use this app?',
          [
            'Who uses it, what does it cost and how is it built?',
            'Should the walks be stored in two tables or three?',
            'Shall I build the whole app now and ask you later?',
          ],
        ),
        ask(
          'The AI asks you four things in one message during an interview. What do you do?',
          'Ask it to put one question, then wait for your answer.',
          [
            'Answer the easiest one, and let it guess the other three.',
            'Give it one long answer, and skip all that seems unclear.',
            'Stop there, and ask it for the complete plan straight away.',
          ],
        ),
        ask(
          'What is the main gain when an interviewer asks one thing at a time?',
          'Each answer is clear and can shape the next question.',
          [
            'The interview always ends after fewer messages in total.',
            'The AI can build the app while you are still answering.',
            'You can leave out the goal, as the AI works it out alone.',
          ],
        ),
      ],
    },
    {
      label: 'Fact, assumption or open question',
      lessonIds: ['week-5-day-1'],
      questions: [
        ask(
          'You said: “My users are nurses on night shifts.” The AI summary adds: “They all use Android phones.” What is that added line?',
          'An assumption, because nobody has confirmed it yet.',
          [
            'A fact, because most nurses own a phone these days.',
            'An open question, because it came from the AI itself.',
            'A constraint, because the app has to run on a phone.',
          ],
        ),
        ask(
          'In an interview you say: “I have yet to decide if the app is free.” Where does the price belong in the summary?',
          'Under open questions, as the choice is still to be made.',
          [
            'Under confirmed facts, as most new apps are free to use.',
            'Under assumptions, as the AI can fill in the usual price.',
            'Nowhere, as a summary should only list what is settled.',
          ],
        ),
        ask(
          'The AI lists “Users want a dark mode” as a confirmed fact. You never talked about it. What do you do?',
          'Mark it as an assumption, or take it out of the summary.',
          [
            'Leave it in, since the AI knows what most users prefer.',
            'Add dark mode to the first version, so it becomes true.',
            'Ask the AI if it is sure, and keep the line if it says yes.',
          ],
        ),
      ],
    },
    {
      label: 'What each planning document covers',
      lessonIds: ['week-5-day-2'],
      questions: [
        ask(
          'You want to know whether an app will store a return date for each loan. Which planning document should tell you?',
          'The data model, with its entities and their fields.',
          [
            'The wireframes, with their screens and their buttons.',
            'The architecture page, with its parts and their tasks.',
            'The feature list, with its first and its later versions.',
          ],
        ),
        ask(
          'Which planning document states the problem, the target user and the goals of the product?',
          'The one-page PRD, which says why the app should exist.',
          [
            'The user flow, which says which steps a person takes.',
            'The data model, which says what has to be stored.',
            'The wireframe, which says where things are on a screen.',
          ],
        ),
        ask(
          'A teammate asks which part of the system sends the emails and which part saves the orders. Where do you look?',
          'In the architecture one-pager, which gives each part a job.',
          [
            'In the user stories, which say what a person wants to do.',
            'In the feature list, which puts all the features in order.',
            'In the wireframes, which show where the buttons will sit.',
          ],
        ),
      ],
    },
    {
      label: 'Evidence or guess in a review',
      lessonIds: ['week-5-day-2'],
      questions: [
        ask(
          'Four people review the same app plan. Which finding is backed by evidence?',
          'Flow step 2 needs a photo, but the data model has no such field.',
          [
            'The plan seems a bit weak, and users may find it rather confusing.',
            'The author most likely forgot photos, as beginners often do that.',
            'Photos are what users love most, so the plan should include them.',
          ],
        ),
        ask(
          'A critic writes: “Users will hate the sign-up step.” The plan holds no user research. How should this be labelled?',
          'As a guess, kept apart from what the plan really says.',
          [
            'As a contradiction between the sign-up and the goals.',
            'As evidence, since the critic has read the whole plan.',
            'As a fact, since sign-up steps are disliked everywhere.',
          ],
        ),
        ask(
          'An AI critic reviews your plan. What should it point to in each finding?',
          'The document and the section where the problem shows.',
          [
            'The number of other apps that have the same problem.',
            'The new text it has already put in place of your own.',
            'The level of trust it has in its opinion, in percent.',
          ],
        ),
      ],
    },
    {
      label: 'Accept, revise or reject a finding',
      lessonIds: ['week-5-day-2'],
      questions: [
        ask(
          'An AI critic says that your plan lacks a login. You wrote on purpose: “No accounts in version 1.” What do you do?',
          'Reject the finding, and note that you ruled this out.',
          [
            'Accept the finding, and add a login to the first version.',
            'Let the AI rewrite the plan until the two of them agree.',
            'Delete the finding, and tell nobody that it ever came up.',
          ],
        ),
        ask(
          'A critic finds a “Pay” button on a screen of version 1, but payments are planned for later. What do you do?',
          'Take the button out of version 1, and note your reason.',
          [
            'Keep the button, as users will work out that it is dead.',
            'Let the critic change any document without telling you.',
            'Reject the finding, as screens are only rough sketches.',
          ],
        ),
        ask(
          'Who decides what happens with a finding from an AI critic?',
          'You do, and you write a short reason for each decision.',
          [
            'The critic does, as it has compared all of the documents.',
            'The AI that builds the app does, once the code is written.',
            'Nobody does, as every finding has to be followed anyway.',
          ],
        ),
      ],
    },
    {
      label: 'Examples that show the target',
      lessonIds: ['week-5-day-3', 'week-5-day-4'],
      questions: [
        ask(
          'You want a new button to match the ones in your app. What helps the AI most?',
          'Paste the code of one button that already looks right.',
          [
            'Write that the new button should be nice and consistent.',
            'Say that it is a designer with twenty years of practice.',
            'Ask for ten designs, and hope that one of them matches.',
          ],
        ),
        ask(
          'Which line gives the AI a negative example, so that it knows what to stay away from?',
          'Avoid messages like “ERROR 17!!”, which scare people.',
          [
            'Match messages like “Please enter your phone number.”',
            'Write messages that are friendly, clear and helpful.',
            'Show each message under the field that it belongs to.',
          ],
        ),
        ask(
          'Your functions have names like “getUserName”. You paste a short sample of your code into the prompt. What does it give the AI?',
          'A pattern to follow, so that new code fits the old code.',
          [
            'A guarantee that the new code will be free of mistakes.',
            'A limit on how many functions it is allowed to write.',
            'An order to give all of your older functions new names.',
          ],
        ),
      ],
    },
    {
      label: 'Results you can check',
      lessonIds: ['week-5-day-3', 'week-5-day-4'],
      questions: [
        ask(
          'Which sentence is the best acceptance criterion for a search box in a shop?',
          'Typing “tea” shows only products with “tea” in the name.',
          [
            'The search box works well and feels quick for every user.',
            'The search uses clean code that follows modern standards.',
            'The search is as good as the one in a large online shop.',
          ],
        ),
        ask(
          'You wrote: “Make the form more user-friendly.” Which request replaces it best?',
          'Cut the form to three fields, with each error below its field.',
          [
            'Make the form much simpler, so that everyone enjoys using it.',
            'Give the form a professional look that all new users will trust.',
            'Improve the form until it feels easy and really pleasant to use.',
          ],
        ),
        ask(
          'Why do you put acceptance criteria in a prompt?',
          'So you can compare the result with clear conditions.',
          [
            'So the AI knows which files it has to leave alone.',
            'So the AI sounds more certain when it has finished.',
            'So you can accept the result without opening it first.',
          ],
        ),
      ],
    },
    {
      label: 'Asking for options with trade-offs',
      lessonIds: ['week-5-day-4'],
      questions: [
        ask(
          'You are unsure how to store the photos in your app. Which request keeps the choice with you?',
          'Give me two or three ways, with the pros and cons of each.',
          [
            'Pick the best way, build it, and tell me when it is ready.',
            'Build all of the ways at once, and keep the one that works.',
            'Find out which way is the most popular, and set that one up.',
          ],
        ),
        ask(
          'The AI describes two ways to build a calendar and recommends the second one. How do you treat this?',
          'As advice: you compare both ways, and then you decide.',
          [
            'As a decision: the AI has seen more calendars than you.',
            'As a mistake: an AI should only ever describe one way.',
            'As a guarantee: the second way will have no downsides.',
          ],
        ),
        ask(
          'Which statement describes a trade-off?',
          'Option A is faster to build, but harder to change later.',
          [
            'Option A is better than option B in every possible way.',
            'Option A was the first one that came up in the answer.',
            'Option A needs one file for the code and one for the style.',
          ],
        ),
      ],
    },
    {
      label: 'Choosing the right prompt template',
      lessonIds: ['week-5-day-5'],
      questions: [
        ask(
          'The total in your shopping cart is wrong after you remove an item. Which prompt template fits?',
          'Bug report, because something behaves in the wrong way.',
          [
            'Feature request, because you want the cart to do more.',
            'Refactor, because the code for the total looks untidy.',
            'Explanation, because you want to know what a cart is.',
          ],
        ),
        ask(
          'A function works, but it is so long that you get lost in it. You want the same result from clearer code. Which template fits?',
          'Refactor, because the behaviour has to stay as it is.',
          [
            'Bug report, because long code counts as a real defect.',
            'Feature request, because clear code is a new feature.',
            'Security review, because long code can hide an attacker.',
          ],
        ),
        ask(
          'You want the AI to read a finished change and list its problems, but leave the code alone. Which template fits?',
          'Code review, because you want findings and no edits.',
          [
            'Refactor, because the code should get a better structure.',
            'Bug report, because you have seen one thing go wrong.',
            'Feature request, because the list is something new.',
          ],
        ),
      ],
    },
    {
      label: 'Removing private data before you share',
      lessonIds: ['week-5-day-1', 'week-5-day-3', 'week-5-day-5'],
      questions: [
        ask(
          'An error log holds the email address of a customer. You want help from an AI. What do you send?',
          'The few lines that matter, with a made-up address in them.',
          [
            'The whole log, with a note that the address is private.',
            'The whole log, because one address alone does no harm.',
            'The few lines that matter, with the address backwards.',
          ],
        ),
        ask(
          'The AI has to understand how your app reads its API key. What do you paste?',
          'The line of code, with YOUR_API_KEY in place of the value.',
          [
            'The line of code, with only the first half of the real key.',
            'The whole .env file, so that the AI can see all the names.',
            'A screenshot of the key, as an AI is unable to copy images.',
          ],
        ),
        ask(
          'You are unsure whether a number in a log is private. What do you do before you share the log?',
          'Put a placeholder there, as if the number were private.',
          [
            'Leave it in, as one number means nothing to a stranger.',
            'Share it first, then ask the AI if the number is private.',
            'Leave it in, and delete the chat once you have finished.',
          ],
        ),
      ],
    },
    {
      label: 'What each added detail improves',
      lessonIds: ['week-5-day-6'],
      questions: [
        ask(
          'Two prompts ask for the same feature. Only the second names your files and your tech stack. What does this most likely improve?',
          'The result fits your project, as the AI has less to guess.',
          [
            'The result is certain to be free of errors, as it is precise.',
            'The result is much shorter, as the AI reads only two files.',
            'The result is ready to use, as the review is already done.',
          ],
        ),
        ask(
          'Your app is plain HTML. You ask an AI for a points counter, and it returns a React component. Which missing line would most likely have helped?',
          'A line on the languages and the files that the app uses.',
          [
            'A line that calls the AI the best engineer in the world.',
            'A line on how the points are added up over a whole week.',
            'A line that asks for the answer to be as short as possible.',
          ],
        ),
        ask(
          'Your prompt says: “Show the number of late invoices.” The AI has to guess what “late” means. Which added line removes the guess?',
          'A rule: it is late from the day after the due date.',
          [
            'A style: the number is shown in a dark red colour.',
            'A role: the AI is a careful expert in accounting.',
            'A limit: the change adds no new packages to the app.',
          ],
        ),
      ],
    },
    {
      label: 'Correct, easy to maintain, or a good fit',
      lessonIds: ['week-5-day-6'],
      questions: [
        ask(
          'A new feature does what you asked, but the same 30 lines of code now sit in three places. Where is the weakness?',
          'In maintainability, as each edit has to be made 3 times.',
          [
            'In correctness, as repeated code returns wrong results.',
            'In fit, as copied code must come from another tech stack.',
            'In privacy, as three copies show more data to the users.',
          ],
        ),
        ask(
          'Your project saves its data in one file. The new code works, but it brings in a database nobody asked for. What is the main weakness?',
          'The fit, as the project already has its way to save data.',
          [
            'The correctness, as a database often returns wrong data.',
            'The layout, as code for a database is hard to line up.',
            'The privacy, as a database can be read by all visitors.',
          ],
        ),
        ask(
          'Your rule says that delivery is free from 50 euros. The new code makes it free from 60 euros. Where is the weakness?',
          'In correctness, as the result breaks the stated rule.',
          [
            'In fit, as the code uses a different language and style.',
            'In maintainability, as the number is stored only once.',
            'In the design, as the price sits in the wrong place.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'Letting the AI interview you first',
      lessonIds: ['week-5-day-1'],
      tasks: [
        task(
          'Why can it be better to let an AI interview you than to ask for a full plan right away? Name two rules you would give the interviewer.',
          'With a full plan, the AI fills missing information with invented details that sound certain; an interview brings the gaps to light first. Two rules, such as: one question at a time, invent nothing, no solution too early, accept “unknown”, label facts and assumptions, stop and summarise. The reason is worth half, each rule a quarter.',
        ),
        task(
          'Describe how a good interview by an AI runs, from your first message to the end. Name at least four steps, and say what the interview protects you from.',
          'Four steps in a sensible order, such as: state the goal and context; one question at a time; answer or say “unknown”; follow-up questions; label facts, assumptions and open questions; stop and summarise; you correct the summary. It protects from details the AI invents to fill gaps. The steps are worth 60, the protection 40.',
        ),
        task(
          'An AI interviews you about an app idea. You have no answer to one question, and another one is too private. What do you reply to each, and why is that better than guessing?',
          'No answer: say “unknown”, so it stays an open question. Too private: decline, or give only a general answer. A guess would turn into a false requirement in the plan, while a visible gap can be settled later. Each of the three is worth a third.',
        ),
      ],
    },
    {
      label: 'The six documents of a Spec Pack',
      lessonIds: ['week-5-day-2'],
      tasks: [
        task(
          'Name the six documents of a Spec Pack, and say in a few words what each one tells you.',
          'PRD (problem, user, goals), user stories or flow (what users do, in which steps), data model (what is stored), architecture one-pager (parts and their jobs), wireframes (screens), feature list or MVP boundary (what is in the first version). Other words with the same meaning count. Each with its purpose is worth a sixth; a name alone half of that.',
        ),
        task(
          'What are the six documents of a Spec Pack? Write one question for each that it should answer.',
          'PRD (which problem, for whom?), user stories or flow (which steps does a user take?), data model (what is stored?), architecture one-pager (which part does what?), wireframes (what is on the screen?), feature list or MVP boundary (what is in the first version?). Each with a fitting question is worth a sixth; a name alone half of that.',
        ),
        task(
          'A friend’s Spec Pack holds only a PRD and a data model. Name the four documents that are missing, and one thing that stays unclear without each.',
          'Missing: user stories or flow (which steps users take), architecture one-pager (which part does which job), wireframes (what the screens show), feature list or MVP boundary (what is in the first version and what comes later). Other words with the same meaning count. Each with a fitting gap is worth a quarter; a name alone half of that.',
        ),
      ],
    },
    {
      label: 'The parts of a strong prompt',
      lessonIds: ['week-5-day-3'],
      tasks: [
        task(
          'Name six parts of a strong prompt for a coding task, and say what each one is good for.',
          'Six of: role, goal, context (files, stack, patterns), one scoped task, constraints (what to use or leave alone), examples from the project, acceptance criteria, output format. Role and goal may be one part or two. Other words with the same meaning count. Each part with a fitting use is worth a sixth; a name alone half of that.',
        ),
        task(
          'A friend sends an AI only this: “Improve my app.” Name six parts that a strong prompt would add, and what the AI must guess without each one.',
          'Six of: role, goal, context (files, stack, patterns), one scoped task, constraints, examples from the project, acceptance criteria, output format. Role and goal may be one part or two. Each comes with a guess that fits, such as the language, what may be changed, or when it is done. Each is worth a sixth; a name alone half of that.',
        ),
        task(
          'You want an AI to add a shopping list to your recipe app. Name six parts of a strong prompt, and write a short example line for each.',
          'Six of: role, goal, context (files, stack, patterns), one scoped task, constraints, examples from the project, acceptance criteria, output format. Role and goal may be one part or two. Each has a line that fits the shopping list or recipe app; invented file names are fine. Each is worth a sixth; a name alone half of that.',
        ),
      ],
    },
    {
      label: 'Plan first, then small slices',
      lessonIds: ['week-5-day-4'],
      tasks: [
        task(
          'Why do you ask an AI for a plan before it writes code, and why do you then approve only a small slice? Name two things the plan should contain.',
          'The plan shows wrong assumptions and unwanted work before anything is changed. A small slice can be understood, tested and undone on its own. Two of: goal, files to change, steps, risks or unknowns, how to check the result. Each of the three pieces is worth a third.',
        ),
        task(
          'An AI offers to build your whole booking system in one go. Describe how you would work instead, up to the first change you accept, and give a reason for each step.',
          'Asks for a plan first (files, steps, risks), because it shows wrong assumptions before code exists. Reviews it and approves only one small slice, because that can be understood and tested. Checks the slice before accepting it, because the AI can be wrong. Each step with its reason is worth a third.',
        ),
        task(
          'A friend says: “Plans and small steps only slow me down.” Answer with one benefit of a plan, one benefit of small slices, and an example.',
          'Plan: wrong assumptions, unwanted files or risks show up before code is written. Small slices: each change can be understood, tested, accepted or undone on its own, and a mistake is easy to find. One concrete example of either. Each of the three pieces is worth a third.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Find conflicts in a plan', lessonIds: ['week-5-day-2'] },
      { label: 'Write a request with clear limits', lessonIds: ['week-5-day-3', 'week-5-day-5'] },
      { label: 'Judge the result against the plan', lessonIds: ['week-5-day-6'] },
      { label: 'Report a bug with evidence', lessonIds: ['week-5-day-4', 'week-5-day-5'] },
    ],
    problems: [
      {
        title: 'Five children in three seats',
        story:
          'Mateus from Recife plans an app in which parents share car rides to football matches. He asked an AI: “Make booking work.”',
        material: [
          {
            heading: 'His plan',
            lines: [
              'PRD: Drivers offer free seats, parents book them. Out of scope: payments and chat.',
              'User flow, step 3: The parent books a seat and sends the driver a chat message.',
              'Data model: Ride (id, driver, start_time, seats). Booking (id, ride_id, parent).',
              'Wireframe B: ride details, with the buttons “Book seat” and “Pay driver”.',
            ],
          },
          {
            heading: 'His project',
            lines: [
              'Plain HTML and JavaScript: index.html, rides.js. Data is kept in localStorage. No libraries.',
            ],
          },
          {
            heading: 'What came back',
            lines: [
              'A React page. Each click on “Book seat” adds 1 to a counter. No parent is saved.',
              'Mateus tried a ride with 3 seats and clicked five times. It shows “5 of 3 seats booked”.',
            ],
          },
        ],
        tasks: [
          task(
            'Find two conflicts between the parts of his plan. For each one, name the two places that disagree, and suggest a way to settle it.',
            'Conflict 1: the PRD rules out chat, but flow step 3 sends a chat message. Conflict 2: the PRD rules out payments, but wireframe B has a “Pay driver” button. Each is settled by removing it from the first version, or by changing the scope on purpose. Each conflict with both places is worth 35, each way to settle it 15.',
          ),
          task(
            'Write the request Mateus should have sent for the booking. Give the context, one task, two limits and two results he can check.',
            'Context: plain HTML and JavaScript, index.html and rides.js, localStorage. One task: a parent books a seat. Two limits, such as no libraries, no payment or chat, no other files. Two checkable results, such as: the booking is saved with the parent; a full ride refuses the next booking. Each of the four pieces is worth a quarter. Vague results cost half of theirs.',
          ),
          task(
            'Judge what came back. Name three faults, each with its evidence from the plan, the project or his trial. Should he accept it?',
            'Three faults with evidence: React, although the project is plain JavaScript without libraries; no parent saved, although the data model has Booking with a parent (“only a counter, no booking is stored” counts as this one); more bookings than seats (5 of 3). He does not accept it. Each fault with its evidence is worth 30, the decision 10. “It is bad” without evidence: at most 30.',
          ),
          task(
            'Write a bug report about the number of seats. Include the steps, what he expected and what really happened.',
            'Steps: open a ride with 3 seats and click “Book seat” five times. Expected: after 3 bookings the ride is full and more are refused. Actual: it shows “5 of 3 seats booked”. Each of the three is worth a third. “Booking is broken” without steps or numbers: at most 30. A guess at the cause is allowed, not needed.',
          ),
        ],
      },
      {
        title: 'Zuzu has to wait',
        story:
          'Zofia builds a waiting list for an animal clinic in Gdansk. She asked an AI: “Sort the waiting list.”',
        material: [
          {
            heading: 'Her plan',
            lines: [
              'PRD: The front desk sees which animal is next. Out of scope: text messages to owners.',
              'User flow, step 2: Staff mark a visit as urgent. Urgent visits go first, then by arrival time.',
              'Data model: Visit (id, animal_name, arrival_time, status: waiting or done).',
              'Wireframe A: the waiting list, with a button “Text the owner”.',
            ],
          },
          {
            heading: 'Her project',
            lines: [
              'Python with Flask: app.py, visits.py. Data is kept in SQLite. No new packages.',
            ],
          },
          {
            heading: 'What came back',
            lines: [
              'The list is now sorted by animal name. The AI also installed a package that sorts lists.',
              'Bruno came at 9:10, Zuzu at 9:25 as urgent, Ada at 9:40. The list shows: Ada, Bruno, Zuzu.',
            ],
          },
        ],
        tasks: [
          task(
            'Find two places where the parts of her plan do not fit together. For each one, name both places, and suggest a way to settle it.',
            'Conflict 1: flow step 2 needs an urgent mark, but the data model has no field for it; add one, or drop urgency. Conflict 2: the PRD rules out text messages, but wireframe A has “Text the owner”; remove the button, or change the scope on purpose. Each conflict with both places is worth 35, each way to settle it 15.',
          ),
          task(
            'Write the request Zofia should have sent for the sorting. Give the context, one task, two limits and two results she can check.',
            'Context: Python with Flask, visits.py or app.py, SQLite. One task: sort waiting visits, urgent first, then by arrival time. Two limits, such as no new packages, no text messages, no other files. Two checkable results, such as an example with the right order. Each of the four pieces is worth a quarter. A missing sorting rule: at most 60.',
          ),
          task(
            'Judge what came back. Name three faults, each with its evidence from the plan, the project or her trial. Should she accept it?',
            'Three faults with evidence: sorted by name, although the flow says by arrival time; urgent visits are not first (Zuzu is last); a new package, although the project allows none. She does not accept it. Each fault with its evidence is worth 30, the decision 10. “It is bad” without evidence: at most 30.',
          ),
          task(
            'Write a bug report about the order of the list. Include the steps, what she expected and what really happened.',
            'Steps: add Bruno at 9:10, Zuzu at 9:25 as urgent and Ada at 9:40, then open the list. Expected: Zuzu, Bruno, Ada. Actual: Ada, Bruno, Zuzu. Each of the three is worth a third. A wrong expected order: at most 65. “Sorting is broken” without names or times: at most 30. A guess at the cause is not needed.',
          ),
        ],
      },
      {
        title: 'Seven hours in May',
        story:
          'Rami builds an app for the volunteers of a food bank in Amman. He asked an AI: “Show the total.”',
        material: [
          {
            heading: 'His plan',
            lines: [
              'PRD: Volunteers log their hours, the leader sees the total per month. Out of scope: file export.',
              'User story 2, first version: A volunteer can edit an entry until the leader has approved it.',
              'Data model: Entry (id, volunteer, date, hours). Hours can be halves, such as 2.5.',
              'Feature list, first version: log and edit hours, monthly total, export to Excel.',
            ],
          },
          {
            heading: 'His project',
            lines: ['TypeScript with Vue: EntryForm.vue, totals.ts. No new packages.'],
          },
          {
            heading: 'What came back',
            lines: [
              'totals.ts rounds each entry down and adds up all entries. EntryForm.vue has new colours.',
              'Rami logged 2.5 h on 3 May, 1.5 h on 10 May and 4 h on 2 June. For May it shows 7.',
            ],
          },
        ],
        tasks: [
          task(
            'Find two places where the parts of his plan do not fit together. For each one, name both places, and suggest a way to settle it.',
            'Conflict 1: the PRD rules out file export, but the feature list puts Excel export in the first version; remove it, or change the scope on purpose. Conflict 2: story 2 needs an approval, but the data model has no field for it (the feature list lacks it too); add it, or change the story. Each conflict with both places is worth 35, each way to settle it 15.',
          ),
          task(
            'Write the request Rami should have sent for the total. Give the context, one task, two limits and two results he can check.',
            'Context: TypeScript with Vue, totals.ts, entries with date and hours. One task: the total per month. Two limits, such as no new packages, EntryForm.vue stays as it is, no rounding. Two checkable results, such as 2.5 and 1.5 in May give 4, and June is not counted in May. Each of the four pieces is worth a quarter. Vague results cost half of theirs.',
          ),
          task(
            'Judge what came back. Name three faults, each with its evidence from the plan, the request or his trial. Should he accept it?',
            'Three faults with evidence: entries are rounded down, although hours can be halves; all months are added, although the PRD says per month; new colours in EntryForm.vue, which nobody asked for. He does not accept it. Each fault with its evidence is worth 30, the decision 10. “It is bad” without evidence: at most 30.',
          ),
          task(
            'Write a bug report about the total for May. Include the steps, what he expected and what really happened.',
            'Steps: log 2.5 h on 3 May, 1.5 h on 10 May and 4 h on 2 June, then open the total for May. Expected: 4 hours. Actual: 7. Each of the three is worth a third. A wrong expected total: at most 65. “The total is wrong” without entries or numbers: at most 30. A guess at the cause is allowed, not needed.',
          ),
        ],
      },
    ],
  },
});
