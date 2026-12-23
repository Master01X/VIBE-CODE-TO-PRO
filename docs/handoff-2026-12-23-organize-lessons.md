# Handoff: organizing-an-app lessons and lab (2026-12-23)

Read `AGENTS.md` first, then `handoff-2026-12-22-labs.md` for how labs, tests and reviews are wired. This file covers what was added after version 0.13.0.

## What was added

| Folder lesson   | On screen     | Change                                                                                    |
| --------------- | ------------- | ----------------------------------------------------------------------------------------- |
| `week-04/day-2` | Week 7 Day 2  | New step "What can users change?", practice Step 6, template line, quiz questions 8 and 9 |
| `week-04/day-7` | Week 8 Day 1  | New step "Start with the app map", first exercise step, checklist item                    |
| `week-07/day-2` | Week 12 Day 2 | New step "Spacing, alignment, and grouping", exercise Part E "Fix a crammed screen"       |
| `week-07/day-6` | Week 12 Day 6 | New required lesson "Organize the Whole App", with worked solution and quiz               |

- Lab **App Organizer** (`app-organizer`, Full-stack design, opens on `week-7-day-6`): `AppOrganizer.tsx` and `app-organizer-cases.ts`. It uses the case-file screen of the Privacy Desk.
- Week 12 has a new weekly-test topic (the last one) and new review questions and checks at the end. A weekly test may now have 13 topics to choose from.

## Adding a step to an existing lesson

Lesson steps get their IDs by position (`section-4`). Saved ticks and phone recordings point at those IDs, and a recording says "Step 4 of 8". So a step that is added later gets a fixed name:

```markdown
## 4. What can users change?

<!-- section: user-settings -->
```

- Its ID is `section-user-settings`, and it is not counted: the steps around it keep their IDs, numbers and recordings.
- The phone shows "Extra step" for it (`stepLabel` in `packages/shared/src/companion.ts`), and its recording starts with "An extra step."
- Do not edit the spoken text of other steps if their recordings must stay. Practice and notes templates are not spoken; worked solutions and quiz questions are. Add quiz questions only at the end.

## Recordings

- `build-companion-audio.mjs --out <folder>` records into its own folder with its own cache. The set for this version is in `companion-audio/v4/out` (git-ignored): 40 new chapters. All 2569 earlier recordings are unchanged, byte for byte, and only the packs of Weeks 7, 8 and 12 differ from `listen-audio-v3`.
- The new set needs its own release, `listen-audio-v4`. `listen-audio-v3` must stay for phone app 0.5.0 and earlier installs.
- The phone keeps weeks that were downloaded before an app update (`week-index.ts`). It plays a recording only when its text fingerprint matches, and finds it by that fingerprint when the chapter moved.

## Published

Published on 2026-12-23 and merged into `main`, in this order: recordings `listen-audio-v4`, phone app `listen-v0.6.0` (versionCode 9), PC version `v0.14.0` (it carries the APK too). `listen-audio-v3` stays public for older phone apps. The owner's PC runs 0.14.0.

The phone release build on Windows fails when the repo path has spaces. Build from the normal folder and set only `VIBELY_HERMESC` to `hermesc.exe` on a `subst` drive (`W:`). Building from the short drive itself broke the bundler (it did not find `expo`).

## Open

- Marking by the real AI has not been tried for the new lab, lesson and test questions.
- The phone saves its place as a chapter number. When a later change adds chapters inside a lesson again, raise `COURSE_EDITION` in `apps/mobile/src/state/saved-place.ts` and add a step for the new edition, or learners resume at the wrong chapter.
