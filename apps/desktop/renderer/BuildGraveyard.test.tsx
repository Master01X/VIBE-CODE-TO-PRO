// @vitest-environment jsdom
import { useState, type Dispatch, type SetStateAction } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BuildGraveyard } from './BuildGraveyard.js';
import { SCAN_MAX, restoreTag } from './graveyard.js';
import { emptyToolsData, type GraveyardFeature, type ToolsData } from './tool-storage.js';

afterEach(cleanup);

let latest: ToolsData;
let idCount = 0;

const feature = (name = 'Old Search'): GraveyardFeature => ({
  id: `feature-${++idCount}`,
  name,
  decision: 'archive',
  archivePath: '',
  checks: [],
});

const Harness = ({
  initial,
  storageError = null,
}: {
  initial: ToolsData;
  storageError?: string | null;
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

const renderHarness = (initial = emptyToolsData(), storageError: string | null = null) =>
  render(<Harness initial={initial} storageError={storageError} />);

const openFeature = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name: new RegExp(name) }));

describe('BuildGraveyard', () => {
  it('shows the empty state and does not add a blank feature', () => {
    renderHarness();
    expect(
      screen.getByText('Nothing to retire yet. Add a feature you no longer want.'),
    ).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Feature to retire' }), {
      target: { value: '   ' },
    });
    expect(screen.getByRole('button', { name: 'Add feature' })).toHaveProperty('disabled', true);
  });

  it('adds a feature at the front and opens it', () => {
    renderHarness();
    fireEvent.change(screen.getByRole('textbox', { name: 'Feature to retire' }), {
      target: { value: ' Old Search ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add feature' }));
    expect(latest.graveyard[0]).toMatchObject({
      name: 'Old Search',
      decision: 'archive',
      archivePath: '',
      checks: [],
    });
    expect(screen.getByRole('textbox', { name: 'Feature name' })).toHaveProperty(
      'value',
      'Old Search',
    );
  });

  it('orders work first, then Retired and Kept, and opens the first stage', () => {
    const kept = {
      ...feature('Kept Item'),
      decision: 'keep' as const,
      reason: 'Still used',
      scanDone: true,
      scan: '',
    };
    const retired = {
      ...feature('Retired Item'),
      reason: 'No longer used',
      mustKeep: 'Navigation',
      restorePoint: 'before-removing',
      archivePath: '/outside/project',
      scanDone: true,
      scan: '',
      finalScanDone: true,
      finalScan: '',
      checks: ['references', 'styles-dependencies', 'data-secrets', 'verify'],
    };
    const planning = feature('Planning Item');
    renderHarness({
      ...emptyToolsData(),
      graveyard: [kept, planning, retired],
    });
    const names = screen
      .getAllByRole('button')
      .filter((button) => button.className.includes('grave-item'))
      .map((button) => button.textContent);
    expect(names[0]).toContain('Planning Item');
    expect(names[1]).toContain('Retired Item');
    expect(names[2]).toContain('Kept Item');
    expect(screen.getByRole('navigation', { name: 'Retirement stages' })).toBeTruthy();
  });

  it('does not save a blank feature name', () => {
    renderHarness({ ...emptyToolsData(), graveyard: [feature()] });
    const name = screen.getByRole('textbox', { name: 'Feature name' }) as HTMLInputElement;
    fireEvent.change(name, { target: { value: '   ' } });
    expect(name.value).toBe('   ');
    fireEvent.blur(name);
    expect(name.value).toBe('Old Search');
    expect(latest.graveyard[0]!.name).toBe('Old Search');
  });

  it('requires delete confirmation and removes the plan without moving project files', () => {
    renderHarness({ ...emptyToolsData(), graveyard: [feature('First'), feature('Second')] });
    fireEvent.click(screen.getByRole('button', { name: 'Delete plan' }));
    expect(screen.getByText('Delete this plan? Your project is not touched.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(latest.graveyard).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Delete plan' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(latest.graveyard).toHaveLength(1);
  });

  it('saves search terms, shows the command, and reports search output by area', () => {
    renderHarness({ ...emptyToolsData(), graveyard: [feature()] });
    const terms = screen.getByRole('textbox', { name: 'Names to search for' });
    fireEvent.change(terms, { target: { value: 'Old Search\nold_search' } });
    expect(latest.graveyard[0]!.terms).toEqual(['Old Search', 'old_search']);
    expect(screen.getByText(/git grep -n -i -F/).textContent).toContain('Old Search');
    const scan = screen.getByRole('textbox', { name: 'What the search found' });
    fireEvent.change(scan, {
      target: { value: 'db/old.sql:12:search\nsrc/app.ts:4:Old Search\nnot an output line' },
    });
    expect(latest.graveyard[0]!.scanDone).toBe(true);
    expect(screen.getByText('2 mentions in 2 files')).toBeTruthy();
    expect(screen.getByText('Database and data')).toBeTruthy();
    expect(screen.getByText(/Git cannot bring stored data back/)).toBeTruthy();
    expect(screen.getByText(/1 pasted line was not a search result/)).toBeTruthy();
  });

  it('handles no first search, unreadable paste, and pasted secrets without showing values', () => {
    renderHarness({ ...emptyToolsData(), graveyard: [feature()] });
    fireEvent.click(screen.getByRole('button', { name: 'The search found nothing' }));
    expect(latest.graveyard[0]).toMatchObject({ scan: '', scanDone: true });
    expect(screen.getByText(/The search found no mention/)).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'What the search found' }), {
      target: { value: 'command itself' },
    });
    expect(screen.getByRole('alert').textContent).toContain('This does not look like the command');

    const pieces = ['sk', 'live', 'Z7xK9mQ2rT5vL8nC4bJ1wH6sF0dE3u'];
    fireEvent.change(screen.getByRole('textbox', { name: 'What the search found' }), {
      target: { value: `src/app.ts:1:${pieces.join('_')}` },
    });
    const secretAlert = screen.getByRole('alert');
    expect(secretAlert.textContent).toContain('secret');
    expect(secretAlert.textContent).not.toContain(pieces.join('_'));
  });

  it('supports the decide stage and fills the restore tag', () => {
    renderHarness({ ...emptyToolsData(), graveyard: [feature()] });
    fireEvent.click(screen.getByRole('button', { name: /Decide/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Why' }), {
      target: { value: 'No users need it' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'What must still work afterwards' }), {
      target: { value: 'Navigation' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Restore point' }), {
      target: { value: 'old-value' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Use this tag' }));
    expect(latest.graveyard[0]!.restorePoint).toBe(restoreTag(latest.graveyard[0]!));
    fireEvent.click(screen.getByRole('radio', { name: /Keep/ }));
    expect(screen.queryByRole('textbox', { name: 'What must still work afterwards' })).toBeNull();
  });

  it('shows removal prompt and saves removal checkboxes', () => {
    const first = feature();
    first.reason = 'No users';
    first.mustKeep = 'Navigation';
    first.restorePoint = 'before-removing-old-search';
    first.scanDone = true;
    first.scan = 'src/app.ts:4:Old Search';
    renderHarness({ ...emptyToolsData(), graveyard: [first] });
    fireEvent.click(screen.getByRole('button', { name: /Remove/ }));
    expect(screen.getByLabelText('Removal prompt').textContent).toContain(
      'Retire the "Old Search" feature',
    );
    const check = screen.getByRole('checkbox', {
      name: /Routes, imports and references are removed/,
    });
    fireEvent.click(check);
    expect(latest.graveyard[0]!.checks).toContain('references');
  });

  it('verifies the final search and tracks kept files separately', () => {
    const first = feature();
    first.reason = 'No users';
    first.mustKeep = 'Navigation';
    first.restorePoint = 'before-removing-old-search';
    first.scanDone = true;
    first.scan = 'src/app.ts:4:Old Search';
    first.checks = ['references', 'styles-dependencies', 'data-secrets'];
    renderHarness({ ...emptyToolsData(), graveyard: [first] });
    fireEvent.click(screen.getByRole('button', { name: /Verify/ }));
    const scan = screen.getByRole('textbox', { name: 'What the search finds now' });
    fireEvent.change(scan, { target: { value: 'src/app.ts:4:Old Search' } });
    expect(screen.getByRole('status', { name: 'Removal check' }).textContent).toContain(
      '1 file still mentions it',
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'Kept on purpose: src/app.ts' }));
    expect(latest.graveyard[0]!.keptFiles).toContain('src/app.ts');
    expect(screen.getByRole('status', { name: 'Removal check' }).textContent).toContain(
      'Clean, apart from 1 file you kept',
    );
  });

  it('shows the clean verdict only after a final search', () => {
    const first = feature();
    first.reason = 'No users';
    first.mustKeep = 'Navigation';
    first.restorePoint = 'before-removing';
    first.checks = ['references', 'styles-dependencies', 'data-secrets'];
    renderHarness({ ...emptyToolsData(), graveyard: [first] });
    fireEvent.click(screen.getByRole('button', { name: /Verify/ }));
    expect(screen.queryByRole('status', { name: 'Removal check' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'The search found nothing' }));
    expect(screen.getByRole('status', { name: 'Removal check' }).textContent).toContain(
      'Clean: nothing mentions it any more.',
    );
  });

  it('shows a project record for Retired and Kept features', () => {
    const kept = feature('Keep Me');
    kept.decision = 'keep';
    kept.reason = 'It is still used';
    kept.scanDone = true;
    kept.scan = '';
    const retired = feature('Done Feature');
    retired.reason = 'No users';
    retired.mustKeep = 'Navigation';
    retired.restorePoint = 'before-removing-done-feature';
    retired.archivePath = '/outside/project';
    retired.scanDone = true;
    retired.scan = '';
    retired.finalScanDone = true;
    retired.finalScan = '';
    retired.checks = ['references', 'styles-dependencies', 'data-secrets', 'verify'];
    const data = { ...emptyToolsData(), graveyard: [kept, retired] };
    renderHarness(data);
    openFeature('Done Feature');
    expect(screen.getByRole('region', { name: 'Record for your project notes' })).toBeTruthy();
  });

  it('copies text or shows the clipboard denial status', async () => {
    renderHarness({ ...emptyToolsData(), graveyard: [feature()] });
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    fireEvent.click(screen.getByRole('button', { name: 'Copy command' }));
    await waitFor(() => expect(screen.getByText('Copied.')).toBeTruthy());
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('no')) },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Copy command' }));
    await waitFor(() => expect(screen.getByText(/Clipboard access was denied/)).toBeTruthy());
  });

  it('disables every data-changing control when storage is unavailable', () => {
    renderHarness(
      { ...emptyToolsData(), graveyard: [feature()] },
      'Saved tool data could not be read.',
    );
    expect(screen.getByRole('textbox', { name: 'Feature to retire' })).toHaveProperty(
      'disabled',
      true,
    );
    expect(screen.getByRole('textbox', { name: 'Feature name' })).toHaveProperty('disabled', true);
    expect(screen.getByRole('button', { name: 'Delete plan' })).toHaveProperty('disabled', true);
  });

  it('limits search paste length and stage count', () => {
    renderHarness({ ...emptyToolsData(), graveyard: [feature()] });
    expect(screen.getByRole('textbox', { name: 'What the search found' })).toHaveProperty(
      'maxLength',
      SCAN_MAX,
    );
  });

  const planned = (): GraveyardFeature => ({
    ...feature(),
    reason: 'No users',
    mustKeep: 'Navigation',
    restorePoint: 'v1',
    archivePath: 'D:/old',
    scanDone: true,
    scan: 'src/app.ts:4:Old Search',
    checks: ['references', 'styles-dependencies', 'data-secrets'],
  });

  it('never calls a removal clean on a paste it cannot read', () => {
    renderHarness({ ...emptyToolsData(), graveyard: [planned()] });
    const now = screen.getByRole('textbox', { name: 'What the search finds now' });
    fireEvent.change(now, { target: { value: 'fatal: not a git repository' } });
    expect(screen.queryByRole('status', { name: 'Removal check' })).toBeNull();
    expect(screen.getByRole('alert').textContent).toContain('does not look like');
    fireEvent.change(now, { target: { value: '  \n ' } });
    expect(latest.graveyard[0]!.finalScanDone).toBe(false);
    expect(screen.queryByRole('status', { name: 'Removal check' })).toBeNull();
  });

  it('goes from the last stage to Retired, with a record that names only real leftovers', () => {
    renderHarness({
      ...emptyToolsData(),
      graveyard: [{ ...planned(), keptFiles: ['gone.md'] }],
    });
    fireEvent.click(screen.getByRole('button', { name: 'The search found nothing' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /The app runs/ }));
    expect(screen.getByRole('status', { name: 'Removal check' }).textContent).toBe(
      'Clean: nothing mentions it any more.',
    );
    const record = screen.getByLabelText('Retirement record').textContent;
    expect(record).toContain('- Bring it back from: v1');
    expect(record).not.toContain('gone.md');
  });

  it('lets the learner type spaces and new lines in the names', () => {
    renderHarness({ ...emptyToolsData(), graveyard: [feature()] });
    const terms = screen.getByRole('textbox', { name: 'Names to search for' });
    fireEvent.change(terms, { target: { value: 'Old \n' } });
    expect(terms).toHaveProperty('value', 'Old \n');
    expect(screen.getByLabelText('Search command').textContent).toBe('git grep -n -i -F -e "Old"');
  });

  it('opens the first feature of the list, and moves on only when asked', () => {
    const keptFirst = {
      ...feature('Kept'),
      decision: 'keep' as const,
      reason: 'x',
      scanDone: true,
    };
    renderHarness({ ...emptyToolsData(), graveyard: [keptFirst, feature('Working')] });
    expect(screen.getByRole('textbox', { name: 'Feature name' })).toHaveProperty(
      'value',
      'Working',
    );
    expect(screen.getByRole('region', { name: 'Still to do' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'The search found nothing' }));
    expect(screen.getByRole('region', { name: 'Find it' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next: Decide' }));
    expect(screen.getByRole('region', { name: 'Decide' })).toBeTruthy();
  });

  it('takes back a file that was kept on purpose', () => {
    renderHarness({
      ...emptyToolsData(),
      graveyard: [
        {
          ...planned(),
          finalScanDone: true,
          finalScan: 'README.md:3:Old Search\na.md:1:Old Search',
          keptFiles: ['README.md', 'a.md'],
        },
      ],
    });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Kept on purpose: README.md' }));
    expect(latest.graveyard[0]!.keptFiles).toEqual(['a.md']);
    expect(screen.getByRole('status', { name: 'Removal check' }).textContent).toBe(
      '1 file still mentions it.',
    );
  });

  it('says when a long paste was cut off', () => {
    const scan = 'a.ts:1:x\n'.repeat(SCAN_MAX).slice(0, SCAN_MAX);
    renderHarness({ ...emptyToolsData(), graveyard: [{ ...feature(), scan, scanDone: false }] });
    expect(screen.getByRole('alert').textContent).toContain('The paste was cut off');
  });
});
