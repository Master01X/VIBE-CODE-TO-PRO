import { createElement, type ReactNode } from 'react';
import './resource-preview.css';

/**
 * Small drawings of each design word. They sit inside buttons, so they are built only from
 * plain spans: nothing in them can be clicked, focused or read out.
 */
export const b = (classes: string, ...children: ReactNode[]): ReactNode =>
  createElement(
    'span',
    {
      className: classes
        .split(' ')
        .map((name) => `rp-${name}`)
        .join(' '),
    },
    ...children,
  );

export const line = (width: number, tone = ''): ReactNode => (
  <span className={`rp-line${tone ? ` rp-${tone}` : ''}`} style={{ width: `${width}%` }} />
);
export const button = (label: string, kind = 'main'): ReactNode => b(`btn ${kind}`, label);
export const text = (label: string, kind = 'small'): ReactNode => b(kind, label);

const icon = (path: string): ReactNode => (
  <svg className="rp-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={path} />
  </svg>
);

const ICON_PATHS: Readonly<Record<string, string>> = {
  hamburger: 'M4 6h16M4 12h16M4 18h16',
  kebab: 'M12 5a1 1 0 1 0 .01 0zM12 11a1 1 0 1 0 .01 0zM12 17a1 1 0 1 0 .01 0z',
  meatballs: 'M5 11a1 1 0 1 0 .01 0zM12 11a1 1 0 1 0 .01 0zM19 11a1 1 0 1 0 .01 0z',
  chevron: 'M6 9l6 6 6-6',
  arrow: 'M4 12h16M14 6l6 6-6 6',
  external: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4.5 4.5',
  pencil: 'M4 20l1-4L16.5 4.5l3 3L8 19zM14.5 6.5l3 3',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  filter: 'M4 5h16l-6.5 7.5V19l-3-1.5v-5z',
  download: 'M12 4v11M7 10.5l5 5 5-5M5 20h14',
  share:
    'M18 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM10.5 3h3l.5 2.6 2 .9 2.3-1.5 2.1 2.1-1.5 2.3.9 2 2.6.6v3l-2.6.5-.9 2 1.5 2.3-2.1 2.1-2.3-1.5-2 .9-.5 2.6h-3l-.6-2.6-2-.9-2.2 1.5-2.2-2.1 1.5-2.3-.9-2L2 15v-3l2.6-.6.9-2L4 7.1 6.2 5l2.2 1.5 2-.9z',
  home: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c.6-4 3.8-6 8-6s7.400 2 8 6',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4',
  eye: 'M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  lock: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8v.01',
  warning: 'M12 4l9.500 16h-19zM12 10v5M12 17.500v.01',
};
export const glyph = (name: string): ReactNode => icon(ICON_PATHS[name] ?? '');

export const picture = (): ReactNode => b('picture');
export const person = (initials = 'MK'): ReactNode => b('avatar', initials);
