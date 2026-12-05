export type ThemeChoice = 'light' | 'dark' | 'system';

export const THEME_KEY = 'odyssey:theme';

export function readThemeChoice(): ThemeChoice {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    return raw === 'light' || raw === 'dark' || raw === 'system' ? raw : 'system';
  } catch {
    return 'system';
  }
}

export function resolveTheme(choice: ThemeChoice): 'light' | 'dark' {
  if (choice !== 'system') return choice;
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

/**
 * Applied to <html>, not to a React-owned node, so the inline script in index.html can set the
 * same attribute before first paint and there is no flash of the wrong theme.
 */
export function applyTheme(choice: ThemeChoice): void {
  document.documentElement.dataset['theme'] = resolveTheme(choice);
  try {
    localStorage.setItem(THEME_KEY, choice);
  } catch {
    /* Storage refused. The choice still applies for this session. */
  }
}
