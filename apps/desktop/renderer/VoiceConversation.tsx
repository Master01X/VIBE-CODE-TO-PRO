import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { TutorMessage } from '@learn-to-vibe-code/shared';
import {
  parseReview,
  reviewNote,
  shownReview,
  type ReviewPart,
  type SpokenPractice,
  type VoiceActivity,
} from './spoken-practice.js';
import { TutorMessageContent } from './TutorPanel.js';
import { offersFinish } from './explain-back.js';
import { isFinishTurn, type SpokenReply } from './useSpokenTutor.js';
import type { VoiceClient } from './voice-clients.js';

const ReviewCard = ({
  title,
  parts,
  complete,
  client,
  onCopy,
  onAgain,
}: {
  readonly title: string;
  readonly parts: readonly ReviewPart[];
  readonly complete: boolean;
  readonly client: VoiceClient | null;
  readonly onCopy: ((note: string) => void) | undefined;
  readonly onAgain: () => void;
}) => {
  const [copied, setCopied] = useState(false);
  return (
    <section className="vc-review" aria-label="Your review">
      <dl>
        {parts.map(({ tone, label, text }) => (
          <div key={label} className={`vc-review-${tone}`}>
            <dt>{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      {complete && client && (
        <details className="vc-facts">
          <summary>Everything {client.name} knew</summary>
          <ul>
            {client.facts.map(({ id, text, question }) => (
              <li key={id}>
                {text} <span>Ask: “{question}”</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {complete && (
        <p className="vc-review-actions">
          {onCopy && (
            <button
              type="button"
              className="bt pr"
              disabled={copied}
              onClick={() => {
                onCopy(reviewNote(title, parts, new Date()));
                setCopied(true);
              }}
            >
              {copied ? 'Copied to Notes' : 'Copy to Notes'}
            </button>
          )}
          <button type="button" className="bt" onClick={onAgain}>
            {client ? 'Try another client' : 'Explain it again'}
          </button>
        </p>
      )}
    </section>
  );
};

export const VoiceConversation = ({
  messages,
  reply,
  practice,
  client,
  hasClients = false,
  ready = true,
  intro,
  onStart,
  onCopy,
  onFinish,
}: {
  readonly messages: readonly TutorMessage[];
  readonly reply: SpokenReply | null;
  /** Null while the learner asks their own questions. */
  readonly practice: SpokenPractice | null;
  readonly client: VoiceClient | null;
  readonly hasClients?: boolean;
  /** Without the voice nobody can open a practice. */
  readonly ready?: boolean;
  /** Stays above the conversation. */
  readonly intro?: ReactNode;
  /** Starts a practice. The one that is going on starts again, with the next client. */
  readonly onStart?: (activity: Exclude<VoiceActivity, 'ask'>) => void;
  readonly onCopy?: ((note: string) => void) | undefined;
  /**
   * Explaining: asks for the review, shown below the Tutor's last words once they say every step
   * is explained. Null while it cannot be pressed, such as while the learner is speaking.
   */
  readonly onFinish?: (() => void) | null | undefined;
}) => {
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, reply]);
  // The newest turn stays in view when something below takes some of the room.
  useEffect(() => {
    const box = log.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    let height = box.clientHeight;
    const observer = new ResizeObserver(() => {
      if (box.clientHeight < height) box.scrollTop = box.scrollHeight;
      height = box.clientHeight;
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  const arriving = reply && !reply.ended && reply.text ? reply : null;
  const turns = [
    ...messages,
    ...(arriving ? [{ id: arriving.id, role: 'assistant' as const, content: arriving.text }] : []),
  ];
  const finishedAt = messages.findIndex(isFinishTurn);
  const last = messages.at(-1);
  const showFinish =
    onFinish !== undefined &&
    !arriving &&
    last?.role === 'assistant' &&
    // Once reviewed, the practice is over: "Explain it again" on the review starts a new one.
    finishedAt === -1 &&
    offersFinish(last.content);
  return (
    <div className="vc-log" ref={log} role="log" aria-label="Spoken conversation" tabIndex={0}>
      {intro}
      {turns.length === 0 && onStart && (
        <div className="vc-start">
          <h2>What is on your mind?</h2>
          <p>Just start talking to ask anything about this lesson. Or practise:</p>
          <div className="vc-choices">
            <button
              type="button"
              className="vc-choice"
              disabled={!ready}
              onClick={() => onStart('explain')}
            >
              <b>Explain it back</b>
              <span>
                Teach me the lesson in your own words, one step at a time. I ask about the gaps,
                then tell you what you know and what you missed.
              </span>
            </button>
            {hasClients && (
              <button
                type="button"
                className="vc-choice"
                disabled={!ready}
                onClick={() => onStart('client')}
              >
                <b>Client interview</b>
                <span>
                  Talk with a client who knows more than he says. Find out what he really needs,
                  then hear what you missed.
                </span>
              </button>
            )}
          </div>
        </div>
      )}
      {client && turns.length > 0 && (
        <section className="vc-client" aria-label="Your client">
          <p>
            <b>{client.name}</b> <span>{client.level}</span>
          </p>
          <p>{client.card}</p>
          {/* After the review Finish is greyed out: the review card says what comes next. */}
          {!messages.some(isFinishTurn) && (
            <p className="vc-client-help">
              Find out what he really needs. He answers only what you ask. Press Finish when you
              know enough to start.
            </p>
          )}
          {!messages.some(({ role }) => role === 'user') && (
            <button type="button" className="bt sm" onClick={() => onStart?.('client')}>
              Another client
            </button>
          )}
        </section>
      )}
      {turns.map((turn, index) => {
        const asked = messages[index - 1];
        // The card is chosen from every point, so it stays when the only point so far is hidden.
        const review =
          practice?.review && asked && isFinishTurn(asked)
            ? parseReview(turn.content, practice.review.labels)
            : [];
        if (messages[index] && isFinishTurn(messages[index])) return null;
        if (practice && review.length > 0)
          return (
            <ReviewCard
              key={turn.id}
              title={practice.title}
              parts={shownReview(review)}
              complete={turn !== turns.at(-1) || !arriving}
              client={client}
              onCopy={onCopy}
              onAgain={() => onStart?.(client ? 'client' : 'explain')}
            />
          );
        const speaker =
          practice && (finishedAt < 0 || index < finishedAt) ? practice.speaker : 'The Tutor';
        // The last thing each side said is large. Two replies in a row: only the newest.
        const now =
          index >= turns.length - 2 &&
          (turn.role === 'user' || turns[index + 1]?.role !== 'assistant');
        return (
          <article
            key={turn.id}
            className={`vc-turn ${turn.role === 'user' ? 'me' : 'tu'}${now ? ' now' : ''}`}
            aria-label={turn.role === 'user' ? 'You said' : `${speaker} said`}
          >
            <TutorMessageContent content={turn.content} />
          </article>
        );
      })}
      {showFinish && (
        <p className="vc-finish">
          <button
            type="button"
            className="bt pr"
            disabled={!onFinish}
            onClick={onFinish ?? undefined}
          >
            Finish
          </button>
          <span>See what you explained well and what to look at again.</span>
        </p>
      )}
    </div>
  );
};
