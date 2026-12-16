import { useMemo, useRef, useState } from 'react';
import { CopyButton } from './CopyButton.js';
import { ExampleScreens } from './ExampleScreens.js';
import { STYLE_PROMPT_TEMPLATE } from './frontend-reference-content.js';
import { ResourceDetail, SizeMark } from './ResourceDetail.js';
import { ERROR_REPORT_TEMPLATE } from './resource-problems.js';
import { hasWordDemo } from './WordDemo.js';
import { WrongPreview } from './WrongPreview.js';
import { ResourcePreview } from './ResourcePreview.js';
import {
  PROMPT_REWRITES,
  PROMPT_RULES,
  isTextShelf,
  RESOURCE_SHELVES,
  searchResources,
  type ResourceMatch,
  type ResourceShelfId,
} from './resources-library.js';
import './resources.css';

type ResourceTab = 'screens' | ResourceShelfId | 'asking';

const TAB_GROUPS: readonly { readonly title: string; readonly tabs: readonly ResourceTab[] }[] = [
  {
    title: 'Design',
    tabs: ['screens', 'parts', 'sections', 'layout', 'style', 'states', 'icons', 'wrong'],
  },
  { title: 'Tech', tabs: ['words', 'features', 'errors', 'html', 'css'] },
  { title: 'Settings in', tabs: ['ai', 'editors', 'games', 'crypto'] },
  { title: 'Asking an AI', tabs: ['asking'] },
];

const tabTitle = (id: ResourceTab): string => {
  if (id === 'screens') return 'Real screens';
  if (id === 'asking') return 'How to ask';
  return RESOURCE_SHELVES.find((shelf) => shelf.id === id)?.title ?? id;
};

const isCodeShelf = (id: ResourceShelfId): boolean => id === 'html' || id === 'css';

const matchKey = ({ shelf, entry }: ResourceMatch): string => `${shelf.id}:${entry.id}`;

const CardPicture = ({ match: { shelf, entry } }: { match: ResourceMatch }) => {
  if (isCodeShelf(shelf.id) || isTextShelf(shelf.id)) return null;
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
          <span className="lbl">The right words for better prompts</span>
          <h1 className="h1">Resources</h1>
          <p className="mu">
            See what things are called and what they do, then use the right word when you ask an AI.
          </p>
        </div>
        <label className="res-search">
          <span>Don’t know the name? Describe it</span>
          <input
            className="in"
            type="search"
            value={query}
            placeholder="Try “three dots” or “slow to answer”"
            onChange={(event) => {
              setQuery(event.currentTarget.value);
              setSelectedKey(null);
            }}
          />
        </label>
      </header>
      <nav className="res-tabs" aria-label="Resource shelves">
        {TAB_GROUPS.map((group) => (
          <div key={group.title} role="group" aria-label={group.title}>
            <span className="lbl">{group.title}</span>
            {group.tabs.map((id) => {
              const active = !searching && id === tab;
              return (
                <button
                  key={id}
                  type="button"
                  className={active ? 'on' : ''}
                  aria-current={active ? 'true' : undefined}
                  onClick={() => openTab(id)}
                >
                  {tabTitle(id)}
                </button>
              );
            })}
          </div>
        ))}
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
                            className={`res-card${isCodeShelf(match.shelf.id) ? ' is-code' : ''}${isTextShelf(match.shelf.id) ? ' is-text' : ''}${match === selected ? ' on' : ''}`}
                            aria-pressed={match === selected}
                            onClick={() => pick(match)}
                          >
                            <CardPicture match={match} />
                            <span className="res-name">{match.entry.name}</span>
                            {isTextShelf(match.shelf.id) && (
                              <span className="res-brief">{match.entry.what}</span>
                            )}
                            {(match.entry.size || hasWordDemo(match.entry.id)) && (
                              <span className="res-marks">
                                {match.entry.size && <SizeMark size={match.entry.size} />}
                                {hasWordDemo(match.entry.id) && (
                                  <span className="res-mark">Try it</span>
                                )}
                              </span>
                            )}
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
