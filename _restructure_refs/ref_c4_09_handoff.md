# Handoff: C4-09 Week 4 Day 9 ΓÇö Interview the AI

## Summary
Created `packages/content/lessons/week-04/day-9.md`, a beginner-focused Week 4 lesson teaching learners to reverse the usual prompting pattern by having an AI interview them one question at a time, then review and correct the resulting summary. The lesson follows the established Week 1/2/3 lesson format and builds conceptually on prior Week 4 topics (idea-to-spec, PRD, stories/flows, MVP, data model, architecture, stack choice, and wireframing) without requiring unmerged Week 4 lessons in this worktree.

## What was done
- Inspected existing course style and structure from `packages/content/lessons/week-02/day-1.md`, `packages/content/lessons/week-03/day-2.md`, and recent handoffs in `docs/handoff/`.
- Authored `packages/content/lessons/week-04/day-9.md` with title/study-time header, learning objectives, numbered sections, key terms table, practice exercise with observable completion criteria, quiz with answers in `<details>`, notes/interview template, and a Tomorrow line previewing the Week 4 spec-pack review/milestone.
- Covered required content: why interviews uncover missing context better than immediate plan invention; an interview loop (goal/context, one focused question at a time, "unknown" allowed, relevant follow-ups, facts/assumptions/open questions labeling, stop condition); a prompt template forbidding invention, multiple questions at once, and premature solutions while requiring a reviewable summary; a short fictional interview with follow-up and corrected summary; and safety boundaries (no secrets/sensitive personal data, need-to-know product clarification only, accept "prefer not to answer").
- Kept scope to allowed files only: `packages/content/lessons/week-04/day-9.md` and `docs/handoff/C4-09.md`.

## Validation
- `git diff --check -- packages/content/lessons/week-04/day-9.md docs/handoff/C4-09.md`: passed (no output).
- Self-review against acceptance criteria: Week-style format present; prompt template enforces one question at a time, honest uncertainty, no premature solution, and reviewable summary; exercise demonstrates learner control/correction and requires no AI service/accounts/network calls/dependencies.
- No repository lint/test/build scripts were run (content-only change; no content-check command identified).

## Evidence
- Lesson includes a prompt template in Section 4 and a fictional interview + corrected summary in Section 5 explicitly marked as fictional/not real user research.
- Practice exercise (Section "Practice") uses paper/local role-play only and includes a final checklist with observable completion criteria.

## Files modified
- `packages/content/lessons/week-04/day-9.md` (new)
- `docs/handoff/C4-09.md` (new)

## Limitations / blockers
- `D:\VIBE CODE PRO\For the agent\AGENTS.md` and the referenced course source file at `D:\VIBE CODE PRO\Learn_to_Vibe_Code_From_Beginner_to_Pro_Full-Stack_Builder.md.md` were not available inside this worktree; followed task-provided rules and matched existing in-repo lesson style instead.
- No unmerged Week 4 lessons were present locally; content builds conceptually on named Week 4 topics as requested.

## PR
- Branch: `Master01X/C4-09-week4-interview-ai-opencode`
- PR to `main`: https://github.com/Master01X/VIBE-CODE-TO-PRO/pull/24 (not merged)
