/** Vibely colours (same tokens as the desktop app) and type. */
export const colors = {
  bg: '#0f1115',
  bg2: '#0b0d10',
  panel: '#161a20',
  panel2: '#1e242c',
  line: '#2a313c',
  lineSoft: '#222831',
  text: '#e7eaee',
  muted: '#9aa4b2',
  faint: '#5d6876',
  accent: '#f2b544',
  accentInk: '#17130a',
  accentSoft: '#2a2210',
  accentLine: '#5b4719',
  blue: '#7db7ff',
  blueSoft: '#0f1a2a',
  blueLine: '#23476e',
  green: '#5fd38d',
  greenSoft: '#12271b',
  greenLine: '#1f4a32',
  red: '#ff8a8a',
} as const;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  heavy: 'Inter_800ExtraBold',
  mono: 'JetBrainsMono_600SemiBold',
} as const;

export const radius = { sm: 10, md: 14, lg: 18, xl: 26 } as const;
