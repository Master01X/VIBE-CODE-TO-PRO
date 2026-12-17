import { CopyButton } from './CopyButton.js';
import { CSS_PROPERTIES } from './frontend-reference-content.js';
import { HtmlElementPreview } from './HtmlElementPreview.js';
import { MotionDemo } from './MotionDemo.js';
import { ResourcePreview } from './ResourcePreview.js';
import {
  isTextShelf,
  type FeatureSize,
  type ResourceMatch,
  type ResourceShelfId,
} from './resources-library.js';
import { hasWordDemo, WordDemo } from './WordDemo.js';
import { WrongPreview } from './WrongPreview.js';

const USE_TITLES: Partial<Record<ResourceShelfId, string>> = {
  icons: 'What it means',
  wrong: 'Why it happens',
  errors: 'Usual cause',
  words: 'Where you meet it',
  ai: 'Where you meet it',
  editors: 'Where you meet it',
  games: 'Where you meet it',
  crypto: 'Where you meet it',
};

const SIZE_MEANINGS: Record<FeatureSize, string> = {
  small: 'One part of the app. Often one request to an AI.',
  medium: 'Several parts that must work together. Plan it in steps.',
  large: 'Needs a new service, or strict rules. Start with a plan and test it well.',
};

export const SizeMark = ({ size }: { size: FeatureSize }) => (
  <span className={`res-mark ${size}`}>{size[0]?.toUpperCase() + size.slice(1)} job</span>
);

const CssPropertyPreview = ({ id }: { id: string }) => (
  <div className="css-preview-stage">
    <div
      className={`css-preview-surface${id === 'transition' ? ' transition-demo' : ''}`}
      style={CSS_PROPERTIES.find((entry) => entry.id === id)?.demoStyle}
    >
      <span className="css-preview-chip">Plan</span>
      <span className="css-preview-chip">Build</span>
      <span className="css-preview-chip">Review</span>
    </div>
  </div>
);

/** Explains one name. `plain` leaves out the drawing. */
export const ResourceDetail = ({
  match: { shelf, entry },
  plain = false,
}: {
  match: ResourceMatch;
  plain?: boolean;
}) => (
  <article className="pn res-detail" aria-label={entry.name}>
    {plain ? null : shelf.id === 'html' ? (
      <div className="html-focused-preview">
        <HtmlElementPreview id={entry.id} />
      </div>
    ) : shelf.id === 'css' ? (
      <CssPropertyPreview id={entry.id} />
    ) : shelf.id === 'motion' ? (
      <MotionDemo key={entry.id} id={entry.id} live />
    ) : shelf.id === 'wrong' ? (
      <div className="wr-pair">
        <figure>
          <WrongPreview id={entry.id} />
          <figcaption>Wrong</figcaption>
        </figure>
        <figure>
          <WrongPreview id={entry.id} fixed />
          <figcaption>Fixed</figcaption>
        </figure>
      </div>
    ) : entry.message ? (
      <pre className="res-message">{entry.message}</pre>
    ) : isTextShelf(shelf.id) ? (
      hasWordDemo(entry.id) && <WordDemo id={entry.id} />
    ) : (
      <ResourcePreview id={entry.id} large />
    )}
    <header>
      <span className="lbl">
        {shelf.title} · {entry.group}
      </span>
      <h2 className="h1">{entry.name}</h2>
      {entry.symptom && <p>“{entry.symptom}”</p>}
      {entry.aka.length > 0 && (
        <p className="mu">
          {isTextShelf(shelf.id) ? 'Related words' : 'Also called'}: {entry.aka.join(', ')}
        </p>
      )}
    </header>
    <p>{entry.what}</p>
    {entry.like && (
      <section>
        <h3>Think of it like this</h3>
        <p>{entry.like}</p>
      </section>
    )}
    <section>
      <h3>{USE_TITLES[shelf.id] ?? 'Use it when'}</h3>
      <p>{entry.useWhen}</p>
    </section>
    {entry.size && (
      <section>
        <h3>Size of the job</h3>
        <p className="res-size">
          <SizeMark size={entry.size} />
          {SIZE_MEANINGS[entry.size]}
        </p>
      </section>
    )}
    {entry.needs && (
      <section>
        <h3>What it needs behind the scenes</h3>
        <p>{entry.needs}</p>
      </section>
    )}
    {entry.forget && (
      <section>
        <h3>Easy to forget</h3>
        <p>{entry.forget}</p>
      </section>
    )}
    {entry.tryFirst && (
      <section>
        <h3>{shelf.id === 'errors' ? 'Try this first' : 'A good starting point'}</h3>
        <p>{entry.tryFirst}</p>
      </section>
    )}
    {entry.mixUp && (
      <section>
        <h3>Easy to mix up</h3>
        <p>{entry.mixUp}</p>
      </section>
    )}
    {entry.code && (
      <section>
        <h3>Example</h3>
        <pre className="res-code">
          <code>{entry.code}</code>
        </pre>
        <CopyButton key={entry.code} text={entry.code} label="Copy example" />
      </section>
    )}
    {entry.say && (
      <section className="res-say">
        <h3>Say it to an AI</h3>
        <p>{entry.say}</p>
        <CopyButton key={entry.say} text={entry.say} label="Copy sentence" primary />
      </section>
    )}
    {entry.tip && (
      <section className="res-say">
        <h3>When you ask an AI</h3>
        <p>{entry.tip}</p>
      </section>
    )}
  </article>
);
