import { useEffect, useState, type ReactNode } from 'react';
import {
  bonusCourseLessons,
  bonusCourseUnits,
  bonusPromptSections,
  getBonusCssEntries,
  getBonusHtmlEntries,
  getBonusPromptTemplate,
  type BonusCourseLesson,
} from './bonus-course-plan.js';
import {
  readBonusCourseProgress,
  writeBonusCourseProgress,
  type BonusCourseProgress,
} from './bonus-course-storage.js';
import './bonus-html-css-course.css';

const CSS_PREVIEW_IMAGE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160" viewBox="0 0 240 160"><rect width="240" height="160" fill="#24364a"/><circle cx="184" cy="48" r="24" fill="#f2b544"/><path d="M0 145 70 62l48 54 34-36 88 65v15H0z" fill="#7db7ff"/><path d="m0 145 70-52 48 53 34-36 88 65v-30l-88-65-34 36-48-54L0 145z" fill="#4384b8"/></svg>',
)}`;

const renderHtmlElementPreview = (id: string): ReactNode => {
  switch (id) {
    case 'doctype':
    case 'head':
    case 'meta':
    case 'link':
      return (
        <p className="html-preview-note">
          This element sets up the document; it does not draw visible page content.
        </p>
      );
    case 'html':
    case 'body':
      return (
        <div className="html-demo-shell">
          <span>Document boundary</span>
          <p>Visible page content sits inside the body.</p>
        </div>
      );
    case 'title':
      return (
        <div className="html-demo-browser-tab">
          <span aria-hidden="true">●</span>
          <strong>Project settings · Northstar</strong>
        </div>
      );
    case 'style':
      return (
        <div className="html-demo-style">
          <code>
            .notice {'{'} padding: 1rem; {'}'}
          </code>
          <p className="html-demo-notice">The rule styles this notice.</p>
        </div>
      );
    case 'header':
      return (
        <header className="html-demo-header">
          <strong>northstar</strong>
          <nav aria-label="Preview site navigation">
            <a href="#preview-stories">Stories</a>
            <a href="#preview-about">About</a>
          </nav>
          <button type="button">Join</button>
        </header>
      );
    case 'nav':
      return (
        <nav className="html-demo-nav" aria-label="Preview navigation">
          <a href="#preview-overview">Overview</a>
          <a href="#preview-tasks">Tasks</a>
          <a href="#preview-settings">Settings</a>
        </nav>
      );
    case 'main':
      return (
        <div className="html-demo-main">
          <span className="html-demo-kicker">PRIMARY CONTENT</span>
          <strong>Account settings</strong>
          <span>Unique content for this page goes here.</span>
        </div>
      );
    case 'section':
      return (
        <section className="html-demo-section">
          <span>NEW THIS WEEK</span>
          <strong>Make your next release easier to plan</strong>
          <span>Bring the people, tasks, and decisions into one clear view.</span>
          <a className="html-demo-link" href="#preview-feature">
            Explore the guide
          </a>
        </section>
      );
    case 'article':
      return (
        <article className="html-demo-article">
          <span>FIELD NOTES · 5 MIN READ</span>
          <h3>Make room for better ideas</h3>
          <p>A practical guide to calmer project planning.</p>
          <a className="html-demo-link" href="#preview-blog-post">
            Read the story
          </a>
        </article>
      );
    case 'aside':
      return (
        <aside className="html-demo-aside">
          <strong>Helpful note</strong>
          <span>Changes save automatically.</span>
        </aside>
      );
    case 'footer':
      return (
        <footer className="html-demo-footer">
          <nav aria-label="Preview footer links">
            <a href="#preview-about">About</a>
            <a href="#preview-contact">Contact</a>
            <a href="#preview-privacy">Privacy</a>
          </nav>
          <span>© 2026 Northstar Studio</span>
        </footer>
      );
    case 'address':
      return (
        <address className="html-demo-address">
          <a href="mailto:team@example.com">Contact the team</a>
        </address>
      );
    case 'headings':
      return (
        <div className="html-demo-headings">
          <h2>Workspace</h2>
          <h3>Recent projects</h3>
          <h4>Project Northstar</h4>
        </div>
      );
    case 'div':
      return (
        <div className="html-demo-toolbar">
          <span>Toolbar container</span>
          <button type="button">Save</button>
          <button type="button">Share</button>
        </div>
      );
    case 'span':
      return (
        <p className="html-demo-inline">
          Status: <span className="html-demo-status">Ready</span>
        </p>
      );
    case 'p':
      return <p className="html-demo-paragraph">Changes are saved automatically.</p>;
    case 'strong':
      return (
        <p className="html-demo-text">
          This action is <strong>required</strong>.
        </p>
      );
    case 'em':
      return (
        <p className="html-demo-text">
          Save the draft <em>before</em> closing.
        </p>
      );
    case 'small':
      return <p className="html-demo-small">Last saved 2 minutes ago</p>;
    case 'mark':
      return (
        <p className="html-demo-text">
          Search result: <mark>wireframe</mark> board
        </p>
      );
    case 'code':
      return (
        <p className="html-demo-text">
          Set <code>display: grid</code> on the container.
        </p>
      );
    case 'pre':
      return <pre className="html-demo-pre">{'.card {\n  padding: 1rem;\n}'}</pre>;
    case 'blockquote':
      return <blockquote className="html-demo-quote">Make the next action clear.</blockquote>;
    case 'q':
      return (
        <p className="html-demo-text">
          The brief says <q>keep the first release small</q>.
        </p>
      );
    case 'br':
      return (
        <address className="html-demo-address">
          Northstar Studio
          <br />
          14 Lake Road
        </address>
      );
    case 'hr':
      return (
        <div className="html-demo-rule">
          <span>Draft saved.</span>
          <hr />
          <span>Published versions</span>
        </div>
      );
    case 'sub-sup':
      return (
        <p className="html-demo-formula">
          H<sub>2</sub>O and x<sup>2</sup>
        </p>
      );
    case 'time':
      return (
        <time className="html-demo-time" dateTime="2026-11-17">
          17 November 2026
        </time>
      );
    case 'abbr':
      return (
        <p className="html-demo-text">
          <abbr title="Cascading Style Sheets">CSS</abbr>
          <span className="html-demo-hint">Cascading Style Sheets</span>
        </p>
      );
    case 'del-ins':
      return (
        <p className="html-demo-text">
          <del>Basic</del> <ins>Standard</ins> plan
        </p>
      );
    case 'ul':
    case 'li':
      return (
        <ul className="html-demo-list">
          <li>Accessible labels</li>
          <li>Clear focus styles</li>
        </ul>
      );
    case 'ol':
      return (
        <ol className="html-demo-list">
          <li>Save a checkpoint</li>
          <li>Make one change</li>
        </ol>
      );
    case 'description-list':
      return (
        <dl className="html-demo-description-list">
          <dt>Owner</dt>
          <dd>Design team</dd>
          <dt>Status</dt>
          <dd>In review</dd>
        </dl>
      );
    case 'a':
      return (
        <a className="html-demo-link" href="#preview-projects">
          View projects
        </a>
      );
    case 'img':
    case 'picture':
      return (
        <img
          className="html-demo-image"
          src={CSS_PREVIEW_IMAGE}
          alt="Mountain illustration with a bright sun"
        />
      );
    case 'source':
      return (
        <div className="html-demo-source">
          <span className="html-demo-source-image" aria-hidden="true" />
          <span>Image source selected for this screen size</span>
        </div>
      );
    case 'figure-caption':
      return (
        <figure className="html-demo-figure">
          <img src={CSS_PREVIEW_IMAGE} alt="A steady upward trend" />
          <figcaption>Weekly signups</figcaption>
        </figure>
      );
    case 'video':
      return (
        <div className="html-demo-player">
          <span className="html-demo-play" aria-hidden="true">
            ▶
          </span>
          <span>Introduction video</span>
          <span className="html-demo-track" />
        </div>
      );
    case 'audio':
      return (
        <div className="html-demo-audio">
          <span className="html-demo-play" aria-hidden="true">
            ▶
          </span>
          <span>Announcement audio</span>
          <span>0:18</span>
        </div>
      );
    case 'track':
      return (
        <div className="html-demo-caption">
          <span className="html-demo-play" aria-hidden="true">
            ▶
          </span>
          <span>Captions: “Welcome to the project.”</span>
        </div>
      );
    case 'iframe':
      return (
        <iframe
          className="html-demo-iframe"
          title="Embedded studio map example"
          sandbox=""
          srcDoc="<main style='font:14px system-ui;color:#17283a;padding:20px;background:#e7f0eb'><strong>Northstar Studio</strong><p>Map content is displayed inside its own frame.</p></main>"
        />
      );
    case 'form':
      return (
        <form className="html-demo-form" onSubmit={(event) => event.preventDefault()}>
          <strong>Send us a message</strong>
          <label htmlFor="html-preview-email">Email</label>
          <input
            id="html-preview-email"
            name="email"
            type="email"
            placeholder="you@example.com"
            required
          />
          <label htmlFor="html-preview-message">What can we help with?</label>
          <textarea
            id="html-preview-message"
            name="message"
            rows={3}
            placeholder="Write a short message"
          />
          <button type="submit">Send message</button>
        </form>
      );
    case 'label':
      return (
        <div className="html-demo-form">
          <label htmlFor="html-preview-name">Project name</label>
          <input id="html-preview-name" type="text" defaultValue="Northstar" />
        </div>
      );
    case 'input':
      return (
        <input
          className="html-demo-input"
          aria-label="Search projects"
          placeholder="Search projects"
        />
      );
    case 'textarea':
      return (
        <textarea
          className="html-demo-textarea"
          aria-label="Project summary"
          defaultValue="A clear, short project summary."
          rows={3}
        />
      );
    case 'select-option':
      return (
        <div className="html-demo-form">
          <label htmlFor="html-preview-region">Region</label>
          <select id="html-preview-region" defaultValue="north">
            <option value="north">North</option>
            <option value="south">South</option>
          </select>
        </div>
      );
    case 'button':
      return (
        <button className="html-demo-button" type="button">
          Save draft
        </button>
      );
    case 'fieldset-legend':
      return (
        <fieldset className="html-demo-fieldset">
          <legend>Notification preference</legend>
          <label>
            <input type="radio" name="html-preview-notification" defaultChecked /> Email
          </label>
          <label>
            <input type="radio" name="html-preview-notification" /> None
          </label>
        </fieldset>
      );
    case 'datalist':
      return (
        <div className="html-demo-form">
          <label htmlFor="html-preview-city">City suggestion</label>
          <input id="html-preview-city" list="html-preview-cities" defaultValue="Oslo" />
          <datalist id="html-preview-cities">
            <option value="Oslo" />
            <option value="Tokyo" />
          </datalist>
        </div>
      );
    case 'output':
      return (
        <div className="html-demo-output">
          <span>Order total</span>
          <output>$24.00</output>
        </div>
      );
    case 'progress-meter':
      return (
        <div className="html-demo-measure">
          <label htmlFor="html-preview-progress">Setup progress · 3 of 5</label>
          <progress id="html-preview-progress" value="3" max="5" />
          <label htmlFor="html-preview-storage">Storage used</label>
          <meter id="html-preview-storage" value="0.65">
            65%
          </meter>
        </div>
      );
    case 'table':
    case 'thead-tbody-tfoot':
      return (
        <table className="html-demo-table">
          <caption>Support requests by month</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Requests</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">January</th>
              <td>42</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              <td>42</td>
            </tr>
          </tfoot>
        </table>
      );
    case 'caption':
      return (
        <table className="html-demo-table">
          <caption>Quarterly revenue</caption>
          <tbody>
            <tr>
              <th scope="row">Q1</th>
              <td>$24,000</td>
            </tr>
          </tbody>
        </table>
      );
    case 'tr':
      return (
        <table className="html-demo-table">
          <tbody>
            <tr>
              <th scope="row">January</th>
              <td>42 requests</td>
            </tr>
          </tbody>
        </table>
      );
    case 'th':
      return (
        <table className="html-demo-table">
          <thead>
            <tr>
              <th scope="col">Requests this month</th>
            </tr>
          </thead>
        </table>
      );
    case 'td':
      return (
        <table className="html-demo-table">
          <tbody>
            <tr>
              <td>42</td>
            </tr>
          </tbody>
        </table>
      );
    case 'details-summary':
      return (
        <details className="html-demo-details" open>
          <summary>Why is this required?</summary>
          <p>It keeps the project recoverable.</p>
        </details>
      );
    case 'dialog':
      return (
        <div className="html-demo-dialog">
          <strong>Delete this project?</strong>
          <span>This action cannot be undone.</span>
          <button type="button">Cancel</button>
        </div>
      );
    case 'template':
      return (
        <p className="html-preview-note">
          Template contents are inert and stay hidden until code creates a visible copy.
        </p>
      );
    default:
      return (
        <p className="html-preview-note">
          This element is shown in isolation. Use its code example to see its exact markup.
        </p>
      );
  }
};

/** Lessons of the bonus course marked done, of those that still exist in the plan. */
export const bonusDoneCount = (progress: BonusCourseProgress): number =>
  bonusCourseLessons.filter((lesson) => progress.completedLessonIds.includes(lesson.id)).length;

export const BonusHtmlCssCourse = ({
  onDoneCountChange,
  initialLessonId,
}: {
  /** Lets the card header show the same progress as the lessons. */
  onDoneCountChange?: (count: number) => void;
  /** Opens on this lesson (picked on the course map card) instead of the lesson list. */
  initialLessonId?: string;
} = {}) => {
  const [loaded] = useState(readBonusCourseProgress);
  const [progress, setProgress] = useState<BonusCourseProgress>(loaded.progress);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(initialLessonId ?? null);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    onDoneCountChange?.(bonusDoneCount(progress));
    if (loaded.error) return;
    writeBonusCourseProgress(progress);
  }, [loaded.error, onDoneCountChange, progress]);

  const activeLesson = bonusCourseLessons.find((lesson) => lesson.id === activeLessonId) ?? null;
  const activeIndex = activeLesson
    ? bonusCourseLessons.findIndex((lesson) => lesson.id === activeLesson.id)
    : -1;

  const toggleDone = (lesson: BonusCourseLesson): void => {
    setProgress((current) => {
      const completed = current.completedLessonIds.includes(lesson.id);
      return {
        completedLessonIds: completed
          ? current.completedLessonIds.filter((id) => id !== lesson.id)
          : [...current.completedLessonIds, lesson.id],
      };
    });
  };

  const openLesson = (lesson: BonusCourseLesson): void => {
    setActiveLessonId(lesson.id);
    setSearch('');
    setSelectedId('');
  };

  if (!activeLesson) {
    return (
      <section className="bonus-html-css-course" aria-label="HTML and CSS style field guide">
        {bonusCourseUnits.map((unit) => (
          <section
            className="curriculum-scheduled-week"
            aria-label={`Unit ${unit.number}`}
            key={unit.number}
          >
            <h3 className="h3 curriculum-week-heading">
              Unit {unit.number} · {unit.title}
            </h3>
            <div className="curriculum-lesson-list">
              {unit.lessons.map((lesson, lessonIndex) => {
                const lessonNumber =
                  bonusCourseUnits
                    .slice(0, unit.number - 1)
                    .reduce((count, priorUnit) => count + priorUnit.lessons.length, 0) +
                  lessonIndex +
                  1;
                const entriesCount = lesson.htmlCategories
                  ? getBonusHtmlEntries(lesson).length
                  : lesson.cssCategories
                    ? getBonusCssEntries(lesson).length
                    : 0;
                const done = progress.completedLessonIds.includes(lesson.id);
                return (
                  <button
                    type="button"
                    className="t curriculum-lesson"
                    key={lesson.id}
                    onClick={() => openLesson(lesson)}
                  >
                    <span className={`dot${done ? ' ac' : ' tu'}`} aria-hidden="true" />
                    <span>
                      Lesson {lessonNumber} · {lesson.title}
                      <small className="mu">
                        {' '}
                        (
                        {lesson.promptSection !== undefined
                          ? '1 section'
                          : `${entriesCount} entries`}
                        )
                      </small>
                    </span>
                    <span className={`tag${done ? ' ac' : ''}`}>{done ? 'Done' : 'Open'}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </section>
    );
  }

  const htmlEntries = getBonusHtmlEntries(activeLesson).filter((entry) =>
    `${entry.tag} ${entry.category} ${entry.purpose}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const cssEntries = getBonusCssEntries(activeLesson).filter((entry) =>
    `${entry.property} ${entry.category} ${entry.purpose}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const isHtml = htmlEntries.length > 0 || activeLesson.htmlCategories !== undefined;
  const entries = isHtml ? htmlEntries : cssEntries;
  const selectedEntry = entries.find((entry) => entry.id === selectedId) ?? entries[0];
  const selected = selectedEntry
    ? isHtml
      ? { ...selectedEntry, label: 'tag' in selectedEntry ? selectedEntry.tag : '' }
      : { ...selectedEntry, label: 'property' in selectedEntry ? selectedEntry.property : '' }
    : null;

  return (
    <section className="bonus-html-css-course" aria-label="HTML and CSS style field guide">
      <div className="bonus-lesson-toolbar">
        <button className="bt sm" type="button" onClick={() => setActiveLessonId(null)}>
          ← All lessons
        </button>
        <button
          className="bt sm"
          type="button"
          disabled={activeIndex === 0}
          onClick={() => openLesson(bonusCourseLessons[activeIndex - 1]!)}
        >
          Previous
        </button>
        <button
          className="bt sm"
          type="button"
          disabled={activeIndex === bonusCourseLessons.length - 1}
          onClick={() => openLesson(bonusCourseLessons[activeIndex + 1]!)}
        >
          Next lesson
        </button>
        <button className="bt sm pr" type="button" onClick={() => toggleDone(activeLesson)}>
          {progress.completedLessonIds.includes(activeLesson.id) ? 'Done ✓' : 'Mark lesson done'}
        </button>
      </div>

      <h3 className="h2">
        Lesson {activeIndex + 1} · {activeLesson.title}
      </h3>

      {activeLesson.promptSection !== undefined ? (
        <section className="frontend-prompt-course">
          <article>
            <h4>
              {activeLesson.promptSection + 1}.{' '}
              {bonusPromptSections[activeLesson.promptSection]?.title}
            </h4>
            <p>{bonusPromptSections[activeLesson.promptSection]?.body}</p>
          </article>
          {activeLesson.promptSection === 3 && (
            <div className="frontend-prompt-template">
              <h4>Copy-ready style request</h4>
              <pre>
                <code>{getBonusPromptTemplate()}</code>
              </pre>
            </div>
          )}
        </section>
      ) : (
        <>
          {entries.length > 0 && (
            <label className="frontend-reference-search">
              <span>Search entries</span>
              <input
                className="in"
                type="search"
                value={search}
                placeholder="Try “button” or “grid”"
                onChange={(event) => {
                  setSearch(event.currentTarget.value);
                  setSelectedId('');
                }}
              />
            </label>
          )}
          {selected && (
            <div className="frontend-reference-browser">
              <aside className="frontend-reference-index" aria-label="Reference entries">
                <p className="sm mu">{entries.length} entries</p>
                <div className="frontend-reference-entry-list">
                  {entries.map((entry) => (
                    <button
                      className={`frontend-reference-entry${selected.id === entry.id ? ' selected' : ''}`}
                      key={entry.id}
                      type="button"
                      aria-current={selected.id === entry.id ? 'true' : undefined}
                      onClick={() => setSelectedId(entry.id)}
                    >
                      <code>
                        {isHtml
                          ? 'tag' in entry
                            ? entry.tag
                            : ''
                          : 'property' in entry
                            ? entry.property
                            : ''}
                      </code>
                      <span>{entry.category}</span>
                    </button>
                  ))}
                </div>
              </aside>
              <article className="frontend-reference-detail" aria-live="polite">
                <header className="frontend-reference-heading">
                  <span className="tag">{selected.category}</span>
                  <h4>{selected.label}</h4>
                  <p>{selected.purpose}</p>
                </header>
                <div className="frontend-reference-content">
                  <div className="frontend-reference-notes">
                    <section>
                      <h5>What it does</h5>
                      <p>{selected.purpose}</p>
                    </section>
                    <section>
                      <h5>When to use it</h5>
                      <p>{selected.useWhen}</p>
                    </section>
                    <section className="frontend-reference-example">
                      <h5>Example</h5>
                      <pre>
                        <code>{selected.example}</code>
                      </pre>
                    </section>
                  </div>
                  <section className="frontend-reference-preview">
                    <h5>Rendered result</h5>
                    {isHtml ? (
                      <div className="frontend-html-preview">
                        <div className="html-focused-preview">
                          <code className="html-focused-tag">{selected.label}</code>
                          {renderHtmlElementPreview(selected.id)}
                        </div>
                      </div>
                    ) : (
                      <div className="frontend-css-preview">
                        <div className="css-preview-stage">
                          <div
                            className={`css-preview-surface${selected.id === 'transition' ? ' transition-demo' : ''}`}
                            style={
                              selected.id === 'transition'
                                ? { transition: 'transform 180ms ease' }
                                : 'demoStyle' in selected
                                  ? (selected.demoStyle ?? {})
                                  : {}
                            }
                          >
                            <span className="css-preview-chip">Plan</span>
                            <span className="css-preview-chip">Build</span>
                            <span className="css-preview-chip">Review</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </section>
                </div>
                <aside className="frontend-reference-prompt">
                  <h5>Tell an agent</h5>
                  <p>{selected.promptTip}</p>
                </aside>
              </article>
            </div>
          )}
        </>
      )}
    </section>
  );
};
