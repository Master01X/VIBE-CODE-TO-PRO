import { placeAnswer, type LabCase } from './lab-engine.js';

/**
 * Flaw Spotter cases (Week 9 Day 8, "Common web attacks"). Each case is a change an agent made to
 * a fictional app. Some of its lines mix a visitor's text into something that runs, or skip a
 * check; others only look dangerous. The learner checks each marked line, rules on it, names the
 * attack and picks the fix, then judges the agent's extra "protection" (the twist).
 *
 * Defensive only: the cases hold no working attack. Tests use harmless text such as `O'Brien` or
 * a bold tag, which is enough to see whether text is treated as data or as code.
 */

export type Attack = 'xss' | 'sql' | 'command' | 'csrf' | 'access' | 'config';

export const ATTACKS: readonly { readonly id: Attack; readonly label: string }[] = [
  { id: 'xss', label: 'Cross-site scripting (XSS): text runs in someone’s browser' },
  { id: 'sql', label: 'SQL injection: text changes what a database query does' },
  { id: 'command', label: 'Command injection: text runs a command on the server' },
  { id: 'csrf', label: 'Cross-site request forgery (CSRF): another site sends the request' },
  { id: 'access', label: 'Broken access control: someone reaches what is not theirs' },
  { id: 'config', label: 'Security misconfiguration: a setting gives too much away' },
];

export type Instrument = 'trace' | 'docs' | 'test';

export const INSTRUMENTS: readonly {
  readonly id: Instrument;
  readonly label: string;
  readonly verb: string;
}[] = [
  { id: 'trace', label: 'Where it comes from', verb: 'Trace the data' },
  { id: 'docs', label: 'Docs', verb: 'Read the docs' },
  { id: 'test', label: 'Harmless test', verb: 'Send a harmless test' },
];

/** Checks beyond one for each line: room for a second look, not for checking everything. */
export const SPARE_CHECKS = 3;

export interface FlawFix {
  readonly code: string;
  readonly why: string;
}

export interface MarkedLine {
  readonly id: string;
  readonly code: string;
  /** What each instrument shows for this line. */
  readonly checks: Readonly<Record<Instrument, string>>;
  /** Why it is a flaw, or why it is safe. */
  readonly why: string;
  readonly flaw?: {
    readonly attack: Attack;
    readonly fixes: readonly FlawFix[];
    readonly best: number;
  };
}

export interface CodeFile {
  readonly file: string;
  /** Plain lines are only there to read; marked ones need a ruling. */
  readonly lines: readonly (string | MarkedLine)[];
}

/** Something the agent says it did for safety. */
export interface AgentPromise {
  readonly id: string;
  readonly says: string;
  readonly safer: boolean;
  readonly why: string;
}

export interface FlawCase extends LabCase {
  readonly project: string;
  readonly request: string;
  readonly files: readonly CodeFile[];
  readonly promises: readonly AgentPromise[];
  readonly modelRequest: string;
}

export const markedLines = (item: Pick<FlawCase, 'files'>): MarkedLine[] =>
  item.files.flatMap(({ lines }) =>
    lines.filter((line): line is MarkedLine => typeof line !== 'string'),
  );

export const attackLabel = (attack: Attack) => ATTACKS.find(({ id }) => id === attack)!.label;

type Checks = MarkedLine['checks'];
type FixDraft = readonly [code: string, why: string];

const safe = (id: string, code: string, checks: Checks, why: string): MarkedLine => ({
  id,
  code,
  checks,
  why,
});

/** The best fix comes first in the draft and is placed when the case is built. */
const flaw = (
  id: string,
  attack: Attack,
  code: string,
  checks: Checks,
  why: string,
  fixes: readonly [FixDraft, FixDraft, FixDraft],
): MarkedLine => ({
  id,
  code,
  checks,
  why,
  flaw: { attack, best: 0, fixes: fixes.map(([text, reason]) => ({ code: text, why: reason })) },
});

const flawCase = (draft: Omit<FlawCase, 'answerKey' | 'twist'>): FlawCase => {
  const files = draft.files.map(({ file, lines }) => ({
    file,
    lines: lines.map((line) => {
      if (typeof line === 'string' || !line.flaw) return line;
      const placed = placeAnswer(line.flaw.fixes, 0, draft.id, `mend:${line.id}`);
      return { ...line, flaw: { ...line.flaw, fixes: placed.options, best: placed.answer } };
    }),
  }));
  return {
    ...draft,
    files,
    twist:
      'The agent answers: “I made it extra safe!” Decide for each promise whether it really makes the app safer.',
    answerKey: [
      `Request to the agent: ${draft.request}`,
      'Marked lines:',
      ...markedLines({ files }).map((line) =>
        line.flaw
          ? `- \`${line.code.trim()}\`: FLAW, ${attackLabel(line.flaw.attack)}. ${line.why} Best fix: \`${line.flaw.fixes[line.flaw.best]!.code}\``
          : `- \`${line.code.trim()}\`: SAFE. ${line.why}`,
      ),
      'The agent’s promises (the twist):',
      ...draft.promises.map((p) => `- “${p.says}”: ${p.safer ? 'SAFER' : 'NOT SAFER'}. ${p.why}`),
      'A good request names each flaw and where it is, asks for the safe pattern (data kept apart from code, or the missing check) and for a test with harmless text. For example:',
      draft.modelRequest,
    ].join('\n'),
  };
};

export const FLAW_CASES: readonly FlawCase[] = [
  flawCase({
    id: 'recipe-comments',
    tier: 1,
    title: 'Recipe site: comments',
    brief:
      'An agent added comments to a recipe site. It works, and anyone can write one. Check the marked lines before it goes live.',
    project: 'recipe-site',
    request: 'Let members leave a comment under a recipe.',
    files: [
      {
        file: 'src/routes/comments.js',
        lines: [
          "app.post('/comments', signedIn, csrfToken, async (req, res) => {",
          safe(
            'length',
            '  const text = checkText(req.body.text, 1, 500);',
            {
              trace: 'req.body.text: typed by the member. The result goes into `text`.',
              docs: 'checkText is this project’s helper: it refuses anything that is not text of 1 to 500 characters.',
              test: 'An empty comment is refused. A normal one passes.',
            },
            'It checks what comes in. It does not make the text safe to run, but the line itself does nothing risky.',
          ),
          flaw(
            'insert',
            'sql',
            '  await db.query("INSERT INTO comments (user_id, text) VALUES (" + req.user.id + ", \'" + text + "\')");',
            {
              trace: '`text`: typed by the member, joined into the query with +.',
              docs: 'db.query runs the whole text as SQL. Values can be passed apart, in a list, for each ? in the query.',
              test: "The comment “O'Brien’s soup is great” gives a database error: the apostrophe ended the text early.",
            },
            'The member’s text becomes part of the SQL, so it can change what the query does.',
            [
              [
                "await db.query('INSERT INTO comments (user_id, text) VALUES (?, ?)', [req.user.id, text]);",
                'The values travel apart from the query, so they are always data.',
              ],
              [
                'await db.query("INSERT … VALUES (" + req.user.id + ", \'" + text.replace("\'", "") + "\')");',
                'Removing characters by hand is easy to get wrong, and O’Brien loses the apostrophe.',
              ],
              [
                'await db.query("INSERT … VALUES (" + req.user.id + ", \'" + text.slice(0, 100) + "\')");',
                'A shorter text is still joined into the query.',
              ],
            ],
          ),
          "  res.redirect('/recipes/' + req.recipe.id);",
          '});',
        ],
      },
      {
        file: 'src/pages/comments.js',
        lines: [
          safe(
            'count',
            "  count.innerHTML = '<b>' + comments.length + '</b> comments';",
            {
              trace: 'comments.length: a number our own code counts.',
              docs: 'innerHTML turns text into page code. That is a risk when the text comes from a person.',
              test: 'Three comments show “3 comments”. Nothing a member types reaches this line.',
            },
            'innerHTML looks alarming, but the only thing put in is a number our own code made.',
          ),
          flaw(
            'comment',
            'xss',
            "  row.innerHTML = '<p>' + comment.text + '</p>';",
            {
              trace: 'comment.text: typed by a member, read back from the database.',
              docs: 'innerHTML turns text into page code. textContent always shows text as text.',
              test: 'The comment “<b>hello</b>” shows a bold hello, so the browser ran the text as page code.',
            },
            'A member’s comment is run as part of the page in every reader’s browser.',
            [
              [
                'row.textContent = comment.text;',
                'The browser shows the comment as plain text, whatever is in it.',
              ],
              [
                "row.innerHTML = '<p>' + comment.text.replace('<script>', '') + '</p>';",
                'Blocking one word misses the many other ways to put code in a page.',
              ],
              [
                "if (comment.text.length < 200) row.innerHTML = '<p>' + comment.text + '</p>';",
                'A short comment can hold page code too.',
              ],
            ],
          ),
          safe(
            'name',
            '  name.textContent = comment.userName;',
            {
              trace: 'comment.userName: chosen by the member.',
              docs: 'textContent always shows text as text.',
              test: 'The name “<b>Sam</b>” shows exactly as typed, with the signs.',
            },
            'The name comes from a member, but textContent never runs it.',
          ),
        ],
      },
    ],
    promises: [
      {
        id: 'word',
        says: 'I remove the word “script” from every comment.',
        safer: false,
        why: 'A list of forbidden words is always missing one, and a comment about a film script loses a word.',
      },
      {
        id: 'csp',
        says: 'A Content Security Policy now allows only scripts from our own site.',
        safer: true,
        why: 'It is a real second layer: script that slips into a page is blocked by the browser.',
      },
      {
        id: 'quotes',
        says: 'I escape the quotes in each comment by hand before the query.',
        safer: false,
        why: 'Escaping by hand is easy to get wrong. Passing the values apart from the query is the fix.',
      },
    ],
    modelRequest:
      "In `src/routes/comments.js` the comment is joined into the SQL: pass both values as parameters. In `src/pages/comments.js` the comment goes into innerHTML: use textContent. Add two tests: a comment with O'Brien is saved unchanged, and “<b>hello</b>” shows as plain text.",
  }),
  flawCase({
    id: 'homework-delete',
    tier: 1,
    title: 'Homework app: a delete link',
    brief:
      'An agent added a way to delete tasks. One click, done. Look at who can make that click happen.',
    project: 'homework-app',
    request: 'Let people delete one of their own tasks.',
    files: [
      {
        file: 'src/routes/tasks.js',
        lines: [
          flaw(
            'get',
            'csrf',
            "app.get('/tasks/delete', signedIn, async (req, res) => {",
            {
              trace: 'Any link or picture on any website can make a browser open a GET address.',
              docs: 'GET is for reading. The browser sends the sign-in cookie along when a link is followed.',
              test: 'A plain link on a separate test page deletes a task as soon as a signed-in person clicks it.',
            },
            'Opening an address changes data, so another site can make a signed-in person delete tasks without knowing.',
            [
              [
                "app.post('/tasks/delete', signedIn, csrfToken, async (req, res) => {",
                'A link can no longer trigger it, and another site cannot know the token.',
              ],
              [
                "app.get('/tasks/remove-item', signedIn, async (req, res) => {",
                'Another name is still an address that any link can open.',
              ],
              [
                "app.get('/tasks/delete', signedIn, slowDown, async (req, res) => {",
                'It is slower, but a link still deletes a task.',
              ],
            ],
          ),
          safe(
            'number',
            '  const id = Number(req.query.id);',
            {
              trace:
                'req.query.id: from the address. After this line it is a number, or “not a number”.',
              docs: 'Number() gives a number. Other text becomes “not a number”, which matches no task.',
              test: '“12” becomes 12. “hello” matches no task.',
            },
            'It turns the input into a number and nothing else. Who may use that number is decided on the next line.',
          ),
          flaw(
            'owner',
            'access',
            "  await db.query('DELETE FROM tasks WHERE id = ?', [id]);",
            {
              trace:
                '`id`: chosen by whoever sends the request. Nothing here says whose task it is.',
              docs: 'The ? passes the value as data, so the text cannot change the query.',
              test: 'Test person A sends the number of a task of test person B. The task is gone.',
            },
            'The query is safe from injection, but it deletes any task, also someone else’s.',
            [
              [
                "await db.query('DELETE FROM tasks WHERE id = ? AND owner_id = ?', [id, req.user.id]);",
                'Only a task of the signed-in person matches.',
              ],
              [
                "await db.query('DELETE … WHERE id = ? AND owner_id = ?', [id, req.query.owner]);",
                'The owner comes from the address, so anyone can fill in someone else.',
              ],
              [
                "if (id > 0) await db.query('DELETE FROM tasks WHERE id = ?', [id]);",
                'It checks the number, not whose task it is.',
              ],
            ],
          ),
          flaw(
            'message',
            'xss',
            "  res.send('Deleted: ' + req.query.title);",
            {
              trace: 'req.query.title: from the address, sent straight back in the page.',
              docs: 'res.send sends text as a web page. res.render fills in a template and shows values as text.',
              test: 'With the title “<b>maths</b>” the page shows a bold maths.',
            },
            'Text from the address becomes part of the page, so a prepared link can run code in the visitor’s browser.',
            [
              [
                "res.render('deleted', { title: req.query.title });",
                'The template shows the title as text.',
              ],
              [
                "res.send('Deleted: ' + req.query.title.trim());",
                'Removing spaces at the ends does not change what the text can do.',
              ],
              [
                "res.send('<p>Deleted: ' + req.query.title + '</p>');",
                'The text is still joined into the page.',
              ],
            ],
          ),
          '});',
        ],
      },
      {
        file: 'src/pages/Tasks.jsx',
        lines: [
          safe(
            'react',
            '  <li>{task.title}</li>',
            {
              trace: 'task.title: typed by the person who made the task.',
              docs: 'React shows a value in { } as text, not as page code.',
              test: 'A task called “<b>maths</b>” shows exactly as typed.',
            },
            'React escapes what is inside the brackets, so the title is only shown.',
          ),
        ],
      },
    ],
    promises: [
      {
        id: 'hide',
        says: 'The delete button is only shown next to your own tasks.',
        safer: false,
        why: 'Hiding a button does not stop the request. The server has to check the owner.',
      },
      {
        id: 'secret',
        says: 'The delete address has a long name now, so nobody will find it.',
        safer: false,
        why: 'The address is in the page and in the browser’s history. A name is not a check.',
      },
      {
        id: 'lax',
        says: 'The sign-in cookie is now SameSite=Lax.',
        safer: true,
        why: 'The browser no longer sends the cookie with most requests that other sites start.',
      },
    ],
    modelRequest:
      'In `src/routes/tasks.js`: make deleting a POST with a CSRF token, delete only where owner_id is the signed-in person, and show the title through a template. Add tests: a GET deletes nothing, person A cannot delete a task of person B, and a title with “<b>” shows as plain text.',
  }),
  flawCase({
    id: 'photo-club',
    tier: 2,
    title: 'Photo club: small pictures',
    brief:
      'An agent lets members upload photos and makes a small version of each one with a program on the server.',
    project: 'photo-club',
    request: 'Make a small version of every uploaded photo and let people sort an album.',
    files: [
      {
        file: 'src/upload.js',
        lines: [
          safe(
            'stored',
            "  const stored = crypto.randomUUID() + '.jpg';",
            {
              trace: 'Made by our own code. Nothing from the member is in it.',
              docs: 'randomUUID gives a long random name, different every time.',
              test: 'Two uploads called “beach.jpg” get two different names.',
            },
            'The app picks the name itself, which is what an upload needs.',
          ),
          flaw(
            'convert',
            'command',
            "  exec('convert ' + req.file.originalname + ' small.jpg');",
            {
              trace:
                'originalname: the file name on the member’s computer. They can call it anything.',
              docs: 'exec starts a shell and runs the whole text as a command. execFile starts one program with a list of values.',
              test: 'A file called “my beach.jpg” fails: the shell reads it as two separate words.',
            },
            'The file name becomes part of a command, so a name can make the server run something else.',
            [
              [
                "execFile('convert', [stored, 'small.jpg']);",
                'There is no shell, and the name is one we made.',
              ],
              [
                "exec('convert \"' + req.file.originalname + '\" small.jpg');",
                'A name can contain quotes too. The shell still reads it.',
              ],
              [
                "exec('convert ' + req.file.originalname.replace(' ', '_') + ' small.jpg');",
                'It repairs the test with a space, not the cause.',
              ],
            ],
          ),
          safe(
            'exif',
            "  execFile('exiftool', ['-all=', stored]);",
            {
              trace: '`stored`: the name made by our own code.',
              docs: 'execFile starts one program with a list of values. No shell reads them.',
              test: 'The place where the photo was taken is gone from the test file.',
            },
            'It runs a program, but with a list of values, without a shell, on a file name we made.',
          ),
        ],
      },
      {
        file: 'src/album.js',
        lines: [
          flaw(
            'sort',
            'sql',
            "  const photos = await db.query('SELECT * FROM photos WHERE album = ? ORDER BY ' + req.query.sort, [album]);",
            {
              trace:
                '`album` is passed apart. req.query.sort comes from the address and is joined with +.',
              docs: 'A ? can hold a value, not the name of a column. Names have to come from a fixed list.',
              test: 'Sorting by “hello” gives a database error: the word reached the query itself.',
            },
            'Half of the query is safe. The sort order from the address still becomes part of the SQL.',
            [
              [
                "const by = req.query.sort === 'title' ? 'title' : 'taken_at'; // then: ORDER BY ' + by",
                'Only two names that we wrote ourselves can reach the query.',
              ],
              [
                "db.query('SELECT … ORDER BY ' + req.query.sort.slice(0, 20), [album]);",
                'Shorter text is still text from the address inside the query.',
              ],
              [
                "db.query('SELECT … ORDER BY ' + req.query.sort.toLowerCase(), [album]);",
                'Small letters change nothing about what the text can do.',
              ],
            ],
          ),
          safe(
            'image',
            "  <img src={'/photos/' + photo.id} alt={photo.caption} />",
            {
              trace: 'photo.id: a number from our database. photo.caption: typed by a member.',
              docs: 'React writes attribute values as text, not as page code.',
              test: 'The caption “our "best" photo” shows with its quotes, and the page stays whole.',
            },
            'The caption is only a value of alt, and React keeps it that way.',
          ),
          flaw(
            'caption',
            'xss',
            '  <div dangerouslySetInnerHTML={{ __html: photo.caption }} />',
            {
              trace: 'photo.caption: typed by a member.',
              docs: 'dangerouslySetInnerHTML switches off React’s protection and runs the text as page code.',
              test: 'The caption “<b>sunset</b>” shows a bold sunset.',
            },
            'It switches off the protection React gives, for text that a member typed.',
            [
              ['<div>{photo.caption}</div>', 'React shows the caption as text again.'],
              [
                '<div dangerouslySetInnerHTML={{ __html: photo.caption.trim() }} />',
                'The text is still run as page code.',
              ],
              [
                '{signedIn && <div dangerouslySetInnerHTML={{ __html: photo.caption }} />}',
                'Now it runs in the browsers of members only. They need protection too.',
              ],
            ],
          ),
        ],
      },
    ],
    promises: [
      {
        id: 'browser',
        says: 'The upload page checks the file name in the browser before sending it.',
        safer: false,
        why: 'Anyone can send a request without our page. Checks that count run on the server.',
      },
      {
        id: 'account',
        says: 'The photo program now runs under an account that can only write to the photo folder.',
        safer: true,
        why: 'It does not replace the fix, but if something goes wrong, much less can be damaged.',
      },
      {
        id: 'quotes',
        says: 'I put quotes around the file name in the command.',
        safer: false,
        why: 'A file name can hold quotes as well. Only a list of values without a shell is safe.',
      },
    ],
    modelRequest:
      'In `src/upload.js` the uploaded file name goes into a shell command: use execFile with the stored name. In `src/album.js` take the sort order from a fixed list, and show the caption with {photo.caption}. Add tests: a file called “my beach.jpg” works, an unknown sort order falls back to the date, and a caption with “<b>” shows as plain text.',
  }),
  flawCase({
    id: 'club-email',
    tier: 2,
    title: 'Sports club: change your e-mail',
    brief:
      'An agent built the page where members change their e-mail address. Whoever controls that address can reset the password.',
    project: 'sports-club',
    request: 'Let members change their own e-mail address.',
    files: [
      {
        file: 'src/session.js',
        lines: [
          flaw(
            'cookie',
            'csrf',
            "  res.cookie('session', id, { httpOnly: true, secure: true, sameSite: 'none' });",
            {
              trace: '`id`: a random value made by our own code.',
              docs: 'sameSite “none” sends the cookie with every request, also when another site starts it. “lax” does not.',
              test: 'A form on a separate test page changes the e-mail address of the signed-in test person.',
            },
            'The cookie goes along with requests that other sites start, so the app thinks the member sent them.',
            [
              [
                "res.cookie('session', id, { httpOnly: true, secure: true, sameSite: 'lax' });",
                'The browser keeps the cookie at home when another site sends the form.',
              ],
              [
                "res.cookie('session', id, { secure: true, sameSite: 'none' });",
                'It also lets scripts read the cookie. That makes it worse.',
              ],
              [
                "res.cookie('session', id, { httpOnly: true, secure: true, sameSite: 'none', maxAge: HOUR });",
                'For an hour, other sites can still use it.',
              ],
            ],
          ),
        ],
      },
      {
        file: 'src/settings.js',
        lines: [
          "app.post('/settings/email', signedIn, async (req, res) => {",
          flaw(
            'who',
            'access',
            "  const [user] = await db.query('SELECT * FROM users WHERE id = ?', [req.body.userId]);",
            {
              trace: 'req.body.userId: sent by the browser. The signed-in person is in req.user.',
              docs: 'The ? passes the value as data, so the text cannot change the query.',
              test: 'Test person A sends the number of test person B, and B’s address is changed.',
            },
            'The browser says whose account it is. Anyone can send another number.',
            [
              [
                "const [user] = await db.query('SELECT * FROM users WHERE id = ?', [req.user.id]);",
                'The id comes from the sign-in, which the browser cannot choose.',
              ],
              [
                "const [user] = await db.query('SELECT … WHERE id = ?', [Number(req.body.userId)]);",
                'It is a number now, and still a number the browser chose.',
              ],
              [
                "const [user] = await db.query('SELECT … WHERE id = ?', [req.cookies.userId]);",
                'A plain cookie can be changed in the browser too.',
              ],
            ],
          ),
          safe(
            'valid',
            '  const email = checkEmail(req.body.email);',
            {
              trace: 'req.body.email: typed by the member. The result goes into `email`.',
              docs: 'checkEmail is this project’s helper: it refuses anything that is not an e-mail address.',
              test: '“sam@example.com” passes. “hello” is refused.',
            },
            'It checks the input and does nothing else with it.',
          ),
          safe(
            'update',
            "  await db.query('UPDATE users SET email = ? WHERE id = ?', [email, user.id]);",
            {
              trace: '`email`: checked on the line above. user.id: from the user that was found.',
              docs: 'Each ? is filled with a value from the list, always as data.',
              test: "The address “o'brien@example.com” is saved unchanged.",
            },
            'Both values are passed apart from the query. Once the right user is found, it is fine.',
          ),
          safe(
            'saved',
            "  res.send('Saved: ' + escapeHtml(email));",
            {
              trace: '`email`: typed by the member.',
              docs: 'escapeHtml comes from the template library: it turns the signs of page code into plain signs.',
              test: '“a&b@example.com” shows exactly as typed.',
            },
            'The text is joined into a page, but it is escaped first by a maintained library.',
          ),
          '  // when something goes wrong:',
          flaw(
            'error',
            'config',
            '  res.status(500).send(error.stack);',
            {
              trace:
                'error.stack: made by the server. It holds file names, code lines and sometimes data.',
              docs: 'stack is meant for the people who build the app, not for visitors.',
              test: 'With the database switched off, the page shows folder names and part of a query.',
            },
            'Every visitor who causes an error can read how the app is built.',
            [
              [
                "logger.error(error); res.status(500).send('Something went wrong. Please try again.');",
                'The details stay with us, and the visitor gets a clear message.',
              ],
              [
                'res.status(500).send(error.message);',
                'It is shorter, but the message can still hold parts of the query.',
              ],
              [
                'res.status(200).send(error.stack);',
                'Another number, the same details. Now it even looks as if all went well.',
              ],
            ],
          ),
          '});',
        ],
      },
    ],
    promises: [
      {
        id: 'hidden',
        says: 'The user id is now in a hidden field of the form, so nobody sees it.',
        safer: false,
        why: 'A hidden field is still sent by the browser, and anyone can change it.',
      },
      {
        id: 'password',
        says: 'Changing the e-mail address now asks for the password again.',
        safer: true,
        why: 'A forged request does not know the password, so a big change needs fresh proof.',
      },
      {
        id: 'off',
        says: 'I switched off the CSRF check, because it gave an error in the tests.',
        safer: false,
        why: 'The error was the check doing its work. The test should send a token.',
      },
    ],
    modelRequest:
      'In `src/session.js` set sameSite to lax and keep httpOnly. In `src/settings.js` use req.user.id instead of the id from the form, and send a general message while the details go to the log. Keep the CSRF check on. Add tests: person A cannot change the address of person B, a form from another site is refused, and an error page shows no file names.',
  }),
  flawCase({
    id: 'library-search',
    tier: 3,
    title: 'Library: search and export',
    brief:
      'An agent added a search page and an export. It checks the input, uses a query builder and has a security header. Look closer.',
    project: 'town-library',
    request: 'Add a search for books and let readers download their own list.',
    files: [
      {
        file: 'src/search.js',
        lines: [
          safe(
            'check',
            '  const q = checkText(req.query.q, 1, 100);',
            {
              trace: 'req.query.q: typed by the reader. The result goes into `q`.',
              docs: 'checkText is this project’s helper: it refuses anything that is not text of 1 to 100 characters.',
              test: "An empty search is refused. “O'Brien” passes unchanged.",
            },
            'A length check is useful, but `q` is still text from a reader on every line below.',
          ),
          flaw(
            'raw',
            'sql',
            '  const books = await knex.raw("SELECT * FROM books WHERE title LIKE \'%" + q + "%\'");',
            {
              trace: '`q`: typed by the reader. Its length was checked, nothing more.',
              docs: 'knex is a query builder that passes values apart. knex.raw runs the text as it is.',
              test: "A search for “O'Brien” gives a database error.",
            },
            'The builder is safe, but raw switches that off, and the length check does not help.',
            [
              [
                "const books = await knex('books').where('title', 'like', '%' + q + '%');",
                'The builder passes the search text apart from the query.',
              ],
              [
                'const books = await knex.raw("… LIKE \'%" + q.replace("\'", "\'\'") + "%\'");',
                'Escaping by hand repairs this one test. The next kind of text breaks it again.',
              ],
              [
                'const q = checkText(req.query.q, 1, 20);',
                'Twenty characters are still joined into the query.',
              ],
            ],
          ),
          safe(
            'loans',
            "  const loans = await knex('loans').where('reader_id', req.user.id);",
            {
              trace: 'req.user.id: from the sign-in, not from the browser.',
              docs: 'where() passes the value apart from the query.',
              test: 'Test reader A sees only the loans of reader A.',
            },
            'The value is passed as data, and it limits the result to the signed-in reader.',
          ),
          safe(
            'csp',
            "  res.set('Content-Security-Policy', \"script-src 'self'\");",
            {
              trace: 'A fixed text from our own code.',
              docs: 'This header tells the browser to run only scripts from our own site.',
              test: 'The page works, and a test script from another address is blocked.',
            },
            'It is a good second layer. It does not repair a page that mixes text and code.',
          ),
          flaw(
            'results',
            'xss',
            "  res.send(page('<h2>Results for ' + q + '</h2>', books));",
            {
              trace: '`q`: typed by the reader, or put in a link that someone else made.',
              docs: 'page() is this project’s helper: it puts its first value into the page without changing it.',
              test: 'A search for “<b>roses</b>” shows a bold roses in the title.',
            },
            'The search text becomes page code. The security header limits the damage, but the page is still wrong.',
            [
              [
                "res.render('results', { q, books });",
                'The template shows the search text as text.',
              ],
              [
                "res.send(page('<h2>Results for “' + q + '”</h2>', books));",
                'Quotes around the text do not stop it from being page code.',
              ],
              [
                "if (books.length) res.send(page('<h2>Results for ' + q + '</h2>', books));",
                'With one book found, the same text still runs.',
              ],
            ],
          ),
        ],
      },
      {
        file: 'src/export.js',
        lines: [
          flaw(
            'zip',
            'command',
            "  spawn('zip', ['list.zip', req.query.list], { shell: true });",
            {
              trace: 'req.query.list: from the address, so chosen by the reader.',
              docs: 'spawn takes a list of values. With shell: true they are joined into one command for a shell after all.',
              test: 'A list called “my books” fails: it is read as two separate words.',
            },
            'The list of values looks safe, but shell: true turns it back into one command.',
            [
              [
                "spawn('zip', ['list.zip', listFile(req.user.id)]);",
                'No shell, and the file belongs to the signed-in reader.',
              ],
              [
                "spawn('zip', ['list.zip', req.query.list], { shell: true, timeout: 5000 });",
                'Five seconds are plenty for a command that should not run.',
              ],
              [
                "exec('zip list.zip ' + req.query.list);",
                'It says the same in a shorter way: a shell reads the reader’s text.',
              ],
            ],
          ),
        ],
      },
    ],
    promises: [
      {
        id: 'tests',
        says: "One test searches for O'Brien, and another checks that “<b>” shows as plain text.",
        safer: true,
        why: 'These harmless tests fail as soon as someone mixes text and code again.',
      },
      {
        id: 'csp',
        says: 'We have a security header now, so the search text can stay in the page as it was.',
        safer: false,
        why: 'The header is a second layer. The first one, showing text as text, is still missing.',
      },
      {
        id: 'length',
        says: 'I removed the length check, because safe queries make it unnecessary.',
        safer: false,
        why: 'Both do different work: the check stops huge or empty input, the query stays safe.',
      },
    ],
    modelRequest:
      "In `src/search.js` replace knex.raw with the query builder, and show the search text through a template. In `src/export.js` remove shell: true and use the list file of the signed-in reader. Keep the length check and the security header. Add tests: a search for O'Brien works, “<b>roses</b>” shows as plain text, and reader A cannot export the list of reader B.",
  }),
  flawCase({
    id: 'team-chat',
    tier: 3,
    title: 'Team chat: invitations',
    brief:
      'An agent added invitations and links to a team chat. Everyone who uses it is signed in, and that is exactly what makes it look safe.',
    project: 'team-chat',
    request: 'Let team admins invite people by e-mail, and let members post links.',
    files: [
      {
        file: 'src/invite.js',
        lines: [
          flaw(
            'admin',
            'access',
            "app.post('/admin/invite', signedIn, csrfToken, async (req, res) => {",
            {
              trace: 'signedIn: any member of any team. Nothing on this line asks for an admin.',
              docs: 'signedIn checks that someone is signed in. isAdmin checks that they run the team.',
              test: 'A normal test member sends the form and the invitation goes out.',
            },
            'Being signed in is not the same as being allowed. Every member can invite people.',
            [
              [
                "app.post('/admin/invite', signedIn, isAdmin, csrfToken, async (req, res) => {",
                'The server now checks the role on every request.',
              ],
              [
                "app.post('/admin-only/invite', signedIn, csrfToken, async (req, res) => {",
                'A name in the address checks nothing.',
              ],
              [
                "app.post('/admin/invite', signedIn, csrfToken, logVisit, async (req, res) => {",
                'You can read later who did it, but it still happens.',
              ],
            ],
          ),
          flaw(
            'team',
            'access',
            "  const [team] = await db.query('SELECT * FROM teams WHERE id = ?', [req.query.teamId]);",
            {
              trace:
                'req.query.teamId: from the address. The member’s own team is in req.user.teamId.',
              docs: 'The ? passes the value as data, so the text cannot change the query.',
              test: 'An admin of test team A sends the number of team B, and team B is opened.',
            },
            'The query is safe from injection, but the browser chooses the team.',
            [
              [
                "const [team] = await db.query('SELECT … WHERE id = ?', [req.user.teamId]);",
                'The team follows from who is signed in.',
              ],
              [
                "const [team] = await db.query('SELECT … WHERE id = ?', [Number(req.query.teamId)]);",
                'It is still a number that the browser chose.',
              ],
              [
                "const [team] = await db.query('SELECT … WHERE id = ?', [req.cookies.teamId]);",
                'A plain cookie can be changed in the browser too.',
              ],
            ],
          ),
          safe(
            'code',
            "  const link = '/join?code=' + crypto.randomBytes(16).toString('hex');",
            {
              trace: 'Made by our own code. Nothing from a member is in it.',
              docs: 'randomBytes gives values that cannot be guessed.',
              test: 'Two invitations get two different long codes.',
            },
            'Text is joined with +, but both parts are ours and the code cannot be guessed.',
          ),
          safe(
            'mail',
            "  await run('sendmail', [checkEmail(req.body.email)]);",
            {
              trace: 'req.body.email: typed by the admin and checked first.',
              docs: 'run is this project’s helper: it starts one program with a list of values, without a shell.',
              test: '“sam@example.com” gets a mail. “hello” is refused.',
            },
            'It starts a program, but the value is checked and passed in a list, without a shell.',
          ),
          '});',
        ],
      },
      {
        file: 'src/Message.jsx',
        lines: [
          flaw(
            'link',
            'xss',
            '  <a href={message.link}>{message.text}</a>',
            {
              trace: 'message.link and message.text: both typed by a member.',
              docs: 'React shows text safely, but it does not decide which addresses are fine. Some kinds of address run code instead of opening a page.',
              test: 'The link “hello” is accepted without any check. Only https addresses should be.',
            },
            'The text is safe. The address is not checked, and an address can hold code instead of a web page.',
            [
              [
                '<a href={onlyHttps(message.link)}>{message.text}</a>',
                'Only addresses that start with https are let through.',
              ],
              [
                '<a href={message.link} target="_blank">{message.text}</a>',
                'It opens in a new tab. The address is still unchecked.',
              ],
              [
                '<a href={message.link.trim()}>{message.text}</a>',
                'Removing spaces says nothing about the kind of address.',
              ],
            ],
          ),
        ],
      },
      {
        file: 'src/app.js',
        lines: [
          flaw(
            'details',
            'config',
            '  app.use(errorPage({ showDetails: true }));',
            {
              trace: 'A fixed setting, the same on your computer and on the live site.',
              docs: 'showDetails puts file names and code on the error page. It is meant for building, not for visitors.',
              test: 'A test error on the live copy shows folder names and code.',
            },
            'A setting for building goes live, and every error explains how the app works inside.',
            [
              [
                "app.use(errorPage({ showDetails: process.env.NODE_ENV === 'development' }));",
                'Details show on your own computer only.',
              ],
              [
                "app.use(errorPage({ showDetails: (req) => req.query.debug === '1' }));",
                'Anyone can type ?debug=1 after an address.',
              ],
              [
                'app.use(errorPage({ showDetails: true, title: "Oops" }));',
                'A friendlier title above the same details.',
              ],
            ],
          ),
        ],
      },
    ],
    promises: [
      {
        id: 'menu',
        says: 'Normal members no longer see “Invite people” in the menu.',
        safer: false,
        why: 'The address still works without the menu. The server has to check the role.',
      },
      {
        id: 'packages',
        says: 'The versions of our packages are fixed now, and a check for known problems runs on every change.',
        safer: true,
        why: 'Known problems in packages are one of the themes of the OWASP Top 10, and now you hear about them.',
      },
      {
        id: 'signed',
        says: 'Only signed-in people can post links, so the links are safe.',
        safer: false,
        why: 'A member can mean harm, or lose an account to someone who does.',
      },
    ],
    modelRequest:
      'In `src/invite.js` check isAdmin on the server and take the team from req.user.teamId. In `src/Message.jsx` allow only https links. In `src/app.js` show error details only in development. Add tests: a normal member cannot invite, an admin of team A cannot invite for team B, a link that is not https is not shown as a link, and a live error page shows no code.',
  }),
];
