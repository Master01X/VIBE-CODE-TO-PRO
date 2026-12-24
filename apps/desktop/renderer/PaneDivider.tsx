import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import './pane-divider.css';

/** The side panes a learner can resize. The Brief keeps one width on every screen that has it. */
const PANES = {
  brief: { width: 304, min: 220, max: 520, side: 'left' },
  tutor: { width: 344, min: 260, max: 720, side: 'right' },
  guide: { width: 380, min: 260, max: 720, side: 'right' },
} as const;
type PaneId = keyof typeof PANES;

const KEY_STEP = 16;
const storageKey = (pane: PaneId) => `learn-to-vibe-code:pane-width:${pane}:v1`;

const clampWidth = (pane: PaneId, width: number): number =>
  Math.round(Math.min(PANES[pane].max, Math.max(PANES[pane].min, width)));

const loadWidth = (pane: PaneId): number => {
  try {
    const saved = Number(window.localStorage.getItem(storageKey(pane)));
    return saved > 0 ? clampWidth(pane, saved) : PANES[pane].width;
  } catch {
    return PANES[pane].width;
  }
};

const saveWidth = (pane: PaneId, width: number): void => {
  try {
    window.localStorage.setItem(storageKey(pane), String(width));
  } catch {
    // The pane keeps this width until the app closes.
  }
};

/** The stylesheets read the width from here, and cap it so the middle always keeps its room. */
const applyWidth = (pane: PaneId, width: number): void =>
  document.documentElement.style.setProperty(`--${pane}-width`, `${width}px`);

/**
 * The line between a side pane and the middle: drag it, or use the arrow keys, to resize the pane;
 * double-click puts the pane back. It stands right beside its pane, on the side of the middle.
 */
export const PaneDivider = ({ pane, label }: { pane: PaneId; label: string }) => {
  const { min, max, side, width: initial } = PANES[pane];
  const [width, setWidth] = useState(() => loadWidth(pane));
  const divider = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; from: number; scale: number } | null>(null);
  const direction = side === 'left' ? 1 : -1;

  useLayoutEffect(() => applyWidth(pane, width), [pane, width]);

  const paneElement = () =>
    (side === 'left'
      ? divider.current?.previousElementSibling
      : divider.current?.nextElementSibling) as HTMLElement | null | undefined;
  /** The width on screen, which a small window may cap below the chosen one. */
  const shownWidth = () => paneElement()?.offsetWidth || width;
  const commit = (next: number) => {
    const chosen = clampWidth(pane, next);
    setWidth(chosen);
    applyWidth(pane, chosen);
    saveWidth(pane, chosen);
  };

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const from = shownWidth();
    // The app can be zoomed: the pointer moves in screen pixels, the pane in CSS pixels.
    const onScreen = paneElement()?.getBoundingClientRect().width;
    drag.current = { x: event.clientX, from, scale: (onScreen || from) / from };
  };
  const dragged = (event: PointerEvent<HTMLDivElement>): number | null =>
    drag.current &&
    drag.current.from + (direction * (event.clientX - drag.current.x)) / drag.current.scale;
  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const next = dragged(event);
    // Straight to the stylesheet: no React render for each pixel.
    if (next !== null) applyWidth(pane, clampWidth(pane, next));
  };
  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const next = dragged(event);
    if (next === null) return;
    const moved = event.clientX !== drag.current!.x;
    drag.current = null;
    if (!moved) return;
    // Keep the width it has on screen, so a pane held back by the window is not saved as wider.
    applyWidth(pane, clampWidth(pane, next));
    commit(shownWidth());
  };
  const cancelDrag = () => {
    if (!drag.current) return;
    drag.current = null;
    applyWidth(pane, width);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'ArrowRight') commit(shownWidth() + direction * KEY_STEP);
    else if (event.key === 'ArrowLeft') commit(shownWidth() - direction * KEY_STEP);
    else if (event.key === 'Home') commit(min);
    else if (event.key === 'End') commit(max);
    else return;
    event.preventDefault();
  };

  return (
    <div
      ref={divider}
      className="pane-divider"
      role="separator"
      aria-orientation="vertical"
      aria-label={`Resize the ${label} pane`}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={width}
      tabIndex={0}
      title="Drag to resize · double-click to reset"
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={cancelDrag}
      onDoubleClick={() => commit(initial)}
      onKeyDown={onKeyDown}
    />
  );
};
