import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AudioOutputUnavailableError,
  DEFAULT_AUDIO_PREFERENCES,
  setAudioOutput,
  updateAudioSettings,
} from './audio-settings.js';
import { browserVoiceAudio, splitSpeech } from './voice-audio.js';

afterEach(() => {
  updateAudioSettings(DEFAULT_AUDIO_PREFERENCES, null);
  vi.unstubAllGlobals();
});

describe('a long recording', () => {
  it('is cut at quiet moments, and nothing is lost', () => {
    const samples = new Float32Array(16_000 * 70).fill(0.3);
    samples.fill(0, 16_000 * 20, 16_000 * 20 + 3_200);
    const parts = splitSpeech(samples);
    expect(parts.length).toBe(3);
    expect(parts.every(({ length }) => length <= 16_000 * 29)).toBe(true);
    expect(parts.reduce((sum, { length }) => sum + length, 0)).toBe(samples.length);
    expect(Math.abs(parts[0]!.length / 16_000 - 20)).toBeLessThan(0.3);
  });

  it('is left alone when it is short', () => {
    const samples = new Float32Array(16_000);
    expect(splitSpeech(samples)).toEqual([samples]);
  });

  it('routes audio only when a specific output was selected', async () => {
    const setSinkId = vi.fn().mockResolvedValue(undefined);
    const context = { setSinkId };

    await setAudioOutput(context, '');
    expect(setSinkId).not.toHaveBeenCalled();

    await setAudioOutput(context, 'headphones');
    expect(setSinkId).toHaveBeenCalledExactlyOnceWith('headphones');
  });

  it('reports an unavailable selected output', async () => {
    const context = { setSinkId: vi.fn().mockRejectedValue(new Error('device missing')) };

    await expect(setAudioOutput(context, 'headphones')).rejects.toBeInstanceOf(
      AudioOutputUnavailableError,
    );
  });

  it('keeps Tutor voice volume preferences when ducking speech', () => {
    const gain = { value: 0, setTargetAtTime: vi.fn() };
    const gainNode = { gain, connect: vi.fn() };
    class FakeAudioContext {
      readonly currentTime = 0;
      readonly destination = {};
      state = 'running';
      createGain() {
        return gainNode;
      }
      close() {
        this.state = 'closed';
        return Promise.resolve();
      }
    }

    vi.stubGlobal('AudioContext', FakeAudioContext);
    updateAudioSettings({ volume: 50 }, null);
    const player = browserVoiceAudio.createPlayer({
      speak: async () => new Uint8Array(),
      onStart: vi.fn(),
      onSentence: vi.fn(),
      onDone: vi.fn(),
      onError: vi.fn(),
    });

    expect(gain.value).toBe(0.5);
    player.soften(true);
    expect(gain.setTargetAtTime).toHaveBeenLastCalledWith(0.05, 0, 0.02);
    updateAudioSettings({ volume: 80 }, null);
    expect(gain.setTargetAtTime.mock.calls.at(-1)?.[0]).toBeCloseTo(0.08);
    player.soften(false);
    expect(gain.setTargetAtTime).toHaveBeenLastCalledWith(0.8, 0, 0.02);
    player.stop();
  });
});
