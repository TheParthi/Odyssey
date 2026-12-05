import type { StudioAccent } from '../studios/registry.js';

/**
 * Drawn marks, one per studio. Real icons, never emoji: an emoji renders differently on every
 * platform and carries an announced name a screen reader will read out of context.
 */
export function StudioIcon({ studio, size = 18 }: { studio: StudioAccent; size?: number }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' as const };
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      {studio === 'sql' && (
        <>
          <ellipse cx="10" cy="5" rx="6" ry="2.5" {...p} />
          <path d="M4 5v10c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V5" {...p} />
          <path d="M4 10c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5" {...p} />
        </>
      )}
      {studio === 'dsa' && (
        <>
          <circle cx="10" cy="4" r="2" {...p} />
          <circle cx="5" cy="15" r="2" {...p} />
          <circle cx="15" cy="15" r="2" {...p} />
          <path d="M8.6 5.6 6.4 13.4M11.4 5.6l2.2 7.8" {...p} />
        </>
      )}
      {studio === 'programming' && <path d="M7 5 3 10l4 5M13 5l4 5-4 5M11 4l-2 12" {...p} />}
      {studio === 'system-design' && (
        <>
          <rect x="2.5" y="3" width="6" height="5" rx="1" {...p} />
          <rect x="11.5" y="3" width="6" height="5" rx="1" {...p} />
          <rect x="7" y="12" width="6" height="5" rx="1" {...p} />
          <path d="M5.5 8v2.5h9V8M10 10.5V12" {...p} />
        </>
      )}
      {studio === 'lld' && (
        <>
          <rect x="3" y="3" width="7" height="5" rx="1" {...p} />
          <rect x="10" y="12" width="7" height="5" rx="1" {...p} />
          <path d="M6.5 8v6.5H10" {...p} />
        </>
      )}
      {studio === 'engineering' && (
        <>
          <circle cx="10" cy="10" r="6.5" {...p} />
          <path d="M7 10.2l2 2 4-4.4" {...p} />
        </>
      )}
    </svg>
  );
}
