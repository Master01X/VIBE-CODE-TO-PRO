# Bonus courses: proposed topic list (for owner approval)

Status: **draft, waiting for the owner.** Nothing below is written yet. Tick the lessons you want
(`[x]`), cross out or note changes, and only ticked lessons will be built.

## What every bonus lesson will be

- **The same as a main-course lesson.** It opens in the Lesson workspace with the full lesson
  text (what you'll learn, key terms defined before use, teaching sections, a worked example), a
  practice task, a quiz, and a notes template. The Tutor works on it, and the Scorer marks the
  practice out of 100.
- **A bonus, not a requirement.** Bonus lessons do not count toward the 22 weeks, the weekly
  tests or any unlock in the main course.
- **No lesson-by-lesson locks.** A bonus lesson opens once the main-course lesson that teaches its
  basics is reached (named per lesson below).
- **Worth having.** Each one teaches something the main course only touches on, with a hands-on
  result the learner keeps. The existing HTML/CSS reference pages and the 15 field tips stay, as
  resources linked from inside the lessons.

## Bonus 1 · HTML & CSS you can direct (3 units, 11 lessons)

Builds on _Week 2 · HTML, CSS, and JavaScript as Structure, Style, and Behavior_ and
_Week 7 · Responsive Layouts, Accessibility Basics, and a Small Design System_. Goal: the learner
can read what an AI produced, see what's wrong, and tell the AI exactly what to change.

### Unit 1 · Structure the page (HTML)

Opens when _HTML, CSS, and JavaScript as Structure, Style, and Behavior_ is reached.

- [ ] **Lesson 1 · The page skeleton.** `header`, `nav`, `main`, `section`, `footer`: why
      structure matters to screen readers, search and the AI's next edit. _Practice:_ turn a
      "div soup" page into a semantic skeleton.
- [ ] **Lesson 2 · Text, links and images done right.** Heading order, lists, link text that
      says where it goes, alt text that describes. _Practice:_ fix ten problems in a short page.
- [ ] **Lesson 3 · Forms that work.** Labels, input types, required fields, helpful error
      messages. _Practice:_ rebuild a sign-up form so every field is labelled and checkable.
- [ ] **Lesson 4 · Reviewing AI-made HTML.** A checklist for spotting broken nesting, missing
      labels and fake buttons. _Practice:_ review an AI-generated page and file a fix list.

### Unit 2 · Style and layout (CSS)

Opens when _Responsive Layouts, Accessibility Basics, and a Small Design System_ is reached.

- [ ] **Lesson 5 · The box model and spacing.** Margin, padding, border, and why things don't
      line up. A spacing scale. _Practice:_ even out the spacing on a cluttered card.
- [ ] **Lesson 6 · Flexbox for rows and alignment.** Toolbars, button rows, centring.
      _Practice:_ build a header bar that wraps cleanly.
- [ ] **Lesson 7 · Grid for layouts and card grids.** Columns that fit, equal-size cards, no
      holes. _Practice:_ build a square card grid (like this app's course map).
- [ ] **Lesson 8 · Type, colour and contrast.** Readable sizes, line length, contrast that
      passes, colours as named variables. _Practice:_ make a page readable and themeable.
- [ ] **Lesson 9 · Responsive by default.** Fluid widths, breakpoints, checking at three sizes.
      _Practice:_ make a layout work on phone, laptop and wide screen.

### Unit 3 · Directing a styling AI

Opens when _The Anatomy of an Excellent Prompt_ is reached.

- [ ] **Lesson 10 · Point at the exact target.** Describe the visible outcome, name the element,
      use DevTools to find selectors and sizes, set boundaries ("change only this"). _Practice:_
      turn three vague styling requests into precise ones.
- [ ] **Lesson 11 · Fix a broken layout, then hand it over.** Diagnose in DevTools, write a
      styling brief with a definition of done, and check the AI's result against it. _Practice
      (capstone):_ fix a broken page end to end; the brief and the checks are scored.

## Bonus 2 · Field habits of working vibe coders (3 units, 8 lessons)

Turns the 15 field tips into lessons, two related tips per lesson, each practised on the
learner's own project. Each lesson opens when the main-course lesson named below is reached (the
same lessons that teach those tips today).

### Unit 1 · Plan before you prompt

- [ ] **Lesson 1 · Define "done" and build the smallest useful slice.** Tips: _Define "done"
      before coding_, _Build the smallest useful slice_. Opens with _From Idea to a Testable First
      Spec_. _Practice:_ write done-checks and cut a feature to its first slice.
- [ ] **Lesson 2 · Focused context and a prompt notepad.** Tips: _Give the AI focused context_,
      _Keep a prompt notepad_. Opens with _Building a Personal Reusable Prompt Library_.
      _Practice:_ trim a bloated prompt and start a notepad of what worked.

### Unit 2 · Work in safe steps

- [ ] **Lesson 3 · Read every diff, keep commits cohesive.** Opens with _Commits and Branches
      for Safe Experiments_. _Practice:_ review a messy AI change and split it into clean commits.
- [ ] **Lesson 4 · Checkpoint first, then verify the user path.** Opens with _Fresh Sessions,
      Handoff Notes, and Test-First Safety Nets_. _Practice:_ checkpoint, make a risky change, walk
      the user path, and roll back if it breaks.
- [ ] **Lesson 5 · One thing at a time; stop when scope drifts.** Opens with _Keep Changes Small,
      Consistent, and Testable_. _Practice:_ spot scope drift in a session log and restart it small.

### Unit 3 · Fix and protect

- [ ] **Lesson 6 · Reproduce before fixing; ask for diagnosis, not guesses.** Opens with _Find
      the Root Cause Before Fixing the Symptom_. _Practice:_ write a reproduction and a diagnosis
      prompt for a real bug.
- [ ] **Lesson 7 · Secrets out of code; migrations are data operations.** Opens with _Secrets
      Management and Dependency Safety_. _Practice:_ audit a project for secrets and plan a safe
      migration with a backup and a way back.
- [ ] **Lesson 8 · Retire dead builds deliberately.** Opens with _The Rescue Mission_.
      _Practice (capstone):_ run a cleanup on your own project with evidence for every removal.

## What building this needs (for the owner's awareness)

- **Content:** one lesson file per ticked lesson, in the existing lesson format, plus its
  scoring rubric. About 19 lessons if everything is ticked.
- **App changes:** bonus lessons get their own place in the lesson catalogue, open in the Lesson
  workspace and use the Scorer like main lessons, but are kept out of week counts, weekly tests
  and main-course unlocks. The bonus cards on the course map list them, as they do now.
- **Order of work:** after approval, one unit at a time. Each unit is written, checked and shown
  to you before the next.
