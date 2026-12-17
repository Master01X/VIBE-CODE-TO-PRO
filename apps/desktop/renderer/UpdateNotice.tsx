import { useCallback, useEffect, useState } from 'react';
import type { UpdateDownloadStatus } from '@learn-to-vibe-code/shared';
import type { SettingsUpdatesApi } from './settings-preferences.js';
import { fetchUpdateStatus, installUpdate } from './settings-updates.js';

const BUSY_POLL_MS = 1_000;
const QUIET_POLL_MS = 10_000;

/** The background download as it stands now. `refresh` asks again at once, such as after a check. */
export const useUpdateStatus = (
  api: SettingsUpdatesApi | undefined,
): { status: UpdateDownloadStatus | null; refresh: () => void } => {
  const [status, setStatus] = useState<UpdateDownloadStatus | null>(null);
  const [asked, setAsked] = useState(0);

  useEffect(() => {
    if (!api) return;
    let current = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = async (): Promise<void> => {
      const next = await fetchUpdateStatus(api).catch(() => null);
      if (!current) return;
      setStatus(next);
      timer = setTimeout(
        () => void poll(),
        next?.state === 'downloading' ? BUSY_POLL_MS : QUIET_POLL_MS,
      );
    };
    void poll();
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [api, asked]);

  return { status, refresh: useCallback(() => setAsked((count) => count + 1), []) };
};

export const downloadPercent = ({ downloadedBytes, totalBytes }: UpdateDownloadStatus): number =>
  totalBytes ? Math.floor((downloadedBytes / totalBytes) * 100) : 0;

/** Closes Vibely the normal way, so unsaved work is saved, and then starts the installer. */
export const InstallUpdateButton = ({
  api,
  version,
  className,
}: {
  readonly api: SettingsUpdatesApi;
  readonly version: string | null;
  readonly className: string;
}) => {
  const [state, setState] = useState<'idle' | 'starting' | 'failed'>('idle');
  const install = async (): Promise<void> => {
    setState('starting');
    const started = await installUpdate(api).catch(() => false);
    if (!started) setState('failed');
  };
  return (
    <>
      <button
        type="button"
        className={className}
        disabled={state === 'starting'}
        onClick={() => void install()}
      >
        {state === 'starting' ? 'Closing Vibely…' : `Restart and install ${version ?? ''}`.trim()}
      </button>
      {state === 'failed' && (
        <span className="er sm" role="alert">
          The installer could not be started. Check for updates again.
        </span>
      )}
    </>
  );
};

/** True while a new version is on its way or ready to install. */
export const isUpdateLive = (status: UpdateDownloadStatus | null): boolean =>
  status?.state === 'downloading' || status?.state === 'ready';

/**
 * In the status bar: quiet while an update downloads, one button when it is ready. Pass `status`
 * when the screen already follows the download, so it is asked for only once.
 */
export const UpdateNotice = ({
  api,
  status: known,
}: {
  readonly api: SettingsUpdatesApi | undefined;
  readonly status?: UpdateDownloadStatus | null;
}) => {
  const polled = useUpdateStatus(known === undefined ? api : undefined).status;
  const status = known === undefined ? polled : known;
  if (!api || !status) return null;
  if (status.state === 'downloading')
    return (
      <span>
        Downloading {status.version} · {downloadPercent(status)}%
      </span>
    );
  if (status.state === 'ready')
    return <InstallUpdateButton api={api} version={status.version} className="sbar-update" />;
  return null;
};
