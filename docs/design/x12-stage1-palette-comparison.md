# X-12 Stage 1 command palette comparison

**Status: passed for the command-palette component.**

Compared the canonical prototype palette with the production palette on
`feat/X-12a-command-palette` at 1280x800 and 1024x640. Both sides were rendered
in the same Electron/Chromium runtime at the same viewport and zoom. This
avoids a false scrollbar-width mismatch from an earlier headless-Chrome
prototype capture. Production used an isolated key-free profile; no env file
or keys were loaded. Tutor and Scorer show “Not checked,” key fields remain
empty, and usage is zero. The screens behind the modal are different states,
so this report compares the palette component rather than their page content.
The Settings/frame captures and their per-element report are in
[the Settings comparison in PR #167](https://github.com/Master01X/VIBE-CODE-TO-PRO/blob/4320ff9b1a0a9ddd45dffa08153dbd3383e06035/docs/design/x12-stage1-settings-comparison.md).

## DOM and computed styles

The production list has the prototype's 28 screen/action labels in the same
order. It uses the prototype structure and classes for `#pal`, `.palbox`,
`#palIn`, `#palList`, `.pg`, `.pi`, `.ft`, and `.kb`. The prototype has 70
nodes; production pairs all 70 and adds only 24 “Coming later” badges for
unavailable entries. At both viewports the dialog, search field, and list
viewport match: the dialog is 640x530.8px at 1280x800 and 640x442.8px at
1024x640; the input is 638x49.3px. The list client width is 626px on both
sides, including the same 12px scrollbar gutter.

All remaining differences are consequences of the required disabled state:
24 rows gain the “Coming later” badge, the disabled option opacity is 0.55,
each row is 3.09px taller, and its label has 93px less available width. These
are intentional differences; there are no unmatched prototype nodes or other
identified palette mismatches. The complete per-element DOM, class, box, and
computed-style comparison is in
[palette-dom-style-diff.csv.gz](visual-evidence/x12-stage1/palette-dom-style-diff.csv.gz).

## Observed differences

- Labels, order, dialog geometry, input, scrollbar gutter, and footer match at
  both sizes.
- Unbuilt screens and actions are disabled and labeled “Coming later”; working
  navigation actions remain available.
- The prototype background contains sample state; production uses empty,
  key-free Settings data and shows “Not checked.” Those state differences are
  intentional.

## Screenshots

![Command palette comparison at 1280x800](visual-evidence/x12-stage1/palette-1280x800.png)

![Command palette comparison at 1024x640](visual-evidence/x12-stage1/palette-1024x640.png)
