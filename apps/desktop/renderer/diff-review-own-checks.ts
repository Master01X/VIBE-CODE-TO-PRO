import type { FlowCheck, FlowStage, FlowState, OwnFlow } from './own-flows.js';
import { PAST_OR_ING, VAGUE_COMMIT } from './build-loop-own-checks.js';
import { sensitiveReason } from './sensitive-text.js';

/**
 * The guided Own project flow of the Diff Reviewer (Week 6 Day 2): review a real change from
 * the learner's project before committing it, the way a professional reviewer does. Write the
 * planned files, read `git status`, read `git diff`, write review notes, then decide and write
 * the commit message. Local and pure: no AI calls, nothing is run, and it never blocks saving.
 *
 * Saved fields: `scope` and `text` (the diff) and `verdict` keep their names and values from
 * the earlier tool (`Approve`, `Request changes`, `Reject`); `status`, `notes` and `message` are
 * new; `result` is always `diffReviewResult(session)`.
 */

export const DIFF_REVIEW_STAGES: readonly FlowStage[] = [
  {
    id: 'scope',
    label: 'Planned files',
    question: 'Which files was this change allowed to touch?',
    help: 'The files from the plan you approved, one per line or comma-separated, such as src/list.js.',
  },
  {
    id: 'status',
    label: 'Status',
    question: 'What does git status show?',
    help: 'Run git status --short and paste the output. Every file should be one you planned.',
  },
  {
    id: 'diff',
    label: 'Diff',
    question: 'What exactly changed?',
    help: 'Run git diff (or git diff --staged) and paste it. Remove any real secret first.',
  },
  {
    id: 'notes',
    label: 'Review notes',
    question: 'What did you find, line by line?',
    help: 'One note per concern: the file and line, what is wrong, and why. Or “No concerns” if it is clean.',
  },
  {
    id: 'decide',
    label: 'Decide',
    question: 'Commit, fix forward, or abandon the experiment?',
    help: 'Approve only a change that works and holds only the slice. Approving needs a commit message.',
  },
];

/** The saved field each text stage edits; the Decide stage edits `verdict` and `message`. */
export const DIFF_REVIEW_FIELDS: Readonly<Record<string, string>> = {
  scope: 'scope',
  status: 'status',
  diff: 'text',
  notes: 'notes',
};

/** The three decisions, saved with the earlier tool's values. */
export const DIFF_DECISIONS: readonly { id: string; label: string; meaning: string }[] = [
  {
    id: 'Approve',
    label: 'Approve and commit',
    meaning: 'It works, and the files you stage hold only the slice.',
  },
  {
    id: 'Request changes',
    label: 'Fix forward',
    meaning: 'Mostly right: fix the flagged lines in one small step, then review again.',
  },
  {
    id: 'Reject',
    label: 'Abandon the experiment',
    meaning: 'Tangled or broken: go back to the last good commit and start smaller.',
  },
];

type Session = Readonly<Record<string, string | undefined>>;

const field = (session: Session, name: string): string => session[name]?.trim() ?? '';

/** The planned files: one per line or comma-separated, bullets removed. */
export const plannedFiles = (scope: string): string[] =>
  scope
    .split(/[\n,]+/)
    .map((item) => item.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean);

const looksLikeFile = (item: string): boolean => /[\w-]\.[\w]+$|\/$|^[\w.-]+\/[\w./-]+$/.test(item);

/** A path is in scope when it is, ends with, or sits inside a planned file or folder. */
export const inScope = (path: string, planned: readonly string[]): boolean =>
  planned.some((item) => {
    const allowed = item.replace(/^\.\//, '');
    return (
      path === allowed ||
      path.endsWith(`/${allowed}`) ||
      (allowed.endsWith('/') && path.startsWith(allowed))
    );
  });

/**
 * The files in pasted `git status` output: the short form (` M src/a.js`, `?? b.js`,
 * `R  old.js -> new.js`) or the long form (`modified:   src/a.js`).
 */
export const statusFiles = (status: string): string[] =>
  status
    .split('\n')
    .flatMap((line) => {
      const short = line.match(/^\s*([MADRCU?!]{1,2})\s+(.+)$/);
      const long = line.match(/^\s*(modified|new file|deleted|renamed|both modified):\s+(.+)$/);
      const path = (short?.[2] ?? long?.[2] ?? '').trim();
      return path ? [path.includes(' -> ') ? path.split(' -> ')[1]!.trim() : path] : [];
    })
    .filter((path) => !/\s/.test(path) || path.startsWith('"'));

const SECRET_FILE =
  /(^|\/)\.env(\.|$)|password|secret|credential|\.pem$|\.key$|id_rsa|\.p12$|\.keystore$/i;
const LEFTOVER_FILE =
  /\.(log|tmp|bak|swp)$|(^|\/)\.DS_Store$|(^|\/)node_modules\/|(^|\/)(dist|build|coverage)\/|Thumbs\.db$/i;

/** The files a unified diff changes, from `diff --git a/… b/…` or `+++ b/…` lines. */
export const diffFiles = (diff: string): string[] => [
  ...new Set(
    [...diff.matchAll(/^(?:diff --git a\/\S+ b\/(\S+)|\+\+\+ b\/(\S+))/gm)].map(
      (match) => match[1] ?? match[2] ?? '',
    ),
  ),
];

const isUnifiedDiff = (diff: string): boolean =>
  /^(diff --git |\+\+\+ |--- )/m.test(diff) && /^@@ /m.test(diff);

/** The lines a diff adds (without the `+`), leaving out the `+++` file headers. */
const addedLines = (diff: string): string[] =>
  diff
    .split('\n')
    .filter((line) => line.startsWith('+') && !line.startsWith('+++'))
    .map((line) => line.slice(1));

const changedCount = (diff: string): number =>
  diff
    .split('\n')
    .filter(
      (line) =>
        (line.startsWith('+') && !line.startsWith('+++')) ||
        (line.startsWith('-') && !line.startsWith('---')),
    ).length;

const SECRET_ASSIGN =
  /\b\w*(password|passwd|secret|token|api[_-]?key|private[_-]?key)\w*\s*[:=]\s*['"`][^'"`\s]{4,}/i;
const DEBUG_LINE =
  /\bconsole\.(log|debug|trace)\(|\bdebugger\b|\bprint\(|\balert\(|^\s*\/\/\s*(TODO remove|debug)/i;

/** Large diffs are hard to review: past this many changed lines, ask whether it is one slice. */
export const MAX_REVIEW_LINES = 300;

export interface DiffFindings {
  readonly unified: boolean;
  readonly files: readonly string[];
  readonly outOfScope: readonly string[];
  readonly secret: string | null;
  readonly debug: string | null;
  readonly changed: number;
}

/** What the pasted diff shows: its files, those outside the plan, a secret, a leftover. */
export const inspectDiff = (diff: string, planned: readonly string[]): DiffFindings => {
  const files = diffFiles(diff);
  const added = addedLines(diff);
  const secretLine = added.find((line) => SECRET_ASSIGN.test(line) || sensitiveReason(line));
  return {
    unified: isUnifiedDiff(diff),
    files,
    outOfScope: planned.length ? files.filter((path) => !inScope(path, planned)) : [],
    secret: secretLine
      ? SECRET_ASSIGN.test(secretLine)
        ? 'assigns a password, key or token'
        : sensitiveReason(secretLine)
      : null,
    debug: added.find((line) => DEBUG_LINE.test(line))?.trim() ?? null,
    changed: changedCount(diff),
  };
};

const EXPLAINS =
  /\b(because|so|could|would|breaks?|risk|instead|should|must|missing|removes?|why)\b/i;
const LOCATES = /[\w-]+\.\w+|\bline \d+|\bL\d+\b|:\d+\b|@@/i;
const NO_CONCERNS = /^\s*(no (concerns|issues|problems)|nothing to (fix|flag)|clean|lgtm)\b/i;

/** One note per line (bullets removed), without blank lines. */
const noteLines = (notes: string): string[] =>
  notes
    .split('\n')
    .map((line) => line.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean);

const state = (value: string, ok: boolean): FlowState => (!value ? 'todo' : ok ? 'ok' : 'warn');

const quote = (value: string): string =>
  value.length > 60 ? `“${value.slice(0, 60)}…”` : `“${value}”`;

export const diffReviewFlow = (session: Session): OwnFlow => {
  const scope = field(session, 'scope');
  const status = field(session, 'status');
  const diff = field(session, 'text');
  const notes = field(session, 'notes');
  const verdict = field(session, 'verdict');
  const message = field(session, 'message');
  const planned = plannedFiles(scope);
  const changed = statusFiles(status);
  const statusOut = planned.length ? changed.filter((path) => !inScope(path, planned)) : [];
  const secretFiles = changed.filter((path) => SECRET_FILE.test(path));
  const leftovers = changed.filter((path) => LEFTOVER_FILE.test(path));
  const found = inspectDiff(diff, planned);
  const lines = noteLines(notes);
  const clean = lines.length > 0 && NO_CONCERNS.test(lines[0]!);
  const unlocated = clean ? undefined : lines.find((line) => !LOCATES.test(line));
  const unexplained = clean ? undefined : lines.find((line) => !EXPLAINS.test(line));
  // What the checks flag that an approval would commit anyway.
  const blockers = [
    ...secretFiles.map((path) => `${path} looks like a secret`),
    ...(found.secret ? [`the diff ${found.secret}`] : []),
    ...(found.debug ? ['the diff has a debug leftover'] : []),
    ...found.outOfScope.map((path) => `${path} is outside the planned files`),
  ];
  const approving = verdict === 'Approve';
  const first = message.split('\n')[0]!.trim();
  const unsafe = (values: readonly string[]) => values.map((v) => sensitiveReason(v)).find(Boolean);

  const checks: FlowCheck[] = [
    {
      id: 'scope-written',
      stage: 'scope',
      label: 'Written',
      state: scope ? 'ok' : 'todo',
      hint: 'Not written yet. Copy the files from the plan you approved.',
    },
    {
      id: 'scope-files',
      stage: 'scope',
      label: 'Names real files',
      state: state(scope, planned.length > 0 && planned.every(looksLikeFile)),
      hint: `Name files with their path, such as src/list.js${
        planned.find((item) => !looksLikeFile(item))
          ? `: ${quote(planned.find((item) => !looksLikeFile(item))!)} is not a file name`
          : ''
      }.`,
    },
    {
      id: 'status-written',
      stage: 'status',
      label: 'Status pasted',
      state: status ? (changed.length ? 'ok' : 'warn') : 'todo',
      hint: status
        ? 'This does not look like git status output. Paste what git status --short prints.'
        : 'Not pasted yet. Run git status --short in your project folder.',
    },
    {
      id: 'status-scope',
      stage: 'status',
      label: 'Only planned files changed',
      state: state(status, changed.length > 0 && statusOut.length === 0),
      hint: statusOut.length
        ? `${statusOut[0]} is not in your planned files: leave it out of this commit, or say why the plan grew.`
        : 'Paste git status first.',
    },
    {
      id: 'status-safe',
      stage: 'status',
      label: 'No secret or leftover files',
      state: state(status, changed.length > 0 && !secretFiles.length && !leftovers.length),
      hint: secretFiles.length
        ? `${secretFiles[0]} looks like a secret file. Never commit it: add it to .gitignore.`
        : leftovers.length
          ? `${leftovers[0]} is a log, build or temporary file. Leave it out and add it to .gitignore.`
          : 'Paste git status first.',
    },
    {
      id: 'diff-real',
      stage: 'diff',
      label: 'A real diff',
      state: state(diff, found.unified),
      hint: 'Paste the output of git diff: it has diff --git or +++ file headers and @@ hunk lines.',
    },
    {
      id: 'diff-scope',
      stage: 'diff',
      label: 'Changes stay in the planned files',
      state: state(diff, found.unified && found.outOfScope.length === 0),
      hint: found.outOfScope.length
        ? `The diff changes ${found.outOfScope[0]}, which is not in your planned files.`
        : 'Paste a diff with file headers first.',
    },
    {
      id: 'diff-secret',
      stage: 'diff',
      label: 'No secrets or personal data added',
      state: state(diff, !found.secret),
      hint: `An added line ${found.secret ?? 'holds a secret'}. Remove it, use a placeholder or an environment variable, and change it if it was real.`,
    },
    {
      id: 'diff-debug',
      stage: 'diff',
      label: 'No debug leftovers',
      state: state(diff, !found.debug),
      hint: `${quote(found.debug ?? '')} looks like debug code. Remove it before you commit.`,
    },
    {
      id: 'diff-size',
      stage: 'diff',
      label: 'Small enough to review',
      state: state(diff, found.changed <= MAX_REVIEW_LINES),
      hint: `${found.changed} changed lines. Past ${MAX_REVIEW_LINES} a diff is hard to review: is it really one slice?`,
    },
    {
      id: 'notes-written',
      stage: 'notes',
      label: 'Written',
      state: notes ? 'ok' : 'todo',
      hint: 'Not written yet. One note per concern, or “No concerns”.',
    },
    {
      id: 'notes-located',
      stage: 'notes',
      label: 'Each note names the file or line',
      state: state(notes, !unlocated),
      hint: `${quote(unlocated ?? '')}: say where, such as “list.js line 12”.`,
    },
    {
      id: 'notes-why',
      stage: 'notes',
      label: 'Each note says why',
      state: state(notes, !unexplained),
      hint: `${quote(unexplained ?? '')}: say why it matters, such as “because it removes the empty check”.`,
    },
    {
      id: 'notes-match',
      stage: 'notes',
      label: 'Notes cover what the checks flag',
      state: state(notes, !(clean && blockers.length)),
      hint: `You wrote no concerns, but ${blockers[0] ?? 'the checks flag something'}.`,
    },
    {
      id: 'decide-chosen',
      stage: 'decide',
      label: 'A decision',
      state: verdict ? 'ok' : 'todo',
      hint: 'Choose: approve and commit, fix forward, or abandon the experiment.',
    },
    {
      id: 'decide-consistent',
      stage: 'decide',
      label: 'The decision fits the evidence',
      state: !verdict ? 'todo' : approving && blockers.length ? 'warn' : 'ok',
      hint: `You approved, but ${blockers[0] ?? 'the checks flag something'}. Fix it first, or leave that file out.`,
    },
    {
      id: 'decide-reason',
      stage: 'decide',
      label: 'Fix or abandon says what to do',
      state: !verdict ? 'todo' : !approving && !notes ? 'warn' : 'ok',
      hint: 'Write the review notes: what to fix, or why the experiment is abandoned.',
    },
    {
      id: 'decide-message',
      stage: 'decide',
      label: 'A clear commit message',
      state: !approving
        ? verdict
          ? 'ok'
          : 'todo'
        : first.length >= 10 && first.length <= 72 && !VAGUE_COMMIT.test(first)
          ? 'ok'
          : 'warn',
      hint: 'Write one line of 10 to 72 characters that says what now works.',
    },
    {
      id: 'decide-imperative',
      stage: 'decide',
      label: 'Written as a command',
      state: !approving
        ? verdict
          ? 'ok'
          : 'todo'
        : first && !PAST_OR_ING.test(first)
          ? 'ok'
          : 'warn',
      hint: 'Write it as a command: “Add …”, “Fix …”, not “Added …” or “Fixing …”.',
    },
    {
      id: 'decide-safe',
      stage: 'decide',
      label: 'No keys or personal data',
      state: !notes && !message ? 'todo' : unsafe([notes, message]) ? 'warn' : 'ok',
      hint: `Your notes or message ${unsafe([notes, message]) ?? 'hold something sensitive'}. Use a placeholder.`,
    },
  ];
  return { stages: DIFF_REVIEW_STAGES, checks };
};

/** What the Diff Reviewer exports. */
export const diffReviewResult = (session: Session): string => {
  const verdict = field(session, 'verdict');
  const decision = DIFF_DECISIONS.find((item) => item.id === verdict);
  const found = inspectDiff(field(session, 'text'), plannedFiles(field(session, 'scope')));
  const flagged = diffReviewFlow(session)
    .checks.filter((check) => check.state === 'warn')
    .map((check) => `- ${check.label}: ${check.hint}`);
  return [
    decision ? `Review decision: ${decision.label} (${verdict})` : 'Review decision: not made yet',
    verdict === 'Approve' && field(session, 'message')
      ? `Commit message: ${field(session, 'message').split('\n')[0]!.trim()}`
      : '',
    field(session, 'scope')
      ? `Planned files: ${plannedFiles(field(session, 'scope')).join(', ')}`
      : '',
    found.files.length
      ? `Files in the diff: ${found.files.join(', ')} (${found.changed} changed lines)`
      : '',
    field(session, 'notes') ? `Review notes:\n${field(session, 'notes')}` : '',
    flagged.length ? `Checks to look at:\n${flagged.join('\n')}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
};
