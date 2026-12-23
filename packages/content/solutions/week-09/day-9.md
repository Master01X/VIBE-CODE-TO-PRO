# Worked solution: Week 9 · Day 9: Privacy Law and Legal Basics for a Launch

This practice prepares the fictional StudySprint app for launch: a data map, a privacy policy outline, a deletion process and a licence check. It is general education, not legal advice; a real launch needs the regulator's current guidance and a qualified lawyer.

## Step 1: Build the data map (10 min)

Name: used to greet the learner on their own screen, shared with the hosting provider, kept until the account is deleted.

Email: used for sign-in and password resets, shared with hosting and the email provider, kept until the account is deleted.

School name: question it. If no feature uses it, stop collecting it. If it groups learners into classes, keep it only for that purpose and say so.

Weekly goal: used for the app's main feature, shared with hosting, kept until the account is deleted.

Profile photo: optional, shown only to the learner, stored with hosting, deleted with the account or when removed. Consider whether a photo is needed at all.

Crash reports: used to fix bugs, shared with the crash-reporting service, kept for 90 days, set up to leave out names, emails and typed content.

## Step 2: Draft the privacy policy outline (8 min)

What we collect: your name, email, weekly goal, an optional photo, and crash reports that contain no names or emails.

Why: to run your account, send password resets, track your goal and fix bugs.

Who receives it: our hosting, email and crash-reporting providers, only to provide those services.

How long we keep it: account data until you delete your account; crash reports for 90 days; backups expire after 30 days.

Your rights: you can see, correct, download or delete your data, and withdraw consent. Learners in the EU also have rights under the GDPR.

Contact: the email address that handles privacy requests.

Changes: we will tell you before important changes take effect.

The policy is offered in Malay and English for Malaysian learners, and it promises nothing the data map contradicts.

## Step 3: Plan a deletion request (10 min)

First, confirm identity. Reply only to the verified account email, or ask the learner to confirm from the signed-in account, and do not act on a request from an unverified address.

Then delete the account record, name, email, weekly goal and photo from the database and file storage. Remove the learner from the email provider's lists, and delete or confirm that the crash reports contain no personal data.

Keep only what the law requires, such as invoices if StudySprint is paid, and only for the required period. Explain that backups expire after 30 days, and make sure a restored backup cannot bring the account back. Reply to the learner within the legal time limit, saying what was deleted and what, if anything, was kept and why. Log the request date and action taken, without copying the personal data into the log.

## Step 4: Check the licences (7 min)

The MIT date library is fine for a paid web app. Keep its copyright and licence notice.

The AGPL charting library needs review before launch, because running it in a network service can require sharing the app's source under the same licence. Replace it with a permissively licensed library, or get advice.

The font that is free for personal use only is not allowed in a commercial app. Replace it with an openly licensed font, or buy a commercial licence.

The code copied from a repository with no licence is all rights reserved. Remove it and rewrite the feature yourself, or ask the author for permission.

## What a strong answer shows

- Every piece of data has a purpose, the providers that receive it and a retention period, and unneeded fields are questioned.
- The privacy policy outline is honest, matches the data map and covers people's rights and contact details.
- The deletion process confirms identity first, covers every copy including providers and backups, and confirms back to the learner.
- Licences are checked for code, libraries and assets, and "no licence" is treated as no permission.
- The answer is framed as preparation for review by a qualified lawyer, using fictional data only.
