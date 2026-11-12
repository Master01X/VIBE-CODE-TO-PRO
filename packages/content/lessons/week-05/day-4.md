# Week 5 · Day 4: The Prompt Gauntlet — Same Feature, Five Prompt Qualities

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- How the same feature request can produce very different AI results depending on prompt quality
- How to compare five prompts on a spectrum from vague/lazy to excellent, and explain what each added detail is likely to change
- How to evaluate likely outputs for **correctness**, **maintainability**, and **fit with the codebase** using evidence, not vibes
- How to use a simple scoring rubric and notes template to compare results side by side on paper or with provided sample outputs
- Why the strongest prompt is not magic and not guaranteed correct, and why you remain responsible for review and control

---

## 1. Why run a prompt gauntlet?

By Week 5, you know that AI can help you move faster — and that it can also guess, skip requirements, or produce code that does not match your project. The **Prompt Gauntlet** is a practice drill: you take **one coherent feature** and prompt it **five ways**, from vague/lazy to excellent, then compare the results.

The goal is not to find a "perfect prompt." The goal is to build judgment:

- **Vague prompts** often produce plausible but incomplete or wrong output because the model must guess.
- **Clear prompts** reduce guessing by naming the goal, constraints, context, and acceptance criteria.
- **Excellent prompts** are usually specific and grounded in the spec and codebase, but they still require verification. More detail improves the odds; it does not guarantee correctness.

> **Safeguards (keep these in every prompt):** Do not share secrets, passwords, API keys, tokens, personal data, or private source you are not allowed to share. Check every output against your spec and the actual project. Treat AI output as a draft — you review, test, and decide what ships.

---

## 2. One feature, one context (traceable to the Week 4 Spec Pack)

To compare prompts fairly, the **feature and project context stay the same**. Only the prompt quality changes.

**Fictional project:** *Focus Garden*, a small habit-tracker mini project from your Week 4 Spec Pack practice.

**Existing context (from the Spec Pack and codebase):**
- Stack: plain HTML, CSS, and JavaScript (no framework, no build step)
- Files: `index.html`, `styles.css`, `app.js`
- Current behavior: users can mark today's habits complete; `app.js` stores state in `localStorage` under the key `focusGardenState` and renders the habit list
- UI pattern: dashboard cards use the `.card` class; primary text uses existing color variables in `styles.css`
- Constraint from spec: keep changes small, accessible, and consistent with current naming/style; do not add libraries

**The same feature for all five prompts:** add a **daily streak badge** to each habit card showing how many consecutive days that habit has been completed (for example, "3-day streak"). If the streak is 0, show "Start your streak".

Because every prompt asks for this same feature in this same project, differences in likely output can be traced to **what the prompt did or did not say**.

---

## 3. The five-prompt progression (vague/lazy → excellent)

Below is the gauntlet: five prompts for the same feature. Read them as a progression in **clarity, context, constraints, and verifiability**.

### Prompt 1 — Vague/lazy
> "Add a streak badge to the habits."

**What it includes:** almost nothing beyond a rough idea.  
**What it omits:** which project, which files, what "streak" means, where it appears, how streaks are calculated/stored, styling rules, edge cases, and acceptance criteria.  
**Likely effect on output:** the model must guess the stack, data model, UI location, and behavior. Output may be generic, incompatible with `app.js`/`localStorage`, or correct in isolation but wrong for this codebase.

### Prompt 2 — Basic goal
> "In my habit tracker app, add a daily streak badge to each habit showing consecutive days completed."

**What it adds:** domain ("habit tracker"), feature name, and the core meaning (consecutive days).  
**What it still omits:** project-specific files/stack, storage shape, UI placement, zero-state text, accessibility, and "done" criteria.  
**Likely effect on output:** closer to the right feature, but still likely to invent structure, naming, or storage that does not fit Focus Garden.

### Prompt 3 — Adds context and constraints
> "In my Focus Garden habit tracker (plain HTML/CSS/JS: `index.html`, `styles.css`, `app.js`, state in `localStorage` key `focusGardenState`), add a daily streak badge to each habit card showing consecutive days completed. Keep changes small, do not add libraries, and follow the existing `.card` UI pattern."

**What it adds:** concrete project context, tech stack, files, storage key, and key constraints.  
**What it still omits:** exact streak rules, zero-state copy, where in the card to place the badge, accessibility details, and explicit acceptance checks.  
**Likely effect on output:** more likely to fit the codebase shape and avoid libraries, but may still guess calculation rules (for example, what counts as "consecutive" across missed days) or introduce inconsistent naming.

### Prompt 4 — Adds spec detail and acceptance criteria
> "In Focus Garden (plain HTML/CSS/JS: `index.html`, `styles.css`, `app.js`; state in `localStorage` key `focusGardenState`), add a daily streak badge to each habit `.card`.
> - Definition: a habit's streak is the number of consecutive days ending today that the habit was marked complete. If not completed today, the streak shown is 0 unless your spec states otherwise — for this exercise, if not completed today show `Start your streak`.
> - UI: show the badge text near the habit title in each card (for example, `3-day streak` or `Start your streak`).
> - Constraints: no libraries, keep existing variable/function naming style, reuse existing CSS variables/classes where possible.
> - Acceptance: badge appears on every habit card, updates after toggling completion, persists after reload, and does not break existing habit completion behavior."

**What it adds:** definition/rules, zero-state behavior, UI placement hint, and testable acceptance criteria.  
**What it still omits:** a request to explain assumptions, point to exact functions, or flag uncertainty/risk areas.  
**Likely effect on output:** much more targeted and testable. Still not guaranteed: the model may misread existing code structure, mishandle date boundaries, or make maintainability tradeoffs you need to review.

### Prompt 5 — Excellent, review-oriented (not magic)
> "You are helping with Focus Garden, a Week 4 Spec Pack habit tracker (plain HTML/CSS/JS only; files: `index.html`, `styles.css`, `app.js`; state stored in `localStorage` as `focusGardenState`). Add a daily streak badge to each habit `.card`.
> 
> **Requirements (from spec):**
> - Streak = number of consecutive calendar days ending today that the habit was marked complete. If the habit is not completed today, display `Start your streak`.
> - Show badge near the habit title in each `.card` as `N-day streak` (or `1-day streak`) or `Start your streak`.
> - Reuse existing CSS variables/classes; no new libraries or build tools.
> 
> **Fit with codebase:** match existing naming/style in `app.js`, keep functions small, and avoid duplicating state logic. If you need to extend stored data, keep it backward-compatible with existing `focusGardenState`.
> 
> **Acceptance criteria:** (1) correct badge text per habit, (2) updates immediately on toggle, (3) persists after reload, (4) existing completion flow still works, (5) no console errors in normal use.
> 
> **Response format:** (a) brief plan, (b) code changes by file, (c) assumptions/edge cases (date changes, old saved data), (d) how I can manually verify against the spec. Do not invent files or dependencies. I will review and test before accepting."

**What it adds:** explicit spec grounding, maintainability/compatibility guidance, response structure, and a clear review boundary.  
**Why it is still not magic:** the model can still misunderstand the existing code, choose a fragile date approach, or miss an edge case. High-quality prompts reduce risk; **verification against the spec and actual project** closes the gap.

---

## 4. Worked comparison: same feature, different likely outputs

Because this exercise must be doable on paper or with provided sample outputs (no AI service required), use the **sample outputs** below as evidence. They are realistic *illustrative* results you might see — not guaranteed responses.

### Sample outputs (provided)

| Prompt | Sample output (illustrative summary) | Plausible issues you can spot |
|---|---|---|
| 1. Vague/lazy | "Here's a React component `<StreakBadge streak={days} />` and a CSS snippet using a new class. Compute streak from a `datesCompleted` array." | Wrong stack (React) for plain HTML/CSS/JS; invents data shape; no mention of `index.html`/`app.js`/`focusGardenState`; no zero-state text; unclear integration. |
| 2. Basic goal | "Add `streak` to each habit object and render `<span class='streak'>${habit.streak} days</span>` in the list. Increment streak when checked." | Closer intent but likely wrong rule (increment on check, not consecutive calendar days ending today); guesses storage and rendering; no persistence/compatibility details; may break existing state. |
| 3. Adds context and constraints | "Update `app.js` to read/write `focusGardenState`, compute a streak per habit, and add a badge element inside each `.card` in `index.html` render logic; add `.streak-badge` in `styles.css` reusing variables. No libraries." | Fits stack/files and constraints better; still may guess definition of consecutive days, miss "Start your streak", or hardcode layout without checking existing card structure. |
| 4. Adds spec detail and acceptance criteria | "Extend habit state with a completion-history structure compatible with existing data, compute streak ending today, render `N-day streak` or `Start your streak` in each `.card`, update on toggle, and persist in `focusGardenState`. Lists acceptance checks." | More testable and aligned to rules; possible maintainability issues (large functions, date logic bugs around midnight/timezones) — needs review against actual `app.js`. |
| 5. Excellent, review-oriented | "Plan: locate render/toggle functions in `app.js`, add backward-compatible streak calculation helper, update render and styles. Changes shown per file; assumptions noted (local date, legacy records without history); manual verification steps listed. States it will not invent files/deps." | Best fit and transparency; **still requires verification** (helper correctness, edge cases, UI placement in real markup, and that existing behavior remains intact). |

### Side-by-side comparison (correctness, maintainability, fit)

| Dimension | Prompt 1 | Prompt 2 | Prompt 3 | Prompt 4 | Prompt 5 |
|---|---|---|---|---|---|
| **Correctness** (matches requested behavior/spec) | Very low — likely wrong feature behavior or stack | Low — captures "streak" but likely wrong calculation/rules | Medium — closer, but key rules can be guessed | Medium–high — rules stated and testable, still unverified | High potential — explicit rules + checks, but not guaranteed |
| **Maintainability** (readable, consistent, minimal duplication) | Unknown/poor — generic snippet | Risky — ad-hoc state changes | Improving — may follow constraints but structure varies | Better if scoped, but can still be messy | Best guided — asks for small functions, no duplication, compatibility |
| **Fit with codebase** (stack, files, patterns, storage) | Very poor — likely mismatched | Poor — guesses project shape | Good direction — names files/stack/storage | Good — grounded in spec and patterns | Strongest — explicit fit instructions and "do not invent" |

**Key lesson:** each added detail (context, constraints, definitions, acceptance criteria, review format) reduces ambiguity and usually improves likely fit — but **evidence from review/testing** is what determines whether the result is actually correct and safe to keep.

---

## 5. Simple scoring rubric with evidence-based notes

Use this rubric to score **each prompt's likely/sample output** on paper. Give a score from **0–2** per dimension (0 = missing/wrong, 1 = partial/unclear, 2 = meets with evidence). Total: **/6**.

| Dimension (score 0–2) | What "good" looks like | Evidence to cite (not vibes) |
|---|---|---|
| **Correctness** | Implements the stated streak rule, zero-state, and acceptance criteria | Points to the rule in text/code: "uses consecutive days ending today"; shows `Start your streak`; lists/steps match acceptance checks |
| **Maintainability** | Clear structure, consistent naming, avoids duplication, small focused changes | Mentions/uses helpers, matches existing style, keeps logic in one place, avoids copy-paste blocks |
| **Fit with codebase** | Uses correct stack/files/patterns/storage and respects constraints | Names `app.js`/`styles.css`/`index.html`, `focusGardenState`, `.card`, no libraries, compatible data |

### Evidence-based notes (example format)

When you score, write *why* with evidence:

- **Correctness (1/2):** "Sample computes streak by incrementing on toggle, not consecutive days ending today (see Prompt 2 summary) — rule mismatch."
- **Fit (2/2):** "Prompt 3 sample explicitly targets `app.js`, `focusGardenState`, `.card`, and no libraries."
- **Maintainability (1/2):** "Prompt 5 asks for small helpers/backward compatibility, but actual code must be checked for duplication." 

Avoid notes like "looks good" without pointing to a rule, file, behavior, or acceptance check.

---

## 6. Safeguards: stay in control

- **Protect sensitive data:** do not paste secrets, passwords, API keys, tokens, personal data, or private source into prompts. Use placeholders and the minimum necessary context.
- **Check against the spec and actual project:** compare output to your Week 4 Spec Pack requirements and to the real files/behavior in your codebase (names, storage, UI, edge cases).
- **Retain learner review/control:** you decide what to accept, edit, or reject. Run your own checks, read diffs, and test. An excellent prompt improves guidance; it does not transfer responsibility.

---

## Key terms

| Term | Meaning |
|---|---|
| **Prompt Gauntlet** | A practice exercise where you prompt the same task multiple ways (e.g., vague to excellent) and compare results side by side. |
| **Prompt quality** | How clearly and completely a prompt communicates goal, context, constraints, and success criteria. |
| **Correctness** | Whether the output meets the requested behavior and spec rules. |
| **Maintainability** | How easy the result is to read, change, and keep consistent over time. |
| **Fit with the codebase** | How well the result matches the project's stack, files, patterns, naming, and constraints. |
| **Acceptance criteria** | Specific, testable conditions that define when the work is done. |
| **Evidence-based notes** | Observations that cite concrete proof (rules, files, behaviors, checks) rather than vague impressions. |
| **Scoring rubric** | A simple scale and criteria used to evaluate outputs consistently. |

---

## Practice / Exercise (≈35 min): Run your own Prompt Gauntlet

**Goal:** compare the same feature prompted five ways, score likely/sample outputs with evidence, and decide what you would verify before accepting any result. This can be done entirely on paper or using the provided sample outputs in this lesson — **no AI service, account, network call, or dependency required**.

### Materials
- This lesson (feature context, five prompts, sample outputs, and rubric)
- Your notes (and, if available, your Week 4 Spec Pack for Focus Garden to cross-check requirements)
- Optional: a blank copy of the comparison template below

### Step 1: Anchor the feature and spec (5 min)
1. Write the one-sentence feature: "Add a daily streak badge to each habit card in Focus Garden."
2. Copy three facts from the context/spec you must not violate (for example: plain HTML/CSS/JS; `focusGardenState` in `localStorage`; no libraries). 
3. Note one safety rule you will follow (no secrets/sensitive data in prompts).

**Completion check:** you have one feature statement, three project/spec facts, and one safety rule written down.

### Step 2: Compare the five prompts (10 min)
1. Read Prompts 1–5 and, for each, underline or list one thing it adds compared to the previous prompt (goal, context, constraint, definition, acceptance, review format).
2. For Prompts 1 and 5, write one sentence predicting how that difference changes likely output (be specific: stack, storage, rule, or verification).

**Completion check:** you identified at least one added detail per step in the progression and wrote two specific predictions (Prompt 1 vs Prompt 5).

### Step 3: Score the sample outputs with evidence (12 min)
1. Using the rubric in Section 5, score each of the five sample outputs for **correctness**, **maintainability**, and **fit with the codebase** (0–2 each).
2. For every score, add an evidence-based note citing the sample text, a stated rule, a file/pattern, or an acceptance check.
3. Total each row (/6) and circle which prompt produced the strongest *candidate* — then write: "Still needs verification because…" (name at least one thing to check in the spec/actual project).

**Completion check:** all five samples have numeric scores, each score has evidence, and you recorded one verification reminder for the strongest candidate.

### Step 4: Decide what you would do next (8 min)
1. Pick the prompt level you would actually use as a starting point for this feature and explain why in 2–3 sentences (include tradeoffs).
2. List three checks you would perform against the spec/actual project before accepting changes (examples: streak rule on missed days, reload persistence, no console errors, matches `.card` styling).
3. Write one way you would revise Prompt 4 or 5 to be clearer **without** adding secrets or private data.

**Completion check:** you selected a starting prompt with reasoning, listed three concrete verification checks, and wrote one safe prompt revision.

### Observable completion criteria (summary)
- [ ] I used one coherent feature/context (Focus Garden daily streak badge) throughout.
- [ ] I compared all five prompt levels and identified how added details change likely output.
- [ ] I scored all five sample outputs with the rubric and wrote evidence-based notes for each score.
- [ ] I stated that even the strongest prompt is not guaranteed correct and named verification steps against the spec/actual project.
- [ ] I followed safeguards: no secrets/sensitive data, and I kept learner review/control.

---

## Quiz (answers at the bottom)

1. What is the purpose of running a "Prompt Gauntlet" on the same feature?
2. Name two details added in stronger prompts (Prompts 3–5) that can improve likely fit with the codebase.
3. What is the difference between **correctness** and **fit with the codebase** in the scoring rubric?
4. Why is an "excellent" prompt not magic and not guaranteed correct?
5. Give two safeguards you must follow when prompting and reviewing AI output in this lesson.

<details>
<summary>Answers</summary>

1. To compare how different prompt qualities affect likely results for the same feature, so you can judge outputs (correctness, maintainability, fit) with evidence instead of assuming a "perfect prompt" exists.
2. Examples: naming the stack/files and storage (e.g., `index.html`, `styles.css`, `app.js`, `focusGardenState`), stating constraints (no libraries, follow `.card`/existing style), defining rules and zero-state behavior, giving acceptance criteria, asking for assumptions/verification steps, and requiring compatibility with existing code. (Any two correct details earn credit.)
3. **Correctness** is whether the output meets the requested behavior/spec rules (e.g., streak definition, updates, persistence). **Fit with the codebase** is whether it matches the project's stack, files, patterns, naming, storage, and constraints.
4. More detail reduces ambiguity but the model can still misunderstand context, make logic/edge-case mistakes, or produce unmaintainable code. Outputs must be checked against the spec and the actual project; the learner remains responsible for review and control.
5. Examples: do not share secrets/passwords/API keys/tokens/personal or private data; check outputs against the spec and actual project; retain learner review/control and test before accepting changes. (Any two correct safeguards earn credit.)

</details>

---

## Notes / comparison template

```text
Feature (same for all prompts):
Project/context (Week 4 Spec Pack trace):
Safeguards I will follow:

Prompt progression notes (what each level adds):
- Prompt 1:
- Prompt 2:
- Prompt 3:
- Prompt 4:
- Prompt 5:

Scoring (0–2 each: Correctness, Maintainability, Fit) + evidence:
| Prompt | C | M | F | Total /6 | Evidence-based notes |
|---|---:|---:|---:|---:|---|
| 1. Vague/lazy |   |   |   |   |  |
| 2. Basic goal |   |   |   |   |  |
| 3. + Context/constraints |   |   |   |   |  |
| 4. + Spec/acceptance |   |   |   |   |  |
| 5. Excellent/review-oriented |   |   |   |   |  |

Strongest candidate and why (evidence):
Still needs verification because:

Checks I will run against spec/actual project:
1.
2.
3.

One safe prompt revision I would make:
```

---

## Tomorrow (Day 5 preview)

**Personal prompt library and project rules file:** you will collect your best-performing prompt patterns into a reusable personal prompt library and draft a project rules file (constraints, conventions, and review checks) so future prompts start with the right context — while you keep verifying results and staying in control. This supports the Week 5 milestone of building habits for consistent, high-quality AI collaboration.