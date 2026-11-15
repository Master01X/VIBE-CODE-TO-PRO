# UI-07a handoff

**Branch:** `feat/UI-07a-player-css`
**Pull request:** #161
**Scope:** Extract the prototype lesson-player `CSSTXT` into
`apps/desktop/renderer/prototype-player.css`, scoped to `.lesson-player`.

The source HTML remains unchanged. The extractor decodes the static string
without evaluating it and checks exact generated output. Import order is
`prototype.css`, player CSS, then app-specific `app.css`. This is source
extraction only; visual parity has not been measured. UI-07b handles inline
styles separately after this task merges.
