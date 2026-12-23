# Worked solution: Week 9 · Day 8: Common Web Attacks — XSS, Injection, CSRF and the OWASP Top 10

This practice names the flaw in five fictional snippets, rewrites each safely and builds a review checklist. Everything stays offline; nothing here is tested against a real site.

## Step 1: Name the flaw (10 min)

Snippet 1 puts the user's bio into the page with innerHTML. That is cross-site scripting: a bio containing markup would be run in every visitor's browser, where it could act as that visitor.

Snippet 2 joins the request's id into a DELETE query. That is SQL injection: the text could change the query, for example to delete many rows instead of one.

Snippet 3 joins a folder name from the URL into a shell command. That is command injection: the text could add extra commands that run on the server.

Snippet 4 is a settings change protected only by a cookie with SameSite set to None and no CSRF token. That is cross-site request forgery: another site could make a signed-in learner's browser change their email address.

Snippet 5 uses dangerouslySetInnerHTML with comment text. That is cross-site scripting again, because it opts out of React's automatic escaping.

## Step 2: Write the safe version (12 min)

For snippet 1, create the bold element and set its textContent to the bio, so the bio is always shown as text.

For snippet 2, use a parameterized query: DELETE FROM tasks WHERE id equals a question-mark placeholder, with the id passed separately in the values list.

For snippet 3, avoid the shell. Use a zip library, or execFile with zip as the program and the arguments as a list. Use the app's own known backup folder, not a folder name taken from the URL.

For snippet 4, set the session cookie to SameSite Lax, keep it HttpOnly and Secure, keep the framework's CSRF token check on the form, and ask for the password again before changing the email address.

For snippet 5, render the comment as plain text in curly braces, so React escapes it. If formatted comments are truly needed, pass them through a maintained sanitiser first.

## Step 3: Add the missing checks (8 min)

Parameters stop injection, but snippet 2 has two more gaps. Anyone could delete any task, so add an ownership check: delete only where the id matches and the owner id is the signed-in user, and return not found or forbidden otherwise. The id is also never validated, so check that it is a positive whole number, or the app's id format, before the query runs.

## Step 4: Write a review checklist (5 min)

For injection: is user text ever joined into HTML, SQL or a shell command? For access control: does every read and change check that the data belongs to the signed-in user? For misconfiguration: are debug mode, default settings or disabled protections such as CSRF left on, or switched off? For dependencies: are new packages real, maintained and needed? For authentication: are sign-in, sessions, cookies and password resets handled the way Week 13 taught?

## What a strong answer shows

- Each snippet is matched to the right attack, with one sentence on the harm.
- No safe version joins user text into a page, a query or a command.
- Parameterized queries, textContent or escaped output, argument lists without a shell, and SameSite cookies with CSRF tokens are used correctly.
- Ownership and validation are added on top of the injection fix.
- The checklist turns the OWASP themes into questions, and nothing was tested on a system the learner does not own.
