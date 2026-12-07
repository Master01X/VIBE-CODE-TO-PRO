import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';

/**
 * In a lab, a tool's extra panels can leave the step card so the tool itself uses the whole card:
 * - the side slot is the brief pane on the left (a mission list);
 * - the float slot is a small floating card over the step card, top right by default, that the
 *   learner can drag and collapse (a file tree).
 * Outside a lab, or when the brief pane is hidden on a narrow window, there are no slots and the
 * tool keeps its panels beside it.
 */
export interface LabSlots {
  readonly side: HTMLElement | null;
  readonly float: HTMLElement | null;
}

const NO_SLOTS: LabSlots = { side: null, float: null };

const LabSlotsContext = createContext<LabSlots>(NO_SLOTS);

export const LabSlotsProvider = LabSlotsContext.Provider;

export const useLabSlots = (): LabSlots => useContext(LabSlotsContext);

/** Renders its children into the lab's brief pane when there is one, otherwise in place. */
export const LabSide = ({ children }: { children: ReactNode }) => {
  const { side } = useLabSlots();
  return side ? createPortal(children, side) : <>{children}</>;
};

interface Drag {
  readonly startX: number;
  readonly startY: number;
  readonly scale: number;
  readonly from: { x: number; y: number };
  readonly min: { x: number; y: number };
  readonly max: { x: number; y: number };
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const INSET = 12;

/** The nearest box between `element` and `stop` that scrolls its content, if any. */
const scrollerOf = (element: HTMLElement, stop: Element | null): HTMLElement | null => {
  for (let box = element.parentElement; box && box !== stop; box = box.parentElement) {
    const { overflowY } = getComputedStyle(box);
    if ((overflowY === 'auto' || overflowY === 'scroll') && box.scrollHeight > box.clientHeight)
      return box;
  }
  return null;
};

/** How much of a docked card is cut off at the top and bottom, in CSS pixels. */
interface Clip {
  readonly top: number;
  readonly bottom: number;
  /** The card is wholly out of view. */
  readonly gone: boolean;
}

const NO_CLIP: Clip = { top: 0, bottom: 0, gone: false };

/**
 * On-screen pixels per CSS pixel at the slot: the app can be zoomed (CSS zoom), and rectangles are
 * measured on screen while the card moves in CSS pixels.
 */
const scaleOf = (element: HTMLElement): number => {
  const width = element.offsetWidth;
  return width ? element.getBoundingClientRect().width / width || 1 : 1;
};

/**
 * A floating card in the lab's float slot: drag it by its header (it stays inside the step card)
 * and collapse it to its header. By default it sits top right of the step card, or docked inside
 * the top right of `anchor` (part of the tool, such as the Git graph), and it follows that place
 * when the window or panes resize. A card the learner dragged is kept inside the step card.
 * Renders nothing when the lab has no float slot.
 */
export const LabFloat = ({
  label,
  meta,
  anchor,
  children,
}: {
  label: string;
  meta?: ReactNode;
  anchor?: RefObject<HTMLElement | null>;
  children: ReactNode;
}) => {
  const { float } = useLabSlots();
  // Where the card docks (from the anchor), plus how far the learner dragged it from there.
  const [base, setBase] = useState({ x: 0, y: 0 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [open, setOpen] = useState(true);
  // A docked card scrolls with its anchor, so it is cut to the part of the scrolling area in view.
  const [clip, setClip] = useState<Clip>(NO_CLIP);
  const panelRef = useRef<HTMLElement>(null);
  const drag = useRef<Drag | null>(null);

  // Docks the card in the anchor's top right; only moves it when the dock really moved.
  const dock = useCallback(() => {
    const target = anchor?.current;
    if (!float || !target) return;
    const place = target.getBoundingClientRect();
    const slot = float.getBoundingClientRect();
    const scale = scaleOf(float);
    const next = {
      x: (place.right - slot.right) / scale - INSET,
      y: (place.top - slot.top) / scale + INSET,
    };
    setBase((current) =>
      Math.abs(current.x - next.x) < 0.5 && Math.abs(current.y - next.y) < 0.5 ? current : next,
    );
    const scroller = scrollerOf(target, float.offsetParent);
    const height = panelRef.current?.getBoundingClientRect().height ?? 0;
    let cut = NO_CLIP;
    if (scroller) {
      const view = scroller.getBoundingClientRect();
      const top = place.top + INSET * scale;
      cut = {
        top: Math.max(0, view.top - top) / scale,
        bottom: Math.max(0, top + height - view.bottom) / scale,
        gone: top >= view.bottom || top + height <= view.top,
      };
    }
    setClip((current) =>
      Math.abs(current.top - cut.top) < 0.5 &&
      Math.abs(current.bottom - cut.bottom) < 0.5 &&
      current.gone === cut.gone
        ? current
        : cut,
    );
  }, [float, anchor]);

  // The tool's own updates can move the anchor (text above it wraps, a panel grows): re-dock.
  useLayoutEffect(dock);

  useLayoutEffect(() => {
    const area = float?.offsetParent;
    if (!float || !area) return;
    let frame = 0;
    const place = () => {
      dock();
      // After the move, pull a dragged card back inside the step card if it no longer fits.
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const panel = panelRef.current?.getBoundingClientRect();
        const bounds = area.getBoundingClientRect();
        if (!panel) return;
        const dx =
          panel.right > bounds.right
            ? bounds.right - panel.right
            : panel.left < bounds.left
              ? bounds.left - panel.left
              : 0;
        const dy =
          panel.bottom > bounds.bottom
            ? bounds.bottom - panel.bottom
            : panel.top < bounds.top
              ? bounds.top - panel.top
              : 0;
        const scale = scaleOf(float);
        if (dx || dy)
          setOffset((current) => ({ x: current.x + dx / scale, y: current.y + dy / scale }));
      });
    };
    place();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null;
    observer?.observe(area);
    if (anchor?.current) observer?.observe(anchor.current);
    window.addEventListener('resize', place);
    // A short window can make the step card scroll: a docked card follows its anchor.
    const scrolled = () => dock();
    if (anchor) document.addEventListener('scroll', scrolled, { capture: true, passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', place);
      document.removeEventListener('scroll', scrolled, { capture: true });
    };
  }, [float, anchor, dock]);

  const startDrag = (event: PointerEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    const panel = panelRef.current?.getBoundingClientRect();
    const area = float?.offsetParent?.getBoundingClientRect();
    if (!panel || !area || !float) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const scale = scaleOf(float);
    drag.current = {
      startX: event.clientX,
      startY: event.clientY,
      scale,
      from: offset,
      min: {
        x: offset.x + (area.left - panel.left) / scale,
        y: offset.y + (area.top - panel.top) / scale,
      },
      max: {
        x: offset.x + (area.right - panel.right) / scale,
        y: offset.y + (area.bottom - panel.bottom) / scale,
      },
    };
  };
  const moveDrag = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current) return;
    setOffset({
      x: clamp(
        current.from.x + (event.clientX - current.startX) / current.scale,
        current.min.x,
        current.max.x,
      ),
      y: clamp(
        current.from.y + (event.clientY - current.startY) / current.scale,
        current.min.y,
        current.max.y,
      ),
    });
  };
  const endDrag = () => {
    drag.current = null;
  };

  if (!float) return null;
  // Only a docked card is cut; one the learner dragged floats freely over the step card.
  const docked = offset.x === 0 && offset.y === 0;
  const cut = docked && (clip.top > 0 || clip.bottom > 0);
  return createPortal(
    <section
      ref={panelRef}
      className={`lab-float${open ? '' : ' collapsed'}`}
      style={{
        transform: `translate(${base.x + offset.x}px, ${base.y + offset.y}px)`,
        ...(cut && {
          clipPath: `inset(${clip.top}px 0 ${clip.bottom}px 0)`,
          ...(clip.gone && { visibility: 'hidden' as const }),
        }),
      }}
      aria-label={label}
    >
      <header
        className="lab-float-head"
        title="Drag to move · double-click to put it back"
        onDoubleClick={(event) => {
          if (!(event.target as HTMLElement).closest('button')) setOffset({ x: 0, y: 0 });
        }}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <span className="lab-float-grip" aria-hidden="true">
          ⠿
        </span>
        <span className="lbl">{label}</span>
        {meta}
        <button
          type="button"
          className="lab-float-toggle"
          aria-expanded={open}
          aria-label={open ? `Collapse ${label}` : `Expand ${label}`}
          onClick={() => setOpen(!open)}
        >
          {open ? '–' : '+'}
        </button>
      </header>
      {open && <div className="lab-float-body">{children}</div>}
    </section>,
    float,
  );
};
