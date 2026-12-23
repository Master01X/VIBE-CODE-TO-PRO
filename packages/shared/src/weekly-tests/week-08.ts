import { ask, defineWeeklyTest, task } from './define.js';

export const week8 = defineWeeklyTest({
  week: 8,
  choose: [
    {
      label: 'Wireframe, mockup or prototype',
      lessonIds: ['week-4-day-7'],
      questions: [
        ask(
          'A designer shows you a picture of a screen with the final colours, fonts and photos. What is it?',
          'A visual mockup, as it shows how the app will look',
          [
            'A wireframe, as it shows what the screen will hold',
            'A prototype, as people can try out the steps in it',
            'The real interface, as the look of it is now finished',
          ],
        ),
        ask(
          'You link five rough sketches, so that a tester can click from one to the next. What have you made?',
          'A prototype, as it acts out the steps',
          [
            'A visual mockup, as it shows the look',
            'The real app, as its buttons now work',
            'A style guide, as it sets the design',
          ],
        ),
        ask(
          'Which question does a wireframe answer best?',
          'What is on this screen, and what can people do?',
          [
            'Which shade of blue fits the brand of the company?',
            'How fast does this screen load on an older phone?',
            'Which framework should we use to build this screen?',
          ],
        ),
      ],
    },
    {
      label: 'Keeping a sketch rough',
      lessonIds: ['week-4-day-7'],
      questions: [
        ask(
          'Which decision can wait until after the wireframe?',
          'The exact font size of the headings',
          [
            'The name of each button on the screen',
            'The fields that a person has to fill in',
            'The place where the main list will go',
          ],
        ),
        ask(
          'Each entry in your list needs a photo of a bike, but you have none yet. What do you draw?',
          'A plain box with the words “photo of the bike”',
          [
            'A careful drawing of a bike, with light and shade',
            'An empty space, so that nobody asks about the photo',
            'A photo from the web, cut to the exact size in pixels',
          ],
        ),
        ask(
          'Someone says that your wireframe looks ugly. What is the best reply?',
          'It is rough on purpose; please look at the steps.',
          [
            'I will add colours first, then we can talk about it.',
            'It is final, and the app will look just like this.',
            'I will throw it away and start with the real code.',
          ],
        ),
      ],
    },
    {
      label: 'One goal at a time',
      lessonIds: ['week-4-day-7'],
      questions: [
        ask(
          'You want to sketch an app for a dentist. How do you begin?',
          'Pick one job, such as booking a visit, and sketch it.',
          [
            'Draw the settings page, as every app has to have one.',
            'Draw all the screens at once, so that none is forgotten.',
            'Pick the colours, so that all the screens will match.',
          ],
        ),
        ask(
          'Why should a sketch follow one user goal?',
          'You can then tell which screens are really needed.',
          [
            'An AI can only read a sketch that has a single screen.',
            'Users only ever have one goal in the whole of an app.',
            'A second goal would need a different kind of drawing.',
          ],
        ),
        ask(
          'The user goal is “report a broken street lamp”. Which screen belongs in this sketch?',
          'A form to say where the lamp is and what is wrong',
          [
            'A page about the history of street lamps in the city',
            'A page where people can change their profile picture',
            'A form to sign up for the monthly news from the city',
          ],
        ),
      ],
    },
    {
      label: 'Large areas before details',
      lessonIds: ['week-4-day-7'],
      questions: [
        ask(
          'What do you draw first when you sketch a new screen?',
          'The large areas, such as header, content and actions',
          [
            'The icons, because they take the longest to get right',
            'The small print at the bottom, as it is often forgotten',
            'The buttons, each of them with its exact size in pixels',
          ],
        ),
        ask(
          'Why draw the large areas of a screen before the single fields?',
          'You see early if the screen has a clear structure.',
          [
            'You can then leave the choice of fields to the AI.',
            'Large areas are the only part that users will notice.',
            'Fields belong in the finished design, and only there.',
          ],
        ),
        ask(
          'You have drawn the header, content and action areas for a “write a review” screen. What comes next?',
          'Add the controls, such as a text field and a button.',
          [
            'Add shadows and round corners to each of the areas.',
            'Write the code that will save the review in a table.',
            'Draw the header again, this time with the real logo.',
          ],
        ),
      ],
    },
    {
      label: 'Labels that say what happens',
      lessonIds: ['week-4-day-7'],
      questions: [
        ask(
          'One tap on a button tells the landlord about a broken heater. Which label is best?',
          'Send repair request',
          ['Click here to go on', 'Confirm your input', 'Process this form'],
        ),
        ask(
          'A field in your sketch is just an empty box. What does it need most?',
          'A visible label that says what to write in it',
          [
            'A brighter border that makes the box stand out',
            'A larger size, so that people can write more text',
            'An arrow that shows where the box is on the screen',
          ],
        ),
        ask(
          'A program reads your page aloud to a blind person and says only “button, button, button”. What went wrong?',
          'The buttons lack a name that says what each one does.',
          [
            'The buttons are too close to each other on the screen.',
            'The buttons have a colour that the program cannot see.',
            'The buttons are in the wrong order, from last to first.',
          ],
        ),
      ],
    },
    {
      label: 'Arrows between screens',
      lessonIds: ['week-4-day-7'],
      questions: [
        ask(
          'Which note shows a clear move from one screen to another?',
          'Tap “Choose seat” → Seat plan',
          [
            'Seat plan (comes somewhat later)',
            '“Choose seat” is a wide button',
            'Start page and Seat plan: linked',
          ],
        ),
        ask(
          'Which two things does every arrow in a wireframe need?',
          'What the person does, and which screen opens then',
          [
            'How many seconds the step takes, and who builds it',
            'Which colour the arrow has, and how thick the line is',
            'Where the data is stored, and how much space it takes',
          ],
        ),
        ask(
          'Your sketch has a “Payment” screen, but no arrow leads to it. What does that tell you?',
          'People cannot get there, so the path has a gap.',
          [
            'It opens by itself, so it can do without an arrow.',
            'It is a finished screen, so its arrow was removed.',
            'It is the last screen, so it stands on its own.',
          ],
        ),
      ],
    },
    {
      label: 'Marking what is still open',
      lessonIds: ['week-4-day-7'],
      questions: [
        ask(
          'You are unsure whether a booking needs a phone number. What do you put in the sketch?',
          'A note: “? Do we need the phone number?”',
          [
            'A phone field that everyone has to fill in',
            'Nothing, as you can decide it while you code',
            'A note: “The AI decides about this field”',
          ],
        ),
        ask(
          'Why do you mark an open point in a sketch?',
          'So that nobody takes a guess for a decision.',
          [
            'So that the AI can decide what is best for you.',
            'So that users know the screen is unfinished.',
            'So that the sketch looks as full as it should.',
          ],
        ),
        ask(
          'A sketch has a “?” next to “delivery date”, and the coding is about to start. What is the right thing to do?',
          'Settle the question first, then update the sketch.',
          [
            'Remove the “?”, and let the builder choose something.',
            'Build two versions, and let the users find the right one.',
            'Leave the “?” there, as sketches are always a bit unclear.',
          ],
        ),
      ],
    },
    {
      label: 'Why you sketch before you build',
      lessonIds: ['week-4-day-7'],
      questions: [
        ask(
          'When is it cheapest to find out that a screen is missing?',
          'While the app is still a sketch on paper',
          [
            'While the team is testing the finished code',
            'After the first users have asked for help',
            'After the colours and fonts are all chosen',
          ],
        ),
        ask(
          'What does a wireframe help a team decide early?',
          'Which content and actions each screen needs',
          [
            'Which server will be the cheapest one to rent',
            'Which customers will pay for the new product',
            'Which tests the finished code will have to pass',
          ],
        ),
        ask(
          'A friend wants to skip the sketch and let the AI code all the screens at once. What is the main risk?',
          'The AI guesses what you want, and changes cost more.',
          [
            'The AI refuses, as it can only work from a drawing.',
            'The code will run slower, as it was made without a plan.',
            'The screens will have no colours, as nobody named any.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'From a goal to a finished sketch',
      lessonIds: ['week-4-day-7'],
      tasks: [
        task(
          'Describe how you make a wireframe, from the first decision to the last check. Name at least five steps in order.',
          'Five of these, in a sensible order: choose one user goal; list the screens and states; draw the large areas; add the controls; label buttons, fields and content; show how people move between screens; compare with the scope and remove extras. Each step is worth a fifth. An order that makes no sense costs up to 20.',
        ),
        task(
          'A learner draws the buttons first, then the screens, and picks the goal last. Put the work in a better order, and give a reason for two of your moves.',
          'Order: the user goal first, then the screens and their states, then large areas before the buttons and labels, then the check against the scope. The order is worth 50. Two reasons, 25 each, such as: the goal decides which screens are needed; without the screens nobody knows which buttons belong on them; large areas cost little to move.',
        ),
        task(
          'A sketch has all its screens and buttons, and the learner calls it finished. Name three things to do before that is true, and say what each one catches.',
          'Three of: compare it with the scope (extras that do not belong); follow the path from start to goal (dead ends, missing arrows); add the missing states such as empty, loading or error; read the labels and content (unclear or missing names); have someone else try to use it. Each is worth a third: 15 for the step, the rest for what it catches.',
        ),
      ],
    },
    {
      label: 'The states of a screen',
      lessonIds: ['week-4-day-7'],
      tasks: [
        task(
          'Name three states that a screen can have besides its normal one. For each, say what the person sees and why it belongs in the sketch.',
          'Three of: empty (no items yet), loading (please wait), error (something failed or input is wrong), success (it worked), or another real variation. Each with what is shown and why, such as avoiding doubt whether the app is broken. Each state is worth a third; a name alone is worth 10.',
        ),
        task(
          'An app shows a list of messages. Describe three states of this screen besides the normal one, and say for each how it helps the person.',
          'Three of: empty (no messages yet), loading (messages are on their way), error (they could not be loaded, try again), success or another real variation. Each with what is shown and how it helps, such as knowing the app is not broken. Each state is worth a third; a name alone is worth 10.',
        ),
        task(
          'A learner says: “I draw the screen with data in it, that is enough.” Name three states that are missing, and what goes wrong if nobody plans each one.',
          'Three of: empty, loading, error, success, or another real variation. Each with a believable problem, such as people thinking the app is broken, tapping twice, not knowing what to correct, or not knowing whether it worked. Each state with its problem is worth a third; a name alone is worth 10.',
        ),
      ],
    },
    {
      label: 'Giving your sketch to an AI',
      lessonIds: ['week-4-day-7'],
      tasks: [
        task(
          'You give a wireframe to an AI for review. Name two things you send along with it, two things you ask for, and two things you forbid.',
          'Send: user goal, who it is for, scope (in and out), states and arrows, open points. Ask for: describe what it understood, list unclear points or missing states, ask questions, compare with goal and scope. Forbid: inventing features or screens, changing your decisions, choosing the look, writing production code. Each of the six is worth a sixth.',
        ),
        task(
          'Write a short request that gives your wireframe to an AI for review. Include two facts it needs to know, two jobs for it, and two things it must leave alone.',
          'Facts: user goal, who it is for, scope (in and out), states and arrows, open points. Jobs: describe what it understood, list unclear points or missing states, ask questions, compare with goal and scope. Leave alone: inventing features or screens, changing decisions, choosing the look, writing production code. Each of the six is worth a sixth.',
        ),
        task(
          'A learner sends an AI a wireframe with the words “Make this better”. Name two facts to add, two better tasks for the AI, and two limits to set.',
          'Facts: user goal, who it is for, scope (in and out), states and arrows, open points. Tasks: describe what it understood, list unclear points or missing states, ask questions, compare with goal and scope. Limits: no invented features or screens, no changed decisions, no choices about the look, no production code. Each of the six is worth a sixth.',
        ),
      ],
    },
    {
      label: 'Error messages that help people',
      lessonIds: ['week-4-day-7'],
      tasks: [
        task(
          'What makes an error message in a form helpful? Name three qualities, and write a message for an email field that was left empty.',
          'Three of: says what is wrong, says what to do, is close to the field it is about, uses plain words, makes sense when read aloud, does not rely on colour alone, keeps what was typed. The example is specific, such as “Please enter your email address.” Each quality is worth 25, the example 25.',
        ),
        task(
          'A form shows only the word “Error!” in red at the top of the page. Name three weaknesses, and write a better message for a missing date.',
          'Three of: does not say what is wrong, does not say what to do, is far from the field, relies on colour, tells a person who hears the page nothing useful. The better message is specific, such as “Please choose a date.” Each weakness is worth 25, the message 25.',
        ),
        task(
          'Someone hears a form read aloud and cannot see it. Name three things that make its error messages useful, and write one for a missing phone number.',
          'Three of: says what is wrong, says what to do, names or is tied to the field, uses plain words, does not rely on colour or position alone, is read out when it appears, keeps what was typed. The example is specific, such as “Please enter your phone number.” Each quality is worth 25, the example 25.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Keep a sketch inside the scope', lessonIds: ['week-4-day-7'] },
      { label: 'Find where the path breaks', lessonIds: ['week-4-day-7'] },
      { label: 'Plan a state that is missing', lessonIds: ['week-4-day-7'] },
      { label: 'Judge what an AI makes of a sketch', lessonIds: ['week-4-day-7'] },
    ],
    problems: [
      {
        title: 'The found cats',
        story: 'Lucía is sketching an app for her village near Granada, where cats often get lost.',
        material: [
          {
            heading: 'Goal and scope',
            lines: [
              'Goal: a neighbour reports a cat that they have found.',
              'In: a list of found cats, a report form. Out: accounts, chat, maps.',
            ],
          },
          {
            heading: 'Sketch',
            lines: [
              'Screen 1 “Found cats”: list (photo, place), link “My profile”, button “Report a cat”',
              'Screen 2 “Report”: fields “Colour” and “Where?”, map of the village, button “OK”',
              'Arrows: “Report a cat” → Report. “OK” → Thank you. (There are no other screens or arrows.)',
            ],
          },
          {
            heading: 'Reply of the AI that reviewed it',
            lines: [
              '“What does the list show if no cat was found? I added a login, so that reports are safe.',
              'Does a report need a photo? Here is the finished code for both screens.”',
            ],
          },
        ],
        tasks: [
          task(
            'Compare the sketch with the scope. Which two parts go too far? Say why for each one, and what Lucía should do with them.',
            'The link “My profile” needs accounts, which are out. The map is out as well; the field “Where?” is enough. She removes both, or keeps them on a list for later. Each part with its reason is worth 40, what she does 20. Calling the list or the form out of scope costs 20.',
          ),
          task(
            'Follow a neighbour from the list to the end. Name two places where the path breaks or is unclear, and repair each one. Write your repairs as action → screen.',
            'Two of: “OK” leads to “Thank you”, a screen that was never drawn; Report has no way back to the list; “OK” does not say what it does; “My profile” leads nowhere (removing it is a full repair). Repairs name an action and a screen, such as “Send report” → Thank you (drawn) or “Back” → Found cats. Each break is worth 25, each repair 25.',
          ),
          task(
            'Today the list has no cats in it. Describe what Screen 1 shows then: the text and what the neighbour can do next. Say why this state helps.',
            'A clear text, such as “No cats have been reported yet.” The next action is “Report a cat”. It helps because an empty page looks broken. Text, action and reason are worth a third each. Adding something out of scope, such as chat, accounts or maps: at most 70.',
          ),
          task(
            'Sort the four points in the AI’s reply: which ones help, and which go too far? Say what Lucía does with them, and write one sentence for her next request.',
            'Helpful: the questions about the empty list and the photo; she answers them and updates the sketch. Too far: the login (accounts are out) and the code (nobody asked, still planning); she rejects both. The sentence forbids new features or code. Each point is worth 15, what she does 20, the sentence 20.',
          ),
        ],
      },
      {
        title: 'A bike for the day',
        story:
          'Matej runs a hostel in Ljubljana. His guests can borrow a bike for free, and he sketches an app.',
        material: [
          {
            heading: 'Goal and scope',
            lines: [
              'Goal: a guest borrows a bike for one day.',
              'In: a list of free bikes, a form to borrow one. Out: payment, reviews, route tips.',
            ],
          },
          {
            heading: 'Sketch',
            lines: [
              'Screen 1 “Bikes”: list (name, size), stars from other guests, button “Choose”',
              'Screen 2 “Borrow”: fields “Room number” and “Credit card number”, button “Go”',
              'Arrows: “Choose” → Borrow. “Go” → Key code. (There are no other screens or arrows.)',
            ],
          },
          {
            heading: 'Reply of the AI that reviewed it',
            lines: [
              '“Is the size of a bike in inches or centimetres? I added a loyalty card for regular guests.',
              'What if a guest leaves the room number empty? I renamed “Choose” to “Rent now”, it sells better.”',
            ],
          },
        ],
        tasks: [
          task(
            'Compare the sketch with the scope. Which two parts go too far? Say why for each one, and what Matej should do with them.',
            'The stars are reviews, which are out. The credit card number is for payment, which is out (the bikes are free), and it is private data. He removes both, or keeps the stars on a list for later. Each part with its reason is worth 40, what he does 20. Calling the list or the room number out of scope costs 20.',
          ),
          task(
            'Follow a guest from the list to the end. Name two places where the path breaks or is unclear, and repair each one. Write your repairs as action → screen.',
            'Two of: “Go” leads to “Key code”, a screen that was never drawn; Borrow has no way back to the list; “Go” does not say what it does. Repairs name an action and a screen, such as “Borrow this bike” → Key code (drawn) or “Back” → Bikes. Each break is worth 25, each repair 25.',
          ),
          task(
            'All the bikes are out today. Describe what Screen 1 shows then: the text and what the guest can do next. Say why this state helps.',
            'A clear text, such as “All bikes are out today.” A next step inside the scope, such as looking again tomorrow, refreshing the list or asking at the desk. It helps because an empty page looks broken. Text, next step and reason are worth a third each. Adding something out of scope: at most 70.',
          ),
          task(
            'Sort the four points in the AI’s reply: which ones help, and which go too far? Say what Matej does with them, and write one sentence for his next request.',
            'Helpful: the questions about the size and the empty room number; he answers them and updates the sketch. Too far: the loyalty card (a new feature) and the new button name (changes his decision, and nobody pays rent); he rejects both. The sentence forbids that. Each point is worth 15, what he does 20, the sentence 20.',
          ),
        ],
      },
      {
        title: 'Who comes to the rehearsal?',
        story: 'Thandi leads a choir in Durban and is sketching an app for her singers.',
        material: [
          {
            heading: 'Goal and scope',
            lines: [
              'Goal: a singer says whether they will come to the next rehearsal.',
              'In: a list of rehearsals, an answer form. Out: photos, messages, sheet music.',
            ],
          },
          {
            heading: 'Sketch',
            lines: [
              'Screen 1 “Rehearsals”: list (date, place), photos of the last concert, button “Answer”',
              'Screen 2 “My answer”: field “Name”, choice “Yes” or “No”, box “Write to the choir”, button “Next”',
              'Arrows: “Answer” → My answer. “Next” → Overview. (There are no other screens or arrows.)',
            ],
          },
          {
            heading: 'Reply of the AI that reviewed it',
            lines: [
              '“Can a singer change the answer later? I added a page for sheet music, as every choir needs one.',
              'What happens if the name is empty? I chose dark green and an elegant font for all the screens.”',
            ],
          },
        ],
        tasks: [
          task(
            'Compare the sketch with the scope. Which two parts go too far? Say why for each one, and what Thandi should do with them.',
            'The concert photos are out of scope. The box “Write to the choir” is a message, which is out as well. She removes both, or keeps them on a list for later. Each part with its reason is worth 40, what she does 20. Calling the list, the name or the choice out of scope costs 20.',
          ),
          task(
            'Follow a singer from the list to the end. Name two places where the path breaks or is unclear, and repair each one. Write your repairs as action → screen.',
            'Two of: “Next” leads to “Overview”, a screen that was never drawn; My answer has no way back to the list; “Next” does not say that the answer is sent. Repairs name an action and a screen, such as “Send answer” → Overview (drawn) or “Back” → Rehearsals. Each break is worth 25, each repair 25.',
          ),
          task(
            'No rehearsal is planned at the moment. Describe what Screen 1 shows then: the text and what the singer can do next. Say why this state helps.',
            'A clear text, such as “No rehearsals are planned right now.” A next step inside the scope, such as looking again later, refreshing the list or asking Thandi. It helps because an empty page looks broken. Text, next step and reason are worth a third each. Adding something out of scope: at most 70.',
          ),
          task(
            'Sort the four points in the AI’s reply: which ones help, and which go too far? Say what Thandi does with them, and write one sentence for her next request.',
            'Helpful: the questions about changing the answer and the empty name; she answers them and updates the sketch. Too far: the page for sheet music (out of scope) and the colour and font (too early, her decision); she rejects both. The sentence forbids that. Each point is worth 15, what she does 20, the sentence 20.',
          ),
        ],
      },
    ],
  },
});
