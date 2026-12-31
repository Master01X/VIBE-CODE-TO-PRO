import { useSyncExternalStore } from 'react';

export interface AudioPreferences {
  readonly volume: number;
  readonly outputDeviceId: string;
}

export interface AudioSettingsSnapshot {
  readonly preferences: AudioPreferences;
  readonly error: string | null;
}

export const DEFAULT_AUDIO_PREFERENCES: AudioPreferences = {
  volume: 80,
  outputDeviceId: '',
};

const storageKey = 'learn-to-vibe-code:audio:v1';
const serverSnapshot: AudioSettingsSnapshot = {
  preferences: DEFAULT_AUDIO_PREFERENCES,
  error: null,
};
const listeners = new Set<() => void>();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isAudioPreferences = (value: unknown): value is AudioPreferences =>
  isRecord(value) &&
  typeof value.volume === 'number' &&
  Number.isInteger(value.volume) &&
  value.volume >= 0 &&
  value.volume <= 100 &&
  typeof value.outputDeviceId === 'string';

export const loadAudioSettings = (
  storage?: Pick<Storage, 'getItem'> | null,
): AudioSettingsSnapshot => {
  let source = storage;
  if (source === undefined) {
    try {
      source = typeof window === 'undefined' ? null : window.localStorage;
    } catch {
      return {
        preferences: DEFAULT_AUDIO_PREFERENCES,
        error: 'Audio settings could not be accessed.',
      };
    }
  }
  if (source === null) return serverSnapshot;

  try {
    const stored = source.getItem(storageKey);
    if (stored === null) return serverSnapshot;

    const parsed: unknown = JSON.parse(stored);
    if (!isAudioPreferences(parsed)) {
      return {
        preferences: DEFAULT_AUDIO_PREFERENCES,
        error: 'Saved audio settings are invalid. Choose an option to replace them.',
      };
    }

    return { preferences: parsed, error: null };
  } catch {
    return {
      preferences: DEFAULT_AUDIO_PREFERENCES,
      error: 'Saved audio settings could not be read. Choose an option to replace them.',
    };
  }
};

let snapshot = loadAudioSettings();

export const getAudioSettingsSnapshot = (): AudioSettingsSnapshot => snapshot;

export const subscribeAudioSettings = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const updateAudioSettings = (
  update: Partial<AudioPreferences>,
  storage?: Pick<Storage, 'setItem'> | null,
): AudioSettingsSnapshot => {
  const preferences: AudioPreferences = {
    volume:
      update.volume !== undefined &&
      Number.isInteger(update.volume) &&
      update.volume >= 0 &&
      update.volume <= 100
        ? update.volume
        : snapshot.preferences.volume,
    outputDeviceId:
      typeof update.outputDeviceId === 'string'
        ? update.outputDeviceId
        : snapshot.preferences.outputDeviceId,
  };
  let error: string | null = null;
  let destination = storage;

  if (destination === undefined) {
    try {
      destination = typeof window === 'undefined' ? null : window.localStorage;
    } catch {
      error = 'Audio settings apply now but could not be saved.';
    }
  }

  if (destination !== null && destination !== undefined) {
    try {
      destination.setItem(storageKey, JSON.stringify(preferences));
    } catch {
      error = 'Audio settings apply now but could not be saved.';
    }
  }

  snapshot = { preferences, error };
  for (const listener of listeners) listener();
  return snapshot;
};

export const useAudioSettings = (): AudioSettingsSnapshot & {
  readonly update: typeof updateAudioSettings;
} => {
  const state = useSyncExternalStore(
    subscribeAudioSettings,
    getAudioSettingsSnapshot,
    () => serverSnapshot,
  );
  return { ...state, update: updateAudioSettings };
};

export class AudioOutputUnavailableError extends Error {
  constructor() {
    super('The selected audio output is unavailable. Choose another device in Audio settings.');
    this.name = 'AudioOutputUnavailableError';
  }
}

export const supportsAudioOutputSelection = (): boolean =>
  typeof AudioContext !== 'undefined' &&
  typeof Reflect.get(AudioContext.prototype, 'setSinkId') === 'function';

export const setAudioOutput = async (context: object, outputDeviceId: string): Promise<void> => {
  if (outputDeviceId.length === 0) return;

  const setSinkId: unknown = Reflect.get(context, 'setSinkId');
  if (typeof setSinkId !== 'function') throw new AudioOutputUnavailableError();

  try {
    await Reflect.apply(setSinkId, context, [outputDeviceId]);
  } catch {
    throw new AudioOutputUnavailableError();
  }
};

export const playAudioTestTone = async (preferences: AudioPreferences): Promise<void> => {
  const context = new AudioContext();
  try {
    await setAudioOutput(context, preferences.outputDeviceId);
    await context.resume();

    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime((preferences.volume / 100) * 0.2, now + 0.04);
    gain.gain.setValueAtTime((preferences.volume / 100) * 0.2, now + 0.22);
    gain.gain.linearRampToValueAtTime(0, now + 0.28);
    oscillator.frequency.value = 660;
    oscillator.connect(gain);
    gain.connect(context.destination);

    await new Promise<void>((resolve, reject) => {
      oscillator.onended = () => {
        void context.close().then(resolve, reject);
      };
      try {
        oscillator.start(now);
        oscillator.stop(now + 0.3);
      } catch (error) {
        reject(error);
      }
    });
  } catch (error) {
    if (context.state !== 'closed') void context.close();
    throw error;
  }
};
