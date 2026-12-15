import { ALLOW_MARKER } from './secret-scan.js';
import type { Flashcard, GraveyardFeature } from './tool-storage.js';

/** Finished examples to look through in the Tools menu. They are never written to saved data. */

/** Three cards for trying a review before the learner has cards of their own. */
export const SAMPLE_CARDS: readonly Flashcard[] = [
  {
    id: 'sample-prompt',
    front: 'What is a prompt?',
    back: 'The text you give an AI tool to tell it what you want, including the context it needs.',
    reviewCount: 0,
    source: 'Sample',
  },
  {
    id: 'sample-commit',
    front: 'What does a Git commit do?',
    back: 'It saves a snapshot of your chosen changes in the project history, with a message.',
    reviewCount: 0,
    source: 'Sample',
  },
  {
    id: 'sample-criteria',
    front: 'What are acceptance criteria?',
    back: 'A list of results you can check that says when a change is done.',
    reviewCount: 0,
    source: 'Sample',
  },
];

/** A feature taken all the way through: found, decided, removed and proved gone. */
export const EXAMPLE_REMOVAL: GraveyardFeature = {
  id: 'example-removal',
  name: 'Weekly digest',
  decision: 'delete',
  archivePath: '',
  reason: 'Two people opened it in three months, and it broke on every email change.',
  mustKeep: 'Password reset emails, which use the same mailer.',
  scan: `db/migrations/007_weekly_digest.sql:1:CREATE TABLE weekly_digest (
src/app.ts:14:import { weeklyDigest } from './jobs/weekly-digest';
src/app.ts:52:schedule('monday 08:00', weeklyDigest);
src/jobs/weekly-digest.ts:3:export const weeklyDigest = async () => {
src/settings/settings.html:31:<label>Weekly digest <input type="checkbox" name="weekly_digest"></label>
tests/weekly-digest.test.ts:5:test('weekly digest lists new posts', async () => {
docs/changelog.md:18:- Added the weekly digest email`,
  scanDone: true,
  restorePoint: 'before-removing-weekly-digest',
  checks: ['references', 'styles-dependencies', 'data-secrets', 'verify'],
  finalScan: `db/migrations/007_weekly_digest.sql:1:CREATE TABLE weekly_digest (
docs/changelog.md:18:- Added the weekly digest email`,
  finalScanDone: true,
  keptFiles: ['db/migrations/007_weekly_digest.sql', 'docs/changelog.md'],
};

/**
 * A sample with fake keys, built at run time from pieces so no whole key-shaped string sits in
 * the source. It shows every kind of result: secrets, an example key, a reference to the
 * environment and an allowed line.
 */
export const sampleText = (): string => {
  const mix = 'Q7wR2tY9uP4zL6mN8vB3cK5hJ1gF0dS';
  const fake = (length: number): string =>
    Array.from({ length }, (_, index) => mix[(index * 5 + 2) % mix.length]).join('');
  return [
    '# .env for a habit tracker (every key here is fake)',
    `STRIPE_SECRET_KEY=${['sk', 'live', fake(24)].join('_')}`,
    `GITHUB_TOKEN=${['gh', 'p_', fake(36)].join('')}`,
    `DATABASE_URL=postgres://app:${fake(14)}@db.internal:5432/habits`,
    'ADMIN_PASSWORD=Summer2026!',
    `AWS_ACCESS_KEY_ID=${['AK', 'IA', 'IOSFODNN7', 'EXAMPLE'].join('')}`,
    '',
    '// app.ts',
    'const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);',
    `const testKey = "${['sk', 'test', fake(24)].join('_')}"; // ${ALLOW_MARKER}: checked, test only`,
  ].join('\n');
};
