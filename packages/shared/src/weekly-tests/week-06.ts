import { ask, defineWeeklyTest, task } from './define.js';

export const week6 = defineWeeklyTest({
  week: 6,
  choose: [
    {
      label: 'Which file a change belongs in',
      lessonIds: ['week-3-day-7'],
      questions: [
        ask(
          'A small site has one file for each job. All its headings should turn blue. Which file do you change?',
          'styles.css, because it holds how the page looks.',
          [
            'index.html, because it holds the text of the headings.',
            'app.js, because it holds what happens on the page.',
            'README.md, because it holds the plan for the page.',
          ],
        ),
        ask(
          'A small site has one file for each job. A click on “Add” should put an item in the list. Where does that code go?',
          'In app.js, because it holds what the page does.',
          [
            'In index.html, because it holds the “Add” button.',
            'In styles.css, because it changes the list you see.',
            'In README.md, because it says what the button is for.',
          ],
        ),
        ask(
          'A small site has one file for each job. The page needs a second heading that is always there. Where do you write it?',
          'In index.html, because it holds the structure.',
          [
            'In styles.css, because it holds the heading sizes.',
            'In app.js, because it runs when the page opens.',
            'In the data file, because a heading is a text.',
          ],
        ),
      ],
    },
    {
      label: 'What a README is for',
      lessonIds: ['week-3-day-7'],
      questions: [
        ask(
          'A friend opens your project folder for the first time. Which file should tell them what it is and how to start?',
          'The README, which is written for people.',
          [
            'The style sheet, which is loaded first.',
            'The data file, which lists the content.',
            'The script, which starts the whole page.',
          ],
        ),
        ask(
          'Which sentence belongs in the README of a small site?',
          '“Open index.html in your browser to see the list.”',
          [
            '“The password for the test account is written below.”',
            '“I was tired on Tuesday, so I only worked one hour.”',
            '“This project explains itself, so just read the code.”',
          ],
        ),
        ask(
          'Your site shows ten sample orders that look real. What should the README say about them?',
          'That they are made up, and which file they are in.',
          [
            'That they are live, as this makes a better impression.',
            'That they are secret, so that nobody asks about them.',
            'Nothing at all, as readers will notice it themselves.',
          ],
        ),
      ],
    },
    {
      label: 'Looking at changes before a commit',
      lessonIds: ['week-3-day-7'],
      questions: [
        ask(
          'You come back from lunch and want a short list of the files you have changed. Which command do you use?',
          'git status, which names the changed files.',
          [
            'git push, which names the files on GitHub.',
            'git commit, which names the files to check.',
            'git init, which names the files in the folder.',
          ],
        ),
        ask(
          'You want to read the exact lines you changed, before you stage them. Which command do you use?',
          'git diff, which shows the changed lines.',
          [
            'git status, which shows each line you typed.',
            'git log, which shows the lines still to save.',
            'git add, which shows the lines and then asks.',
          ],
        ),
        ask(
          'You have staged your change. How do you see exactly what the commit will hold?',
          'With git diff --staged, before you commit.',
          [
            'With git log, which lists the next commit.',
            'With git push, which shows a preview first.',
            'With git init, which reads the staged files.',
          ],
        ),
      ],
    },
    {
      label: 'Clear commit messages',
      lessonIds: ['week-3-day-7'],
      questions: [
        ask(
          'The search found nothing if you typed capital letters. You repaired it. Which commit message is best?',
          '“fix: find names typed in capital letters”',
          [
            '“fix: repair the thing that was broken”',
            '“update: several changes to some files”',
            '“search: Tuesday evening, second attempt”',
          ],
        ),
        ask(
          'What should a commit message tell a reader?',
          'What was changed, and why it was changed.',
          [
            'How long it took, and at what time of day.',
            'Which AI was used, and how often you asked.',
            'How many lines it has, and in which files.',
          ],
        ),
        ask(
          'A commit adds a file with sample films, and nothing else. Which message fits?',
          '“feat: add a data file with sample films”',
          [
            '“fix: repair the films that were broken”',
            '“feat: finish the complete film website”',
            '“docs: do some more work on the project”',
          ],
        ),
      ],
    },
    {
      label: 'Safe example data',
      lessonIds: ['week-3-day-7'],
      questions: [
        ask(
          'Your practice site needs a list of club members. What do you put in it?',
          'Invented people, such as “Member One”.',
          [
            'People from your club, without their emails.',
            'Friends of yours, as they will surely agree.',
            'Real members, until the site goes online.',
          ],
        ),
        ask(
          'Your example file should show what a customer record looks like. Which record do you use?',
          'An invented name, with an email at example.com.',
          [
            'A real customer, with the name in capital letters.',
            'A real customer, with only the email made up.',
            'A former customer, who no longer uses the shop.',
          ],
        ),
        ask(
          'Why use made-up data even when a practice project stays on your laptop?',
          'You may share the folder and its history later.',
          [
            'The browser refuses pages that hold real names.',
            'The style sheet only works with short examples.',
            'The commits get too large when the data is real.',
          ],
        ),
      ],
    },
    {
      label: 'Real, or only an illustration',
      lessonIds: ['week-3-day-7'],
      questions: [
        ask(
          'A README shows “GET /api/films” and calls it an illustration. What does the site do with this request?',
          'Nothing: it only shows how a later version could work.',
          [
            'It sends the request once, each time the page is opened.',
            'It sends the request only when the data file is missing.',
            'It sends the request, but it keeps the answer to itself.',
          ],
        ),
        ask(
          'Your site reads a local file. In the README you describe a future API. Which label is honest?',
          '“Example only. No service is connected.”',
          [
            '“Live request. Please wait for the data.”',
            '“Connected. The answers can be a bit slow.”',
            '“Tested. The service answers each request.”',
          ],
        ),
        ask(
          'You describe an example request: “POST /api/films” with the body { "title": "Moon" }. What would it do if the service existed?',
          'Add a new film with the title “Moon”.',
          [
            'Read each film with the title “Moon”.',
            'Delete the film with the title “Moon”.',
            'Open the page of the film “Moon”.',
          ],
        ),
      ],
    },
    {
      label: 'Ready to publish, or published',
      lessonIds: ['week-3-day-7'],
      questions: [
        ask(
          'Your site is a tidy folder on your laptop. What is still missing before strangers can visit it?',
          'Publishing it on a host that others can reach.',
          [
            'Opening index.html, so that the site is started.',
            'Making more commits, until there are at least ten.',
            'Renaming the folder, so that the name is public.',
          ],
        ),
        ask(
          'Your site is tidy, explained in a README, and opens on your laptop. Which claim is honest?',
          '“It could go online, but so far it is only local.”',
          [
            '“It is online, because it opens in a normal browser.”',
            '“It is in use, because I have opened it many times.”',
            '“It is live, because all the files are in one folder.”',
          ],
        ),
        ask(
          'What is true for a deployed site, but still missing for a tidy project on your laptop?',
          'Other people can open it at an address of its own.',
          [
            'Its files are sorted, and each one has a clear role.',
            'Its history has small commits with clear messages.',
            'Its code has been checked and is free of mistakes.',
          ],
        ),
      ],
    },
    {
      label: 'When a step is ready to commit',
      lessonIds: ['week-3-day-7'],
      questions: [
        ask(
          'When is a good moment to make a commit?',
          'When one step works and makes sense on its own.',
          [
            'When the day ends, whatever state the code is in.',
            'When ten files have changed, whatever they are for.',
            'When the whole project is finished and polished.',
          ],
        ),
        ask(
          'You added a new button. You also corrected an old spelling mistake in the README. How do you commit this?',
          'As two commits, with one change in each of them.',
          [
            'As one commit, with the message “two changes”.',
            'As one commit, as soon as a third change is done.',
            'As two commits, with half of each change in both.',
          ],
        ),
        ask(
          'You are halfway through a new form, and the page shows an error. When do you commit the form as a finished step?',
          'After the form works and you have read the diff.',
          [
            'Right now, and you write “form done” as the message.',
            'Right now, and you hide the error from the visitors.',
            'After the form is written, before you try it out.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'A history made of real steps',
      lessonIds: ['week-3-day-7'],
      tasks: [
        task(
          'Explain what makes a commit meaningful. Then explain why six real commits are better than ten commits made to reach a number.',
          'Meaningful: it records one real step that can be reviewed and explained alone. Six real ones are better because the history shows how the work grew, so it helps to understand, review or undo a step; padding hides this and only looks like work. The meaning is worth half, the comparison with a reason half.',
        ),
        task(
          'A friend has four commits and adds six with only blank lines, to reach ten. Explain what is wrong with that, what a history is useful for, and what your friend should do instead.',
          'Wrong: the six record no real step, so the history pretends work and is harder to read. Useful for: understanding, reviewing or undoing single steps (one is enough). Instead: keep the four honest ones, or go on with real small steps and commit each. Each of the three is worth a third.',
        ),
        task(
          'One learner has a single commit with the whole site. Another has twenty commits, most of them only spaces. Explain what is wrong with each history, and what a good one looks like.',
          'Single commit: the steps cannot be reviewed, understood or undone one by one. Twenty with spaces: padding, which hides the real steps. A good one: each commit is one real step with a clear message that can be explained alone. Each of the three is worth a third.',
        ),
      ],
    },
    {
      label: 'How the files work together',
      lessonIds: ['week-3-day-7'],
      tasks: [
        task(
          'A page shows a list of habits from an example data file. Explain what index.html, styles.css, app.js and the data file each do for this page.',
          'index.html: structure, such as heading, list area and button. styles.css: how it looks. app.js: behavior, such as putting the habits in the list and reacting to clicks. Data file: the habits themselves, in fixed fields. Each file is worth a quarter.',
        ),
        task(
          'Your site has index.html, styles.css, app.js and a data file. For each of them, say what the page would lose if this one file were empty.',
          'Without index.html: no structure or content to show. Without styles.css: only the look is lost, the content still appears. Without app.js: no behavior, so the list is not filled and buttons do nothing. Without the data file: no example entries to show. Each file is worth a quarter.',
        ),
        task(
          'You show a friend your site about films. Explain the job of index.html, styles.css, app.js and the data file, and give one example from the film site for each.',
          'index.html: structure (a heading, the empty list, a button). styles.css: looks (colours, spacing). app.js: behavior (fills the list, reacts to a click). Data file: the films in fixed fields, such as title. Each file with a fitting example is worth a quarter; without an example 15.',
        ),
      ],
    },
    {
      label: 'What to record about a fixed bug',
      lessonIds: ['week-3-day-7'],
      tasks: [
        task(
          'You fixed a bug in your site and want to write a short record of it. Name the four facts that belong in it, in order, and say why the last one matters.',
          'The symptom or actual behavior; the expected behavior; the change that was made (the cause may be part of it); how the fix was confirmed. The last matters because only repeating the same steps proves that the bug is gone. Each fact is worth 20, the reason 20.',
        ),
        task(
          'A README says only: “Fixed the button.” Write a better record with invented details: what went wrong, what should have happened, what was changed, and how it was confirmed.',
          'A concrete record with four parts: the symptom (for example, a click does nothing), the expected behavior (a new item appears), the one change (such as the ID in the script), and the confirmation (the same steps repeated, now it works without an error). Each part is worth a quarter. “It works now” is no confirmation.',
        ),
        task(
          'A friend asks: “How do I know that your bug is really fixed?” Explain which three facts about the bug and the change you show, and how you prove that it is gone.',
          'Shows what went wrong, what should have happened, and what was changed. Proof: repeat exactly the steps that caused the bug, and see the expected behavior without an error. The three facts are worth 20 each, the proof 40. “The AI said so” or “the code looks right” is no proof.',
        ),
      ],
    },
    {
      label: 'Saying no to a dependency',
      lessonIds: ['week-3-day-7'],
      tasks: [
        task(
          'The AI suggests a UI framework for a page with one list and one button. Explain why you can say no. Name two costs of adding it, and one case in which you would think again.',
          'No, because plain HTML, CSS and JavaScript are enough here. Two costs, such as more complexity, updates and care, security risk, more packages that come with it, licenses. Think again: when the site grows or the problem is hard to solve well alone. The reason is worth 30, the costs 40, the case 30.',
        ),
        task(
          'Write a short decision note for your README: why your tiny site uses no package. Give the reason, two problems you avoid, and what would make you change your mind.',
          'Reason: the browser’s own HTML, CSS and JavaScript do the job. Two avoided problems, such as complexity, updates, security risk, extra packages, license questions. Change of mind: a real need, such as a larger site or a hard task that a trusted package solves. The reason is worth 30, the problems 40, the change 30.',
        ),
        task(
          'A friend says: “A package is free, so adding one costs nothing.” Answer with two hidden costs, say when plain code is enough, and when a package is worth it.',
          'Two hidden costs, such as complexity, updates and breaking changes, security risk, further packages it brings, license rules. Plain code is enough when the task is small and the browser can do it. A package is worth it when the problem is hard or large and the package is trusted. The costs are worth 40, each “when” 30.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Find the fault and plan the fix', lessonIds: ['week-3-day-7'] },
      { label: 'Plan commits for real work', lessonIds: ['week-3-day-7'] },
      { label: 'Describe data and an example request', lessonIds: ['week-3-day-7'] },
      { label: 'Judge if a project is finished', lessonIds: ['week-3-day-7'] },
    ],
    problems: [
      {
        title: 'The recipe box',
        story:
          'Tomás from Lisbon built a small recipe site. It exists only on his laptop, and nothing on it is connected to a service. He says: “It is finished.”',
        material: [
          {
            heading: 'Page, script (line 12) and Console',
            lines: [
              '<button id="new-recipe">Add recipe</button>',
              "document.querySelector('#add-recipe').addEventListener('click', addRecipe);",
              "TypeError: Cannot read properties of null (reading 'addEventListener') at app.js:12",
            ],
          },
          {
            heading: 'data/recipes.json',
            lines: ['[{ "id": 1, "title": "Soup", "minutes": 30, "vegan": true }]'],
          },
          {
            heading: 'Git history and README',
            lines: [
              'One commit, “stuff”: index.html, styles.css, app.js, data/recipes.json, README.md',
              'README: “My recipes. The list comes live from our recipe API.”',
            ],
          },
        ],
        tasks: [
          task(
            'What will a visitor notice when they click “Add recipe”? Name the cause and the one change that repairs it, and say how Tomás confirms the fix.',
            'Notice: the click does nothing. Cause: the script looks for add-recipe, but the button has the id new-recipe, so it finds null. One change: make the two names the same, in either file. Confirm: reload, click again, a recipe is added and the Console shows no error. Each of the four is worth a quarter.',
          ),
          task(
            'Tomás starts again with a clean history. Plan at least four commits for this site, in a sensible order, with a specific message for each. Include the repair.',
            'Four or more commits, each one real step that fits this site, such as: README, page structure, styles, sample recipes, show the recipes, the button, fix the id of the button. Sensible order, with the repair after the button code. Messages say what changed. Four good steps are worth 70, order 15, repair 15. Vague messages like “update”: at most 50.',
          ),
          task(
            'Describe the shape of the recipe data, with the kind of value in each field. Then write an example request that could read it from a future API, and an honest label for it.',
            'Shape: an array (list) of objects; id number, title text, minutes number, vegan true/false. Request: GET with a fitting path, such as GET /api/recipes. Label: example only, not connected. The shape with its fields is worth 50, the request 25, the label 25. POST for reading costs 15.',
          ),
          task(
            'Is Tomás right that the site is finished? Name three things in the material that speak against it, and write a true sentence to replace the wrong one in the README.',
            'No. Three: the button is broken; the README says the list is live from an API, but it comes from a local file; the whole work is one commit with the vague message “stuff” (a README without how to open it also counts). New sentence: the recipes are sample data from data/recipes.json, no API. Each thing is worth 25, the sentence 25.',
          ),
        ],
      },
      {
        title: 'The plant diary',
        story:
          'Grace from Accra built a small plant diary. The folder is only on her laptop, and nothing is connected to a service. She says: “It is finished.”',
        material: [
          {
            heading: 'Page, script (line 9) and Console',
            lines: [
              '<p id="plantList"></p>',
              "document.getElementById('plantlist').textContent = plantNames;",
              "TypeError: Cannot set properties of null (setting 'textContent') at app.js:9",
            ],
          },
          {
            heading: 'data/plants.json',
            lines: ['[{ "id": 7, "name": "Fern", "waterEveryDays": 3, "indoor": true }]'],
          },
          {
            heading: 'Git history and README',
            lines: [
              '“update” (all files), “update 2” (one blank line), “final” (one blank line)',
              'README: “My plants. The site is online for everybody since Monday.”',
            ],
          },
        ],
        tasks: [
          task(
            'What will a visitor notice where the plants should be? Name the cause and the one change that repairs it, and say how Grace confirms the fix.',
            'Notice: no plant names, the place stays empty. Cause: the script looks for plantlist, but the page has plantList; capital letters count, so it finds null. One change: use the same spelling, in either file. Confirm: reload, the names appear and the Console shows no error. Each of the four is worth a quarter.',
          ),
          task(
            'Grace starts again with a clean history. Plan at least four commits for this site, in a sensible order, with a specific message for each. Include the repair.',
            'Four or more commits, each one real step that fits this site, such as: README, page structure, styles, sample plants, show the plant names, fix the id of the list. Sensible order, with the repair after the code that shows the plants. Messages say what changed. Four good steps are worth 70, order 15, repair 15. Vague messages like “update”: at most 50.',
          ),
          task(
            'Describe the shape of the plant data, with the kind of value in each field. Then write an example request that could read it from a future API, and an honest label for it.',
            'Shape: an array (list) of objects; id number, name text, waterEveryDays number, indoor true/false. Request: GET with a fitting path, such as GET /api/plants. Label: example only, not connected. The shape with its fields is worth 50, the request 25, the label 25. POST for reading costs 15.',
          ),
          task(
            'Is Grace right that the site is finished? Name three things in the material that speak against it, and write a true sentence to replace the wrong one in the README.',
            'No. Three: the plant list stays empty; the README says the site is online, but it is only on her laptop; the history has vague messages or commits with only blank lines (a README without how to open it also counts). New sentence: the site is local and not published yet. Each thing is worth 25, the sentence 25.',
          ),
        ],
      },
      {
        title: 'The chess club table',
        story:
          'Pavel from Brno built a small site for his chess club. It is only on his laptop, and nothing is connected to a service. He says: “It is finished.”',
        material: [
          {
            heading: 'Page, folder and Console',
            lines: [
              '<link rel="stylesheet" href="style.css">',
              'Folder: index.html, styles.css, app.js, README.md, data/players.json',
              'Failed to load resource: net::ERR_FILE_NOT_FOUND (style.css)',
            ],
          },
          {
            heading: 'data/players.json (invented players)',
            lines: ['[{ "id": 4, "name": "Player Four", "points": 12, "active": false }]'],
          },
          {
            heading: 'Git history and README',
            lines: [
              '“everything” (all files), “asdf” (one space added)',
              'README: “Club table. Install the table package before you open the site.” (No file uses a package.)',
            ],
          },
        ],
        tasks: [
          task(
            'What will a visitor notice about the look of the page? Name the cause and the one change that repairs it, and say how Pavel confirms the fix.',
            'Notice: the page appears without its styling (plain text, no colours or layout). Cause: the page asks for style.css, but the file is called styles.css. One change: make the two names the same, in the link or the file name. Confirm: reload, the styling appears and the Console shows no error. Each of the four is worth a quarter.',
          ),
          task(
            'Pavel starts again with a clean history. Plan at least four commits for this site, in a sensible order, with a specific message for each. Include the repair.',
            'Four or more commits, each one real step that fits this site, such as: README, page structure, styles, sample players, show the table, fix the name of the style sheet. Sensible order, with the repair after the styles. Messages say what changed. Four good steps are worth 70, order 15, repair 15. Vague messages like “update”: at most 50.',
          ),
          task(
            'Describe the shape of the player data, with the kind of value in each field. Then write an example request that could read it from a future API, and an honest label for it.',
            'Shape: an array (list) of objects; id number, name text, points number, active true/false. Request: GET with a fitting path, such as GET /api/players. Label: example only, not connected. The shape with its fields is worth 50, the request 25, the label 25. POST for reading costs 15.',
          ),
          task(
            'Is Pavel right that the site is finished? Name three things in the material that speak against it, and write a true sentence to replace the wrong one in the README.',
            'No. Three: the style sheet does not load; the README asks for a package that no file uses; the history has vague messages, one commit with everything or one with only a space. New sentence: no package is needed (how to open the site may follow). Each thing is worth 25, the sentence 25.',
          ),
        ],
      },
    ],
  },
});
