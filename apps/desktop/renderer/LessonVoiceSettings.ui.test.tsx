// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IPC_SCHEMA_VERSION, type LessonAudioStatus } from '@learn-to-vibe-code/shared';
import { LessonVoiceSettings } from './LessonVoiceSettings.js';
import {
  DEFAULT_LESSON_VOICE_PREFERENCES,
  getLessonVoicePreferencesSnapshot,
  updateLessonVoicePreferences,
} from './lesson-voice-preferences.js';
import type { LessonVoiceSettingsApi } from './settings-preferences.js';

afterEach(() => {
  cleanup();
  updateLessonVoicePreferences(DEFAULT_LESSON_VOICE_PREFERENCES, null);
});

const TOTAL = 163_000_000;
const response = (payload: LessonAudioStatus) => ({ schemaVersion: IPC_SCHEMA_VERSION, payload });
const status = (
  state: LessonAudioStatus['state'],
  downloadedBytes = 0,
  error: LessonAudioStatus['error'] = null,
): LessonAudioStatus => ({ state, downloadedBytes, totalBytes: TOTAL, error });

const createApi = (initial: LessonAudioStatus) => {
  let current = initial;
  const api = {
    getLessonAudioStatus: vi.fn(async () => response(current)),
    downloadLessonAudio: vi.fn(async () => {
      current = status('downloading', 40_000_000);
      return response(current);
    }),
    cancelLessonAudioDownload: vi.fn(async () => response((current = status('not_installed')))),
    removeLessonAudio: vi.fn(async () => response((current = status('not_installed')))),
  } satisfies LessonVoiceSettingsApi;
  return { api, finish: () => (current = status('ready', TOTAL)) };
};

describe('Lesson voice settings', () => {
  it('downloads the voice with progress, then offers to remove it', async () => {
    const { api, finish } = createApi(status('not_installed'));
    const { container } = render(<LessonVoiceSettings api={api} />);
    const panel = within(container);

    const download = await vi.waitFor(() =>
      panel.getByRole('button', { name: 'Download voice (163 MB)' }),
    );
    await act(async () => {
      fireEvent.click(download);
    });
    expect(panel.getByRole('progressbar', { name: 'Lesson voice download' })).toBeTruthy();
    expect(panel.getByText('40 MB of 163 MB · 25%')).toBeTruthy();

    finish();
    await vi.waitFor(() => expect(panel.getByText('Installed')).toBeTruthy(), { timeout: 2_000 });
    await act(async () => {
      fireEvent.click(panel.getByRole('button', { name: 'Remove voice' }));
    });
    expect(api.removeLessonAudio).toHaveBeenCalledTimes(1);
    expect(panel.getByRole('button', { name: 'Download voice (163 MB)' })).toBeTruthy();
  });

  it('explains a failed download in plain words', async () => {
    const { api } = createApi(status('error', 0, 'checksum_mismatch'));
    const { container } = render(<LessonVoiceSettings api={api} />);

    const alert = await vi.waitFor(() => within(container).getByRole('alert'));
    expect(alert.textContent).toContain('did not match the expected files');
  });

  it('lets learners enable auto-read and choose whether to confirm each step', () => {
    const { api } = createApi(status('ready', TOTAL));
    const { container } = render(<LessonVoiceSettings api={api} />);
    const panel = within(container);
    const toggle = panel.getByRole('checkbox', { name: 'Auto-read the next lesson step' });
    const mode = panel.getByRole('combobox', { name: 'When a step ends' });

    expect((toggle as HTMLInputElement).checked).toBe(false);
    expect((mode as HTMLSelectElement).disabled).toBe(true);
    expect((mode as HTMLSelectElement).value).toBe('ask');

    fireEvent.click(toggle);
    fireEvent.change(mode, { target: { value: 'automatic' } });

    expect((mode as HTMLSelectElement).disabled).toBe(false);
    expect(getLessonVoicePreferencesSnapshot().preferences).toEqual({
      autoAdvance: true,
      autoAdvanceMode: 'automatic',
    });
  });
});
