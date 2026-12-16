import { useSyncExternalStore } from 'react';

/** The three layouts the problem page designs for (art direction §2.4). */
export type ProblemBreakpoint = 'phone' | 'tablet' | 'desktop';

export const PHONE_MAX = '(max-width: 767.98px)';
export const TABLET_MAX = '(max-width: 1023.98px)';

function query(q: string): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(q).matches;
}

function subscribe(cb: () => void) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => undefined;
  const lists = [PHONE_MAX, TABLET_MAX].map((q) => window.matchMedia(q));
  for (const l of lists) l.addEventListener('change', cb);
  return () => {
    for (const l of lists) l.removeEventListener('change', cb);
  };
}

const snapshot = (): ProblemBreakpoint => (query(PHONE_MAX) ? 'phone' : query(TABLET_MAX) ? 'tablet' : 'desktop');

export function useBreakpoint(): ProblemBreakpoint {
  return useSyncExternalStore(subscribe, snapshot, () => 'desktop');
}

/** Any media query, live. */
export function useMediaQuery(q: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => undefined;
      const l = window.matchMedia(q);
      l.addEventListener('change', cb);
      return () => l.removeEventListener('change', cb);
    },
    () => query(q),
    () => false,
  );
}
