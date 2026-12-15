import { useState } from 'react';
import {
  ORIENTATION_ITEM_IDS,
  loadOrientationProgress,
  saveOrientationProgress,
  type OrientationItemId,
  type OrientationProgress,
} from './orientation-progress.js';

type TextField = 'projectIdea' | 'baselinePrompt' | 'baselineNotes';

interface OrientationItem {
  title: string;
  summary: string;
  steps: string[];
  fields?: { field: TextField; label: string; placeholder: string; rows: number }[];
  settingsLink?: boolean;
}

const items: Record<OrientationItemId, OrientationItem> = {
  'install-tools': {
    title: 'Install tools',
    summary: 'A code editor, Git and Node.js, ready before Week 1.',
    steps: [
      'Install a code editor such as VS Code.',
      'Install Git and Node.js (the LTS version).',
      'Open a terminal and check each one: git --version and node --version should both print a version number.',
      'Install or sign in to one AI coding assistant you can use for the experiments.',
    ],
  },
  accounts: {
    title: 'Accounts and workspace',
    summary: 'Connect the Tutor and Scorer, and make a home for course work.',
    steps: [
      'Add your AI provider key in Settings so the Tutor and Scorer can answer. The key is stored encrypted on this PC.',
      'Create one folder for all course work, for example Documents/vibe-course.',
      'If you use GitHub, sign in now; Week 11 uses it for commits and branches.',
    ],
    settingsLink: true,
  },
  project: {
    title: 'Pick learning project',
    summary: 'One small app idea you will grow through the course.',
    steps: [
      'Pick something small and personal: a reading list, habit tracker or recipe box.',
      'Keep it to one kind of user and a handful of screens.',
      'Write it down in one sentence below. You will turn it into a spec in Week 7.',
    ],
    fields: [
      {
        field: 'projectIdea',
        label: 'Your project in one sentence',
        placeholder: 'A reading list where I save books, mark them read and rate them.',
        rows: 2,
      },
    ],
  },
  baseline: {
    title: 'Baseline challenge',
    summary: 'Record how you build with AI today, to compare in Week 22.',
    steps: [
      'Ask an AI coding tool, in one or two sentences, to build your project idea. Do not plan first; this records your starting point.',
      'Paste the exact prompt below, then note what you got: did it run, what was missing, what surprised you?',
      'Week 22 Day 1 asks you to repeat this with the same prompt and compare.',
    ],
    fields: [
      {
        field: 'baselinePrompt',
        label: 'Your exact prompt',
        placeholder: 'Build me a reading list app.',
        rows: 2,
      },
      {
        field: 'baselineNotes',
        label: 'What you got',
        placeholder: 'It made one page that saved nothing. No way to edit or delete…',
        rows: 4,
      },
    ],
  },
};

export const OrientationCard = ({ onOpenSettings }: { onOpenSettings: () => void }) => {
  const [progress, setProgress] = useState<OrientationProgress>(() => loadOrientationProgress());
  const [openItem, setOpenItem] = useState<OrientationItemId | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  const update = (next: OrientationProgress): void => {
    setProgress(next);
    setSaveFailed(!saveOrientationProgress(next));
  };

  const toggleDone = (id: OrientationItemId): void => {
    const done = progress.done.includes(id)
      ? progress.done.filter((item) => item !== id)
      : [...progress.done, id];
    update({ ...progress, done });
  };

  const doneCount = progress.done.length;
  const total = ORIENTATION_ITEM_IDS.length;

  return (
    <section className="pn curriculum-phase orientation-card" id="phase-0">
      <div className="ph">
        <span>0 · Orientation</span>
        {doneCount === total && <span className="tag ok">Done</span>}
      </div>
      <div className="curriculum-phase-progress">
        <div
          className="bar"
          role="progressbar"
          aria-label="Orientation progress"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={doneCount}
        >
          <i style={{ width: `${(doneCount / total) * 100}%` }} />
        </div>
        <span className="mu sm">
          {doneCount} of {total} done
        </span>
      </div>
      <div className="pb orientation-items">
        {ORIENTATION_ITEM_IDS.map((id) => {
          const item = items[id];
          const done = progress.done.includes(id);
          const open = openItem === id;
          return (
            <div className={`orientation-item${open ? ' open' : ''}`} key={id}>
              <button
                type="button"
                className="orientation-item-head"
                aria-expanded={open}
                aria-controls={`orientation-${id}`}
                onClick={() => setOpenItem(open ? null : id)}
              >
                <span className={`orientation-check${done ? ' done' : ''}`} aria-hidden="true">
                  {done ? '✓' : ''}
                </span>
                <span className="orientation-item-title">{item.title}</span>
                {done && <span className="sr-only">(done)</span>}
                <span className="orientation-chevron" aria-hidden="true">
                  {open ? '−' : '+'}
                </span>
              </button>
              {open && (
                <div className="orientation-item-body" id={`orientation-${id}`}>
                  <p className="mu">{item.summary}</p>
                  <ol>
                    {item.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  {item.fields?.map(({ field, label, placeholder, rows }) => (
                    <label className="orientation-field" key={field}>
                      <span>{label}</span>
                      <textarea
                        className="in"
                        rows={rows}
                        placeholder={placeholder}
                        value={progress[field]}
                        onChange={(event) =>
                          update({ ...progress, [field]: event.currentTarget.value })
                        }
                      />
                    </label>
                  ))}
                  <div className="orientation-actions">
                    {item.settingsLink && (
                      <button type="button" className="bt sm" onClick={onOpenSettings}>
                        Open Settings
                      </button>
                    )}
                    <button
                      type="button"
                      className={`bt sm${done ? '' : ' pr'}`}
                      aria-pressed={done}
                      onClick={() => toggleDone(id)}
                    >
                      {done ? 'Mark as not done' : 'Mark as done'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {saveFailed && (
          <p className="er sm" role="alert">
            Orientation progress could not be saved on this PC.
          </p>
        )}
      </div>
    </section>
  );
};
