# Week 9 · Day 8: Common Web Attacks — XSS, Injection, CSRF and the OWASP Top 10

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- The one idea behind most web attacks: **data treated as code**
- What **cross-site scripting (XSS)** is, and how safe output handling and a content security policy prevent it
- What **SQL injection** and **command injection** are, and why **parameterized queries** and avoiding the shell are the fix
- What **cross-site request forgery (CSRF)** is, and how cookie settings and tokens prevent it
- What the **OWASP Top 10** is, and how to use it as a review checklist for AI-written code
- How to spot these patterns in a fictional diff and ask an AI for the safe version

---

## Safety and boundaries

This lesson is **defensive, offline and fictional only**.

- You learn to **recognise and prevent** these flaws in your own code. You do not learn to attack anything.
- Never test an attack against a site, app or service you do not own or have written permission to test. That is illegal in most countries, including under computer misuse laws.
- Do not search for, copy or run attack payloads. The examples below use harmless placeholder text to show the shape of a flaw, not a working attack.
- If you find a real flaw in someone else's app, report it through their published security contact or disclosure process, and do nothing else with it.

---

## 1. One idea behind most attacks: data treated as code

In Week 15 you validated input (Day 3), checked access (Day 4) and treated AI output as untrusted (Day 6). Most classic web attacks share one root cause: **text from a user is mixed into something that gets run** (a web page, a database query or a terminal command) so that the user's text is treated as **instructions** instead of **data**.

The fixes share one idea too: **keep data and code separate**. Use the tool's safe way of inserting a value, one that always treats the value as plain data, instead of building code by joining text together.

> **Rule:** Never build a page, query or command by gluing user text into it. Use the safe, built-in way to pass values.

---

## 2. Cross-site scripting (XSS)

**What happens:** user text is inserted into a page as HTML, so the browser runs it as part of the page. Another user's browser then runs code the attacker wrote, which can read their page, act as them or show fake forms.

| Unsafe pattern | Safe pattern |
|---|---|
| `card.innerHTML = '<p>' + note.text + '</p>'` | `p.textContent = note.text` |
| React: `<div dangerouslySetInnerHTML={{ __html: note.text }} />` | React: `<div>{note.text}</div>` (escaped automatically) |
| Building HTML strings on the server from user text | The template engine's default escaped output |

Defences, in order:

1. **Escape output by default.** Modern frameworks do this; most XSS comes from opting out (`innerHTML`, `dangerouslySetInnerHTML`, "raw" or "safe" filters).
2. **Sanitise** with a maintained library if you truly must show user-written HTML (for example a rich-text editor).
3. Add a **Content Security Policy (CSP)**, a response header that tells the browser which scripts are allowed, so injected script is blocked even if one slips through.
4. Keep session cookies **`HttpOnly`** (Week 15 Day 5) so script cannot read them.

---

## 3. SQL injection

**What happens:** user text is joined into a database query, so the text can change what the query does: read other people's rows, change data or delete tables.

```js
// UNSAFE: the user's text becomes part of the SQL
db.query("SELECT * FROM notes WHERE owner = '" + userInput + "'");

// SAFE: a parameterized query; the value is always treated as data
db.query('SELECT * FROM notes WHERE owner = ?', [userInput]);
```

- **Parameterized queries** (also called prepared statements, with `?`, `$1` or `:name` placeholders) are the fix. Escaping by hand is not.
- An **ORM** or query builder uses parameters for you, unless you use its "raw" query feature with joined text.
- Validation (Week 15 Day 3) and least-privilege database accounts limit the damage, but they do not replace parameters.

---

## 4. Command injection

**What happens:** user text is joined into a terminal command the server runs, so the text can run extra commands on the server.

```js
// UNSAFE: the whole string goes through a shell
exec('convert ' + uploadedName + ' thumb.png');

// SAFER: no shell; the name is passed as one argument
execFile('convert', [safeStoredPath, 'thumb.png']);
```

Defences:

1. **Avoid running commands at all** when a library can do the job.
2. If you must, use the form that takes a **list of arguments** and does not start a shell (`execFile`, `spawn` without `shell: true`, `subprocess.run([...])` in Python).
3. Never pass user text as the command name; use **your own** stored file names and paths (Week 13 Day 4 showed why uploads get a generated name).

---

## 5. Cross-site request forgery (CSRF)

**What happens:** a learner is signed in to your app. They visit another site, which quietly makes their browser send a request to your app, for example "change my email". The browser attaches your app's cookie automatically, so your app thinks the learner asked for it.

Defences:

| Defence | How it helps |
|---|---|
| `SameSite=Lax` or `Strict` on the session cookie | The browser does not send the cookie on most requests started by other sites |
| A **CSRF token** in each form | Another site cannot read or guess the token, so its forged request is rejected |
| Never change data on `GET` | Links and images cannot trigger a change |
| Re-ask for the password for big changes | Email, password and payment changes need fresh proof |

Most web frameworks include CSRF protection; keep it on, and ask before an AI turns it off "to fix an error".

---

## 6. The OWASP Top 10 as a review checklist

The **OWASP Top 10** is a list of the most important web application security risks, published by the Open Worldwide Application Security Project and updated every few years. You do not need to memorise its order. Use its themes as questions when you review AI-written code:

| Theme | Question to ask | Where you met it |
|---|---|---|
| Broken access control | Can a user read or change data that is not theirs? | Week 15 Day 4 |
| Injection (SQL, command, XSS) | Is user text ever glued into a page, query or command? | Today |
| Security misconfiguration | Are debug mode, default passwords or open settings left on? | Week 19 Day 1 |
| Vulnerable or untrusted components | Are dependencies known, maintained and up to date? | Week 15 Day 2 |
| Authentication failures | Are sign-in, sessions and resets handled safely? | Week 13 Day 2 |
| Cryptographic failures | Is sensitive data sent over HTTPS and stored safely? | Week 15 Day 5 |
| Insecure design | Was abuse considered when the feature was planned? | Week 7 specs |
| Logging and alerting failures | Would you notice an attack, without logging secrets? | Week 20 |

---

## 7. Worked example: reviewing a search feature

You asked an AI to add search to a fictional notes app. Its diff:

```js
app.get('/search', async (req, res) => {
  const rows = await db.query(
    "SELECT * FROM notes WHERE title LIKE '%" + req.query.q + "%'"
  );
  res.send('<h2>Results for ' + req.query.q + '</h2>' + rows.map(renderRow).join(''));
});
```

| Finding | Attack it allows | Safe version |
|---|---|---|
| Search text joined into SQL | SQL injection | `db.query('SELECT ... WHERE title LIKE ? AND owner_id = ?', ['%' + q + '%', userId])` |
| No `owner_id` condition | Broken access control: everyone's notes are searchable | Add the owner check from Week 15 Day 4 |
| Search text joined into HTML | Reflected XSS | Render with the template's escaped output |
| No length limit on `q` | Very large inputs | Validate: text, 1–100 characters |

Your follow-up request named all four findings, asked for a parameterized query, the owner check, escaped output and validation, and asked for tests: a search for `O'Brien` (a harmless apostrophe that breaks joined SQL) still works, and another user's notes never appear.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Injection** | User text treated as code inside a page, query or command |
| **Cross-site scripting (XSS)** | User text run as script in another user's browser |
| **Output escaping** | Converting special characters so text is shown, not run |
| **Content Security Policy (CSP)** | A header that tells the browser which scripts may run |
| **SQL injection** | User text changing what a database query does |
| **Parameterized query** | A query where values are passed separately and always treated as data |
| **Command injection** | User text running extra commands on the server |
| **Cross-site request forgery (CSRF)** | Another site making a signed-in user's browser send a request |
| **CSRF token** | A secret per-form value another site cannot read or guess |
| **OWASP Top 10** | A widely used list of the most important web application security risks |

---

## Practice / Exercise (≈35 min): Find the flaws in a fictional app

**Goal:** Spot data-treated-as-code patterns in fictional snippets and write the safe version. Keep this exercise offline and on paper.

### Step 1: Name the flaw (10 min)

For each snippet, name the attack it allows:

1. `profile.innerHTML = '<b>' + user.bio + '</b>';`
2. `db.query("DELETE FROM tasks WHERE id = " + req.body.id);`
3. `exec('zip backup.zip ' + req.query.folder);`
4. A `POST /settings/email` route with a session cookie set to `SameSite=None` and no CSRF token
5. `<div dangerouslySetInnerHTML={{ __html: comment.text }} />`

**Completion check:** Five snippets, five attack names, each with one sentence on what an attacker could do.

### Step 2: Write the safe version (12 min)

**Task:** Rewrite each snippet safely, using `textContent` or escaped output, parameterized queries, argument lists without a shell, and cookie settings or tokens.

**Completion check:** No safe version joins user text into HTML, SQL or a command.

### Step 3: Add the missing checks (8 min)

**Task:** For snippet 2, add what else is missing besides parameters: who may delete this task, and what input is valid.

**Completion check:** You added an ownership check and validation for `id`.

### Step 4: Write a review checklist (5 min)

**Task:** Write five questions, based on Section 6, that you will ask about every AI change that touches user input.

**Completion check:** Your questions cover injection, access control, misconfiguration, dependencies and authentication.

### Use the Flaw Spotter

1. Open **Flaw Spotter** from Spec Pack (Security & launch) and review three changes from an agent. Everything in it is fictional, and every test uses harmless text.
2. For each marked line, check where the data comes from, rule on it, name the attack and pick the safe version. Then judge the agent's promises and write your request.

### Final checklist

- [ ] I can explain "data treated as code" in my own words
- [ ] I can spot unsafe HTML insertion and name the safe alternative
- [ ] I can explain why parameterized queries prevent SQL injection
- [ ] I avoid shells and pass arguments as a list when a command is unavoidable
- [ ] I can explain CSRF and two defences against it
- [ ] I can use the OWASP Top 10 themes as review questions
- [ ] I worked only on fictional code and tested nothing I do not own

---

## Quiz (answers at the bottom)

1. What single root cause do XSS, SQL injection and command injection share?
2. Why is `textContent` safer than `innerHTML` for user text?
3. What fixes SQL injection: escaping by hand, or parameterized queries?
4. How should a server run a command that needs a file name?
5. What does `SameSite=Lax` on a session cookie help prevent?
6. What is the OWASP Top 10, and how should you use it?
7. You find a flaw in someone else's live app. What should you do?

<details>
<summary>Answers</summary>

1. User text is mixed into something that gets run, so it is treated as code instead of data.
2. `textContent` always shows text as text; `innerHTML` turns it into HTML the browser may run.
3. Parameterized queries, which always pass values as data. Escaping by hand is easy to get wrong.
4. Avoid the command if a library can do it; otherwise pass a list of arguments without a shell, using the app's own stored file names.
5. Cross-site request forgery, because the browser does not send the cookie on most requests started by other sites.
6. A widely used list of the most important web application security risks; use its themes as review questions, not as a ranking to memorise.
7. Do not test further. Report it through the owner's published security contact or disclosure process.

</details>

---

## Your notes template

```text
Today I learned:
-
The unsafe pattern I will look for first:
-
The safe alternative I will ask an AI for:
-
My five review questions:
-
```

**Tomorrow:** Prepare the legal basics for a launch: a privacy policy and terms, deletion requests, privacy laws such as Malaysia's PDPA and the GDPR, and software licences.
