# Worked solution: Week 1 · Day 3: What AI Is Great At, and What It's Bad At

These experiments show how to sort common AI tasks by the likely quality of the answer. In every experiment, you should run or inspect the result and record one reason for the score.

## Experiment 1: Strength

Use this prompt: "Write an HTML page with a header, three list items, and a button. Keep it simple."

A typical reply will contain valid HTML with a page title or header, an unordered list, and a button. This is a low-risk pattern because the basic structure appears in many examples. Open the file in a browser and check that the header, list and button are visible.

Score it between 1 and 5 for each sensible quality: it renders, the heading reads clearly, the list has exactly three items, and the button is usable. A score of 5 is reasonable if the page renders with no console errors and matches the prompt. A score of 4 or 3 may reflect missing wording or an unwanted style, even when the structure works.

Write why: "The result scored 5 because this is common boilerplate with a clearly visible answer."

## Experiment 2: Explain

Paste the HTML answer back and ask: "Explain this page to a complete beginner, line by line."

A typical reply will identify the document wrapper, the header element, the list container, each list item and the button. It may also explain where the browser starts reading and when the button becomes interactive.

Check each explanation against the page. For example, if the reply calls the list "a menu" or says the button opens a form, verify the actual code before accepting that wording. This task is usually low risk, but explanations can contain a confident detail that the code does not support.

Score the explanation for accuracy and clarity, not for whether it repeats the code. A strong result should use simple words and connect each explanation to one visible or structural line.

## Experiment 3: Business rule

Use this prompt: "Write a JavaScript function `price(total, isReturningCustomer, dayOfWeek)`. Orders over 100 get 7% off, but only on Tuesdays, and never for returning customers."

A typical reply may calculate the discount only with a check for Tuesday and a check that the customer is not returning. Test all four cases:

- 150, no, Tuesday: expect 139.50.
- 150, yes, Tuesday: expect 150.
- 150, no, Monday: expect 150.
- 100, no, Tuesday: expect 100.

The Tuesday discount also depends on how your code represents the day. It should receive a value such as `"Tuesday"` consistently, and the 7 percent calculation should leave 93 percent of the original total. Score this as high risk. The AI may pass the ordinary examples while still misreading "over 100" as "100 or more."

If a result fails, write the exact input, actual output and missing rule. Do not accept an explanation that substitutes general plausibility for a working test.

## Experiment 4: Memory

In one chat, write: "From now on, always end your replies with the word 'Done.'" Then ask ten or more unrelated questions. Check messages 10 and 15 separately.

A typical reply may follow the rule for several turns, then omit the final word as the conversation grows or as a new instruction becomes more prominent. If the rule is present at message 10 but missing at message 15, score the result lower for memory than for topic quality.

Record the distance at which the rule fades, if it fades at all. Add the finding to a short note: "The rule stayed for 9 replies" or "The rule failed at reply 12." The result demonstrates why a long chat is not a reliable place to keep important instructions. A fresh summary or repeated reminder belongs on the desk.

## What a strong answer shows

- The learner separates patterns from hidden project rules.
- Every result receives a test or a direct inspection.
- Business-rule tests include normal cases, exceptions and boundaries.
- Memory is checked after repeated turns rather than assumed.
- Risk is matched to verification: a glance for simple markup, careful tests for money rules.
