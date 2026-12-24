import { useState, type FormEvent } from 'react';
import type { PublicRubric, ScorerSubmitResponse } from '@learn-to-vibe-code/shared';
import {
  createScorerTestRequest,
  SCORER_TEST_RUBRIC,
  SCORER_TEST_SAMPLES,
  scorerPendingMessage,
  submitScorerTest,
  type ScorerTestApi,
} from './scorer-test.js';

type ScreenState =
  | { readonly status: 'idle' | 'submitting' }
  | { readonly status: 'error'; readonly message: string }
  | { readonly status: 'response'; readonly response: ScorerSubmitResponse };

export const ScorerResult = ({
  response,
  rubric = SCORER_TEST_RUBRIC,
}: {
  readonly response: ScorerSubmitResponse;
  readonly rubric?: PublicRubric;
}) => {
  if (response.status === 'pending') {
    return (
      <p className="scorer-feedback mu" role="status" aria-live="polite">
        {scorerPendingMessage(response.reason)}
      </p>
    );
  }

  const { score } = response;
  return (
    <section className="scorer-result" aria-label="Score result" aria-live="polite">
      <header className="scorer-result-heading">
        <div>
          <p className="mu sm">Scorer result</p>
          <p className="scorer-total">
            <strong>{score.overallScore}</strong>
            <span className="mu"> / 100</span>
          </p>
        </div>
        <span className={`tag ${score.verdict === 'pass' ? 'ok' : 'ac'}`}>
          {score.verdict === 'pass' ? 'Pass' : 'Needs revision'}
        </span>
      </header>

      <ul className="scorer-dimensions">
        {score.dimensions.map((dimension) => {
          const rubricDimension = rubric.dimensions.find(
            (entry) => entry.id === dimension.dimensionId,
          );
          return (
            <li key={dimension.dimensionId}>
              <div className="scorer-dimension-heading">
                <strong>{rubricDimension?.name ?? dimension.dimensionId}</strong>
                <span>{dimension.score} / 100</span>
              </div>
              <p className="mu sm scorer-evidence">
                <span className="b">Evidence:</span>{' '}
                {dimension.evidence || 'No verifiable excerpt returned.'}
              </p>
            </li>
          );
        })}
      </ul>

      {score.strengths.length > 0 && (
        <div className="scorer-feedback">
          <h3>Strengths</h3>
          <ul>
            {score.strengths.map((strength) => (
              <li key={strength}>{strength}</li>
            ))}
          </ul>
        </div>
      )}
      {score.gaps.length > 0 && (
        <div className="scorer-feedback">
          <h3>Gaps</h3>
          <ul>
            {score.gaps.map((gap) => (
              <li key={gap}>{gap}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="scorer-next-action">
        <span className="b">Next action:</span> {score.nextAction}
      </p>
    </section>
  );
};

export const ScorerScreen = ({ api }: { readonly api: ScorerTestApi }) => {
  const [sampleId, setSampleId] = useState<(typeof SCORER_TEST_SAMPLES)[number]['id']>('average');
  const [submission, setSubmission] = useState<string>(SCORER_TEST_SAMPLES[1].submission);
  const [state, setState] = useState<ScreenState>({ status: 'idle' });
  const busy = state.status === 'submitting';

  const selectSample = (id: string): void => {
    if (busy) return;
    const sample = SCORER_TEST_SAMPLES.find((entry) => entry.id === id);
    if (!sample) return;
    setSampleId(sample.id);
    setSubmission(sample.submission);
    setState({ status: 'idle' });
  };

  const scoreSample = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (busy || submission.trim().length === 0) return;

    setState({ status: 'submitting' });
    const result = await submitScorerTest(
      api,
      createScorerTestRequest(crypto.randomUUID(), submission),
    );
    setState(
      result.status === 'response'
        ? { status: 'response', response: result.response }
        : { status: 'error', message: result.message },
    );
  };

  return (
    <div className="scorer-screen">
      <header className="scorer-intro">
        <h2 className="h1">Scorer test submit</h2>
        <p className="mu">Use synthetic samples to check the Scorer connection and feedback.</p>
        <p className="scorer-lesson-title">Test lesson: Build a safe file path</p>
      </header>

      <section className="card scorer-rubric" aria-labelledby="scorer-rubric-title">
        <h3 id="scorer-rubric-title">Public rubric</h3>
        <ul>
          {SCORER_TEST_RUBRIC.dimensions.map((dimension) => (
            <li key={dimension.id}>
              <strong>{dimension.name}:</strong> {dimension.description}
            </li>
          ))}
        </ul>
      </section>

      <form className="card scorer-form" onSubmit={(event) => void scoreSample(event)}>
        <label htmlFor="scorer-sample">Synthetic sample</label>
        <select
          id="scorer-sample"
          className="in"
          value={sampleId}
          disabled={busy}
          onChange={(event) => selectSample(event.currentTarget.value)}
        >
          {SCORER_TEST_SAMPLES.map((sample) => (
            <option key={sample.id} value={sample.id}>
              {sample.label}
            </option>
          ))}
        </select>
        <label htmlFor="scorer-submission">Submission text</label>
        <textarea
          id="scorer-submission"
          className="in"
          rows={5}
          value={submission}
          disabled={busy}
          readOnly
        />
        <p className="mu sm">
          Only this submission, the public rubric, and test metadata go to the Scorer.
        </p>
        <button type="submit" className="bt pr" disabled={busy || submission.trim().length === 0}>
          {busy ? 'Scoring…' : 'Score sample'}
        </button>
      </form>

      {state.status === 'error' && (
        <p className="scorer-error" role="alert" aria-live="polite">
          {state.message}
        </p>
      )}
      {state.status === 'response' && <ScorerResult response={state.response} />}
    </div>
  );
};
