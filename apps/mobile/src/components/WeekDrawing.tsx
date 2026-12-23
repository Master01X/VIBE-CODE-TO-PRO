import type { ReactNode } from 'react';
import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

/**
 * One drawing per week in a 100×100 box. Solid shapes in two tones, with details cut out in the
 * cover's own ground colour, so a drawing still reads at the 30 dp of a list row.
 */
export const WeekDrawing = ({
  week,
  ink,
  ground,
}: {
  week: number;
  ink: string;
  ground: string;
}): ReactNode => {
  const solid = { fill: ink } as const;
  const soft = { fill: ink, fillOpacity: 0.34 } as const;
  const hole = { fill: ground } as const;
  const round = { strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  const line = { ...round, stroke: ink, strokeWidth: 7 } as const;
  const softLine = { ...line, strokeOpacity: 0.34 } as const;
  const cut = { ...round, stroke: ground, strokeWidth: 5 } as const;

  switch (week) {
    case 1: // a bulb with a spark: how AI thinks, and how you do
      return (
        <G>
          <Path
            d="M50 8a31 31 0 0 0-18 56c4 3 6 7 6 12h24c0-5 2-9 6-12A31 31 0 0 0 50 8z"
            {...soft}
          />
          <Path d="M50 20l5.5 13.5L69 39l-13.5 5.5L50 58l-5.5-13.5L31 39l13.5-5.5z" {...solid} />
          <Rect x="37" y="79" width="26" height="6" rx="3" {...solid} />
          <Rect x="42" y="88" width="16" height="6" rx="3" {...solid} />
        </G>
      );
    case 2: // a signed page: your manifesto
      return (
        <G>
          <Path d="M24 10h36l18 18v54a8 8 0 0 1-8 8H24a8 8 0 0 1-8-8V18a8 8 0 0 1 8-8z" {...soft} />
          <Path d="M60 10l18 18H66a6 6 0 0 1-6-6z" {...solid} />
          <Path d="M28 38h36M28 52h24" {...line} strokeWidth={6} />
          <Path d="M82 48l10 10-30 30-14 4 4-14z" {...solid} stroke={ground} strokeWidth={4} />
        </G>
      );
    case 3: // a globe: how the web works
      return (
        <G>
          <Circle cx="50" cy="50" r="40" {...soft} />
          <Ellipse cx="50" cy="50" rx="18" ry="40" {...solid} />
          <Path d="M12 37h76M12 63h76" {...cut} />
          <Path d="M50 10v80" {...cut} />
        </G>
      );
    case 4: // code in an editor: reading a project and its building blocks
      return (
        <G>
          <Rect x="8" y="14" width="84" height="72" rx="10" {...soft} />
          <Path d="M18 14h64a10 10 0 0 1 10 10v8H8v-8a10 10 0 0 1 10-10z" {...solid} />
          <Circle cx="20" cy="23" r="3.5" {...hole} />
          <Circle cx="31" cy="23" r="3.5" {...hole} />
          <Path d="M34 46L22 59l12 13M66 46l12 13-12 13M55 44L45 74" {...line} strokeWidth={6} />
        </G>
      );
    case 5: // branches that meet again: Git
      return (
        <G>
          <Path d="M28 24v52" {...softLine} strokeWidth={9} />
          <Path d="M72 40c0 22-44 12-44 36" {...line} strokeWidth={8} />
          <Circle cx="28" cy="20" r="13" {...solid} />
          <Circle cx="28" cy="80" r="13" {...solid} />
          <Circle cx="72" cy="32" r="13" {...solid} />
          <Circle cx="28" cy="20" r="5" {...hole} />
          <Circle cx="28" cy="80" r="5" {...hole} />
          <Circle cx="72" cy="32" r="5" {...hole} />
        </G>
      );
    case 6: // a folder of pages: a small multi-file site
      return (
        <G>
          <Path d="M8 24a8 8 0 0 1 8-8h20l10 10h38a8 8 0 0 1 8 8v40H8z" {...soft} />
          <Rect x="26" y="32" width="48" height="34" rx="4" {...solid} />
          <Path d="M35 42h30" {...cut} strokeWidth={4} />
          <Path
            d="M8 52h84v26a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8z"
            {...solid}
            stroke={ground}
            strokeWidth={4}
          />
        </G>
      );
    case 7: // a checked list: from idea to spec
      return (
        <G>
          <Rect x="16" y="16" width="68" height="76" rx="10" {...soft} />
          <Rect x="34" y="7" width="32" height="18" rx="7" {...solid} />
          <Path d="M28 44l6 6 10-12M28 69l6 6 10-12" {...line} strokeWidth={6} />
          <Path d="M56 45h16M56 70h16" {...line} strokeWidth={6} />
        </G>
      );
    case 8: // boxes on a screen and a pencil: wireframes
      return (
        <G>
          <Rect x="8" y="12" width="76" height="66" rx="9" {...soft} />
          <Rect x="18" y="22" width="56" height="12" rx="3" {...solid} />
          <Rect x="18" y="42" width="24" height="26" rx="3" {...solid} />
          <Path d="M81 42l12 12-31 31-16 4 4-16z" {...solid} stroke={ground} strokeWidth={4} />
          <Path d="M73 50l12 12" {...cut} strokeWidth={4} />
        </G>
      );
    case 9: // two speech bubbles: interview the AI
      return (
        <G>
          <Path
            d="M40 36h44a9 9 0 0 1 9 9v26a9 9 0 0 1-9 9h-2v13L67 80H49a9 9 0 0 1-9-9z"
            {...soft}
          />
          <Path
            d="M16 10h48a9 9 0 0 1 9 9v30a9 9 0 0 1-9 9H36L20 73V58h-4a9 9 0 0 1-9-9V19a9 9 0 0 1 9-9z"
            {...solid}
          />
          <Path d="M40 17l4.5 12.5L57 34l-12.5 4.5L40 51l-4.5-12.5L23 34l12.5-4.5z" {...hole} />
        </G>
      );
    case 10: // books on a shelf: your prompt library
      return (
        <G>
          <Rect x="12" y="16" width="20" height="64" rx="4" {...solid} />
          <Rect x="36" y="26" width="18" height="54" rx="4" {...soft} />
          <Path d="M61 24l17-5 16 57-17 5z" {...solid} />
          <Path d="M12 30h20M12 66h20" {...cut} strokeWidth={4} />
          <Path d="M66 37l15-4" {...cut} strokeWidth={4} />
          <Rect x="6" y="84" width="88" height="7" rx="3.5" {...soft} />
        </G>
      );
    case 11: // a loop around a play mark: build, run, check, again
      return (
        <G>
          <Path d="M16 50a34 34 0 0 1 58-24" {...line} strokeWidth={9} />
          <Path d="M84 50a34 34 0 0 1-58 24" {...softLine} strokeWidth={9} />
          <Path d="M84 12v26H58z" {...solid} />
          <Path d="M16 88V62h26z" {...solid} />
          <Path d="M43 37v26l21-13z" {...solid} />
        </G>
      );
    case 12: // a computer and a phone: screens built from parts
      return (
        <G>
          <Rect x="6" y="14" width="76" height="54" rx="8" {...soft} />
          <Rect x="16" y="24" width="24" height="16" rx="3" {...solid} />
          <Rect x="16" y="46" width="24" height="12" rx="3" {...solid} />
          <Path d="M36 70h18v12h10v7H26v-7h10z" {...soft} />
          <Rect
            x="54"
            y="32"
            width="38"
            height="60"
            rx="8"
            {...solid}
            stroke={ground}
            strokeWidth={4}
          />
          <Rect x="63" y="43" width="20" height="14" rx="2" {...hole} />
          <Path d="M65 67h16M65 78h9" {...cut} strokeWidth={4} />
        </G>
      );
    case 13: // a database: tables, sign-in and storage
      return (
        <G>
          <Path d="M14 22v56c0 8 16 14 36 14s36-6 36-14V22z" {...soft} />
          <Ellipse cx="50" cy="22" rx="36" ry="14" {...solid} />
          <Path d="M14 40c0 8 16 14 36 14s36-6 36-14v11c0 8-16 14-36 14s-36-6-36-14z" {...solid} />
          <Circle cx="27" cy="77" r="4" {...solid} />
        </G>
      );
    case 14: // a plug: other services joined to your app
      return (
        <G>
          <Rect x="30" y="6" width="10" height="28" rx="5" {...soft} />
          <Rect x="60" y="6" width="10" height="28" rx="5" {...soft} />
          <Path d="M20 30h60a4 4 0 0 1 4 4v8a34 34 0 0 1-68 0v-8a4 4 0 0 1 4-4z" {...solid} />
          <Path d="M54 38L42 54h16L46 68" {...cut} />
          <Path d="M50 76v18" {...softLine} strokeWidth={9} />
        </G>
      );
    case 15: // a shield with a keyhole: secrets stay secret
      return (
        <G>
          <Path d="M50 6l36 13v27c0 23-15 39-36 48C29 85 14 69 14 46V19z" {...soft} />
          <Path d="M50 6v88C29 85 14 69 14 46V19z" {...solid} fillOpacity={0.45} />
          <Circle cx="50" cy="42" r="13" {...solid} />
          <Path d="M44 48h12l5 22H39z" {...solid} />
        </G>
      );
    case 16: // a closed padlock with a tick: your security checklist
      return (
        <G>
          <Path d="M30 46V31a20 20 0 0 1 40 0v15" {...softLine} strokeWidth={10} />
          <Rect x="14" y="42" width="72" height="50" rx="11" {...solid} />
          <Path d="M35 67l11 11 20-22" {...cut} strokeWidth={7} />
        </G>
      );
    case 17: // a knot with one end pulled free: tangles
      return (
        <G>
          <Path
            d="M8 66c18 14 48 4 52-20 3-19-22-26-30-10-9 19 14 38 34 30 18-7 20-34 4-40-12-4-22 4-26 14"
            {...softLine}
            strokeWidth={9}
          />
          <Path d="M8 84h72" {...line} strokeWidth={9} />
          <Path d="M74 70l20 14-20 14z" {...solid} />
        </G>
      );
    case 18: // a spanner over a page: repair a project
      return (
        <G>
          <Rect x="10" y="10" width="58" height="76" rx="9" {...soft} />
          <Path d="M22 28h32M22 42h18" {...line} strokeWidth={6} />
          <Path
            d="M91 41a20 20 0 0 1-26 25L46 88a9 9 0 0 1-13-13l22-19a20 20 0 0 1 25-26L69 41l2 10 10 2z"
            {...solid}
            stroke={ground}
            strokeWidth={4}
          />
        </G>
      );
    case 19: // a cloud with an arrow going up: hosting
      return (
        <G>
          <Path d="M26 74a20 20 0 0 1-2-40 28 28 0 0 1 53-3 22 22 0 0 1-1 43z" {...soft} />
          <Path d="M50 90V50" {...line} strokeWidth={10} />
          <Path
            d="M30 58l20-22 20 22z"
            {...solid}
            stroke={ink}
            strokeWidth={5}
            strokeLinejoin="round"
          />
        </G>
      );
    case 20: // a rocket: launch
      return (
        <G>
          <Path d="M32 48L14 66v14l20-6zM68 48l18 18v14l-20-6z" {...soft} />
          <Path d="M50 4c17 13 24 33 19 68H31C26 37 33 17 50 4z" {...solid} />
          <Circle cx="50" cy="38" r="9" {...hole} />
          <Path d="M40 78h20L50 97z" {...soft} />
        </G>
      );
    case 21: // a robot: agents that work with guardrails
      return (
        <G>
          <Path d="M50 14v14" {...line} />
          <Circle cx="50" cy="11" r="7" {...solid} />
          <Rect x="4" y="46" width="14" height="24" rx="6" {...soft} />
          <Rect x="82" y="46" width="14" height="24" rx="6" {...soft} />
          <Rect x="15" y="26" width="70" height="62" rx="15" {...solid} />
          <Circle cx="36" cy="50" r="7.5" {...hole} />
          <Circle cx="64" cy="50" r="7.5" {...hole} />
          <Path d="M37 71h26" {...cut} strokeWidth={6} />
        </G>
      );
    default: // a flag on the summit: the capstone
      return (
        <G>
          <Path d="M42 90l28-42 26 42z" {...soft} />
          <Path d="M4 90l40-50 34 50z" {...solid} />
          <Path d="M44 42V8" {...line} strokeWidth={6} />
          <Path d="M44 6h32l-9 11 9 11H44z" {...solid} />
          <Path d="M32 58l8 7 6-7 8 8" {...cut} strokeWidth={4} />
        </G>
      );
  }
};
