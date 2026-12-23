import { ask, defineWeeklyTest, task } from './define.js';

export const week17 = defineWeeklyTest({
  week: 17,
  choose: [
    {
      label: 'Why AI projects tangle',
      lessonIds: ['week-10-day-1'],
      questions: [
        ask(
          'A project has grown to 80 files. Why does the AI now add code that clashes with older parts?',
          'It sees only some of the files and guesses at the rest.',
          [
            'It gets slower with each file and skips the final check.',
            'It has learned a newer style and refuses to use the old one.',
            'It wants the older parts to be deleted, so it ignores them.',
          ],
        ),
        ask(
          'In a very long chat, the AI suddenly breaks a rule you set at the start. What is the likely cause?',
          'Early details can fade as the conversation gets longer.',
          [
            'The AI is testing whether you still remember your rules.',
            'Rules in a chat stop working once a file has been saved.',
            'The AI has found a better rule and will explain it later.',
          ],
        ),
        ask(
          'Each change in a project looked fine, yet together they are a mess. How can that happen?',
          'No shared rules were written down, so each went its own way.',
          [
            'A project always becomes a mess once it has enough users.',
            'The AI mixes up changes when they are made on different days.',
            'Small changes do harm, so one large change would be better.',
          ],
        ),
      ],
    },
    {
      label: 'Signs that you should pause',
      lessonIds: ['week-10-day-1'],
      questions: [
        ask(
          'Which of these is a sign to stop adding features and look into the project?',
          'The same bug has come back after three different fixes.',
          [
            'A new feature needed changes in two files and one test.',
            'The AI asked you a question before it started the task.',
            'A test failed once, and the next small fix made it pass.',
          ],
        ),
        ask(
          'You asked for a change in one file, and the AI changed seven. What is the best reaction?',
          'Stop and find out why the other six files were changed.',
          [
            'Accept it, because the AI knows which files belong together.',
            'Start the project again, because it is beyond repair now.',
            'Ask for the next feature, and look at the files at the end.',
          ],
        ),
        ask(
          'Each time you fix the search, the filter breaks. Each time you fix the filter, the search breaks. What does this suggest?',
          'The two parts depend on each other in a way you missed.',
          [
            'The two parts need more patches until both are stable.',
            'The AI has too little practice, so use another AI tool.',
            'The app has reached its full size, so one part has to go.',
          ],
        ),
      ],
    },
    {
      label: 'Symptom, workaround and cause',
      lessonIds: ['week-10-day-1'],
      questions: [
        ask(
          'A shop shows the total “NaN” for some orders. A developer now hides the total when it is “NaN”. What has been done?',
          'The symptom is hidden, and the cause is still there.',
          [
            'The cause is fixed, because the wrong total is gone now.',
            'The cause is found, because “NaN” names the faulty line.',
            'The bug is documented, because hiding it leaves a record.',
          ],
        ),
        ask(
          'An app crashes each night, so a script restarts it each morning. What is the script?',
          'A workaround: it eases the problem and leaves the cause.',
          [
            'A root cause: it explains why the app stops each night.',
            'A regression: it breaks something that worked before.',
            'A full repair: the app is back, so nothing is left to do.',
          ],
        ),
        ask(
          'Users report: “The page stays white after I log in.” What is this report?',
          'A symptom: it tells what users see, but not the reason.',
          [
            'A root cause: it names the page where the mistake was made.',
            'A diagnosis: it shows that the login code must be repaired.',
            'A workaround: it tells users to stay on the page and wait.',
          ],
        ),
      ],
    },
    {
      label: 'What belongs in which project note',
      lessonIds: ['week-10-day-2'],
      questions: [
        ask(
          'In three months, someone will ask why you chose one database for all shops. Where should the answer be?',
          'In the decision log, with the reason and the drawbacks.',
          [
            'In the task prompt, with the goal of the change that day.',
            'In the list of technical debt, with the other open repairs.',
            'In the project rules, with the commands that run the tests.',
          ],
        ),
        ask(
          'Where does this line belong: “Change the label of the save button to Send”?',
          'In the task prompt, because it is the goal of one change.',
          [
            'In the project rules, because later changes must obey it.',
            'In the architecture overview, because a button is a module.',
            'In the technical debt, because labels may change again.',
          ],
        ),
        ask(
          'You leave a slow report as it is for now, on purpose. What do you write down?',
          'A technical debt entry: what is slow, and when to return.',
          [
            'A new project rule: reports in this app are always slow.',
            'Nothing at all: a problem you accept is no longer one.',
            'A line in the overview: nobody owns the report module.',
          ],
        ),
      ],
    },
    {
      label: 'Modules with one clear job',
      lessonIds: ['week-10-day-2'],
      questions: [
        ask(
          'In a clinic app, the billing module creates invoices, and the calendar module manages visits. Where does a fee for late payment belong?',
          'In billing, because the fee is part of the amount owed.',
          [
            'In the calendar, because the fee depends on a certain date.',
            'In both, so that each one works when the other one fails.',
            'In a new module, because each rule needs its own folder.',
          ],
        ),
        ask(
          'Two modules both calculate the delivery price, with different results. What is the best step?',
          'Let one of them own the price, and let the other ask it.',
          [
            'Keep both, and show the customer the lower of the prices.',
            'Add a third calculation that takes the average of the two.',
            'Keep both, and let each developer use the one they prefer.',
          ],
        ),
        ask(
          'What is a good reason to split one file into two?',
          'It does two jobs that change for different reasons.',
          [
            'It has passed 300 lines, which is the limit for a good file.',
            'It is the oldest file, and old files should be made smaller.',
            'It is opened very often, and two files are safer than one.',
          ],
        ),
      ],
    },
    {
      label: 'Project rules you can check',
      lessonIds: ['week-10-day-2'],
      questions: [
        ask(
          'Which project rule can a reviewer check with a clear yes or no?',
          'Write down a reason for each new package you add.',
          [
            'Keep the code as clean and as modern as possible.',
            'Use the best practices when you work on this app.',
            'Take special care when you change important files.',
          ],
        ),
        ask(
          'The AI does little with your rule “handle errors well”. How do you improve the rule?',
          'Name the action: show the user a message and log the error.',
          [
            'Make it stronger: handle errors VERY well, in all the files.',
            'Make it shorter: one word is easier for the AI to remember.',
            'Make it wider: handle errors, speed and design very well.',
          ],
        ),
        ask(
          'Which line is a lasting project rule rather than a task for today?',
          'Check on the server who may open a file, for each download.',
          [
            'Add a download button below the invoice, in the same blue.',
            'Find out why the download of the March invoice has failed.',
            'Move the download link from the footer to the top menu.',
          ],
        ),
      ],
    },
    {
      label: 'One change at a time',
      lessonIds: ['week-10-day-3'],
      questions: [
        ask(
          'One request asked for a new filter, a new design and a database change. Now the app breaks. What makes this hard to repair?',
          'It is unclear which change has caused the fault.',
          [
            'The AI has made the three changes in the wrong order.',
            'A design has to be finished before the code is changed.',
            'A database change can never be undone by a developer.',
          ],
        ),
        ask(
          'Which change is the easiest to review as one focused change?',
          'Twelve files: each one now uses the new name of one function.',
          [
            'Two lines: one sets the tax rate, one removes a login check.',
            'One file: it gets a new form, a new table and a faster search.',
            'Ten lines: they fix a typo, a date bug and a product price.',
          ],
        ),
        ask(
          '“Improve the profile page and clean up what you find.” How do you turn this into a good request?',
          'Name one result, such as a photo upload, and what must stay.',
          [
            'Add “quickly”, so that the AI has no time for extra changes.',
            'Send it twice, and keep the shorter one of the two answers.',
            'Add more pages, so that the AI improves everything at once.',
          ],
        ),
      ],
    },
    {
      label: 'Following the pattern next door',
      lessonIds: ['week-10-day-3'],
      questions: [
        ask(
          'You want a second export button, and the app already has one. What do you ask the AI to do first?',
          'Read the existing export and describe how it is built.',
          [
            'Ignore the existing export and look for a better way.',
            'Copy the existing file and change nothing but its name.',
            'Write the export the way most popular projects do it.',
          ],
        ),
        ask(
          'The feature you want to use as a model has a security hole. What should the new feature do?',
          'Avoid the hole, and report the old code separately.',
          [
            'Copy it as it is, because one pattern matters the most.',
            'Avoid the hole, and tell nobody about the older code.',
            'Copy it now, and wait until somebody reports the hole.',
          ],
        ),
        ask(
          'All forms in your app show errors below the field. The AI’s new form shows them in pop-ups. What do you do?',
          'Change it, because one job should follow one pattern here.',
          [
            'Change it, because browsers have stopped showing pop-ups.',
            'Keep it, because each form should have a style of its own.',
            'Keep it, because the newest code is always the best model.',
          ],
        ),
      ],
    },
    {
      label: 'The last known-good state',
      lessonIds: ['week-10-day-4'],
      questions: [
        ask(
          'What makes an older commit a known-good state for the login?',
          'There is evidence that the login worked at that point.',
          [
            'Its message says that the login code was cleaned up.',
            'It is old enough that all its bugs must be known now.',
            'It is the newest commit, so it has all the repairs.',
          ],
        ),
        ask(
          'The newest commit is from today, but the upload has failed since Tuesday. With which commit do you compare?',
          'The last one where a test showed that the upload worked.',
          [
            'The newest one, because it contains the most recent work.',
            'The first one of the project, when there were no bugs yet.',
            'The one with the most changes, as it must be the cause.',
          ],
        ),
        ask(
          'A feature has broken. How does a known-good state help you?',
          'You can see what has changed since the feature last worked.',
          [
            'You can prove that the whole app was free of bugs back then.',
            'You can delete all later work without having to look at it.',
            'You can skip the tests, as the state is known to be good.',
          ],
        ),
      ],
    },
    {
      label: 'What a revert does',
      lessonIds: ['week-10-day-4'],
      questions: [
        ask(
          'What does “git revert” do with an earlier commit?',
          'It adds a new commit that undoes the earlier changes.',
          [
            'It deletes the earlier commit, so nobody can see it again.',
            'It moves the project back and drops all the later commits.',
            'It hides the earlier commit until you want to have it back.',
          ],
        ),
        ask(
          'A commit on a shared branch broke the menu. Why is a revert better for the team than removing the commit from the history?',
          'The shared history stays, and all can see what was undone.',
          [
            'The bad commit disappears from the computers of the others.',
            'The revert also finds the line that has caused the problem.',
            'The revert works without a change to any file of the project.',
          ],
        ),
        ask(
          'You want to revert a commit, but two hours of your new work are still uncommitted. What comes first?',
          'Save that work safely, for example on its own branch.',
          [
            'Delete that work, because a revert needs an empty project.',
            'Run the revert, because Git has a copy of all unsaved work.',
            'Ask the AI to remember the work and to type it again later.',
          ],
        ),
      ],
    },
    {
      label: 'Making a bug happen again',
      lessonIds: ['week-10-day-4', 'week-10-day-5'],
      questions: [
        ask(
          'Which report helps most to make the bug happen again?',
          'I log in, add 2 items and press Back: the cart is empty.',
          [
            'The cart is broken again, and a customer is very angry.',
            'I think that the database loses the cart when it is busy.',
            'The cart worked last month, so someone has changed it.',
          ],
        ),
        ask(
          'You follow the steps of a bug report ten times, and all works well. What do you write down?',
          'That you could not reproduce it, with your steps and setup.',
          [
            'That the bug is fixed, because ten good runs are a proof.',
            'That the user made a mistake, as the steps work for you.',
            'That the server is to blame, as the code works for you.',
          ],
        ),
        ask(
          'A bug appears after 14 steps. Why do you look for a shorter way to make it appear?',
          'Fewer steps leave fewer places where the cause can be.',
          [
            'A bug with fewer steps does less harm to your users.',
            'A long report is refused, as the AI reads only ten lines.',
            'A shorter way repairs a part of the bug on its own.',
          ],
        ),
      ],
    },
    {
      label: 'Learning from a failure without blame',
      lessonIds: ['week-10-day-6'],
      questions: [
        ask(
          'Which line fits best in a blameless post-mortem?',
          'No test ran the import twice, so we saw the fault too late.',
          [
            'Tomas forgot the test again, so he caused the whole problem.',
            'The AI is to blame, so nobody here has to change anything.',
            'It was bad luck, so we can close this case and move on now.',
          ],
        ),
        ask(
          'Why does a good post-mortem look at the process instead of a guilty person?',
          'People then speak openly, and the process can improve.',
          [
            'The guilty person would have to write the whole report.',
            'The report is shorter, as the facts can then be left out.',
            'The cause is always the tool and never a human decision.',
          ],
        ),
        ask(
          'A post-mortem ends with “We will be more careful”. Which ending is better?',
          '“Before each release, a test now runs the import twice.”',
          [
            '“We will be much more careful, and we have all promised.”',
            '“From now on, Lena stays away from all the import code.”',
            '“We hope the next version of the tool has fewer faults.”',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'The five parts of a scoped request',
      lessonIds: ['week-10-day-2'],
      tasks: [
        task(
          'Name the five things you tell the AI before it changes code, and say in a few words what each one is for.',
          'Goal: the one outcome. Context: the modules involved and the pattern to follow. Boundary: files or behaviour that must stay. Acceptance criteria: results you can observe, with edge cases. Verification: which checks to run and report. Other words with the same meaning count. Each part with its purpose is worth a fifth; a part without a purpose is worth half of that.',
        ),
        task(
          'A request says only: “Goal: users can change their email address.” Name the four parts that are missing, and write one example line for each.',
          'Missing: context (modules, pattern to follow), boundary (what must stay, such as the login), acceptance criteria (results to observe, such as an error for an invalid address), verification (which tests to run and report). Other words count. Each part with a fitting example is worth a quarter; without an example, half of that.',
        ),
        task(
          'A colleague asked the AI for one small change and got edits in nine files. Name the five parts the request should have had, and explain which part would have helped most here.',
          'Goal, context, boundary (scope), acceptance criteria, verification, or the same in other words. The boundary helps most, because it says which files and behaviour must stay as they are. The five parts are worth 70 together (14 each), the choice with its reason 30.',
        ),
      ],
    },
    {
      label: 'Reviewing a diff before you accept it',
      lessonIds: ['week-10-day-3'],
      tasks: [
        task(
          'The AI says: “Done, it was only a small change.” Describe how you review the work before you accept it. Name at least four things you do or look for.',
          'Four of: compare each changed file with the agreed scope; read the whole diff; look for copied logic, changed defaults, removed checks or config edits; check error and loading states; run the focused checks; ask about anything you cannot explain. Each is worth a quarter. Only “I test it” or “I read it”: at most 40.',
        ),
        task(
          'Why is the AI’s summary no replacement for the diff? Name three things a summary can leave out, and say what you do with a change you cannot explain.',
          'The summary is only a claim; the diff shows what really changed. It can leave out three of: extra files, changed defaults, removed checks, copied logic, new packages, config edits. An unexplained change: ask why, and do not accept it until it is clear, or remove it. The reason is worth 25, the three things 45, the action 30.',
        ),
        task(
          'You read a diff line by line. Name four kinds of change that make you stop and ask, and explain why one of them is dangerous.',
          'Four of: files outside the scope, removed checks (such as access or validation), changed defaults, config edits without a reason, copied logic, new packages, removed or weakened tests, changed error handling. One is explained with real harm, such as strangers reading data. The four are worth 70 together, the explanation 30.',
        ),
      ],
    },
    {
      label: 'Proving that a fix works',
      lessonIds: ['week-10-day-5', 'week-10-day-6'],
      tasks: [
        task(
          'You have repaired the cause of a bug. How do you show that the repair works and has broken nothing else? Name four steps.',
          'Four of: repeat the steps that caused the bug, or run a test that failed before the fix and passes now; keep that test for the future; check neighbouring behaviour that could be affected; read the full diff for unrelated changes; write down which checks ran and their exact results. Each is worth a quarter. “The AI says it is fixed” proves nothing.',
        ),
        task(
          'What should a regression test show before the fix, and what after it? Explain why both matter, and name one more thing you check besides the repaired behaviour.',
          'Before the fix it fails, after the fix it passes. If it never failed, it does not test this bug, so passing proves nothing; passing afterwards shows the fix works and protects it later. One more check: neighbouring behaviour, or the diff for unrelated changes. Before and after are worth 40, the reason 40, the extra check 20.',
        ),
        task(
          'You apply a fix, test it, and the bug is still there. Say what you do next, what you avoid, and why.',
          'Next: stop, note the new evidence, and go back to the diagnosis, because the assumed cause was wrong or only part of it. Undoing the useless fix also counts. Avoid: adding another patch on top. Why: stacked guesses hide the cause, and nobody knows which change does what. Each of the three is worth a third.',
        ),
      ],
    },
    {
      label: 'The steps of a rescue',
      lessonIds: ['week-10-day-6'],
      tasks: [
        task(
          'List the steps to rescue a tangled project, from the moment you notice the trouble to the very end. Name at least six, in order.',
          'Six of: pause; save the current state; compare with a known-good point; reproduce the problem; diagnose from evidence; choose repair, revert or more investigation; make that one change; verify; clean up old workarounds; update notes; write a post-mortem. Each is worth a sixth. A repair before the diagnosis is a serious fault: at most 60.',
        ),
        task(
          'In a rescue, why do you pause and compare before you repair anything? Then name four steps that follow, in order.',
          'Why: more edits make an unclear state worse, work could be lost, and comparing with a known-good point shows what changed. Then four of: reproduce, diagnose, choose (repair, revert, investigate), verify, clean up and update notes, post-mortem. The reason is worth 40, each step 15. A clearly wrong order costs 15.',
        ),
        task(
          'A friend starts a rescue with “AI, repair it!” Name four steps that should come before a repair and two that come after it, in order.',
          'Before, four of: pause, save the current state, compare with a known-good point, reproduce, diagnose, choose between repair, revert and more investigation. After, two of: verify (also neighbouring behaviour), clean up workarounds, update notes, post-mortem. Each step is worth a sixth. A clearly wrong order costs 15.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Separate facts from guesses', lessonIds: ['week-10-day-1', 'week-10-day-5'] },
      { label: 'Ask for a diagnosis before a fix', lessonIds: ['week-10-day-4', 'week-10-day-5'] },
      { label: 'Choose a small and safe check', lessonIds: ['week-10-day-5', 'week-10-day-6'] },
      {
        label: 'Decide: revert, repair or investigate',
        lessonIds: ['week-10-day-4', 'week-10-day-6'],
      },
    ],
    problems: [
      {
        title: 'The bookings that vanish',
        story:
          'Wanjiru runs a booking site for campsites near Nakuru. She built it with an AI. This week, some bookings have vanished.',
        material: [
          {
            heading: 'Her notes',
            lines: [
              'A paid booking should stay in the list. But 4 of 60 paid bookings are gone.',
              '2 May: checkpoint “bookings-ok”. The booking test passes.',
              '3 May: the AI adds a job that deletes unpaid bookings each night.',
              '4 May: the AI changes how a booking is marked as paid. This change touches 9 files.',
              '5 May: the first booking vanishes. The AI adds a “Try again” button in the browser.',
              'No test covers the nightly job. Half a day of new work is uncommitted.',
            ],
          },
          {
            heading: 'What others say',
            lines: [
              'The AI: “The database is losing rows. I will rewrite the storage code.”',
              'A camper: “My booking was there in the evening and gone in the morning.”',
            ],
          },
        ],
        tasks: [
          task(
            'Name three facts that help to find the cause, and two possible causes that are only guesses so far. Is the AI’s sentence about the database a fact or a guess? Say why.',
            'Three facts, such as: 4 of 60 gone, test passed on 2 May, job added 3 May, paid marking changed 4 May, no test for the job, gone overnight (as a camper reports). Two guesses, such as: the job deletes paid bookings; bookings are not marked as paid. The AI’s sentence is a guess, as nothing shown supports it. Facts are worth 40, guesses 30, the AI’s sentence with a reason 30. A cause called proven: at most 60.',
          ),
          task(
            'Write the request Wanjiru sends to the AI now. It should set limits, give the evidence, and say what she wants back.',
            'Limits: no edits yet, wait for approval. Evidence: expected and actual result, and at least two clues from the notes (nightly job, paid marking, checkpoint, gone overnight). Wanted: likely causes with the evidence for each, a small check to tell them apart, or what is still unknown (two of these are enough). Each of the three is worth a third. A request to repair or rewrite: at most 30.',
          ),
          task(
            'Describe one small, safe check that tells two possible causes apart. Say where it runs, and what each result would mean.',
            'A check that changes no real data, such as: on a test copy, pay for a booking, see whether it is marked as paid, then run the job. Not marked: the change of 4 May is the lead. Marked but deleted: the job is. Reading logs or stored values is fine too. The check is worth 40, a safe place (or only reading) 20, the meaning of the results 40. Running the job on real bookings: at most 40.',
          ),
          task(
            'Should Wanjiru revert, repair or investigate further today? Give two reasons from her notes, and say what she must protect first.',
            'Investigate further: the cause is not proven, several changes overlap, one touches 9 files, and no test covers the job. She first protects the uncommitted work; saving the bookings or switching off the job for now is a good extra. The choice is worth 30, two reasons 40, the uncommitted work 30. Repair or revert without more evidence: at most 40.',
          ),
        ],
      },
      {
        title: 'The wrong name on the parcel',
        story:
          'Mateo from Córdoba built a tool that prints parcel labels for people who sell crafts. Today some labels are wrong.',
        material: [
          {
            heading: 'Timeline',
            lines: [
              'Mon: the label test passes. It prints one label. Checkpoint “labels-ok”.',
              'Tue 10:00: commit “load buyers faster”, 1 file, 14 lines. It keeps buyer data in memory.',
              'Tue 16:00: commit “new logo on the label”, 1 image.',
              'Wed 09:00: a seller prints 5 labels in a row. Labels 2 to 5 show the buyer of label 1.',
              'Wed 09:30: Mateo prints 1 label. It is correct.',
              'Wed 09:40: he starts a new page for returns. It is uncommitted.',
            ],
          },
          {
            heading: 'What the AI says',
            lines: ['“The printer mixes up the pages. I can replace the whole print module.”'],
          },
        ],
        tasks: [
          task(
            'Sort what Mateo has: three facts that help to find the cause, and two explanations that are still guesses. Where does the AI’s sentence belong, and why?',
            'Three facts, such as: labels 2 to 5 show the first buyer, one label alone is correct, the commit that keeps buyer data, the logo commit, the test prints only one label. Two guesses, such as: the kept data is used again for the next label; the printer or print module repeats it. The AI’s sentence is a guess without evidence. Facts are worth 40, guesses 30, the sentence with a reason 30. A cause called proven: at most 60.',
          ),
          task(
            'Write Mateo’s next message to the AI: a request for a diagnosis. Set limits, give the evidence, and say what the answer must contain.',
            'Limits: no edits yet, wait for approval. Evidence: expected and actual result, and at least two clues (five in a row fail, one works, the two commits since the checkpoint). Answer: likely causes with evidence, a small check to tell them apart, or what is still unknown (two of these are enough). Each of the three is worth a third. A request to replace or repair the module: at most 30.',
          ),
          task(
            'Describe a small, safe check that shows which change since Monday causes the wrong labels. Say where Mateo runs it, and what each result would mean.',
            'With invented buyers, in a separate copy or as a preview, he makes several labels in a row at different states: Monday, after the first commit, after the second. The first state that fails points to the change; if Monday fails too, the fault is older. The check is worth 40, a safe place 20, the meaning of the results 40. Only one label: at most 50, as that never fails.',
          ),
          task(
            'Suppose the check proves that one small commit alone causes the fault. Should Mateo revert or repair? Give a reason, and say what he does before it and after it.',
            'Revert: the commit is small, recent and safe to undo, and wrong labels stop at once. Before: save the uncommitted returns page. After: test several labels in a row; he can redo the faster loading later in a small step. Choice with reason is worth 40, before 30, after 30. A small repair with a good reason and a test of several labels counts almost as much: at most 85.',
          ),
        ],
      },
      {
        title: 'One hour too early',
        story:
          'Ingrid sells tickets for museum tours in Bergen with an app she built with an AI. This Monday, guests came at the wrong time.',
        material: [
          {
            heading: 'What happened',
            lines: [
              'Fri: checkpoint “tickets-ok”. The ticket test passes. It uses a tour in January.',
              'Sat: one commit adds card payment and a new time format. Guests pay by card since then.',
              'Sun: summer time begins in Norway. The clocks go forward by one hour.',
              'Mon 10:00: tickets for a tour at 14:00 say 13:00. The guides’ own list says 14:00.',
              'Mon 11:00: the AI adds one hour to all tickets. Today’s tickets are correct again.',
              'Mon 12:00: tickets for next January, at 14:00, now say 15:00.',
            ],
          },
          {
            heading: 'What the AI says',
            lines: ['“The server clock is wrong. I will change the settings of the server.”'],
          },
        ],
        tasks: [
          task(
            'Which three facts help Ingrid to find the cause, and which two explanations are still guesses? Is the AI’s sentence a fact or a guess, and why?',
            'Three facts, such as: tickets were one hour early, the guides’ list is right, clocks changed on Sunday, new time format on Saturday, the test uses only January, January is wrong after the patch. Two guesses, such as: the new format ignores summer time; an older fault only shows now. The AI’s sentence is a guess without evidence. Facts are worth 40, guesses 30, the sentence with a reason 30. A cause called proven: at most 60.',
          ),
          task(
            'Write a message in which Ingrid asks the AI to find the cause first. Set limits, give the evidence, and name what she expects back.',
            'Limits: no edits to code or server yet, wait for approval. Evidence: expected and actual time, and at least two clues (clock change, new format, right list for guides, January wrong after the patch). Expected back: likely causes with evidence, a small check, or what is unknown (two of these are enough). Each of the three is worth a third. A request to change the server or repair at once: at most 30.',
          ),
          task(
            'Describe a small, safe check that shows whether Saturday’s commit or something older causes the wrong time. Say where it runs, and what each result would mean.',
            'In a test copy, she makes a ticket for a tour in summer time with Friday’s state and with Saturday’s commit, both without the added hour. Friday right and Saturday wrong: the commit. Both wrong: an older fault. The check is worth 40, a safe place 20, the meaning of the results 40. A check that uses only a January date shows nothing: at most 50.',
          ),
          task(
            'Suppose the check finds the cause in Saturday’s commit. Should Ingrid revert it all or make one small repair? Give a reason, and name two tests to run and what happens to the added hour.',
            'Repair: the commit also holds card payment, which guests use, so a full revert would remove it. Two tests of: a summer tour, a winter tour, card payment still works. The added hour is removed, as it only hides the cause. Choice with reason is worth 40, the tests 30, the added hour 30. A full revert that ignores card payment: at most 50.',
          ),
        ],
      },
    ],
  },
});
