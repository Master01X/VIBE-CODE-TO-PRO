// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PaneDivider } from './PaneDivider.js';

const cssWidth = (pane: string) =>
  document.documentElement.style.getPropertyValue(`--${pane}-width`);
const saved = (pane: string) =>
  window.localStorage.getItem(`learn-to-vibe-code:pane-width:${pane}:v1`);
const divider = () => screen.getByRole('separator');

const drag = (from: number, to: number) => {
  fireEvent.pointerDown(divider(), { button: 0, clientX: from, pointerId: 1 });
  fireEvent.pointerMove(divider(), { clientX: to, pointerId: 1 });
};

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('style');
  // jsdom has no pointer capture and no layout: the pane is as wide as its variable says.
  HTMLElement.prototype.setPointerCapture = vi.fn();
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return parseInt(cssWidth(this.dataset.pane ?? ''), 10) || 0;
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const renderBrief = () =>
  render(
    <>
      <aside data-pane="brief" />
      <PaneDivider pane="brief" label="Brief" />
    </>,
  );
const renderTutor = () =>
  render(
    <>
      <PaneDivider pane="tutor" label="Tutor" />
      <aside data-pane="tutor" />
    </>,
  );

describe('PaneDivider', () => {
  it('widens the Brief when dragged right, and remembers it', () => {
    renderBrief();
    expect(cssWidth('brief')).toBe('304px');
    drag(300, 360);
    expect(cssWidth('brief')).toBe('364px');
    expect(saved('brief')).toBeNull();
    fireEvent.pointerUp(divider(), { clientX: 360, pointerId: 1 });
    expect(saved('brief')).toBe('364');
    fireEvent.pointerMove(divider(), { clientX: 500, pointerId: 1 });
    expect(cssWidth('brief')).toBe('364px');

    cleanup();
    renderBrief();
    expect(divider().getAttribute('aria-valuenow')).toBe('364');
  });

  it('widens the Tutor when dragged left, within its limits', () => {
    renderTutor();
    drag(1500, 1400);
    expect(cssWidth('tutor')).toBe('444px');
    fireEvent.pointerMove(divider(), { clientX: 0, pointerId: 1 });
    expect(cssWidth('tutor')).toBe('720px');
    fireEvent.pointerMove(divider(), { clientX: 1900, pointerId: 1 });
    expect(cssWidth('tutor')).toBe('260px');
    fireEvent.pointerCancel(divider(), { pointerId: 1 });
    expect(cssWidth('tutor')).toBe('344px');
    expect(saved('tutor')).toBeNull();
  });

  it('works with the arrow keys, and a double-click resets it', () => {
    renderTutor();
    fireEvent.keyDown(divider(), { key: 'ArrowLeft' });
    expect(cssWidth('tutor')).toBe('360px');
    fireEvent.keyDown(divider(), { key: 'ArrowRight' });
    fireEvent.keyDown(divider(), { key: 'ArrowRight' });
    expect(saved('tutor')).toBe('328');
    fireEvent.doubleClick(divider());
    expect(saved('tutor')).toBe('344');
  });

  it('ignores a damaged saved width', () => {
    window.localStorage.setItem('learn-to-vibe-code:pane-width:brief:v1', 'wide');
    renderBrief();
    expect(cssWidth('brief')).toBe('304px');
  });
});
