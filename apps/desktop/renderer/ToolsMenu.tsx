import { useId, useState, type ReactNode } from 'react';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import {
  COURSE_TOOL_TABS,
  isCourseResourceUnlocked,
  SPEC_PACK_TOOL_UNLOCKS,
  type CourseLessonTarget,
  type ToolTabId,
} from './course-resource-unlocks.js';
import { cardStage, studyQueue } from './flashcards.js';
import { graveyardStages } from './graveyard.js';
import { promptTitle } from './prompt-notepad.js';
import { count } from './tool-kit.js';
import type { ToolsData } from './tool-storage.js';
import './tools-menu.css';

const GROUPS: readonly { title: string; text: string; tools: readonly ToolTabId[] }[] = [
  {
    title: 'While you learn',
    text: 'Keep what the lessons teach you.',
    tools: ['notes', 'flashcards', 'checkpoints'],
  },
  {
    title: 'While you build',
    text: 'Take it into your own project.',
    tools: ['notepad', 'spec-pack', 'secrets', 'graveyard'],
  },
];

const PURPOSE: Record<ToolTabId, string> = {
  notes: 'Your own notes, outside the lessons',
  flashcards: 'Short reviews, just before you forget',
  checkpoints: 'Save your lesson work, and go back',
  notepad: 'Write a prompt, judge it, improve it',
  'spec-pack': 'Practice labs and your project plan',
  secrets: 'Check text for keys before you share it',
  graveyard: 'Remove a feature and prove it is gone',
};

const ICONS: Record<ToolTabId, ReactNode> = {
  notes: <path d="M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 3v18M12 8h4M12 12h4" />,
  flashcards: (
    <path d="M9 4h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3 9v9a2 2 0 0 0 2 2h11" />
  ),
  checkpoints: <path d="M4 5v5h5M4.6 10a8 8 0 1 1-.6 4M12 8v4l3 2" />,
  notepad: <path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />,
  'spec-pack': <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" />,
  secrets: <path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4" />,
  graveyard: <path d="M6 21V10a6 6 0 0 1 12 0v11M3 21h18M12 9v6M10 11h4" />,
};

interface Glimpse {
  /** A small picture of what is in the tool now. It only repeats `status` for the eye. */
  readonly picture: ReactNode;
  readonly status: string;
}

const Rows = ({ items }: { items: readonly { id: string; text: string; tone?: string }[] }) => (
  <span className="tm-rows">
    {items.slice(0, 3).map(({ id, text, tone = '' }) => (
      <span key={id} className={tone}>
        {text}
      </span>
    ))}
  </span>
);

const glimpse = (
  id: ToolTabId,
  data: ToolsData,
  workspace: LessonWorkspaceModel,
  now: Date,
): Glimpse => {
  switch (id) {
    case 'notes': {
      const notes = [...data.notebook].sort((left, right) =>
        right.updatedAt.localeCompare(left.updatedAt),
      );
      return {
        picture: (
          <span className="tm-paper">
            {[0, 1, 2].map((line) => (
              <span key={line}>{notes[line]?.title.trim() || (notes[line] && 'Untitled')}</span>
            ))}
          </span>
        ),
        status: notes.length ? count(notes.length, 'note') : 'Write your first note',
      };
    }
    case 'flashcards': {
      const cards = data.flashcards;
      const waiting = studyQueue(cards, now).length;
      const stages = cards.map(cardStage);
      return {
        picture: (
          <span className="tm-deck">
            <span className="tm-card">{cards.length ? waiting : '?'}</span>
            <span className="tm-stages">
              {(['new', 'learning', 'solid'] as const).map((stage) => (
                <i
                  key={stage}
                  className={stage}
                  style={{ flexGrow: stages.filter((item) => item === stage).length }}
                />
              ))}
            </span>
          </span>
        ),
        status: !cards.length
          ? 'Add your first cards'
          : waiting
            ? `${count(waiting, 'card')} waiting`
            : 'Nothing to review today',
      };
    }
    case 'checkpoints': {
      const saved = [...workspace.checkpoints].sort((a, b) => b.sequence - a.sequence);
      return {
        picture: (
          <span className="tm-time">
            <Rows
              items={[
                { id: 'now', text: 'Your work now', tone: 'partly' },
                ...saved.map((item) => ({
                  id: item.id,
                  text: data.checkpointNames?.[item.id] ?? `Checkpoint ${item.sequence}`,
                })),
              ]}
            />
          </span>
        ),
        status: saved.length
          ? `${count(saved.length, 'checkpoint')} in this lesson`
          : 'Save your first checkpoint',
      };
    }
    case 'notepad': {
      const prompts = [...data.prompts].sort((left, right) => right.number - left.number);
      return {
        picture: prompts.length ? (
          <Rows
            items={prompts.map((note) => ({
              id: note.id,
              text: promptTitle(note),
              tone: note.result,
            }))}
          />
        ) : (
          <Rows
            items={[
              { id: 'write', text: 'Write' },
              { id: 'test', text: 'Test', tone: 'partly' },
              { id: 'improve', text: 'Improve', tone: 'worked' },
            ]}
          />
        ),
        status: prompts.length ? count(prompts.length, 'prompt') : 'Write your first prompt',
      };
    }
    case 'spec-pack': {
      const tools = Object.entries(SPEC_PACK_TOOL_UNLOCKS).map(([tool, unlock]) => ({
        tool,
        open: isCourseResourceUnlocked(workspace.lessonProgress, workspace.catalog, unlock),
      }));
      return {
        picture: (
          <span className="tm-grid">
            {tools.map(({ tool, open }) => (
              <i key={tool} className={open ? 'on' : ''} />
            ))}
          </span>
        ),
        status: `${tools.filter(({ open }) => open).length} of ${tools.length} labs open`,
      };
    }
    case 'secrets':
      return {
        picture: (
          <span className="tm-code">
            <span>
              STRIPE_KEY=<b>sk_l••••••</b>
            </span>
            <span>
              STRIPE_KEY=<em>[REDACTED]</em>
            </span>
          </span>
        ),
        status: 'Paste text to check it',
      };
    case 'graveyard': {
      const features = data.graveyard;
      return {
        picture: (
          <span className="tm-removals">
            {(features.length ? features.slice(0, 3) : [null]).map((feature) => {
              const stages = feature ? graveyardStages(feature).map(({ ready }) => ready) : [];
              return (
                <span key={feature?.id ?? 'none'}>
                  <span>{feature?.name ?? 'Find, decide, remove, verify'}</span>
                  <span className="tm-steps">
                    {[0, 1, 2, 3].map((step) => (
                      <i key={step} className={stages[step] ? 'on' : ''} />
                    ))}
                  </span>
                </span>
              );
            })}
          </span>
        ),
        status: features.length ? count(features.length, 'removal') : 'Plan your first removal',
      };
    }
  }
};

const target = ({ week, day }: CourseLessonTarget): string => `Week ${week} · Day ${day}`;

/** Every tool as a card: what it is for, and a glimpse of what the learner has in it now. */
export const ToolsMenu = ({
  workspace,
  data,
  onOpen,
}: {
  workspace: LessonWorkspaceModel;
  data: ToolsData;
  onOpen: (tab: ToolTabId) => void;
}) => {
  const [now] = useState(() => new Date());
  const baseId = useId();
  const isOpen = (unlock: CourseLessonTarget | null): boolean =>
    isCourseResourceUnlocked(workspace.lessonProgress, workspace.catalog, unlock);

  return (
    <nav className="tm" aria-label="Tools">
      {GROUPS.map((group) => (
        <section key={group.title} aria-label={group.title}>
          <h2>
            {group.title} <span>{group.text}</span>
          </h2>
          <div className="tm-cards">
            {group.tools.map((id) => {
              const { label, unlock } = COURSE_TOOL_TABS.find((tab) => tab.id === id)!;
              const open = isOpen(unlock);
              const { picture, status } = glimpse(id, data, workspace, now);
              const statusId = `${baseId}-${id}`;
              return (
                <button
                  key={id}
                  type="button"
                  className={`tm-tool ${id} ${open ? '' : 'locked'}`}
                  aria-label={open ? label : `${label}, locked until its lesson is passed`}
                  aria-describedby={statusId}
                  onClick={() => onOpen(id)}
                >
                  <span className="tm-head">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      {ICONS[id]}
                    </svg>
                    <span>
                      <strong>{label}</strong>
                      <span>{PURPOSE[id]}</span>
                    </span>
                  </span>
                  <span className="tm-picture" aria-hidden="true">
                    {picture}
                  </span>
                  <span className="tm-foot">
                    <span id={statusId}>
                      {open || !unlock ? status : `Opens after ${target(unlock)}`}
                    </span>
                    <span aria-hidden="true">{open ? '→' : 'Locked'}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </nav>
  );
};
