import {
  createContext,
  useContext,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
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
  readonly from: { x: number; y: number };
  readonly min: { x: number; y: number };
  readonly max: { x: number; y: number };
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/**
 * A floating card in the lab's float slot: drag it by its header (it stays inside the step card)
 * and collapse it to its header. Renders nothing when the lab has no float slot.
 */
export const LabFloat = ({
  label,
  meta,
  children,
}: {
  label: string;
  meta?: ReactNode;
  children: ReactNode;
}) => {
  const { float } = useLabSlots();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [open, setOpen] = useState(true);
  const panelRef = useRef<HTMLElement>(null);
  const drag = useRef<Drag | null>(null);

  const startDrag = (event: PointerEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    const panel = panelRef.current?.getBoundingClientRect();
    const area = float?.offsetParent?.getBoundingClientRect();
    if (!panel || !area) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      startX: event.clientX,
      startY: event.clientY,
      from: offset,
      min: { x: offset.x + area.left - panel.left, y: offset.y + area.top - panel.top },
      max: { x: offset.x + area.right - panel.right, y: offset.y + area.bottom - panel.bottom },
    };
  };
  const moveDrag = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current) return;
    setOffset({
      x: clamp(current.from.x + event.clientX - current.startX, current.min.x, current.max.x),
      y: clamp(current.from.y + event.clientY - current.startY, current.min.y, current.max.y),
    });
  };
  const endDrag = () => {
    drag.current = null;
  };

  if (!float) return null;
  return createPortal(
    <section
      ref={panelRef}
      className={`lab-float${open ? '' : ' collapsed'}`}
      style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
      aria-label={label}
    >
      <header
        className="lab-float-head"
        title="Drag to move"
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
