import { ask, defineWeeklyTest, task } from './define.js';

export const week2 = defineWeeklyTest({
  week: 2,
  choose: [
    {
      label: 'The six parts of the page',
      lessonIds: ['week-1-day-7'],
      questions: [
        ask(
          'Where on the page does this sentence belong: “I read the message, find the line and ask one precise question”?',
          'In the part on what to do when things go wrong.',
          [
            'In the part on the tasks you hand to the AI.',
            'In the part on the promise you make to yourself.',
            'In the part on your own role next to the AI.',
          ],
        ),
        ask(
          'In which part does this sentence belong: “I decide who may see customer data”?',
          'What I’ll keep, because it is a decision only you make.',
          [
            'What I’ll hand over, because the AI knows privacy law.',
            'When things go wrong, because privacy can cause errors.',
            'My promise, because it should be true at the very end.',
          ],
        ),
        ask(
          'Which part of the page should hold at least five entries, each with a check?',
          'My rules, because they are the part you act on daily.',
          [
            'My role, because it has to list each of your duties.',
            'My promise, because one promise is never quite enough.',
            'What I’ll keep, because most decisions belong to you.',
          ],
        ),
      ],
    },
    {
      label: 'What to hand to the AI',
      lessonIds: ['week-1-day-7'],
      questions: [
        ask(
          'You are building a booking page for a hair salon with an AI. Which decision stays with you?',
          'Which customer details the salon really needs to store.',
          [
            'How the code of a standard date picker should be laid out.',
            'What to call the helper that shows the opening times.',
            'How to write the usual warning for an empty form field.',
          ],
        ),
        ask(
          'Which task is the best one to hand to the AI?',
          'Drafting a standard contact form, which you then review.',
          [
            'Deciding which features your first users can do without.',
            'Choosing who may see the phone numbers that people enter.',
            'Confirming that its own payment code is safe to launch.',
          ],
        ),
        ask(
          'What makes a task a good one to hand to the AI?',
          'It follows a known pattern, and you can check the result.',
          [
            'It takes a long time, and you would rather skip the work.',
            'It needs facts about your users that only you have seen.',
            'It is too hard to check, so the AI is the best one to judge.',
          ],
        ),
      ],
    },
    {
      label: 'Your role next to the AI',
      lessonIds: ['week-1-day-7'],
      questions: [
        ask(
          'You asked the AI to write the tests, and one of them turns out to be wrong. Who is responsible for that?',
          'You are: you hand over the task, but you keep the result.',
          [
            'The AI is: it wrote the test, so the mistake belongs to it.',
            'Nobody is: a wrong test is normal and cannot be prevented.',
            'The user is: they should report what the test has missed.',
          ],
        ),
        ask(
          'Which sentence describes the role of a director who works with an AI?',
          'I decide what gets built and why, and I answer for it.',
          [
            'I type the requests, and the AI decides what the app needs.',
            'I check the spelling, and the AI answers for the rest of it.',
            'I wait for the result, and users decide if it is good.',
          ],
        ),
        ask(
          'The AI has seen a lot of code. What does it lack when you start a new project?',
          'Knowledge of your project, your users and your limits.',
          [
            'Examples of common code, such as forms, lists and menus.',
            'The ability to write code in more than one language.',
            'The patience to answer when you ask the same thing twice.',
          ],
        ),
      ],
    },
    {
      label: 'Words that leave a way out',
      lessonIds: ['week-1-day-7'],
      questions: [
        ask(
          'What makes this rule easy to dodge: “I usually read a change before I accept it”?',
          '“Usually”, as a skipped change never counts as breaking it.',
          [
            '“Read”, as nobody could ever check an action like that one.',
            '“Change”, as it should name the file and the line each time.',
            '“Before”, as a rule should name a day and never a moment.',
          ],
        ),
        ask(
          'Which version of “I’ll write good prompts” leaves no way out?',
          'Before I send a request, I name the goal and one limit.',
          [
            'I will write prompts that are properly thought through.',
            'I try to add the goal and the limits whenever possible.',
            'My prompts will be clear, complete and of high quality.',
          ],
        ),
        ask(
          'Why is “I’ll test properly” a weak rule?',
          'You can always claim that you did it, whatever you did.',
          [
            'Testing is a job for the AI, so it is no rule for you.',
            'A rule has to be long, and this one has too few words.',
            'It names an exact action, and a rule should leave it open.',
          ],
        ),
      ],
    },
    {
      label: 'One rule, one action',
      lessonIds: ['week-1-day-7'],
      questions: [
        ask(
          'A learner writes: “Before I stop for the day, I save my work and also tidy my chats and also update my notes.” What should change first?',
          'Split it, so each rule has one action you can keep or break.',
          [
            'Add “when possible”, so that a busy day does not break it.',
            'Remove the moment, so that the rule applies at any time of day.',
            'Shorten it to “I work tidily”, so that it is easy to remember.',
          ],
        ),
        ask(
          'Why should a rule name only one action?',
          'So you can tell exactly which action you kept or skipped.',
          [
            'So the whole page stays short enough to learn by heart.',
            'So the AI can follow the rule without asking a question.',
            'So you end up with more rules, as a long page looks serious.',
          ],
        ),
        ask(
          'Which of these is one rule with one action?',
          'Before I install a package, I open its page in the registry.',
          [
            'I read the change, run the app, save a copy and write a note.',
            'I plan the work, name the files and set the limits first.',
            'After each task I test, clean up my chats and thank the AI.',
          ],
        ),
      ],
    },
    {
      label: 'Getting help from an AI with your page',
      lessonIds: ['week-1-day-7'],
      questions: [
        ask(
          'What is a good way to use an AI while you write your manifesto?',
          'Ask which of your rules are vague, then fix them yourself.',
          [
            'Ask it for ten rules, and keep the ones that sound strong.',
            'Ask it to rewrite the page, so the rules sound professional.',
            'Ask it which rules other learners use, and copy the best.',
          ],
        ),
        ask(
          'You want feedback from an AI on a rule about your job. What do you do before you paste it?',
          'Replace the customer names and keys with made-up examples.',
          [
            'Paste it as it is, because a rule is only a short text.',
            'Ask the AI to forget the private details after it answers.',
            'Paste it in two halves, so that no chat has all the details.',
          ],
        ),
        ask(
          'The AI says that your manifesto is “perfect”. What do you do next?',
          'Test it against a hard moment, because praise proves little.',
          [
            'Save it as final, because the AI has seen many such pages.',
            'Ask the same AI twice more, and stop if it still agrees.',
            'Add more rules, because a perfect page needs to be longer.',
          ],
        ),
      ],
    },
    {
      label: 'When you break a rule',
      lessonIds: ['week-1-day-7'],
      questions: [
        ask(
          'You broke your rule “I ask for one change at a time” three times this week. What is the best next step?',
          'Find out why, then improve the check or change the rule.',
          [
            'Delete the rule, because three misses prove it is useless.',
            'Keep it as it is, and promise yourself to try much harder.',
            'Add five stricter rules, so that next week will go better.',
          ],
        ),
        ask(
          'Your rule says that you explain each change out loud. You work in a silent library, so you always skip it. What should you do?',
          'Change it to something you will do there, and note the reason.',
          [
            'Keep it unchanged, because you should stand by what you wrote.',
            'Keep it on the page, and skip it on the days you are there.',
            'Drop it, and accept changes unread while you work in the library.',
          ],
        ),
        ask(
          'What does a broken rule tell you?',
          'Its check is too weak, or the rule does not suit your work.',
          [
            'Rules do not help you, so you can stop writing them down.',
            'You lack discipline, so you should feel bad about the week.',
            'The AI has caused it, so you should switch to another one.',
          ],
        ),
      ],
    },
    {
      label: 'Versions of your page',
      lessonIds: ['week-1-day-7'],
      questions: [
        ask(
          'After learning Git, you want to improve a rule in your manifesto. What do you do with the page?',
          'Save a new version, with a line on what changed and why.',
          [
            'Overwrite the old text, because old versions only confuse.',
            'Leave it as it is, because your own rules should stay fixed.',
            'Start a blank page, so that the old rules do not influence you.',
          ],
        ),
        ask(
          'What do you write next to a new version of your page?',
          'One line on what changed, and the reason you changed it.',
          [
            'The full text of the old page, copied in below the new one.',
            'The name of the AI you used, and how long the change took.',
            'A score from one to ten, to show how good the page is now.',
          ],
        ),
        ask(
          'Why will a manifesto from Week 2 need changes later in the course?',
          'Git, databases and agents bring risks you have yet to meet.',
          [
            'The AI forgets old pages, so the text has to be new for it.',
            'The first rules are always wrong, because beginners guess.',
            'The editor deletes a page that has stayed the same too long.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'Why rules are written down',
      lessonIds: ['week-1-day-7'],
      tasks: [
        task(
          'Explain in your own words why a written rule works better than a good intention. Use one moment from your own work or study as an example.',
          'Says that the decision is made earlier, while calm, so it does not have to be made under pressure (tired, late, rushed), and gives one concrete moment. Without a concrete example: at most 60.',
        ),
        task(
          'A friend says: “I know all this already, so I have no need for written rules.” Answer your friend in two or three sentences, with an example.',
          'Says that knowing is easy when calm, but under pressure people skip checks they never decided on, and a written rule has already decided. Gives a concrete example. Without an example: at most 60.',
        ),
        task(
          'What happens to good habits late at night before a deadline? Explain how a written rule changes that, with an example.',
          'Under pressure people skip checks. A written rule makes the decision before the pressure comes, so there is nothing left to decide in the moment. Gives a concrete example. Without an example: at most 60.',
        ),
      ],
    },
    {
      label: 'The three pieces of a useful rule',
      lessonIds: ['week-1-day-7'],
      tasks: [
        task(
          'Name the three pieces of a useful rule, and say in a few words what each one is for.',
          'When: the moment it applies. What: the action you take. Check: how you know whether you kept it. Other words with the same meaning count. Each piece with its purpose is worth a third.',
        ),
        task(
          'A rule says only: “I run the app.” Name the two pieces that are missing, and explain why each one matters.',
          'Missing: the moment (when it applies, such as before accepting a change) and the check (how you know whether it was kept). Without the moment you never know when to act; without the check you cannot tell whether you kept it. Each piece with its reason is worth half.',
        ),
        task(
          'Explain the difference between a wish and a rule. Name everything a rule has that a wish lacks.',
          'A wish sounds good, but nobody can tell whether it was kept. A rule has a moment, a concrete action and a check. All three are needed; each missing one costs about a quarter.',
        ),
      ],
    },
    {
      label: 'The five topics your rules must cover',
      lessonIds: ['week-1-day-7'],
      tasks: [
        task(
          'Name the five topics your rules must cover. Add a few words on what each one protects you from.',
          'The five: context, small steps, checking claims, reviewing code, secrets and private data. Other words with the same meaning count. Each topic with a fitting reason is worth 20; a topic without a reason is worth 12.',
        ),
        task(
          'Write down the five topics your rules must cover, each with a question you could ask yourself about it.',
          'The five: context, small steps, checking claims, reviewing code, secrets and private data. Other words with the same meaning count. Each topic with a fitting question is worth 20; a topic without a question is worth 12.',
        ),
        task(
          'A learner has rules for context and for small steps only. Name the three topics that are missing, and say what could go wrong without each one.',
          'Missing: checking claims (invented packages, false “tests pass”), reviewing code (accepting changes nobody understands), secrets and private data (pasted keys or customer data). Each topic with a fitting problem is worth a third.',
        ),
      ],
    },
    {
      label: 'Hard moments and gaps',
      lessonIds: ['week-1-day-7'],
      tasks: [
        task(
          'What is a hard moment, and why do you test your rules against one?',
          'A realistic situation where keeping the rule costs time or comfort. A rule is only proven when keeping it costs something, and testing on paper shows weak or missing rules before the real moment comes. Both halves are needed.',
        ),
        task(
          'What is a gap in your rules, and what do you do when you find one? Give an example.',
          'A gap is a hard moment that none of the rules covers. Finding one is a good result: you write a new rule that closes it. Gives a fitting example. Each of the three pieces is worth about a third.',
        ),
        task(
          'Describe the three steps to test a rule on paper against a hard moment.',
          'Step 1: find the rule that covers the moment. Step 2: say what you would do now if you keep it. Step 3: look for the gap, which is a missing rule. Each step is worth a third; the order matters a little.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Judge rules by what happened', lessonIds: ['week-1-day-7'] },
      { label: 'Write a rule that works', lessonIds: ['week-1-day-7'] },
      { label: 'Find the gap and close it', lessonIds: ['week-1-day-7'] },
      { label: 'Decide what to do now', lessonIds: ['week-1-day-7'] },
    ],
    problems: [
      {
        title: 'The night before the demo',
        story:
          'Nadia is building a booking app for a yoga studio. The demo is tomorrow at 9:00. These are her rules, and this is what happened tonight.',
        material: [
          {
            heading: 'Nadia’s rules',
            lines: [
              '1. I’ll be careful with AI code.',
              '2. I ask for one change, run the app, then ask for the next.',
              '3. I try to keep private data safe.',
              '4. When I can, I check what the AI says.',
            ],
          },
          {
            heading: 'Tonight',
            lines: [
              '21:40 The booking form works. Nadia does not save a copy.',
              '22:05 She asks: “Add payments, and also fix the calendar, and also make it look modern.”',
              '22:20 The AI returns 420 lines and says: “Done! All tests pass.” She has seen no test run, and accepts.',
              '22:30 The calendar is empty. She pastes the error and the studio’s real customer list into the chat.',
              '22:45 The AI suggests a package she has never heard of. She installs it.',
            ],
          },
        ],
        tasks: [
          task(
            'Which of the four rules did Nadia clearly break, and which could she never be caught breaking? Use moments from the evening.',
            'Rule 2 was clearly broken at 22:05 (three changes in one request). Rules 1, 3 and 4 are wishes: careful, try and when I can leave a way out, so nobody can prove they were broken, even though the customer list and the unseen tests went against their aim. Rule 2 with its moment is worth 40, the three wishes with the reason 60.',
          ),
          task(
            'Rewrite two of her weak rules so that this evening would have gone differently. Give each one a moment, one action and a check.',
            'Two rules made from rules 1, 3 or 4, each with a moment, one concrete action and a check, and each would have stopped something in the log (for example: replace real customer data before pasting; believe a test result only after seeing it run; accept only code she can explain). One good rule only: at most 50.',
          ),
          task(
            'Something went wrong that none of her rules covers, not even loosely. Name this gap, and write the rule that closes it.',
            'Best answer: no saved working copy at 21:40, so there is nothing to go back to; the rule saves a copy at a named moment, such as before each large request. Installing an unknown package without looking it up is also a fair gap. The gap is worth 40, a rule with a moment and an action 60.',
          ),
          task(
            'It is 22:50. What should Nadia do now, in order? Give at least four steps, and say why the first one comes first.',
            'At least four sensible steps in order, with a reason for the first. Expected content: stop adding changes; get back to a working booking form (undo the change, as no copy exists); deal with the customer list in the chat (delete the chat, tell the studio); remove or look up the unknown package; show only what works in the demo. “Ask the AI to fix it all” is a serious fault.',
          ),
        ],
      },
      {
        title: 'The address nobody asked for',
        story:
          'Karim is building a loan app for a school library with an AI. This is his page, and this is what happened.',
        material: [
          {
            heading: 'Karim’s page',
            lines: [
              'My role: The AI builds it. I give the ideas.',
              'What I’ll hand to the AI: Everything that takes time: the code, the design, and which data we store.',
              'What I’ll keep: The name and the colours.',
              'My rule: If the AI says it works, I move on.',
            ],
          },
          {
            heading: 'What happened',
            lines: [
              'Week 1: The AI adds a field for the home address of each pupil. It says: “This is standard for library apps.” Karim accepts it.',
              'Week 2: The school enters 140 pupils, with their addresses.',
              'Week 3: The app never uses the address. A parent writes: “Why does the school app store where my child lives?”',
            ],
          },
        ],
        tasks: [
          task(
            'Show how the words on Karim’s page led to the problem. Name at least two places on the page, and link each one to what happened.',
            'Two or more of: “which data we store” is on the list to hand over; his role gives the building to the AI and leaves him without responsibility; he keeps only the name and colours; the rule “if the AI says it works, I move on” let the claim “this is standard” pass unchecked. Each is linked to the address field. One place only: at most 50.',
          ),
          task(
            'Repair his rule “If the AI says it works, I move on.” Write a rule with a moment, one action and a check that would have made him question “This is standard”.',
            'A rule with a moment, one concrete action and a check, and it would really have caught the claim (for example: before I believe that something is standard, I look for a source; before I accept a change, I list its new fields and say what each is for). A vague rule: at most 40.',
          ),
          task(
            'Nothing on his page protects the pupils’ data. Describe this gap, and write the rule that closes it.',
            'The gap: no rule about private data, so personal data was collected without a reason. The rule names a moment and an action, such as writing down why each personal field is needed before it is added, or leaving out fields without a use. The gap is worth 40, the rule 60.',
          ),
          task(
            'What should Karim do this week about the stored addresses? Give the steps in order, then write his reply to the parent (3 to 5 sentences).',
            'Steps: stop collecting, tell the school, delete the stored addresses (backups too, if named) and remove the field, check for other unneeded data. The reply is honest: says what was stored, that it was not needed, what happens now and by when, with an apology or a contact. Blaming the AI or denying it is a serious fault. Steps or reply missing: at most 50.',
          ),
        ],
      },
      {
        title: 'Four weeks later',
        story:
          'Elif has worked with her manifesto for four weeks and kept a log. She wants to save a better version today.',
        material: [
          {
            heading: 'Elif’s rules and her log',
            lines: [
              '1. “I explain each change out loud before I accept it.” Skipped 9 of 12 times. She works in a shared office.',
              '2. “I start a fresh chat for each task.” Always kept, but she retypes her project rules each time, about 15 minutes.',
              '3. “I check every package in the registry.” Kept 2 of 2 times.',
              '4. “I never paste secrets.” Broken once, yesterday: a screenshot in the chat showed the key of her weather service. The key is still in use.',
              '5. “I work carefully.” Always kept.',
            ],
          },
          {
            heading: 'Also in week 4',
            lines: [
              'The AI told her to run a script from a website she did not know. It was no package, so she ran it.',
            ],
          },
        ],
        tasks: [
          task(
            'In the log, rule 5 looks like the best rule and rule 1 like the worst. Explain why the log misleads her about both.',
            'Rule 5 names no moment, action or check, so it can never be broken and “always kept” proves nothing. Rule 1 is clear and useful: the log shows honestly that it does not fit a shared office, so its form needs a change, not its aim. Each rule is worth half.',
          ),
          task(
            'Rewrite rules 1 and 2 so that Elif can keep them where she works, without losing what they are for. Give each one a check.',
            'Rule 1: a way to explain each change that works in a shared office, such as writing one sentence before accepting. Rule 2: still a fresh chat for each task, with the project rules kept in a saved note she pastes. Each has a moment, an action and a check. One rule only: at most 50.',
          ),
          task(
            'Find the gap that week 4 shows, and write the rule that closes it.',
            'Gap: code from an unknown source that is not a package, such as a script from a website, is not covered. The rule names a moment and an action (before running a script, she reads it, finds its source and does not run what she cannot explain). The gap is worth 40, the rule 60.',
          ),
          task(
            'What should Elif do first today, before she improves any rule? Give the steps in order, and explain why it is urgent.',
            'The key in the screenshot comes first. She revokes or replaces the key at the weather service, puts the new one in place, and looks for misuse; the script she ran is a fair second. Urgent because the key still works for anyone who has seen it. Deleting only the chat or screenshot is not enough: at most 40. Another first choice: at most 30.',
          ),
        ],
      },
    ],
  },
});
