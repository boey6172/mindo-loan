import type { Palette, Theme } from '../types';

export const defaultTheme: Theme = {
  mode: 'light',
  light: { dominant: '#F7F5F2', secondary: '#243B53', accent: '#C4622D' },
  dark: { dominant: '#101614', secondary: '#1C2C28', accent: '#E0B15A' },
};

export function contrastColor(hex: string) {
  const red = Number.parseInt(hex.slice(1, 3), 16) / 255;
  const green = Number.parseInt(hex.slice(3, 5), 16) / 255;
  const blue = Number.parseInt(hex.slice(5, 7), 16) / 255;
  const channel = (value: number) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
  return luminance > 0.4 ? '#1A1A1A' : '#F7F5F2';
}

export function applyTheme(theme: Theme) {
  const palette = theme[theme.mode];
  const root = document.documentElement;
  const pairs: Array<[string, string]> = [
    ['--dominant', palette.dominant],
    ['--secondary', palette.secondary],
    ['--accent', palette.accent],
    ['--on-dominant', contrastColor(palette.dominant)],
    ['--on-secondary', contrastColor(palette.secondary)],
    ['--on-accent', contrastColor(palette.accent)],
  ];
  for (const [name, value] of pairs) root.style.setProperty(name, value);
  root.dataset.mode = theme.mode;
}

export function paletteOf(theme: Theme): Palette {
  return theme[theme.mode];
}
