# Week 1 · Day 5: The Director Mindset and the Learning Mindset

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- The three hats you wear as a director of AI
- What "reviewing" AI work actually looks like, step by step
- The Seven Principles, explained with examples
- How to use the AI as a tutor so you grow instead of depending on it

---

## 1. From "asker" to "director"

There are two ways to use an AI coding tool.

| The vending-machine user | The director |
|---|---|
| Types a wish, takes whatever comes out | Decides what's needed, then instructs |
| Accepts code they don't understand | Understands before accepting |
| When it breaks, pastes the error and hopes | Diagnoses, then asks a targeted question |
| Gets stuck when the AI is wrong | Notices when the AI is wrong |

The vending-machine user feels fast at first and gets stuck permanently around week three, when the app grows and nothing makes sense. The director builds understanding as they go, so they keep accelerating.

> A film director doesn't operate the camera, but they decide the shot, notice when it's wrong, and say "again, but slower." That's your job.

---

## 2. Your three hats

### Hat 1: Product owner (decides *what* and *why*)
- What problem does this solve, for whom?
- What's in version 1 and what isn't?
- Does this feature actually help the user?

The AI can suggest ideas, but it cannot know what matters to *your* users.

### Hat 2: Architect (decides *how the pieces fit*)
- Which parts exist (screens, data, logic)?
- Where does data live?
- How will this grow without becoming a mess?

If you skip this hat, the AI will make structural choices for you, and they'll be the most common ones, not the best ones.

### Hat 3: Reviewer (decides *what gets accepted*)
- Does it do what I asked?
- Do I understand it?
- Did it change anything else?
- Is it safe?

You'll wear the reviewer hat most often.

---

## 3. How to review AI work

Use this routine on every meaningful change. It takes minutes once practiced.

**Step 1: Run it.** Does it work? Test the normal case *and* one weird case (empty input, very long text, double-click).

**Step 2: Read what changed.** Don't just look at the screen. Look at the code that was added or modified. In Week 5 you'll learn Git "diffs" for this. For now, scroll through the changes.

**Step 3: Ask "explain it back."**
> "Walk me through what you changed and why, in plain English."
Then check whether the explanation matches the code.

**Step 4: Check the scope.** Did it touch files or features you didn't ask about? Unrequested changes are a warning sign.

**Step 5: Check the edges.** What happens with nothing entered? A huge number? No internet? Logged out?

**Step 6: Decide.** Accept, ask for a revision, or reject and revert. Rejecting is allowed. It's often the best move.

### The comprehension test
Before accepting anything, can you answer: *"What does this change do, and what would break if I deleted it?"* If not, **don't accept yet.** Ask the AI to teach you, then come back. (This is Principle 4.)

---

## 4. The Seven Principles, explained

**1. AI doesn't read minds.**
It only knows what's on the desk. *Example:* you say "make it look nicer" and get a random style. Say "calm, minimal, white background, one blue accent, rounded corners" and you get what you imagined.

**2. You own the architecture.**
You decide the parts and how they connect; the AI fills them in. *Example:* you decide "data lives in one place, accessed through one set of functions," and you tell the AI to follow that.

**3. Small steps, always working.**
Ask for one change at a time and keep the project runnable after each. *Example:* "Add a delete button" is a good step. "Add accounts, payments and notifications" is a recipe for a broken project nobody understands.

**4. Understand before you accept.**
Code you can't explain is a debt. *Example:* accepting a 200-line change you didn't read means the next bug is a mystery you can't solve.

**5. Context is a resource.**
Give relevant files and rules; leave out noise. *Example:* start a fresh chat with a short project summary instead of dragging a 100-message thread along.

**6. Trust, then verify.**
Start by trusting that the AI is usually reasonable, then run, test and read. *Example:* it says "fixed!" You reproduce the original bug and confirm it's gone.

**7. Security is not optional.**
Build safe habits from the first day. *Example:* never paste a password or secret key into a chat. (Week 15 covers this fully.)

---

## 5. The learning mindset

### Curiosity: ask "why?" constantly
Every time the AI does something you don't recognize, ask: *"Why did you choose this approach? What's the alternative?"* In three months you'll be reading code that looks like noise today.

### Errors are free lessons
An error message is the computer telling you exactly what's wrong, in a slightly unfriendly accent. Let's decode one:

```
TypeError: Cannot read properties of undefined (reading 'name')
    at showUser (app.js:14:22)
```

Reading it piece by piece:
- **`TypeError`:** the kind of problem (using something the wrong way)
- **`Cannot read properties of undefined`:** you tried to look inside something that doesn't exist
- **`(reading 'name')`:** specifically, you tried to read `.name`
- **`app.js:14:22`:** the file, line and column. Go look at line 14.

So the code did something like `user.name` while `user` was empty. Instead of panicking, you've located the bug in 30 seconds. Every error you decode makes you faster.

### Use the AI as a tutor, not a vending machine
Tutor-mode prompts you'll use constantly:

- *"Explain this code like I'm new to programming. Use an analogy."*
- *"Don't give me the answer yet. Ask me questions to help me figure it out."*
- *"Quiz me with 3 questions about what we just built, then grade my answers."*
- *"What are two other ways to do this, and what are the trade-offs?"*
- *"What are the most common mistakes beginners make with this?"*

A practical rule: **for every piece of code you ask for, ask one "why" question.** In a month, that's 100+ small lessons.

---

## Key terms

| Term | Meaning |
|---|---|
| **Director mindset** | Treating the AI as a fast assistant while you decide, review and own the result |
| **Review** | Checking AI output for correctness, scope and safety before accepting |
| **Scope creep (by AI)** | The AI changing more than you asked |
| **Stack trace** | The error's "trail" showing where in the code it failed |

---

## Practice (≈40 min)

**Task 1: Restate the principles.** Rewrite each of the Seven Principles in your own words, with one example from *your* project or from this week's experiments. (20 min)

**Task 2: Do a review.** Ask the AI to write a small function for your learning project (e.g., "calculate a habit streak from a list of dates"). Then:
1. Run it with a normal case and two odd ones.
2. Ask: *"Explain every line to me in plain English."*
3. Ask: *"Quiz me on it with 3 questions."* Answer them honestly.
4. Write down one thing you would have missed without the review. (20 min)

---

## Quiz (answers at the bottom)

1. What are the three hats?
2. What's the "comprehension test" before accepting a change?
3. Why is "add accounts, payments and notifications" a bad single request?
4. Decode: what does `at app.js:14:22` tell you?
5. Give two tutor-mode prompts.

<details>
<summary>Answers</summary>

1. Product owner, architect, reviewer.
2. Can you say what the change does and what would break if you removed it?
3. It's too large to review, makes failures hard to trace, and breaks "small steps, always working."
4. The file (`app.js`), line (14) and column (22) where the error occurred.
5. Any two from the list, e.g., "Explain like I'm new" or "Quiz me with 3 questions."
</details>

---

**Tomorrow:** Exercise day: the Assumption Hunter. You'll dissect your baseline app and see exactly what the AI guessed.
