import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react';

/** Where the bar sits, as shares (0 to 1) of the room around it, so it always stays on screen. */
interface BarPlace {
  readonly x: number;
  readonly y: number;
  readonly width: number;
}

const EDGE = 8;
const KEY_STEP = 24;
const share = (value: number, room: number): number =>
  room <= 0 ? 0 : Math.min(1, Math.max(0, value / room));

// Kept until Vibely closes, so the bar stays where the learner put it in the next lesson too.
let lastPlace: BarPlace | null = null;

/** Moving the floating bar by its handle, with the mouse, touch or the arrow keys. */
export const useBarPlace = (bar: RefObject<HTMLElement | null>) => {
  const [place, setPlace] = useState(lastPlace);
  const stopDrag = useRef<() => void>(() => undefined);
  useEffect(() => () => stopDrag.current(), []);

  const moveTo = useCallback((next: BarPlace | null): void => {
    lastPlace = next;
    setPlace(next);
  }, []);

  /** Starts from where the bar is now; returns a move by a distance in pixels. */
  const grab = (): ((dx: number, dy: number) => void) | null => {
    const box = bar.current?.getBoundingClientRect();
    const area = bar.current?.offsetParent?.getBoundingClientRect();
    if (!box || !area) return null;
    return (dx, dy) =>
      moveTo({
        x: share(box.left - area.left - EDGE + dx, area.width - box.width - EDGE * 2),
        y: share(box.top - area.top - EDGE + dy, area.height - box.height - EDGE * 2),
        // In CSS pixels: the box is measured on screen, where the text size zooms it.
        width: bar.current?.offsetWidth ?? box.width,
      });
  };

  const style: CSSProperties | undefined = place
    ? {
        inset: 'auto',
        left: `calc(${EDGE}px + (100% - ${EDGE * 2}px) * ${place.x})`,
        top: `calc(${EDGE}px + (100% - ${EDGE * 2}px) * ${place.y})`,
        width: place.width,
        margin: 0,
        maxWidth: `calc(100% - ${EDGE * 2}px)`,
        transform: `translate(${-place.x * 100}%, ${-place.y * 100}%)`,
      }
    : undefined;

  return {
    style,
    handle: {
      onPointerDown: (event: PointerEvent): void => {
        const move = event.button === 0 ? grab() : null;
        if (!move) return;
        stopDrag.current();
        const { clientX, clientY, pointerId } = event;
        event.currentTarget.setPointerCapture?.(pointerId);
        const drag = (next: globalThis.PointerEvent): void => {
          if (next.pointerId === pointerId) move(next.clientX - clientX, next.clientY - clientY);
        };
        const end = (): void => {
          window.removeEventListener('pointermove', drag);
          window.removeEventListener('pointerup', end);
          window.removeEventListener('pointercancel', end);
        };
        stopDrag.current = end;
        window.addEventListener('pointermove', drag);
        window.addEventListener('pointerup', end);
        window.addEventListener('pointercancel', end);
      },
      onDoubleClick: () => moveTo(null),
      onKeyDown: (event: KeyboardEvent): void => {
        const step = {
          ArrowLeft: [-KEY_STEP, 0],
          ArrowRight: [KEY_STEP, 0],
          ArrowUp: [0, -KEY_STEP],
          ArrowDown: [0, KEY_STEP],
        }[event.key];
        if (event.key === 'Home') moveTo(null);
        else if (step) grab()?.(step[0]!, step[1]!);
        else return;
        event.preventDefault();
      },
    },
  };
};
