export const defaultTheme = {
  mode: 'light',
  light: { dominant: '#F7F5F2', secondary: '#243B53', accent: '#C4622D' },
  dark: { dominant: '#101614', secondary: '#1C2C28', accent: '#E0B15A' },
};

const HEX = /^#[0-9A-Fa-f]{6}$/;

function palette(value, label) {
  if (!value || !HEX.test(value.dominant) || !HEX.test(value.secondary) || !HEX.test(value.accent)) {
    throw new Error(`${label} colors must be 6-digit hex values.`);
  }
  return {
    dominant: value.dominant,
    secondary: value.secondary,
    accent: value.accent,
  };
}

export function normalizeTheme(input) {
  if (!input || (input.mode !== 'light' && input.mode !== 'dark')) {
    throw new Error('Choose light or dark mode.');
  }
  return {
    mode: input.mode,
    light: palette(input.light, 'Light'),
    dark: palette(input.dark, 'Dark'),
  };
}

export function themeFor(user) {
  return user.theme || defaultTheme;
}
