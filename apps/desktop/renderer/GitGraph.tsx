import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { shortId, type GitState } from './git-sim.js';

const COLUMN = 92;
const ROW = 62;
/** Branch names sit in their own column on the left; commits start after it. */
const LABELS = 132;
const LEFT = LABELS + 56;
const TOP = 64;
const LANE_COLORS = ['var(--tu)', 'var(--ac)', 'var(--ok)', '#c792ea', '#ff8a8a', '#7fd4d4'];

const short = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

/**
 * The live commit graph: one dot per commit in the order they were made, one row per branch,
 * lines to each parent (two for a merge), branch labels on their tips and HEAD marked. A dashed
 * dot after HEAD shows uncommitted work.
 */
export const GitGraph = ({
  state,
  dirty,
  reserveRight = 0,
  frameRef,
}: {
  state: GitState;
  dirty: boolean;
  /** Room kept free on the right, under a card docked over the graph. */
  reserveRight?: number;
  /** The graph's frame, for docking a floating card inside it. */
  frameRef?: RefObject<HTMLDivElement | null>;
}) => {
  const ownRef = useRef<HTMLDivElement>(null);
  const scrollRef = frameRef ?? ownRef;
  const layout = useMemo(() => {
    const lanes: string[] = ['main'];
    for (const commit of state.commits)
      if (!lanes.includes(commit.branch)) lanes.push(commit.branch);
    for (const branch of Object.keys(state.branches))
      if (!lanes.includes(branch)) lanes.push(branch);
    const position = new Map(
      state.commits.map((commit, index) => [
        commit.id,
        {
          x: LEFT + index * COLUMN,
          y: TOP + lanes.indexOf(commit.branch) * ROW,
          lane: lanes.indexOf(commit.branch),
        },
      ]),
    );
    return { lanes, position };
  }, [state.commits, state.branches]);

  const headTip = state.branches[state.head];
  const headPosition = headTip ? layout.position.get(headTip) : undefined;
  const headLane = layout.lanes.indexOf(state.head);
  const dirtyPosition =
    dirty && state.initialized
      ? {
          x: (headPosition?.x ?? LEFT - COLUMN) + COLUMN,
          // Beside the commit HEAD points at, on its row (after a fast-forward that is not
          // the branch's own lane), clear of the branch labels stacked above the commits.
          y: headPosition?.y ?? TOP + Math.max(headLane, 0) * ROW,
        }
      : undefined;
  const width =
    LEFT + Math.max(state.commits.length + (dirtyPosition ? 1 : 0), 1) * COLUMN + 40 + reserveRight;
  const height = TOP + layout.lanes.length * ROW;

  // Follow the newest commit.
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (scroller) scroller.scrollLeft = scroller.scrollWidth;
  }, [state.commits.length, dirty]);

  if (!state.initialized)
    return (
      <div className="git-graph empty" ref={scrollRef}>
        <p className="mu">No repository yet. Run git init to start tracking history.</p>
      </div>
    );

  const tips = new Map<string, string[]>();
  for (const [branch, id] of Object.entries(state.branches))
    tips.set(id, [...(tips.get(id) ?? []), branch]);
  // Where the server's branches were at the last fetch, pull or push.
  for (const [branch, id] of Object.entries(state.tracking ?? {}))
    if (layout.position.has(id)) tips.set(id, [...(tips.get(id) ?? []), `origin/${branch}`]);

  return (
    <div
      className="git-graph"
      ref={scrollRef}
      role="img"
      aria-label={`Commit graph: ${state.commits.length} commits on ${Object.keys(state.branches).length || 1} branch(es); HEAD is ${state.head}`}
    >
      {state.commits.length === 0 && !dirtyPosition && (
        <p className="git-graph-note mu">No commits yet. Your first commit will appear here.</p>
      )}
      <svg width={width} height={height} aria-hidden="true">
        {layout.lanes.map((lane, index) => (
          <g key={lane}>
            <line
              className="git-lane-line"
              x1={LABELS}
              x2={width}
              y1={TOP + index * ROW}
              y2={TOP + index * ROW}
            />
            <text className="git-lane-label" x={12} y={TOP + index * ROW + 4}>
              {short(lane, 17)}
            </text>
          </g>
        ))}
        {state.commits.flatMap((commit) =>
          commit.parents.map((parentId) => {
            const from = layout.position.get(parentId);
            const to = layout.position.get(commit.id)!;
            if (!from) return null;
            const color =
              LANE_COLORS[
                (commit.parents[0] === parentId ? to.lane : from.lane) % LANE_COLORS.length
              ];
            const d =
              from.y === to.y
                ? `M${from.x} ${from.y} L${to.x} ${to.y}`
                : `M${from.x} ${from.y} C${from.x + COLUMN * 0.55} ${from.y} ${to.x - COLUMN * 0.55} ${to.y} ${to.x} ${to.y}`;
            return (
              <path
                key={`${parentId}-${commit.id}`}
                d={d}
                className="git-edge"
                style={{ stroke: color }}
              />
            );
          }),
        )}
        {dirtyPosition && (
          <g>
            {headPosition && (
              <path
                d={`M${headPosition.x} ${headPosition.y} L${dirtyPosition.x} ${dirtyPosition.y}`}
                className="git-edge dashed"
              />
            )}
            <circle cx={dirtyPosition.x} cy={dirtyPosition.y} r={7} className="git-node dirty" />
            <text
              x={dirtyPosition.x}
              y={dirtyPosition.y + 24}
              className="git-node-id"
              textAnchor="middle"
            >
              not committed
            </text>
          </g>
        )}
        {state.commits.map((commit) => {
          const { x, y, lane } = layout.position.get(commit.id)!;
          const color = LANE_COLORS[lane % LANE_COLORS.length];
          const isHead = commit.id === headTip;
          const labels = tips.get(commit.id) ?? [];
          return (
            <g key={commit.id}>
              <title>{`${shortId(commit.id)} ${commit.message}`}</title>
              <circle
                cx={x}
                cy={y}
                r={isHead ? 8 : 7}
                className={`git-node${isHead ? ' head' : ''}${commit.reverts ? ' revert' : ''}`}
                style={{ stroke: color, fill: isHead ? color : undefined }}
              />
              <text x={x} y={y + 22} className="git-node-id" textAnchor="middle">
                {shortId(commit.id)}
              </text>
              <text x={x} y={y + 35} className="git-node-message" textAnchor="middle">
                {short(commit.message, 15)}
              </text>
              {labels
                .sort((a, b) => (a === state.head ? -1 : b === state.head ? 1 : a.localeCompare(b)))
                .map((branch, index) => {
                  const label = branch === state.head ? `HEAD → ${branch}` : branch;
                  const labelWidth = label.length * 6.4 + 12;
                  return (
                    <g
                      key={branch}
                      transform={`translate(${x - labelWidth / 2} ${y - 30 - index * 18})`}
                    >
                      <rect
                        width={labelWidth}
                        height={16}
                        rx={8}
                        className={`git-tag${branch === state.head ? ' head' : ''}${branch.startsWith('origin/') ? ' remote' : ''}`}
                      />
                      <text
                        x={labelWidth / 2}
                        y={11.5}
                        textAnchor="middle"
                        className="git-tag-text"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
