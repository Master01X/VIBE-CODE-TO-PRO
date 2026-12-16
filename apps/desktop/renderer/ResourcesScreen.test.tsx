// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ResourcePreview } from './ResourcePreview.js';
import { EXAMPLE_SCREENS } from './example-screens.js';
import { findDesignName, RESOURCE_SHELVES, searchResources } from './resources-library.js';
import { ResourcesScreen } from './ResourcesScreen.js';

const renderScreen = () => render(<ResourcesScreen />);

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
    expect(searchResources('   ')).toEqual([]);
    expect(searchResources('zzzz')).toEqual([]);
  });

  it('lists a match in the name before a match in the explanation', () => {
    expect(firstNames('card', 1)).toEqual(['Card']);
  });
});

describe('ResourcesScreen', () => {
  it('opens on a real screen and names the part that is clicked', () => {
    const { container } = renderScreen();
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
    const { container } = renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'App on a phone' }));
    const names = within(screen.getByRole('navigation', { name: 'Names on this screen' }));
    fireEvent.click(names.getByRole('button', { name: 'Bottom sheet' }));

    expect(container.querySelector('.ex-chosen')?.getAttribute('data-part')).toBe('bottom-sheet');
    expect(screen.getByRole('article', { name: 'Bottom sheet' })).toBeTruthy();
  });

  it('numbers every listed name once on its screen, and knows every part', () => {
    const { container } = renderScreen();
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
    fireEvent.click(screen.getByRole('button', { name: 'Screen parts' }));
    expect(screen.getByRole('article', { name: 'Navigation bar' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Toast' }));

    const detail = screen.getByRole('article', { name: 'Toast' });
    expect(detail.textContent).toContain('snackbar');
    expect(within(detail).getByRole('button', { name: 'Copy sentence' })).toBeTruthy();
  });

  it('searches all shelves, says when nothing is found, and returns to a shelf', () => {
    renderScreen();
    const search = screen.getByRole('searchbox');

    fireEvent.change(search, { target: { value: 'vertical dots' } });
    expect(screen.getByRole('article', { name: 'Kebab' })).toBeTruthy();

    fireEvent.change(search, { target: { value: 'zzzz' } });
    expect(screen.getByRole('status').textContent).toContain('Nothing found');

    fireEvent.click(screen.getByRole('button', { name: 'Page sections' }));
    expect(screen.getByRole('article', { name: 'Hero section' })).toBeTruthy();
    expect((search as HTMLInputElement).value).toBe('');
  });

  it('holds the HTML, CSS and how-to-ask guides, without field tips', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'HTML elements' }));
    expect(screen.getByRole('button', { name: /<dialog>/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'CSS properties' }));
    expect(screen.getByRole('button', { name: 'border-radius' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'How to ask' }));
    expect(screen.getByText('Point to the exact target')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy template' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Field tips' })).toBeNull();
  });
});
