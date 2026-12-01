# Worked solution: Week 2 · Day 6: Reading Code: Tracing What a File Does

This practice asked you to get a short snippet, explain it line by line, and mark what you are unsure about. This is one good way to do it, and your own answer can differ.

## Part A: Ask AI for a short snippet

A believable prompt is: "Create a short single-file example using plain HTML, CSS, and JavaScript, no frameworks. Include one button and one visible change on the page when the button is clicked. Keep the code under 80 lines and use clear names."

A typical reply is a page titled "Tip of the day". The HTML has a heading, a paragraph with id `tip-text` that starts with a first tip, a paragraph with id `tip-count` that says "Tips shown: 0", and a button with id `next-tip` labelled "Show another tip". The CSS gives the body a readable font and a light border around the tip area, and gives the button some padding. The script declares an array of three short tips, a number called `tipIndex` starting at 0, a function called `showNextTip` that moves the index forward and writes the new tip and the updated count into the two paragraphs, and one line that attaches `showNextTip` to the button's click event.

Two things to notice before you accept it. It is one clear interaction, which is exactly what you asked for. And the code is short enough to explain, which matters more than whether it is clever: a reply you cannot trace is not useful practice.

## Part B: Trace and explain every line

**Purpose:** the page shows one tip at a time and moves to the next tip when the button is clicked, while counting how many tips have been shown.

**Inputs, state, outputs:** the input is a click on the button. The state is the list of tips and the current position in that list, plus the count shown on screen. The outputs are the tip text, the count text, and the visual change when the paragraph updates.

Line by line, in plain words: the heading and the two paragraphs build the structure, and the two ids let the script find them. The button is the only control. The CSS sets the font and spacing and draws a light border, so it changes appearance only. In the script, the array holds the three tips as plain strings, and `tipIndex` remembers where the reader is. The function `showNextTip` first moves the index to the next position, then writes the tip at that position into the text paragraph, then writes the count. The last line connects the button to that function, so a click is what makes it run.

**Function and event path:** when the page loads, the array and the index are created, the elements are found, and the listener is attached. Nothing visible changes yet. On the first click, `showNextTip` runs, the index becomes 1, the second tip appears, and the count becomes 1. Each further click repeats the same path.

**Three remove-this-line checks:** remove the array and the function has no tips to show, so the text cannot change. Remove the line that sets the text paragraph's content and the index still moves but the reader sees the old tip, so the visible output is lost. Remove the listener line and the button is still there and still clickable, but nothing happens, because no event is connected to the function.

## Part C: Mark uncertain claims and verify

Two claims deserve a mark.

`[UNCERTAIN]` "After the third tip, the page probably starts again at the first one." The reason to doubt it is that the function moves the index forward, and it is not obvious from a quick read what happens when it passes the end of the array. Verification: click the button four times and watch the tip text, or read the line that calculates the index and look for a remainder or reset. A typical snippet uses a remainder so the tips loop, but you should check rather than assume.

`[UNCERTAIN]` "The counter counts clicks." It might count clicks, or it might show the position in the list, and those can differ if the index wraps around. Verification: note the starting text, click once, and compare. If the count matches the index, it is a position, not a running total.

`[VERIFIED]` "The CSS line cannot cause the click to work." This one I checked by reasoning about responsibility and by removing the style in my head: without it the page still updates, just more plainly, so the click behavior comes from JavaScript.

## What a strong answer shows

- The purpose is one or two plain sentences, not a description of every line.
- Inputs, state and outputs are each named with the place in the code where they appear.
- The line-by-line pass covers every block, including the CSS, without skipping the quiet lines.
- The event path says what happens on load and what happens on click, in order.
- Uncertain claims are specific, and each one has a verification step you could actually carry out.
