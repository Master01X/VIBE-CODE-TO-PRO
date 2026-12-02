# Worked solution: Week 2 · Day 3: HTML, CSS, and JavaScript as Structure, Style, and Behavior

This practice asked you to label six snippets, trace a small click interaction, and check an AI explanation line by line. This is one good way to do it, and your own answer can differ.

## Task 1: Classify snippets by responsibility

- **Snippet A:** HTML, structure. It creates a paragraph element with the text `Waiting...` and gives it the id `status`, so other code can find it later.
- **Snippet B:** CSS, style. It selects the element with id `status` and sets its text color to orange.
- **Snippet C:** JavaScript, behavior. It finds the `status` element and replaces its text with `Done!`, which is a change made while the page is running.
- **Snippet D:** HTML, structure. It creates an image element and uses the attributes `src` and `alt` to say which picture to show and what to say when it cannot be seen.
- **Snippet E:** CSS, style. It selects every image element and sets its width to 200 pixels.
- **Snippet F:** JavaScript, behavior. It listens for a click on the save button and, when that happens, writes `Saved` to the console.

The quick test for each one is the same question from the lesson: does this line decide what exists, how it looks, or what happens? A and D create things, so they are structure. B and E only describe appearance, so they are style. C and F run in response to something, so they are behavior.

## Task 2: Trace a small interaction

1. **What the HTML creates:** two elements. A paragraph with id `note` and the text "Light is off.", and a button with id `light-button` and the label "Turn on".
2. **What the CSS changes:** it selects the paragraph with id `note` and makes its text gray. That is the only visible styling rule here.
3. **What event the JavaScript listens for:** a click on the element with id `light-button`.
4. **What changes after the click:** the text inside the paragraph changes from "Light is off." to "Light is on.". The color does not change, because no CSS rule was changed, so the new sentence is still gray and the button label still says "Turn on".
5. **If the JavaScript were removed:** the paragraph, the button and the gray text would still appear, because HTML and CSS do not need JavaScript. The user could still click the button, but nothing would happen, because the click listener is the piece that was removed.

This is the same pattern as the lesson's greeting example. The page loads in a ready state, the listener waits, and one event causes one change.

## Task 3: Explain, don't memorize

A believable prompt is: "Explain this example line by line. For each line, tell me whether it is structure, style, or behavior, and why." You would paste the paragraph, the CSS rule and the click listener from Task 2.

A typical reply goes through the lines in order. It says the paragraph and button tags build the page, that the id attributes are labels other code can use, that the CSS rule selects the note by its id and applies a gray color, and that the script finds the button, waits for a click, and rewrites the paragraph's text. It usually ends with a summary like "HTML provides the content, CSS handles appearance, JavaScript adds interactivity."

What to notice is where such a reply drifts. A common slip is to call the text change a style change, because both happen to the same paragraph. That is the correction to write down: changing the words inside an element is a content or behavior change made by JavaScript, while the gray color is a style set by CSS. Another common slip is to say the JavaScript "creates" the paragraph, when the paragraph already exists in the HTML and the script only updates it. Checking each sentence against the definition of structure, style and behavior catches both.

## What a strong answer shows

- Every snippet is labeled with both the language and its job, not just the language name.
- The trace names the two elements, the one style rule, the click event and the exact text change.
- You can say what still works without JavaScript: the page and its styling, but not the reaction to the click.
- Your correction targets a specific claim and fixes it with the structure, style or behavior test.
- You describe the example in your own words rather than repeating the syntax.
