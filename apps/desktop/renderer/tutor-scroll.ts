export const TUTOR_SCROLL_PIN_THRESHOLD_PX = 80;

type ScrollMetrics = Pick<HTMLElement, 'scrollHeight' | 'scrollTop' | 'clientHeight'>;

export const isNearBottom = (
  element: ScrollMetrics,
  threshold = TUTOR_SCROLL_PIN_THRESHOLD_PX,
): boolean => element.scrollHeight - element.scrollTop - element.clientHeight <= threshold;
