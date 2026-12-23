# Week 1 · Day 7: Write Your Manifesto

**Study time:** ~1.5 hrs  |  **Reading:** ~35 min  |  **Practice:** ~50 min  |  **Notes:** ~5 min

## What you'll learn today
- Why rules you wrote yourself hold up better than good intentions
- The six parts of a one-page "How I'll Work With AI" document
- How to turn a vague wish into a rule you can check
- The five topics your rules need to cover
- How to test a rule against a hard moment before the moment comes
- How to save versions, so you can see your thinking change during the course

---

## Safety and boundaries

This is a writing lesson. You run no code and install nothing.

- Write about real habits, but leave out real passwords, keys, customer names and private links.
- You can ask an AI for feedback on your text. It may point out what is vague; **you** write the rules.
- This is a promise to yourself. Nobody grades your opinions, only whether your rules are clear.

---

## 1. Why write it down

You already know that you should read the code and check the claims. Knowing it is easy at 10 in the morning. It is much harder at 11 at night, when the demo is tomorrow and the AI says "Done!"

Under pressure, people skip checks they never decided on. A written rule makes the decision **before** the pressure comes. You no longer ask "should I read this change?" You already answered that.

> **Key idea:** A manifesto is a set of decisions you make while you are calm, for the moments when you are not.

It is one page called **"How I'll Work With AI."** Only you need to like it, but you must be able to follow it.

---

## 2. The six parts

| Part | The question it answers | How long |
|---|---|---|
| **1. My role** | Who am I, next to the AI? | 2 or 3 sentences |
| **2. What I'll hand to the AI** | Which kinds of tasks, and why is it good at them? | A short list with reasons |
| **3. What I'll keep for myself** | Which decisions are mine alone? | A short list |
| **4. My rules** | What will I always do, or never do? | At least 5 rules |
| **5. When things go wrong** | What do I do with an error or a bad answer? | 2 or 3 sentences |
| **6. A promise to myself** | What do I want to be true at the end of the course? | One sentence |

Parts 2 and 3 come from what you learned on Week 1 Day 3. Hand over what follows a well-known pattern. Keep what needs your judgment or information the AI cannot see.

Part 4 is the heart of the page. The next steps are about it.

---

## 3. Turn a wish into a rule

"I'll be careful with AI code" sounds good, but nobody can tell whether you did it. A useful rule has three pieces:

1. **When:** the moment it applies
2. **What:** the action you take
3. **Check:** how you would know whether you kept it

| Wish | Rule | Check: I broke it if… |
|---|---|---|
| I'll be careful with code. | Before I accept a change, I say out loud what it does. | I accepted a change I could not explain. |
| I'll use good packages. | Before I install a package, I find its official page. | There is a package in my project I never looked up. |
| I'll try to work in small steps. | I ask for one change, run the app, then ask for the next. | I sent a request with "and also" in it. |

A sign that you **broke** the rule is often the easiest check to spot, so the examples use that.

Words to watch for: *careful, properly, try to, when possible, usually, good code*. Each one leaves you a way out.

**One rule, one action.** If a rule needs two "and"s, split it. You should be able to keep one half and break the other.

---

## 4. Five topics to cover

You choose your rules, but leave none of these five empty. Each one answers a problem from Week 1.

| Topic | Ask yourself | Learned on |
|---|---|---|
| **Context** | What do I tell the AI first, and when do I start a fresh chat? | Week 1 Day 1 |
| **Small steps** | How big is one change, and how do I keep a working version? | Week 1 Day 2 |
| **Checking claims** | How do I catch an invented package or a false "all tests pass"? | Week 1 Day 4 |
| **Reviewing code** | When do I accept a change, and when do I say no? | Week 1 Day 5 |
| **Secrets and private data** | What do I never paste, and what do I do if it happens? | Week 1 Day 5 |

---

## 5. Worked example

Here is one learner's page. *Write your own, don't copy it.* The Manifesto Editor points out sentences taken from this sample.

> **How I'll Work With AI**
>
> **My role.** I'm the director. The AI is a fast, literal assistant with no knowledge of my project. I decide what gets built and why, and I'm responsible for everything I ship.
>
> **What I'll delegate.** Boilerplate, standard features, explanations, tests, and brainstorming options. These are patterns the AI does well, and I'll still review them.
>
> **What I'll keep.** What the product is for, who it's for, what's in version 1, how the parts fit together, and anything involving money, passwords or personal data.
>
> **My rules.**
> 1. I won't accept code I can't explain.
> 2. I'll give the AI context: rules, constraints and examples, before asking for work.
> 3. One small change at a time, and the project must work after each.
> 4. I'll verify every unfamiliar function or package in official docs.
> 5. I'll never paste secrets or private data into a chat.
> 6. If a result looks too perfect, I'll test it harder.
>
> **When things go wrong.** Errors are information, not failure. I'll read the message, find the line, and ask the AI targeted questions rather than "fix it."
>
> **My promise.** By Week 22, I'll be able to explain every line of what I ship.

**What works:** rules 1, 3, 4 and 5 name an action, so each one can be broken.

**What is still weak:** rule 6. What is "too perfect", and what does "test it harder" mean? A sharper version: *"When something works the first time, I try it with empty input and with very long text."* The check: *"I kept a feature I only tried once."*

---

## 6. Test a rule against a hard moment

A rule is only proven when keeping it costs you something. So test it on paper first.

**The moment:** It is 11pm and the demo is tomorrow. The AI offers a 400-line change that "fixes everything". You understand about half of it.

**Step 1: Find the rule that covers it.** Rule 1: "I won't accept code I can't explain."

**Step 2: Say what you would do now.** "I don't accept it. I go back to the version that worked this afternoon and show that in the demo. Then I ask for the smallest part of the fix, on its own."

**Step 3: Look for the gap.** This plan needs a version that worked this afternoon. Does a rule make sure there is one? In the sample, no. So the test found a **missing rule**: *"Before I ask for a big change, I save a copy that works."*

Finding a gap is a good result. That is what the test is for.

---

## 7. Keep it alive

Your first version will be wrong in places. You are in Week 2, and you have not used Git, a database or an agent yet.

- **Save a version** each time you change it, with one line on what changed and why.
- **Answer the new prompts.** The Manifesto Editor adds a prompt and new hard moments as you reach new topics.
- **Reread it in Week 21.** The editor asks you what changed and what stayed true.

When you break a rule, do not just feel bad about it. Either the rule was right and you need a better check, or the rule does not fit how you work. Change it, and write down why.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Manifesto** | A one-page document that says how you will work, in your own words |
| **Delegate** | To hand a task to the AI while you stay responsible for the result |
| **Checkable rule** | A rule with a moment, an action and a way to know whether you kept it |
| **Hard moment** | A realistic situation where keeping the rule costs you time or comfort |
| **Gap** | A hard moment that none of your rules covers |
| **Version** | A saved copy of the page, with a note on what changed |

---

## Practice / Exercise (≈50 min): Write your manifesto

**Goal:** Finish a first version of your own page and test it against real pressure.

Your page goes in the **Manifesto Editor**, which gives feedback on it. Short answers for steps 1 to 4 go in the **answer box** here. You do not need to type your page twice.

### Step 1: Repair three weak rules (10 min)

Rewrite each one with a **when**, a **what** and a **check**:

1. "I'll try to be careful with private information."
2. "I'll double-check what the AI says when possible."
3. "I'll keep my chats clean and also save my work properly."

**In the answer box:** your repaired rules.

**Completion check:** Each rule names one action. Number 3 became two rules.

### Step 2: Write your page (25 min)

Write all six parts about **your own** project. Use at least 5 rules, each with its check, and cover all five topics: context, small steps, checking claims, reviewing code, and secrets.

**In the answer box:** the rule you will find hardest to keep, its check, and why it is hard for you.

**Completion check:** Someone who knows you could tell that you wrote it. There are no real passwords, keys or private data in it.

### Use the Manifesto Editor

1. Open **Manifesto Editor** from the Spec Pack's AI foundations tools and write your page there.
2. Read the notes beside your text. They show what is vague, copied or missing. Fix it in your own words.

### Step 3: Run the pressure test (10 min)

In the Manifesto Editor, take each hard moment. Pick the rule that covers it and say what you would do. If no rule covers it, add one. Then save your first version.

**In the answer box:** one hard moment, the rule that covers it and what you would do. If it was a gap, the rule you added.

**Completion check:** You found at least one gap and added a rule for it, or you can say which rule covers every moment.

### Step 4: Check two rules in other tools (5 min)

1. Open **Assumption Hunter** (also in the Spec Pack) with one rule from your manifesto. Which hidden assumption does this rule help you catch?
2. Open **Hallucination Spotter** (also in the Spec Pack) with your rule about checking claims. Which source would you use to verify a claim?

**In the answer box:** the assumption and the source.

### You are done when

- [ ] The three weak rules (private information, checking the AI, tidy chats) now have a moment, an action and a check
- [ ] My hardest rule to keep has a check and a reason from my own work
- [ ] One hard moment is answered with a rule and a concrete action, or with a new rule for the gap
- [ ] I named one hidden assumption a rule helps me catch, and one source I would use to verify an AI claim

---

## Your notes template

```text
The rule I will find hardest to keep, and why:
-
The gap the pressure test found:
-
One thing I will never hand to the AI:
-
```

**Next week (Week 3): The Web and the Tools.** How the internet works, frontend vs. backend vs. database, HTML/CSS/JavaScript, the terminal, project structure, and reading code.
