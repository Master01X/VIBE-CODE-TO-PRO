import { createElement, type ReactNode } from 'react';
import './resource-preview.css';

/**
 * Small drawings of each design word. They sit inside buttons, so they are built only from
 * plain spans: nothing in them can be clicked, focused or read out.
 */
const b = (classes: string, ...children: ReactNode[]): ReactNode =>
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

const line = (width: number, tone = ''): ReactNode => (
  <span className={`rp-line${tone ? ` rp-${tone}` : ''}`} style={{ width: `${width}%` }} />
);
const button = (label: string, kind = 'main'): ReactNode => b(`btn ${kind}`, label);
const text = (label: string, kind = 'small'): ReactNode => b(kind, label);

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
const glyph = (name: string): ReactNode => icon(ICON_PATHS[name] ?? '');

export const ResourceIcon = ({ name }: { name: string }) => <>{glyph(name)}</>;

const picture = (): ReactNode => b('picture');
const person = (initials = 'MK'): ReactNode => b('avatar', initials);
const menuRows = (): ReactNode =>
  b('menu raised', text('Rename'), text('Duplicate'), text('Delete', 'small red'));
const miniPage = (...children: ReactNode[]): ReactNode => b('page', ...children);
const miniCard = (): ReactNode => b('card', picture(), line(80), line(50, 'faint'));
const tableRow = (name: string, amount: string): ReactNode => b('trow', text(name), text(amount));

const previews: Readonly<Record<string, () => ReactNode>> = {
  navbar: () =>
    b('bar', b('logo'), b('grow'), text('Features'), text('Pricing'), button('Sign up')),
  sidebar: () =>
    miniPage(
      b('side', line(80, 'accent'), line(70), line(60), line(75)),
      b('body', line(50, 'strong'), line(90, 'faint'), line(80, 'faint')),
    ),
  tabs: () =>
    b(
      'stack wide',
      b('tabs', b('tab on', 'Overview'), b('tab', 'Activity'), b('tab', 'Settings')),
      line(85, 'faint'),
      line(60, 'faint'),
    ),
  breadcrumb: () =>
    b(
      'row',
      text('Home', 'small blue'),
      text('/'),
      text('Projects', 'small blue'),
      text('/'),
      text('Website', 'small strongtext'),
    ),
  'hamburger-menu': () =>
    b(
      'phone',
      b('row spread', b('logo'), glyph('hamburger')),
      line(90, 'faint'),
      line(70, 'faint'),
    ),
  pagination: () =>
    b('row', b('num', '‹'), b('num', '1'), b('num on', '2'), b('num', '3'), b('num', '›')),
  stepper: () =>
    b('row', b('step done', '✓'), b('rule'), b('step on', '2'), b('rule'), b('step', '3')),
  'command-palette': () =>
    b(
      'menu raised wide',
      b('row', glyph('search'), text('Go to…')),
      b('picked', 'Settings'),
      text('Projects'),
    ),

  'primary-button': () => b('row', text('Cancel'), button('Save changes')),
  'secondary-button': () => b('row', button('Cancel', 'outline'), button('Save changes')),
  'icon-button': () =>
    b(
      'row',
      b('iconbtn', glyph('pencil')),
      b('iconbtn', glyph('trash')),
      b('iconbtn', glyph('kebab')),
    ),
  fab: () => b('phone', line(90, 'faint'), line(75, 'faint'), line(85, 'faint'), b('fab', '+')),
  'dropdown-menu': () => b('stack', b('btn outline', 'Options ▾'), menuRows()),
  'segmented-control': () =>
    b('segments', b('segment', 'Day'), b('segment on', 'Week'), b('segment', 'Month')),
  toggle: () => b('row', b('switch on', b('knob')), b('switch', b('knob'))),
  checkbox: () =>
    b(
      'stack',
      b('row', b('check on', '✓'), text('Cheese')),
      b('row', b('check on', '✓'), text('Olives')),
      b('row', b('check'), text('Onion')),
    ),
  radio: () =>
    b(
      'stack',
      b('row', b('radio on'), text('Standard')),
      b('row', b('radio'), text('Express')),
      b('row', b('radio'), text('Pick up')),
    ),
  'text-field': () =>
    b('stack wide', text('Work email', 'small strongtext'), b('field', 'name@work.com')),
  'text-area': () =>
    b('stack wide', text('Message', 'small strongtext'), b('field tall', 'Tell us more…')),
  'search-bar': () => b('field', glyph('search'), 'Search projects'),
  select: () => b('field spread', 'Norway', glyph('chevron')),
  'date-picker': () =>
    b(
      'calendar raised',
      ...Array.from({ length: 21 }, (_, day) => b(day === 9 ? 'day on' : 'day', String(day + 1))),
    ),
  'range-slider': () => b('row wide', b('track', b('filled'), b('handle')), text('€320')),
  dropzone: () => b('drop', glyph('download'), text('Drop files here or browse')),

  card: () => miniCard(),
  'data-table': () =>
    b(
      'table',
      b('trow head', text('Order'), text('Total')),
      tableRow('#1042', '€80'),
      tableRow('#1041', '€25'),
    ),
  'list-row': () =>
    b(
      'stack wide',
      b('row', person(), b('stack grow', line(50, 'strong'), line(85, 'faint')), text('9:41')),
      b('row', person('AL'), b('stack grow', line(40, 'strong'), line(75, 'faint')), text('8:12')),
    ),
  badge: () =>
    b('row', b('badge green', 'Paid'), b('badge amber', 'Due'), b('badge redfill', 'Overdue')),
  chip: () => b('row', b('chip on', 'Design ×'), b('chip', 'Urgent ×'), b('chip', 'Mine ×')),
  avatar: () => b('row', person('MK'), person('AL'), person('JO')),
  accordion: () =>
    b(
      'stack wide',
      b(
        'fold open',
        b('row spread', text('Can I cancel?', 'small strongtext'), '▴'),
        line(90, 'faint'),
      ),
      b('fold', b('row spread', text('Is it safe?', 'small strongtext'), '▾')),
    ),
  carousel: () =>
    b(
      'stack center',
      b('row', '‹', b('slide', picture()), '›'),
      b('row', b('pip on'), b('pip'), b('pip')),
    ),
  'progress-bar': () => b('row wide', b('meter', b('metered')), text('6 of 10')),

  modal: () =>
    b(
      'dim',
      b(
        'dialog',
        text('Delete project?', 'small strongtext'),
        line(90, 'faint'),
        b('row end', button('Cancel', 'outline'), button('Delete', 'danger')),
      ),
    ),
  drawer: () =>
    b(
      'dim',
      b('drawer', line(70, 'strong'), line(90, 'faint'), line(80, 'faint'), line(85, 'faint')),
    ),
  'bottom-sheet': () =>
    b('phone dimmed', b('sheet', b('grab'), line(70, 'strong'), line(85, 'faint'))),
  toast: () =>
    miniPage(b('body', line(50, 'strong'), line(80, 'faint')), b('toast', '✓ Changes saved  Undo')),
  banner: () =>
    b(
      'stack wide',
      b('banner', 'Payments are paused until 14:00  ×'),
      line(60, 'strong'),
      line(85, 'faint'),
    ),
  tooltip: () => b('stack center', b('tip', 'Edit name'), b('iconbtn', glyph('pencil'))),
  popover: () =>
    b(
      'stack center',
      b('btn outline', 'Colour'),
      b(
        'menu raised',
        b('row', b('swatch amberfill'), b('swatch bluefill'), b('swatch greenfill')),
      ),
    ),

  hero: () =>
    miniPage(b('body center', line(75, 'strong big'), line(55, 'faint'), button('Start free'))),
  'logo-strip': () =>
    b('row', b('brand', 'NORD'), b('brand', 'acme'), b('brand', 'Orbit'), b('brand', 'VELA')),
  'feature-grid': () =>
    b(
      'grid3',
      ...['◆', '●', '▲'].map((mark) =>
        b('card', text(mark, 'small amber'), line(70, 'strong'), line(95, 'faint')),
      ),
    ),
  'bento-grid': () => b('bento', b('cell a'), b('cell'), b('cell'), b('cell c')),
  testimonials: () =>
    b(
      'card wide',
      text('“It saved us a full day every week.”', 'small strongtext'),
      b('row', person(), text('Name, Company')),
    ),
  'stats-row': () =>
    b(
      'row',
      ...(
        [
          ['12k', 'users'],
          ['98%', 'uptime'],
          ['4.8', 'rating'],
        ] as const
      ).map(([value, label]) => b('stack center', text(value, 'number'), text(label))),
    ),
  'pricing-table': () =>
    b(
      'grid3',
      b('card', text('Free'), text('€0', 'number'), line(80, 'faint')),
      b('card hot', text('Pro'), text('€12', 'number'), line(80, 'accent')),
      b('card', text('Team'), text('€30', 'number'), line(80, 'faint')),
    ),
  faq: () =>
    b(
      'stack wide',
      text('Questions', 'small strongtext'),
      ...['How does it work?', 'Can I cancel?'].map((question) =>
        b('fold', b('row spread', text(question), '▾')),
      ),
    ),
  'cta-section': () => b('band', text('Ready to start?', 'small strongtext'), button('Sign up')),
  'site-footer': () =>
    b(
      'stack wide',
      b(
        'grid3',
        ...[1, 2, 3].map(() =>
          b('stack', line(60, 'strong'), line(80, 'faint'), line(70, 'faint')),
        ),
      ),
      b('hair'),
      text('© 2026 Company'),
    ),
  'login-form': () =>
    b('card narrow', b('field', 'Email'), b('field', 'Password'), button('Sign in')),
  dashboard: () =>
    b(
      'stack wide',
      b(
        'grid3',
        b('card', text('Sales'), text('€4k', 'number')),
        b('card', text('Orders'), text('82', 'number')),
        b('card', text('New'), text('17', 'number')),
      ),
      b(
        'bars',
        ...[40, 65, 50, 85, 70, 95].map((height) => (
          <span key={height} style={{ height: `${height}%` }} />
        )),
      ),
    ),
  'settings-page': () =>
    b(
      'stack wide',
      b('row spread', text('Email news', 'small strongtext'), b('switch on', b('knob'))),
      b('hair'),
      b('row spread', text('Sound', 'small strongtext'), b('switch', b('knob'))),
    ),
  kanban: () =>
    b(
      'grid3',
      b('lane', text('To do'), b('ticket'), b('ticket')),
      b('lane', text('Doing'), b('ticket hot')),
      b('lane', text('Done'), b('ticket'), b('ticket')),
    ),
  'chat-view': () =>
    b(
      'stack wide',
      b('bubble them', 'Is it ready?'),
      b('bubble me', 'Yes, sent!'),
      b('field', 'Message…'),
    ),
  feed: () =>
    b(
      'stack wide',
      ...['AL', 'JO', 'MK'].map((initials) =>
        b('row', person(initials), b('stack grow', line(60, 'strong'), line(90, 'faint'))),
      ),
    ),

  'centered-column': () =>
    miniPage(
      b(
        'body center',
        b('column', line(70, 'strong'), line(100, 'faint'), line(100, 'faint'), line(80, 'faint')),
      ),
    ),
  'two-column': () =>
    b('grid2', b('stack', line(80, 'strong'), line(95, 'faint'), line(70, 'faint')), picture()),
  'split-screen': () => b('split', b('half', b('field', 'Email'), button('Join')), picture()),
  'sidebar-layout': () =>
    miniPage(
      b('side', line(80, 'accent'), line(70), line(60)),
      b('body', line(95, 'faint'), line(85, 'faint'), line(90, 'faint')),
    ),
  'card-grid': () => b('grid3', ...[1, 2, 3, 4, 5, 6].map(() => b('cell'))),
  masonry: () =>
    b(
      'masonry',
      b('stack', b('cell tall'), b('cell')),
      b('stack', b('cell'), b('cell tall')),
      b('stack', b('cell mid'), b('cell mid')),
    ),
  'list-detail': () =>
    miniPage(
      b('side broad', b('picked', 'Anna'), text('Jonas'), text('Mia')),
      b('body', line(50, 'strong'), line(90, 'faint'), line(80, 'faint')),
    ),
  'sticky-header': () =>
    b(
      'phone',
      b('stuck', b('logo'), line(40)),
      b(
        'scroller',
        line(90, 'faint'),
        line(75, 'faint'),
        line(85, 'faint'),
        line(60, 'faint'),
        line(90, 'faint'),
        line(70, 'faint'),
      ),
    ),
  'full-bleed': () =>
    b(
      'page column',
      b('column', line(60, 'strong')),
      b('bleed'),
      b('column', line(90, 'faint'), line(70, 'faint')),
    ),
  'padding-word': () => b('space inside', b('content', 'Text')),
  'margin-word': () => b('space outside', b('content', 'Box')),
  'gap-word': () =>
    b(
      'gaps',
      b('content', 'A'),
      b('gapmark', '16'),
      b('content', 'B'),
      b('gapmark', '16'),
      b('content', 'C'),
    ),
  alignment: () => b('aligned', line(70, 'strong'), line(95, 'faint'), button('Go')),
  responsive: () =>
    b(
      'row bottom',
      b('device desk', ...[1, 2, 3].map(() => b('cell'))),
      b('device tab', b('cell'), b('cell')),
      b('device mob', b('cell')),
    ),
  breakpoint: () =>
    b(
      'row',
      b('device desk', ...[1, 2, 3].map(() => b('cell'))),
      text('768px', 'small amber'),
      b('device mob', b('cell'), b('cell'), b('cell')),
    ),
  'mobile-first': () =>
    b(
      'row bottom',
      b('device mob hot', b('cell'), b('cell')),
      text('→'),
      b('device desk', ...[1, 2, 3].map(() => b('cell'))),
    ),

  minimal: () => b('look minimal', b('looktitle', 'Less, but better'), b('lookbtn', 'Read')),
  flat: () => b('look flat', b('looktitle', 'Hello'), b('lookbtn', 'Start')),
  glassmorphism: () => b('look glass', b('pane', 'Frosted panel')),
  neumorphism: () => b('look neu', b('lookbtn', 'Play')),
  brutalist: () => b('look brutal', b('lookbtn', 'BUY NOW')),
  editorial: () =>
    b(
      'look editorial',
      b('looktitle', 'The Quiet Hour'),
      b('hair'),
      b('lookbody', 'An essay on slow work'),
    ),
  'dark-mode': () => b('modes', b('mode light', 'Aa'), b('mode dark', 'Aa')),
  'rounded-corners': () => b('row', b('corner none'), b('corner some'), b('corner lots')),
  pill: () => b('row', b('btn main pillshape', 'Follow'), b('chip', 'News')),
  'drop-shadow': () => b('look paper', b('row wideapart', b('plate'), b('plate shadowed'))),
  divider: () => b('stack wide', line(70), b('hair'), line(60), b('hair'), line(75)),
  gradient: () => b('gradient'),
  'accent-colour': () =>
    b('row', b('swatch big amberfill'), button('Save'), text('Link', 'small amber')),
  'neutral-palette': () => b('greys', b('g1'), b('g2'), b('g3'), b('g4'), b('g5')),
  contrast: () => b('modes', b('mode weak', 'Hard'), b('mode light', 'Easy')),
  'visual-hierarchy': () =>
    b('stack', text('€1,240', 'huge'), text('Due 4 May', 'small strongtext'), text('Invoice 1042')),
  whitespace: () =>
    b(
      'row',
      b('crowd', line(90), line(80), line(95), line(70), line(85)),
      b('crowd airy', line(80), line(60)),
    ),
  density: () =>
    b(
      'row',
      b('crowd', line(90), line(80), line(95), line(70), line(85), line(75)),
      b('crowd airy', line(90), line(80), line(85)),
    ),
  'heading-levels': () =>
    b('stack', text('Heading', 'huge'), text('Subheading', 'number'), text('Body text')),
  eyebrow: () => b('stack', text('NEW IN 2.0', 'small amber'), text('Faster search', 'number')),
  'caption-text': () => b('stack', picture(), text('Figure 1. Sales by month')),
  'serif-sans': () => b('row wideapart', b('type serif', 'Ag'), b('type', 'Ag')),
  monospace: () => b('mono', 'ORD-1042'),
  truncation: () => b('card narrow', b('cut', 'A very long project name that does not fit')),

  'hover-state': () => b('row', button('Open', 'outline'), b('btn outline hovered', 'Open')),
  'focus-ring': () => b('row', button('Open', 'outline'), b('btn outline focused', 'Open')),
  'pressed-state': () => b('row', button('Open'), b('btn main pressed', 'Open')),
  'selected-state': () => b('menu', text('Inbox'), b('picked', 'Projects'), text('Archive')),
  'disabled-state': () => b('row', button('Continue'), b('btn main disabled', 'Continue')),
  spinner: () => b('spinner'),
  skeleton: () => b('row wide', b('bone round'), b('stack grow', b('bone'), b('bone short'))),
  'empty-state': () =>
    b(
      'stack center',
      glyph('plus'),
      text('No projects yet', 'small strongtext'),
      button('Create project'),
    ),
  'error-state': () =>
    b(
      'stack wide',
      b('field wrong', 'mia@mail'),
      text('Add the part after the dot, such as .com', 'small red'),
    ),
  'success-state': () =>
    b('stack center', b('step done', '✓'), text('Payment received', 'small strongtext')),
  'transition-word': () => b('row', b('mover')),
  'fade-in': () => b('row', b('fader f1'), b('fader f2'), b('fader f3')),
  'reduced-motion': () =>
    b(
      'row wideapart',
      b('stack center', b('mover'), text('Normal')),
      b('stack center', b('plate tiny'), text('Reduced')),
    ),
};

export const ResourcePreview = ({ id, large = false }: { id: string; large?: boolean }) => (
  <span className={`rp${large ? ' rp-large' : ''}`} aria-hidden="true">
    {previews[id]?.() ?? b('iconstage', glyph(id.replace(/^icon-/, '')))}
  </span>
);
