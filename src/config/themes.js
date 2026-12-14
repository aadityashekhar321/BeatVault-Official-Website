/**
 * Shared Obsidian Sonic Studio accent palette calibrated for WCAG AA contrast
 * in both Dark Obsidian and Light Studio modes.
 */

export const ACCENT_THEMES = {
  sonic: {
    name: 'Sonic Green',
    cover: './assets/images/cover-sonic.svg',
    accentDark: '#68DCA6',
    accentLight: '#006A47',
    ringClasses: ['ring-light-primary', 'dark:ring-dark-primary'],
  },
  cyan: {
    name: 'Cyber Cyan',
    cover: './assets/images/cover-cyan.svg',
    accentDark: '#93CCFF',
    accentLight: '#006194',
    ringClasses: ['ring-light-tertiary', 'dark:ring-dark-tertiary'],
  },
  violet: {
    name: 'Velvet Violet',
    cover: './assets/images/cover-violet.svg',
    accentDark: '#CCBEFF',
    accentLight: '#63539B',
    ringClasses: ['ring-light-secondary', 'dark:ring-dark-secondary'],
  },
  amber: {
    name: 'Sunset Amber',
    cover: './assets/images/cover-amber.svg',
    accentDark: '#F59E0B',
    accentLight: '#B45309',
    ringClasses: ['ring-light-amber', 'dark:ring-dark-amber'],
  },
};

export const ALL_RING_CLASSES = [
  'ring-light-primary',
  'dark:ring-dark-primary',
  'ring-light-tertiary',
  'dark:ring-dark-tertiary',
  'ring-light-secondary',
  'dark:ring-dark-secondary',
  'ring-light-amber',
  'dark:ring-dark-amber',
];

export function resolveThemeAccent(themeKey) {
  const info = ACCENT_THEMES[themeKey] || ACCENT_THEMES.sonic;
  const isDark = typeof document === 'undefined' || document.documentElement.classList.contains('dark');
  return isDark ? info.accentDark : info.accentLight;
}
