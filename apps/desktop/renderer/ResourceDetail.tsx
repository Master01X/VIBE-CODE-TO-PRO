import { CopyButton } from './CopyButton.js';
import { CSS_PROPERTIES } from './frontend-reference-content.js';
import { HtmlElementPreview } from './HtmlElementPreview.js';
import { ResourcePreview } from './ResourcePreview.js';
import type { ResourceMatch, ResourceShelfId } from './resources-library.js';
import { WrongPreview } from './WrongPreview.js';

const USE_TITLES: Partial<Record<ResourceShelfId, string>> = {
  icons: 'What it means',
  wrong: 'Why it happens',
  errors: 'Usual cause',
};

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
    ) : (
      <ResourcePreview id={entry.id} large />
    )}
    <header>
      <span className="lbl">
        {shelf.title} · {entry.group}
      </span>
      <h2 className="h1">{entry.name}</h2>
      {entry.symptom && <p>“{entry.symptom}”</p>}
      {entry.aka.length > 0 && <p className="mu">Also called: {entry.aka.join(', ')}</p>}
    </header>
    <p>{entry.what}</p>
    <section>
      <h3>{USE_TITLES[shelf.id] ?? 'Use it when'}</h3>
      <p>{entry.useWhen}</p>
    </section>
    {entry.tryFirst && (
      <section>
        <h3>Try this first</h3>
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
