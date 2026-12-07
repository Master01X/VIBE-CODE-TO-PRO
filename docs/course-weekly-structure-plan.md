# Course weekly structure plan

Status: proposed for owner approval
Date: 2026-12-07

## Baseline

- Base branch: `feat/tools-notebook`
- Base branch HEAD before implementation: `a7058a0fea1b5f2f696cf846d3bf24e1c578561`
- Rebased plan commit: `48be32f8f22e9b1bc98e6b8ac5f13098861b5627`
- Branch relationship: the approved plan commit was rebased onto `feat/tools-notebook` so this implementation retains the Spec Pack labs work.
- Original worktree baseline at main `048ffbd867bf3137906676c2433abfbd904360a`: typecheck passed, lint passed, test passed (91 files, 660 tests), build passed.
- Rebased baseline:
  - `corepack pnpm typecheck`: passed
  - `corepack pnpm lint`: passed
  - `corepack pnpm test`: passed, 105 test files and 841 tests
  - `corepack pnpm build`: passed; 88 local lesson files validated

## Owner decision

On 2026-12-07, the owner authorized restructuring, renumbering and reordering course weeks despite the previous AGENTS.md rule against those changes. This decision is recorded in `docs/decision-log.md`.

## Proposed structure

The course will use a schedule/mapping layer instead of renaming or moving lesson files. Existing lesson IDs remain unchanged, including `-optional` IDs. The schedule layer maps each existing ID to a new 7-day week/day position.

Every week contains:

1. Required lessons on days 1-6.
2. Day 7 as a review page that recaps all required lessons in that week and uses active recall.
3. A mandatory test after day 7.
4. A pass mark of **80%**.

A passed test writes a new persisted pass record and unlocks the next week. The pass score is always shown.

The 10 topics that have 7 original required lessons are split over 2 weeks: the first 6 original lessons move to the new first week, and the 7th original lesson moves to day 1 of the new second week. The 2 topics that have 5 original lessons remain in one week. This produces **22 new weeks**.

## Exact week mapping

| New week | Existing lesson IDs                                     | Review/test    |
| -------- | ------------------------------------------------------- | -------------- |
| 1        | `week-01/day-1` through `week-01/day-6` on new days 1-6 | Day 7, test 1  |
| 2        | `week-01/day-7` on day 1                                | Day 7, test 2  |
| 3        | `week-02/day-1` through `week-02/day-6`                 | Day 7, test 3  |
| 4        | `week-02/day-7` on day 1                                | Day 7, test 4  |
| 5        | `week-03/day-1` through `week-03/day-6`                 | Day 7, test 5  |
| 6        | `week-03/day-7` on day 1                                | Day 7, test 6  |
| 7        | `week-04/day-1` through `week-04/day-6`                 | Day 7, test 7  |
| 8        | `week-04/day-7` on day 1                                | Day 7, test 8  |
| 9        | `week-05/day-1` through `week-05/day-6`                 | Day 7, test 9  |
| 10       | `week-05/day-7` on day 1                                | Day 7, test 10 |
| 11       | `week-06/day-1` through `week-06/day-5`                 | Day 7, test 11 |
| 12       | `week-07/day-1` through `week-07/day-5`                 | Day 7, test 12 |
| 13       | `week-08/day-1` through `week-08/day-6`                 | Day 7, test 13 |
| 14       | `week-08/day-7` on day 1                                | Day 7, test 14 |
| 15       | `week-09/day-1` through `week-09/day-6`                 | Day 7, test 15 |
| 16       | `week-09/day-7` on day 1                                | Day 7, test 16 |
| 17       | `week-10/day-1` through `week-10/day-6`                 | Day 7, test 17 |
| 18       | `week-10/day-7` on day 1                                | Day 7, test 18 |
| 19       | `week-11/day-1` through `week-11/day-6`                 | Day 7, test 19 |
| 20       | `week-11/day-7` on day 1                                | Day 7, test 20 |
| 21       | `week-12/day-1` through `week-12/day-6`                 | Day 7, test 21 |
| 22       | `week-12/day-7` on day 1                                | Day 7, test 22 |

The second week of every 7-lesson topic is only partly populated with existing required lessons. It does not become an empty "review only" week: its original final topic lesson remains on day 1, then the common day-7 review and test provide closure. Any implementation may use days 2-6 for the topic's optional lessons or leave them as unlisted project/practice days; the plan proposes optional placement below.

## Optional lesson placement

Optional lessons remain bonus content and never become required prerequisites.

| Optional lesson ID       | Proposed position                           |
| ------------------------ | ------------------------------------------- |
| `week-06/day-5-optional` | New week 11, optional after day 5           |
| `week-07/day-5-optional` | New week 12, optional after day 5           |
| `week-09/day-7-optional` | New week 16, optional after `week-09/day-7` |
| `week-10/day-7-optional` | New week 18, optional after `week-10/day-7` |
| `week-11/day-7-optional` | New week 20, optional after `week-11/day-7` |
| `week-11/day-8-optional` | New week 20, optional after `week-11/day-7` |
| `week-12/day-2-optional` | New week 21, optional after `week-12/day-2` |
| `week-12/day-5-optional` | New week 21, optional after `week-12/day-5` |

Optional lessons keep their existing IDs and files. They may remain available before the week test, but they do not count toward or unlock the mandatory test.

## Existing learners and progress migration

No lesson file or lesson ID is renamed or moved. Saved lesson progress, scores, notes and audio remain keyed by the unchanged lesson ID.

The proposed migration rule is:

- A passed lesson remains passed.
- A completed new-week test remains passed.
- Existing progress is not removed or reset.
- A learner who already reached or passed a boundary is grandfathered past that old boundary.
- The next not-yet-completed new week requires that week's test only after the learner has completed the required lessons of that week and review.
- Weeks containing lessons that were already passed stay accessible; their old saved progress is not relocked.

No migration of stored IDs is required. Only the catalog presentation coordinates and unlock target data change.

## Tests and progression

The pass threshold is 80%. The test record stores the week ID, score, attempt number and passing status. It does not store answer text unless a future answer schema explicitly requires it.

A fail shows:

- The score and pass mark.
- The related lesson IDs/topics to revisit.
- Links back to the week review and lessons.

A fail does not reveal correct answers. The learner may retake after revisiting at least one lesson listed as a revisit target. Retakes use:

- A local question bank with at least 3 variants for each mandatory concept.
- Different prompt wording or question forms across variants.
- A mandatory concept in every attempt.
- A fresh selection that avoids the immediately previous variant for each mandatory concept where possible.
- Shuffled options.
- Scenarios, ordering, matching, spot-the-mismatch and choose-and-justify formats.
- No AI-only written-answer item as the only route to pass.

## Guide and Tutor behavior

When a test is active:

- The Tutor panel is disabled or clearly states: "Not available during the test: go back to the lessons."
- Lab Guide entry points are disabled or show the same test message.
- Hints are unavailable.
- Learners return to lessons through the fail revisit links or from the test screen.

## Files and implementation surfaces for Phase B

The implementation should use a schedule layer and shared schemas rather than copying or renaming lesson files. Likely surfaces are:

- `packages/shared/src` for schedule, test schema, test bank schema and validation.
- `packages/content/lessons` only for already-mapped review/test content added through approved content surfaces.
- `packages/shared/src/learning-records.ts`, `backup.ts`, `ipc.ts`, `companion*.ts` for unchanged-ID progress and test pass persistence.
- `apps/desktop/main/lesson-*` for catalog mapping and test state.
- `apps/desktop/renderer/CurriculumScreen.tsx`, `HomeScreen.tsx`, `home-dashboard.ts`, `course-resource-unlocks.ts`, `field-tips.ts` for week/day remapping and unlocks.
- Companion and audio surfaces continue to use lesson IDs; no key migration is proposed.

## Verification required before owner approval of implementation

Before implementation begins, the owner must approve this plan. Phase B will add tests for:

- Every required lesson ID appears exactly once.
- Every week has a day 7 review and test.
- A next week is locked until the current week's test passes.
- Two consecutive attempts differ and retain mandatory concepts.
- Mandatory variants rotate in form or wording.
- The Tutor and Lab Guide are unavailable during a test.
- Existing passed lessons and scores survive migration.
