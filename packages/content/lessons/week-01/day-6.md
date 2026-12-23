# Week 1 · Day 6: Exercise: The Assumption Hunter

**Study time:** ~1.5 hrs  |  **Method:** ~25 min  |  **Exercise:** ~55 min  |  **Reflection:** ~10 min

## What you'll learn today
- How to find the hidden decisions inside any AI-built project
- A category checklist you can reuse on every future project
- How each assumption maps to a better prompt

---

## 1. Why hunt assumptions?

Every time you give the AI an incomplete request, it makes a decision for you and **doesn't tell you**. Each decision is an *assumption*. Individually they're small. Together they decide whether you got the product you wanted or a generic one.

Learning to *see* assumptions is the first step to *preventing* them, because you can't specify what you don't know you're choosing.

---

## 2. The method

Open your baseline app (the zero-context "build me an app"). Go through it **three ways**:

1. **As a user:** click everything. Note what exists, what's missing, how it looks and behaves.
2. **As a reader:** open the code. Look at file names, the database or storage, libraries, hard-coded values.
3. **As an interrogator:** ask the AI, *"List every assumption you made building this that I didn't specify."* Then compare its list with yours. It will miss some. (It can't always see its own guesses.)

---

## 3. The category checklist

Hunt in each of these areas. For each, ask: *did I choose this, or did the AI?*

| Category | What to look for |
|---|---|
| **Audience** | Who is this for? Age, skill, country, language |
| **Purpose** | What problem is it solving? Is that the right one? |
| **Features** | What's included? What's conspicuously missing? |
| **Look & feel** | Colors, fonts, layout, tone of writing, light/dark mode |
| **Devices** | Mobile or desktop first? Responsive? |
| **Data storage** | Where does data live? Memory, browser, file, database? Does it survive a refresh? |
| **Accounts** | Is there login? Who can see whose data? |
| **Tech stack** | Language, frameworks, libraries it chose |
| **Content** | Sample text, fake names, placeholder data |
| **Rules & logic** | How it calculates things, limits, defaults |
| **Errors** | What happens with bad or empty input? Network failure? |
| **Security & privacy** | Passwords, input checks, who can access what |
| **Locale** | Currency, time zone, date format, units |

---

## 4. Worked example

Imagine the AI built a "habit tracker" from the prompt *"build me a habit tracker."* Here's how an assumption hunt might look.

| # | What the AI assumed | Category | Was it right? | What I should have said |
|---|---|---|---|---|
| 1 | Users are individuals, not groups | Audience | Yes | (fine) |
| 2 | Habits are *daily* only | Rules | **No.** I want weekly habits too | "Habits can be daily or weekly" |
| 3 | Data stored in browser memory only, so it **vanishes on refresh** | Data storage | **No** | "Save to localStorage" |
| 4 | No login | Accounts | Fine for v1 | "No accounts in version 1" |
| 5 | Dark theme with neon green | Look & feel | No | "Light, minimal, one blue accent" |
| 6 | Desktop layout only | Devices | **No.** I'll use my phone | "Mobile-first" |
| 7 | Uses React plus a build tool | Tech stack | Overkill | "Plain HTML/CSS/JS, no frameworks" |
| 8 | Sample habits "Drink water", "Read" pre-filled | Content | Annoying | "Start with an empty list" |
| 9 | Streak resets if one day missed, no grace | Rules | Maybe harsh | "Allow one missed day per week" |
| 10 | Marking done twice in a day increases streak twice | Errors | **Bug** | "A habit can only be marked once per day" |
| 11 | English only, US date format | Locale | Mine is DD/MM/YYYY | "Use DD/MM/YYYY" |
| 12 | No confirmation when deleting a habit | Errors | Risky | "Ask to confirm before deleting" |

Notice three things:
- **#3 and #10 are real defects**, not preferences. They came from nobody deciding.
- Many "wrong" assumptions are fixed with **one short sentence** in a prompt.
- A dozen assumptions came from a **four-word prompt**.

---

## 4b. Turning assumptions into a better prompt

Group the fixes into one clear prompt:

> Build a habit tracker as a mobile-first single page in plain HTML, CSS and JavaScript, no frameworks. Light, minimal look with a single blue accent. Start with an empty list. Habits can be daily or weekly. A habit can be marked done only once per period. Show the streak, allowing one missed day per week. Ask for confirmation before deleting. Save to localStorage. Use DD/MM/YYYY dates. No accounts.

That is the lesson of the week in one paragraph.

---

## 5. The Exercise (≈55 min)

**Step 1 (25 min): Hunt.** Find **at least 10 assumptions** in your baseline app using the checklist. Fill in a table with the columns: *#, What the AI assumed, Category, Was it right for me?, What I should have told it.*

**Step 2 (10 min): Compare.** Ask the AI for its own list of assumptions. Which ones did *it* list that you missed? Which did you find that *it* missed?

**Step 3 (15 min): Rewrite.** Combine your "what I should have told it" column into one improved prompt (like the example above). Run it in a fresh chat.

**Step 4 (5 min): Compare results.** Put the new app beside the baseline. Count how many assumptions are now gone. **Save both.** You'll do this comparison again in Week 22.

### Use the Assumption Hunter

1. Open **Assumption Hunter** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of AI replies to vague requests.
2. Mark each choice nobody asked for and write the question that would have settled it. Then rewrite the request so the AI has nothing left to guess.

---

## 6. Reflection

Write 4 to 6 sentences:
- Which assumption would have caused the biggest problem if you hadn't noticed it?
- Which category did you notice least at first? Why?
- What is one sentence you'll *always* add to prompts from now on?

---

## Checklist
- [ ] 10+ assumptions in your table, each with a category
- [ ] AI's own assumption list compared with yours
- [ ] Improved prompt written and run in a fresh chat
- [ ] Baseline and improved versions both saved
- [ ] Reflection written

---

**Tomorrow:** The Week 1 review, then the Week 1 test. After that you write your manifesto.
