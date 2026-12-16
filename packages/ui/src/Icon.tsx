import type { ReactNode } from 'react';
import './Icon.css';

/**
 * Odyssey's own stroke icons, in the StudioIcon style: 20 viewBox, 1.5 stroke, round caps.
 * Drawn here rather than installed — an icon library would add a dependency and a style that
 * is not this product's. Never emoji.
 *
 * Language marks are wordmarks drawn as text in a rounded box ("JS", "C++", "J", "PG"), not
 * copies of anyone's logo.
 *
 * Every icon is `aria-hidden`: the control that holds it carries the accessible name.
 */
export type IconName =
  | 'chevron'
  | 'search'
  | 'filter'
  | 'shuffle'
  | 'expand'
  | 'collapse'
  | 'more'
  | 'settings'
  | 'code'
  | 'book'
  | 'note'
  | 'star'
  | 'star-filled'
  | 'external'
  | 'check'
  | 'menu'
  | 'close'
  | 'play'
  | 'pause'
  | 'step-back'
  | 'step-forward'
  | 'run'
  | 'submit'
  | 'simulate'
  | 'copy'
  | 'format'
  | 'reset'
  | 'fullscreen'
  | 'plus'
  | 'sidebar'
  | 'home'
  | 'chart'
  | 'flask'
  | 'checklist'
  | 'contrast'
  | 'user'
  | 'js'
  | 'cpp'
  | 'java'
  | 'postgres';

const WORDMARK: Partial<Record<IconName, string>> = { js: 'JS', cpp: 'C++', java: 'J', postgres: 'PG' };

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const STAR = 'M10 2.8l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 8.1l5-.7z';

function glyph(name: IconName): ReactNode {
  switch (name) {
    case 'chevron':
      return <path d="M8 5l5 5-5 5" {...P} />;
    case 'search':
      return (
        <>
          <circle cx="8.5" cy="8.5" r="5" {...P} />
          <path d="M12.3 12.3L17 17" {...P} />
        </>
      );
    case 'filter':
      return <path d="M3 5h14M5.5 10h9M8 15h4" {...P} />;
    case 'shuffle':
      return <path d="M3 6h3l8 8h3M3 14h3l2-2M12 8l2-2h3M15 4l2 2-2 2M15 12l2 2-2 2" {...P} />;
    case 'expand':
      return <path d="M6 8l4-4 4 4M6 12l4 4 4-4" {...P} />;
    case 'collapse':
      return <path d="M6 4l4 4 4-4M6 16l4-4 4 4" {...P} />;
    // A slider panel, not a cog: three rails with a handle each, legible at 16px.
    case 'settings':
      return (
        <>
          <path d="M3 6h14M3 10h14M3 14h14" {...P} />
          <circle cx="7" cy="6" r="1.8" {...P} fill="var(--c-surface)" />
          <circle cx="13" cy="10" r="1.8" {...P} fill="var(--c-surface)" />
          <circle cx="6" cy="14" r="1.8" {...P} fill="var(--c-surface)" />
        </>
      );
    case 'more':
      return (
        <>
          <circle cx="5" cy="10" r="1.2" fill="currentColor" />
          <circle cx="10" cy="10" r="1.2" fill="currentColor" />
          <circle cx="15" cy="10" r="1.2" fill="currentColor" />
        </>
      );
    case 'code':
      return <path d="M7 6l-4 4 4 4M13 6l4 4-4 4" {...P} />;
    case 'book':
      return <path d="M3 4.5c2.5-1 5-1 7 .5v11c-2-1.5-4.5-1.5-7-.5zM17 4.5c-2.5-1-5-1-7 .5v11c2-1.5 4.5-1.5 7-.5z" {...P} />;
    case 'note':
      return <path d="M5 3h7l3 3v11H5zM12 3v3h3M7.5 10h5M7.5 13h3.5" {...P} />;
    case 'star':
      return <path d={STAR} {...P} />;
    case 'star-filled':
      return <path d={STAR} {...P} fill="currentColor" />;
    case 'external':
      return <path d="M11 3h6v6M17 3l-8 8M14 12v4H4V6h4" {...P} />;
    case 'check':
      return <path d="M4.5 10.5l3.5 3.5 7.5-8" {...P} />;
    case 'menu':
      return <path d="M3 5h14M3 10h14M3 15h14" {...P} />;
    case 'close':
      return <path d="M5 5l10 10M15 5L5 15" {...P} />;
    case 'play':
      return <path d="M6 4l10 6-10 6z" {...P} />;
    case 'pause':
      return <path d="M7 4v12M13 4v12" {...P} />;
    case 'step-back':
      return <path d="M5 4v12M15 4l-7 6 7 6z" {...P} />;
    case 'step-forward':
      return <path d="M15 4v12M5 4l7 6-7 6z" {...P} />;
    case 'run':
      return <path d="M6 4l10 6-10 6z" {...P} />;
    case 'submit':
      return <path d="M10 16V4M5 9l5-5 5 5" {...P} />;
    case 'simulate':
      return (
        <>
          <circle cx="10" cy="10" r="7" {...P} />
          <path d="M8.5 7l4 3-4 3z" {...P} />
        </>
      );
    case 'copy':
      return <path d="M7 7h9v10H7zM4 13V3h9" {...P} />;
    case 'format':
      return <path d="M3 5h14M3 10h9M3 15h12" {...P} />;
    case 'reset':
      return <path d="M4 10a6 6 0 1 0 2-4.5M4 3v3.5h3.5" {...P} />;
    case 'fullscreen':
      return <path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5" {...P} />;
    case 'plus':
      return <path d="M10 4v12M4 10h12" {...P} />;
    case 'sidebar':
      return <path d="M3 4h14v12H3zM8 4v12" {...P} />;
    case 'home':
      return <path d="M3.5 9.5L10 4l6.5 5.5M5.5 8.5V16h9V8.5M8.5 16v-4h3v4" {...P} />;
    // Three bars of different heights: progress as a count, not a trend line.
    case 'chart':
      return <path d="M4.5 16v-5M10 16V4M15.5 16V8" {...P} />;
    case 'flask':
      return <path d="M8 3h4M8.5 3v5l-4 7.6a1 1 0 0 0 .9 1.4h9.2a1 1 0 0 0 .9-1.4l-4-7.6V3M6.6 12.5h6.8" {...P} />;
    case 'checklist':
      return <path d="M3.5 5.5L5 7l2.5-3M3.5 12.5L5 14l2.5-3M10.5 6h6M10.5 13h6" {...P} />;
    // Half light, half dark: the theme control.
    case 'contrast':
      return (
        <>
          <circle cx="10" cy="10" r="6.5" {...P} />
          <path d="M10 3.5a6.5 6.5 0 0 1 0 13z" {...P} fill="currentColor" />
        </>
      );
    case 'user':
      return (
        <>
          <circle cx="10" cy="7" r="3.2" {...P} />
          <path d="M3.8 16.5c.8-3.2 3.2-4.8 6.2-4.8s5.4 1.6 6.2 4.8" {...P} />
        </>
      );
    default:
      return null;
  }
}

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const word = WORDMARK[name];
  if (word !== undefined) {
    return (
      <span className="icon-word" data-lang={name} aria-hidden="true">
        {word}
      </span>
    );
  }
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      {glyph(name)}
    </svg>
  );
}
