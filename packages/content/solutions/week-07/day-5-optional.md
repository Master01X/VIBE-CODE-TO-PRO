# Worked solution: Week 7 · Optional: Verify Accessibility in AI-Generated UI

This practice asked you to check a generated interface with a keyboard: write the keyboard path through a form, compare visible labels with accessible names for three controls, report one barrier as an observation with its impact, and define a retest. It uses a fictional plant-stall checkout form and needs no tools beyond your own attention. Here is one good way to do it, and your own answer can differ.

## Step 1: Keyboard path

Start on the checkout page with the mouse untouched. Press Tab once. Focus lands on the header link "Plant stall home" and a blue ring is clearly visible around it. Press Tab again.

The second stop is the "Full name" field, and the ring surrounds the whole input rather than a thin line at its edge. A third Tab reaches "Delivery postcode". A fourth reaches the plant choice list, which is a select with three options. A fifth reaches the "Place order" button, and the ring is still visible against the pale background. Shift+Tab from here walks back through the same four stops in reverse, which shows the order is stable in both directions.

Type a name in the name field and a postcode in the postcode field, then press Enter while the button has focus. If the order is accepted, focus moves to the confirmation heading, "Your order is on its way", and the page does not silently stay put. If a field is empty, focus returns to the first field with a problem and its message is read out.

The form's "Help" menu is the last check. Tab to the Help button, press Enter to open it, read the two items with the arrow keys, then press Escape. The menu closes and focus returns to Help rather than jumping to the top of the page.

Five stops in visual order, visible focus at each, and no action reachable only by mouse. That is the path written down as evidence rather than as an impression.

## Step 2: Label check

Three controls, each with its visible label and the name assistive technology would announce.

The name field shows a visible label "Full name" above the box, and its accessible name is also "Full name". It is a real label tied to the input, not grey placeholder text that vanishes on typing. A screen reader announces "Full name, edit text".

The postcode field shows "Delivery postcode" and adds a hint below it: "Five characters, for example AB1 2CD". The accessible name stays "Delivery postcode", and the hint is connected to the field so it is read as guidance rather than left as decoration. Announced, that sounds like "Delivery postcode, edit text, five characters".

The submit control shows the words "Place order" on a green button. Its accessible name is "Place order", which matches what is printed. A button whose name is only "Submit", or worse an icon with no text, would leave a person guessing which order or which form.

One extra check worth doing while you are there: the error message for the postcode field should be connected to that field, so a person who tabs into it hears "Enter a delivery postcode" rather than finding out only after pressing the button.

## Step 3: Finding report

Screen and task: the fictional plant-stall checkout form, placing an order with a name, a postcode, a plant choice and the Place order button.

Action: leave the postcode empty and press Place order, then move back to the postcode field with Shift+Tab.

Expected result: a short text message explains what is wrong, the field is named as the one with the problem, and the message is available to a screen reader when the field receives focus.

Observed result: the field's border turns red and nothing else changes. No words appear, and moving back to the field announces only "Delivery postcode, edit text". The colour is the only signal, and it says nothing about what to do.

Impact: a person who cannot distinguish that red, or who is listening rather than looking, has no way to know the order failed or which field caused it. The order cannot be completed without guessing, and the same barrier repeats on every attempt.

Suggested fix: add the text "Enter a delivery postcode" directly below the field, connect it to the field so it is announced with the field's name, and move focus to the field after the failed submit. Keep the red border as a second signal, not the first.

## Step 4: Retest

Retest means running the same path again and recording what changed. Write it as before and after.

Keyboard: before, Tab reached the postcode field but nothing announced a problem. After, submitting with it empty moves focus to that field, the ring is visible, and the message is announced. Also confirm that the other four stops still come in the same order, and that Shift+Tab still walks back cleanly.

Assistive feedback: before, the field's name was read with no error. After, the name is followed by the message, and the confirmation heading is announced when an order succeeds. Turn the screen reader off and confirm the message is visible on screen too.

Mouse: click the button with an empty postcode, confirm the message appears below the field and the page does not jump, then click into the postcode field and watch the red border clear as soon as the field has valid content. A keyboard fix that breaks clicking is not a fix.

Record each result as one line: the action, the expected result, the observed result after the change, and the date. That is what makes a retest useful to someone else.

## What a strong answer shows

- A keyboard path in order, with every main action reachable and focus visible at each stop.
- Visible labels and accessible names compared for three controls, including one that is not a text input.
- A finding written as action, expected, observed and impact, not as a feeling about the page.
- A fix that adds meaning in words rather than relying on colour alone.
- A retest that covers the changed path and the nearby ones, including mouse use.
