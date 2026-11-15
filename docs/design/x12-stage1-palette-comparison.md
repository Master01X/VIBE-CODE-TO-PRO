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

The production list now has the prototype's 28 screen/action labels in the same
order. It uses the prototype structure and classes for `#pal`, `.palbox`,
`#palIn`, `#palList`, `.pg`, `.pi`, `.ft`, and `.kb`, with no prototype-only
nodes. Both trees have 70 paired nodes; production has 24 additional
“Coming later” badges for unavailable entries. At both viewports the overlay,
dialog, search field, and list viewport match: the dialog is 640x530.8px at
1280x800 and 640x442.8px at 1024x640; the search field is 638x49.3px.

The production list retains a 12px scrollbar gutter, so its option rows are
610px wide versus 622px in the prototype at both sizes. Each of the 24 disabled
rows is 3.09px taller because it includes the required “Coming later” label.
Those disabled-state differences are intentional; the scrollbar-width mismatch
is not, so the comparison remains **not passed**. The complete per-element DOM,
class, box, and computed-style comparison is in
[palette-dom-style-diff.csv.gz](visual-evidence/x12-stage1/palette-dom-style-diff.csv.gz).

## Observed differences

- Labels, order, dialog geometry, input, and footer match at both sizes.
- Unbuilt screens and actions are disabled and labeled “Coming later”; working
  navigation actions remain available.
- The prototype background contains sample state; production uses empty,
  key-free Settings data and shows “Not checked.” Those state differences are
  intentional.
- The scrollbar gutter remains the only identified non-intentional visual
  mismatch; do not merge on this evidence.

## Screenshots

![Command palette comparison at 1280x800](visual-evidence/x12-stage1/palette-1280x800.png)

![Command palette comparison at 1024x640](visual-evidence/x12-stage1/palette-1024x640.png)
