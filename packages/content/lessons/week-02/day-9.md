# Week 2 · Day 9: Securing Developer Accounts — Two-Factor Sign-In, Narrow Tokens and Private Repositories

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- Why your developer accounts (code hosting, AI tools, hosting, email) are part of your app's security
- How **two-factor sign-in** and **passkeys** protect an account even when a password leaks, and why recovery codes matter
- What an **access token** is, and how to keep one **narrow** (few permissions, one project) and **expiring**
- The difference between a **public** and a **private** repository, and what "public" really exposes
- Why a secret committed to Git **stays in its history** even after you delete the file, and why the fix is to revoke it
- What to do in the first ten minutes after you suspect an account or token has leaked

---

## Safety and boundaries

This lesson uses a **fictional developer and fictional accounts**.

- The practice is a paper audit. You do not need to change any real setting today.
- Never type a real password, token, recovery code or key into your notes, a prompt, a chat or a screenshot.
- If you choose to turn on two-factor sign-in for your own account, follow that provider's official help pages, and store your recovery codes offline in a safe place.
- Do not try to sign in to, test or "check" an account that is not yours.

---

## 1. Your accounts are part of your app

Tomorrow (Week 5 Day 1) you start using Git and a code-hosting site. From then on, whoever controls your accounts controls your code, your deployments and sometimes your users' data. Most real incidents for small projects are not clever hacks; they are a reused password, a token pasted into a public file, or a repository that was public by mistake.

The accounts that matter most:

| Account | What someone could do with it |
|---|---|
| **Email** | Reset the password of every other account |
| **Code hosting** (for example GitHub or GitLab) | Read or change your code, add hidden changes, delete history |
| **Hosting / deployment** | Replace your live site, read production secrets |
| **AI tools** | Read your conversations and pasted code, run up usage costs |
| **Payment and service dashboards** | Change payouts, read customer data |

> **Rule:** Protect your email first. It is the master key that resets everything else.

---

## 2. Two-factor sign-in and passkeys

A password alone is one factor: something you know. **Two-factor authentication (2FA)** adds a second proof, so a leaked password is not enough.

| Second factor | How it works | Strength |
|---|---|---|
| **Passkey or security key** | Your device or a small hardware key proves it is you; nothing to type | Strongest; resists fake login pages |
| **Authenticator app** | A six-digit code that changes every 30 seconds | Strong and common |
| **Text message code** | A code sent to your phone number | Better than nothing; weakest option |

Three habits go with it:

1. Use a **password manager**, so every account has a long, unique password.
2. Save the **recovery codes** the site gives you when you turn on 2FA. Store them offline (printed, or in your password manager), not in your project.
3. Never approve a sign-in prompt you did not start, and never read a code to someone who calls or messages you.

---

## 3. Access tokens: narrow and expiring

Tools often ask for an **access token** instead of your password: a long string that lets a program act as you. Treat it exactly like a password.

| Good token | Risky token |
|---|---|
| Can do one job (for example read one repository) | Has full access to every repository and setting |
| Works on one project | Works on every project you own |
| Expires in days or weeks | Never expires |
| Named after its purpose (`habit-jar-deploy-read`) | Named `token` or `test` |
| Stored in a password manager or an environment variable | Pasted into code, a chat or a README |

Most code-hosting sites offer **fine-grained** tokens that are limited to chosen repositories and permissions. Choose the smallest set that does the job. When a tool or tutorial asks for "full access", ask why, and look for a narrower option.

---

## 4. Public and private repositories

A **public** repository can be read by anyone on the internet, including automated scanners that look for keys within minutes of a push. A **private** repository can be read only by people you invite.

- Start new projects as **private** unless you have decided to share them.
- "Public" exposes **every file in every commit**, not only the latest version.
- Before making a repository public, review its history, its issues and its settings, not just its current files.
- Inviting a collaborator gives them access to everything in that repository; invite only who needs it, with the lowest role that works.

---

## 5. A secret in Git history stays there

Git keeps every commit. If you commit a file containing a key and then delete the file in the next commit, the key is still in the **history**, and anyone who can read the repository can find it.

```text
commit 3  remove .env            ← the file is gone from the latest version
commit 2  add .env with API key  ← the key is still readable here
commit 1  first page
```

Rewriting history is complicated and does not help if someone already copied the key. The safe order is:

1. **Revoke or rotate** the leaked key or token at the provider, so the old value stops working.
2. Replace it in your app with a new value stored outside the code (an environment variable; Week 15 Day 2 goes deeper).
3. Add the secret's file to `.gitignore` so it is not committed again.
4. Only then, if needed, clean the history with your host's documented process.

> **Rule:** Once a secret has been committed, assume it is leaked. Revoke first, tidy later.

---

## 6. Worked example: Maya's account check-up

**Maya** is a fictional beginner building "Habit Jar". Before her first push she reviews her accounts:

| Finding | Risk | Fix |
|---|---|---|
| Email uses the same password as an old forum | A breach of the forum unlocks her email | New unique password from a password manager, 2FA with an authenticator app |
| Code-hosting account has no 2FA | A phished password gives full access | Turn on a passkey; save recovery codes offline |
| A token named `token` with full access, no expiry | Anyone who finds it controls all her repositories | Delete it; create a fine-grained token for one repository, read-only, expiring in 30 days |
| New repository was created as public | Anything she commits is visible to everyone | Switch it to private until she decides to share |
| Her AI chat history contains a pasted `.env` file | The key is now outside her control | Rotate that key, delete the chat if possible, and stop pasting secrets into prompts |

Maya did not need any advanced skill. She listed each account, asked "what could someone do with this?", and fixed the biggest risks first.

---

## 7. If you think something leaked

1. **Stay calm and act quickly.** Minutes matter more than perfection.
2. **Revoke or rotate** the token, key or password at the provider.
3. **Sign out other sessions** and check recent activity on the account.
4. **Check what the key could reach**, and look for changes you did not make.
5. **Write down what happened** and what you changed, so you can explain it later.

Reporting a leak quickly is a sign of good practice, not a failure.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Two-factor authentication (2FA)** | Signing in with a password plus a second proof, such as a code or a device |
| **Passkey** | A sign-in method where your device proves who you are, with nothing to type or phish |
| **Recovery codes** | One-time codes that let you back in if you lose your second factor |
| **Password manager** | An app that creates and stores a unique, strong password for every account |
| **Access token** | A long secret string that lets a program act as you |
| **Fine-grained token** | A token limited to chosen projects and permissions |
| **Least privilege** | Giving an account, token or person only the access the job needs |
| **Public repository** | A repository anyone on the internet can read, including its history |
| **Private repository** | A repository only invited people can read |
| **Revoke / rotate** | Make an old secret stop working, and replace it with a new one |

---

## Practice / Exercise (≈35 min): Audit a fictional developer's accounts

**Goal:** Find the account risks of a fictional developer, rank them, and write a fix plan. Keep this exercise on paper.

### Step 1: Read the profile (5 min)

**Jonah** is building a fictional recipe site. His setup:

- Email: password reused on two shopping sites; no 2FA
- Code hosting: 2FA by text message; recovery codes saved in a file called `codes.txt` inside his project
- One token: full access to all repositories, never expires, also used by a website he tried once
- Repository `recipes-app`: public; commit 4 added `config.js` with a database password; commit 5 deleted it
- AI tool: he pasted `config.js` into a chat to ask why the app failed

**Task:** List every account and secret Jonah has.

**Completion check:** Your list has at least five items.

### Step 2: Rank the risks (10 min)

**Task:** For each item, write what someone could do with it, then rank the items from most to least urgent.

**Completion check:** Each item has a concrete consequence, and the email and the committed database password are near the top.

### Step 3: Write the fix plan (12 min)

**Task:** For each risk, write one fix. Include: which secrets to revoke or rotate first, the second factor you would choose, where recovery codes should live, and the narrowest token that would let the website do its job (or whether it needs one at all).

**Completion check:** The database password is rotated, not just deleted; the token is replaced by a narrow, expiring one; recovery codes leave the project folder.

### Step 4: Public or private? (8 min)

**Task:** Decide whether `recipes-app` should be public. List three things Jonah must check before making any repository public.

**Completion check:** Your list mentions the history (not only the current files), issues or comments, and the collaborator list.

### Use the Account Lockdown

1. Open **Account Lockdown** from Spec Pack and work through three rounds of fictional developers' accounts.
2. For each account, rate how urgent it is, choose the fix that makes a leaked secret useless, and plan your response when the alert arrives.

### Final checklist

- [ ] I can explain why email is the most important account to protect
- [ ] I can compare passkeys, authenticator apps and text message codes
- [ ] I know where recovery codes should and should not be stored
- [ ] I can describe a narrow, expiring token and why it is safer
- [ ] I can explain what a public repository exposes, including history
- [ ] I know that a committed secret must be revoked or rotated, not only deleted
- [ ] I can list the first steps after a suspected leak
- [ ] I used no real passwords, tokens, recovery codes or account details

---

## Quiz (answers at the bottom)

1. Why should you protect your email account first?
2. Which second factor resists fake login pages best?
3. Name two properties of a safe access token.
4. A key was committed and then the file was deleted. Is the key safe? What should you do first?
5. What does a public repository expose besides the latest files?
6. Where should recovery codes be kept?
7. What is the first action after you suspect a token leaked?

<details>
<summary>Answers</summary>

1. Email can reset the passwords of most other accounts, so whoever controls it can take over the rest.
2. A passkey or hardware security key, because it proves the real site and gives an attacker nothing to type or copy.
3. Examples: limited to one project, the smallest set of permissions, an expiry date, a clear purpose name, stored outside the code.
4. No. It is still in the Git history. Revoke or rotate the key at the provider first, then store the new one outside the code.
5. Every file in every commit (the full history), plus issues, comments and other repository content.
6. Offline or in a password manager, never in the project folder or a public place.
7. Revoke or rotate it at the provider so the leaked value stops working.

</details>

---

## Your notes template

```text
Today I learned:
-
The account I will protect first, and how:
-
A rule I will follow for tokens:
-
What I will do if a secret is committed:
-
```

**Tomorrow:** Start Week 5 with Git and GitHub: your undo button for AI mistakes, with the accounts you just secured.
