// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IPC_SCHEMA_VERSION, type LessonAudioStatus } from '@learn-to-vibe-code/shared';
import { DEFAULT_AUDIO_PREFERENCES, updateAudioSettings } from './audio-settings.js';
import { LessonListenControls } from './LessonListenControls.js';

interface FakeSource {
  buffer: unknown;
  onended: (() => void) | null;
  readonly connect: ReturnType<typeof vi.fn>;
  readonly start: ReturnType<typeof vi.fn>;
}

interface FakeGain {
  readonly gain: {
    value: number;
    readonly setTargetAtTime: ReturnType<typeof vi.fn>;
  };
  readonly connect: ReturnType<typeof vi.fn>;
}

/** Web Audio stand-in: records every queued sentence on one context. */
class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  state: 'running' | 'suspended' | 'closed' = 'running';
  currentTime = 0;
  readonly destination = {};
  readonly sources: FakeSource[] = [];
  readonly gains: FakeGain[] = [];
  readonly suspend = vi.fn(async () => {
    this.state = 'suspended';
  });
  readonly resume = vi.fn(async () => {
    this.state = 'running';
  });
  readonly close = vi.fn(async () => {
    this.state = 'closed';
  });
  readonly decodeAudioData = vi.fn(async () => ({ duration: 2 }));
  constructor() {
    FakeAudioContext.instances.push(this);
  }
  createBufferSource(): FakeSource {
    const source: FakeSource = { buffer: null, onended: null, connect: vi.fn(), start: vi.fn() };
    this.sources.push(source);
    return source;
  }
  createGain(): FakeGain {
    const gain: FakeGain = {
      gain: { value: 1, setTargetAtTime: vi.fn() },
      connect: vi.fn(),
    };
    this.gains.push(gain);
    return gain;
  }
}

const sentences = ['First sentence.', 'Second sentence.', 'Third sentence.'];
const status = (state: LessonAudioStatus['state']): LessonAudioStatus => ({
  state,
  downloadedBytes: 0,
  totalBytes: 1,
  error: null,
});

const installApi = (voice: LessonAudioStatus['state']) => {
  const speakLessonSentence = vi.fn<(request: unknown) => Promise<unknown>>(async () => ({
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
  FakeAudioContext.instances = [];
  vi.stubGlobal('AudioContext', FakeAudioContext);
});

afterEach(() => {
  cleanup();
  updateAudioSettings(DEFAULT_AUDIO_PREFERENCES, null);
  vi.unstubAllGlobals();
});

const context = () => FakeAudioContext.instances[0]!;

describe('LessonListenControls', () => {
  it('queues sentences back to back on one audio stream, with pause and resume', async () => {
    const { speakLessonSentence } = installApi('ready');
    const { container } = render(<LessonListenControls lessonId="week-1-day-1" sectionId="a" />);
    const controls = within(container);

    await act(async () => {
      fireEvent.click(controls.getByRole('button', { name: /Listen/ }));
    });
    // Up to 20 s of speech is queued ahead on a single context: no new stream per sentence.
    await vi.waitFor(() => expect(context().sources).toHaveLength(3));
    expect(FakeAudioContext.instances).toHaveLength(1);
    const starts = context().sources.map((source) => source.start.mock.calls[0]![0] as number);
    expect(starts[1]).toBeGreaterThan(starts[0]! + 2);
    expect(starts[2]).toBeGreaterThan(starts[1]! + 2);
    expect(controls.getByText('1 of 3')).toBeTruthy();
    expect(controls.getByText('First sentence.')).toBeTruthy();
    expect(speakLessonSentence).toHaveBeenCalledWith({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {
        lessonId: 'week-1-day-1',
        sectionId: 'a',
        stepOutroMode: 'manual',
        index: 0,
        speed: 1,
      },
    });

    fireEvent.click(controls.getByRole('button', { name: /Pause/ }));
    expect(context().suspend).toHaveBeenCalled();
    fireEvent.click(controls.getByRole('button', { name: /Resume/ }));
    expect(context().resume).toHaveBeenCalled();

    await act(async () => {
      context().sources[0]!.onended?.();
    });
    await vi.waitFor(() => expect(controls.getByText('2 of 3')).toBeTruthy());
    expect(controls.getByText('Second sentence.')).toBeTruthy();

    await act(async () => {
      context().sources[1]!.onended?.();
      context().sources[2]!.onended?.();
    });
    await vi.waitFor(() =>
      expect(controls.getByRole('button', { name: /Listen again/ })).toBeTruthy(),
    );
    expect(context().close).toHaveBeenCalled();
  });

  it('asks the voice for the chosen speed instead of speeding up the audio', async () => {
    const { speakLessonSentence } = installApi('ready');
    const { container } = render(<LessonListenControls lessonId="week-1-day-1" sectionId="a" />);
    const controls = within(container);

    fireEvent.change(controls.getByRole('combobox', { name: 'Reading speed' }), {
      target: { value: '1.2' },
    });
    await act(async () => {
      fireEvent.click(controls.getByRole('button', { name: /Listen/ }));
    });
    await vi.waitFor(() => expect(speakLessonSentence).toHaveBeenCalled());
    expect(speakLessonSentence.mock.calls[0]![0]).toMatchObject({ payload: { speed: 1.2 } });
  });

  it('applies volume preference changes during lesson playback', async () => {
    installApi('ready');
    const { container } = render(<LessonListenControls lessonId="week-1-day-1" sectionId="a" />);
    const controls = within(container);

    await act(async () => {
      fireEvent.click(controls.getByRole('button', { name: /Listen/ }));
    });
    await vi.waitFor(() => expect(context().sources).toHaveLength(3));
    expect(context().gains[0]!.gain.value).toBe(0.8);

    updateAudioSettings({ volume: 35 }, null);
    expect(context().gains[0]!.gain.setTargetAtTime).toHaveBeenLastCalledWith(0.35, 0, 0.02);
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
