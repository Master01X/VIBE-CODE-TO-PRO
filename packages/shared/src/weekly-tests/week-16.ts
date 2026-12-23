import { ask, defineWeeklyTest, task } from './define.js';

export const week16 = defineWeeklyTest({
  week: 16,
  choose: [
    {
      label: 'Collect only what you need',
      lessonIds: ['week-9-day-7'],
      questions: [
        ask(
          'The AI adds a “date of birth” field to your sign-up form. Nothing in the app uses it. What do you do?',
          'Remove it, as data without a purpose is only a risk.',
          [
            'Keep it, as it may be useful for a feature next year.',
            'Keep it, but make it optional, so that nobody minds.',
            'Hide it on the page, and store an invented date instead.',
          ],
        ),
        ask(
          'A game only has to know that a player is over 18. What is the least it can store?',
          'A yes or no, with the day on which it was checked.',
          [
            'The full date of birth, to work out the age again.',
            'A photo of the passport, so that there is solid proof.',
            'The year and place of birth, so that it is complete.',
          ],
        ),
        ask(
          'Why is it safer to store less personal data?',
          'What you never stored cannot be stolen from you.',
          [
            'Small databases are of no interest to an attacker.',
            'A small database needs no password and no backup.',
            'Users with little data have no right to see it.',
          ],
        ),
      ],
    },
    {
      label: 'Honest marks on a security checklist',
      lessonIds: ['week-9-day-7'],
      questions: [
        ask(
          'Your checklist says “Old orders are deleted after a year”. Nobody has looked if that happens. Which mark fits?',
          'Unknown, until someone has seen proof that it works.',
          [
            'Verified, because the rule is written in the plan.',
            'Verified, because nobody has complained about it yet.',
            'Not applicable, because old orders are of no interest.',
          ],
        ),
        ask(
          'What is good evidence for the item “Users see only their own files”?',
          'A test where B asks for A’s file and is refused.',
          [
            'A message from the AI that the access check was added.',
            'A page that shows no links to the files of other users.',
            'A plan which says that each file has exactly one owner.',
          ],
        ),
        ask(
          'An item on your checklist has a known gap. What do you write next to it?',
          'What is missing, who fixes it, and what comes next.',
          [
            '“Verified”, with a small note that the rest comes later.',
            'Nothing for now, so that the list looks good at launch.',
            '“Not applicable”, because the work is still unfinished.',
          ],
        ),
      ],
    },
    {
      label: 'Showing user text on a page',
      lessonIds: ['week-9-day-8'],
      questions: [
        ask(
          'A guest book shows what visitors write. Which line of code is the safe one?',
          'box.textContent = entry.text;',
          [
            'box.innerHTML = entry.text;',
            'box.outerHTML = entry.text;',
            'document.write(entry.text);',
          ],
        ),
        ask(
          'What is the danger if a comment goes into the page as HTML?',
          'A script in it could run in each reader’s browser.',
          [
            'The comment could become too wide for a small screen.',
            'The database could lose the comments that came before.',
            'The writer could no longer change the comment later on.',
          ],
        ),
        ask(
          'Users may write posts with bold text and links, so you have to show their HTML. What do you do?',
          'Clean it with a maintained library before it is shown.',
          [
            'Show it as it comes, because the users have signed in.',
            'Delete the word “script” from it with code of your own.',
            'Tell users in the rules that harmful code is forbidden.',
          ],
        ),
      ],
    },
    {
      label: 'Running a command from your app',
      lessonIds: ['week-9-day-8'],
      questions: [
        ask(
          'Your server has to make a small copy of each uploaded photo. What is the safest way?',
          'Use an image library, and start no terminal command.',
          [
            'Join the photo’s name into a command, and run that.',
            'Let the user type the command that makes the copy.',
            'Run the command only if the photo’s name looks normal.',
          ],
        ),
        ask(
          'Your app has to start a tool as a command, with a file name. How do you pass the name?',
          'As one item in a list of arguments, without a shell.',
          [
            'As part of one long text, which the shell then reads.',
            'Inside quotation marks, which you add around it by hand.',
            'In capital letters, so the shell sees that it is a name.',
          ],
        ),
        ask(
          'Why do you save an uploaded file under a name that your app makes up?',
          'Text from the user then never ends up in a path or command.',
          [
            'The file then takes up less space on the disk of the server.',
            'The user then has no way to upload the same file once more.',
            'The file is then sure to have nothing harmful inside it.',
          ],
        ),
      ],
    },
    {
      label: 'Review questions from the OWASP Top 10',
      lessonIds: ['week-9-day-8'],
      questions: [
        ask(
          'The OWASP Top 10 is a list of common security risks. How does it help you with AI-written code?',
          'Its themes give you questions to ask in each review.',
          [
            'Its order tells you which of the risks you may ignore.',
            'Its badge proves to users that your app was tested.',
            'Its code can be copied in to close the usual holes.',
          ],
        ),
        ask(
          'The live app still runs in debug mode and shows its settings to visitors. Which kind of risk is this?',
          'Unsafe configuration: a setting was left open.',
          [
            'Injection: text from a user is run as code.',
            'Weak encryption: data is sent without HTTPS.',
            'Outdated parts: an old package is still in use.',
          ],
        ),
        ask(
          'Which review question finds broken access control?',
          'Can one user open or change what belongs to another?',
          [
            'Are all the packages in the project still maintained?',
            'Is the connection to the server encrypted everywhere?',
            'Would we notice it if someone tried many passwords?',
          ],
        ),
      ],
    },
    {
      label: 'A flaw in someone else’s app',
      lessonIds: ['week-9-day-8'],
      questions: [
        ask(
          'By chance you notice that a shop’s website shows you the orders of other people. What do you do?',
          'Tell the shop through its security contact, and stop there.',
          [
            'Open some more orders, so that your report has more proof.',
            'Post the address online, so that all customers are warned.',
            'Save a copy of the orders, in case the shop denies it later.',
          ],
        ),
        ask(
          'When may you test a website for security holes?',
          'When it is yours, or the owner agreed in writing.',
          [
            'When you mean well, and tell the owner afterwards.',
            'When it is public, and opens without any password.',
            'When you only look, and leave all the data as it is.',
          ],
        ),
        ask(
          'You want to practise finding security flaws. Where do you do that?',
          'In your own project, or in an app made for practice.',
          [
            'On a small website, because nobody there will notice.',
            'On a large website, because it can surely take it.',
            'On your school’s website, because you are a member.',
          ],
        ),
      ],
    },
    {
      label: 'What counts as personal data',
      lessonIds: ['week-9-day-9'],
      questions: [
        ask(
          'Which of these is personal data?',
          'A delivery address that is linked to a customer.',
          [
            'The number of orders a whole shop had last week.',
            'The average rating of a book, from 900 votes.',
            'The opening hours of a shop, as shown on its site.',
          ],
        ),
        ask(
          'Your app stores no names, only an account number and the places its owner visited. Is that personal data?',
          'Yes, because it can all be linked to one person.',
          [
            'No, because personal data always includes a name.',
            'No, because users chose to share where they were.',
            'Yes, because every number in a database is personal.',
          ],
        ),
        ask(
          'Your free app has 30 users and stores their email addresses. Do privacy laws matter to you?',
          'Yes, they can apply as soon as you store such data.',
          [
            'No, they start when an app begins to earn money.',
            'No, they are only for companies with many workers.',
            'Yes, but only after a user has made a complaint.',
          ],
        ),
      ],
    },
    {
      label: 'When a privacy law applies',
      lessonIds: ['week-9-day-9'],
      questions: [
        ask(
          'A team in Malaysia sells its app to customers in Spain. Can the EU’s privacy law (GDPR) apply to the team?',
          'Yes, because it offers a service to people in the EU.',
          [
            'No, because the team and its office are outside the EU.',
            'No, because only the app store has to follow this law.',
            'Yes, because this law covers every app in the world.',
          ],
        ),
        ask(
          'Under the GDPR, what do you need before you use someone’s personal data?',
          'A legal reason, such as consent or a contract.',
          [
            'A lawyer in each country where your users live.',
            'A copy of the passport of each of your users.',
            'A paid licence from the privacy office of the EU.',
          ],
        ),
        ask(
          'User data was stolen from your app, and people may be harmed. What can laws like the GDPR and Malaysia’s PDPA demand?',
          'That you report it to the authority within a set time.',
          [
            'That you keep it quiet until the thief has been found.',
            'That you delete the app and all accounts on the same day.',
            'That you report it only if a user has asked about it.',
          ],
        ),
      ],
    },
    {
      label: 'What a licence allows',
      lessonIds: ['week-9-day-9'],
      questions: [
        ask(
          'You find useful code in a public repository that has no licence. What do you do before you use it in your app?',
          'Ask the author, because all rights are still theirs.',
          [
            'Nothing, because public code belongs to everybody.',
            'Change the variable names, so that it becomes yours.',
            'Add an MIT licence to it, so that you may use it.',
          ],
        ),
        ask(
          'You use a library under the MIT licence in an app that people pay for. What do you have to do?',
          'Keep its copyright and licence notice with the app.',
          [
            'Publish the code of your app under the same licence.',
            'Pay its author a small part of what the app earns.',
            'Remove the author’s name, as the app is now your own.',
          ],
        ),
        ask(
          'A font is “free for personal use only”. You want it in an app that you sell. What do you do?',
          'Buy a licence that fits, or choose a different font.',
          [
            'Use it, because fonts are free for everyone to use.',
            'Use it, and name its designer on a page of the app.',
            'Use it, because you downloaded it as a private person.',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'When data is treated as code',
      lessonIds: ['week-9-day-8'],
      tasks: [
        task(
          'Unsafe web pages, database queries and terminal commands often share one cause. Explain this cause, and the idea that all the fixes have in common.',
          'Cause: text from a user is joined into something that gets run (HTML, SQL, a command), so it is treated as instructions and not as data. Fix: keep data and code apart by passing the value in the tool’s safe way (escaped output, parameters, a list of arguments). Cause and fix are worth half each. “Check the input” as the only fix: at most 65.',
        ),
        task(
          'Explain in your own words what “data treated as code” means. Name two places in an app where it can happen, and the safe way for each.',
          'Text from a user is mixed into something that is run, so it acts as instructions. Two of: a web page (show it as text or escape it), a database query (pass values as parameters), a terminal command (a list of arguments without a shell, or a library). The meaning is worth 40, each place with its safe way 30.',
        ),
        task(
          'A friend says: “I join user text into my pages and queries, but I check it first.” Explain why this is still risky, and what your friend should do instead.',
          'Risk: the text still becomes part of the code, and a check can miss a case, so it may be run as instructions. Instead: keep data and code apart, with escaped output (or textContent) for pages and parameters for queries; checks are a useful extra. The risk is worth 50, the safe way for pages 25 and for queries 25.',
        ),
      ],
    },
    {
      label: 'A backup you can rely on',
      lessonIds: ['week-9-day-7'],
      tasks: [
        task(
          'Your hosting page says “Backups: on”. Explain why that is not enough, and name four things a backup plan should state.',
          'Not enough because nobody knows if the right data is saved or can be restored until a restore was tried. Four of: what is backed up, how often, who has access, how long copies are kept, how to restore, who is responsible, how and when the restore is tested. The reason is worth 40, each item 15.',
        ),
        task(
          'What does it mean to practise a restore? Explain where you do it, what you check afterwards, and why you do it before anything goes wrong.',
          'You bring a backup back to a working state as a trial. Where: in a test system or with a test copy, never over the live data. Check: the data is complete and the app works with it (the time it took is a good extra). Why: only this proves that the backup works, and people know the steps in an emergency. Each of the three is worth a third.',
        ),
        task(
          'A shop makes one backup each night. At 17:00 its database is destroyed. Explain what is lost, what the shop needs in order to recover, and how it could have prepared better.',
          'Lost: everything since the last nightly backup, so about a day of orders. Needed: a backup kept apart from the database, access to it, and known steps or a responsible person. Better: practise the restore in a test system, back up more often, or write the plan down (one is enough). Each of the three is worth a third.',
        ),
      ],
    },
    {
      label: 'Requests forged by another site (CSRF)',
      lessonIds: ['week-9-day-8'],
      tasks: [
        task(
          'Explain how another website can cause a change in your app while a user is signed in to it (CSRF), and name two protections.',
          'The other site makes the user’s browser send a request to your app; the browser adds your app’s cookie by itself, so the app believes the user wanted it. Two of: SameSite on the cookie, a CSRF token in forms, no changes through GET, asking for the password again for big changes. The explanation is worth 50, each protection 25.',
        ),
        task(
          'In your app, opening a simple link (a GET request) changes the user’s email address. Explain the danger while the user is signed in, and name two things you change.',
          'Another site can make the browser open that link; the cookie goes with it, so the address changes although the user never wanted it. Two of: change data only with POST or a similar method and never with GET; a CSRF token; SameSite on the cookie (only Strict also covers a clicked link; do not deduct if this is missing); ask for the password first. The danger is worth 50, each change 25.',
        ),
        task(
          'An AI wants to turn off the CSRF protection “to fix an error”. Explain what this protection prevents, how a CSRF token helps, and what you answer the AI.',
          'It prevents that another site uses a signed-in user’s browser to send a request the user never wanted. The token is a secret value in the app’s own forms; another site cannot read or guess it, so its request is refused. Answer: keep the protection on and find the real cause, such as a form without its token. Each of the three is worth a third.',
        ),
      ],
    },
    {
      label: 'What a privacy policy must say',
      lessonIds: ['week-9-day-9'],
      tasks: [
        task(
          'Name five things a privacy policy has to tell people, and explain why you should not copy the policy of another app.',
          'Five of: what is collected, why, who receives it, how long it is kept, people’s rights, how to contact you, how changes are announced. Not copied because it must be true for your own app, and another text describes other data and promises (copyright is a fair extra). Each thing is worth 14, the reason 30.',
        ),
        task(
          'What is the difference between a privacy policy and terms of use? Explain the purpose of each, and name two things that belong in each.',
          'Policy: tells people honestly what happens with their personal data; two of what, why, who receives it, how long, rights, contact. Terms: the rules for using the app and the limits of responsibility; two of who may use it, allowed use, payments and refunds, ending an account, liability, governing law. Each purpose is worth 25, each pair 25.',
        ),
        task(
          'An AI has drafted the privacy policy for your app. Explain how you check that it is true, and name four things it has to tell your users.',
          'Compare each statement with what the app really stores and shares (a data map), remove invented promises, and have a lawyer look before a real launch (a good extra). Four of: what is collected, why, who receives it, how long, people’s rights, contact, changes. The check is worth 40, each thing 15.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Find the flaws in a database query', lessonIds: ['week-9-day-8'] },
      { label: 'Make a query safe and test it', lessonIds: ['week-9-day-8'] },
      { label: 'Compare a policy with the facts', lessonIds: ['week-9-day-7', 'week-9-day-9'] },
      { label: 'Handle a deletion request', lessonIds: ['week-9-day-9'] },
    ],
    problems: [
      {
        title: 'The private recipe box',
        story:
          'Chiara’s app stores private recipes. Each recipe has an owner_id, and users may see only their own.',
        material: [
          {
            heading: 'The AI’s new search (for signed-in users)',
            lines: [
              'const sql = "SELECT * FROM recipes WHERE title = \'" + req.query.q + "\'";',
              'const rows = await db.query(sql);',
            ],
          },
          {
            heading: 'What the app really does',
            lines: [
              'It stores email, recipes, photos and a phone number that no feature uses.',
              'An email provider sends its messages. Backups are kept for 30 days.',
            ],
          },
          {
            heading: 'Her privacy policy',
            lines: [
              '“We store only your email and recipes. We share nothing with anyone. If you ask, all is deleted at once.”',
            ],
          },
          {
            heading: 'A message today, from marco77@mail.example',
            lines: [
              '“Send me my recipes, then delete my account.” Marco’s account has a different email address.',
            ],
          },
        ],
        tasks: [
          task(
            'Name the two flaws in the AI’s search, and explain for each one what could happen to Chiara’s users.',
            'Flaw 1: the search text is joined into the SQL (SQL injection), so it can change the query and reveal or change data. Flaw 2: there is no condition on the owner, so a search shows the private recipes of other users. Each flaw with its effect is worth half; a flaw without its effect is worth 30.',
          ),
          task(
            'Write the safe search query, or describe it exactly. Then give two harmless tests for it, each with the result you expect.',
            'Like: SELECT * FROM recipes WHERE title = ? AND owner_id = ?, with the values passed separately and the owner taken from the signed-in session. Any placeholder style counts. Two tests, such as: a title with an apostrophe is found without an error; user B never finds a recipe of user A. The query is worth 60, each test 20. Text still joined into the SQL: at most 30.',
          ),
          task(
            'Compare Chiara’s policy with what the app really does. Name three things that do not match, and say how she corrects each one.',
            'Three of: photos are not mentioned; the phone number is not mentioned and has no use, so she stops collecting it and deletes it; “share nothing” is false, as an email provider receives data; “at once” is false, as backups stay for 30 days. A correction may change the text or the app. Each with its correction is worth a third.',
          ),
          task(
            'How does Chiara handle the message? Give the steps in order, and write her first reply (2 to 4 sentences).',
            'First she confirms that the request comes from the account owner, for example through the account’s own address or after signing in; until then she sends and deletes nothing. Then: export the recipes, delete everywhere (photos, email provider), mention backups, confirm. The first reply asks for proof in a friendly way. Steps are worth 60, the reply 40. No identity check: at most 40.',
          ),
        ],
      },
      {
        title: 'Notes for the choir',
        story:
          'Choir members save private notes in Kwame’s app. Only the owner (owner_id) may delete a note.',
        material: [
          {
            heading: 'The AI’s new delete function (for signed-in users)',
            lines: [
              'await db.query("DELETE FROM notes WHERE id = " + req.body.id);',
              "res.send('Deleted');",
            ],
          },
          {
            heading: 'What the app really does',
            lines: [
              'It stores name, email, notes, voice recordings and a home town that no feature uses.',
              'The recordings are kept at a storage provider. Backups are kept for 14 days.',
            ],
          },
          {
            heading: 'His privacy policy',
            lines: [
              '“We store your name, email and notes. Your data never leaves our own server. Deleted data is gone the same day.”',
            ],
          },
          {
            heading: 'A request today',
            lines: [
              'Ama, signed in: “Please delete everything about me.” Kwame removes her from the table of members. His draft reply: “Done, everything is gone.”',
            ],
          },
        ],
        tasks: [
          task(
            'Name the two flaws in the AI’s delete function, and explain for each one what could happen to the members’ notes.',
            'Flaw 1: the id from the request is joined into the SQL (SQL injection), so it can change the query and, for example, delete many notes. Flaw 2: there is no check of the owner, so a signed-in member can delete the note of another. Each flaw with its effect is worth half; a flaw without its effect is worth 30.',
          ),
          task(
            'Write the safe delete query, or describe it exactly. Then give two harmless tests for it, each with the result you expect.',
            'Like: DELETE FROM notes WHERE id = ? AND owner_id = ?, with the values passed separately and the owner taken from the signed-in session. Any placeholder style counts. Two tests, such as: member B tries to delete A’s note and it is still there; an id that is not a number is refused; the owner deletes only that one note. The query is worth 60, each test 20. Text still joined into the SQL: at most 30.',
          ),
          task(
            'Compare Kwame’s policy with what the app really does. Name three things that do not match, and say how he corrects each one.',
            'Three of: recordings are not mentioned; the home town is not mentioned and has no use, so he stops collecting it and deletes it; “never leaves our own server” is false, as a storage provider has the recordings; “the same day” is false, as backups stay for 14 days. A correction may change the text or the app. Each with its correction is worth a third.',
          ),
          task(
            'What is wrong with Kwame’s draft reply? List what he still has to do, and write an honest reply to Ama (2 to 4 sentences).',
            'Wrong: it is untrue, as only one table was changed. Still to do: delete her notes, the recordings at the storage provider and other copies, then check. The reply says what was deleted and that backups disappear after 14 days. What is wrong is worth 20, the list 40, the reply 40. Recordings or notes forgotten: at most 70. No word about backups: at most 75.',
          ),
        ],
      },
      {
        title: 'The plant swap',
        story:
          'People swap plants and write messages in Linh’s app. Only the sender (sender_id) may edit one.',
        material: [
          {
            heading: 'The AI’s new edit function (for signed-in users)',
            lines: [
              "const sql = `UPDATE messages SET text = '${req.body.text}' WHERE id = ${req.params.id}`;",
              'await db.query(sql);',
            ],
          },
          {
            heading: 'What the app really does',
            lines: [
              'It stores email, messages, home address and a birthday that no feature uses.',
              'A map service receives each address. No old data was ever deleted. Backups are kept for 20 days.',
            ],
          },
          {
            heading: 'Her privacy policy',
            lines: [
              '“We store your email, messages and address. Only we see your address. We delete old data after one year.”',
            ],
          },
          {
            heading: 'A request today',
            lines: [
              'Duc, signed in: “Delete my account and all my data.” By law, Linh has to keep his two invoices for tax.',
            ],
          },
        ],
        tasks: [
          task(
            'Name the two flaws in the AI’s edit function, and explain for each one what could happen to the messages.',
            'Flaw 1: the text and the id from the request are joined into the SQL (SQL injection), so they can change the query and, for example, overwrite many messages. Flaw 2: there is no check of the sender, so a signed-in user can edit the message of another. Each flaw with its effect is worth half; a flaw without its effect is worth 30.',
          ),
          task(
            'Write the safe update query, or describe it exactly. Then give two harmless tests for it, each with the result you expect.',
            'Like: UPDATE messages SET text = ? WHERE id = ? AND sender_id = ?, with the values passed separately and the sender taken from the signed-in session. Any placeholder style counts. Two tests, such as: a text with an apostrophe is saved exactly as typed; user B tries to edit A’s message and it stays the same. The query is worth 60, each test 20. Text still joined into the SQL: at most 30.',
          ),
          task(
            'Compare Linh’s policy with what the app really does. Name three things that do not match, and say how she corrects each one.',
            'The three: the birthday is not mentioned and has no use, so she stops collecting it and deletes it; “only we see your address” is false, as a map service receives it; “after one year” is false, as nothing was ever deleted, so she starts deleting or changes the text. Backups or invoices missing in the text also count. Each with its correction is worth a third.',
          ),
          task(
            'How does Linh handle Duc’s request? Give the steps in order, and write her reply after the work is done (2 to 4 sentences).',
            'He is signed in, so his identity is clear enough (asking again is fine). She deletes account, address, birthday and messages (or takes his name off those that others received), also at the map service, and keeps only the invoices, as long as the law demands. The reply names what was deleted, the invoices with the reason, and the backups (20 days). Steps are worth 55, the reply 45. “Everything is gone” or no word about the invoices: at most 60.',
          ),
        ],
      },
    ],
  },
});
