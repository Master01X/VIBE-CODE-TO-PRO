import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import './motion-demo.css';

/** What a drawing knows: `live` can be used, the small ones in the gallery only play. */
interface Demo {
  readonly live: boolean;
  readonly on: boolean;
  /** Goes up every time the movement starts. */
  readonly run: number;
  readonly flip: () => void;
  readonly play: () => void;
}

const vars = (values: Record<`--${string}`, string | number>): CSSProperties => values;

const clamp = (value: number, limit: number): number => Math.max(-limit, Math.min(limit, value));

const isStill = (): boolean =>
  document.documentElement.dataset.reducedMotion === 'true' ||
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/** How many screen pixels one CSS pixel takes: the app and the drawings can be zoomed. */
const scaleOf = (element: HTMLElement): number =>
  element.getBoundingClientRect().width / (element.offsetWidth || 1) || 1;

/** A button in the live demo. In the gallery the card itself is the button. */
const Tap = ({
  live,
  className,
  label,
  style,
  onTap,
  children,
}: {
  readonly live: boolean;
  readonly className: string;
  readonly label?: string;
  readonly style?: CSSProperties;
  readonly onTap: () => void;
  readonly children?: ReactNode;
}) =>
  live ? (
    <button type="button" className={className} aria-label={label} style={style} onClick={onTap}>
      {children}
    </button>
  ) : (
    <span className={className} style={style}>
      {children}
    </span>
  );

const Tick = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 8.5 6.5 12 13 4.5" />
  </svg>
);

const HOLD_MS = 1200;
const HoldToConfirm = ({ live, on }: Demo) => {
  const [pressed, setPressed] = useState(false);
  const [done, setDone] = useState(false);
  const holding = pressed || on;
  useEffect(() => {
    const timer = setTimeout(() => setDone(holding), holding ? HOLD_MS : 900);
    return () => clearTimeout(timer);
  }, [holding]);
  const className = `mo-button mo-hold${holding ? ' holding' : ''}${done ? ' done' : ''}`;
  const face = (
    <>
      <i />
      <span>{done ? 'Deleted' : 'Hold to delete'}</span>
    </>
  );
  if (!live) return <span className={className}>{face}</span>;
  const key = (event: KeyboardEvent, down: boolean): void => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    setPressed(down);
  };
  const release = (): void => setPressed(false);
  return (
    <button
      type="button"
      className={className}
      onPointerDown={() => setPressed(true)}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onKeyDown={(event) => key(event, true)}
      onKeyUp={(event) => key(event, false)}
      onBlur={release}
    >
      {face}
    </button>
  );
};

/** Follows the pointer: --px and --py go from -1 to 1 over the area. */
const Follow = ({
  live,
  className,
  children,
}: {
  readonly live: boolean;
  readonly className: string;
  readonly children: ReactNode;
}) => {
  const place = (area: HTMLElement, near: boolean, x: number, y: number): void => {
    area.classList.toggle('near', near);
    area.style.setProperty('--px', String(x));
    area.style.setProperty('--py', String(y));
  };
  return (
    <div
      className={className}
      onPointerMove={({ currentTarget, clientX, clientY }) => {
        if (!live) return;
        const box = currentTarget.getBoundingClientRect();
        place(
          currentTarget,
          true,
          ((clientX - box.left) / box.width) * 2 - 1,
          ((clientY - box.top) / box.height) * 2 - 1,
        );
      }}
      onPointerLeave={({ currentTarget }) => place(currentTarget, false, 0, 0)}
    >
      {children}
    </div>
  );
};

const Dock = ({ live }: Demo) => {
  const grow = (dock: HTMLElement, pointer: number | null): void => {
    for (const item of dock.querySelectorAll<HTMLElement>('span')) {
      if (pointer === null) {
        item.style.removeProperty('--grow');
        continue;
      }
      const box = item.getBoundingClientRect();
      const away = Math.abs(pointer - box.left - box.width / 2);
      item.style.setProperty('--grow', String(Math.max(0, 1 - away / (box.width * 2.4))));
    }
  };
  return (
    <div
      className="mo-dock"
      onPointerMove={({ currentTarget, clientX }) => live && grow(currentTarget, clientX)}
      onPointerLeave={({ currentTarget }) => grow(currentTarget, null)}
    >
      {['◆', '●', '▲', '■', '✦'].map((sign) => (
        <span key={sign}>{sign}</span>
      ))}
    </div>
  );
};

/** Something to drag sideways. `move` places it while it is dragged, `drop` lets it go. */
const Drag = ({
  live,
  className,
  move,
  drop,
  children,
}: {
  readonly live: boolean;
  readonly className: string;
  readonly move: (element: HTMLElement, distance: number, step: number) => void;
  readonly drop: (element: HTMLElement, distance: number) => void;
  readonly children?: ReactNode;
}) => {
  const from = useRef<{ start: number; last: number } | null>(null);
  const end = ({ currentTarget }: PointerEvent<HTMLElement>): void => {
    if (!from.current) return;
    const distance = (from.current.last - from.current.start) / scaleOf(currentTarget);
    from.current = null;
    currentTarget.classList.remove('dragging');
    drop(currentTarget, distance);
  };
  return (
    <div
      className={className}
      onPointerDown={({ currentTarget, clientX, pointerId }) => {
        if (!live) return;
        currentTarget.setPointerCapture?.(pointerId);
        currentTarget.classList.add('dragging');
        from.current = { start: clientX, last: clientX };
      }}
      onPointerMove={({ currentTarget, clientX }) => {
        if (!from.current) return;
        const { start, last } = from.current;
        const scale = scaleOf(currentTarget);
        from.current.last = clientX;
        move(currentTarget, (clientX - start) / scale, (clientX - last) / scale);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {children}
    </div>
  );
};

const VelocityTilt = ({ live }: Demo) => {
  const lean = useRef(0);
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(settle.current), []);
  const tilt = (card: HTMLElement, degrees: number): void => {
    lean.current = degrees;
    card.style.setProperty('--lean', `${degrees}deg`);
  };
  return (
    <Drag
      live={live}
      className="mo-task"
      move={(card, distance, step) => {
        card.style.setProperty('--dx', `${clamp(distance, 90)}px`);
        tilt(card, clamp(lean.current * 0.75 + step * 0.9, 14));
        // Held still: no speed, so no lean.
        clearTimeout(settle.current);
        settle.current = setTimeout(() => tilt(card, 0), 70);
      }}
      drop={(card) => {
        card.style.setProperty('--dx', '0px');
        tilt(card, 0);
      }}
    >
      <b>Call the client</b>
      <span>Today</span>
    </Drag>
  );
};

const SWIPE_OPEN = -56;
const SwipeAction = ({ live, on }: Demo) => {
  const start = on ? SWIPE_OPEN : 0;
  const place = (row: HTMLElement, x: number): void => row.style.setProperty('--dx', `${x}px`);
  return (
    <div className="mo-swipe">
      <span className="mo-swipe-action">Delete</span>
      <Drag
        key={String(on)}
        live={live}
        className="mo-swipe-row"
        move={(row, distance) => place(row, Math.max(-76, Math.min(0, start + distance)))}
        drop={(row, distance) => place(row, start + distance < SWIPE_OPEN / 2 ? SWIPE_OPEN : 0)}
      >
        Invoice from Ana
      </Drag>
    </div>
  );
};

const RAIL_END = 40;
const RubberBand = ({ live }: Demo) => (
  <div className="mo-rail">
    <Drag
      live={live}
      className="mo-rail-knob"
      move={(knob, distance) => {
        const inside = clamp(distance, RAIL_END);
        knob.style.setProperty('--dx', `${clamp(inside + (distance - inside) / 3, 80)}px`);
      }}
      drop={(knob) => knob.style.setProperty('--dx', '0px')}
    />
  </div>
);

const TabPill = ({ live, on }: Demo) => {
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => setPicked(null), [on]);
  const at = picked ?? (on ? 1 : 0);
  return (
    <div className="mo-tabs" style={vars({ '--at': at })}>
      <i />
      {['Day', 'Week', 'Month'].map((name, index) => (
        <Tap
          key={name}
          live={live}
          className={`mo-tab${index === at ? ' on' : ''}`}
          onTap={() => setPicked(index)}
        >
          {name}
        </Tap>
      ))}
    </div>
  );
};

const STEPS = 4;
const DirectionSlide = ({ live, on }: Demo) => {
  const [step, setStep] = useState({ page: 1, from: '' });
  const go = (by: 1 | -1): void =>
    setStep((now) => {
      const page = Math.max(1, Math.min(STEPS, now.page + by));
      return page === now.page ? now : { page, from: by === 1 ? 'mo-right' : 'mo-left' };
    });
  const before = useRef(on);
  useEffect(() => {
    if (before.current !== on) go(on ? 1 : -1);
    before.current = on;
  }, [on]);
  return (
    <div className="mo-steps">
      <div className="mo-window">
        <b key={step.page} className={step.from}>
          Step {step.page}
        </b>
      </div>
      <p>
        <Tap live={live} className="mo-chip" onTap={() => go(-1)}>
          Back
        </Tap>
        <Tap live={live} className="mo-chip" onTap={() => go(1)}>
          Next
        </Tap>
      </p>
    </div>
  );
};

const HEART =
  'M24 41C8 29 3 22 3 14A10.5 10.5 0 0 1 24 10 10.5 10.5 0 0 1 45 14C45 22 40 29 24 41Z';
const LiquidHeart = ({ live, flip }: Demo) => {
  const id = useId();
  return (
    <Tap live={live} className="mo-heart" label="Like" onTap={flip}>
      <svg viewBox="0 0 48 44" aria-hidden="true">
        <clipPath id={id}>
          <path d={HEART} />
        </clipPath>
        <g clipPath={`url(#${id})`}>
          <g className="mo-liquid">
            <path d="M-48 4Q-42 0-36 4T-24 4-12 4 0 4 12 4 24 4 36 4 48 4V52H-48Z" />
          </g>
        </g>
        <path className="mo-outline" d={HEART} />
      </svg>
    </Tap>
  );
};

const Ripple = ({ live, play }: Demo) => {
  const [from, setFrom] = useState({ '--x': '50%', '--y': '50%' } as const as Record<
    '--x' | '--y',
    string
  >);
  const face = (
    <>
      Save changes
      <i style={vars(from)} />
    </>
  );
  if (!live) return <span className="mo-button mo-ripple">{face}</span>;
  return (
    <button
      type="button"
      className="mo-button mo-ripple"
      onClick={({ currentTarget, clientX, clientY, detail }) => {
        const box = currentTarget.getBoundingClientRect();
        // The keyboard has no place to start from, so then it starts in the middle.
        const at = (pointer: number, start: number, size: number): string =>
          detail > 0 ? `${((pointer - start) / size) * 100}%` : '50%';
        setFrom({
          '--x': at(clientX, box.left, box.width),
          '--y': at(clientY, box.top, box.height),
        });
        play();
      }}
    >
      {face}
    </button>
  );
};

const SECRET = 'ACCESS GRANTED';
// No letters that could form a word by chance.
const SIGNS = 'XZ0123456789#%&<>/+=';
const DECODE_MS = 1200;
const TextDecode = ({ on, run }: Demo) => {
  const [text, setText] = useState(SECRET);
  useEffect(() => {
    if (!on || isStill()) return;
    const started = performance.now();
    let frame = 0;
    const draw = (now: number): void => {
      const settled = Math.floor(((now - started) / DECODE_MS) * SECRET.length);
      setText(
        [...SECRET]
          .map((letter, index) =>
            index < settled || letter === ' '
              ? letter
              : SIGNS[Math.floor(now / 50 + index * 7.3) % SIGNS.length],
          )
          .join(''),
      );
      if (settled < SECRET.length) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      setText(SECRET);
    };
  }, [on, run]);
  return (
    <div className="mo-decode" role="img" aria-label={SECRET}>
      {text}
    </div>
  );
};

const SLIDES = ['Rome', 'Oslo', 'Lima', 'Cairo'];
const CarouselDepth = ({ live, on }: Demo) => {
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => setPicked(null), [on]);
  const at = picked ?? (on ? 2 : 1);
  return (
    <div className="mo-carousel">
      {SLIDES.map((name, index) => {
        const away = Math.abs(index - at);
        return (
          <Tap
            key={name}
            live={live}
            className={`mo-slide mo-slide-${index}`}
            style={{
              ...vars({ '--off': index - at, '--away': away }),
              zIndex: SLIDES.length - away,
            }}
            onTap={() => setPicked(index)}
          >
            {name}
          </Tap>
        );
      })}
    </div>
  );
};

const NUMBERS = ['128', '354'] as const;

type Kind = 'flip' | 'play' | 'pulse';

interface DemoDrawing {
  readonly kind: Kind;
  readonly hint: string;
  readonly draw: (demo: Demo) => ReactNode;
}

/** `flip` goes there and back, `play` runs once each time, `pulse` goes back by itself. */
const DEMOS: Readonly<Record<string, DemoDrawing>> = {
  'toggle-squash': {
    kind: 'flip',
    hint: 'Click the switch.',
    draw: ({ live, flip }) => (
      <Tap live={live} className="mo-switch" label="Switch" onTap={flip}>
        <i />
      </Tap>
    ),
  },
  'hold-to-confirm': {
    kind: 'pulse',
    hint: 'Hold the button down, or let go early.',
    draw: (demo) => <HoldToConfirm {...demo} />,
  },
  'magnetic-button': {
    kind: 'pulse',
    hint: 'Move the mouse around the button.',
    draw: ({ live }) => (
      <Follow live={live} className="mo-magnet">
        <span className="mo-button">Get started</span>
      </Follow>
    ),
  },
  'button-progress': {
    kind: 'play',
    hint: 'Click the button.',
    draw: ({ live, play }) => (
      <Tap live={live} className="mo-button mo-progress" label="Upload" onTap={play}>
        <i />
        <span className="a">Upload</span>
        <span className="b">Uploading</span>
        <span className="c">Done ✓</span>
      </Tap>
    ),
  },
  'button-morph': {
    kind: 'play',
    hint: 'Click the button.',
    draw: ({ live, play }) => (
      <Tap live={live} className="mo-morph" label="Pay now" onTap={play}>
        <span>Pay now</span>
        <i />
        <Tick />
      </Tap>
    ),
  },
  ripple: {
    kind: 'play',
    hint: 'Click different places on the button.',
    draw: (demo) => <Ripple {...demo} />,
  },
  'press-scale': {
    kind: 'pulse',
    hint: 'Press the button and keep it down.',
    draw: ({ live }) => (
      <Tap live={live} className="mo-button mo-press" onTap={() => undefined}>
        Continue
      </Tap>
    ),
  },
  'shine-sweep': {
    kind: 'play',
    hint: 'Click the button.',
    draw: ({ live, play }) => (
      <Tap live={live} className="mo-button mo-shine" onTap={play}>
        Go premium
        <i />
      </Tap>
    ),
  },
  'icon-swap': {
    kind: 'flip',
    hint: 'Click the icon.',
    draw: ({ live, flip }) => (
      <Tap live={live} className="mo-swap" label="Copy" onTap={flip}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M6 6h7v7H6zM10 6V3H3v7h3" />
        </svg>
        <Tick />
      </Tap>
    ),
  },
  'liquid-heart': {
    kind: 'flip',
    hint: 'Click the heart to fill it, and again to drain it.',
    draw: (demo) => <LiquidHeart {...demo} />,
  },
  'checkmark-draw': {
    kind: 'play',
    hint: 'Press Play to draw it again.',
    draw: () => (
      <svg className="mo-check" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="20" pathLength="1" transform="rotate(-90 24 24)" />
        <path d="M15 25 21.5 31.5 34 18" pathLength="1" />
      </svg>
    ),
  },
  'dark-mode-wipe': {
    kind: 'flip',
    hint: 'Click the sun or the moon.',
    draw: ({ live, flip }) => (
      <div className="mo-theme">
        {['☾', '☀'].map((sign) => (
          <div key={sign}>
            <b>My page</b>
            <i />
            <i />
            <span>{sign}</span>
          </div>
        ))}
        {live && <button type="button" aria-label="Change between light and dark" onClick={flip} />}
      </div>
    ),
  },
  burst: {
    kind: 'play',
    hint: 'Click the star.',
    draw: ({ live, play }) => (
      <Tap live={live} className="mo-burst" label="Celebrate" onTap={play}>
        ★
        {Array.from({ length: 12 }, (_, index) => (
          <i key={index} style={vars({ '--turn': `${index * 30}deg` })} />
        ))}
      </Tap>
    ),
  },
  'tab-pill-glide': {
    kind: 'flip',
    hint: 'Choose another tab.',
    draw: (demo) => <TabPill {...demo} />,
  },
  'origin-menu': {
    kind: 'flip',
    hint: 'Click the button. The menu grows out of its corner.',
    draw: ({ live, flip }) => (
      <div className="mo-menu">
        <Tap live={live} className="mo-chip" onTap={flip}>
          Options ▾
        </Tap>
        <div>
          <span>Rename</span>
          <span>Share</span>
          <span>Delete</span>
        </div>
      </div>
    ),
  },
  'search-expand': {
    kind: 'flip',
    hint: 'Click the search icon.',
    draw: ({ live, flip }) => (
      <Tap live={live} className="mo-search" label="Search" onTap={flip}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10ZM11 11l3 3" />
        </svg>
        <span>Search projects</span>
      </Tap>
    ),
  },
  'underline-slide': {
    kind: 'flip',
    hint: 'Move the mouse over the words.',
    draw: () => (
      <div className="mo-links">
        <span>Work</span>
        <span>About</span>
        <span>Contact</span>
      </div>
    ),
  },
  'dock-magnify': {
    kind: 'pulse',
    hint: 'Move the mouse along the icons.',
    draw: (demo) => <Dock {...demo} />,
  },
  'menu-to-close': {
    kind: 'flip',
    hint: 'Click the menu button.',
    draw: ({ live, flip }) => (
      <Tap live={live} className="mo-burger" label="Menu" onTap={flip}>
        <i />
        <i />
        <i />
      </Tap>
    ),
  },
  'direction-slide': {
    kind: 'flip',
    hint: 'Click Next, then Back.',
    draw: (demo) => <DirectionSlide {...demo} />,
  },
  'velocity-tilt': {
    kind: 'play',
    hint: 'Drag the card from side to side, slowly and fast.',
    draw: (demo) => <VelocityTilt {...demo} />,
  },
  'drag-lift': {
    kind: 'play',
    hint: 'Pick the card up, move it and drop it.',
    draw: ({ live }) => (
      <div className="mo-slot">
        <Drag
          live={live}
          className="mo-lift"
          move={(card, distance) => card.style.setProperty('--dx', `${clamp(distance, 90)}px`)}
          drop={(card) => card.style.setProperty('--dx', '0px')}
        >
          ⠿ Book the room
        </Drag>
      </div>
    ),
  },
  'avatar-fan': {
    kind: 'flip',
    hint: 'Click the faces to spread them out.',
    draw: ({ live, flip }) => (
      <Tap live={live} className="mo-faces" label="Show the members" onTap={flip}>
        {['AK', 'BO', 'CE', 'DI'].map((name, index) => (
          <span key={name} style={vars({ '--turn-at': index })}>
            {name}
          </span>
        ))}
      </Tap>
    ),
  },
  'carousel-depth': {
    kind: 'flip',
    hint: 'Click a card at the side to bring it to the front.',
    draw: (demo) => <CarouselDepth {...demo} />,
  },
  'delete-collapse': {
    kind: 'flip',
    hint: 'Click ✕ on the row. Press Play to bring it back.',
    draw: ({ live, on, flip }) => (
      <div className="mo-rows">
        {['Milk', 'Old note', 'Bread'].map((name, index) => (
          <div key={name} className={index === 1 ? 'mo-gone' : undefined}>
            <p>
              {name}
              {index === 1 && !on && (
                <Tap live={live} className="mo-x" label="Delete the old note" onTap={flip}>
                  ✕
                </Tap>
              )}
            </p>
          </div>
        ))}
      </div>
    ),
  },
  'hover-tilt': {
    kind: 'pulse',
    hint: 'Move the mouse over the card.',
    draw: ({ live }) => (
      <Follow live={live} className="mo-tilt">
        <span>
          <b>Gold</b>
          Member card
        </span>
      </Follow>
    ),
  },
  stagger: {
    kind: 'play',
    hint: 'Press Play to see it again.',
    draw: () => (
      <div className="mo-list mo-stagger">
        {['Inbox', 'Today', 'Plans', 'Done'].map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
    ),
  },
  'shared-element': {
    kind: 'flip',
    hint: 'Click the picture.',
    draw: ({ live, flip }) => (
      <div className="mo-shared">
        <span />
        <span />
        <Tap live={live} className="mo-photo" label="Open the picture" onTap={flip} />
      </div>
    ),
  },
  reorder: {
    kind: 'flip',
    hint: 'Click the list to sort it.',
    draw: ({ live, flip }) => (
      <Tap live={live} className="mo-list mo-reorder" label="Sort the list" onTap={flip}>
        <span>Cara · 12</span>
        <span>Ali · 30</span>
        <span>Ben · 21</span>
      </Tap>
    ),
  },
  'swipe-action': {
    kind: 'flip',
    hint: 'Drag the row to the left.',
    draw: (demo) => <SwipeAction {...demo} />,
  },
  'card-flip': {
    kind: 'flip',
    hint: 'Click the card.',
    draw: ({ live, flip }) => (
      <Tap live={live} className="mo-flip" label="Turn the card" onTap={flip}>
        <span>What is an API?</span>
        <span>A fixed way for programs to ask each other.</span>
      </Tap>
    ),
  },
  'height-reveal': {
    kind: 'flip',
    hint: 'Click the question.',
    draw: ({ live, flip }) => (
      <div className="mo-accordion">
        <Tap live={live} className="mo-question" onTap={flip}>
          Can I cancel? <i>▾</i>
        </Tap>
        <div>
          <p>Yes, at any time. You keep access until the month ends.</p>
        </div>
      </div>
    ),
  },
  'rubber-band': {
    kind: 'play',
    hint: 'Drag the circle past the end of the line, then let go.',
    draw: (demo) => <RubberBand {...demo} />,
  },
  'skeleton-handoff': {
    kind: 'flip',
    hint: 'Press Play to load, and again to wait.',
    draw: () => (
      <div className="mo-handoff">
        <div>
          <i />
          <p>
            <i />
            <i />
          </p>
        </div>
        <div>
          <b>AK</b>
          <p>
            <b>Ana Keller</b>
            <span>Designer in Lisbon</span>
          </p>
        </div>
      </div>
    ),
  },
  'number-roll': {
    kind: 'flip',
    hint: 'Press Play to change the number.',
    draw: ({ on }) => (
      <div className="mo-number" role="img" aria-label={NUMBERS[on ? 1 : 0]}>
        {[0, 1, 2].map((place) => (
          <span key={place}>
            <i style={vars({ '--digit': NUMBERS[on ? 1 : 0][place]! })}>
              {Array.from({ length: 10 }, (_, digit) => (
                <b key={digit}>{digit}</b>
              ))}
            </i>
          </span>
        ))}
      </div>
    ),
  },
  'toast-stack': {
    kind: 'play',
    hint: 'Press Play to send three messages.',
    draw: () => (
      <div className="mo-toasts">
        <span>Saved</span>
        <span>Link copied</span>
        <span>Invite sent</span>
      </div>
    ),
  },
  'error-shake': {
    kind: 'play',
    hint: 'Click “Log in” with the wrong code.',
    draw: ({ live, play }) => (
      <div className="mo-shake">
        <span>1 2 3 4</span>
        <Tap live={live} className="mo-chip" onTap={play}>
          Log in
        </Tap>
        <em>That code is not right.</em>
      </div>
    ),
  },
  'text-decode': {
    kind: 'play',
    hint: 'Press Play to decode it again.',
    draw: (demo) => <TextDecode {...demo} />,
  },
  'text-reveal': {
    kind: 'play',
    hint: 'Press Play to see it again.',
    draw: () => (
      <div className="mo-words">
        {['Build', 'what', 'you', 'imagine'].map((word, index) => (
          <span key={word} style={vars({ '--turn-at': index })}>
            {word}
          </span>
        ))}
      </div>
    ),
  },
};

export const hasMotionDemo = (id: string): boolean => Object.hasOwn(DEMOS, id);

const PULSE_MS = 1700;

/** A movement to watch. With `live` it can be tried out; otherwise it plays with its card. */
export const MotionDemo = ({ id, live = false }: { id: string; live?: boolean }) => {
  const stage = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [run, setRun] = useState(0);
  const demo = DEMOS[id];
  const kind = demo?.kind;

  useEffect(() => {
    if (!on || !live || kind !== 'pulse') return;
    const timer = setTimeout(() => setOn(false), PULSE_MS);
    return () => clearTimeout(timer);
  }, [kind, live, on, run]);

  // The card in the gallery is the button, so the drawing plays while the card is pointed at.
  useEffect(() => {
    const card = live ? null : stage.current?.closest('button');
    if (!card) return;
    const start = (): void => {
      setOn(true);
      setRun((count) => count + 1);
    };
    const stop = (): void => setOn(false);
    card.addEventListener('pointerenter', start);
    card.addEventListener('pointerleave', stop);
    card.addEventListener('focus', start);
    card.addEventListener('blur', stop);
    return () => {
      card.removeEventListener('pointerenter', start);
      card.removeEventListener('pointerleave', stop);
      card.removeEventListener('focus', start);
      card.removeEventListener('blur', stop);
    };
  }, [live]);

  if (!demo) return null;
  const flip = (): void => {
    setOn((now) => !now);
    setRun((count) => count + 1);
  };
  const play = (): void => {
    const element = stage.current;
    if (on && element) {
      // Still at its end: measuring in between makes the browser start the movement again.
      element.classList.remove('mo-on');
      void element.offsetWidth;
      element.classList.add('mo-on');
    }
    setOn(true);
    setRun((count) => count + 1);
  };
  const drawing = (
    <div
      ref={stage}
      className={`rp mo${live ? ' rp-large mo-live' : ''}${on ? ' mo-on' : ''}${run ? ' mo-used' : ''}`}
    >
      <div className="mo-play">{demo.draw({ live, on, run, flip, play })}</div>
    </div>
  );
  if (!live) return drawing;
  return (
    <div className="mo-try">
      {drawing}
      <p>
        <button type="button" className="bt sm" onClick={kind === 'flip' ? flip : play}>
          Play
        </button>
        <span className="mu">
          {isStill()
            ? 'Movement is reduced on this PC, so you see only the start and the end.'
            : demo.hint}
        </span>
      </p>
    </div>
  );
};
