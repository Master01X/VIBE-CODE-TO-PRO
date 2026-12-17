import {
  createContext,
  useContext,
  useRef,
  useState,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { CopyButton } from './CopyButton.js';
import { ResourceDetail } from './ResourceDetail.js';
import { ResourceIcon } from './ResourcePreview.js';
import { EXAMPLE_SCREENS, type ExampleScreenId } from './example-screens.js';
import { findDesignName } from './resources-library.js';
import './example-screens.css';

const PartsContext = createContext<{
  readonly numbers: readonly string[];
  readonly chosen: string;
}>({ numbers: [], chosen: '' });

/** A named part of an example screen. `again` marks a repeat: it can be picked, but has no number. */
const Part = ({
  id,
  className = '',
  again = false,
  children,
}: {
  id: string;
  className?: string;
  again?: boolean;
  children?: ReactNode;
}) => {
  const { numbers, chosen } = useContext(PartsContext);
  const number = again ? 0 : numbers.indexOf(id) + 1;
  return (
    <div data-part={id} className={`${className}${id === chosen ? ' ex-chosen' : ''}`}>
      {children}
      {number > 0 && <i className="ex-pin">{number}</i>}
    </div>
  );
};

const Plant = () => (
  <svg className="ex-plant" viewBox="0 0 320 250" aria-hidden="true">
    <rect width="320" height="250" rx="16" fill="#dcebdc" />
    <circle cx="246" cy="66" r="30" fill="#f7d98b" />
    <path
      d="M160 178C150 120 108 96 74 92c4 44 34 78 86 86zM160 178c4-70 44-104 92-108-2 56-36 98-92 108zM160 178c-20-58-12-108 8-138 26 38 24 92-8 138z"
      fill="#3f7d58"
    />
    <path d="M160 178c-4-40 0-80 8-118" stroke="#2c5c40" strokeWidth="3" fill="none" />
    <path d="M116 172h88l-12 58h-64z" fill="#c9744a" />
    <path d="M110 164h100v16H110z" fill="#b5623a" />
  </svg>
);

const WebsiteScreen = () => (
  <div className="ex-frame ex-site">
    <div className="ex-browser">
      <i />
      <i />
      <i />
      <span>fernly.example</span>
    </div>
    <Part id="navbar" className="ex-edge ex-nav">
      <b className="ex-brand">Fernly</b>
      <span>Plants</span>
      <span>How it works</span>
      <span>Pricing</span>
      <Part id="primary-button" className="ex-button ex-push">
        Start free
      </Part>
    </Part>
    <Part id="hero" className="ex-edge ex-hero">
      <div>
        <Part id="eyebrow" className="ex-eyebrow ex-beside">
          Plant care, made simple
        </Part>
        <Part id="heading-levels" className="ex-beside">
          <div className="ex-title">Keep every plant alive this year</div>
          <div className="ex-lead">One clear reminder when it is time to water.</div>
        </Part>
        <div className="ex-row">
          <Part id="primary-button" again className="ex-button">
            Start free
          </Part>
          <Part id="secondary-button" className="ex-button ex-quiet">
            See how it works
          </Part>
        </div>
      </div>
      <Plant />
    </Part>
    <Part id="logo-strip" className="ex-edge ex-logos">
      <span>NORD</span>
      <span>Havre</span>
      <span>studio8</span>
      <span>Linden&Co</span>
    </Part>
    <Part id="feature-grid" className="ex-block ex-three">
      {(
        [
          ['bell', 'Reminders', 'Only when a plant needs you.'],
          ['search', 'Plant finder', 'Know what is on your shelf.'],
          ['share', 'Share care', 'Hand over before a holiday.'],
        ] as const
      ).map(([icon, title, copy], index) => (
        <Part key={title} id="card" again={index !== 1} className="ex-card">
          <ResourceIcon name={icon} />
          <b>{title}</b>
          <span>{copy}</span>
        </Part>
      ))}
    </Part>
    <Part id="testimonials" className="ex-block ex-quote">
      <b>“I stopped buying the same fern twice.”</b>
      <div className="ex-row">
        <Part id="avatar" className="ex-avatar">
          IR
        </Part>
        <span>Ines R., twelve plants</span>
      </div>
    </Part>
    <Part id="pricing-table" className="ex-block ex-three">
      {(
        [
          ['Seed', '€0', 'Up to 5 plants'],
          ['Grow', '€4', 'Unlimited plants'],
          ['Studio', '€12', 'For a team'],
        ] as const
      ).map(([plan, price, copy]) => (
        <Part
          key={plan}
          id="card"
          again
          className={`ex-card${plan === 'Grow' ? ' ex-featured' : ''}`}
        >
          <div className="ex-row">
            <b>{plan}</b>
            {plan === 'Grow' && (
              <Part id="badge" className="ex-badge ex-push">
                Most popular
              </Part>
            )}
          </div>
          <span className="ex-price">{price}</span>
          <span>{copy}</span>
        </Part>
      ))}
    </Part>
    <Part id="faq" className="ex-block ex-besidetop">
      <b className="ex-subtitle">Questions</b>
      <Part id="accordion" className="ex-folds">
        <div>
          <b>Does it work without internet?</b>
          <span className="ex-push">−</span>
          <p>Yes. Reminders are saved on your phone.</p>
        </div>
        <div>
          <b>Can I cancel at any time?</b>
          <span className="ex-push">+</span>
        </div>
      </Part>
    </Part>
    <Part id="cta-section" className="ex-edge ex-cta">
      <b>Your plants are waiting</b>
      <Part id="primary-button" again className="ex-button">
        Start free
      </Part>
    </Part>
    <Part id="site-footer" className="ex-edge ex-footer">
      <b className="ex-brand">Fernly</b>
      <span>About</span>
      <span>Help</span>
      <span>Privacy</span>
      <span className="ex-push">© 2026 Fernly</span>
    </Part>
  </div>
);

const INVOICES = [
  ['#1042', 'Nordlys Café', '€840', 'Paid', 'paid'],
  ['#1041', 'Atelier Brun', '€1,250', 'Due', 'due'],
  ['#1040', 'Hansen & Sønn', '€320', 'Overdue', 'late'],
  ['#1039', 'Plan B Studio', '€2,100', 'Paid', 'paid'],
] as const;

const AppScreen = () => (
  <div className="ex-frame ex-app">
    <Part id="sidebar" className="ex-edge ex-side">
      <b className="ex-brand">Tally</b>
      <span>
        <Part id="icon-home" className="ex-beside">
          <ResourceIcon name="home" />
        </Part>
        Home
      </span>
      <Part id="selected-state" className="ex-current">
        <ResourceIcon name="download" />
        Invoices
      </Part>
      <span>
        <ResourceIcon name="user" />
        Customers
      </span>
      <span>
        <ResourceIcon name="gear" />
        Settings
      </span>
    </Part>
    <div className="ex-main">
      <div className="ex-row ex-topline">
        <Part id="search-bar" className="ex-field">
          <ResourceIcon name="search" />
          Search invoices
        </Part>
        <Part id="icon-bell" className="ex-push ex-beside">
          <ResourceIcon name="bell" />
        </Part>
        <Part id="avatar" className="ex-avatar">
          MK
        </Part>
      </div>
      <div className="ex-row">
        <div>
          <Part id="breadcrumb" className="ex-crumbs ex-beside">
            Home / <b>Invoices</b>
          </Part>
          <div className="ex-title">Invoices</div>
        </div>
        <Part id="primary-button" className="ex-button ex-push">
          New invoice
        </Part>
      </div>
      <Part id="stats-row" className="ex-three">
        {(
          [
            ['Paid this month', '€2,940'],
            ['Waiting', '€1,250'],
            ['Overdue', '€320'],
          ] as const
        ).map(([label, value]) => (
          <Part key={label} id="card" again className="ex-card">
            <span>{label}</span>
            <span className="ex-price">{value}</span>
          </Part>
        ))}
      </Part>
      <div className="ex-row">
        <Part id="tabs" className="ex-tabs">
          <b>All</b>
          <span>Drafts</span>
          <span>Archived</span>
        </Part>
        <Part id="select" className="ex-field ex-select ex-push">
          Last 30 days
          <ResourceIcon name="chevron" />
        </Part>
      </div>
      <Part id="data-table" className="ex-table">
        <div className="ex-tablehead">
          <i className="ex-box" />
          <span>Number</span>
          <span>Customer</span>
          <span>Amount</span>
          <span>Status</span>
          <span />
        </div>
        {INVOICES.map(([number, customer, amount, status, tone], index) => (
          <div key={number}>
            <Part
              id="checkbox"
              again={index > 0}
              className={`ex-box ex-beside${index === 1 ? ' on' : ''}`}
            >
              {index === 1 && '✓'}
            </Part>
            <span>{number}</span>
            <span>{customer}</span>
            <span>{amount}</span>
            <div>
              <Part id="badge" again={index > 0} className={`ex-badge ${tone}`}>
                {status}
              </Part>
            </div>
            <Part id="icon-kebab" again={index > 0} className="ex-beside">
              <ResourceIcon name="kebab" />
            </Part>
          </div>
        ))}
        <Part id="dropdown-menu" className="ex-menu">
          <span>Send again</span>
          <span>Duplicate</span>
          <span className="late">Delete</span>
        </Part>
      </Part>
      <Part id="pagination" className="ex-pages">
        <span>‹</span>
        <b>1</b>
        <span>2</span>
        <span>3</span>
        <span>›</span>
      </Part>
      <Part id="toast" className="ex-toast">
        ✓ Invoice #1042 sent
      </Part>
    </div>
  </div>
);

const PhoneScreens = () => (
  <div className="ex-phones">
    <div className="ex-frame ex-phone">
      <Part id="sticky-header" className="ex-edge ex-phonehead">
        <Part id="icon-hamburger" className="ex-burger">
          <ResourceIcon name="hamburger" />
        </Part>
        <b className="ex-brand">Brod</b>
      </Part>
      <div className="ex-phonebody">
        <Part id="search-bar" className="ex-field">
          <ResourceIcon name="search" />
          Find bread or cake
        </Part>
        <Part id="carousel" className="ex-carousel">
          <div className="ex-slide">
            <b>Cinnamon week</b>
            <span>Two buns for €5</span>
          </div>
          <div className="ex-dots">
            <i className="on" />
            <i />
            <i />
          </div>
        </Part>
        <div className="ex-row">
          <Part id="chip" className="ex-chip on">
            Bread
          </Part>
          <Part id="chip" again className="ex-chip">
            Cakes
          </Part>
          <Part id="chip" again className="ex-chip">
            Vegan
          </Part>
        </div>
        <div>
          {(
            [
              ['Sourdough loaf', 'Baked at 06:00', '€6.50'],
              ['Rye with seeds', 'Four left', '€5.80'],
              ['Cardamom bun', 'Warm now', '€3.20'],
            ] as const
          ).map(([name, note, price], index) => (
            <Part key={name} id="list-row" again={index > 0} className="ex-listrow">
              <i className="ex-loaf" />
              <div>
                <b>{name}</b>
                <span>{note}</span>
              </div>
              <b className="ex-push">{price}</b>
            </Part>
          ))}
        </div>
      </div>
      <Part id="fab" className="ex-fab">
        <ResourceIcon name="plus" />
      </Part>
    </div>
    <div className="ex-frame ex-phone">
      <div className="ex-phonehead">
        <b>Checkout</b>
      </div>
      <div className="ex-phonebody">
        <Part id="stepper" className="ex-steps">
          <b className="done">✓</b>
          <i />
          <b className="on">2</b>
          <i />
          <b>3</b>
        </Part>
        <Part id="text-field" className="ex-labelled ex-besidetop">
          <b>Name for the order</b>
          <div className="ex-field">Maja</div>
        </Part>
        <Part id="radio" className="ex-options ex-besidetop">
          <span>
            <i className="on" />
            Pick up at 12:30
          </span>
          <span>
            <i />
            Deliver to me
          </span>
        </Part>
        <div className="ex-row">
          <b>Text me when ready</b>
          <Part id="toggle" className="ex-switch ex-push">
            <i />
          </Part>
        </div>
      </div>
      <div className="ex-shade" />
      <Part id="bottom-sheet" className="ex-edge ex-sheet">
        <i className="ex-grab" />
        <div className="ex-row">
          <b className="ex-subtitle">Add a tip?</b>
          <Part id="icon-close" className="ex-push ex-beside">
            <ResourceIcon name="close" />
          </Part>
        </div>
        <Part id="range-slider" className="ex-slider">
          <i />
        </Part>
        <div className="ex-row">
          <span>€0</span>
          <b className="ex-push">€2</b>
        </div>
        <Part id="primary-button" className="ex-button ex-full">
          Pay €17.50
        </Part>
      </Part>
    </div>
  </div>
);

const DRAWINGS: Readonly<Record<ExampleScreenId, () => ReactElement>> = {
  website: WebsiteScreen,
  app: AppScreen,
  phone: PhoneScreens,
};

const closestPart = (target: EventTarget): HTMLElement | null =>
  target instanceof Element ? target.closest<HTMLElement>('[data-part]') : null;

/** Complete example screens: click a part to learn its name, or a name to find the part. */
export const ExampleScreens = () => {
  const [screenId, setScreenId] = useState<ExampleScreenId>('website');
  const [chosen, setChosen] = useState('navbar');
  const [numbered, setNumbered] = useState(true);
  const [pointed, setPointed] = useState<{
    readonly id: string;
    readonly top: number;
    readonly left: number;
    readonly fromRight: boolean;
  } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);

  const screen = EXAMPLE_SCREENS.find((item) => item.id === screenId) ?? EXAMPLE_SCREENS[0];
  const Drawing = DRAWINGS[screen.id];
  const match = findDesignName(chosen);

  const point = (event: MouseEvent): void => {
    const part = closestPart(event.target);
    const id = part?.dataset.part;
    const box = stage.current?.getBoundingClientRect();
    if (!part || !id || !box) return setPointed(null);
    const rect = part.getBoundingClientRect();
    // Measured on screen, where the text size zooms the app; the label is placed in CSS pixels.
    const scale = box.width / (stage.current?.offsetWidth || box.width) || 1;
    // Wide parts touch the edges, so their name goes inside; other names go just above the part.
    const inside = part.classList.contains('ex-edge');
    const fromRight = !inside && rect.left + rect.width / 2 > box.left + box.width / 2;
    const top = Math.max(2, (rect.top - box.top) / scale + (inside ? 3 : -30));
    const left =
      ((fromRight ? rect.right : rect.left) - box.left) / scale +
      (inside ? 28 : 0) +
      (stage.current?.scrollLeft ?? 0);
    setPointed((now) =>
      now?.id === id && now.top === top && now.left === left ? now : { id, top, left, fromRight },
    );
  };
  const pickOnScreen = (event: MouseEvent): void => {
    const id = closestPart(event.target)?.dataset.part;
    if (!id) return;
    setChosen(id);
    detail.current?.scrollIntoView({ block: 'nearest' });
  };
  const pickName = (id: string): void => {
    setChosen(id);
    stage.current?.querySelector(`[data-part="${id}"]`)?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <>
      <div className="ex-tools">
        <div className="ex-choices" role="group" aria-label="Example screen">
          {EXAMPLE_SCREENS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === screen.id}
              onClick={() => {
                setScreenId(item.id);
                setChosen(item.parts[0]);
                setPointed(null);
              }}
            >
              {item.title}
            </button>
          ))}
        </div>
        <label>
          <input
            type="checkbox"
            checked={numbered}
            onChange={(event) => setNumbered(event.currentTarget.checked)}
          />
          Show numbers
        </label>
        <p className="mu">Click any part of the screen to learn its name.</p>
      </div>
      <div className="res-split ex-split">
        <div className="ex-left">
          {/* The names beside the drawing do the same for the keyboard and screen readers. */}
          <div
            ref={stage}
            className={`ex-stage${numbered ? '' : ' ex-plain'}`}
            role="img"
            aria-label={`Example: ${screen.title}`}
            onClick={pickOnScreen}
            onMouseOver={point}
            onMouseLeave={() => setPointed(null)}
          >
            <PartsContext.Provider value={{ numbers: screen.parts, chosen }}>
              <Drawing />
            </PartsContext.Provider>
            {pointed && (
              <span
                className={`ex-label${pointed.fromRight ? ' ex-fromright' : ''}`}
                style={{ top: pointed.top, left: pointed.left }}
              >
                {findDesignName(pointed.id)?.entry.name}
              </span>
            )}
          </div>
          <section className="res-say">
            <h2>Ask an AI for this whole screen</h2>
            <p>{screen.request}</p>
            <CopyButton key={screen.id} text={screen.request} label="Copy request" primary />
          </section>
        </div>
        <div className="res-side ex-side-pane" ref={detail}>
          <nav className="ex-names" aria-label="Names on this screen">
            {screen.parts.map((id, index) => (
              <button
                key={id}
                type="button"
                className={id === chosen ? 'on' : ''}
                aria-pressed={id === chosen}
                onClick={() => pickName(id)}
              >
                {numbered && <i aria-hidden="true">{index + 1}</i>}
                {findDesignName(id)?.entry.name}
              </button>
            ))}
          </nav>
          {match && <ResourceDetail match={match} plain />}
        </div>
      </div>
    </>
  );
};
