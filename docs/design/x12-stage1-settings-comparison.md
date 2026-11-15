# Stage 1 Settings comparison

**Status: not passed. Do not merge the Settings slice on this evidence.**

Compared the sanitized prototype and the latest local production Settings build at matching 1280x800 and 1024x640 renderer viewports. No env file or keys were loaded; both key fields are empty and both usage meters show zero.

The frame geometry is close at both sizes: the top bar is 46px, the rail is 48px, and the work area matches. At 1024x640, Settings navigation correctly becomes a horizontal row.

## DOM and computed styles

Snapshots were aligned by visible element signature (tag, id, and class). The full per-element differences, including unmatched visible elements, are in [settings-dom-style-diff.csv.gz](visual-evidence/x12-stage1/settings-dom-style-diff.csv.gz). This flat-snapshot matcher is a diagnostic aid, not proof of structural parity. At each viewport it found 119 matching element signatures and 219 unmatched visible elements across both trees. Among matched elements, the same computed style properties differed at both sizes: width (76 elements), height (35), font weight (7), color (6), border color (6), font size (4), line height (4), gap (2), background color (2), overflow (1), and position (1). Settings card nodes also differ in semantic tags and wrappers.

| Viewport | Prototype / production visible nodes | Main content bounds (prototype / production) | Models panel height (prototype / production) | Usage panel height (prototype / production) |
|---|---:|---|---:|---:|
| 1280x800 | 210 / 247 | 1232 / 1220px wide | 229 / 592px | 238 / 592px |
| 1024x640 | 210 / 247 | 976 / 964px wide | 229 / 592px | 238 / 592px |

## Observed differences

- Production content is 12px narrower at both sizes because its stage reserves a custom scrollbar gutter that the prototype capture does not.
- Production Models and Usage panels are substantially taller. The Models card adds per-model guidance; Usage adds separate Tutor/Scorer metrics and per-role caps. These are real values, but the structure and resulting layout do not match the prototype or the listed intentional differences.
- Card wrappers and several added labels/controls change the visible DOM and class inventory.
- Top bar and rail geometry match. Footer status copy differs (“Local desktop” versus the prototype's local-data label); only the application-version difference is explicitly intentional.

## Screenshots

![Settings comparison at 1280x800](visual-evidence/x12-stage1/settings-1280x800.png)

![Settings comparison at 1024x640](visual-evidence/x12-stage1/settings-1024x640.png)

The original Settings slice plus the local parity changes would total 1066 changed lines, exceeding the 800-line cap. The parity work is therefore staged as a follow-up PR targeting the Settings slice. This split is within the cap, but unresolved visual differences still block merge.
