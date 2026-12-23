# Worked solution: Week 2 · Day 9: Securing Developer Accounts — Two-Factor Sign-In, Narrow Tokens and Private Repositories

This practice audits Jonah's fictional accounts, ranks the risks and writes a fix plan. Here is one complete answer; your order may differ slightly if your reasons are clear.

## Step 1: Read the profile (5 min)

Jonah has six things to protect: his email account, his code-hosting account, the recovery codes in codes.txt, the full-access token, the public recipes-app repository with the database password in its history, and the AI chat that now contains config.js.

## Step 2: Rank the risks (10 min)

First, the database password in commit 4. Deleting the file in commit 5 did not remove it from the history, and the repository is public, so anyone, including automated scanners, can read it and reach the database.

Second, the email account. It reuses a shopping-site password and has no two-factor sign-in, so a breach of either shop could give someone his email and, through password resets, every other account.

Third, the token. It has full access to every repository, never expires and was given to a website he tried once, so that site, or anyone who breaches it, can control all his code.

Fourth, the recovery codes inside the project. If the folder is ever committed or shared, they let someone bypass his second factor.

Fifth, the pasted config.js. The database password now sits in a chat history outside his control.

Sixth, text-message codes on code hosting. They are better than nothing, but they are the weakest second factor.

## Step 3: Write the fix plan (12 min)

Rotate the database password first, at the database provider, so the leaked value stops working. Then store the new one in an environment variable, add the config file to .gitignore and keep it out of commits. Deleting the file again would not help; rotation is the fix.

For email, set a new, unique password from a password manager and turn on an authenticator app or a passkey.

Revoke the full-access token, and ask whether the website needs a token at all. If it does, create a fine-grained token limited to one repository, read-only, expiring in thirty days, with a name that says what it is for.

Move the recovery codes out of the project, into a password manager or a printed copy kept somewhere safe, and delete codes.txt.

Treat the chat as exposure. The rotation above already covers the password; delete the chat if the tool allows it, and stop pasting secrets into prompts.

Upgrade code hosting from text messages to a passkey or an authenticator app.

## Step 4: Public or private? (8 min)

recipes-app should be private until Jonah decides to share it and has cleaned it up.

Before making any repository public, he checks the full history, not only the current files, for secrets and personal data. He checks the issues, pull requests and comments for pasted keys or private details. He checks the collaborator list and the repository's settings and connected apps, to see who and what has access.

## What a strong answer shows

- The committed database password is rotated, not just deleted, because Git history keeps it.
- Email is protected early, because it can reset every other account.
- The full-access token is replaced by a narrow, expiring one, or removed.
- Recovery codes leave the project folder.
- Going public means checking the history, the issues and the collaborators.
- No real passwords, tokens or codes appear anywhere in the notes.
