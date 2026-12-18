// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BeginnerIntro, introSeen, isNewLearner } from './BeginnerIntro.js';

const renderIntro = (keyReady = false) => {
  const actions = { onClose: vi.fn(), onStartLesson: vi.fn(), onAddKey: vi.fn() };
  render(<BeginnerIntro open keyReady={keyReady} {...actions} />);
  return actions;
};
const next = () => fireEvent.click(screen.getByRole('button', { name: 'Next' }));
const title = () => screen.getByRole('heading', { level: 2 }).textContent;

describe('the welcome tour', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it('walks a new learner through the course and starts the first lesson', () => {
    const actions = renderIntro();
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(title()).toContain('Learn to build real apps with AI');
    expect(screen.getByLabelText('Step 1 of 5')).toBeTruthy();
    next();
    expect(title()).toBe('Read, practise, hand in, go on');
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toContain(
      '3Hand inPress Submit for scoring. The Scorer marks it.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(title()).toContain('Learn to build');
    next();
    next();
    expect(title()).toBe('You are never stuck on your own');
    next();
    expect(title()).toBe('The Tutor and the Scorer need an AI key');
    fireEvent.click(screen.getByRole('button', { name: 'Later' }));
    expect(title()).toBe('Start with Week 1, Day 1');
    expect(screen.queryByRole('button', { name: 'Skip the tour' })).toBeNull();
    expect(introSeen()).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Start Week 1, Day 1' }));
    expect(actions.onClose).toHaveBeenCalledOnce();
    expect(actions.onStartLesson).toHaveBeenCalledOnce();
    expect(introSeen()).toBe(true);
  });

  it('opens Settings for the key, and is not shown again after a skip', () => {
    const withKey = renderIntro();
    next();
    next();
    next();
    fireEvent.click(screen.getByRole('button', { name: 'Add my AI key' }));
    expect(withKey.onAddKey).toHaveBeenCalledOnce();
    expect(introSeen()).toBe(true);
    cleanup();
    window.localStorage.clear();

    const skipped = renderIntro();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(skipped.onClose).toHaveBeenCalledOnce();
    expect(skipped.onStartLesson).not.toHaveBeenCalled();
    expect(introSeen()).toBe(true);
  });

  it('counts as new only while no lesson was handed in, though every lesson has an entry', () => {
    const untouched = { attempts: 0, passed: false };
    expect(isNewLearner([])).toBe(true);
    expect(isNewLearner([untouched, untouched])).toBe(true);
    expect(isNewLearner([untouched, { attempts: 1, passed: false }])).toBe(false);
    expect(isNewLearner([{ attempts: 0, passed: true }])).toBe(false);
  });

  it('says so when the key is already set', () => {
    renderIntro(true);
    next();
    next();
    next();
    expect(title()).toBe('Your AI key is set');
    expect(screen.queryByRole('button', { name: 'Add my AI key' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Next' })).toBeTruthy();
  });
});
