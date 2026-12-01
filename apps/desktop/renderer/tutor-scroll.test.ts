import { describe, expect, it } from 'vitest';
import { isNearBottom, TUTOR_SCROLL_PIN_THRESHOLD_PX } from './tutor-scroll.js';

describe('Tutor scroll pinning', () => {
  const metrics = (scrollHeight: number, scrollTop: number, clientHeight: number) => ({
    scrollHeight,
    scrollTop,
    clientHeight,
  });

  it('pins exactly at the default threshold', () => {
    expect(isNearBottom(metrics(500, 340, 80))).toBe(true);
  });

  it('does not pin one pixel beyond the default threshold', () => {
    expect(isNearBottom(metrics(500, 339, 80))).toBe(false);
  });

  it('pins at the bottom', () => {
    expect(isNearBottom(metrics(500, 420, 80))).toBe(true);
  });

  it('pins when content is shorter than the container', () => {
    expect(isNearBottom(metrics(60, 0, 100))).toBe(true);
  });

  it('accepts a custom threshold', () => {
    expect(isNearBottom(metrics(500, 300, 100), 100)).toBe(true);
    expect(TUTOR_SCROLL_PIN_THRESHOLD_PX).toBe(80);
  });
});
