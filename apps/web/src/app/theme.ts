import { useCallback, useEffect, useState } from 'react';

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

export const CHOICE_EVENT = 'odyssey:theme-choice';

/**
 * The theme choice, shared by every control that offers it. The sidebar and Settings each have a
 * picker; with a state each, changing one left the other naming a theme that was no longer on.
 */
export function useThemeChoice(): [ThemeChoice, (next: ThemeChoice) => void] {
  // Lazy initialiser, NOT an effect: see the note in Shell about the saved choice being clobbered.
  const [choice, setChoice] = useState<ThemeChoice>(readThemeChoice);
  useEffect(() => {
    const onChoice = (e: Event) => setChoice((e as CustomEvent<ThemeChoice>).detail);
    addEventListener(CHOICE_EVENT, onChoice);
    return () => removeEventListener(CHOICE_EVENT, onChoice);
  }, []);
  const choose = useCallback((next: ThemeChoice) => {
    applyTheme(next);
    dispatchEvent(new CustomEvent<ThemeChoice>(CHOICE_EVENT, { detail: next }));
  }, []);
  return [choice, choose];
}
