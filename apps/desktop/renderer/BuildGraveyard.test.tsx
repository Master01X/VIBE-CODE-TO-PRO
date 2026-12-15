// @vitest-environment jsdom
import { useState, type Dispatch, type SetStateAction } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BuildGraveyard } from './BuildGraveyard.js';
import { SCAN_MAX } from './graveyard.js';
import { emptyToolsData, type GraveyardFeature, type ToolsData } from './tool-storage.js';

afterEach(cleanup);

let latest: ToolsData;
let idCount = 0;

const feature = (change: Partial<GraveyardFeature> = {}): GraveyardFeature => ({
  id: `feature-${++idCount}`,
  name: 'Old Search',
  decision: 'archive',
  archivePath: '',
  checks: [],
  ...change,
});

/** Everything up to the second search is done. */
const removed = (change: Partial<GraveyardFeature> = {}) =>
  feature({
    reason: 'No users',
    mustKeep: 'Navigation',
    restorePoint: 'v1',
    archivePath: 'D:/old',
    scanDone: true,
    scan: 'src/app.ts:4:Old Search',
    checks: ['references', 'styles-dependencies', 'data-secrets'],
    ...change,
  });
const retired = (change: Partial<GraveyardFeature> = {}) =>
  removed({
    finalScanDone: true,
    finalScan: '',
    checks: ['references', 'styles-dependencies', 'data-secrets', 'verify'],
    ...change,
  });
const kept = (change: Partial<GraveyardFeature> = {}) =>
  feature({ decision: 'keep', reason: 'Still used', scanDone: true, scan: '', ...change });

const Harness = ({
  initial,
  storageError,
}: {
  initial: ToolsData;
  storageError: string | null;
}) => {
  const [data, setData] = useState(initial);
  latest = data;
  return (
    <BuildGraveyard
      data={data}
      setData={setData as Dispatch<SetStateAction<ToolsData>>}
      storageError={storageError}
      makeId={() => `made-${++idCount}`}
    />
  );
};

const show = (graveyard: GraveyardFeature[] = [], storageError: string | null = null) =>
  render(<Harness initial={{ ...emptyToolsData(), graveyard }} storageError={storageError} />);

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => fireEvent.click(button(name));
const box = (name: string) => screen.getByRole('textbox', { name });
const type = (name: string, value: string) => fireEvent.change(box(name), { target: { value } });
const paste = (name: string, value: string) =>
  fireEvent.input(box(name), { target: { value }, inputType: 'insertFromPaste' });
const status = (name: string) => screen.getByRole('status', { name }).textContent;
const step = (name: string) => screen.getByRole('region', { name });
const rail = () => within(screen.getByRole('complementary', { name: 'Your removals' }));

const FOUND = 'What the search found';
const NOW = 'What the search finds now';

describe('BuildGraveyard start page', () => {
  it('asks what to remove, and does not take a blank name', () => {
    show();
    expect(screen.getByRole('heading', { name: 'What do you want to remove?' })).toBeTruthy();
    expect(screen.queryByRole('complementary')).toBeNull();
    type('Feature to retire', '   ');
    expect(button('Find it')).toHaveProperty('disabled', true);
    fireEvent.submit(box('Feature to retire').closest('form')!);
    expect(latest.graveyard).toEqual([]);
  });

  it('starts a removal at the front of the list and opens its first step', () => {
    show([kept()]);
    press('+ New removal');
    expect(document.activeElement).toBe(box('Feature to retire'));
    type('Feature to retire', ' Weekly digest ');
    press('Find it');
    expect(latest.graveyard[0]).toEqual({
      id: expect.any(String),
      name: 'Weekly digest',
      decision: 'archive',
      archivePath: '',
      checks: [],
    });
    expect(box('Feature name')).toHaveProperty('value', 'Weekly digest');
    expect(document.activeElement).toBe(step('Find it'));
  });

  it('walks through a finished example that is never saved', () => {
    show([], 'Saved tool data could not be read.');
    press('See a finished example');
    expect(screen.getByText(/Nothing here is saved/)).toBeTruthy();
    expect(status('Search result')).toBe('7 mentions in 6 files');
    expect(screen.queryByRole('button', { name: 'Delete plan' })).toBeNull();
    for (const name of ['Next: Decide →', 'Next: Remove →', 'Next: Verify →']) press(name);
    expect(status('Removal check')).toBe('Clean, apart from 2 files you kept on purpose.');
    expect(screen.getByLabelText('Retirement record').textContent).toContain('## Weekly digest');
    expect(box('Feature name')).toHaveProperty('disabled', true);
    press('Close example');
    expect(latest.graveyard).toEqual([]);
    expect(screen.getByRole('heading', { name: 'What do you want to remove?' })).toBeTruthy();
  });
});

describe('BuildGraveyard list', () => {
  it('lists work first, then Retired and Kept, and opens the first at its current step', () => {
    show([
      kept({ name: 'Kept item' }),
      retired({ name: 'Gone item' }),
      removed({ name: 'Busy item' }),
    ]);
    expect(
      rail()
        .getAllByRole('button')
        .slice(1)
        .map((item) => item.textContent),
    ).toEqual([
      'Busy itemReady to remove · 3 of 4 steps done',
      'Gone itemRetired · 4 of 4 steps done',
      'Kept itemKept · 2 of 2 steps done',
    ]);
    expect(step('Verify')).toBeTruthy();
    fireEvent.click(rail().getByRole('button', { name: /Kept item/ }));
    expect(box('Feature name')).toHaveProperty('value', 'Kept item');
    expect(step('Decide')).toBeTruthy();
  });

  it('does not save a blank name', () => {
    show([feature()]);
    type('Feature name', 'Search');
    type('Feature name', '   ');
    expect(latest.graveyard[0]!.name).toBe('Search');
    fireEvent.blur(box('Feature name'));
    expect(box('Feature name')).toHaveProperty('value', 'Search');
  });

  it('asks before deleting, and never loses focus', () => {
    show([feature({ name: 'First' }), feature({ name: 'Second' })]);
    press('Delete plan');
    expect(screen.getByText('Delete this plan? Your project is not touched.')).toBeTruthy();
    expect(document.activeElement).toBe(button('Cancel'));
    press('Cancel');
    expect(document.activeElement).toBe(button('Delete plan'));
    expect(latest.graveyard).toHaveLength(2);
    press('Delete plan');
    press('Delete');
    expect(latest.graveyard.map(({ name }) => name)).toEqual(['Second']);
    expect(document.activeElement).toBe(box('Feature name'));
    expect(box('Feature name')).toHaveProperty('value', 'Second');
    press('Delete plan');
    press('Delete');
    expect(document.activeElement).toBe(box('Feature to retire'));
  });

  it('moves on only when the step is ready and the learner asks', () => {
    show([feature()]);
    expect(status('Still to do')).toBe(
      'Run the search and paste the result, or say it found nothing.',
    );
    expect(button('Next: Decide →')).toHaveProperty('disabled', true);
    press('The search found nothing');
    expect(step('Find it')).toBeTruthy();
    expect(status('Still to do')).toBe('');
    press('Next: Decide →');
    expect(document.activeElement).toBe(step('Decide'));
    expect(status('Still to do')).toContain('And 3 more.');
  });
});

describe('BuildGraveyard find step', () => {
  it('searches for the usual spellings, or for names the learner gives', () => {
    show([feature()]);
    expect(screen.getByLabelText('Search command').textContent).toContain('-e "old-search"');
    expect(screen.getByText('Change the names it searches for (4 names)')).toBeTruthy();
    type('Names to search for', 'Old \n');
    expect(box('Names to search for')).toHaveProperty('value', 'Old \n');
    expect(latest.graveyard[0]!.terms).toEqual(['Old ', '']);
    expect(screen.getByLabelText('Search command').textContent).toBe('git grep -n -i -F -e "Old"');
    expect(screen.getByText('Change the names it searches for (1 name)')).toBeTruthy();
  });

  it('turns a paste into a result by area, and keeps the text', () => {
    show([feature()]);
    const text = 'db/old.sql:12:search\nsrc/app.ts:4:Old Search\nnot an output line';
    paste(FOUND, text);
    expect(latest.graveyard[0]).toMatchObject({ scan: text, scanDone: true });
    expect(status('Search result')).toBe('2 mentions in 2 files');
    expect(document.activeElement).toBe(screen.getByRole('status', { name: 'Search result' }));
    expect(screen.getByText('Database and data')).toBeTruthy();
    expect(screen.getByText(/Git cannot bring stored data back/)).toBeTruthy();
    expect(screen.getByText('db/old.sql')).toBeTruthy();
    expect(screen.getByText(/1 pasted line was not a search result/)).toBeTruthy();
    press('Change the pasted text');
    expect(box(FOUND)).toHaveProperty('value', text);
    expect(document.activeElement).toBe(box(FOUND));
    expect(latest.graveyard[0]!.scan).toBe(text);
  });

  it('keeps the box open while the learner types', () => {
    show([feature()]);
    type(FOUND, 'a.ts:1:x');
    expect(box(FOUND)).toBeTruthy();
    press('Show the result');
    expect(status('Search result')).toBe('1 mention in 1 file');
  });

  it('takes an empty result, with a warning to check the names', () => {
    show([feature()]);
    press('The search found nothing');
    expect(latest.graveyard[0]).toMatchObject({ scan: '', scanDone: true });
    expect(screen.getByText(/The search found no mention/)).toBeTruthy();
  });

  it('says when a paste cannot be read, and does not count it', () => {
    show([feature()]);
    paste(FOUND, 'command itself');
    expect(screen.getByRole('alert').textContent).toContain('does not look like the command');
    expect(box(FOUND)).toBeTruthy();
    expect(button('Next: Decide →')).toHaveProperty('disabled', true);
  });

  it('warns about a pasted secret without repeating it', () => {
    show([feature()]);
    const secret = ['sk', 'live', 'Z7xK9mQ2rT5vL8nC4bJ1wH6sF0dE3u'].join('_');
    paste(FOUND, `src/app.ts:1:${secret}`);
    expect(screen.getByRole('alert').textContent).toContain('looks like a secret');
    expect(screen.getByRole('alert').textContent).not.toContain(secret);
  });

  it('limits the paste, and says when it was cut off', () => {
    const { unmount } = show([feature()]);
    expect(box(FOUND)).toHaveProperty('maxLength', SCAN_MAX);
    unmount();
    const scan = 'a.ts:1:x\n'.repeat(SCAN_MAX).slice(0, SCAN_MAX);
    show([feature({ scan })]);
    expect(screen.getByRole('alert').textContent).toContain('The paste was cut off');
  });

  it('copies the command, or says how to copy it by hand', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    show([feature()]);
    press('Copy command');
    expect(await screen.findByText('Copied.')).toBeTruthy();
    expect(writeText).toHaveBeenCalledWith(screen.getByLabelText('Search command').textContent);
    writeText.mockRejectedValue(new Error('no'));
    press('Copy command');
    await waitFor(() => expect(status('Copy status')).toContain('Clipboard access was denied'));
  });
});

describe('BuildGraveyard decide and remove steps', () => {
  it('asks only what the decision needs', () => {
    show([feature({ scanDone: true })]);
    type('Why', 'No users need it');
    type('What must still work afterwards', 'Navigation');
    expect(screen.getByLabelText('Tag command').textContent).toBe(
      'git tag before-removing-old-search',
    );
    press('Use this tag');
    type('Archive location', 'D:/old');
    expect(latest.graveyard[0]).toMatchObject({
      reason: 'No users need it',
      mustKeep: 'Navigation',
      restorePoint: 'before-removing-old-search',
      archivePath: 'D:/old',
    });
    fireEvent.click(screen.getByRole('radio', { name: /Delete/ }));
    expect(screen.queryByRole('textbox', { name: 'Archive location' })).toBeNull();
    expect(button('Next: Remove →')).toHaveProperty('disabled', false);
    fireEvent.click(screen.getByRole('radio', { name: /Keep/ }));
    expect(screen.queryByRole('textbox', { name: 'What must still work afterwards' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull();
    expect(screen.getByText('You decided it stays, and wrote down why.')).toBeTruthy();
    expect(screen.getByLabelText('Retirement record').textContent).toContain('- Decision: Kept');
  });

  it('gives the AI tool a prompt, and keeps the checks', () => {
    show([removed({ checks: [] })]);
    expect(screen.getByLabelText('Removal prompt').textContent).toContain(
      'Retire the "Old Search" feature',
    );
    const check = () => screen.getByRole('checkbox', { name: /Routes, imports and references/ });
    fireEvent.click(check());
    expect(latest.graveyard[0]!.checks).toEqual(['references']);
    fireEvent.click(check());
    expect(latest.graveyard[0]!.checks).toEqual([]);
  });
});

describe('BuildGraveyard verify step', () => {
  it('never says clean before a second search it can read', () => {
    show([removed()]);
    expect(status('Removal check')).toBe('Run the search to see.');
    paste(NOW, 'fatal: not a git repository');
    expect(status('Removal check')).toBe('Run the search to see.');
    expect(screen.getByRole('alert').textContent).toContain('does not look like');
    type(NOW, '  \n ');
    expect(latest.graveyard[0]!.finalScanDone).toBe(false);
  });

  it('counts the files left, except those kept on purpose', () => {
    show([removed()]);
    paste(NOW, 'README.md:3:Old Search\na.md:1:Old Search');
    expect(status('Removal check')).toBe('2 files still mention it.');
    const keep = (path: string) =>
      fireEvent.click(screen.getByRole('checkbox', { name: `Kept on purpose: ${path}` }));
    keep('README.md');
    keep('a.md');
    expect(latest.graveyard[0]!.keptFiles).toEqual(['README.md', 'a.md']);
    expect(status('Removal check')).toBe('Clean, apart from 2 files you kept on purpose.');
    keep('README.md');
    expect(latest.graveyard[0]!.keptFiles).toEqual(['a.md']);
    expect(status('Removal check')).toBe('1 file still mentions it.');
  });

  it('ends at Retired, with a record that names only real leftovers', () => {
    show([removed({ keptFiles: ['gone.md'] })]);
    press('The search found nothing');
    expect(status('Removal check')).toBe('Clean: nothing mentions it any more.');
    expect(screen.queryByLabelText('Retirement record')).toBeNull();
    fireEvent.click(screen.getByRole('checkbox', { name: /The app runs/ }));
    expect(screen.getByText(/You proved it is gone/)).toBeTruthy();
    const record = screen.getByLabelText('Retirement record').textContent;
    expect(record).toContain('- Bring it back from: v1');
    expect(record).not.toContain('gone.md');
  });
});

it('changes nothing while storage is unavailable', () => {
  show([feature()], 'Saved tool data could not be read.');
  expect(box('Feature name')).toHaveProperty('disabled', true);
  expect(box(FOUND)).toHaveProperty('disabled', true);
  expect(button('The search found nothing')).toHaveProperty('disabled', true);
  expect(button('Delete plan')).toHaveProperty('disabled', true);
  expect(button('Copy command')).toHaveProperty('disabled', false);
  press('Decide: not ready');
  expect(screen.getByRole('radio', { name: /Keep/ })).toHaveProperty('disabled', true);
  press('+ New removal');
  expect(box('Feature to retire')).toHaveProperty('disabled', true);
});
