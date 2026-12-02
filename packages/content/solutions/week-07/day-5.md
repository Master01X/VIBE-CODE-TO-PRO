# Worked solution: Week 7 · Day 5: Async UI States — Loading, Empty, Error, and Recovery

This practice asked you to plan the four asynchronous states for the RecipeSnap search, trace three outcomes for one search term, fix three deliberately bad patterns, and check your own plan against five rules. It needs no network or code, and your own plan can differ.

## Step 1: State inventory

For each state, the plan names the trigger, the exact words on screen, which controls stay live, and what the member can do next.

Pending. Trigger: the member taps Search. What they see: "Searching for recipes..." directly under the search box, with the box still holding "chicken". Controls: the input stays readable and the Search button is disabled, so the same search cannot be sent twice. Recovery: none yet, because the wait is short; if it runs long, a note appears after a known limit offering a way to cancel, which is to confirm with the project.

Success. Trigger: the service answers with one or more recipes. What they see: "3 recipes found" above three recipe cards, each showing a title and a total time. Controls: everything re-enabled, input unchanged. Recovery: not needed, though a Clear action near the box is a friendly addition.

Empty. Trigger: the service answers successfully with zero recipes. What they see: "No recipes found for 'chicken noodle boots'. Try a different ingredient or fewer words." Controls: input and button live, so the member can edit straight away. Recovery: the message itself suggests the next move, and the search text is still there to change.

Error. Trigger: the request fails, whether by timeout, network loss or a rejected input. What they see: "Couldn't load recipes. Check your connection and try again." Controls: input preserved, button re-enabled. Recovery: a Retry button and an Edit search button, both doing exactly what they say.

The discipline here is writing the words, not the word "loading". A message you would be willing to read aloud is usually a message a member can act on.

## Step 2: Map a flow

One search term, "mushrooms", three endings.

Scenario A, success. The member types "mushrooms" and taps Search. The field stays filled and the button greys out. "Searching for recipes..." appears under the box. The answer returns two recipes. The message changes to "2 recipes found", two cards appear, the loading line goes away and the button returns. Nothing else moves, so the eye stays where the member is already looking.

Scenario B, empty. The same first three steps. The answer returns zero recipes. The loading line is replaced by "No recipes found for 'mushrooms'. Try a different ingredient or fewer words." The field still reads "mushrooms", the button is live, and the message offers a way forward. No red banner, because nothing failed.

Scenario C, error. The same start, then the request fails after a few seconds. The loading line is replaced by "Couldn't load recipes. Check your connection and try again." The field still reads "mushrooms", exactly as typed. Two buttons appear: Retry, which sends the same search again, and Edit search, which puts the cursor back in the box. Nothing is deleted and nothing pretends to have worked.

The difference between B and C is worth saying out loud. In B the service answered and the answer was "none". In C the service did not answer at all. They need different words and different offers, and mixing them teaches the member to distrust both.

## Step 3: Review for bad patterns

First bad pattern: a full-screen "Loading..." overlay that clears the search box. The fix is to keep the layout in place, put "Searching for recipes..." in a fixed spot under the box, and leave the typed text visible so the member can see what is being searched for. A screen that empties itself makes people think their words were lost.

Second bad pattern: on error, "Something went wrong" with no button and a cleared input. The fix reads "Couldn't load recipes. Check your connection and try again.", keeps "mushrooms" in the field, and shows Retry beside Edit search. Specific beats vague, and a recovery action beats a dead end.

Third bad pattern: zero results shown as a red "Error!" banner. The fix is to call it what it is. The search worked; the shelf is empty for that word. So the message reads "No recipes found for 'mushrooms'. Try a different ingredient or fewer words.", styled as ordinary information rather than as a warning, with the input kept.

A pattern to notice across all three: the failures were rarely about missing colour or icons. They were about missing words, missing actions and lost input.

## Step 4: Self-check

Four answers to the five questions, written plainly.

Empty is not error because the request succeeded. The service did its job and reported no matches, which is information the member can use, not a fault to apologise for. Error means the request never completed, so the member needs a way to try again.

Success is never shown while pending. The loading line is its own state, and the results area stays empty until a real answer arrives. If a cached result is shown during a wait, it is labelled as previous results, not as new ones.

Input is preserved on every failure and empty path. In all three scenarios above, "mushrooms" is still in the field afterwards, and the cursor can go back into it with one click.

Every error state has one specific action, usually two. Retry repeats the request; Edit search returns the member to the box. Both are buttons with plain labels, not links hidden in small text.

Messages stay in plain language. No status codes, no stack traces, no internal service names. If a technical detail is needed for support, it goes to a log line with a request identifier, never onto the screen.

## What a strong answer shows

- All four states with exact wording, not placeholders like "loading" on its own.
- A clear separation between empty and error, in both message and tone.
- User input preserved on every failure path, with a named recovery action beside it.
- Bad patterns corrected by rewriting the behaviour, not by adding colour or icons.
- Controls that match the state: the button disabled only while a request is genuinely in flight.
