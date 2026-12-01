// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IPC_SCHEMA_VERSION, type LessonAudioStatus } from '@learn-to-vibe-code/shared';
import { LessonListenControls } from './LessonListenControls.js';

class FakeAudio {
  static instances: FakeAudio[] = [];
  playbackRate = 1;
  preservesPitch = false;
  onended: (() => void) | null = null;
  readonly play = vi.fn(async () => undefined);
  readonly pause = vi.fn();
  constructor(readonly src: string) {
    FakeAudio.instances.push(this);
  }
}

const sentences = ['First sentence.', 'Second sentence.'];
const status = (state: LessonAudioStatus['state']): LessonAudioStatus => ({
  state,
  downloadedBytes: 0,
  totalBytes: 1,
  error: null,
});

const installApi = (voice: LessonAudioStatus['state']) => {
  const speakLessonSentence = vi.fn(async () => ({
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { wav: new Uint8Array([82, 73, 70, 70]) },
  }));
  Object.assign(window, {
    learnToVibeCode: {
      getLessonAudioSentences: vi.fn(async () => ({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { sentences },
      })),
      getLessonAudioStatus: vi.fn(async () => ({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: status(voice),
      })),
      speakLessonSentence,
    },
  });
  return { speakLessonSentence };
};

beforeEach(() => {
  FakeAudio.instances = [];
  vi.stubGlobal('Audio', FakeAudio);
  URL.createObjectURL = vi.fn(() => 'blob:sentence');
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('LessonListenControls', () => {
  it('reads the step with the Vibely voice, sentence by sentence, with pause and resume', async () => {
    const { speakLessonSentence } = installApi('ready');
    const { container } = render(<LessonListenControls lessonId="week-1-day-1" sectionId="a" />);
    const controls = within(container);

    await act(async () => {
      fireEvent.click(controls.getByRole('button', { name: /Listen/ }));
    });
    await vi.waitFor(() => expect(FakeAudio.instances).toHaveLength(1));
    expect(controls.getByText('1 of 2')).toBeTruthy();
    expect(speakLessonSentence).toHaveBeenCalledWith({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { lessonId: 'week-1-day-1', sectionId: 'a', index: 0 },
    });

    fireEvent.click(controls.getByRole('button', { name: /Pause/ }));
    expect(FakeAudio.instances[0]!.pause).toHaveBeenCalled();
    fireEvent.click(controls.getByRole('button', { name: /Resume/ }));

    await act(async () => {
      FakeAudio.instances[0]!.onended?.();
    });
    await vi.waitFor(() => expect(FakeAudio.instances).toHaveLength(2));
    expect(controls.getByText('2 of 2')).toBeTruthy();

    await act(async () => {
      FakeAudio.instances[1]!.onended?.();
    });
    await vi.waitFor(() =>
      expect(controls.getByRole('button', { name: /Listen again/ })).toBeTruthy(),
    );
  });

  it('applies the chosen speed without changing pitch', async () => {
    installApi('ready');
    const { container } = render(<LessonListenControls lessonId="week-1-day-1" sectionId="a" />);
    const controls = within(container);

    fireEvent.change(controls.getByRole('combobox', { name: 'Reading speed' }), {
      target: { value: '1.2' },
    });
    await act(async () => {
      fireEvent.click(controls.getByRole('button', { name: /Listen/ }));
    });
    await vi.waitFor(() => expect(FakeAudio.instances).toHaveLength(1));
    expect(FakeAudio.instances[0]!.playbackRate).toBe(1.2);
    expect(FakeAudio.instances[0]!.preservesPitch).toBe(true);
  });

  it('falls back to the Windows voice when the Vibely voice is not downloaded', async () => {
    installApi('not_installed');
    const speak = vi.fn();
    vi.stubGlobal('speechSynthesis', {
      speak,
      cancel: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      getVoices: () => [],
    });
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      class {
        rate = 1;
        constructor(readonly text: string) {}
      },
    );
    const { container } = render(<LessonListenControls lessonId="week-1-day-1" sectionId="a" />);
    const controls = within(container);

    await act(async () => {
      fireEvent.click(controls.getByRole('button', { name: /Listen/ }));
    });
    await vi.waitFor(() => expect(speak).toHaveBeenCalledTimes(1));
    expect((speak.mock.calls[0]![0] as { text: string }).text).toBe('First sentence.');
    expect(controls.getByText(/Windows voice/)).toBeTruthy();
  });
});
