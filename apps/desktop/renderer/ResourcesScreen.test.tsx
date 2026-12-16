// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ResourcePreview } from './ResourcePreview.js';
import { RESOURCE_SHELVES, searchResources } from './resources-library.js';
import { ResourcesScreen } from './ResourcesScreen.js';

const renderScreen = () =>
  render(<ResourcesScreen catalog={[]} lessonProgress={[]} onOpenLesson={vi.fn()} />);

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
  it('shows the first shelf and explains the design that is picked', () => {
    renderScreen();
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

  it('keeps everything the bonus held: HTML, CSS, how to ask, and field tips', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'HTML elements' }));
    expect(screen.getByRole('button', { name: /<dialog>/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'CSS properties' }));
    expect(screen.getByRole('button', { name: 'border-radius' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'How to ask' }));
    expect(screen.getByText('Point to the exact target')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy template' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Field tips' }));
    expect(screen.getByRole('navigation', { name: 'Field tips' })).toBeTruthy();
  });
});
