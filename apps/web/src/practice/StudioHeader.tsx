import { STUDIOS } from '../studios/registry.js';
import './practice.css';

/**
 * The title of a page that is only a page (UI standard §2 one page gutter, §3 one page-title
 * level). Lessons and problems do not use it: their own title bar is the top of the screen, so
 * nothing stands between the learner and the question. Project Lab is its one user.
 */
export function StudioHeader({
  studio,
  title,
  lede,
  compact = false,
}: {
  studio: string;
  title?: string;
  lede?: string;
  /**
   * A workspace, not a landing page: the title shrinks to a single line beside its purpose, so
   * the lesson and the editor start near the top of the window (mandate §14, §6). The full page
   * title is for screens that are only a page — the index, Progress, Revision, Settings.
   */
  compact?: boolean;
}) {
  const entry = STUDIOS.find((s) => s.id === studio);
  const name = title ?? entry?.title ?? studio;
  const line = lede ?? entry?.summary ?? null;
  return (
    <header className="shead" data-studio={studio} data-compact={compact ? 'true' : undefined}>
      <h1 className="shead__title">{name}</h1>
      {line !== null && <p className="shead__lede">{line}</p>}
    </header>
  );
}
