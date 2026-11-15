# UI-05: Prototype view extractor

Extract deterministic React TSX scaffolds from the 22 canonical prototype sections and document their component/route mapping.

**Scope:** script/tests, view map, brief, and board/handoff. **Excluded:** production UI, CSS regeneration, contracts, product behavior, lessons, network, and credentials. Scaffolds are not production UI; use the existing extracted CSS and inline-style map.

**Accept:** 22 IDs/order; valid JSX preserving nesting/classes/React attributes; remove transient `hidden`/handlers; mark data/events/samples as slots; deterministic mapping; prototype stays read-only.

**Checks:** focused Vitest, Prettier on the script/tests, and CLI `--check`.
