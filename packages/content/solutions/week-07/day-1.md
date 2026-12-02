# Worked solution: Week 7 · Day 1: Front-End Component Thinking — Breaking Screens into Parts

This practice asked you to plan the Campus Club Events screen on paper: its visible regions, a component breakdown, the data and events flowing through it, a form and routing plan, and three checks you would run before editing a real project. Here is one good way to do it, and your own answer can look different.

## Step 1: Identify visible regions

Start with the screen's job in one sentence: help club members find upcoming events and suggest one of their own. That sentence keeps the region list honest, because anything that does not serve it can wait.

Six regions, each with a plain job:

- Page header: shows the screen title, "Campus Club Events", and the "Create event" action.
- Search area: holds a labelled search box that narrows the list by event name.
- Event list: the main content, showing the events people came to read.
- Event card: one repeated card inside the list, showing name, date and location.
- Suggest an event form: three fields and a submit button for offering a new event.
- Status area: holds short messages, such as a loading note or a confirmation after a suggestion.

The empty message, "No events match that search", belongs inside the event list region rather than its own region. It replaces the cards in the same place, so it is part of the same job. Keeping the count at six also stops the plan from drifting into detail before the structure is settled.

A useful check here is whether a stranger could point at each region on a rough sketch. If two regions always appear and disappear together, they are probably one region.

## Step 2: Propose components

The plan names seven parts and no more:

- EventScreen: the screen itself, which holds the shared state.
- PageHeader: title and the create-event action.
- EventSearch: the label, the input and the hint text.
- EventList: decides whether to show cards or the empty message.
- EventCard: one event, repeated for each item.
- SuggestEventForm: the three inputs, the button and its feedback line.
- StatusMessage: a small reusable line for loading, success or error text.

EventCard is the repeated component, which is why it earns its own name. StatusMessage appears in two places, so it earns one too. The label inside EventSearch does not become a component, because a label with no separate behaviour is easier to read where it sits.

That last point matters. A plan with twenty tiny components looks thorough but is harder to follow than this one. The test is simple: if a split makes the parent screen easier to read, keep it; if it only adds files, leave the part inside its parent.

## Step 3: Trace data and events

Trace three parts, including the form.

For EventSearch, the data coming in is the current search text and the label wording. The user action is typing. The event going out is "search text changed", carrying the new text. The observable result is that the list below updates to matching events, and the empty message appears when nothing matches.

For EventCard, the data coming in is one event: name, date and location. It holds no state of its own and triggers no event in this version. The observable result is that every card looks the same while showing different content, which is exactly what a repeated component is for.

For SuggestEventForm, the data coming in is the starting values, which are empty. The state inside is the three field values, any validation messages and whether a submit is in progress. The event going out is "form submitted", carrying the three values. The observable result is either a field-level message such as "Please enter an event name" or a success line under the button.

One ownership note: the screen probably holds the event list and the search text and passes down what each child needs. Whether it uses a particular state tool is to confirm in the project, not something to assume.

## Step 4: Plan forms and routing

The form has three fields. Event name is required and takes a short single line. Date is required and uses the project's existing date input pattern. Contact note is optional, limited to about 200 characters, and explains how organisers can reach the person suggesting the event.

Two messages, both plain and specific. On a missing name, the form shows "Please enter an event name" right below that field. On a successful submit, it shows "Thanks. Your event was sent to the club organiser for review."

For navigation, selecting "Create event" opens a separate view, and the back action returns to the list. The likely path is something like events slash new, but that is to confirm against the project's router. If the screen keeps the search text while the user is away, the return feels less abrupt.

Safe input handling, in one note: treat every field as untrusted data. Check length and presence in the form for quick feedback, never place keys or tokens in front-end code, do not print the contact note to the console, and show typed text as text rather than as markup.

## Step 5: Read-before-edit check

Three things to inspect before touching a real codebase.

First, the component folder structure and naming. Visible behaviour you can confirm: the same header and card shapes already appear on another screen. Implementation detail to verify: whether components live in a shared folder or beside their feature.

Second, the existing form pattern. Visible behaviour you can confirm: another form on the site shows its error text in a particular place. Implementation detail to verify: which validation helper or submit handler that form uses.

Third, the routing setup. Visible behaviour you can confirm: a link already changes the view and the back control returns. Implementation detail to verify: whether routes are declared in one file or mapped to folders.

Write each answer as a sentence with either "confirmed" or "to confirm" in front of it. That habit keeps guesses out of the plan.

## What a strong answer shows

- Six regions, each with a job described in plain language rather than framework terms.
- A component plan that includes at least one repeated part and resists splitting everything.
- Traced data and events for three parts, with the form's state and its outgoing submit event named.
- Observable behaviour described for search, validation, success and navigation, with the router and state tools left as "to confirm".
- A safe input note covering untrusted data, clear feedback and no secrets in the front end.
