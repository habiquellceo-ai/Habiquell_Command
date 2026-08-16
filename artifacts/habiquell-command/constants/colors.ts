/**
 * Semantic design tokens for the mobile app.
 *
 * These tokens mirror the naming conventions used in web artifacts (index.css)
 * so that multi-artifact projects share a cohesive visual identity.
 *
 * Replace the placeholder values below with values that match the project's
 * brand. If a sibling web artifact exists, read its index.css and convert the
 * HSL values to hex so both artifacts use the same palette.
 *
 * To add dark mode, add a `dark` key with the same token names.
 * The useColors() hook will automatically pick it up.
 */

const colors = {
  light: {
    text: '#112033',
    tint: '#2B63F3',

    background: '#F4F6FA',
    foreground: '#112033',

    card: '#FFFFFF',
    cardForeground: '#112033',

    primary: '#2B63F3',
    primaryForeground: '#ffffff',

    secondary: '#E9EEF8',
    secondaryForeground: '#28405E',

    muted: '#E7EBF3',
    mutedForeground: '#6B7890',

    accent: '#E6B45F',
    accentForeground: '#5D3B12',

    destructive: '#D9485F',
    destructiveForeground: '#ffffff',

    border: '#DCE3EF',
    input: '#DCE3EF',
    success: '#2F9B75',
    warning: '#C88932',
    onPrimary: '#FFFFFF',
    panel: '#111D2D',
    panelForeground: '#F8FAFF',
    panelMuted: '#8E9CB0',
  },
  dark: {
    text: '#F7F9FD',
    tint: '#5C88FF',
    background: '#0B1220',
    foreground: '#F7F9FD',
    card: '#121E2F',
    cardForeground: '#F7F9FD',
    primary: '#5C88FF',
    primaryForeground: '#07101D',
    secondary: '#1B2A40',
    secondaryForeground: '#D8E3F4',
    muted: '#1C2A3D',
    mutedForeground: '#8E9CB0',
    accent: '#E9B866',
    accentForeground: '#1D160B',
    destructive: '#F06A7B',
    destructiveForeground: '#1C0910',
    border: '#22334A',
    input: '#2A3A51',
    success: '#48C493',
    warning: '#E7A64D',
    onPrimary: '#FFFFFF',
    panel: '#111D2D',
    panelForeground: '#F8FAFF',
    panelMuted: '#8E9CB0',
  },

  radius: 18,
};

export default colors;
