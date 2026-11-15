# Stage 1 Settings comparison

**Status: not passed. Do not merge the Settings slice on this evidence.**

Compared the sanitized prototype with the rebuilt production Settings screen at
matching 1280x800 and 1024x640 renderer viewports. No env file or keys were
loaded; both key fields are empty and both usage meters show zero. The footer
now uses the prototype's local-data copy; the application version is the real
app version.

The frame geometry is close at both sizes: the top bar is 46px, the rail is
48px, and the work area matches. At 1024x640, Settings navigation correctly
becomes a horizontal row.

## DOM and computed styles

Snapshots were aligned by visible element signature (tag, id, and class). At
each viewport there are 210 prototype and 224 production visible elements, 118
paired signatures, and 198 unmatched elements across both trees. Of the paired
elements, 98 have box differences. The matched computed-style properties that
differ at both sizes are width (75 elements), height (34), font weight (7),
color (6), border color (6), font size (4), line height (4), gap (2),
background color (2), overflow (1), and position (1). The matcher is
diagnostic, not proof of structural parity; wrapper and semantic tag
differences limit interpretation. Full per-element differences are in
[settings-dom-style-diff.csv.gz](visual-evidence/x12-stage1/settings-dom-style-diff.csv.gz).

| Viewport | Prototype / production visible nodes | Full-width content panel (prototype / production) | Models/Usage row height (prototype / production) |
| -------- | -----------------------------------: | ------------------------------------------------: | -----------------------------------------------: |
| 1280x800 |                            210 / 224 |                                       928 / 916px |                                237.67 / 252.63px |
| 1024x640 |                            210 / 224 |                                       912 / 900px |                                237.67 / 252.63px |

## Observed differences

- Production content is 12px narrower at both sizes, consistent with the
  production stage's reserved scrollbar gutter.
- The Models and Usage row is taller in production. The Usage panel has
  separate Tutor/Scorer caps and requests-per-minute controls, while the
  prototype has a single set of caps. These real settings do not match the
  prototype's structure or the intentional-differences list.
- Production has additional save-key actions, real per-role controls, and
  different wrappers/labels, resulting in unmatched visible elements.
- The top bar and rail geometry match, and the footer's local-data copy now
  matches. The production version is intentionally the app's own version.

## Screenshots

![Settings comparison at 1280x800](visual-evidence/x12-stage1/settings-1280x800.png)

![Settings comparison at 1024x640](visual-evidence/x12-stage1/settings-1024x640.png)

The original Settings slice plus the parity changes would total 1066 changed
lines, exceeding the 800-line cap. The parity work is therefore staged as a
follow-up PR targeting the Settings slice. This split is within the cap, but
unresolved visual differences still block merge.
