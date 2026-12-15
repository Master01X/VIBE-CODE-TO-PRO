import type { CourseLessonTarget } from './course-resource-unlocks.js';

export interface FieldTip {
  id: string;
  title: string;
  principle: string;
  example: string;
  drill: string;
  /** On the course map. */
  unlock: CourseLessonTarget;
}

export const fieldTips: FieldTip[] = [
  {
    id: 'prompt-notepad',
    title: 'Keep a prompt notepad',
    principle: 'Write prompts before sending them so decisions and requirements survive a reset.',
    example: 'Number each prompt, add the date, record the result, and link it to a checkpoint.',
    drill: 'Write a prompt for one small change and add a “Done when” checklist.',
    unlock: { week: 9, day: 5 },
  },
  {
    id: 'retire-dead-builds',
    title: 'Retire dead builds deliberately',
    principle:
      'A feature is not removed until its references, data, configuration, and tests are checked.',
    example: 'Ask for an inventory first; archive or delete only after reviewing the plan.',
    drill:
      'Choose a retired feature and list the routes, imports, styles, data, and settings to inspect.',
    unlock: { week: 17, day: 6 },
  },
  {
    id: 'smallest-slice',
    title: 'Build the smallest useful slice',
    principle: 'One complete path is easier to verify than several unfinished screens.',
    example: 'Save one note end to end before adding folders, sharing, and search.',
    drill: 'Cut a feature request down to one user action and one observable result.',
    unlock: { week: 7, day: 4 },
  },
  {
    id: 'read-the-diff',
    title: 'Read every diff',
    principle:
      'Reviewing the exact changes catches scope drift before it becomes part of the build.',
    example: 'Check changed files, behavior, and generated output before accepting a change.',
    drill: 'Name one unrelated file or behavior you would reject from a focused feature change.',
    unlock: { week: 11, day: 2 },
  },
  {
    id: 'checkpoint-before-risk',
    title: 'Checkpoint before risky changes',
    principle: 'A known-good state makes experiments reversible.',
    example: 'Save a checkpoint before changing a schema, dependency, or core navigation flow.',
    drill: 'Pick a risky change and state what you would compare before and after it.',
    unlock: { week: 11, day: 3 },
  },
  {
    id: 'focused-context',
    title: 'Give the AI focused context',
    principle: 'Relevant files and constraints beat a large bundle of unrelated material.',
    example: 'Share the failing component, its caller, and the error instead of the whole project.',
    drill: 'For a bug you know, list the three most useful files and one file to leave out.',
    unlock: { week: 17, day: 2 },
  },
  {
    id: 'acceptance-criteria',
    title: 'Define “done” before coding',
    principle: 'Concrete acceptance checks make an implementation testable.',
    example: '“The saved lesson reopens on the same tab and section” is verifiable.',
    drill: 'Turn “make settings better” into three observable acceptance checks.',
    unlock: { week: 7, day: 1 },
  },
  {
    id: 'one-change-at-a-time',
    title: 'Change one thing at a time',
    principle: 'Small, isolated changes make failures easier to explain and fix.',
    example: 'Separate a layout adjustment from a storage migration.',
    drill: 'Split a mixed feature request into two independent commits.',
    unlock: { week: 17, day: 3 },
  },
  {
    id: 'reproduce-first',
    title: 'Reproduce before fixing',
    principle: 'A reliable reproduction distinguishes the cause from a coincidence.',
    example: 'Record the starting state, exact action, expected result, and actual result.',
    drill: 'Write a five-step reproduction for a bug you have seen.',
    unlock: { week: 17, day: 5 },
  },
  {
    id: 'verify-real-path',
    title: 'Verify the user path',
    principle: 'A passing unit test does not prove the real screen or workflow works.',
    example:
      'Open the screen, complete the flow, restart the app, and confirm the result persists.',
    drill: 'Choose one feature and write its shortest end-to-end verification path.',
    unlock: { week: 11, day: 3 },
  },
  {
    id: 'protect-secrets',
    title: 'Keep secrets out of code',
    principle: 'Credentials belong in a secure environment store, never in source or screenshots.',
    example: 'Commit a variable name and setup instructions, not its secret value.',
    drill: 'List two places you would check after accidentally pasting a key into a file.',
    unlock: { week: 15, day: 2 },
  },
  {
    id: 'data-migrations',
    title: 'Treat migrations as data operations',
    principle: 'Schema changes can affect real data and need a backup and rollback plan.',
    example: 'Test the migration on a copy before applying it to the working database.',
    drill: 'Name the backup, validation, and rollback steps for one schema change.',
    unlock: { week: 13, day: 1 },
  },
  {
    id: 'ask-for-diagnosis',
    title: 'Ask for diagnosis, not guesses',
    principle: 'A diagnosis should connect evidence to a cause before proposing a fix.',
    example:
      'Request reproduction steps, the last known-good state, and the smallest confirming test.',
    drill: 'Rewrite “fix the crash” as a request for evidence-led diagnosis.',
    unlock: { week: 17, day: 5 },
  },
  {
    id: 'commit-cohesively',
    title: 'Keep commits cohesive',
    principle: 'A commit that represents one intent is easier to review and revert.',
    example: 'Keep a feature removal separate from a formatting sweep.',
    drill: 'Group a list of five changes into commits that each express one intent.',
    unlock: { week: 11, day: 2 },
  },
  {
    id: 'stop-on-scope-drift',
    title: 'Stop when scope drifts',
    principle: 'Unrequested changes make outcomes harder to trust and failures harder to isolate.',
    example: 'Finish the requested behavior first; ask before adding a new workflow.',
    drill: 'Write a one-sentence boundary for your next change.',
    unlock: { week: 17, day: 3 },
  },
];
