# Worked solution: Week 4 · Day 7: Wireframing — Sketch Screens Before You Build

This practice asks you to sketch one fictional user flow without code and prepare a careful handoff note. This example uses the lesson's Neighborhood Plant Swap and stays within its small MVP scope.

## Draw the app map

The features fall into three main sections and Settings. **Listings** holds browsing, searching, opening a plant and requesting a cutting. **My plants** holds adding, editing and giving away a plant. **Requests** holds the requests somebody sent and received. **Settings** holds the nickname, notifications, and exporting or deleting data.

"Request a cutting" could also fit under Requests. It goes to Listings, because the neighbor decides to ask while looking at a plant. Requests only shows what happened afterwards.

The wireframe shows Listings, since the first version covers browsing and requesting. My plants and Requests stay on the map, marked as later, so nobody has to guess where they will go.

## Choose one user goal and scope

**User goal:** A neighbor wants to request a plant cutting from an available listing.

**In scope:** Browse available plant listings. Open a request form for one listing and send a short message.

**Out of scope:** Payments, accounts, in-app chat, maps, delivery tracking and public deployment.

Keeping this scope visible helps prevent a wireframe from growing extra screens that do not support the goal. The names and listings are fictional placeholders. The sketches communicate screen structure and actions, not final colors or visual style.

The user goal is phrased as something a neighbor wants to complete, rather than a feature request such as "add a form." That distinction keeps the sketch anchored to the user's task.

The scope should be decided before drawing so it can guide which screens belong in the flow.

## List screens and states

There are two screens: **Available Listings** and **Request a Cutting**. The first has a default state with sample listings and an empty state that says no listings are available. The second has a default form state and an error state for a missing name.

The empty state matters because it tells the neighbor that the page loaded but currently has nothing to show. The error state matters because the user needs to know what to correct instead of wondering why the request was not sent.

Only states relevant to this small flow are needed. A loading or success state could be added if it helps explain the expected transition, but do not add unrelated screens just to make the sketch look complete.

## Sketch the screens

For Available Listings, draw a header labelled "Neighborhood Plant Swap," a main heading "Available listings," and two simple listing boxes. Each box contains a plant-photo placeholder, a listing title, an owner nickname and a button labelled "Request cutting."

For Request a Cutting, draw a "Back to listings" control, the selected listing summary, a labelled "Your name" field, a labelled "Message to neighbor" field and a button labelled "Send request." In the error state, place "Your name is required" near the name field and show a short error summary near the top.

The labels describe what each control does. Do not decide exact colors, fonts or polished spacing at this stage.

The empty listing state can reuse the same screen structure while replacing the listing boxes with a short message such as "No listings available right now." For an error, place the message near the field it describes so the correction is clear when read aloud.

## Show transitions and check alignment

The transition is: on Available Listings, tap "Request cutting" for "Monstera cutting"; the Request a Cutting screen opens with that listing shown in the summary. Tapping "Back to listings" returns to the list. Tapping "Send request" with the name missing keeps the user on the form and displays the error. With required information present, the request can show a simple confirmation and return to the list.

Each screen supports browsing or requesting a cutting. The sketch does not add login, payments, maps or chat. One accessibility note is that every field has a visible label and every button has a clear action name.

Check the arrows against the scope statement: each transition advances or returns within the request flow. If a control leads to a new feature, remove it or mark it as a question rather than treating it as approved.

## Prepare an AI handoff note

Use a prompt such as: "Review this low-fidelity Neighborhood Plant Swap wireframe against the goal of requesting one listed cutting. Describe the screens and transitions you understand, list unclear labels or interactions, and ask questions about any uncertainty. Preserve the stated scope. Do not add features or write production code."

Provide the scope and sketch descriptions, and mark an uncertainty: "Should successful submission return to the listings or remain on a confirmation state?" A typical reply may summarize the flow and identify that choice as unresolved. Treat the reply as a review aid, not a decision; you decide whether and how to revise the sketch.

The handoff can also ask for missing labels or unclear error placement. Do not ask the AI to choose a visual style or invent what happens after a successful request if the PRD has not decided that behavior.

## What a strong answer shows

- One user goal is supported by at least two labelled screens.
- In-scope and out-of-scope boundaries are explicit.
- Default and empty or error states are shown with a reason.
- Actions have clear labels and transitions identify a trigger and destination.
- The AI handoff asks for ambiguity review without inviting invented requirements or code.
