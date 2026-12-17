import { useMemo, useRef, useState } from 'react';
import { CopyButton } from './CopyButton.js';
import { EXAMPLE_SCREENS } from './example-screens.js';
import { ExampleScreens } from './ExampleScreens.js';
import { STYLE_PROMPT_TEMPLATE } from './frontend-reference-content.js';
import { ResourceDetail, SizeMark } from './ResourceDetail.js';
import { ERROR_REPORT_TEMPLATE } from './resource-problems.js';
import { MotionDemo } from './MotionDemo.js';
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

type ShelfTab = 'screens' | ResourceShelfId | 'asking';
type ResourceTab = 'start' | ShelfTab;

/** The shelves by what the learner needs. `need` says it in their own words on the start page. */
const SHELF_GROUPS: readonly {
  readonly title: string;
  readonly need: string;
  readonly help: string;
  readonly tabs: readonly ShelfTab[];
}[] = [
  {
    title: 'Describe a design',
    need: 'I want to describe a design',
    help: 'Find the name of anything you see on a screen.',
    tabs: ['screens', 'parts', 'sections', 'layout', 'style', 'states', 'motion', 'icons'],
  },
  {
    title: 'Fix a problem',
    need: 'Something looks wrong or broke',
    help: 'Name the fault, then ask for the right fix.',
    tabs: ['wrong', 'errors'],
  },
  {
    title: 'Understand the tech',
    need: 'I do not know this word',
    help: 'Plain meanings for what programs and AI answers say.',
    tabs: ['words', 'features', 'html', 'css'],
  },
  {
    title: 'Choose settings',
    need: 'Which setting should I pick?',
    help: 'What each choice does, and a good value to start with.',
    tabs: ['ai', 'editors', 'games', 'crypto'],
  },
  {
    title: 'Ask an AI',
    need: 'I want a better answer',
    help: 'Clear requests, with templates to copy.',
    tabs: ['asking'],
  },
];

const EXAMPLE_SEARCHES = [
  'three dots',
  'looks squashed',
  'slow to answer',
  'forgets the beginning',
];

const shelfOf = (id: ResourceTab) => RESOURCE_SHELVES.find((shelf) => shelf.id === id);

const tabTitle = (id: ShelfTab): string =>
  id === 'screens' ? 'Real screens' : id === 'asking' ? 'How to ask' : (shelfOf(id)?.title ?? id);

const tabSummary = (id: ShelfTab): string =>
  id === 'screens'
    ? 'A website and two apps, with a name for every part.'
    : id === 'asking'
      ? 'Turn an unclear request into a clear one.'
      : (shelfOf(id)?.summary ?? '');

const tabCount = (id: ShelfTab): number | undefined =>
  id === 'screens' ? EXAMPLE_SCREENS.length : shelfOf(id)?.entries.length;

const isCodeShelf = (id: ResourceShelfId): boolean => id === 'html' || id === 'css';

const matchKey = ({ shelf, entry }: ResourceMatch): string => `${shelf.id}:${entry.id}`;

const CardPicture = ({ match: { shelf, entry } }: { match: ResourceMatch }) => {
  if (isCodeShelf(shelf.id) || isTextShelf(shelf.id)) return null;
  if (shelf.id === 'motion') return <MotionDemo id={entry.id} />;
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

const StartPage = ({
  onOpen,
  onSearch,
}: {
  readonly onOpen: (tab: ShelfTab) => void;
  readonly onSearch: (words: string) => void;
}) => (
  <div className="res-start">
    <p className="res-examples">
      <span className="mu">Do not know the name? Describe it, such as</span>
      {EXAMPLE_SEARCHES.map((words) => (
        <button key={words} type="button" onClick={() => onSearch(words)}>
          “{words}”
        </button>
      ))}
    </p>
    <div className="res-needs">
      {SHELF_GROUPS.map((group) => (
        <section className="pn" key={group.title} aria-label={group.need}>
          <h2>{group.need}</h2>
          <p className="mu">{group.help}</p>
          <ul>
            {group.tabs.map((id) => (
              <li key={id}>
                <button type="button" onClick={() => onOpen(id)}>
                  <b>{tabTitle(id)}</b> <span>{tabSummary(id)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  </div>
);

export const ResourcesScreen = () => {
  const [tab, setTab] = useState<ResourceTab>('start');
  const [query, setQuery] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const detail = useRef<HTMLDivElement>(null);
  const gallery = useRef<HTMLDivElement>(null);

  const searching = query.trim() !== '';
  const shelf = shelfOf(tab);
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

  const search = (words: string): void => {
    setQuery(words);
    setSelectedKey(null);
  };
  const title = searching
    ? 'Search results'
    : tab === 'start'
      ? 'What do you need?'
      : tabTitle(tab);

  return (
    <section className="view res" id="v-resources" aria-label="Resources">
      <aside className="res-nav">
        <label className="res-search">
          <span>Describe what you mean</span>
          <input
            className="in"
            type="search"
            value={query}
            placeholder="three dots"
            onChange={(event) => search(event.currentTarget.value)}
          />
        </label>
        <nav aria-label="Resource shelves">
          <button
            type="button"
            className={!searching && tab === 'start' ? 'on' : ''}
            aria-current={!searching && tab === 'start' ? 'true' : undefined}
            onClick={() => openTab('start')}
          >
            Start
          </button>
          {SHELF_GROUPS.map((group) => (
            <div key={group.title} role="group" aria-label={group.title}>
              <span className="lbl">{group.title}</span>
              {group.tabs.map((id) => {
                const active = !searching && id === tab;
                const count = tabCount(id);
                return (
                  <button
                    key={id}
                    type="button"
                    className={active ? 'on' : ''}
                    aria-label={tabTitle(id)}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => openTab(id)}
                  >
                    {tabTitle(id)}
                    {count !== undefined && <span className="res-count">{count}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
      {/* Each shelf starts at its top. */}
      <div className="res-main" key={searching ? 'search' : tab}>
        <header className="res-head">
          <span className="lbl">
            {searching || tab === 'start'
              ? 'Resources'
              : SHELF_GROUPS.find((group) => group.tabs.includes(tab))?.title}
          </span>
          <h1 className="h1">{title}</h1>
          {!searching && (
            <p className="mu">
              {tab === 'start'
                ? 'Find what things are called, then use the right word when you ask an AI.'
                : tabSummary(tab)}
            </p>
          )}
          {searching && (
            <p className="mu" role="status">
              {matches.length === 0
                ? 'Nothing found. Try one simple word, such as “menu” or “grey”.'
                : `${matches.length} ${matches.length === 1 ? 'match' : 'matches'} in all shelves`}
            </p>
          )}
          {(searching || shelf) && groups.length > 1 && (
            <nav className="res-jump" aria-label="Jump to">
              {groups.map(([name, items], index) => (
                <button
                  key={name}
                  type="button"
                  aria-label={`Jump to ${name}`}
                  onClick={() =>
                    gallery.current?.children[index]?.scrollIntoView({ block: 'start' })
                  }
                >
                  {name} <span className="res-count">{items.length}</span>
                </button>
              ))}
            </nav>
          )}
        </header>
        {searching || shelf ? (
          <>
            {selected && (
              <div className="res-split">
                <div className="res-gallery" ref={gallery}>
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
        ) : tab === 'start' ? (
          <StartPage onOpen={openTab} onSearch={search} />
        ) : tab === 'screens' ? (
          <ExampleScreens />
        ) : (
          <AskingGuide />
        )}
      </div>
    </section>
  );
};
