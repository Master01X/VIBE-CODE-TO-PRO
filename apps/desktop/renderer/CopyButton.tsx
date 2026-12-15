import { useState } from 'react';

export const CopyButton = ({
  text,
  label,
  primary = false,
  onCopied,
}: {
  text: string;
  label: string;
  primary?: boolean;
  onCopied?: () => void;
}) => {
  const [status, setStatus] = useState<string | null>(null);
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied.');
      onCopied?.();
    } catch {
      setStatus('Clipboard access was denied. Select the text and copy it yourself.');
    }
  };
  return (
    <div className="tk-copy">
      <button
        type="button"
        className={`bt tk-big ${primary ? 'pr' : ''}`}
        disabled={!text}
        onClick={() => void copy()}
      >
        {label}
      </button>
      {status && (
        <span className="tk-hint" role="status" aria-label="Copy status">
          {status}
        </span>
      )}
    </div>
  );
};
