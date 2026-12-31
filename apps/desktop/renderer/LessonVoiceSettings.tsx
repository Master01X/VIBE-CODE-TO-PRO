import { useCallback, useEffect, useState } from 'react';
import { IPC_SCHEMA_VERSION, type LessonAudioStatus } from '@learn-to-vibe-code/shared';
import type { LessonVoiceSettingsApi } from './settings-preferences.js';
import { useLessonVoicePreferences } from './lesson-voice-preferences.js';

const request = { schemaVersion: IPC_SCHEMA_VERSION, payload: {} } as const;
const POLL_MS = 500;

const megabytes = (bytes: number): string => `${Math.round(bytes / 1_000_000)} MB`;

export const lessonVoiceErrorMessage = (error: LessonAudioStatus['error']): string => {
  switch (error) {
    case 'offline':
      return 'Could not reach the download server. Check your internet connection and try again.';
    case 'checksum_mismatch':
      return 'The downloaded voice did not match the expected files, so it was discarded. Try again.';
    case 'disk_error':
      return 'The voice could not be saved on this PC. Check free disk space and try again.';
    case 'engine_failed':
      return 'The voice could not start on this PC.';
    default:
      return 'The download stopped before it finished. Try again.';
  }
};

/** Settings → Lesson voice: download, progress, remove. */
export const LessonVoiceSettings = ({ api }: { readonly api: LessonVoiceSettingsApi }) => {
  const [status, setStatus] = useState<LessonAudioStatus | null>(null);
  const [loadError, setLoadError] = useState(false);
  const voicePreferences = useLessonVoicePreferences();

  const refresh = useCallback(async (): Promise<void> => {
    try {
      setStatus((await api.getLessonAudioStatus(request)).payload);
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, [api]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (status?.state !== 'downloading') return;
    const timer = window.setInterval(() => void refresh(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [status?.state, refresh]);

  const run = async (action: () => Promise<{ payload: LessonAudioStatus }>): Promise<void> => {
    try {
      setStatus((await action()).payload);
    } catch {
      setLoadError(true);
    }
  };

  const percent =
    status && status.totalBytes > 0
      ? Math.min(100, Math.round((status.downloadedBytes / status.totalBytes) * 100))
      : 0;

  return (
    <div className="settings-category" id="settings-voice">
      <section className="pn">
        <div className="ph">
          <span>Lesson voice</span>
          {status?.state === 'ready' && <span className="tag ok">Installed</span>}
        </div>
        <div className="pb settings-voice">
          <p className="sm">
            Lessons can be read aloud by a natural voice (Michael) that runs entirely on this PC. It
            is a one-time download from Hugging Face. Until it is installed, Listen uses the Windows
            voice.
          </p>
          {loadError && (
            <p className="er sm" role="alert">
              The lesson voice status could not be loaded.
            </p>
          )}
          {status?.state === 'downloading' ? (
            <div className="settings-voice-progress">
              <div
                className="bar"
                role="progressbar"
                aria-label="Lesson voice download"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
              >
                <i style={{ width: `${percent}%` }} />
              </div>
              <span className="mu sm" aria-live="polite">
                {megabytes(status.downloadedBytes)} of {megabytes(status.totalBytes)} · {percent}%
              </span>
              <button
                type="button"
                className="bt"
                onClick={() => void run(() => api.cancelLessonAudioDownload(request))}
              >
                Cancel
              </button>
            </div>
          ) : status?.state === 'ready' ? (
            <div className="settings-voice-actions">
              <p className="mu sm" role="status">
                Installed · {megabytes(status.totalBytes)} on this PC. Press Listen on any lesson
                step.
              </p>
              <button
                type="button"
                className="bt"
                onClick={() => void run(() => api.removeLessonAudio(request))}
              >
                Remove voice
              </button>
            </div>
          ) : status ? (
            <div className="settings-voice-actions">
              {status.state === 'error' && (
                <p className="er sm" role="alert">
                  {lessonVoiceErrorMessage(status.error)}
                </p>
              )}
              <button
                type="button"
                className="bt pr"
                onClick={() => void run(() => api.downloadLessonAudio(request))}
              >
                Download voice ({megabytes(status.totalBytes)})
              </button>
            </div>
          ) : (
            !loadError && <p className="mu sm">Loading…</p>
          )}
          <p className="mu sm">
            Voice: Kokoro-82M (Apache-2.0). It reads lessons, and the Tutor’s replies in voice chat.
            Removing it also removes the voice chat download.
          </p>
        </div>
      </section>
      <section className="pn">
        <div className="ph">
          <span>Reading flow</span>
        </div>
        <div className="pb settings-voice-flow">
          <label className="r settings-preference-toggle">
            <input
              type="checkbox"
              checked={voicePreferences.preferences.autoAdvance}
              onChange={(event) =>
                voicePreferences.update({ autoAdvance: event.currentTarget.checked })
              }
            />
            <span className="sp">Auto-read the next lesson step</span>
          </label>
          <div className="r settings-preference-row">
            <label className="sp" htmlFor="lesson-auto-advance-mode">
              When a step ends
            </label>
            <select
              className="in settings-preference-select"
              id="lesson-auto-advance-mode"
              value={voicePreferences.preferences.autoAdvanceMode}
              disabled={!voicePreferences.preferences.autoAdvance}
              onChange={(event) => {
                if (
                  event.currentTarget.value === 'ask' ||
                  event.currentTarget.value === 'automatic'
                ) {
                  voicePreferences.update({ autoAdvanceMode: event.currentTarget.value });
                }
              }}
            >
              <option value="ask">Ask before moving on</option>
              <option value="automatic">Continue automatically</option>
            </select>
          </div>
          <p className="mu sm">
            {!voicePreferences.preferences.autoAdvance
              ? 'When off, each audio step stops when it finishes.'
              : voicePreferences.preferences.autoAdvanceMode === 'ask'
                ? 'At the end of each step, choose Continue to next step or Read this step again.'
                : 'The voice will announce the next step, then start reading it.'}
          </p>
          {voicePreferences.error !== null && (
            <p className="er sm" role="alert">
              {voicePreferences.error}
            </p>
          )}
        </div>
      </section>
    </div>
  );
};
