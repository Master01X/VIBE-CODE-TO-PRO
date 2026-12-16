import type { CSSProperties, ReactNode } from 'react';
import { b, button, glyph, line, picture, text } from './preview-parts.js';
import './wrong-preview.css';

const box = (style: CSSProperties, ...children: ReactNode[]): ReactNode => (
  <span className="wr-box" style={style}>
    {children.map((child, index) => (
      <span className="wr-slot" key={index}>
        {child}
      </span>
    ))}
  </span>
);
const words = (content: string, style: CSSProperties = {}): ReactNode => (
  <span className="wr-words" style={style}>
    {content}
  </span>
);
const at = (left: number, top: number, child: ReactNode, layer = 1): ReactNode => (
  <span className="wr-at" style={{ left, top, zIndex: layer }}>
    {child}
  </span>
);
const scene = (...children: ReactNode[]): ReactNode => b('wrongscene', ...children);

/** Each fault, drawn wrong and drawn right. */
const drawings: Readonly<Record<string, (fixed: boolean) => ReactNode>> = {
  overflow: (fixed) => (
    <span className={`wr-button${fixed ? '' : ' wr-tight'}`}>Download invoice</span>
  ),
  clipping: (fixed) => (
    <span className="wr-clip" style={{ overflow: fixed ? 'visible' : 'hidden' }}>
      <span className="wr-words">Options ▾</span>
      {b('menu raised', text('Rename'), text('Copy'), text('Delete', 'small red'))}
    </span>
  ),
  distortion: (fixed) => (
    <span className="wr-frame">
      <span className={fixed ? 'wr-face' : 'wr-face wr-squashed'}>
        <i />
        <i />
        <b />
      </span>
    </span>
  ),
  cramped: (fixed) =>
    box(
      { width: 140, padding: fixed ? 12 : 1, gap: fixed ? 9 : 0 },
      words('Monthly plan', { fontWeight: 700 }),
      text('Billed on the 1st'),
      button('Change'),
    ),
  'line-length': (fixed) =>
    b(
      'page',
      b(
        'body center',
        ...(fixed
          ? [line(46), line(46), line(46), line(46), line(30)]
          : [line(100), line(100), line(70)]),
      ),
    ),
  'sideways-scroll': (fixed) => (
    <span className="wr-phone">
      {line(80, 'strong')}
      <span className="wr-wide" style={{ width: fixed ? '100%' : 112 }} />
      {line(90, 'faint')}
      {line(70, 'faint')}
      {!fixed && <span className="wr-scrollbar wr-flat" />}
    </span>
  ),

  misaligned: (fixed) =>
    scene(
      at(14, 10, words('Your order', { fontWeight: 700 })),
      at(fixed ? 14 : 22, 32, text('Two items')),
      at(fixed ? 14 : 8, 54, button('Pay now')),
      at(14, 4, <span className="wr-guide" />, 0),
    ),
  'off-centre': (fixed) => (
    <span className="wr-round" style={fixed ? {} : { padding: '4px 0 0 7px', placeItems: 'start' }}>
      {glyph('plus')}
    </span>
  ),
  overlap: (fixed) => (
    <span className="wr-card">
      <span
        className="wr-words"
        style={{
          fontWeight: 700,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        Summer in Lisbon
      </span>
      <span className={fixed ? 'wr-new' : 'wr-new wr-over'}>New</span>
    </span>
  ),
  stacking: (fixed) =>
    scene(
      at(8, 2, b('btn outline', 'Sort ▾')),
      at(8, 30, b('menu raised', text('Newest'), text('Oldest'), text('Price')), fixed ? 3 : 1),
      at(34, 50, <span className="wr-cover">Card</span>, 2),
    ),
  'uneven-cards': (fixed) => (
    <span className="wr-three" style={{ alignItems: fixed ? 'stretch' : 'start' }}>
      {[1, 3, 2].map((lines) => (
        <span className="wr-mini" key={lines}>
          {Array.from({ length: lines }, (_, index) => (
            <i key={index} />
          ))}
          <b />
        </span>
      ))}
    </span>
  ),
  widow: (fixed) =>
    words(fixed ? 'Plan your week\nin ten minutes' : 'Plan your week in ten\nminutes', {
      fontSize: 14,
      fontWeight: 700,
      whiteSpace: 'pre',
    }),

  'low-contrast': (fixed) => (
    <span className="wr-paper" style={{ color: fixed ? '#3a4652' : '#d2d8de' }}>
      Your trial ends on Friday.
    </span>
  ),
  blurry: (fixed) => (
    <span className="wr-photo" style={fixed ? {} : { filter: 'blur(2.6px)' }}>
      {picture()}
    </span>
  ),
  inconsistent: (fixed) =>
    b(
      'stack center',
      ...(fixed
        ? ['Save', 'Send', 'Share'].map((label) => (
            <span className="wr-choice" key={label}>
              {label}
            </span>
          ))
        : [
            <span className="wr-choice" key="a">
              Save
            </span>,
            <span
              className="wr-choice"
              key="b"
              style={{ borderRadius: 99, background: '#3f9d6b', color: '#fff', fontSize: 13 }}
            >
              SEND
            </span>,
            <span
              className="wr-choice"
              key="c"
              style={{ borderRadius: 0, background: '#b9c4ce', color: '#1f2a33', fontSize: 9 }}
            >
              share
            </span>,
          ]),
    ),
  'weak-hierarchy': (fixed) =>
    b(
      'stack',
      words('Total to pay', fixed ? { color: 'var(--mu)', fontSize: 10.5 } : {}),
      words('€1,240', fixed ? { fontSize: 24, fontWeight: 700, lineHeight: 1.1 } : {}),
      words('Due 4 May', fixed ? { color: 'var(--mu)', fontSize: 10.5 } : {}),
    ),
  'fallback-font': (fixed) =>
    words('Good morning', {
      fontSize: 18,
      fontWeight: 700,
      ...(fixed ? {} : { fontFamily: "'Times New Roman', Times, serif" }),
    }),
  'broken-image': (fixed) =>
    fixed ? (
      <span className="wr-photo">{picture()}</span>
    ) : (
      <span className="wr-missing">
        <span className="wr-torn" />
        team.jpg
      </span>
    ),

  'layout-shift': (fixed) => (
    <span className="wr-loading">
      <span className={fixed ? 'wr-late wr-kept' : 'wr-late'}>{picture()}</span>
      {line(90, 'strong')}
      {line(70, 'faint')}
      {button('Buy')}
    </span>
  ),
  'theme-flash': (fixed) => (
    <span className={fixed ? 'wr-night' : 'wr-night wr-flash'}>Good evening</span>
  ),
  'no-feedback': (fixed) =>
    b(
      'stack center',
      button('Save'),
      words(fixed ? '✓ Saved' : '?', { color: fixed ? 'var(--ok)' : 'var(--mu)', fontWeight: 700 }),
    ),
  jank: (fixed) => <span className={fixed ? 'wr-ball' : 'wr-ball wr-choppy'} />,
  'small-target': (fixed) => (
    <span className={fixed ? 'wr-target wr-roomy' : 'wr-target'}>{glyph('trash')}</span>
  ),
  'nested-scroll': (fixed) => (
    <span className="wr-window">
      {line(60, 'strong')}
      <span className={fixed ? 'wr-inner wr-open' : 'wr-inner'}>
        {line(80, 'faint')}
        {line(70, 'faint')}
        {line(75, 'faint')}
        {!fixed && <span className="wr-scrollbar" />}
      </span>
      <span className="wr-scrollbar" />
    </span>
  ),
};

/** A design fault. Shows the faulty version unless `fixed` is set. */
export const WrongPreview = ({ id, fixed = false }: { id: string; fixed?: boolean }) => (
  <span className="rp wr" aria-hidden="true">
    {drawings[id.replace(/^wrong-/, '')]?.(fixed)}
  </span>
);
