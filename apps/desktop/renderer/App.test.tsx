import {
  Children,
  isValidElement,
  type ElementType,
  type ReactElement,
  type ReactNode,
} from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SAFE_AI_ERROR_MESSAGES, type SafeAiErrorCode } from '@learn-to-vibe-code/shared';
import { AppFrame, SafeAiErrorNotice, TutorFallback } from './App.js';
import { initialFrameState, type FrameState } from './frame-state.js';

const renderFrame = (state: FrameState, version: 'ready' | 'error' = 'ready') =>
  renderToStaticMarkup(
    <AppFrame
      state={state}
      version={version === 'ready' ? { status: 'ready', version: '0.1.0' } : { status: 'error' }}
      onSelectNavigation={vi.fn()}
      onTogglePane={vi.fn()}
      onDismissOverlay={vi.fn()}
    />,
  );

const findElement = (node: ReactNode, type: ElementType): ReactElement | null => {
  for (const child of Children.toArray(node)) {
    if (!isValidElement<{ children?: ReactNode }>(child)) continue;
    if (child.type === type) return child;
    const nested = findElement(child.props.children, type);
    if (nested) return nested;
  }
  return null;
};

describe('app frame presentation', () => {
  it('renders labeled navigation, pane controls, status, and a real app version', () => {
    const markup = renderFrame(initialFrameState);
    expect(markup).toContain('aria-label="Workspace navigation"');
    expect(markup).toContain('aria-label="Hide Brief pane"');
    expect(markup).toContain('aria-label="Hide Tutor pane"');
    expect(markup).toContain('aria-current="page"');
    expect(markup).toContain('Version 0.1.0');
  });

  it('keeps the production frame in rail, Brief, Workspace, Tutor order', () => {
    const markup = renderFrame(initialFrameState);
    const railIndex = markup.indexOf('<nav');
    const briefIndex = markup.indexOf('id="brief-panel"');
    const workspaceIndex = markup.indexOf('<main class="workspace"');
    const tutorIndex = markup.indexOf('id="tutor-panel"');

    expect(railIndex).toBeLessThan(briefIndex);
    expect(briefIndex).toBeLessThan(workspaceIndex);
    expect(workspaceIndex).toBeLessThan(tutorIndex);
  });

  it('provides a safe error message and a retry action when version loading fails', () => {
    const markup = renderFrame(initialFrameState, 'error');
    expect(markup).toContain('role="alert"');
    expect(markup).toContain('App version unavailable');
    expect(markup).toContain('aria-label="Application status"');
  });

  it('marks a narrow pane as a dismissible dialog', () => {
    const markup = renderFrame({
      ...initialFrameState,
      narrow: true,
      openPane: 'brief',
    });
    expect(markup).toContain('role="dialog"');
    expect(markup).toContain('aria-modal="true"');
    expect(markup.match(/aria-label="Close Brief pane"/g)).toHaveLength(2);
  });

  it('offers useful static Tutor guidance and a Settings action without fabricating a reply', () => {
    const onOpenSettings = vi.fn();
    const markup = renderToStaticMarkup(<TutorFallback onOpenSettings={onOpenSettings} />);

    expect(markup).toContain('Tutor replies are not available in this pane yet');
    expect(markup).toContain('What is the smallest action I can take now?');
    expect(markup).toContain('How will I check that it worked?');
    expect(markup).toContain('button type="button"');
    expect(markup).toContain('Open Settings');
    expect(markup).not.toContain('Here is your solution');
    expect(onOpenSettings).not.toHaveBeenCalled();
  });

  it('routes the Tutor pane Settings action to Settings navigation', () => {
    const onSelectNavigation = vi.fn();
    const app = AppFrame({
      state: initialFrameState,
      version: { status: 'ready', version: '0.1.0' },
      onSelectNavigation,
      onTogglePane: vi.fn(),
      onDismissOverlay: vi.fn(),
    });
    const fallback = findElement(app, TutorFallback);
    if (!isValidElement<{ onOpenSettings: () => void }>(fallback)) {
      throw new Error('Tutor fallback was not rendered.');
    }

    fallback.props.onOpenSettings();
    expect(onSelectNavigation).toHaveBeenCalledWith('settings');
  });

  it('dismisses the narrow Tutor overlay after opening Settings', () => {
    const onSelectNavigation = vi.fn();
    const onDismissOverlay = vi.fn();
    const app = AppFrame({
      state: { ...initialFrameState, narrow: true, openPane: 'tutor' },
      version: { status: 'ready', version: '0.1.0' },
      onSelectNavigation,
      onTogglePane: vi.fn(),
      onDismissOverlay,
    });
    const fallback = findElement(app, TutorFallback);
    if (!isValidElement<{ onOpenSettings: () => void }>(fallback)) {
      throw new Error('Tutor fallback was not rendered.');
    }

    fallback.props.onOpenSettings();

    expect(onSelectNavigation).toHaveBeenCalledWith('settings');
    expect(onDismissOverlay).toHaveBeenCalledOnce();
  });

  it.each([
    'missing_key',
    'invalid_key',
    'rate_limited',
    'offline',
    'usage_limit_reached',
    'provider_error',
  ] satisfies SafeAiErrorCode[])('shows only the approved %s error message', (code) => {
    const markup = renderToStaticMarkup(<SafeAiErrorNotice code={code} />);
    expect(markup).toContain('role="alert"');
    expect(markup).toContain(SAFE_AI_ERROR_MESSAGES[code]);
  });
});
