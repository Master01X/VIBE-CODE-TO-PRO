import { useMemo, useRef, useState } from 'react';
import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import { CopyButton } from './CopyButton.js';
import { FieldTipsPanel } from './FieldTipsPanel.js';
import { CSS_PROPERTIES, STYLE_PROMPT_TEMPLATE } from './frontend-reference-content.js';
import { HtmlElementPreview } from './HtmlElementPreview.js';
import type { LessonProgressEntry } from './lesson-progress.js';
import { ResourcePreview } from './ResourcePreview.js';
import {
  PROMPT_REWRITES,
  PROMPT_RULES,
  RESOURCE_SHELVES,
  searchResources,
  type ResourceMatch,
  type ResourceShelfId,
} from './resources-library.js';
import './resources.css';

type ResourceTab = ResourceShelfId | 'asking' | 'field-tips';

const TABS: readonly { readonly id: ResourceTab; readonly title: string }[] = [
  ...RESOURCE_SHELVES.map(({ id, title }) => ({ id, title })),
  { id: 'asking', title: 'How to ask' },
  { id: 'field-tips', title: 'Field tips' },
];

const isCodeShelf = (id: ResourceShelfId): boolean => id === 'html' || id === 'css';

const matchKey = ({ shelf, entry }: ResourceMatch): string => `${shelf.id}:${entry.id}`;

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

const ResourceDetail = ({ match: { shelf, entry } }: { match: ResourceMatch }) => (
  <article className="pn res-detail" aria-label={entry.name}>
    {shelf.id === 'html' ? (
      <div className="html-focused-preview">
        <HtmlElementPreview id={entry.id} />
      </div>
    ) : shelf.id === 'css' ? (
      <CssPropertyPreview id={entry.id} />
    ) : (
      <ResourcePreview id={entry.id} large />
    )}
    <header>
      <span className="lbl">
        {shelf.title} · {entry.group}
      </span>
      <h2 className="h1">{entry.name}</h2>
      {entry.aka.length > 0 && <p className="mu">Also called: {entry.aka.join(', ')}</p>}
    </header>
    <p>{entry.what}</p>
    <section>
      <h3>{shelf.id === 'icons' ? 'What it means' : 'Use it when'}</h3>
      <p>{entry.useWhen}</p>
    </section>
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

const AskingGuide = () => (
  <div className="res-asking">
    <section aria-labelledby="res-rewrites">
      <h2 id="res-rewrites">The right name makes a clear request</h2>
      <div className="res-rewrites">
        {PROMPT_REWRITES.map((rewrite) => (
          <article className="pn" key={rewrite.weak}>
            <div>
              <span className="lbl">Unclear</span>
              <p className="mu">{rewrite.weak}</p>
            </div>
            <div className="res-clear">
              <span className="lbl">Clear</span>
              <p>{rewrite.clear}</p>
              <p className="sm mu">Names used: {rewrite.names}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
    <section aria-labelledby="res-rules">
      <h2 id="res-rules">Four things to say every time</h2>
      <ol className="res-rules">
        {PROMPT_RULES.map((rule) => (
          <li className="pn" key={rule.title}>
            <strong>{rule.title}</strong>
            <p>{rule.body}</p>
          </li>
        ))}
      </ol>
    </section>
    <section aria-labelledby="res-template">
      <h2 id="res-template">Style request to fill in</h2>
      <pre className="res-code">
        <code>{STYLE_PROMPT_TEMPLATE}</code>
      </pre>
      <CopyButton text={STYLE_PROMPT_TEMPLATE} label="Copy template" primary />
    </section>
  </div>
);

export const ResourcesScreen = ({
  catalog,
  lessonProgress,
  onOpenLesson,
}: {
  catalog: readonly MarkdownLessonCatalogEntry[];
  lessonProgress: readonly LessonProgressEntry[];
  onOpenLesson: (lessonId: string) => void;
}) => {
  const [tab, setTab] = useState<ResourceTab>('parts');
  const [query, setQuery] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const detail = useRef<HTMLDivElement>(null);

  const searching = query.trim() !== '';
  const shelf = RESOURCE_SHELVES.find((item) => item.id === tab);
  const matches = useMemo<readonly ResourceMatch[]>(
    () =>
      searching
        ? searchResources(query)
        : (shelf?.entries.map((entry) => ({ shelf, entry })) ?? []),
    [query, searching, shelf],
  );
  const selected = matches.find((match) => matchKey(match) === selectedKey) ?? matches[0];
  const groupTitle = (match: ResourceMatch): string =>
    searching ? match.shelf.title : match.entry.group;
  const groups = [...new Set(matches.map(groupTitle))].map(
    (title) => [title, matches.filter((match) => groupTitle(match) === title)] as const,
  );

  const openTab = (next: ResourceTab): void => {
    setTab(next);
    setQuery('');
    setSelectedKey(null);
  };
  const pick = (match: ResourceMatch): void => {
    setSelectedKey(matchKey(match));
    // Narrow windows show the explanation above the gallery, so bring it into view.
    detail.current?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <section className="view res" id="v-resources" aria-label="Resources">
      <header className="hd res-head">
        <div>
          <span className="lbl">Design names for better prompts</span>
          <h1 className="h1">Resources</h1>
          <p className="mu">
            See what things are called, then use the name when you describe your design to an AI.
          </p>
        </div>
        <label className="res-search">
          <span>Don’t know the name? Describe it</span>
          <input
            className="in"
            type="search"
            value={query}
            placeholder="Try “three dots” or “popup”"
            onChange={(event) => {
              setQuery(event.currentTarget.value);
              setSelectedKey(null);
            }}
          />
        </label>
      </header>
      <nav className="res-tabs" aria-label="Resource shelves">
        {TABS.map((item) => {
          const active = !searching && item.id === tab;
          return (
            <button
              key={item.id}
              type="button"
              className={active ? 'on' : ''}
              aria-current={active ? 'true' : undefined}
              onClick={() => openTab(item.id)}
            >
              {item.title}
            </button>
          );
        })}
      </nav>
      <div className="res-body">
        {searching || shelf ? (
          <>
            <p className="mu" role="status">
              {searching
                ? matches.length === 0
                  ? 'Nothing found. Try one simple word, such as “menu” or “grey”.'
                  : `${matches.length} ${matches.length === 1 ? 'match' : 'matches'}`
                : `${shelf?.summary} ${matches.length} names.`}
            </p>
            {selected && (
              <div className="res-split">
                <div className="res-gallery">
                  {groups.map(([title, items]) => (
                    <section key={title} aria-label={title}>
                      <h2>{title}</h2>
                      <div className="res-cards">
                        {items.map((match) => (
                          <button
                            key={matchKey(match)}
                            type="button"
                            className={`res-card${isCodeShelf(match.shelf.id) ? ' is-code' : ''}${match === selected ? ' on' : ''}`}
                            aria-pressed={match === selected}
                            onClick={() => pick(match)}
                          >
                            {!isCodeShelf(match.shelf.id) && (
                              <ResourcePreview id={match.entry.id} />
                            )}
                            <span className="res-name">{match.entry.name}</span>
                          </button>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
                <div className="res-side" ref={detail}>
                  <ResourceDetail match={selected} />
                </div>
              </div>
            )}
          </>
        ) : tab === 'asking' ? (
          <AskingGuide />
        ) : (
          <FieldTipsPanel
            catalog={catalog}
            lessonProgress={lessonProgress}
            onOpenLesson={onOpenLesson}
          />
        )}
      </div>
    </section>
  );
};
