import { useCallback, useEffect, useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import { IPC_SCHEMA_VERSION, encodeCompanionLink } from '@learn-to-vibe-code/shared';
import type { PhoneLinkSettingsApi } from './settings-preferences.js';
import { useUiMemory } from './ui-memory.js';

const request = { schemaVersion: IPC_SCHEMA_VERSION, payload: {} } as const;

/** Draws a QR code as SVG shapes (no images, so the page security policy stays strict). */
export const QrCode = ({ value, label }: { value: string; label: string }) => {
  const { size, path } = useMemo(() => {
    const code = qrcode(0, 'M');
    code.addData(value, 'Byte');
    code.make();
    const count = code.getModuleCount();
    let d = '';
    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (code.isDark(row, col)) d += `M${col + 4} ${row + 4}h1v1h-1z`;
      }
    }
    return { size: count + 8, path: d };
  }, [value]);
  return (
    <svg
      className="phone-link-qr"
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
};

type LinkState =
  | { readonly status: 'loading' }
  | { readonly status: 'error' }
  | {
      readonly status: 'ready';
      readonly code: string;
      readonly passed: number;
      readonly total: number;
    };

/** Settings → Phone app: a QR code the Vibely Listen app scans to copy course progress. */
export const PhoneLinkSettings = ({ api }: { readonly api: PhoneLinkSettingsApi }) => {
  const { memory } = useUiMemory();
  const [state, setState] = useState<LinkState>({ status: 'loading' });

  const refresh = useCallback(async (): Promise<void> => {
    setState({ status: 'loading' });
    try {
      const [lessons, scores] = await Promise.all([
        api.listLessons(request),
        api.listLessonScores(request),
      ]);
      const lessonIds = lessons.payload.lessons.map((lesson) => lesson.id);
      const passedLessonIds = scores.payload.summaries
        .filter((summary) => summary.passed && lessonIds.includes(summary.lessonId))
        .map((summary) => summary.lessonId);
      const currentLessonId =
        memory.lastLessonId && lessonIds.includes(memory.lastLessonId) ? memory.lastLessonId : null;
      setState({
        status: 'ready',
        code: encodeCompanionLink({
          lessonIds,
          passedLessonIds,
          currentLessonId,
          createdAt: Date.now(),
        }),
        passed: passedLessonIds.length,
        total: lessonIds.length,
      });
    } catch {
      setState({ status: 'error' });
    }
  }, [api, memory.lastLessonId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <div className="settings-category" id="settings-phone">
      <section className="pn">
        <div className="ph">
          <span>Vibely Listen for Android</span>
        </div>
        <div className="pb phone-link">
          <div className="phone-link-code">
            {state.status === 'ready' ? (
              <QrCode value={state.code} label="Phone link code" />
            ) : (
              <div className="phone-link-placeholder mu sm" role="status">
                {state.status === 'error' ? 'The code could not be made.' : 'Making code…'}
              </div>
            )}
          </div>
          <div className="phone-link-steps">
            <p className="sm">
              Listen to lessons on your phone, with worked solutions and quiz answers read aloud.
              The phone works offline and keeps its own place in each lesson.
            </p>
            <ol className="sm">
              <li>Open Vibely Listen on your Android phone.</li>
              <li>
                Tap <strong>Link to PC</strong> and point the camera at this code.
              </li>
              <li>Your phone now shows which lessons you passed and where you are.</li>
            </ol>
            {state.status === 'ready' && (
              <p className="mu sm" role="status">
                This code carries {state.passed} of {state.total} lessons passed and your current
                lesson. Nothing else, and nothing goes over the internet.
              </p>
            )}
            {state.status === 'error' && (
              <p className="er sm" role="alert">
                Your progress could not be read. Try again.
              </p>
            )}
            <button type="button" className="bt" onClick={() => void refresh()}>
              Refresh code
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
