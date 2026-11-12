# Week 1 · Day 1: How AI Coding Tools Actually Work

**Study time:** ~1.5 hrs  |  **Reading:** ~30 min  |  **Practice:** ~50 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What an AI coding tool really is under the hood (in plain language)
- Why it's brilliant at some things and hopeless at others
- What "context" is, and why it is the most important idea in this course
- The mental model you'll use for the next 12 weeks

---

## 1. The big idea: it predicts, it doesn't "know"

An AI coding tool is built on a **large language model (LLM)**. An LLM was trained on an enormous amount of text and code. During training it learned one skill: **given some text, predict what text is most likely to come next.**

That's it. Everything else (writing functions, explaining errors, building a website) comes from doing that one thing extremely well.

Think of your phone's autocomplete. You type "See you at", and it suggests "6" or "the". Now imagine autocomplete that has read most of the public internet, including millions of programs, tutorials, bug reports and documentation pages. If you type:

```
Write a function that checks whether a number is even.
```

it has seen this pattern so many times that the most likely continuation is a correct, clean function:

```js
function isEven(n) {
  return n % 2 === 0;
}
```

It didn't "reason about parity" the way you would. It produced the continuation that best fits everything it has seen. For common problems, that works beautifully.

### Why this matters to you
- If your request looks like something that exists a million times online, the answer will probably be excellent.
- If your request is unusual, unclear, or specific to *your* project, the AI has no pattern to lean on. It will still produce something confident-looking, because it **always** produces a likely continuation. It almost never stops and says "I don't know."

---

## 2. Tokens: the unit the AI reads and writes

The AI doesn't see letters or words. It sees **tokens**: chunks of text, roughly 3 to 4 characters each on average in English. The word `function` might be one token; `isEven` might be two or three.

Why you should care:
- AI tools have a **limit** on how many tokens they can handle at once.
- Longer prompts and longer files use more of that limit.
- Many tools charge by tokens, so this is also about cost.

You don't need to count tokens. You just need to know that **there is a budget**, and it leads to the next idea.

---

## 3. Context: everything the AI can see right now

**Context** is all the text the AI has in front of it when it writes its next response. That includes:

1. Hidden instructions from the tool (e.g., "You are a helpful coding assistant")
2. Your messages in this conversation
3. Its own earlier replies
4. Any files or code the tool has loaded for it

The maximum amount it can hold at once is called the **context window**. Think of it as a desk. The AI can only work with what's on the desk. Anything not on the desk **does not exist** for the AI.

### Three consequences you must internalize

**a) It doesn't know your project unless you show it.**
It has never seen your database, your customers, your brand colors or your business rules. If you don't put them on the desk, it will invent plausible ones.

**b) It forgets between conversations.**
Start a new chat and the desk is cleared. Yesterday's decisions are gone unless the tool saves them in a file you provide again.

**c) In a long conversation, early details fade.**
When the desk fills up, older material gets dropped or summarized. A rule you set 40 messages ago may quietly stop being followed. (We'll test this on Day 3.)

> **Principle 5: Context is a resource.** Managing what the AI can see is the master skill of vibe coding. Most of this course is really about doing that well.

---

## 4. Two kinds of tools: chat vs. agents

| Type | What it does | Example |
|---|---|---|
| **Chat assistant** | You paste code in, it replies with text. You copy things back. | Claude chat, ChatGPT |
| **Coding agent** | It can read your files, edit them, run commands, and see the results, in a loop. | Claude Code, Cursor agent mode |

An agent works in a loop: *read files → decide on a change → edit files → run the code → read the output → try again.* It feels magical because it can fix its own errors. But the same loop means it can also **change many files quickly**, including ones you didn't want touched. That's why Git (Week 3) is your safety net.

---

## 5. It's not deterministic

Ask the same question twice and you may get two different answers. The model chooses among likely continuations with some randomness. This is why:
- "It worked yesterday" can happen with the same prompt.
- You should judge results by **running and checking them**, not by how confident the explanation sounds.

---

## 6. The mental model for this course

> **The AI is an extremely fast, extremely literal junior developer** who has memorized a huge amount of the internet and knows **nothing** about your project.

What that implies:
- It types faster than any human. (Great.)
- It follows instructions literally and fills gaps with guesses. (Dangerous.)
- It never gets tired and never gets annoyed by repeated questions. (Great for learning.)
- It needs a senior person making decisions and reviewing work. (**That's you.**)

---

## Worked example: same tool, two prompts

**Prompt A (vague):**
> Make a to-do app.

The AI must guess: web or mobile? Does it save data? Accounts? Which look? It picks the statistically most common answers. You get a generic app with maybe a hard-coded list.

**Prompt B (specific):**
> Build a single-page to-do app in plain HTML, CSS and JavaScript. Users can add a task, mark it done, and delete it. Tasks save in the browser using localStorage so they survive a refresh. Keep it mobile-friendly, with a clean minimal look (white background, one accent color). No frameworks.

Prompt B removed about eight guesses. Same AI, much better result. **The AI didn't get smarter. You gave it a better desk.**

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **LLM** | Large language model: a system trained to predict likely next text |
| **Token** | A small chunk of text; the unit the model reads/writes |
| **Context** | All the text the AI can see when answering |
| **Context window** | The maximum amount of context it can hold at once |
| **Agent** | An AI tool that can read files, make edits and run commands in a loop |
| **Non-deterministic** | Can give different answers to the same question |

---

## Practice (≈50 min)

**Task 1: Save your baseline.** Find the app the AI built from your zero-context "build me an app" prompt in the pre-week. If you haven't done it, do it now: type "build me an app", change nothing, and save the result. (15 min)

**Task 2: Interrogate it.** Ask the AI:
> "Explain every decision you made when building this, and for each one tell me whether I told you to do it or you guessed."

In your notes, write three things it *knew* from your prompt and three it *guessed*. (20 min)

**Task 3: Repeat test.** Ask the AI the exact same coding question twice in two fresh chats (e.g., "write a function that removes duplicates from a list"). Compare the answers. What differs? What's the same? (15 min)

---

## Quiz (answers at the bottom)

1. In one sentence, what is an LLM trained to do?
2. You start a brand-new chat and the AI doesn't remember your project. Why?
3. What is the context window, using the desk analogy?
4. Why does the AI usually answer confidently even when it's guessing?
5. What's one risk that comes from a coding *agent* being able to edit many files fast?

<details>
<summary>Answers</summary>

1. To predict the most likely next piece of text given the text so far.
2. A new chat starts with an empty context. Nothing from earlier conversations is on the desk.
3. It's the maximum amount of text the AI can hold in view at once. Anything off the desk doesn't exist for it.
4. Because it always produces the most likely continuation; it has no built-in habit of stopping to say "I don't know."
5. It can change files you didn't intend to touch, or many things at once, making mistakes hard to trace. That's why you commit to Git before and after.
</details>

---

## Your notes template
```
Today I learned:
- 
The one idea I want to remember:
- 
Something I'm still unsure about:
- 
```

**Tomorrow:** the Magic Wand Fallacy, and why "build me an Uber clone" can never work.
