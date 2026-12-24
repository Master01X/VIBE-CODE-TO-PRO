import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import './split-divider.css';

const STORAGE_KEY = 'learn-to-vibe-code:practice-split:v1';
const MIN = 15;
const MAX = 85;
const KEY_STEP = 5;

// To a tenth of a percent, so the line follows the pointer without steps.
const clampShare = (share: number): number =>
  Math.round(Math.min(MAX, Math.max(MIN, share)) * 10) / 10;

/** The question's share of the height in percent, or null while it is as tall as its text. */
const loadShare = (): number | null => {
  try {
    const saved = Number(window.localStorage.getItem(STORAGE_KEY));
    return saved > 0 ? clampShare(saved) : null;
  } catch {
    return null;
  }
};

const saveShare = (share: number | null): void => {
  try {
    if (share === null) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, String(share));
  } catch {
    // The split keeps this place until the app closes.
  }
};

export const useSplitShare = () => {
  const [share, setShare] = useState(loadShare);
  return {
    share,
    setShare: (next: number | null, save = true) => {
      setShare(next);
      if (save) saveShare(next);
    },
  };
};

/**
 * The line between the question and the answer: drag it, or use the arrow keys, to give one of them
 * more room; double-click lets the question take the height it needs again. It stands between the two.
 */
export const SplitDivider = ({
  share,
  onChange,
}: {
  readonly share: number | null;
  readonly onChange: (share: number | null, save?: boolean) => void;
}) => {
  const divider = useRef<HTMLDivElement>(null);
  const drag = useRef<{ grab: number; from: number | null; y: number } | null>(null);

  // Shares of the height, so neither the window size nor the app's text size matters.
  const shareAt = (y: number): number => {
    const box = divider.current!.parentElement!.getBoundingClientRect();
    return box.height > 0 ? ((y - box.top) / box.height) * 100 : 50;
  };
  const shown = (): number => shareAt(divider.current!.getBoundingClientRect().top);

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const grab = event.clientY - event.currentTarget.getBoundingClientRect().top;
    drag.current = { grab, from: share, y: event.clientY };
  };
  const moveDrag = (event: PointerEvent<HTMLDivElement>, done = false) => {
    if (!drag.current || (event.clientY === drag.current.y && !done)) return;
    const { grab, y } = drag.current;
    if (done) drag.current = null;
    if (done && event.clientY === y && share === null) return;
    onChange(clampShare(shareAt(event.clientY - grab)), done);
  };
  const cancelDrag = () => {
    if (!drag.current) return;
    onChange(drag.current.from, false);
    drag.current = null;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'ArrowUp') onChange(clampShare(shown() - KEY_STEP));
    else if (event.key === 'ArrowDown') onChange(clampShare(shown() + KEY_STEP));
    else if (event.key === 'Home') onChange(MIN);
    else if (event.key === 'End') onChange(MAX);
    else return;
    event.preventDefault();
  };

  return (
    <div
      ref={divider}
      className="split-divider"
      role="separator"
      aria-orientation="horizontal"
      aria-label="Resize the question and the answer"
      aria-valuemin={MIN}
      aria-valuemax={MAX}
      aria-valuenow={Math.round(share ?? 50)}
      aria-valuetext={share === null ? 'Fits the question' : `Question ${Math.round(share)}%`}
      tabIndex={0}
      title="Drag to resize · double-click to reset"
      onPointerDown={startDrag}
      onPointerMove={(event) => moveDrag(event)}
      onPointerUp={(event) => moveDrag(event, true)}
      onPointerCancel={cancelDrag}
      onDoubleClick={() => onChange(null)}
      onKeyDown={onKeyDown}
    />
  );
};
