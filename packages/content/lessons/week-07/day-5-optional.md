# Week 7 · Optional: Verify Accessibility in AI-Generated UI

**Study time:** ~1.25 hours | **Reading:** ~25 min | **Practice:** ~45 min | **Quiz + review:** ~15 min

## What you'll learn today
- Check a screen with a keyboard instead of relying only on a mouse.
- Review labels, focus order, and status messages in a generated interface.
- Record accessibility findings as observable issues with a practical fix.

## 1. Begin with a keyboard pass

Move through the screen using the keyboard. Check that every action can be reached, that focus is visible, and that the order follows the page. Try opening and closing menus without a mouse.

If focus disappears or jumps unexpectedly, note the action that caused it. A clear reproduction is more useful than "the page feels hard to use."

## 2. Check names and meaning

Controls should have labels that explain their purpose. Headings should describe the content that follows, and status changes should be understandable without relying only on color.

Read the interface with a screen reader when one is available. Check that buttons, inputs, and error messages have meaningful names and that important updates are announced. A manual review complements automated checks; neither one alone proves everything is accessible.

## 3. Turn findings into a focused fix

Record the screen, action, expected result, observed result, and impact. Prioritize barriers that prevent a person from completing the main task. Recheck the same path after the fix and make sure the keyboard or screen-reader experience improved without breaking mouse use.

## Worked example

A fictional checkout form marks a missing postal code with a red border only. A keyboard user reaches the field, but the error is not announced. Record the missing label and feedback as separate observations. Add a clear text message connected to the field, then check the error with keyboard navigation and a screen reader.

## Key terms (add to your notes)
- **Focus:** the control that currently receives keyboard input.
- **Focus order:** the sequence in which controls receive focus.
- **Accessible name:** the text a person or assistive technology uses to identify a control.
- **Status message:** feedback that reports a result or change.

## Practice (≈45 min)

1. **Keyboard path (10 min):** Write a step-by-step keyboard path through a fictional form.
2. **Label check (10 min):** List the visible label and accessible name for three controls.
3. **Finding report (15 min):** Describe one barrier with the action, expected result, observed result, and impact.
4. **Retest (10 min):** Define a before-and-after check for keyboard use, assistive feedback, and mouse use.

## You are done when
- [ ] The keyboard path reaches every main action in a logical order.
- [ ] The control names explain their purpose.
- [ ] The finding report includes steps and user impact.
- [ ] The retest checks both the fix and nearby interaction paths.

## Quiz (answers at the bottom)
1. Why is color alone not enough to communicate an error?
2. What should a useful accessibility finding include?
3. Why retest mouse behavior after a keyboard-focused fix?

### Answers
1. Some people may not perceive the color difference, and it does not explain the error.
2. The action, expected result, observed result, and user impact.
3. A change to focus or feedback should not break other ways of using the screen.

## Your notes template
- Screen and task:
- Keyboard path:
- Control name checks:
- Finding and impact:
- Retest evidence:

**Tomorrow:** Continue with the next regular lesson and apply the same task-focused review.
