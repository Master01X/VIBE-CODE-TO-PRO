import { ask, defineWeeklyTest, task } from './define.js';

export const week1 = defineWeeklyTest({
  week: 1,
  choose: [
    {
      label: 'It predicts, it does not know',
      lessonIds: ['week-1-day-1'],
      questions: [
        ask(
          'What did a language model learn to do during its training?',
          'To predict which text is most likely to come next.',
          [
            'To look up each answer in a list of checked facts.',
            'To run a program and report what really happened.',
            'To reason about each problem the way an expert does.',
          ],
        ),
        ask(
          'Your request is unusual, and the AI has no pattern for it. What will it most likely do?',
          'Write a likely answer that sounds as sure as always.',
          [
            'Stop and tell you that it has never seen such a request.',
            'Search its records until it finds the one true answer.',
            'Ask you for an example before it writes a single line.',
          ],
        ),
        ask(
          'Why does the AI write a function like “is this number even?” so well?',
          'It has seen that pattern a great many times before.',
          [
            'It works out the mathematics from the start each time.',
            'It tests the function in secret before it shows it to you.',
            'It keeps a finished copy of each function you may need.',
          ],
        ),
      ],
    },
    {
      label: 'What fits on the desk',
      lessonIds: ['week-1-day-1'],
      questions: [
        ask(
          'What is the context window, if you picture the AI at a desk?',
          'The most text that fits on the desk at any one time.',
          [
            'The drawer where it keeps the chats you had last week.',
            'The part of the desk that only the tool maker can see.',
            'The list of files it is allowed to change on your computer.',
          ],
        ),
        ask(
          'A new chat knows nothing about the project you discussed yesterday. Why?',
          'The new chat starts with an empty desk, so give it again.',
          [
            'The AI needs one night to learn what you told it that day.',
            'The project was too large, so the AI deleted all of it.',
            'The AI only remembers a project once the code has run.',
          ],
        ),
        ask(
          'What does a very long prompt use up?',
          'More of the token budget, and with many tools more money.',
          [
            'More of your disk space, as each prompt is saved as a file.',
            'More of the training data, so later answers become shorter.',
            'Nothing at all, because the AI reads any length equally well.',
          ],
        ),
      ],
    },
    {
      label: 'Chat assistants and agents',
      lessonIds: ['week-1-day-1'],
      questions: [
        ask(
          'What can a coding agent do that a plain chat assistant leaves to you?',
          'Edit your files and run commands, then react to the result.',
          [
            'Understand your business rules before you explain them.',
            'Promise that the code it writes will be free of mistakes.',
            'Give you the same answer each time you ask a question.',
          ],
        ),
        ask(
          'What is a special risk of an agent that works in a loop?',
          'It can change many files fast, also ones you want left alone.',
          [
            'It gets tired after some hours and starts to skip its steps.',
            'It only answers with text, so you have to copy the code over.',
            'It stops at the first error, so you have to start all over.',
          ],
        ),
        ask(
          'You paste code into a tool, it replies with text, and you copy the answer back. Which kind of tool is this?',
          'A chat assistant, because you move the code yourself.',
          [
            'A coding agent, because it has written code for you.',
            'A coding agent, because it has read the code you pasted.',
            'A chat assistant, because it runs the code before replying.',
          ],
        ),
      ],
    },
    {
      label: 'Same question, different answers',
      lessonIds: ['week-1-day-1'],
      questions: [
        ask(
          'You ask the same question in two fresh chats and get two different functions. What does that show?',
          'The AI picks among likely answers, with some chance in it.',
          [
            'One of the chats is broken, so you should report the fault.',
            'The second answer is better, as the AI has learned from the first.',
            'The first answer was wrong, or the AI would have repeated it.',
          ],
        ),
        ask(
          'A prompt that worked yesterday gives a poor result today. What is the best explanation?',
          'Answers vary from one run to the next, so check each one.',
          [
            'The AI is annoyed, because you asked the same thing again.',
            'Prompts wear out, so each one should only be used one time.',
            'The AI has forgotten the good answer it learned yesterday.',
          ],
        ),
        ask(
          'Two answers to one question look different. How do you find out which one is good?',
          'Run both of them, and check what they really do.',
          [
            'Take the longer one, because it has more detail.',
            'Take the one that explains itself with more confidence.',
            'Ask a third time, and take the one that comes up twice.',
          ],
        ),
      ],
    },
    {
      label: 'A demo or a product',
      lessonIds: ['week-1-day-2'],
      questions: [
        ask(
          '“Build me an Uber clone” gives you a few good-looking screens. What do you have?',
          'A demo: it looks like the product, with little behind it.',
          [
            'A first version that only needs a logo and a few users.',
            'A finished app, because the AI has read all about Uber.',
            'A walking skeleton, because all the main screens are there.',
          ],
        ),
        ask(
          'What is the real problem with a one-line request for a huge app?',
          'Nobody has decided the hundreds of details behind it.',
          [
            'The AI types too slowly to finish an app of that size.',
            'The AI refuses to copy an app that belongs to a company.',
            'One line has too few tokens for the AI to begin its work.',
          ],
        ),
        ask(
          'An app works as long as payment succeeds and the user stays online. What was it built for?',
          'Only the happy path, where everything goes right.',
          [
            'Only the edge cases, which are rare in daily use.',
            'Only the skeleton, which leaves payments for later.',
            'Only the reviewers, who look at each payment by hand.',
          ],
        ),
      ],
    },
    {
      label: 'The walking skeleton',
      lessonIds: ['week-1-day-2'],
      questions: [
        ask('What is a walking skeleton?', 'The thinnest version that works from start to end.', [
          'A drawing of all the screens, before any code exists.',
          'A full version with all features, but without design.',
          'The part of the code that the AI wrote without errors.',
        ]),
        ask(
          'Which one is a walking skeleton for a taxi app?',
          'A rider sends a request, and a driver can accept it.',
          [
            'A map with moving cars, and buttons that do nothing yet.',
            'A complete payment system, with the rides added later on.',
            'A sign-up page for riders, drivers, partners and staff.',
          ],
        ),
        ask(
          'Your walking skeleton works. What do you do next?',
          'Add one thing, and make sure that it all still works.',
          [
            'Add accounts, maps and payments together in one request.',
            'Throw it away, and ask for the full product right after it.',
            'Leave it alone until the design of each screen is final.',
          ],
        ),
      ],
    },
    {
      label: 'Where AI is strong and weak',
      lessonIds: ['week-1-day-3'],
      questions: [
        ask(
          'Which task is the AI most likely to do well?',
          'Turning a list of names from one common format to another.',
          [
            'Knowing which customers of your shop should get a discount.',
            'Choosing the structure of an app from your plans for next year.',
            'Judging whether your login page would stand up to an attacker.',
          ],
        ),
        ask(
          'Why does the AI often write insecure code?',
          'Its training data is full of code that is insecure.',
          [
            'It wants to finish early, so it leaves the hard part out.',
            'It has been told to keep security problems to itself.',
            'It can only write secure code in the newest languages.',
          ],
        ),
        ask(
          'In a big project, the AI writes a function that you already have in another file. Why?',
          'The whole project is too big for it to see at one time.',
          [
            'It thinks that two copies are safer than a single one.',
            'It wants to replace your version with one of its own.',
            'It has read your function and decided it was too short.',
          ],
        ),
      ],
    },
    {
      label: 'How much checking a change needs',
      lessonIds: ['week-1-day-3'],
      questions: [
        ask(
          'Which change needs the most careful review?',
          'A page that saves the card details of your customers.',
          [
            'A button that changes from light blue to a darker blue.',
            'A heading that now has a new and slightly longer text.',
            'A list that now shows ten entries on a page, up from five.',
          ],
        ),
        ask(
          'How do you decide how long to check a piece of AI work?',
          'By the harm it could do if it turned out to be wrong.',
          [
            'By the number of minutes the AI needed to write it.',
            'By how sure the AI sounds when it explains the work.',
            'By how many lines it has, whatever those lines may do.',
          ],
        ),
        ask(
          'The AI has written tests for your function. Why should you read them?',
          'Weak tests pass easily and make you feel safe for no reason.',
          [
            'Tests by an AI always fail, so you have to repair each one.',
            'Tests change your function, so you may lose what you wrote.',
            'Reading them is the only way to make the computer run them.',
          ],
        ),
      ],
    },
    {
      label: 'Kinds of hallucination',
      lessonIds: ['week-1-day-4'],
      questions: [
        ask(
          'The error says that numbers.flatten is no function. What most likely happened?',
          'The AI made up a method that sounds right but is missing.',
          [
            'The list of numbers was too long for the computer to read.',
            'You forgot to save the file before you ran it a second time.',
            'The internet connection failed while the program was running.',
          ],
        ),
        ask('What is a hallucination?', 'A fluent and confident answer that is false.', [
          'A slow answer that arrives in several pieces.',
          'An honest answer in which the AI admits a gap.',
          'A correct answer that is written in poor style.',
        ]),
        ask(
          'An agent writes “all tests pass”, but it never ran them. Which kind of hallucination is this?',
          'A false claim about its own work, so run them yourself.',
          [
            'An outdated interface, so install the older version again.',
            'A fake package, so look the name up in the registry first.',
            'An invented method, so search for it in the official docs.',
          ],
        ),
      ],
    },
    {
      label: 'Your three hats',
      lessonIds: ['week-1-day-5'],
      questions: [
        ask(
          'You decide that version 1 has no chat feature. Which hat are you wearing?',
          'Product owner, because you decide what gets built and why.',
          [
            'Architect, because you decide how the parts fit together.',
            'Reviewer, because you decide which change gets accepted.',
            'Tutor, because you explain to the AI what a chat feature is.',
          ],
        ),
        ask(
          'You decide that all data lives in one place. Which hat are you wearing?',
          'Architect, because you decide how the parts fit together.',
          [
            'Product owner, because you decide which problem is solved.',
            'Reviewer, because you decide if a change is good enough.',
            'Tester, because you decide which odd inputs to try out.',
          ],
        ),
        ask(
          'You ask: “Did it change anything else?” Which hat are you wearing?',
          'Reviewer, because you decide what gets accepted.',
          [
            'Product owner, because you decide what users need.',
            'Architect, because you decide where the data will live.',
            'Designer, because you decide how each page will look.',
          ],
        ),
      ],
    },
    {
      label: 'The Seven Principles at work',
      lessonIds: ['week-1-day-5'],
      questions: [
        ask(
          'You ask for accounts, payments and notifications in one request. Which principle do you break?',
          'Principle 3: Small steps, always working.',
          [
            'Principle 7: Security is not optional.',
            'Principle 1: AI doesn’t read minds.',
            'Principle 5: Context is a resource.',
          ],
        ),
        ask(
          'The AI says “fixed!”, and you repeat the steps that caused the bug. Which principle do you follow?',
          'Principle 6: Trust, then verify.',
          [
            'Principle 2: You own the architecture.',
            'Principle 3: Small steps, always working.',
            'Principle 1: AI doesn’t read minds.',
          ],
        ),
        ask(
          'You start a fresh chat with a short summary of your project. Which principle do you follow?',
          'Principle 5: Context is a resource.',
          [
            'Principle 6: Trust, then verify.',
            'Principle 2: You own the architecture.',
            'Principle 7: Security is not optional.',
          ],
        ),
      ],
    },
    {
      label: 'Reading an error message',
      lessonIds: ['week-1-day-5'],
      questions: [
        ask(
          'An error ends with “at showUser (app.js:14:22)”. Where do you look first?',
          'In the file app.js, on line 14.',
          [
            'In the file app.js, on line 22.',
            'In the 14th file of the project.',
            'In line 14 of the file showUser.',
          ],
        ),
        ask(
          "The error says “Cannot read properties of undefined (reading 'name')”. What went wrong?",
          'The code looked for a name in something that was empty.',
          [
            'The code found two names and could only use one of them.',
            'The code read a name that was too long for the screen.',
            'The code has a file name that the computer cannot open.',
          ],
        ),
        ask(
          'What is the best first step when you see an error message?',
          'Read what kind of error it is, and which line it names.',
          [
            'Paste it into the chat and accept whatever comes back.',
            'Undo all the work of the day and begin from the start.',
            'Close the program and run it again until it disappears.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'Context and what follows from it',
      lessonIds: ['week-1-day-1'],
      tasks: [
        task(
          'Explain what context is, and name the three things that follow from it when you work with an AI.',
          'Context is all the text the AI can see right now (the desk). What follows: it knows nothing about your project unless you show it; it forgets between chats; early details fade in a long chat. The meaning and each consequence are worth a quarter each.',
        ),
        task(
          'A friend says: “The AI forgot my rule from this morning. It must be broken.” Explain two different reasons why this can happen, and what your friend can do about each.',
          'Reason 1: it is a new chat, which starts with an empty desk; give the rule again or keep it in a file. Reason 2: the chat is long, so early details have faded or were dropped; repeat the rule or start a fresh chat with a short summary. Each reason with its remedy is worth half.',
        ),
        task(
          'What can the AI see when it writes its next answer? Name at least three things, and explain what happens with a fact that is missing.',
          'It sees any three of: hidden instructions from the tool, your messages in this chat, its own earlier replies, and files or code the tool has loaded. A missing fact does not exist for it, so it invents a likely one. Three things are worth 60, the missing fact 40.',
        ),
      ],
    },
    {
      label: 'The six groups of questions',
      lessonIds: ['week-1-day-2'],
      tasks: [
        task(
          'Name the six groups of questions a senior developer asks before writing code. Give one example question for each group.',
          'Who, What, Data, Rules, Failure, Scope. Other words with the same meaning count. Each group with a fitting question is worth a sixth; a group without a question is worth half of that.',
        ),
        task(
          'You want to build an app that lends out tools to neighbours. Ask one useful question from each of the six groups.',
          'One fitting question about the tool-lending app for each of: Who (users), What (the most important thing), Data (what is stored, who sees it), Rules (limits, how long), Failure (tool is broken or late), Scope (smallest version, what is left out). Each is worth a sixth. Questions that fit any app at all: at most 60.',
        ),
        task(
          'Which six areas does nobody decide in the request “build me a shop”? Name each area, and one detail the AI would guess in it.',
          'Who, What, Data, Rules, Failure, Scope, or the same in other words. Each with one believable guess, such as the currency, where orders are stored, or what happens when a payment fails. Each area with a detail is worth a sixth.',
        ),
      ],
    },
    {
      label: 'Checking a package you do not know',
      lessonIds: ['week-1-day-4'],
      tasks: [
        task(
          'The AI tells you to install a package you have never heard of. Name at least four things you check first, and explain why skipping this is dangerous.',
          'Four of: it exists on the official registry, weekly downloads, when it was published or updated, a linked repository with real activity, whether you need a package at all. The danger: attackers publish malware under names that AI tools make up. The checks are worth 60, the danger 40.',
        ),
        task(
          'Explain how an attacker can profit from a package name that an AI has made up, and how you protect yourself. Name at least two checks.',
          'AI tools suggest the same invented name again and again; the attacker publishes a harmful package under that name; people install it without looking. Protection: two or more of registry, downloads, age or updates, repository, asking if it is needed. The attack is worth 60, the checks 40.',
        ),
        task(
          'A package was published last week and has 12 downloads. What do you conclude, what else do you look at, and what other way out do you have?',
          'It is suspicious, because real packages that people use have many downloads and a history. Also looks at the linked repository or the last updates. Way out: do it without a package, or choose a well-known one. Each of the three is worth a third.',
        ),
      ],
    },
    {
      label: 'Reviewing what the AI hands you',
      lessonIds: ['week-1-day-5'],
      tasks: [
        task(
          'Describe how you review a change by the AI, from the first step to your decision. Name at least five steps.',
          'Five of the six steps: run it, read what changed, ask for an explanation, check the scope (did it touch other things), check the edges, decide (accept, revise or reject). The order may differ a little, but the decision comes last. Each step is worth a fifth.',
        ),
        task(
          'What is the comprehension test, and what do you do when you fail it? Explain why this matters for the next bug.',
          'The test: can you say what the change does, and what would break if you deleted it? If not, do not accept yet; ask the AI to teach you first. It matters because code you cannot explain makes the next bug a mystery. Each of the three is worth a third.',
        ),
        task(
          'Explain the difference between a vending-machine user and a director. Describe what each of them does when the code breaks.',
          'The vending-machine user types a wish and accepts code without understanding; when it breaks, they paste the error and hope. The director decides, understands before accepting, finds the cause and asks a precise question. The difference is worth half, what each does when it breaks the other half.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Find what the AI decided for you', lessonIds: ['week-1-day-6'] },
      { label: 'Write a request the AI can build', lessonIds: ['week-1-day-2', 'week-1-day-6'] },
      { label: 'Check what the AI claims', lessonIds: ['week-1-day-3', 'week-1-day-4'] },
      { label: 'Decide what happens with the work', lessonIds: ['week-1-day-5'] },
    ],
    problems: [
      {
        title: 'The bakery order page',
        story:
          'Sara asked an AI for an order page for her bakery in Penang. She wants to put it online tonight.',
        material: [
          { heading: 'Sara’s request', lines: ['“Make me an order page for my bakery.”'] },
          {
            heading: 'What came back',
            lines: [
              'A form with six cakes that Sara has never baked, with prices in US dollars.',
              'The orders are gone when the page is refreshed.',
              'A customer can order 0 cakes, or 500.',
              'It needs a package called “cake-order-helper-pro”.',
              'The AI says: “Done! I tested everything. The page is ready for real orders.”',
            ],
          },
          {
            heading: 'What Sara knows but never said',
            lines: [
              'She sells in ringgit, bakes at most 20 cakes a day and is closed on Mondays.',
              'Most customers order on their phones.',
            ],
          },
        ],
        tasks: [
          task(
            'Name four decisions the AI made without asking Sara. Say which of them are real defects, and which are only a wrong guess.',
            'Four of: currency, sample cakes, orders not saved, no limits on the number, a package she does not know, nothing about Mondays or phones. Real defects: orders that vanish, and 0 or 500 cakes. Wrong guesses: dollars, sample cakes. Four decisions are worth 60, the sorting with a reason 40.',
          ),
          task(
            'Write the request Sara should send for a first version. Use what she knows, and say what is left out.',
            'A specific request with: what a customer can do, her own cakes and ringgit, saving the orders, at most 20 cakes a day, closed on Mondays, works on phones, bad input such as 0, and a line on what is not included (such as payment or accounts). Vague requests: at most 40. No line on what is left out: at most 75.',
          ),
          task(
            'The AI says: “I tested everything.” Describe three checks Sara makes herself, and what each one would show her.',
            'Three concrete checks that fit the case, each with what it shows. For example: refresh after an order and see whether it is still there; order 0 and 500 cakes; look the package up in the registry (does it exist, downloads, age); open it on a phone. “Ask the AI whether it is right” is no check. Each check with what it shows is worth a third.',
          ),
          task(
            'Should Sara accept this work, ask for changes or reject it? Give your reasons, and name her next small step.',
            'Not to be accepted or put online tonight. Asking for changes and rejecting both count, with reasons from the case (lost orders, no limits, unknown package). The next step is one small thing that leaves the page working. Asking for everything at once: at most 60. Accepting it: at most 20.',
          ),
        ],
      },
      {
        title: 'The gym that shows too much',
        story:
          'Omar asked an AI for an app in which members book gym classes. He tried it with two friends.',
        material: [
          { heading: 'Omar’s request', lines: ['“Build an app where members can book classes.”'] },
          {
            heading: 'What came back',
            lines: [
              'Every member can see the names and phone numbers of all the others.',
              'A class can be booked by any number of people.',
              'The home page now has a new design, although Omar asked for none.',
              'The AI says: “Nobody can book the same class twice. I ran it ten times.”',
            ],
          },
          {
            heading: 'What happened next',
            lines: [
              'Omar booked a class and tried to book it again. The app stopped with this error:',
              'TypeError: bookings.contains is not a function at book (app.js:31:16)',
            ],
          },
          {
            heading: 'What Omar knows but never said',
            lines: ['A class has 15 places. Members may cancel until two hours before it starts.'],
          },
        ],
        tasks: [
          task(
            'Name three decisions the AI made without asking Omar. Which one could hurt people the most, and why?',
            'Three of: everyone sees names and phone numbers, no limit on places, a new home page, no way to cancel. The phone numbers hurt the most, because private data is open to every member. The decisions are worth 60, the choice with a reason 40.',
          ),
          task(
            'Write the request Omar should send for the booking part. Cover who sees what, the rules of the gym and what is left out.',
            'A specific request with: a member books a class, 15 places at most, no double booking, cancelling until two hours before, a member sees only their own bookings, what happens when a class is full, and a line on what is not included. Vague requests: at most 40. Nothing about who sees what: at most 60.',
          ),
          task(
            'What does the error tell Omar about the AI’s claim? Explain what the message means, where he looks, and how he finds the right method.',
            'The claim is false: the check for double bookings crashes, so it cannot have run ten times as stated. “contains” does not exist here; the AI made it up. He looks in app.js, line 31, and finds the real method (such as includes) in the official docs, then books twice again. Claim, message with place, and method are worth a third each.',
          ),
          task(
            'Should Omar keep the new home page and the booking code? Decide for each one, give your reasons, and name his next small step.',
            'Home page: an unrequested change, so he rejects it, or keeps it only after a deliberate review. Booking code: not accepted as it is, because it crashes and shows private data. The next step is one small thing, best the private data or the crash first. Both decisions with reasons are worth 70, the step 30.',
          ),
        ],
      },
      {
        title: 'The Friday discount',
        story: 'Ravi runs an online shop and asked an AI to add his discount to the checkout.',
        material: [
          { heading: 'Ravi’s request', lines: ['“Add our discount to the checkout.”'] },
          {
            heading: 'The real rule, which Ravi kept in his head',
            lines: [
              'Orders over RM100 get 10% off, only on Fridays, and never together with a gift card.',
            ],
          },
          {
            heading: 'What came back',
            lines: [
              'Every order of RM100 or more gets 10% off, on every day of the week.',
              'Gift cards are not mentioned anywhere.',
              'The AI also changed the login page.',
              'The AI says: “The discount works, and all tests pass.” Ravi has seen no test.',
            ],
          },
        ],
        tasks: [
          task(
            'Compare the result with the real rule. Name every place where the AI guessed, and explain why it had to guess.',
            'Guesses: every day and not only Friday; from RM100 on and not over RM100; nothing about gift cards; also the login page was changed without being asked. It had to guess because the rule was only in Ravi’s head and not in the request. The guesses are worth 70, the reason 30.',
          ),
          task(
            'Write the request Ravi should send. Leave the AI nothing to guess about the rule, and protect the rest of the shop.',
            'States all parts: over RM100 (exactly RM100 gets none), 10% off, only on Fridays, never with a gift card. Says that nothing else may change, such as the login page. Good extras: which day counts, an example with numbers. A missing part of the rule costs about a quarter.',
          ),
          task(
            'Write at least four test cases for the discount. Give the amount, the day, gift card or none, and the price you expect.',
            'Four cases with the right price, for example: RM150, Friday, no card: 135. RM150, Friday, gift card: 150. RM150, Monday, no card: 150. RM100, Friday, no card: 100. The limit at exactly RM100 has to be there; without it: at most 75. Wrong prices cost a quarter each. Gift card value itself does not matter.',
          ),
          task(
            'What does Ravi do with this change, and what does he do about the login page? Give your reasons, and name his next small step.',
            'He does not accept it: the rule is wrong and it handles money, which needs careful review. The login page was not part of the task, so that change is undone or at least read closely, as it concerns security. The next step is one small thing, such as undoing it and asking for the discount alone. Accepting it: at most 20.',
          ),
        ],
      },
    ],
  },
});
