# Prototype visual comparison

## Status

Pending. The extracted base stylesheet is verified against the canonical
prototype source, but production views have not yet been compared at matching
viewport sizes. Do not claim screen parity from stylesheet extraction alone.

For each implemented screen, compare the prototype and app at 1280x800 and
1024x640 with the same viewport, zoom, and state. Record DOM/class and computed
style differences, screenshots without real credentials, and any remaining
mismatches. Keep comparisons limited to the screen in the active task.

## Intentional differences

These are constraints from the product task, not observed parity results:

- Use the native Windows title bar; do not reproduce fake window controls.
- Show real application state and service data, never prototype sample values.
- Do not render prototype pager controls, screen counts, captions, or
  “Prototype build” labels.
- Keep unavailable controls visibly disabled and label them “Coming later”.
- Preserve real app behavior and platform-appropriate layout while matching
  the prototype's structure and styling.

The proposed Light palette has not been approved and must not be substituted
for the selected prototype's palette.
