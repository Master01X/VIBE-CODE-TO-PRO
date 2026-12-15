# Week 1 · Day 7: Review, Quiz and Your Manifesto

**Study time:** ~1.75 hrs  |  **Review:** ~25 min  |  **Quiz:** ~20 min  |  **Manifesto:** ~40 min  |  **Self-check:** ~20 min

---

## Part 1: Last week in one page

**Day 1: How AI works.** The AI predicts likely text from the context it can see. It doesn't know your project unless you put it on the desk, and it forgets between chats. Think: *fast, literal junior developer.*

**Day 2: The Magic Wand Fallacy.** Vague, huge requests produce demos with fake data, no error handling and hidden assumptions. A senior developer asks Who / What / Data / Rules / Failure / Scope first, and builds a thin "walking skeleton" before anything big.

**Day 3: Strengths and weaknesses.** Strong on well-worn patterns (boilerplate, explaining, tests, refactoring, well-described bugs). Weak where it needs hidden info or judgment (your rules, large codebases, long memory, security, architecture, saying "I don't know").

**Day 4: Hallucinations.** Confident, fluent, false output: invented functions, fake packages, outdated APIs, wrong explanations, false claims about its own work. Defense: run it, read the docs, verify packages, test claims.

**Day 5: The Director mindset.** You wear three hats (product owner, architect, reviewer). Review every change, apply the comprehension test, and use the AI as a tutor.

**Day 6: Assumption Hunter.** Every vague prompt hides dozens of silent decisions. Finding them (using the category checklist) shows you what to specify.

### The five ideas to never forget
1. Context is everything the AI can see, and nothing else exists for it.
2. Vague in, generic out.
3. Confident doesn't mean correct.
4. Small steps, always working.
5. You are the director.

---

## Part 2: Full-week quiz (≈20 min)

Answer in writing first, then check below.

1. Explain in two sentences how an AI coding tool decides what code to write.
2. What is the context window, and why does it matter in a long conversation?
3. Why do vague prompts lead to generic apps?
4. List the six question groups a senior developer asks before building.
5. What's a walking skeleton? Give an example for a project of your own.
6. State the rule that predicts what AI is good or bad at.
7. Give two reasons AI is weak at security.
8. Why does an AI "hallucinate" instead of admitting it doesn't know?
9. Name three types of hallucination and a way to catch each.
10. Why is a hallucinated package name a security threat?
11. What are the three hats of the director mindset?
12. What is the comprehension test?
13. Decode: `ReferenceError: total is not defined at cart.js:8:15`. What does it tell you?
14. Name three categories from the Assumption Hunter checklist and one assumption in each from your baseline app.
15. Which of the Seven Principles do you find hardest to follow so far, and why?

<details>
<summary>Answer guide</summary>

1. It predicts the most likely useful continuation based on the text (context) in front of it, drawing on patterns from its training.
2. It's the maximum text the AI can hold at once; as a chat gets long, early details fade or get dropped, so earlier rules may be forgotten.
3. Missing details are filled with the most common choices, which are generic.
4. Who, What, Data, Rules, Failure, Scope.
5. A thin end-to-end version that actually works, e.g., "add a habit, mark it done today, see the streak. Not included: accounts, reminders."
6. Strong on well-worn patterns; weak where it needs unseen information or judgment.
7. Insecure code is common in training data, and security requires reasoning about attackers, which pattern-matching doesn't provide. Also, it can't see your whole system.
8. Its default behavior is generating the most likely continuation; a confident guess fits that better than refusing.
9. E.g., invented method → run it and see "is not a function"; fake package → look it up on the registry; outdated API → check the docs for your version; wrong explanation → test the claim; false claim of work done → run it yourself.
10. Attackers can publish malware under names AI tools commonly invent, and people who install blindly get compromised.
11. Product owner, architect, reviewer.
12. Can you explain what the change does and what would break if it were removed?
13. A variable named `total` is used before it exists, in `cart.js` line 8, column 15.
14. Your own answer, from your table.
15. Your own answer, so be honest; it tells you where to focus.
</details>

Score yourself: **13–15** solid. **9–12** reread the days where you missed. **under 9** redo the lessons of Week 1, Days 1–3 before moving on.

---

## Part 3: Write your manifesto (≈35 min)

### What it is
A one-page personal document: **"How I'll Work With AI."** You'll reread it in Week 22 and see how much it has changed.

### Structure to follow

**1. My role (2–3 sentences).** How do I see myself in relation to the AI?

**2. What I'll hand to the AI.** Which kinds of tasks will I delegate, and why?

**3. What I'll keep for myself.** Which decisions are mine alone?

**4. My rules (at least 5).** Specific, checkable commitments.

**5. When things go wrong.** How will I respond to errors and bad output?

**6. A promise to myself.** One sentence for the next 11 weeks.

### Sample, for reference. *Write your own, don't copy it.*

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

### Writing tips
- Use **your own words** and **your own project's** examples.
- Rules should be specific enough to check ("I verify packages" beats "I'll be careful").
- Ask the AI for feedback: *"Where is this vague? What rule am I missing?"* **You** decide which changes to accept.
- Save it somewhere you'll find it again.

### Use the Manifesto Editor

1. Open **Manifesto Editor** from the Spec Pack's AI foundations tools.
2. Save your personal directive, then compare it with the manifesto draft in your notes.

---

## Part 4: Self-check

| Can I... | Yes / Not yet |
|---|---|
| Explain how AI coding tools work in two sentences | |
| Explain context and the context window with an analogy | |
| Name three strengths and three weaknesses and *why* | |
| Spot an invented function or fake package | |
| Run the review routine on AI-written code | |
| Decode a basic error message | |
| Find assumptions in a vague AI-built app | |

Any "Not yet"? Reopen the matching day and reread that section before Week 3.

Revisit **Assumption Hunter** in Tools with one rule from your manifesto; add the hidden assumption and a check to your table. Revisit **Hallucination Spotter** in Tools with one claim from your learning notes; record what source would verify it.

---

## Week 1 Milestone Checklist
- [ ] Baseline app saved, with its 10+ assumption table
- [ ] Improved prompt and result saved
- [ ] Hallucination Log started
- [ ] Quiz completed and scored
- [ ] Manifesto written and saved
- [ ] All notes in one folder

---

**Next week (Week 3): The Web and the Tools.** How the internet works, frontend vs. backend vs. database, HTML/CSS/JavaScript, the terminal, project structure, and reading code.
