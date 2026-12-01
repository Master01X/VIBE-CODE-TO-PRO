import { PASS_MARK } from '@learn-to-vibe-code/shared';
import type { HomeLessonScore, HomeWeekProgress } from './home-dashboard.js';

const weekLabel = (week: HomeWeekProgress): string =>
  `Week ${week.week}: ${week.requiredPassed} required passed, ${week.requiredRemaining} required remaining, ${week.optionalPassed} optional passed, ${week.optionalRemaining} optional remaining`;

export const WeekProgressChart = ({ weeks }: { weeks: readonly HomeWeekProgress[] }) => {
  const width = 640;
  const height = 190;
  const baseline = 148;
  const plotHeight = 112;
  const left = 28;
  const right = 12;
  const slot = (width - left - right) / Math.max(weeks.length, 1);
  const barWidth = Math.min(24, slot * 0.6);
  const maxLessons = Math.max(
    1,
    ...weeks.map(
      (week) =>
        week.requiredPassed + week.requiredRemaining + week.optionalPassed + week.optionalRemaining,
    ),
  );
  const summaries = weeks.map(weekLabel);

  return (
    <div className="home-chart">
      <svg
        className="home-week-chart-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={
          weeks.length === 0
            ? 'No weekly lesson data is available.'
            : `Progress by week. ${summaries.join('. ')}.`
        }
      >
        <title>Passed and remaining lessons by week</title>
        <defs>
          <pattern
            id="home-optional-remaining"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="6" height="6" fill="var(--p1)" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--tu)" strokeWidth="2" />
          </pattern>
        </defs>
        <line
          x1={left}
          y1={baseline}
          x2={width - right}
          y2={baseline}
          stroke="var(--ln)"
          strokeWidth="1"
        />
        {weeks.map((week, index) => {
          const x = left + index * slot + (slot - barWidth) / 2;
          let y = baseline;
          const segments = [
            { count: week.requiredPassed, fill: 'var(--ac)' },
            { count: week.optionalPassed, fill: 'var(--tu)' },
            { count: week.requiredRemaining, fill: 'var(--ln)' },
            { count: week.optionalRemaining, fill: 'url(#home-optional-remaining)' },
          ];
          const bars = segments.flatMap((segment, segmentIndex) => {
            if (segment.count === 0) return [];
            const segmentHeight = (segment.count / maxLessons) * plotHeight;
            y -= segmentHeight;
            return [
              <rect
                key={`${week.week}-${segmentIndex}`}
                className="home-week-bar"
                x={x}
                y={y}
                width={barWidth}
                height={segmentHeight}
                fill={segment.fill}
                rx="2"
              >
                <title>{weekLabel(week)}</title>
              </rect>,
            ];
          });
          return (
            <g key={week.week}>
              {bars}
              <text
                x={x + barWidth / 2}
                y={baseline + 18}
                textAnchor="middle"
                className="home-chart-axis"
              >
                {week.week}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="home-chart-legend" aria-hidden="true">
        <span>
          <i className="home-legend-required-passed" />
          Required passed
        </span>
        <span>
          <i className="home-legend-required-remaining" />
          Required remaining
        </span>
        <span>
          <i className="home-legend-optional-passed" />
          Optional passed
        </span>
        <span>
          <i className="home-legend-optional-remaining" />
          Optional remaining
        </span>
      </div>
      <table className="sr-only">
        <caption>Lesson progress by week</caption>
        <thead>
          <tr>
            <th scope="col">Week</th>
            <th scope="col">Required passed</th>
            <th scope="col">Required remaining</th>
            <th scope="col">Optional passed</th>
            <th scope="col">Optional remaining</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week.week}>
              <th scope="row">{week.week}</th>
              <td>{week.requiredPassed}</td>
              <td>{week.requiredRemaining}</td>
              <td>{week.optionalPassed}</td>
              <td>{week.optionalRemaining}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const LessonScoresChart = ({ scores }: { scores: readonly HomeLessonScore[] }) => {
  const width = 640;
  const height = 220;
  const left = 34;
  const right = 14;
  const top = 14;
  const bottom = 38;
  const plotHeight = height - top - bottom;
  const plotWidth = width - left - right;
  const xFor = (index: number): number =>
    scores.length < 2 ? left + plotWidth / 2 : left + (index / (scores.length - 1)) * plotWidth;
  const yFor = (score: number): number => top + ((100 - score) / 100) * plotHeight;
  const points = scores.map((score, index) => `${xFor(index)},${yFor(score.score)}`).join(' ');
  const summary =
    scores.length === 0
      ? 'No passed lesson scores yet.'
      : scores
          .map(
            (score) =>
              `Week ${score.week} Day ${score.day}, ${score.title}: ${score.score} out of 100`,
          )
          .join('. ');

  return (
    <div className="home-chart">
      <svg
        className="home-score-chart-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Best score by passed lesson in course order. Pass mark ${PASS_MARK}. ${summary}`}
      >
        <title>Best score by passed lesson</title>
        {[0, PASS_MARK, 100].map((score) => (
          <g key={score}>
            <line
              x1={left}
              y1={yFor(score)}
              x2={width - right}
              y2={yFor(score)}
              stroke={score === PASS_MARK ? 'var(--ac)' : 'var(--ln)'}
              strokeDasharray={score === PASS_MARK ? '5 4' : undefined}
              strokeWidth="1"
            />
            <text x={left - 7} y={yFor(score) + 4} textAnchor="end" className="home-chart-axis">
              {score}
            </text>
          </g>
        ))}
        {scores.length > 1 && (
          <polyline
            points={points}
            fill="none"
            stroke="var(--ac)"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}
        {scores.map((score, index) => (
          <circle
            key={score.lessonId}
            className="home-score-point"
            cx={xFor(index)}
            cy={yFor(score.score)}
            r="4"
            fill="var(--ac)"
            stroke="var(--bg)"
            strokeWidth="1.5"
          >
            <title>
              {`Week ${score.week} Day ${score.day}: ${score.title}, best score ${score.score} out of 100`}
            </title>
          </circle>
        ))}
        <text x={left + 6} y={yFor(PASS_MARK) - 7} className="home-chart-pass-label">
          Pass mark {PASS_MARK}
        </text>
        <text x={left} y={height - 10} className="home-chart-axis">
          Earlier
        </text>
        <text x={width - right} y={height - 10} textAnchor="end" className="home-chart-axis">
          Later lessons
        </text>
      </svg>
      {scores.length === 0 ? (
        <p className="mu sm">Your first passing score will appear here.</p>
      ) : (
        <table className="sr-only">
          <caption>Best scores for passed lessons in course order</caption>
          <thead>
            <tr>
              <th scope="col">Lesson</th>
              <th scope="col">Week</th>
              <th scope="col">Day</th>
              <th scope="col">Best score</th>
            </tr>
          </thead>
          <tbody>
            {scores.map((score) => (
              <tr key={score.lessonId}>
                <th scope="row">{score.title}</th>
                <td>{score.week}</td>
                <td>{score.day}</td>
                <td>{score.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export const CourseProgressRing = ({
  passed,
  total,
  percent,
}: {
  passed: number;
  total: number;
  percent: number;
}) => {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percent / 100);

  return (
    <div className="home-progress-ring">
      <svg
        viewBox="0 0 120 120"
        role="img"
        aria-label={`Required course progress: ${passed} of ${total} lessons passed, ${percent} percent.`}
      >
        <title>{`${passed} of ${total} required lessons passed`}</title>
        <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--ln)" strokeWidth="10" />
        <circle
          className="home-progress-ring-fill"
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="var(--ac)"
          strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 60 60)"
        />
        <text x="60" y="58" textAnchor="middle" className="home-progress-ring-value">
          {percent}%
        </text>
        <text x="60" y="76" textAnchor="middle" className="home-progress-ring-caption">
          required
        </text>
      </svg>
      <p className="sr-only">
        {passed} of {total} required lessons passed. {percent} percent complete.
      </p>
    </div>
  );
};
