# Worked solution: Week 5 · Day 6: The Prompt Gauntlet — Same Feature, Five Prompt Qualities

This practice asked you to take one feature in Focus Garden, compare five prompts for it, score the sample outputs with evidence, and decide what you would verify before accepting any result. Here is one good way to work through it.

## Step 1: Anchor the feature and spec

The feature, in one sentence: add a daily streak badge to each habit card in Focus Garden, showing how many consecutive days that habit has been completed.

Three facts from the context that no prompt is allowed to violate. First, the project is plain HTML, CSS and JavaScript, with no framework and no build step, so a solution in React or any component library is wrong on arrival. Second, state lives in localStorage under the key focusGardenState, so any new information has to fit inside that existing data rather than replacing it. Third, there are no libraries and no new dependencies, and the existing card styling and colour variables must be reused.

The zero-state rule is the third fact's close relative and worth writing down separately: if the habit is not completed today, the badge reads "Start your streak", and the rule for counting is consecutive calendar days ending today, not a running total.

My safety rule for this exercise: no secrets, no personal data, no real logs, and no pasting anything from an actual account into a prompt. Everything here comes from the lesson's fictional project.

That small anchor list is the whole basis for fair comparison. If the feature or the facts drifted between prompts, the scores would measure the drift, not the prompt quality.

## Step 2: Compare the five prompts

What each prompt adds over the one before it.

Prompt one adds only a wish: a streak badge, with no project, stack, files, rule or check.

Prompt two adds the domain and the core meaning. It says habit tracker, and it says consecutive days. It still says nothing about files, storage, placement or the zero state.

Prompt three adds the project name, the stack, the three filenames, the storage key, and two constraints, keep changes small and do not add libraries, plus a pointer to the existing card pattern. It still leaves the counting rule, the zero-state text, the placement inside the card and the acceptance checks unstated.

Prompt four adds the definition of a streak, the zero-state text, a placement hint near the habit title, the badge wording, and four testable acceptance points including that the badge updates on toggle and survives a reload.

Prompt five adds a review frame: match existing naming, keep functions small, avoid duplicating state logic, stay backward compatible with saved data, and answer in a fixed order, plan, changes by file, assumptions and edge cases, then how to verify. It also states that no files or dependencies may be invented.

Two predictions. Prompt one will most likely produce a component for a different stack, because with no project named, the most common pattern in its training-shaped default wins, and that pattern is a component plus a computed array, neither of which fits this project. Prompt five will most likely produce a plan that names the existing render and toggle functions and flags old saved records without streak history, which is exactly the thing a careless answer would silently break.

## Step 3: Score the sample outputs with evidence

Scores are out of two on each dimension, with the evidence that justifies each one.

Prompt one: correctness 0, maintainability 0, fit 0. Total 0 out of 6. The sample returns a component and a new class, which is the wrong stack for plain files, invents a data shape, never mentions the storage key, and has no zero-state text. Nothing in it can be checked against the rule.

Prompt two: correctness 1, maintainability 1, fit 1. Total 3. It names a streak and renders a number, so the idea survives, but it increments on each check instead of counting consecutive days ending today, which is a rule mismatch. It guesses the storage shape and has no persistence or compatibility note.

Prompt three: correctness 1, maintainability 1, fit 2. Total 4. Fit is full marks because it names app.js, the storage key, the card class and no libraries. Correctness stays at one because the definition of consecutive days and the zero-state wording are still unstated and therefore guessed.

Prompt four: correctness 2, maintainability 1, fit 2. Total 5. The rule, the zero-state text and the persistence requirement are all stated and testable. Maintainability is one because the sample extends the saved data with a history structure and does not say how old records are handled, and its date logic could end up in one large function.

Prompt five: correctness 2, maintainability 2, fit 2. Total 6. It gives a plan tied to existing functions, a backward-compatible helper, and named assumptions about local dates and legacy records.

The strongest candidate is prompt five, and it still needs verification, because a plan is not a result: the date arithmetic around midnight, the handling of old saved records, and the badge's position in the real markup all have to be checked in the actual files.

## Step 4: Decide what you would do next

I would start from prompt four, not prompt five, for this feature. Prompt four already carries the rule, the zero-state text and the acceptance checks, which is most of the value, and it is short enough to adapt in a minute. From prompt five I would borrow only two lines: ask for assumptions about old saved data, and ask for a manual verification list. That combination is the best effort-to-clarity ratio for a change this small. Prompt five is the better choice when the work touches several files or a shared helper.

Three checks before accepting any result. First, toggle a habit on, reload, and confirm the badge still shows the right number, which tests both the rule and persistence. Second, use a saved record from before the change and confirm the page does not error and the badge falls back to "Start your streak". Third, confirm the badge appears inside the existing card styling rather than in a new panel, and check the console for errors.

One safe revision to prompt four: add "state clearly how you treat a habit that was completed yesterday but not yet today, and how you handle old saved records that have no completion history." That is more precise without adding anything private, and it turns the two riskiest guesses into stated assumptions.

## What a strong answer shows

- One feature and one set of project facts held constant across all five prompts, so the comparison measures prompt quality only.
- A clear account of what each prompt adds, ending with the specific prediction of how the extra detail changes the likely output.
- Numeric scores on all three dimensions, each backed by a citation to the sample text or a stated rule, and a total per prompt.
- A named strongest candidate with an honest "still needs verification" line pointing at a real risk.
- A practical next step: a chosen starting prompt with a reason, three concrete checks, and one revision that adds clarity without adding sensitive detail.
