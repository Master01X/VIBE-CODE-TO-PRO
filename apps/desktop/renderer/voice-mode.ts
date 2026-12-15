/** `free`: just talk. `hold`: the microphone only hears while the button is held. */
export type VoiceMode = 'free' | 'hold';

const KEY = 'vibely.voice-chat.mode';

export const readVoiceMode = (): VoiceMode => {
  try {
    return window.localStorage.getItem(KEY) === 'hold' ? 'hold' : 'free';
  } catch {
    return 'free';
  }
};

export const saveVoiceMode = (mode: VoiceMode): void => {
  try {
    window.localStorage.setItem(KEY, mode);
  } catch {
    // The choice then lasts until the screen is closed.
  }
};
