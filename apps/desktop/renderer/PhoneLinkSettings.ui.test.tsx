// @vitest-environment jsdom
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IPC_SCHEMA_VERSION, type MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import { PhoneLinkSettings } from './PhoneLinkSettings.js';
import type { PhoneLinkSettingsApi } from './settings-preferences.js';

afterEach(cleanup);

const lessons = ['week-1-day-1', 'week-1-day-2', 'week-1-day-3'].map(
  (id) => ({ id }) as MarkdownLessonCatalogEntry,
);

describe('Phone app settings', () => {
  it('shows a QR code that carries the passed lessons', async () => {
    const api = {
      listLessons: vi.fn(async () => ({ schemaVersion: IPC_SCHEMA_VERSION, payload: { lessons } })),
      listLessonScores: vi.fn(async () => ({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {
          summaries: [
            {
              lessonId: 'week-1-day-1',
              bestScore: 80,
              passed: true,
              attempts: 1,
              lastSubmittedAt: null,
            },
            {
              lessonId: 'week-1-day-2',
              bestScore: 40,
              passed: false,
              attempts: 2,
              lastSubmittedAt: null,
            },
          ],
        },
      })),
    } as unknown as PhoneLinkSettingsApi;

    const { container } = render(<PhoneLinkSettings api={api} />);
    const panel = within(container);

    const qr = await vi.waitFor(() => panel.getByRole('img', { name: 'Phone link code' }));
    expect(qr.querySelector('path')?.getAttribute('d')).toMatch(/^M\d+ \d+h1v1h-1z/);
    expect(panel.getByText(/1 of 3 lessons passed/)).toBeTruthy();
  });
});
