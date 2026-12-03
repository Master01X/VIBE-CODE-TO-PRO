// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IPC_SCHEMA_VERSION, SPEC_PACK_PHASES } from '@learn-to-vibe-code/shared';
import { SpecPackScreen } from './SpecPackScreen.js';
import type { SpecPackApi } from './spec-pack-api.js';
import type { ScorerTestApi } from './scorer-test.js';
import type { TutorTestApi } from './tutor-test.js';

const api: SpecPackApi = {
  getSpecPack: vi.fn(async () => ({ schemaVersion: IPC_SCHEMA_VERSION, payload: { pack: null } })),
  saveSpecPack: vi.fn(async () => {
    throw new Error('Unexpected save.');
  }),
  exportSpecPack: vi.fn(async () => {
    throw new Error('Unexpected export.');
  }),
} as unknown as SpecPackApi;

const renderSpecPack = () =>
  render(
    <SpecPackScreen
      api={api}
      tutorApi={{} as TutorTestApi}
      scorerApi={{} as ScorerTestApi}
      onCompleted={vi.fn()}
      catalog={[]}
      lessonProgress={[]}
      onOpenLesson={vi.fn()}
    />,
  );

afterEach(cleanup);

describe('Spec Pack work areas', () => {
  it('lists every work area, opens one on its own page and goes back to all of them', async () => {
    renderSpecPack();
    const nav = within(screen.getByRole('navigation', { name: 'Project work areas' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Spec Pack' })).toBeTruthy();
    expect(nav.getAllByRole('button')).toHaveLength(SPEC_PACK_PHASES.length);
    await screen.findByText(/of 8 outputs/);

    const first = SPEC_PACK_PHASES[0]!;
    fireEvent.click(nav.getByRole('button', { name: new RegExp(first.label) }));
    expect(screen.queryByRole('navigation', { name: 'Project work areas' })).toBeNull();
    expect(screen.getByRole('heading', { level: 1 }).textContent).not.toBe('Spec Pack');

    fireEvent.click(screen.getByRole('button', { name: '← All work areas' }));
    expect(screen.getByRole('navigation', { name: 'Project work areas' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Spec Pack' })).toBeTruthy();
  });
});
