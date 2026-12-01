# Week 11 · Optional: Maintain, Back Up, and Retire a Shipped App

**Study time:** ~1.25 hours | **Reading:** ~25 min | **Practice:** ~45 min | **Quiz + review:** ~15 min

## What you'll learn today
- Plan routine maintenance around real user and operational needs.
- Define a backup and test that it can be restored.
- Retire an app or feature without losing data or leaving users confused.

## 1. Keep maintenance deliberate

Maintenance includes updates, dependency review, error follow-up, and removing features that no longer serve users. Schedule work using evidence such as a known risk, an end-of-support date, or a recurring support problem.

For a fictional app, the **Build Graveyard** can help list retired experiments and their reasons. Record what was removed and what must remain available, rather than deleting an item just because it looks old.

## 2. Make backups recoverable

A backup is useful only if it can be restored. Decide what data matters, how often it changes, how long copies should be kept, and who can access them. Keep backup copies protected and separate from the system they are meant to recover.

Practice restoring a copy in a safe environment. Confirm the restored data is complete enough for the app's needs, then record the time and any missing steps.

## 3. Retire a feature with a plan

Before retirement, identify who uses the feature, whether data needs to be exported or kept, and where users should go next. Remove access in a staged way when possible, monitor for problems, and keep a rollback option until the change is verified.

## Worked example

A fictional team no longer supports an old report export. First check whether users still rely on it and whether existing reports must remain downloadable. Give notice, preserve required files, replace the entry point with a clear message, and verify that the rest of the app still works. Keep a safe recovery path until support requests return to normal.

## Key terms (add to your notes)
- **Maintenance:** planned work that keeps software useful and reliable.
- **Backup:** a protected copy of data for recovery.
- **Restore test:** a check that a backup can be used to recover data.
- **Retirement plan:** steps for safely ending support for an app or feature.

## Practice (≈45 min)

1. **Maintenance list (10 min):** Write three signals that could justify maintenance in a fictional app.
2. **Backup plan (15 min):** Name the data, copy schedule, access boundary, retention period, and restore check.
3. **Retirement plan (10 min):** Describe how you would notify users and handle their existing data.
4. **Recovery decision (10 min):** Set a condition for pausing or rolling back the retirement.

## You are done when
- [ ] The maintenance list ties work to evidence or user need.
- [ ] The backup plan includes a restore test and access boundary.
- [ ] The retirement plan explains notice and existing data handling.
- [ ] The rollback condition can be checked without guessing.

## Quiz (answers at the bottom)
1. How do you know a backup is useful?
2. What should be decided before retiring a feature?
3. Why keep a recovery path during a staged retirement?

### Answers
1. A restore test shows that the copy can recover the data needed by the app.
2. Who uses it, what happens to existing data, and what users should do next.
3. It lets the team reduce impact if the change causes an unexpected problem.

## Your notes template
- Maintenance signal:
- Data to protect:
- Backup and restore check:
- Retirement notice:
- Existing data:
- Rollback condition:

**Tomorrow:** Continue with Week 12 Day 1 and carry the maintenance plan into the next project phase.
