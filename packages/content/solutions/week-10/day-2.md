# Worked solution: Week 10 · Day 2: Prevent Tangles with Project Rules and a Map

This practice makes a one-page map for fictional StudySprint and uses it to scope a small label change. This is one good way to keep responsibilities and decisions visible; another project map can use different modules if its boundaries are equally clear.

## Step 1: Assign responsibilities (10 min)

The `routes/` module receives requests and connects application steps. It should not own study-plan business rules or send reminders directly; it communicates with `plans/` to handle plan actions. The `plans/` module owns study-plan rules, such as creating a plan or marking a session complete. It should not implement request transport or store credentials; it communicates with `storage/` to read and save plan data.

The `storage/` module owns persistence for plan data and should not decide which reminders a learner should receive. It communicates with `plans/` for the data operations the application needs. The `notifications/` module owns reminder scheduling and sending, and should not change study-plan records or duplicate plan rules. It communicates with the relevant application module to get the intended reminder information. The map describes responsibilities, not a demand to create a particular folder structure. If two modules seem to own the same behavior, I would clarify the boundary before duplicating code.

## Step 2: Record a decision (8 min)

Decision: StudySprint schedules weekly reminders through one server-side job. Reason: one agreed scheduler gives the team a clear place to review timing and reduces the chance that multiple handlers send the same reminder. Tradeoff: reminder timing is not controlled by an individual browser session, so users may need a separate preference mechanism if product requirements later call for it.

The team should revisit this decision if reminder volume, user preferences, or delivery requirements change enough that one job no longer fits. The note records the decision, reason, tradeoff, and review condition. It does not claim the current implementation already follows the decision; that would need code evidence. I keep this decision in the decision log because it explains a design choice likely to matter across future tasks, rather than copying all its details into every task prompt.

## Step 3: Write three project rules (7 min)

Three observable rules for future work are: follow the existing module that owns the behavior rather than adding a second handler; enforce ownership and other protected access checks on the server for every relevant operation; and keep a change within its named file scope, explaining any necessary extra file before including it. A reviewer can check each rule: whether the right module changed, whether server checks remain present, and whether every changed file has a task-related reason.

I would keep stable conventions like these in project rules. For a particular task, I would separately write the goal and its acceptance criteria. These rules avoid vague requests such as “keep things clean.” They do not prevent an intentional architecture change; they require that the reason and scope be made explicit and reviewed rather than introduced silently.

## Step 4: Draft a scoped task prompt (10 min)

For the fictional task to correct the settings label, I would write: “Update the StudySprint settings label to read ‘Weekly reminder.’ First inspect the existing settings component and one nearby label to follow the local pattern. Do not change reminder scheduling, notification behavior, or unrelated settings, and do not modify files outside the settings label task without asking. Acceptance criteria: the new label appears in the settings view, the existing reminder schedule is unchanged, and the label remains readable at the narrow layout used by the app. Run the focused settings check if available and report exactly what ran; do not claim an unrun check passed.”

This prompt gives a goal, context, boundary, observable criteria, and verification. It asks for a small text change rather than a broader “clean up settings” task. If the nearby pattern or test is unclear, the assistant should report that before editing.

## What a strong answer shows

- Each module has a clear job, a boundary, and a communication point.
- The decision log explains why, tradeoffs, and when to revisit the choice.
- Project rules are concrete enough to review.
- The task prompt limits scope and names observable acceptance criteria.
- Documentation contains no secrets or sensitive operational details.
