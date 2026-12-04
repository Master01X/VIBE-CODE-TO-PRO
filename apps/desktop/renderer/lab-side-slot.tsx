import { createContext, useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * In a lab, the brief pane on the left has room for a tool's side panels (a mission list, a
 * file tree), so the tool itself can use the whole step card. The lab provides that place;
 * outside a lab, or when the brief pane is hidden on a narrow window, there is none and the
 * tool keeps its panels beside it.
 */
const LabSideSlotContext = createContext<HTMLElement | null>(null);

export const LabSideSlotProvider = LabSideSlotContext.Provider;

export const useLabSideSlot = (): HTMLElement | null => useContext(LabSideSlotContext);

/** Renders its children into the lab's brief pane when there is one, otherwise in place. */
export const LabSide = ({ children }: { children: ReactNode }) => {
  const slot = useLabSideSlot();
  return slot ? createPortal(children, slot) : <>{children}</>;
};
