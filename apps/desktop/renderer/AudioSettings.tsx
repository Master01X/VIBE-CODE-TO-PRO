import { useEffect, useState } from 'react';
import {
  AudioOutputUnavailableError,
  DEFAULT_AUDIO_PREFERENCES,
  playAudioTestTone,
  supportsAudioOutputSelection,
  useAudioSettings,
} from './audio-settings.js';

type DeviceState = 'loading' | 'ready' | 'unsupported' | 'error';

export const AudioSettings = () => {
  const { preferences, error, update } = useAudioSettings();
  const [devices, setDevices] = useState<readonly MediaDeviceInfo[]>([]);
  const [deviceState, setDeviceState] = useState<DeviceState>('loading');
  const [testState, setTestState] = useState<
    | { readonly status: 'idle' }
    | { readonly status: 'playing' }
    | { readonly status: 'error'; readonly message: string }
  >({ status: 'idle' });
  const canSelectOutput = supportsAudioOutputSelection();

  useEffect(() => {
    const mediaDevices = navigator.mediaDevices;
    if (!canSelectOutput) {
      setDeviceState('unsupported');
      return;
    }
    if (!mediaDevices || typeof mediaDevices.enumerateDevices !== 'function') {
      setDeviceState('unsupported');
      return;
    }

    let active = true;
    const refresh = async (): Promise<void> => {
      try {
        const available = await mediaDevices.enumerateDevices();
        if (!active) return;
        setDevices(available.filter((device) => device.kind === 'audiooutput'));
        setDeviceState('ready');
      } catch {
        if (active) setDeviceState('error');
      }
    };

    void refresh();
    mediaDevices.addEventListener('devicechange', refresh);
    return () => {
      active = false;
      mediaDevices.removeEventListener('devicechange', refresh);
    };
  }, [canSelectOutput]);

  const playTestTone = async (): Promise<void> => {
    if (testState.status === 'playing') return;
    setTestState({ status: 'playing' });
    try {
      await playAudioTestTone(preferences);
      setTestState({ status: 'idle' });
    } catch (reason) {
      setTestState({
        status: 'error',
        message:
          reason instanceof AudioOutputUnavailableError
            ? reason.message
            : 'The test sound could not be played. Check the selected output and try again.',
      });
    }
  };

  const unavailableOutput =
    preferences.outputDeviceId.length > 0 &&
    !devices.some((device) => device.deviceId === preferences.outputDeviceId);

  return (
    <div className="settings-category" id="settings-audio">
      <section className="pn">
        <div className="ph">
          <span>Audio</span>
          <span className="tag ok">Saved on this PC</span>
        </div>
        <div className="pb">
          <p className="mu sm">
            Adjust lesson reading and Tutor voice replies. These preferences stay on this PC and are
            not included in backups.
          </p>
          <div className="r settings-preference-row settings-audio-volume">
            <label className="sp" htmlFor="audio-volume">
              Playback volume
            </label>
            <div className="settings-volume-control">
              <input
                id="audio-volume"
                type="range"
                min={0}
                max={100}
                step={5}
                value={preferences.volume}
                aria-valuetext={`${preferences.volume}%`}
                onChange={(event) => update({ volume: Number(event.currentTarget.value) })}
              />
              <output htmlFor="audio-volume">{preferences.volume}%</output>
            </div>
          </div>
          <div className="r settings-preference-row">
            <label className="sp" htmlFor="audio-output-device">
              Output device
            </label>
            <select
              className="in settings-preference-select"
              id="audio-output-device"
              value={preferences.outputDeviceId}
              disabled={!canSelectOutput || deviceState === 'loading'}
              onChange={(event) => update({ outputDeviceId: event.currentTarget.value })}
            >
              <option value="">System default</option>
              {unavailableOutput && (
                <option value={preferences.outputDeviceId}>
                  Previously selected device (unavailable)
                </option>
              )}
              {devices
                .filter((device) => device.deviceId.length > 0 && device.deviceId !== 'default')
                .map((device, index) => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.label || `Audio device ${index + 1}`}
                  </option>
                ))}
            </select>
          </div>
          <p className="mu sm">
            {deviceState === 'unsupported'
              ? 'Choosing an output is not available in this app version. Use the Windows default output.'
              : deviceState === 'error'
                ? 'Audio devices could not be listed. The Windows default output is still available.'
                : 'A new output is used the next time speech starts. Windows voices always use the Windows default output.'}
          </p>
          <div className="settings-audio-actions">
            <button
              type="button"
              className="bt"
              disabled={testState.status === 'playing'}
              onClick={() => void playTestTone()}
            >
              {testState.status === 'playing' ? 'Playing test sound…' : 'Play test sound'}
            </button>
            <button
              type="button"
              className="bt"
              disabled={
                preferences.volume === DEFAULT_AUDIO_PREFERENCES.volume &&
                preferences.outputDeviceId === DEFAULT_AUDIO_PREFERENCES.outputDeviceId
              }
              onClick={() => update(DEFAULT_AUDIO_PREFERENCES)}
            >
              Reset audio settings
            </button>
          </div>
          {error !== null && (
            <p className="er sm" role="alert">
              {error}
            </p>
          )}
          {testState.status === 'error' && (
            <p className="er sm" role="alert">
              {testState.message}
            </p>
          )}
        </div>
      </section>
    </div>
  );
};
