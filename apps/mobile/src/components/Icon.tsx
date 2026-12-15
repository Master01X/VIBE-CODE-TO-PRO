import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

export type IconName =
  | 'learn'
  | 'headphones'
  | 'download'
  | 'settings'
  | 'play'
  | 'pause'
  | 'previous'
  | 'next'
  | 'shuffle'
  | 'repeat'
  | 'back15'
  | 'forward30'
  | 'moon'
  | 'queue'
  | 'sliders'
  | 'search'
  | 'check'
  | 'close'
  | 'chevronDown'
  | 'chevronLeft'
  | 'chevronRight'
  | 'more'
  | 'link'
  | 'plus'
  | 'text'
  | 'sparkle'
  | 'wave';

/** Stroke icons (filled where a media control reads better filled). */
export const Icon = ({
  name,
  size = 22,
  color = colors.text,
  strokeWidth = 2,
}: {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) => {
  const stroke = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    fill: 'none',
  } as const;
  const fill = { fill: color } as const;
  const body = (() => {
    switch (name) {
      case 'learn':
        return (
          <>
            <Path d="M2 6.5 12 3l10 3.5-10 3.5z" {...stroke} />
            <Path d="M6 8.5V14c0 1.7 2.7 3 6 3s6-1.3 6-3V8.5" {...stroke} />
          </>
        );
      case 'headphones':
        return (
          <>
            <Path d="M3 18v-6a9 9 0 0 1 18 0v6" {...stroke} />
            <Path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z" {...stroke} />
          </>
        );
      case 'download':
        return (
          <Path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" {...stroke} />
        );
      case 'settings': // a gear with eight teeth
        return (
          <>
            <Circle cx="12" cy="12" r="3" {...stroke} />
            <Path
              d="M10.3 5L10.6 2.3L13.4 2.3L13.7 5L15.8 5.9L17.8 4.1L19.9 6.2L18.1 8.2L19 10.3L21.7 10.6L21.7 13.4L19 13.7L18.1 15.8L19.9 17.8L17.8 19.9L15.8 18.1L13.7 19L13.4 21.7L10.6 21.7L10.3 19L8.2 18.1L6.2 19.9L4.1 17.8L5.9 15.8L5 13.7L2.3 13.4L2.3 10.6L5 10.3L5.9 8.2L4.1 6.2L6.2 4.1L8.2 5.9z"
              {...stroke}
            />
          </>
        );
      case 'play':
        return <Path d="M8 5.5v13l11-6.5z" {...fill} />;
      case 'pause':
        return (
          <>
            <Rect x="6" y="5" width="4" height="14" rx="1" {...fill} />
            <Rect x="14" y="5" width="4" height="14" rx="1" {...fill} />
          </>
        );
      case 'previous':
        return <Path d="M6 5h2v14H6zM20 5.5v13L9.5 12z" {...fill} />;
      case 'next':
        return <Path d="M16 5h2v14h-2zM4 5.5v13L14.5 12z" {...fill} />;
      case 'shuffle':
        return <Path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" {...stroke} />;
      case 'repeat':
        return (
          <>
            <Path d="m17 2 4 4-4 4" {...stroke} />
            <Path d="M3 11v-1a4 4 0 0 1 4-4h14" {...stroke} />
            <Path d="m7 22-4-4 4-4" {...stroke} />
            <Path d="M21 13v1a4 4 0 0 1-4 4H3" {...stroke} />
          </>
        );
      case 'back15':
        return (
          <>
            <Path d="M3 12a9 9 0 1 0 3-6.7L3 8" {...stroke} />
            <Path d="M3 3v5h5" {...stroke} />
          </>
        );
      case 'forward30':
        return (
          <>
            <Path d="M21 12a9 9 0 1 1-3-6.7L21 8" {...stroke} />
            <Path d="M21 3v5h-5" {...stroke} />
          </>
        );
      case 'moon':
        return <Path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" {...stroke} />;
      case 'queue':
        return (
          <>
            <Path d="M4 6h16M4 12h10M4 18h10" {...stroke} />
            <Path d="m17 15 4 3-4 3z" {...fill} />
          </>
        );
      case 'sliders':
        return (
          <>
            <Path d="M4 7h10M18 7h2M4 17h4M12 17h8" {...stroke} />
            <Circle cx="16" cy="7" r="2" {...stroke} />
            <Circle cx="10" cy="17" r="2" {...stroke} />
          </>
        );
      case 'search':
        return (
          <>
            <Circle cx="11" cy="11" r="7" {...stroke} />
            <Path d="m20 20-3.5-3.5" {...stroke} />
          </>
        );
      case 'check':
        return <Path d="m5 12 5 5 9-10" {...stroke} />;
      case 'close':
        return <Path d="M6 6l12 12M18 6 6 18" {...stroke} />;
      case 'chevronDown':
        return <Path d="m6 9 6 6 6-6" {...stroke} />;
      case 'chevronLeft':
        return <Path d="m15 6-6 6 6 6" {...stroke} />;
      case 'chevronRight':
        return <Path d="m9 6 6 6-6 6" {...stroke} />;
      case 'more':
        return (
          <>
            <Circle cx="12" cy="5" r="1.8" {...fill} />
            <Circle cx="12" cy="12" r="1.8" {...fill} />
            <Circle cx="12" cy="19" r="1.8" {...fill} />
          </>
        );
      case 'link':
        return (
          <>
            <Path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" {...stroke} />
            <Path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" {...stroke} />
          </>
        );
      case 'plus':
        return <Path d="M12 5v14M5 12h14" {...stroke} />;
      case 'text':
        return <Path d="M4 6h16M4 12h10M4 18h13" {...stroke} />;
      case 'sparkle':
        return (
          <Path
            d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"
            {...stroke}
          />
        );
      case 'wave':
        return <Path d="M3 12h2M7 8v8M11 5v14M15 8v8M19 10v4M21 12h0" {...stroke} />;
    }
  })();
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {body}
    </Svg>
  );
};
