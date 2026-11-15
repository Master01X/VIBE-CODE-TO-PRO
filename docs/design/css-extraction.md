# Prototype CSS extraction

`reference/learn-to-vibe-code-prototype.html` is the canonical visual source.
Run `node scripts/extract-prototype-main-css.mjs --check` to verify that
`apps/desktop/renderer/prototype.css` is byte-for-byte identical to its single
static `<style>` block. Use `--write` only when intentionally refreshing the
generated file from that source.

The renderer imports `prototype.css` before `app.css`. The former is the
unaltered prototype base; the latter remains the app-specific layer for the
working M0 Settings, Tutor, and Scorer surfaces. Existing app styles may
therefore override prototype rules until their screens are brought into parity.
Do not add look-alike replacements or edit the extracted file directly.

UI-07a extracts the lesson-player `CSSTXT` under `.lesson-player` without
changing declarations. UI-07b maps prototype inline styles to generated classes
and records their source locations in `inline-style-map.json`. Dynamic progress
widths and score-result states remain data-driven.

Visual parity has not yet been measured; these steps only establish and verify
the source styles.
