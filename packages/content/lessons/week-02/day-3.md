# Week 2 · Day 3: HTML, CSS, and JavaScript as Structure, Style, and Behavior

**Study time:** ~1.5 hrs  |  **Reading:** ~35 min  |  **Practice:** ~45 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What **HTML**, **CSS**, and **JavaScript** each do in a web page
- How the three work together inside a **browser** to create what you see and interact with
- How to recognize each language in a tiny example and trace what it is responsible for
- A few beginner-friendly terms (**tag/element**, **attribute**, **selector/property**, **event/behavior**) explained only as much as you need right now
- How to follow and explain code without memorizing syntax

---

## 1. The big picture: three jobs, one team

Imagine a small stage play.

- **HTML** is the **cast and props list**: it says what exists on stage (a heading, a paragraph, a button).
- **CSS** is the **costume and lighting plan**: it decides how those things look (size, color, spacing).
- **JavaScript** is the **scripted action**: it decides what happens when something occurs (a button is clicked, a form is submitted).

A web page usually needs all three kinds of work, but each one has a different job:

| Language | Main job | Easy way to remember |
|---|---|---|
| **HTML** | **Structure**: the content and parts of the page | "What is on the page?" |
| **CSS** | **Style**: the appearance of those parts | "How does it look?" |
| **JavaScript** | **Behavior**: actions and changes over time | "What does it do?" |

You do **not** need to memorize every rule of these languages to understand them. For now, practice a more useful skill: **read the code, name its job, and trace what changes.**

---

## 2. HTML: structure (what is on the page)

**HTML** (HyperText Markup Language) gives a page its structure. It tells the browser, "Here is a heading, here is a paragraph, here is a button."

### Tags and elements

An HTML **tag** is a label written in angle brackets, like `<p>` or `<button>`. Many tags come in pairs: an opening tag and a closing tag.

An HTML **element** is usually the whole piece: the opening tag, the content inside, and the closing tag.

```html
<p>Hello, world!</p>
```

Read this as: "a paragraph element whose content is `Hello, world!`"

- `<p>` is the opening tag
- `Hello, world!` is the content
- `</p>` is the closing tag
- the whole line is a paragraph element

### Attributes (extra details on a tag)

An **attribute** is extra information written inside an opening tag. It gives the browser or other code more detail about that element.

```html
<button id="greet-button">Say hello</button>
```

- `id` is the attribute name
- `"greet-button"` is the attribute value
- together, `id="greet-button"` gives this button a name that other code can refer to

You do not need to memorize attribute names today. Just recognize the pattern: **name="value" inside a tag**.

---

## 3. CSS: style (how it looks)

**CSS** (Cascading Style Sheets) controls appearance: colors, spacing, text size, alignment, and more.

### Selectors and properties

A CSS **selector** points to the thing you want to style. A **property** is the visual setting you want to change, and each property gets a value.

```css
p {
  color: blue;
}
```

Read this as: "For every `p` (paragraph) element, set the text `color` to `blue`."

- `p` is the selector (it selects paragraph elements)
- `color` is a property
- `blue` is the value
- `color: blue;` is one style rule inside the block

Another example:

```css
#greet-button {
  font-size: 16px;
}
```

- `#greet-button` is a selector that targets the element with `id="greet-button"`
- `font-size` is the property
- `16px` is the value

Again, do not memorize selectors. Notice the job: **CSS chooses something and describes how it should look.**

---

## 4. JavaScript: behavior (what it does)

**JavaScript** adds behavior. It can react to user actions, change text, show or hide things, and update the page without reloading it.

### Events and behavior

An **event** is something that happens, such as a click, a key press, or a page finishing loading. **Behavior** is what the page does in response.

```js
const button = document.getElementById("greet-button");

button.addEventListener("click", function () {
  document.getElementById("message").textContent = "Hello there!";
});
```

You do not need to memorize this syntax. Read it like a story:

1. Find the element with the id `greet-button` and keep a reference to it.
2. Listen for a `"click"` event on that button.
3. When the click happens, change the text inside the element with id `message` to `"Hello there!"`.

The key idea: **JavaScript responds to events and changes the page's behavior or content.**

---

## 5. How they work together in a browser

A **browser** (like Chrome, Edge, or Firefox) is the program that loads and displays web pages.

When you open a simple web page, the browser generally does this:

1. **Reads the HTML** to build the page's structure: what elements exist.
2. **Reads the CSS** to decide how those elements should look.
3. **Runs the JavaScript** to add behavior and react to events.

Think of it as: **build it (HTML), paint it (CSS), bring it to life (JavaScript).**

### A tiny illustrative example

Below is one small page split into three parts. Read each part and name its job.

**HTML (structure):**

```html
<h1>Greeting Page</h1>
<p id="message">No greeting yet.</p>
<button id="greet-button">Say hello</button>
```

**CSS (style):**

```css
h1 {
  color: darkgreen;
}

#message {
  font-style: italic;
}
```

**JavaScript (behavior):**

```js
document.getElementById("greet-button").addEventListener("click", function () {
  document.getElementById("message").textContent = "Hello, learner!";
});
```

### Tracing the example

- **HTML** creates three things: a heading, a paragraph with id `message`, and a button with id `greet-button`.
- **CSS** styles the heading (dark green text) and the message paragraph (italic text).
- **JavaScript** waits for a click on the button. When clicked, it finds the paragraph and changes its text.

If you removed one part:
- Without **HTML**, there would be no heading, paragraph, or button to show or interact with.
- Without **CSS**, the content would still appear, but with default browser styling.
- Without **JavaScript**, the page would still look the same at first, but clicking the button would not change the message.

This is the core skill for today: **trace responsibility, not memorize syntax.**

---

## 6. Common mix-ups (and how to untangle them)

**Mix-up:** "The button text is green because of JavaScript."

**Fix:** JavaScript can change styles, but plain color and font settings are usually the job of CSS. Ask: *Is this about what exists, how it looks, or what happens?*

**Mix-up:** "HTML makes the button work."

**Fix:** HTML can create the button element, but making it *do something* when clicked is behavior, which is usually JavaScript's job.

**Mix-up:** "I must memorize all tags, selectors, and commands."

**Fix:** No. Professionals look things up constantly. Your goal is to recognize patterns: angle-bracket tags for HTML, selectors and `property: value;` pairs for CSS, and events/actions for JavaScript.

A helpful tracing question:

> "If I changed this line, would I change the page's **content/structure**, its **appearance**, or its **behavior**?"

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **HTML** | HyperText Markup Language; defines the structure and content of a web page |
| **Tag** | A label in angle brackets used in HTML, such as `<p>` or `</p>` |
| **Element** | An HTML part, often an opening tag, content, and closing tag together |
| **Attribute** | Extra information inside an opening tag, written like `name="value"` |
| **CSS** | Cascading Style Sheets; controls how HTML elements look |
| **Selector** | The part of CSS that chooses which element(s) to style |
| **Property** | A style setting in CSS, such as `color` or `font-size` |
| **JavaScript** | A programming language that adds behavior and interaction to web pages |
| **Event** | Something that happens in the page, such as a click or key press |
| **Behavior** | What the page does in response, such as changing text or showing a message |
| **Browser** | A program that loads web page code and displays the result |

---

## Practice (≈45 min)

### Task 1: Classify snippets by responsibility

For each snippet, write: **HTML**, **CSS**, or **JavaScript**, and explain the job in one sentence.

**Snippet A**
```html
<p id="status">Waiting...</p>
```

**Snippet B**
```css
#status {
  color: orange;
}
```

**Snippet C**
```js
document.getElementById("status").textContent = "Done!";
```

**Snippet D**
```html
<img src="cat.png" alt="A cat sleeping">
```

**Snippet E**
```css
img {
  width: 200px;
}
```

**Snippet F**
```js
document.getElementById("save-button").addEventListener("click", function () {
  console.log("Saved");
});
```

### Task 2: Trace a small interaction

Read this tiny example:

```html
<p id="note">Light is off.</p>
<button id="light-button">Turn on</button>
```

```css
#note {
  color: gray;
}
```

```js
document.getElementById("light-button").addEventListener("click", function () {
  document.getElementById("note").textContent = "Light is on.";
});
```

Answer these questions in your own words:

1. What elements does the HTML create?
2. What does the CSS change?
3. What event does the JavaScript listen for?
4. What changes on the page after the button is clicked?
5. If you removed the JavaScript, what would the user still see and be able to do?

### Task 3: Explain, don't memorize

Ask an AI (or explain to a friend):

> "Explain this example line by line. For each line, tell me whether it is structure, style, or behavior, and why."

Then check the explanation against what you learned:
- Did it correctly identify tags/elements and attributes in HTML?
- Did it correctly identify selectors and properties in CSS?
- Did it correctly identify the event and the behavior in JavaScript?

Write down one correction you would make if the explanation was unclear or wrong.

### Completion checks

You are done with this practice when you can:
- [ ] Correctly label each snippet in Task 1 as HTML, CSS, or JavaScript
- [ ] Explain each label using "structure," "style," or "behavior"
- [ ] Trace the click interaction in Task 2 from button press to text change
- [ ] State what would still work if JavaScript were removed
- [ ] Describe at least one part of the example in your own words without memorizing syntax

---

## Quiz (answers at the bottom)

1. In one sentence, what is the main job of HTML?
2. What is the difference between a CSS **selector** and a CSS **property**?
3. In HTML, what is an **attribute**?
4. What is an **event** in JavaScript, and what is one example?
5. A button exists on the page but nothing happens when you click it. Which of the three languages is most likely responsible for the missing click action, and why?

<details>
<summary>Answers</summary>

1. HTML provides the structure and content of a web page: it defines what elements are on the page.
2. A selector chooses which element(s) to style; a property is the specific visual setting being changed (such as `color` or `font-size`).
3. An attribute is extra information inside an opening HTML tag, written as a name and value like `id="greet-button"` or `src="cat.png"`.
4. An event is something that happens in the page, such as a click, key press, or page load. A click on a button is one example.
5. JavaScript is most likely responsible, because behavior (what happens in response to a user action like a click) is usually handled by JavaScript. HTML can create the button and CSS can style it, but JavaScript typically makes it react.

</details>

---

## Your notes template

```
Today I learned:
- 

Structure vs style vs behavior in my own words:
- HTML:
- CSS:
- JavaScript:

One example I can trace from start to finish:
- 

Something I'm still unsure about:
- 
```

## Answer key (Practice)

### Task 1: Classify snippets by responsibility

- **Snippet A — HTML (structure).** It creates a paragraph element with the text `Waiting...` and gives it an id so other code can refer to it.
- **Snippet B — CSS (style).** It selects the element with id `status` and changes its text color to orange.
- **Snippet C — JavaScript (behavior).** It finds the `status` element and changes its text content to `Done!`.
- **Snippet D — HTML (structure).** It creates an image element and uses attributes (`src`, `alt`) to provide extra information about the image.
- **Snippet E — CSS (style).** It selects `img` elements and sets their width to 200 pixels.
- **Snippet F — JavaScript (behavior).** It listens for a click event on the save button and responds by logging `Saved`.

### Task 2: Trace a small interaction

1. **Elements created:** a paragraph element with id `note` and text `Light is off.`, and a button element with id `light-button` and text `Turn on`.
2. **What CSS changes:** it makes the text in the `note` paragraph gray.
3. **Event JavaScript listens for:** a `"click"` event on the element with id `light-button`.
4. **What changes after click:** the paragraph's text changes from `Light is off.` to `Light is on.` (its color can still be gray because the CSS was not changed).
5. **If JavaScript were removed:** the user would still see the paragraph and the button styled by CSS, and could still click the button, but clicking would not change the message.

### Task 3: Explain, don't memorize

A good explanation should say, in plain language:
- HTML lines create the elements (structure), and attributes like `id="..."` give extra identifying information.
- CSS selects elements and sets properties like `color` to control appearance (style).
- JavaScript finds elements, listens for an event (click), and updates content (behavior).

Any correction is acceptable if it accurately fixes a misunderstanding (for example: correcting a claim that CSS causes the click action, or that HTML by itself changes text when clicked).

**Tomorrow:** a closer look at how browsers, servers, requests, and responses work together when you load a web page.