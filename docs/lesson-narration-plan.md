# Lesson narration plan — Michael

## Scope

This plan applies only to lesson reading: Michael's recorded voice on mobile and the lesson
reader on PC (including its system-voice fallback). It does not change tutor, chat, or other
spoken experiences. The PC reader and mobile recorder share the speech rules in
`packages/shared/src/lesson-speech.ts`; lesson text remains unchanged, and the screen remains
the source of exact formatting.

## Narration rules

### Prose, quotations, and asides

- Speak the words inside quotation marks; do not say “quote” or “unquote.” Let sentence
  punctuation provide the pause.
- Speak words inside square brackets, but not the bracket marks. For parenthetical text, insert a
  light spoken pause around the aside rather than reading the parentheses.
- Read a Markdown link's visible label, not its formatting. Speak a URL when the lesson includes
  the URL as text.

**Example:** `The message says, “Access denied.” Use [your project folder] (not Downloads).`

**Spoken:** “The message says, Access denied. Use your project folder, not Downloads.”

### Tables

- Read a table row by row, never as a stream of unlabeled cell values.
- For tables with three or more columns, say each non-empty cell as “Header: value.”
  This includes the first column, so listeners can keep every value tied to its header.
- For a leading `#` or `No.` column, say “Number 1,” “Number 2,” and so on; then label the other
  non-empty cells. Do not speak blank cells.
- Introduce multi-row tables with their row count and, when useful, the fields covered.
- Keep two-column glossaries concise: “Term: meaning.”

**Example:** A five-column row with `# | Tool | Category | Used for | Note` becomes:
“Number 1. Tool: Git. Category: version control. Used for: tracking changes. Note: distributed.”

### Lists

- **Numbered lists:** speak each item number (“Number 1,” “Number 2”) and keep the written order.
- **Unnumbered lists:** join only short, unambiguous labels into one natural phrase; otherwise say
  “First,” “Second,” and “And last” for longer lists. Introduce longer lists with their point
  count.
- Read checklist text but not checkbox marks. Read nested items after their parent item.

**Example:** `1. Open the project. 2. Run the app.` becomes “Number 1: Open the project. Number 2:
Run the app.” An unnumbered list of actions becomes “First: Review the change carefully. Second:
Test it before sharing.”

### Code

- Introduce fenced code as a code example and read short code line by line. Say common operators
  as words (“at least,” “equals,” “modulo”); turn identifiers such as `userName` into readable
  words and avoid narrating decorative punctuation.
- Speak short inline code the same way. For unusually long inline snippets, say “the code shown.”
- Read at most 24 non-empty lines of a code block, then say “The rest of this code is on screen.”
  The exact code always remains visible for copying.
- Read plain-text prompt examples as example text, not as executable code.

**Example:** `count >= 3` becomes “count at least 3.” The fenced code itself stays unchanged on
screen.

## Delivery and mobile recordings

The speech sentence list is also the PC caption/highlight sequence and the mobile recording
sequence, so each table cell or list item stays aligned with the text shown. Keep chapter
boundaries and the existing short pauses between sentences.

Mobile packs use the existing **Record voice packs** GitHub Actions workflow. It runs the Michael
voice model on GitHub-hosted machines, reuses unchanged chapter recordings by text hash, and
uploads the resulting packs to the `listen-audio-v5` draft release; the public `listen-audio-v4`
release stays unchanged. Regenerate
`apps/mobile/assets/course.json` after a speech-rule change so its chapter hashes match the new
words; then record the affected weeks through `.github/voice-recording.json`. The draft is not
public until it is published separately.
