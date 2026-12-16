import { Icon } from '@odyssey/ui';
import type { ReactNode } from 'react';
import type { Difficulty } from './types.js';

/** Three ascending bars, 1–3 filled: the tier reads in greyscale; the source's own word sits beside it. */
export function TierGlyph({ tier }: { tier: 1 | 2 | 3 }) {
  return (
    <svg className="ptier" data-tier={tier} viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
      {[0, 1, 2].map((i) => (
        <rect key={i} x={i * 4} y={8 - i * 3} width="3" height={4 + i * 3} rx="0.5" data-on={i < tier || undefined} />
      ))}
    </svg>
  );
}

export function DifficultyChip({ difficulty }: { difficulty: Difficulty }) {
  if (difficulty.label === null) return null;
  return (
    <span className="pchip" data-tier={difficulty.tier ?? undefined} title={difficulty.source === undefined ? undefined : `${difficulty.label ?? ''} (the source says “${difficulty.source}”)`}>
      {difficulty.tier !== null && <TierGlyph tier={difficulty.tier} />}
      {difficulty.label}
    </span>
  );
}

/** A link (hash route) or, where the studio navigates by callback, a button. */
export type Nav = { href: string; onClick?: never } | { onClick: () => void; href?: never };

function NavLink({ to, className, label, title, children }: { to: Nav; className: string; label: string; title?: string; children: ReactNode }) {
  if (to.onClick !== undefined)
    return (
      <button type="button" className={className} aria-label={label} title={title} onClick={to.onClick}>
        {children}
      </button>
    );
  return (
    <a className={className} href={to.href} aria-label={label} title={title}>
      {children}
    </a>
  );
}

/**
 * The 52px bar over both panes: back, title, difficulty, star, done, prev/next on the left;
 * the actions (Run, Simulate, Submit) at the right end, aligned to the right pane's edge.
 * Links are real hrefs (hash routes), so they work without this component knowing the router.
 */
export function ProblemBar({
  title,
  difficulty,
  back,
  prev,
  next,
  star,
  done,
  actions,
  headingLevel = 2,
}: {
  title: string;
  difficulty: Difficulty;
  back: Nav & { label: string };
  prev?: Nav & { title: string };
  next?: Nav & { title: string };
  star?: { on: boolean; toggle: () => void };
  done?: { on: boolean; toggle: () => void };
  /** Hidden on phones (they use the dock). */
  actions?: ReactNode;
  headingLevel?: 1 | 2;
}) {
  const H = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <div className="pbar">
      <NavLink to={back} className="pbar__back" label={`Back to ${back.label}`}>
        <span className="pbar__back-icon" aria-hidden="true">
          <Icon name="chevron" size={16} />
        </span>
        <span className="pbar__back-word">{back.label}</span>
      </NavLink>
      <div className="pbar__id">
        <H className="pbar__title" title={title}>
          {title}
        </H>
        <DifficultyChip difficulty={difficulty} />
        {star !== undefined && (
          <button type="button" className="pbar__icon pbar__star" aria-pressed={star.on} aria-label={star.on ? 'Starred for revision' : 'Star for revision'} onClick={star.toggle}>
            <Icon name={star.on ? 'star-filled' : 'star'} size={18} />
          </button>
        )}
        {done !== undefined && (
          <label className="pbar__done">
            {/* The input covers the whole 44px label, so the hit area is the label, not the 16px box. */}
            <input type="checkbox" className="pbar__done-input" checked={done.on} onChange={done.toggle} />
            <span className="pbar__box" aria-hidden="true">
              {done.on && <Icon name="check" size={14} />}
            </span>
            <span>Done</span>
          </label>
        )}
      </div>
      {(prev !== undefined || next !== undefined) && (
        <nav className="pbar__nav" aria-label="Neighbouring problems">
          {prev !== undefined && (
            <NavLink to={prev} className="pbar__icon pbar__prev" label={`Previous: ${prev.title}`} title={prev.title}>
              <Icon name="chevron" size={16} />
            </NavLink>
          )}
          {next !== undefined && (
            <NavLink to={next} className="pbar__icon" label={`Next: ${next.title}`} title={next.title}>
              <Icon name="chevron" size={16} />
            </NavLink>
          )}
        </nav>
      )}
      {actions !== undefined && <div className="pbar__actions">{actions}</div>}
    </div>
  );
}
