import { useState } from 'react';
import { endWeeklyTest } from './weekly-test-session.js';

/** Asks the app to open a week's test page; the panels that show the notice sit far below it. */
export const OPEN_WEEKLY_TEST_EVENT = 'vibely:open-weekly-test';

/** Shown in the Tutor and the Lab Guide while a weekly test is in progress. */
export const WeeklyTestNotice = ({ week, who }: { week: number; who: string }) => {
  const [asking, setAsking] = useState(false);
  return (
    <div className="tutor-test-blocked" role="status">
      <p>
        {asking
          ? 'End the test? Your answers are thrown away and you start again later.'
          : `${who} is off while your Week ${week} test is in progress.`}
      </p>
      <div className="r wr">
        {asking ? (
          <>
            <button className="bt sm er" type="button" onClick={endWeeklyTest}>
              Yes, end the test
            </button>
            <button className="bt sm" type="button" onClick={() => setAsking(false)}>
              Keep the test
            </button>
          </>
        ) : (
          <>
            <button
              className="bt sm pr"
              type="button"
              onClick={() =>
                window.dispatchEvent(new CustomEvent(OPEN_WEEKLY_TEST_EVENT, { detail: week }))
              }
            >
              Back to the test
            </button>
            <button className="bt sm" type="button" onClick={() => setAsking(true)}>
              End the test
            </button>
          </>
        )}
      </div>
    </div>
  );
};
