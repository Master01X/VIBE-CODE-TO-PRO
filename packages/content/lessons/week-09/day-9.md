# Week 9 · Day 9: Privacy Law and Legal Basics for a Launch

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- Why a small app that collects **personal data** has legal duties, even before it earns money
- What a **privacy policy** and **terms of use** are for, and what each must honestly say
- The main ideas of two privacy laws you are likely to meet: **Malaysia's Personal Data Protection Act (PDPA)** and the **EU General Data Protection Regulation (GDPR)**
- How to handle a **data access or deletion request** step by step
- What a **software licence** allows, and how to check the licences of your code, dependencies and assets
- When to stop and get advice from a qualified lawyer

---

## Safety and boundaries

This lesson is **general education, not legal advice**.

- Laws differ by country, change over time and depend on the facts of each app. Check the official regulator's guidance for the places you serve, and ask a qualified lawyer before relying on any document for a real launch.
- The practice uses a **fictional app and fictional people**. Do not use real personal data in your notes.
- Do not copy another company's privacy policy or terms word for word. Their text describes their app, not yours, and may be protected by copyright.
- Never collect data "just in case". Collecting less is the safest legal and security choice (Week 16 Day 1).

---

## 1. Why a small app has legal duties

**Personal data** is any information about an identifiable person: a name, an email address, a phone number, a photo, a location, an account ID, even a device ID or habits linked to an account. The moment your app stores any of it, privacy laws may apply. Most of them do not care whether you are a company of one or whether the app is free.

Privacy laws ask the same few questions:

| Question | What it means for your app |
|---|---|
| **What** do you collect? | Only the data you need for a stated purpose |
| **Why** do you collect it? | A clear purpose, told to the person before you collect |
| **Who** else sees it? | Hosting, email, payment and analytics providers you share it with |
| **How long** do you keep it? | A retention period; delete it when it is no longer needed |
| **How** is it protected? | Security measures (Weeks 15 and 16) |
| **What can the person do?** | See, correct, delete or take a copy of their data, and withdraw consent |

---

## 2. Privacy policy and terms of use

| Document | Purpose | Must cover |
|---|---|---|
| **Privacy policy** (privacy notice) | Tells people honestly what you do with their personal data | What you collect, why, who receives it, how long you keep it, their rights, how to contact you, and changes to the policy |
| **Terms of use** (terms of service) | The rules for using your app, and the limits of your responsibility | Who may use it, acceptable use, accounts, payments and refunds, ending an account, limits of liability, governing law |

Two rules matter more than wording:

1. **It must be true.** A policy that says "we never share your data" while your app sends emails through a provider is wrong. Build the policy from your **data map** (Section 6), not from a template.
2. **It must be easy to find and read**: linked from the sign-up page and the app's footer or settings, in plain language.

AI tools can help draft these documents from your data map, but they can also invent promises you do not keep or laws that do not apply. Treat an AI draft as a starting point for review, not a finished legal document.

---

## 3. Malaysia's Personal Data Protection Act (PDPA)

Malaysia's **Personal Data Protection Act 2010** protects personal data processed in **commercial transactions**. It was amended in 2024. It is built on seven principles:

| Principle | In plain words |
|---|---|
| **General** | Have a lawful purpose and, in most cases, the person's consent |
| **Notice and choice** | Tell people what you collect and why, in Malay and English |
| **Disclosure** | Do not share data for other purposes without consent |
| **Security** | Protect data from loss, misuse and unauthorised access |
| **Retention** | Do not keep data longer than needed |
| **Data integrity** | Keep data accurate, complete and up to date |
| **Access** | Let people see and correct their data |

The 2024 amendments added, among other things: notifying the Personal Data Protection Commissioner (and in some cases the affected people) of a **data breach**, appointing a **data protection officer** in many cases, a **right to data portability**, and direct **security duties for data processors** such as service providers. Penalties were also raised. Check the Commissioner's current guidelines for the exact duties and thresholds that apply to you.

---

## 4. The EU General Data Protection Regulation (GDPR)

The **GDPR** protects people in the European Union. It can apply to an app based anywhere, including Malaysia, if the app **offers goods or services to people in the EU** or **monitors their behaviour**.

Key ideas:

- **Lawful basis:** every use of personal data needs a legal reason, such as consent, a contract with the person, or a legitimate interest you have weighed against their rights.
- **Data minimisation and purpose limitation:** collect only what you need, and use it only for the purposes you stated.
- **People's rights:** access, correction, deletion ("right to be forgotten"), restriction, objection and data portability.
- **Breach notification:** a reportable breach must normally be reported to the supervisory authority within **72 hours** of becoming aware of it.
- **Processors:** providers that handle data for you need a written agreement (a data processing agreement).
- **International transfers:** sending EU personal data to other countries needs extra safeguards.

Other places have their own laws, for example Singapore's PDPA, Indonesia's PDP Law and various US state laws. The same habits (collect less, be honest, honour requests, protect data) prepare you for most of them.

---

## 5. Handling access and deletion requests

People may ask to **see**, **correct** or **delete** their data. Plan the process before launch:

1. **Give people a way to ask:** a settings button, or a contact email named in the privacy policy.
2. **Confirm identity:** make sure the request comes from the account owner, for example from the signed-in account or the verified email address. Never send data to an unverified address.
3. **Find every copy:** the main database, uploaded files, email lists, analytics and logs, and providers you shared data with.
4. **Act and confirm:** export or delete, then tell the person what was done, within the legal time limit.
5. **Explain exceptions:** data you must keep by law (for example invoices for tax) can be kept, but only that data, and only as long as required.
6. **Plan for backups:** deleted data may stay in backups until they expire. Say so honestly, and make sure restored backups do not bring deleted accounts back.
7. **Keep a short record** of the request and what you did, without copying the personal data into it.

---

## 6. Software licences

Code, fonts, images, icons and sounds all come with a **licence**: the rules for using, changing and sharing them.

| Licence type | Examples | What it usually means |
|---|---|---|
| **Permissive** | MIT, BSD, Apache-2.0 | You may use and change it, even in a paid app; keep the copyright and licence notice |
| **Copyleft** | GPL, AGPL | If you distribute (or, for AGPL, run as a network service) a program built on it, you may have to share your source under the same licence |
| **No licence** | A repository with no licence file | All rights reserved: you may not reuse it without permission |
| **Asset licences** | Fonts, stock images, icons | Check whether commercial use, changes and attribution are allowed |

Habits for a launch:

- Check the licence of every dependency (Week 5 Day 6) and asset before you ship, and keep the required notices.
- Choose a licence for your **own** repository if you share it publicly; without one, others may not reuse it.
- AI-generated code and images may resemble existing work. Review them like any other source, and avoid asking an AI to reproduce a named product's code, logo or art.

---

## 7. Worked example: legal prep for Habit Jar

Habit Jar (fictional) collects an email address, a display name, habit names and daily taps. It uses a hosting provider, an email provider for password resets, and privacy-friendly analytics. Some learners are in Malaysia, some in Germany.

**Data map:**

| Data | Why | Shared with | Kept for |
|---|---|---|---|
| Email | Sign-in and password resets | Hosting, email provider | Until the account is deleted |
| Display name | Shown on the learner's own screen | Hosting | Until the account is deleted |
| Habits and taps | The app's main feature | Hosting | Until the account is deleted |
| Page views (no names) | Improve the app | Analytics provider | 12 months |

**Decisions:**

- Drop the optional "birthday" field the AI added: it had no purpose.
- Write the privacy policy from the data map, in plain language, with a Malay version for Malaysian learners, and the GDPR rights for EU learners.
- Add a **Delete my account** button that removes the account, habits and taps, removes the learner from the email provider, and explains that backups expire after 30 days.
- Write a short breach plan: who checks, who decides, and how to notify the regulator within the legal time limit.
- List all dependencies and their licences, keep the MIT notices, and replace one icon pack whose licence did not allow commercial use.
- Ask a lawyer to review the policy and terms before the public launch.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Personal data** | Any information about an identifiable person |
| **Privacy policy** | A public notice explaining what personal data an app collects, why, and people's rights |
| **Terms of use** | The rules for using an app, and the limits of the owner's responsibility |
| **Data map** | A table of what data you collect, why, who receives it and how long you keep it |
| **Data minimisation** | Collecting only the data you need for a stated purpose |
| **Retention period** | How long you keep data before deleting it |
| **Data subject request** | A person's request to see, correct, delete or take a copy of their data |
| **Data processor** | A provider that handles personal data on your behalf |
| **PDPA** | Malaysia's Personal Data Protection Act 2010, amended in 2024 |
| **GDPR** | The EU General Data Protection Regulation |
| **Software licence** | The rules for using, changing and sharing code or assets |
| **Copyleft** | A licence that requires shared changes to use the same licence |

---

## Practice / Exercise (≈35 min): Prepare a fictional app for launch

**Goal:** Build a data map, plan a deletion process and check licences for a fictional app. Keep this exercise on paper and fictional.

### Step 1: Build the data map (10 min)

**StudySprint** (fictional) collects a name, an email, a school name, a weekly goal, an optional profile photo and crash reports. It uses hosting, an email provider and a crash-reporting service. Learners are in Malaysia and France.

**Task:** Make a data map with the columns: data, why, shared with, kept for. Mark any field that has no clear purpose.

**Completion check:** Every row has a purpose and a retention period, and you questioned at least one field.

### Step 2: Draft the privacy policy outline (8 min)

**Task:** Write the headings of StudySprint's privacy policy and one honest sentence under each, based on your data map.

**Completion check:** Your outline covers what, why, who receives it, how long, the person's rights, contact details and changes, and makes no promise the data map contradicts.

### Step 3: Plan a deletion request (10 min)

A learner emails: "Please delete my account and all my data."

**Task:** Write the steps StudySprint follows, from confirming identity to replying, including providers and backups.

**Completion check:** Your steps confirm identity first, cover every place in the data map, mention backups and end with a confirmation to the learner.

### Step 4: Check the licences (7 min)

StudySprint uses: a date library (MIT), a charting library (AGPL), a font ("free for personal use only") and code copied from a repository with no licence file.

**Task:** For each, write whether it is fine for a paid web app and what to do.

**Completion check:** You kept the MIT notice, flagged the AGPL library for review, replaced the font and removed or replaced the unlicensed code.

### Use the Privacy Desk

1. Open **Privacy Desk** from Spec Pack (Security & launch) and prepare three fictional apps for launch: repair the data map, check the AI-written policy against it, and sort the licences.
2. When a message lands in the inbox, decide what to do and write an honest answer. This is practice, not legal advice.

### Final checklist

- [ ] I can say what counts as personal data
- [ ] I can explain what a privacy policy and terms of use must cover
- [ ] I can name the PDPA's seven principles and some 2024 changes
- [ ] I can explain when the GDPR can apply to an app outside the EU
- [ ] I can list the steps of a deletion request, including backups
- [ ] I can tell a permissive licence from a copyleft one, and know "no licence" means no reuse
- [ ] I know this is general education and when to ask a lawyer
- [ ] I used only fictional apps and people

---

## Quiz (answers at the bottom)

1. Name three examples of personal data an app might collect.
2. Why must a privacy policy be built from your own data map?
3. Name four of the PDPA's seven principles.
4. When can the GDPR apply to an app run from Malaysia?
5. What is the first step when someone asks you to delete their data?
6. A repository has no licence file. May you copy its code into your app?
7. What should you do with an AI-drafted privacy policy?

<details>
<summary>Answers</summary>

1. Examples: name, email address, phone number, photo, location, account ID, device ID, habit data linked to an account.
2. Because it must describe what your app really does; a copied or invented policy may promise things you do not do.
3. Any four of: general, notice and choice, disclosure, security, retention, data integrity, access.
4. When it offers goods or services to people in the EU or monitors their behaviour.
5. Confirm that the request really comes from the account owner.
6. No. Without a licence, all rights are reserved, so you need the author's permission.
7. Check every statement against your data map, remove anything untrue, and have it reviewed by a qualified lawyer before a real launch.

</details>

---

## Your notes template

```text
Today I learned:
-
The data I will stop collecting:
-
My deletion request steps:
-
A licence I need to check:
-
```

**Next week:** Begin Week 17 by learning how to prevent project tangles with clear structure, conventions, and decisions.
