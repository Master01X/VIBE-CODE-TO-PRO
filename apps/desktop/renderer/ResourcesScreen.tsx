import { useMemo, useRef, useState } from 'react';
import { CopyButton } from './CopyButton.js';
import { ExampleScreens } from './ExampleScreens.js';
import { STYLE_PROMPT_TEMPLATE } from './frontend-reference-content.js';
import { ResourceDetail } from './ResourceDetail.js';
import { ERROR_REPORT_TEMPLATE } from './resource-problems.js';
import { WrongPreview } from './WrongPreview.js';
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

type ResourceTab = 'screens' | ResourceShelfId | 'asking';

const TABS: readonly { readonly id: ResourceTab; readonly title: string }[] = [
  { id: 'screens', title: 'Real screens' },
  ...RESOURCE_SHELVES.map(({ id, title }) => ({ id, title })),
  { id: 'asking', title: 'How to ask' },
];

const isCodeShelf = (id: ResourceShelfId): boolean => id === 'html' || id === 'css';

const matchKey = ({ shelf, entry }: ResourceMatch): string => `${shelf.id}:${entry.id}`;

const CardPicture = ({ match: { shelf, entry } }: { match: ResourceMatch }) => {
  if (isCodeShelf(shelf.id)) return null;
  if (shelf.id === 'wrong') return <WrongPreview id={entry.id} />;
  if (entry.message) return <span className="res-message">{entry.message}</span>;
  return <ResourcePreview id={entry.id} />;
};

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
    <section aria-labelledby="res-error-template">
      <h2 id="res-error-template">Error report to fill in</h2>
      <p className="mu">Take out keys, passwords and personal details before you paste.</p>
      <pre className="res-code">
        <code>{ERROR_REPORT_TEMPLATE}</code>
      </pre>
      <CopyButton text={ERROR_REPORT_TEMPLATE} label="Copy error report" primary />
    </section>
  </div>
);

export const ResourcesScreen = () => {
  const [tab, setTab] = useState<ResourceTab>('screens');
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
                            <CardPicture match={match} />
                            <span className="res-name">{match.entry.name}</span>
                            {match.entry.symptom && (
                              <span className="res-symptom">“{match.entry.symptom}”</span>
                            )}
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
        ) : tab === 'screens' ? (
          <ExampleScreens />
        ) : (
          <AskingGuide />
        )}
      </div>
    </section>
  );
};
