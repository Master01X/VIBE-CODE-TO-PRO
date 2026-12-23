# Week 7 · Day 5: Async UI States — Loading, Empty, Error, and Recovery

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- Why things load, wait, and fail in everyday apps (and why **delays and failures are normal**)
- The four core async UI states: **pending/loading**, **success**, **empty**, and **error**
- How to show the right state at the right time without faking success
- How to **preserve user input** when a request fails (so people don't have to retype)
- How to give **specific recovery actions** (retry, edit input, try again later)
- How to map states to a simple flow for one fictional feature: **RecipeSnap** (a Week 12 project feature)
- A reusable **state-mapping template** you can use in any project
- Safety basics: privacy/scope, no real network, and observable practice you can do offline

---

## 1. Why things load, wait, and fail

When an app does something that isn't instant — like looking up recipes — it has to wait. The wait might come from the network, from processing, or from validation. Some requests succeed, some return nothing, some fail partway through.

A good UI treats waiting and failing as **expected outcomes**, not bugs to hide. Hiding them creates confusion ("Did it work?") and makes recovery harder. Being explicit builds trust: tell the user what's happening, show what you got (or didn't), and tell them what they can do next.

**Key mindset:** *Show the truth of the state. Don't fake success to cover a delay.*

---

## 2. The four states you must handle

For any asynchronous action (a search, a lookup, a "load more"), think in these four states. You don't need fancy libraries to reason about them — you just need to track which one you're in.

| State | When it happens | What to show | What to avoid |
|---|---|---|---|
| **pending / loading** | Request started, no result yet | A clear message like "Searching for recipes..." or a simple loading indicator. Keep the form/input visible if possible. | Showing old results as if they're new, or leaving a blank screen with no explanation. |
| **success** | Request finished and returned data | The results (e.g., recipe cards). Show a count if helpful ("3 recipes found"). | Treating "got nothing" as success without saying so. |
| **empty** | Request finished successfully but returned **zero** results | A plain explanation + a suggestion. e.g. "No recipes found for 'unicorn pasta'. Try a different ingredient or fewer words." | Showing an error style, or implying failure. Empty is a **valid success**. |
| **error** | Request failed (timeout, network issue, or validation failure) | A short, human explanation + **a specific recovery action**. e.g. "Couldn't load recipes. Check your connection and [Retry]." Preserve the user's search text. | Blaming the user vaguely, hiding the retry, or clearing their input on failure. |

> **Note:** "Empty" is different from "error". If the server says "here are zero items", that's a successful response — treat it as **empty**, not an error.

---

## 3. Worked state-flow example: RecipeSnap (Week 12 project feature)

For this lesson, imagine **RecipeSnap** — a simple, offline-first practice feature in the Week 12 project. A user types an ingredient (e.g., "chicken") into a search box and taps **Search** to find matching recipes.

Here's how states flow in order:

| Step | State | UI description (example) | Notes |
|---|---|---|---|
| 1 | **Idle** | Search box empty, "Search recipes by ingredient" hint shown. Button enabled. | No request in progress. |
| 2 | **Pending/Loading** | User clicks Search. Box **stays filled** with "chicken". Show "Searching for recipes..." Disable search button to avoid duplicate requests. | **Preserve input.** Don't clear the field. |
| 3a | **Success (with results)** | Show "3 recipes found" and three recipe cards (title, time). Button re-enabled. | Normal success path. |
| 3b | **Empty** | Show "No recipes found for 'chicken noodle boots'. Try a different ingredient or fewer words." Keep input as-is. Button re-enabled. Suggest alternatives. | Valid outcome — explain + suggest, no "Error" banner. |
| 3c | **Error** | Show "Couldn't load recipes. Network error." Keep input as-is ("chicken"). Show a **Retry** button (and maybe "Edit search"). Button re-enabled. | Be specific, give recovery actions, never delete user input. |

**Design rules demonstrated:** preserve user input on failure, distinguish empty vs error, give recovery actions, and never fake success while loading.

---

## 4. Practice (≈35 min) — do this offline, no network/services/accounts/dependencies

You can do all of this with pen and paper, or in a notes file. **No code, build, or deployment required.** Focus on observable behavior and decisions.

### Safety/scope rules
- **Offline only:** invent fake responses. Don't make real HTTP requests or add dependencies.
- **Privacy:** don't use real emails, passwords, API keys, or personal data. Use made-up names/ingredients.
- **Preserve input:** in every failure/empty case you plan for, the user's search text must remain.
- **No fake success:** loading state must be distinct from success/empty/error.

### Task

#### Step 1: State inventory (10 min)
For RecipeSnap search, list for each state (pending/loading, success, empty, error):
- [ ] **Trigger:** what causes this state?
- [ ] **What user sees:** exact short message (write it down)
- [ ] **Controls:** what remains enabled/disabled? (keep input enabled? button disabled while pending?)
- [ ] **Recovery:** what can the user do next? (only needed for error/empty as appropriate)

**Completion check:** you have all four states filled in with concrete messages (not "loading..." alone).

#### Step 2: Map a flow (10 min)
Trace three different scenarios for the same input `"mushrooms"`:
- [ ] **Scenario A — Success:** returns 2 recipes. Write the step order + messages.
- [ ] **Scenario B — Empty:** returns 0 recipes. Write the step order + messages + suggestion.
- [ ] **Scenario C — Error:** request fails. Write the step order + messages + **specific recovery action(s)** and confirm input preserved.

**Completion check:** in C, the input `"mushrooms"` is still visible after the error and there is at least one concrete action (e.g., Retry or Edit search).

#### Step 3: Review for bad patterns (8 min)
Spot and fix these intentionally bad examples in your notes:
- [ ] "Loading..." covers the screen, search box cleared → **Fix:** describe the correct behavior
- [ ] On error: "Something went wrong" with no button, input cleared → **Fix:** rewrite with specific action + preserved input
- [ ] Zero results show red "Error!" banner → **Fix:** say why it's **empty** not error and suggest alternatives

**Completion check:** for each, you wrote a corrected version following the rules above.

#### Step 4: Self-check (7 min)
- [ ] I can explain why empty ≠ error
- [ ] I never show success while pending
- [ ] I preserve user input on error/empty paths I designed
- [ ] Every error state I designed has a **specific recovery action**
- [ ] My messages are plain language (no internal stack traces)

**Observable completion criteria (done when all checked):** state inventory complete, three scenarios traced, three bad patterns corrected, self-check passed.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Asynchronous** | Something that takes time to finish (doesn't happen instantly), so the UI must show intermediate states. |
| **Pending / Loading** | State while waiting for an async operation to complete; no result yet. |
| **Success** | The operation completed and returned data (which may be zero items — see Empty). |
| **Empty state** | A successful response that returned **zero** results; needs explanation + suggestion, not an error. |
| **Error state** | The operation failed; needs a human explanation and **specific recovery actions**, while preserving user input when possible. |
| **Preserve user input** | Keep what the user typed/selected so they don't have to re-enter it after a failure. |
| **Recovery action** | A concrete next step the user can take (e.g., Retry, Edit search, Try different ingredients). |
| **Idle state** | No request in progress; ready for user input. |

---

## Quiz (answers in <details>)

1. What are the four core async UI states covered today?
2. What's the difference between an **empty** state and an **error** state?
3. Why should you **preserve user input** when a request fails? Give one reason.
4. When a search returns zero results, is that an error? How should the UI respond?
5. Give **two** specific recovery actions you could show on an error state (for RecipeSnap).
6. Why is it bad to clear the input field or fake success while loading?

<details>
<summary>Answers</summary>

1. **Pending/loading**, **success**, **empty**, and **error**.
2. **Empty** means the request succeeded but returned zero results. **Error** means the request failed (couldn't complete). They need different messages and treatments (suggestions vs recovery actions).
3. Preserving input saves the user time and frustration — they don't have to retype if something fails. It also respects their intent and makes recovery easier.
4. No, zero results is a **successful** response (empty state), not an error. Show a plain message explaining no matches were found and suggest alternatives (e.g., try different ingredients or fewer words).
5. Examples: **Retry** (try the same search again), or **Edit search** (go back to the input to change ingredients/terms). (Others are fine as long as they're specific.)
6. Clearing input forces the user to redo work; faking success misleads them about what's happening and makes debugging/confusion worse. Always show the true state and keep input visible when possible.

</details>

---

## Notes / state-mapping template

Copy and fill this in for any async feature you build:

```
Feature name: ___________
User action: ___________

States:
- Idle: _____________________________ (what's shown)
- Pending/Loading: ________________ (message + disabled controls)
- Success: _________________________ (how results shown)
- Empty: ___________________________ (message + suggestion)
- Error: ____________________________ (message + specific recovery actions; input preserved? Y/N)

Flow notes:
- Input preserved on failure? Y / N
- Avoid fake success? Y / N
- Empty vs error distinguished? Y / N

Test scenarios:
- Success: ___________
- Empty: ___________
- Error: ___________
```

**Tomorrow:** Organize the whole app: choose the main navigation, give every feature one home, and sort Settings into clear groups.

---

## Privacy / scope safety

- **Local-first practice:** no network, accounts, services, or dependencies required for today's practice.
- **Data safety:** use only made-up examples. Never paste real credentials, tokens, personal data, or private URLs.
- **Scope:** no code changes required for the exercise — reasoning and planning count. If you later implement this, only log/track non-sensitive data and follow your project's rules.

---

## Week 13 preview

Next week you'll move from **UI states** to **persisting and protecting data**. Building on today (knowing when something is loading, empty, or failed), Week 13 will cover **databases** (what to store and how to retrieve it), **auth** (who is allowed to do what), **storage** (keeping files/data in the right place), and **payments** (handling sensitive actions carefully). The same rule applies: treat delays and failures as normal, validate inputs, protect secrets, and always give users a clear path forward when something goes wrong.

**Tomorrow/Next:** Week 13 — Databases, Auth, Storage, and Payments.