import { useSyncExternalStore } from 'react';

export interface LargeRequestWarningSettings {
  readonly enabled: boolean;
  readonly characterLimit: number;
}

interface WarningSnapshot {
  readonly settings: LargeRequestWarningSettings;
  readonly error: string | null;
}

const storageKey = 'learn-to-vibe-code:large-request-warning:v1';
const defaults: LargeRequestWarningSettings = { enabled: true, characterLimit: 8000 };
const serverSnapshot: WarningSnapshot = { settings: defaults, error: null };
const listeners = new Set<() => void>();

const isSettings = (value: unknown): value is LargeRequestWarningSettings =>
  typeof value === 'object' &&
  value !== null &&
  'enabled' in value &&
  typeof value.enabled === 'boolean' &&
  'characterLimit' in value &&
  typeof value.characterLimit === 'number' &&
  Number.isSafeInteger(value.characterLimit) &&
  value.characterLimit >= 1000 &&
  value.characterLimit <= 20_000;

export const loadLargeRequestWarningSettings = (
  storage?: Pick<Storage, 'getItem'> | null,
): WarningSnapshot => {
  let source = storage;
  if (source === undefined) {
    try {
      source = typeof window === 'undefined' ? null : window.localStorage;
    } catch {
      return { settings: defaults, error: 'Request warning settings could not be accessed.' };
    }
  }
  if (source === null) return serverSnapshot;

  try {
    const stored = source.getItem(storageKey);
    if (stored === null) return serverSnapshot;
    const parsed: unknown = JSON.parse(stored);
    return isSettings(parsed)
      ? { settings: parsed, error: null }
      : { settings: defaults, error: 'Saved request warning settings are invalid.' };
  } catch {
    return { settings: defaults, error: 'Saved request warning settings could not be read.' };
  }
};

let snapshot = loadLargeRequestWarningSettings();

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const updateLargeRequestWarningSettings = (
  update: Partial<LargeRequestWarningSettings>,
  storage?: Pick<Storage, 'setItem'> | null,
): WarningSnapshot => {
  const settings = { ...snapshot.settings, ...update };
  if (!isSettings(settings)) {
    snapshot = { settings: snapshot.settings, error: 'Choose a threshold from 1,000 to 20,000.' };
    for (const listener of listeners) listener();
    return snapshot;
  }

  let destination = storage;
  let error: string | null = null;
  if (destination === undefined) {
    try {
      destination = typeof window === 'undefined' ? null : window.localStorage;
    } catch {
      error = 'Request warning settings apply now but could not be saved.';
    }
  }
  if (destination !== null && destination !== undefined) {
    try {
      destination.setItem(storageKey, JSON.stringify(settings));
    } catch {
      error = 'Request warning settings apply now but could not be saved.';
    }
  }

  snapshot = { settings, error };
  for (const listener of listeners) listener();
  return snapshot;
};

export const shouldWarnAboutLargeRequest = (
  content: string,
  settings: LargeRequestWarningSettings,
): boolean => settings.enabled && content.trim().length >= settings.characterLimit;

export const useLargeRequestWarningSettings = (): WarningSnapshot & {
  update: typeof updateLargeRequestWarningSettings;
} => {
  const state = useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => serverSnapshot,
  );
  return { ...state, update: updateLargeRequestWarningSettings };
};
