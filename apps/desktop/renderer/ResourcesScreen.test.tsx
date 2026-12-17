// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ResourcePreview } from './ResourcePreview.js';
import { EXAMPLE_SCREENS } from './example-screens.js';
import {
  findDesignName,
  isTextShelf,
  RESOURCE_SHELVES,
  searchResources,
} from './resources-library.js';
import { hasMotionDemo, MotionDemo } from './MotionDemo.js';
import { hasWordDemo, WordDemo } from './WordDemo.js';
import { WrongPreview } from './WrongPreview.js';
import { ResourcesScreen } from './ResourcesScreen.js';

const renderScreen = (shelf?: string) => {
  const view = render(<ResourcesScreen />);
  if (shelf) openShelf(shelf);
  return view;
};
const openShelf = (name: string) =>
  fireEvent.click(
    within(screen.getByRole('navigation', { name: 'Resource shelves' })).getByRole('button', {
      name,
    }),
  );

const firstNames = (query: string, count = 3): string[] =>
  searchResources(query)
    .slice(0, count)
    .map(({ entry }) => entry.name);

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('resource library', () => {
  it('explains every name once and draws every design word', () => {
    for (const shelf of RESOURCE_SHELVES) {
      const ids = shelf.entries.map((entry) => entry.id);
      expect(new Set(ids).size, shelf.id).toBe(ids.length);
      for (const entry of shelf.entries) {
        expect(entry.what, entry.id).not.toBe('');
        expect(entry.useWhen, entry.id).not.toBe('');
        expect(entry.say ?? entry.tip, entry.id).toBeTruthy();
        if (shelf.id === 'html' || shelf.id === 'css') continue;
        if (shelf.id === 'features') {
          expect(entry.size && entry.needs && entry.forget, entry.id).toBeTruthy();
          continue;
        }
        if (isTextShelf(shelf.id)) {
          expect(entry.like, entry.id).toBeTruthy();
          if (shelf.id !== 'words') expect(entry.tryFirst, entry.id).toBeTruthy();
          continue;
        }
        if (shelf.id === 'errors') {
          expect(entry.message, entry.id).toBeTruthy();
          expect(entry.tryFirst, entry.id).toBeTruthy();
          continue;
        }
        if (shelf.id === 'wrong') {
          const faulty = render(<WrongPreview id={entry.id} />);
          const fixed = render(<WrongPreview id={entry.id} fixed />);
          const [before, after] = [faulty, fixed].map((item) => item.container.innerHTML);
          expect(faulty.container.querySelector('.rp > *'), entry.id).not.toBeNull();
          expect(after, entry.id).not.toBe(before);
          faulty.unmount();
          fixed.unmount();
          continue;
        }
        if (shelf.id === 'motion') {
          expect(hasMotionDemo(entry.id), entry.id).toBe(true);
          continue;
        }
        const { container, unmount } = render(<ResourcePreview id={entry.id} />);
        expect(container.querySelector('.rp > *'), entry.id).not.toBeNull();
        expect(container.querySelector('path[d=""]'), entry.id).toBeNull();
        unmount();
      }
    }
  });

  it('finds a design by the words people use when they do not know its name', () => {
    expect(firstNames('three dots', 1)).toEqual(['Kebab']);
    expect(firstNames('popup')).toContain('Modal');
    expect(firstNames('three lines')).toContain('Hamburger menu');
    expect(firstNames('grey loading')).toContain('Skeleton screen');
    expect(firstNames('frosted glass')).toContain('Glassmorphism');
    expect(firstNames('squashed', 1)).toEqual(['Distorted image']);
    expect(firstNames('page jumps', 1)).toEqual(['Layout shift']);
    expect(firstNames('cannot read properties', 1)).toEqual([
      'Reading something that is not there',
    ]);
    expect(firstNames('1080p', 1)).toEqual(['Resolution']);
    expect(firstNames('config file', 1)).toEqual(['Configuration']);
    expect(firstNames('forgets the beginning', 1)).toEqual(['Context window']);
    expect(firstNames('etherscan', 1)).toEqual(['Block explorer']);
    expect(firstNames('finalized', 1)).toEqual(['Commitment']);
    expect(firstNames('forgot password', 1)).toEqual(['Password reset']);
    expect(firstNames('EADDRINUSE', 1)).toEqual(['Port already in use']);
    expect(searchResources('   ')).toEqual([]);
    expect(searchResources('zzzz')).toEqual([]);
  });

  it('lists a match in the name before a match in the explanation', () => {
    expect(firstNames('card', 1)).toEqual(['Card']);
  });
});

describe('ResourcesScreen', () => {
  it('starts from what the learner needs, and leads to every shelf', () => {
    renderScreen();
    expect(screen.getByRole('heading', { name: 'What do you need?' })).toBeTruthy();
    const needs = screen.getAllByRole('region').filter((item) => item.matches('.res-needs > *'));
    expect(needs.flatMap((need) => within(need).getAllByRole('button'))).toHaveLength(
      RESOURCE_SHELVES.length + 2,
    );
    fireEvent.click(screen.getByRole('button', { name: /^Error messages What/ }));
    expect(screen.getByRole('heading', { level: 1, name: 'Error messages' })).toBeTruthy();

    openShelf('Start');
    fireEvent.click(screen.getByRole('button', { name: '“three dots”' }));
    expect(screen.getByRole('article', { name: 'Kebab' })).toBeTruthy();
  });

  it('jumps to a part of a long shelf', () => {
    const { container } = renderScreen('Screen parts');
    const jump = within(screen.getByRole('navigation', { name: 'Jump to' }));
    expect(jump.getAllByRole('button')).toHaveLength(
      container.querySelectorAll('.res-gallery > section').length,
    );
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView');
    fireEvent.click(jump.getByRole('button', { name: 'Jump to Buttons and choices' }));
    expect((scroll.mock.contexts[0] as Element).getAttribute('aria-label')).toBe(
      'Buttons and choices',
    );
  });

  it('names the part of a real screen that is clicked', () => {
    const { container } = renderScreen('Real screens');
    expect(screen.getByRole('article', { name: 'Navigation bar' })).toBeTruthy();

    const badge = container.querySelector('.ex-stage [data-part="badge"]');
    fireEvent.mouseOver(badge!);
    expect(container.querySelector('.ex-label')?.textContent).toBe('Badge');
    fireEvent.click(badge!);
    expect(screen.getByRole('article', { name: 'Badge' })).toBeTruthy();

    // A part inside another part wins; the space around it names the bigger part.
    fireEvent.click(container.querySelector('.ex-plant')!);
    expect(screen.getByRole('article', { name: 'Hero section' })).toBeTruthy();
  });

  it('finds the part on the screen when its name is picked', () => {
    const { container } = renderScreen('Real screens');
    fireEvent.click(screen.getByRole('button', { name: 'App on a phone' }));
    const names = within(screen.getByRole('navigation', { name: 'Names on this screen' }));
    fireEvent.click(names.getByRole('button', { name: 'Bottom sheet' }));

    expect(container.querySelector('.ex-chosen')?.getAttribute('data-part')).toBe('bottom-sheet');
    expect(screen.getByRole('article', { name: 'Bottom sheet' })).toBeTruthy();
  });

  it('numbers every listed name once on its screen, and knows every part', () => {
    const { container } = renderScreen('Real screens');
    for (const example of EXAMPLE_SCREENS) {
      fireEvent.click(screen.getByRole('button', { name: example.title }));
      const pins = [...container.querySelectorAll('.ex-pin')].map((pin) => pin.textContent);
      expect(
        pins.map(Number).sort((a, b) => a - b),
        example.id,
      ).toEqual(example.parts.map((_, index) => index + 1));
      for (const part of container.querySelectorAll('.ex-stage [data-part]')) {
        expect(findDesignName(part.getAttribute('data-part') ?? '')).toBeTruthy();
      }
    }
  });

  it('shows a shelf and explains the design that is picked', () => {
    renderScreen();
    openShelf('Screen parts');
    expect(screen.getByRole('article', { name: 'Navigation bar' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Toast' }));

    const detail = screen.getByRole('article', { name: 'Toast' });
    expect(detail.textContent).toContain('snackbar');
    expect(within(detail).getByRole('button', { name: 'Copy sentence' })).toBeTruthy();
  });

  it('shows a fault beside its fix, and an error with the first thing to try', () => {
    renderScreen();
    openShelf('What looks wrong');
    fireEvent.click(screen.getByRole('button', { name: /^Overlap/ }));
    const fault = within(screen.getByRole('article', { name: 'Overlap' }));
    expect(fault.getByText('Wrong')).toBeTruthy();
    expect(fault.getByText('Fixed')).toBeTruthy();
    expect(fault.getByText('Why it happens')).toBeTruthy();

    openShelf('Error messages');
    const error = within(screen.getByRole('article', { name: '404 Not Found' }));
    expect(error.getByText('GET /api/orders 404 (Not Found)')).toBeTruthy();
    expect(error.getByText('Try this first')).toBeTruthy();
    expect(error.getByRole('button', { name: 'Copy sentence' })).toBeTruthy();
  });

  it('explains a word, a feature and a setting, each with what matters for it', () => {
    renderScreen();
    openShelf('Tech words');
    fireEvent.click(screen.getByRole('button', { name: /^Configuration/ }));
    const word = within(screen.getByRole('article', { name: 'Configuration' }));
    expect(word.getByText('Think of it like this')).toBeTruthy();
    expect(word.getByText('Easy to mix up')).toBeTruthy();

    openShelf('App features');
    fireEvent.click(screen.getByRole('button', { name: /^Payments/ }));
    const feature = within(screen.getByRole('article', { name: 'Payments' }));
    expect(feature.getByText('Large job')).toBeTruthy();
    expect(feature.getByText('What it needs behind the scenes')).toBeTruthy();
    expect(feature.getByText('Easy to forget')).toBeTruthy();

    openShelf('Crypto');
    fireEvent.click(screen.getByRole('button', { name: /^Slippage/ }));
    const setting = within(screen.getByRole('article', { name: 'Slippage' }));
    expect(setting.getByText('A good starting point')).toBeTruthy();
  });

  it('lets people try the words that are easier to see', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const ids = RESOURCE_SHELVES.flatMap((shelf) => shelf.entries.map((entry) => entry.id));
    expect(ids.filter(hasWordDemo)).toHaveLength(7);

    const resolution = render(<WordDemo id="word-resolution" />);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '320' } });
    expect(screen.getByText('320 × 180 pixels')).toBeTruthy();
    expect(resolution.container.querySelector('canvas')?.width).toBe(320);
    resolution.unmount();

    vi.useFakeTimers();
    render(<WordDemo id="word-latency" />);
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByRole('status').textContent).toBe('Waiting…');
    act(() => vi.advanceTimersByTime(1500));
    expect(screen.getByRole('status').textContent).toContain('Answer received');
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('plays a movement on its card, and lets people try it beside the gallery', () => {
    const { container } = renderScreen('Transitions');
    const card = screen.getByRole('button', { name: 'Icon cross-fade' });
    const drawing = card.querySelector('.mo')!;
    fireEvent(card, new Event('pointerenter'));
    expect(drawing.classList.contains('mo-on')).toBe(true);
    fireEvent(card, new Event('pointerleave'));
    expect(drawing.classList.contains('mo-on')).toBe(false);

    fireEvent.click(card);
    const detail = within(screen.getByRole('article', { name: 'Icon cross-fade' }));
    fireEvent.click(detail.getByRole('button', { name: 'Copy' }));
    expect(container.querySelector('.mo-live.mo-on')).not.toBeNull();
    // A button inside a button is not allowed, so the cards only hold drawings.
    expect(container.querySelector('.res-card button')).toBeNull();
  });

  it('confirms only after the button was held long enough', () => {
    vi.useFakeTimers();
    render(<MotionDemo id="hold-to-confirm" live />);
    const button = screen.getByRole('button', { name: 'Hold to delete' });
    fireEvent.pointerDown(button);
    act(() => vi.advanceTimersByTime(600));
    fireEvent.pointerUp(button);
    act(() => vi.advanceTimersByTime(2000));
    expect(button.textContent).toBe('Hold to delete');
    fireEvent.pointerDown(button);
    act(() => vi.advanceTimersByTime(1300));
    expect(button.textContent).toBe('Deleted');
    vi.useRealTimers();
  });

  it('searches all shelves, says when nothing is found, and returns to a shelf', () => {
    renderScreen();
    const search = screen.getByRole('searchbox');

    fireEvent.change(search, { target: { value: 'vertical dots' } });
    expect(screen.getByRole('article', { name: 'Kebab' })).toBeTruthy();

    fireEvent.change(search, { target: { value: 'zzzz' } });
    expect(screen.getByRole('status').textContent).toContain('Nothing found');

    openShelf('Page sections');
    expect(screen.getByRole('article', { name: 'Hero section' })).toBeTruthy();
    expect((search as HTMLInputElement).value).toBe('');
  });

  it('holds the HTML, CSS and how-to-ask guides, without field tips', () => {
    renderScreen();
    openShelf('HTML elements');
    expect(screen.getByRole('button', { name: /<dialog>/ })).toBeTruthy();
    openShelf('CSS properties');
    expect(screen.getByRole('button', { name: 'border-radius' })).toBeTruthy();
    openShelf('How to ask');
    expect(screen.getByText('Point to the exact target')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy template' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Field tips' })).toBeNull();
  });
});
