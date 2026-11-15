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

The lesson-player `CSSTXT` and prototype inline styles are separate extraction
work in UI-07. Visual parity has not yet been measured; this extraction only
establishes and verifies the source stylesheet.
