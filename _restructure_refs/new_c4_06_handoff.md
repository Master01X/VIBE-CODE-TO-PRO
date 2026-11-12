# Handoff: C4-06 Week 4 Day 6 — Architecture + Stack Choice (combined)

## Summary
Restructured PR #21 to be the combined **C4-06 Week 4 Day 6: Architecture + Stack Choice** lesson. The lesson now contains both topics in one day: Part 1 preserves the architecture one-pager content (purpose/users, components/responsibilities, proposed stack with provisional/Not decided choices, high-level folder structure, numbered data flow, third-party services/outgoing data, key decisions/rationale, assumptions/risks/open questions, template, worked example, exercise, quiz, notes) and Part 2 incorporates the actual stack-choice content from PR #22 (stack vs architecture, needs-and-constraints decision process, "boring technology," worked comparison with provisional choice/tradeoffs/assumptions, decision record and revisit triggers, AI verification warning, exercise, quiz, templates). Lesson substance from both original lessons is preserved; only structural/title/day-context adjustments were made for the combined schedule.

## What was done
- Combined packages/content/lessons/week-04/day-6.md from PR #21 with stack-choice lesson content from PR #22 (week-04/day-7.md on Master01X/C4-07-week4-stack-choice-opencode) into a single C4-06 Week 4 Day 6 lesson at packages/content/lessons/week-04/day-6.md.
- Updated lesson title/header and day framing to reflect "Architecture + Stack Choice" as Week 4 Day 6; removed the old "Tomorrow: Choosing a stack" transition and set "Tomorrow" to Wireframing (Week 4 Day 7 in the restructured schedule).
- Updated this handoff (docs/handoff/C4-06.md) to document the consolidation.
- After verifying this branch contains both topics, PR #22 is closed as superseded with a consolidation comment (see restructuring report).

## Validation
- git diff --check: passed for this restructuring commit.

## Files modified
- packages/content/lessons/week-04/day-6.md (combined/restructured)
- docs/handoff/C4-06.md (updated)

## Notes
- Incorporated source: PR #22 (Master01X/C4-07-week4-stack-choice-opencode, lesson packages/content/lessons/week-04/day-7.md, handoff docs/handoff/C4-07.md).
- No unrelated content fixes; no Week 6 files touched; no merge performed.
