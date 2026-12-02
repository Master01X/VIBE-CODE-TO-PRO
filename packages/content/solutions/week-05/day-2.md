# Worked solution: Week 5 · Day 2: Assembling and Reviewing Your Spec Pack

This practice asked you to assemble a small Spec Pack for a fictional idea, review it as a critic, and record your own decisions on what the review found. Here is one good way to do it; your pack can describe a different idea and still be strong.

## Step 1: Choose a fictional idea

I used Campus Lunch Poll, one of the placeholders the lesson offers. The idea is a small web page where a group of students votes on where to eat lunch that day.

The problem in one sentence: a group of students loses several minutes between classes arguing about where to eat, because the decision is made in a group chat with no clear end.

The target user: the one student who usually starts the conversation and waits for answers. Everyone else only votes.

Naming the single decision-maker mattered later. The PRD, the flow and the feature list all had to agree that one person creates the poll and several people vote, because a pack where everyone creates polls quietly turns into a different product.

Everything in the pack is invented. The organiser is called Alex, the group is "the Tuesday seminar group", and the options are placeholder names like the canteen and the corner cafe. No real campus, no real people, no real prices.

A useful check at this stage is whether you can say the problem in one sentence without naming a feature. If the sentence is really about a button or a screen, the idea is still a solution looking for a problem, and the rest of the pack will inherit that.

## Step 2: Assemble the Spec Pack

Six short artifacts, each a few lines.

The One-Page PRD said: problem as above; user, the student organiser; goal, agree on one place within two minutes; non-goals, no accounts, no payments, no restaurant reviews, no notifications; constraint, it works in a phone browser with no sign-up; success signal, the group picks a place without returning to the chat.

The user flow had four MVP steps: the organiser creates a poll with three options; the page shows a short share code; each friend opens the page, picks one option and votes once; the organiser sees the option with the most votes.

The data model had three entities. Poll holds an id, a date, an organiser nickname and a status. Option holds an id, a poll id and a label. Vote holds an id, a poll id, an option id and a voter nickname. Each option belongs to one poll, and each vote belongs to one option.

The architecture one-pager described three parts: the page itself, the poll and vote logic, and a local store of polls and votes. In this practice the store is a placeholder, and the one-pager says so rather than pretending there is a server.

The wireframe references named two screens. Screen one, Create poll, has a title field, three option fields and a Create button. Screen two, Vote, lists the options as buttons.

The feature list marked create poll, share code, vote once and see the result as MVP. Past poll history was Later. Accounts, payments, maps and notifications were out of scope.

## Step 3: Run the critic checklist

Three findings, each citing where it came from.

Finding one, a contradiction, high severity. The user flow step three says the page shows a share code, and the feature list lists share code as MVP. But the wireframe for Create poll has no element showing a code, only fields and a Create button. Evidence: flow step three against wireframe screen one. What the artifacts show: a required step has no place to happen in the interface. Why it matters: a learner could build the flow in their head and find no spot to display the code. Possible speculations were labelled as such, and no rewrite was suggested, only two options.

Finding two, a gap, medium severity. The flow says each friend votes once, but the data model's Vote entity stores a voter nickname with no rule or field that would stop the same nickname voting twice. Evidence: flow step four against the Vote fields. Why it matters: the requirement cannot be checked against the data as described.

Finding three, an unclear assumption, medium severity. The PRD non-goals exclude accounts and notifications, yet the Vote wireframe includes a "Sign in" link and a "Remind me" button. Evidence: PRD non-goals against wireframe screen two.

Each finding was written as observation first, then inference. That order is what keeps a review honest, because the reader can see where the evidence stops.

## Step 4: Decide and record

Every finding got one decision and one reason.

Finding one: Revise. Reason: the share code is the only way friends reach the poll, so it belongs in the MVP. I moved the code display into the Create poll wireframe description and added it as an acceptance check for that screen. The reviewer did not edit anything; the change is mine, recorded in my notes.

Finding two: Revise. Reason: "vote once" is part of the promised experience, so I added a line to the data model saying a voter nickname can appear only once per poll, with a matching acceptance check.

Finding three: Reject, with a note. Reason: those two elements came from an earlier sketch and are not part of this version. I kept the finding but removed both elements from the wireframe reference, so the non-goals and the screens now agree. If I had wanted notifications, the honest move would have been to change the non-goals and the feature list too, not to leave the contradiction.

The pack after review is consistent on user, scope and data, and still thin on what a saved poll looks like once the day is over. That is the next planning question, not a failure of this exercise.

## What a strong answer shows

- One fictional idea, stated as a problem and a named user, with no real or sensitive details anywhere.
- All six artifacts present and short, each answering its own question rather than repeating the others.
- Findings that cite a specific artifact and section, report what is written before what you infer, and keep evidence separate from speculation.
- At least one gap or contradiction, found by tracing one flow step across the pack instead of judging each document alone.
- A decision for every finding, with a reason, and revisions made by you rather than quietly by the reviewer.
