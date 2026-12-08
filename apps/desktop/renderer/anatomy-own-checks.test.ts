import { describe, expect, it } from 'vitest';
import { ANATOMY_CASES } from './anatomy-cases.js';
import { MISSING_GUESS, OWN_PARTS, checkOwnPrompt } from './anatomy-own-checks.js';

/** The lesson's well-scoped example (Week 5 Day 3, section 3), part by part. */
const LESSON_PROMPT = {
  role: 'You are a careful frontend helper. Help me improve the clarity of one settings section in my existing Week 4 project.',
  context:
    'Project: personal habit tracker. Plain HTML, CSS and JavaScript files: index.html, styles.css, app.js. Buttons use the class "primary-btn".',
  task: 'Rewrite the copy and markup for the "Daily reminder" settings block only so it is easier for a beginner to understand.',
  constraints:
    'Edit only index.html and styles.css. Do not touch app.js. Do not add libraries or network calls.',
  examples: 'Current block: <section class="settings-block"><h2>Reminder</h2></section>',
  acceptance:
    'A short helper text explains what the reminder does. No files other than index.html and styles.css are changed. Existing IDs remain the same.',
  format:
    '1. Briefly explain the wording changes. 2. Provide the updated HTML for that section only.',
};

const statusOf = (data: Record<string, string>, part: string) =>
  checkOwnPrompt(data).parts.find((check) => check.part === part)!;

// Built at run time so no secret-shaped text sits in the source (the secret scan stays clean).
const fakeKey = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');

describe('own prompt checks', () => {
  it('passes the lesson’s well-scoped prompt on every part', () => {
    const result = checkOwnPrompt(LESSON_PROMPT);
    for (const check of result.parts) expect(check, check.part).toMatchObject({ status: 'good' });
    expect(result.guesses).toEqual([]);
    expect(result.unsafe).toBe(false);
  });

  it('turns every empty part into the lesson’s "if missing" guess, in part order', () => {
    const result = checkOwnPrompt({});
    expect(result.parts.map((c) => c.status)).toEqual(OWN_PARTS.map(() => 'empty'));
    expect(result.guesses).toEqual(OWN_PARTS.map((part) => MISSING_GUESS[part]));
    expect(checkOwnPrompt({ role: '   ' }).parts[0]!.status).toBe('empty');
  });

  it('flags the weak parts the lesson names, each with a reason', () => {
    const weak = {
      role: 'You are the world’s greatest genius programmer.',
      context: 'My app.',
      task: 'Add a counter and also add a dark mode.',
      constraints: 'Be sensible.',
      examples: 'Something nice.',
      acceptance: 'It should look professional.',
      format: 'Whatever.',
    };
    const result = checkOwnPrompt(weak);
    for (const check of result.parts) {
      expect(check.status, check.part).toBe('needs-work');
      expect(check.reasons.length, check.part).toBeGreaterThan(0);
    }
    expect(statusOf(weak, 'role').reasons.join()).toMatch(/Praise/);
    expect(statusOf(weak, 'task').reasons.join()).toMatch(/more than one change/);
    expect(statusOf(weak, 'examples').reasons.join()).toMatch(/“nice” is vague/);
    expect(result.guesses).toHaveLength(7);
    // A weak part's guess names the part, so the list reads on its own.
    expect(result.guesses[0]).toMatch(/^Role and goal: Praise/);
  });

  it('calls vague acceptance vague even when it sounds checkable', () => {
    expect(
      statusOf({ acceptance: 'After saving it works well.' }, 'acceptance').reasons[0],
    ).toMatch(/“works well” is vague/);
  });

  it('guards against secrets and personal data, but not placeholders', () => {
    const unsafe = [
      `The key is ${fakeKey}`,
      'password: hunter2',
      'token = abc123',
      'DATABASE_URL=postgres://u:p@host/db',
      'Contact amir.khan@gmail.com for access.',
      'Call the owner on 07700 900123.',
    ];
    for (const text of unsafe) {
      const result = checkOwnPrompt({ context: text });
      expect(result.unsafe, text).toBe(true);
      expect(result.parts[1]!.status, text).toBe('unsafe');
      expect(result.parts[1]!.reasons[0], text).toMatch(/placeholder/);
      expect(result.guesses[1], text).toMatch(/^Context: .*placeholder/);
    }
    const safe = [
      'Use API_KEY=<API_KEY> from .env, never the real one.',
      'The key is [your key here]; app.js reads it.',
      'api_key = your_api_key_here in app.js',
      'Test user: sam@example.com in index.html',
    ];
    for (const text of safe) expect(checkOwnPrompt({ context: text }).unsafe, text).toBe(false);
  });

  it('agrees with the practice cases: shared keys and logins are caught, best rewrites pass', () => {
    // Names and health details (e.g. a patient list) cannot be spotted reliably by local
    // checks, so the screen says so; keys, logins, emails and phone numbers are caught.
    const sharedSecrets = ANATOMY_CASES.flatMap((item) =>
      item.fragments.filter((f) => f.kind === 'unsafe' && /key|login|password/i.test(f.text)),
    );
    expect(sharedSecrets.length).toBeGreaterThanOrEqual(2);
    for (const fragment of sharedSecrets)
      expect(checkOwnPrompt({ context: fragment.text }).unsafe, fragment.id).toBe(true);
    for (const item of ANATOMY_CASES) {
      // Each fixed part reads like a learner's box would: the case's other sentences for that
      // part, plus the best rewrite in place of the weak one.
      for (const fix of item.fixes) {
        const kept = item.fragments
          .filter((f) => f.kind === fix.part && f.id !== fix.fragmentId)
          .map((f) => f.text);
        const box = [...kept, fix.options[fix.answer]!].join(' ');
        expect(statusOf({ [fix.part]: box }, fix.part).status, `${item.id} ${fix.id}`).toBe('good');
      }
    }
  });
});
