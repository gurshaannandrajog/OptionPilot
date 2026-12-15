import type { CSSProperties } from 'react';

export const themePresets = ['classic', 'royal-light', 'royal-dark', 'professional'] as const;
export const fontFamilies = ['jakarta', 'inter', 'editorial', 'system'] as const;
export const headingFonts = ['preset', ...fontFamilies] as const;
export const densities = ['compact', 'standard', 'comfortable'] as const;
export const motionOptions = ['system', 'on', 'off'] as const;
export const contrasts = ['standard', 'high'] as const;
export const colorRoles = ['accent', 'canvas', 'foreground', 'card', 'sidebar', 'topbar', 'chart'] as const;
export type ColorRole = typeof colorRoles[number];
type ColorOverrides = Partial<Record<ColorRole, string>>;
export type ColorMode = 'light' | 'dark';

export interface Appearance {
  mode: ColorMode | 'system';
  preset: typeof themePresets[number];
  colors: Record<ColorMode, ColorOverrides>;
  heading: typeof headingFonts[number];
  subheading: typeof fontFamilies[number];
  body: Exclude<typeof fontFamilies[number], 'editorial'>;
  scale: number;
  ui: number;
  content: number;
  chart: number;
  density: typeof densities[number];
  contrast: typeof contrasts[number];
  motion: typeof motionOptions[number];
  fullWidth: boolean;
}

export const defaultAppearance: Appearance = {
  mode: 'system', preset: 'classic', colors: { light: {}, dark: {} },
  heading: 'preset', subheading: 'jakarta', body: 'inter',
  scale: 100, ui: 14, content: 15, chart: 12, density: 'standard', contrast: 'standard', motion: 'system', fullWidth: true,
};

export const colorFormat = /^#[0-9a-f]{6}$/i;
const palettes = {
  classic: {
    light: { accent: '#234fa6', canvas: '#e2eafa', foreground: '#142140', card: '#ffffff', sidebar: '#ffffff', topbar: '#ffffff', chart: '#ffffff' },
    dark: { accent: '#7b9ff5', canvas: '#7b9ff5', foreground: '#142140', card: '#000000', sidebar: '#000000', topbar: '#000000', chart: '#000000' },
  },
  'royal-light': {
    light: { accent: '#765122', canvas: '#f3ebdf', foreground: '#302821', card: '#fffcf6', sidebar: '#f9f2e8', topbar: '#fffcf6', chart: '#fffdf8' },
    dark: { accent: '#e4bd86', canvas: '#211c18', foreground: '#f4e7d5', card: '#2a231e', sidebar: '#181512', topbar: '#181512', chart: '#211b18' },
  },
  'royal-dark': {
    light: { accent: '#735125', canvas: '#eee9e1', foreground: '#25211c', card: '#fbf8f1', sidebar: '#f7f1e6', topbar: '#fbf8f1', chart: '#fffdf7' },
    dark: { accent: '#e3c797', canvas: '#161513', foreground: '#f6efe3', card: '#201e1a', sidebar: '#10100f', topbar: '#10100f', chart: '#171613' },
  },
  professional: {
    light: { accent: '#22528b', canvas: '#ebeff4', foreground: '#182536', card: '#ffffff', sidebar: '#f6f8fa', topbar: '#ffffff', chart: '#ffffff' },
    dark: { accent: '#91bdfa', canvas: '#151c25', foreground: '#e9eef5', card: '#1d2631', sidebar: '#111820', topbar: '#111820', chart: '#181f29' },
  },
} satisfies Record<Appearance['preset'], Record<ColorMode, Record<ColorRole, string>>>;

const fonts: Record<typeof fontFamilies[number], string> = {
  jakarta: '"Plus Jakarta Sans Variable", var(--op-font-scripts)',
  inter: '"Inter Variable", var(--op-font-scripts)',
  editorial: '"Bodoni Moda Variable", var(--op-font-scripts), serif',
  system: 'var(--op-font-scripts)',
};

function luminance(color: string) {
  const [r, g, b] = [1, 3, 5].map(offset => {
    const channel = Number.parseInt(color.slice(offset, offset + 2), 16) / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  });
  return .2126 * r + .7152 * g + .0722 * b;
}

export function contrastRatio(a: string, b: string) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}

export function readableForeground(background: string, preferred: string, target = 4.5) {
  if (contrastRatio(background, preferred) >= target) return preferred;
  return contrastRatio(background, '#000000') >= contrastRatio(background, '#ffffff') ? '#000000' : '#ffffff';
}

export const paletteFor = (appearance: Appearance, mode: ColorMode) =>
  ({ ...palettes[appearance.preset][mode], ...appearance.colors[mode] });

export const colorMode = (appearance: Appearance, darkSystem: boolean): ColorMode =>
  appearance.mode === 'system' ? darkSystem ? 'dark' : 'light' : appearance.mode;

export function themeStyle(appearance: Appearance, mode: ColorMode): CSSProperties {
  const heading = appearance.heading === 'preset'
    ? appearance.preset.startsWith('royal-') ? 'editorial' : 'jakarta'
    : appearance.heading;
  const style: Record<string, number | string> = {
    '--op-font-heading': fonts[heading],
    '--op-font-subheading': fonts[appearance.subheading],
    '--op-font-body': fonts[appearance.body],
    '--op-font-scale': appearance.scale / 100,
    '--op-ui-base': appearance.ui + 'px',
    '--op-content-base': appearance.content + 'px',
    '--op-chart-base': appearance.chart + 'px',
  };
  if (appearance.preset === 'classic' && !Object.keys(appearance.colors[mode]).length && appearance.contrast === 'standard') return style;
  const palette = paletteFor(appearance, mode);
  const target = appearance.contrast === 'high' ? 7 : 4.5;
  const cardText = readableForeground(palette.card, palette.foreground, target);
  return {
    ...style,
    '--op-canvas': palette.canvas,
    '--op-canvas-text': readableForeground(palette.canvas, palette.foreground, target),
    '--op-surface': palette.card,
    '--op-text': cardText,
    '--op-sidebar-surface': palette.sidebar,
    '--op-sidebar-text': readableForeground(palette.sidebar, palette.foreground, target),
    '--op-topbar-surface': palette.topbar,
    '--op-topbar-text': readableForeground(palette.topbar, palette.foreground, target),
    '--op-chart-surface': palette.chart,
    '--op-chart-text': readableForeground(palette.chart, palette.foreground, target),
    '--op-accent': readableForeground(palette.card, palette.accent),
    '--op-side-accent': readableForeground(palette.card, palette.accent),
    '--op-control': palette.card,
    '--op-selected': palette.card,
    '--op-selected-line': readableForeground(palette.card, palette.accent, 3),
    '--op-separator': readableForeground(palette.canvas, palette.accent, 3),
    '--op-chart-grid': 'color-mix(in srgb, ' + cardText + (appearance.contrast === 'high' ? ' 32%, ' : ' 18%, ') + palette.card + ')',
    '--op-positive': readableForeground(palette.card, mode === 'dark' ? '#45d6a8' : '#087557'),
    '--op-negative': readableForeground(palette.card, mode === 'dark' ? '#ff858c' : '#ac1721'),
  } as CSSProperties;
}
