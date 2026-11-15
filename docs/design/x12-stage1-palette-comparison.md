# X-12 Stage 1 command palette comparison

**Status: not passed. Do not merge the command-palette slice on this evidence.**

Compared the canonical prototype palette with the production palette on
`feat/X-12a-command-palette` at 1280x800 and 1024x640. Production used an
isolated key-free Electron profile; no env file or keys were loaded. Tutor and
Scorer show “Not checked,” key fields remain empty, and usage is zero. The
screens behind the modal are different states, so this report compares the
palette component rather than their page content. The Settings/frame captures
and their per-element report are in
[the Settings comparison in PR #167](https://github.com/Master01X/VIBE-CODE-TO-PRO/blob/4320ff9b1a0a9ddd45dffa08153dbd3383e06035/docs/design/x12-stage1-settings-comparison.md).

## DOM and computed styles

The palette overlay and dialog now use the prototype structure and class names:
`#pal`, `.palbox`, `#palIn`, `#palList`, `.pg`, `.pi`, `.ft`, and `.kb`.
At both viewports the palette box, search field, list viewport, and option-row
height match. At 1280x800 both boxes measure 640x530.8px; at 1024x640 both
measure 640x442.8px. The search field is 638x49.3px at both sizes, and the
unbadged option row is 34.8px tall. The complete per-element DOM, class, box,
and computed-style comparison is in
[palette-dom-style-diff.csv.gz](visual-evidence/x12-stage1/palette-dom-style-diff.csv.gz).

At both sizes, the modal subtree contains 70 prototype nodes and 103 production
nodes, with 38 paired signatures and 97 unmatched nodes across both trees. The
prototype has 28 options; production has 31. Production retains three
additional active app navigation routes (`Workspace`, `Course`, and `Tools`)
and marks unfinished prototype screens/actions “Coming later.” Among paired
nodes, only width differs (36 elements, by 12px) because the production list
exposes its styled scrollbar while the prototype comparison browser hides
scrollbars. This affects the scroll viewport, not the palette box or active
option height.

## Observed differences

- The palette geometry, dialog surface, input, option height, and keyboard
  footer match at both sizes.
- The production list has three extra active routes beyond the prototype's
  screen list; route mapping and labels still need review before parity passes.
- Production labels unfinished screens/actions as “Coming later,” as required.
- The prototype background contains sample state; production uses an empty,
  key-free profile. Those background-state differences are intentional.

## Screenshots

![Command palette comparison at 1280x800](visual-evidence/x12-stage1/palette-1280x800.png)

![Command palette comparison at 1024x640](visual-evidence/x12-stage1/palette-1024x640.png)
