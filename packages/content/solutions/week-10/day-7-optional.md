# Worked solution: Week 10 · Optional: Read and Repair an Existing Codebase

This optional practice maps a fictional task tracker’s completed-task display issue and plans a narrow repair. This is one evidence-based paper plan; the exact files must be confirmed by tracing the actual behavior, not guessed from names.

## Behavior map (10 min)

The fictional feature is the list of tasks shown after a learner marks one complete. The entry point is the completion action in the task list. The data path is the save operation that records the task’s completed state, followed by the load or filter logic that selects tasks after refresh. The display point is the task list that renders active and completed items. A related test should cover both a completed task after refresh and an active task remaining visible.

These are likely responsibilities, not claims about particular filenames. I would use the Project Structure Explorer to find likely owners, then open the code and follow the real references. The behavior map is complete when each step is supported by a traceable file or function and a relevant test, rather than inferred from a folder name.

## Boundary check (10 min)

Before editing, I would verify three boundaries. First, saved task data and the meaning of the completed state must not change; the symptom may be in display filtering only. Second, the change must follow the project’s existing list-loading and error-handling pattern, without creating a second source of task state. Third, only the task-list path and a focused test should change unless evidence shows another module is responsible.

I would also read project instructions and inspect the existing test before suggesting edits. If the trace shows that storage is not persisting completion, I would stop and revise the diagnosis rather than changing the display filter. This keeps the repair tied to evidence and protects neighboring behavior. No real codebase is inspected or altered in this paper solution.

## Repair plan (15 min)

If the evidence confirms that completed tasks are saved correctly but the refresh list filter excludes them by mistake, the smallest supported repair is to adjust that filter so completed tasks remain visible after refresh. I would not rewrite storage or change how completion is recorded. The focused test should mark a fictional task complete, reload the list, and verify that the task still appears as completed.

A neighboring test should confirm that an active task remains visible and is still marked active. Together, these checks show the requested behavior and guard against a broad filter change. If the code trace instead points to a save/load problem, I would pause and update the repair plan to follow that evidence. The paper answer makes the repair conditional rather than claiming the cause has already been found.

## Diff review (10 min)

My review checklist asks whether every changed file belongs to the task-list behavior or its focused test; whether any storage, public interface, or unrelated feature changed without evidence; whether the implementation matches the local pattern; and whether test output is recorded exactly. I read the full diff, not only a summary, and check that the completed and active task behaviors both remain clear.

If a new dependency or unrelated configuration edit appears, I ask why it is necessary and request removal unless the scope is explicitly approved. The test checklist records which checks ran and their actual result; unrun checks are labeled “not run.” A Diff Reviewer can help notice extra files, but it does not replace my own review. The result remains a planned fictional repair until an authorized implementation and verification occur.

## What a strong answer shows

- The behavior is traced through entry, data path, display, and test.
- Project rules and data boundaries are checked before repair.
- The proposed change is the smallest one supported by evidence.
- A focused test and neighboring behavior check are included.
- Diff review catches scope drift and reports test status honestly.
