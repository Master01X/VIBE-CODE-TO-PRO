import { useEffect, useRef, useState, type ReactNode } from 'react';

const SEEN_KEY = 'vibely.beginner-intro.v1';
/** Sent from Settings to show the tour again. */
export const SHOW_INTRO_EVENT = 'vibely:show-intro';

/** A new learner: no lesson handed in yet. The progress list has an entry for every lesson. */
export const isNewLearner = (
  progress: readonly { readonly attempts: number; readonly passed: boolean }[],
): boolean => progress.every(({ attempts, passed }) => attempts === 0 && !passed);

export const introSeen = (): boolean => {
  try {
    return window.localStorage.getItem(SEEN_KEY) === 'seen';
  } catch {
    return false;
  }
};

const markIntroSeen = (): void => {
  try {
    window.localStorage.setItem(SEEN_KEY, 'seen');
  } catch {
    // Without storage the tour shows again next time, which does no harm.
  }
};

interface IntroCard {
  readonly kicker: string;
  readonly title: string;
  readonly body: ReactNode;
}

const DAY_STEPS = [
  ['Read', 'A short brief and the lesson, or listen to it.'],
  ['Practise', 'Do the task in the lesson or in a tool.'],
  ['Hand in', 'Press Submit for scoring. The Scorer marks it.'],
  ['Go on', 'Reach the pass mark and the next lesson opens.'],
] as const;

const cards = (keyReady: boolean): readonly IntroCard[] => [
  {
    kicker: 'Welcome to Vibely',
    title: 'Learn to build real apps with AI, one day at a time',
    body: (
      <>
        <p>
          The course runs for 22 weeks, with one lesson a day of about an hour and a half. You need
          no coding experience: each lesson explains its words and shows you what to do.
        </p>
        <p>Your lessons, notes and scores stay on this PC.</p>
      </>
    ),
  },
  {
    kicker: 'How a day works',
    title: 'Read, practise, hand in, go on',
    body: (
      <ol className="intro-steps">
        {DAY_STEPS.map(([name, text], index) => (
          <li key={name}>
            <b>
              <span aria-hidden="true">{index + 1}</span>
              {name}
            </b>
            <span>{text}</span>
          </li>
        ))}
      </ol>
    ),
  },
  {
    kicker: 'Help on the way',
    title: 'You are never stuck on your own',
    body: (
      <ul className="intro-help">
        <li>
          <b>Tutor</b> Ask about anything in the lesson. Open it with the Tutor button or Ctrl J.
        </li>
        <li>
          <b>Talk to Tutor</b> Talk out loud, or teach the lesson back with Explain it back.
        </li>
        <li>
          <b>Tools and Spec Pack</b> They open as you pass the lessons that teach them.
        </li>
      </ul>
    ),
  },
  {
    kicker: 'Your AI',
    title: keyReady ? 'Your AI key is set' : 'The Tutor and the Scorer need an AI key',
    body: keyReady ? (
      <p>The Tutor and the Scorer are ready. You can change the key in Settings at any time.</p>
    ) : (
      <>
        <p>
          They run on your own AI key. Vibely keeps it encrypted on this PC and sends it only to
          your AI provider. You can read the first lessons without one.
        </p>
        <p className="mu">Settings → AI keys and models explains each step.</p>
      </>
    ),
  },
  {
    kicker: 'Ready',
    title: 'Start with Week 1, Day 1',
    body: (
      <p>
        Take your time: a lesson a day is the pace. You can see this tour again in Settings →
        Appearance and accessibility.
      </p>
    ),
  },
];

/**
 * The tour a new learner sees once, before the first lesson. `keyReady`: the Tutor and the Scorer
 * have a working key.
 */
export const BeginnerIntro = ({
  open,
  keyReady,
  onClose,
  onStartLesson,
  onAddKey,
}: {
  readonly open: boolean;
  readonly keyReady: boolean;
  readonly onClose: () => void;
  readonly onStartLesson: () => void;
  readonly onAddKey: () => void;
}) => {
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const all = cards(keyReady);
  const card = all[step]!;
  const last = step === all.length - 1;
  const isKeyCard = card.kicker === 'Your AI';

  useEffect(() => {
    if (open) heading.current?.focus();
  }, [open, step]);

  useEffect(() => {
    if (!open) setStep(0);
  }, [open]);

  if (!open) return null;

  const close = (then?: () => void): void => {
    markIntroSeen();
    onClose();
    then?.();
  };

  return (
    <div className="intro-backdrop">
      <section
        className="pn intro-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="intro-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape') close();
        }}
      >
        <div className="pb">
          <p className="intro-kicker">{card.kicker}</p>
          <h2 className="intro-title" id="intro-title" tabIndex={-1} ref={heading}>
            {card.title}
          </h2>
          <div className="intro-body">{card.body}</div>
          <div className="intro-foot">
            <ol className="intro-dots" aria-label={`Step ${step + 1} of ${all.length}`}>
              {all.map(({ kicker }, index) => (
                <li key={kicker} className={index === step ? 'on' : index < step ? 'done' : ''} />
              ))}
            </ol>
            <div className="intro-actions">
              {!last && (
                <button type="button" className="bt sm intro-skip" onClick={() => close()}>
                  Skip the tour
                </button>
              )}
              {step > 0 && (
                <button type="button" className="bt" onClick={() => setStep(step - 1)}>
                  Back
                </button>
              )}
              {isKeyCard && !keyReady && (
                <button type="button" className="bt" onClick={() => close(onAddKey)}>
                  Add my AI key
                </button>
              )}
              {last ? (
                <button type="button" className="bt pr" onClick={() => close(onStartLesson)}>
                  Start Week 1, Day 1
                </button>
              ) : (
                <button type="button" className="bt pr" onClick={() => setStep(step + 1)}>
                  {isKeyCard && !keyReady ? 'Later' : 'Next'}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
