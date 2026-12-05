import type { ReactNode } from 'react';
import './Panel.css';

/**
 * A region of the workspace. Panels are separated by rules rather than shadows: the subject
 * is a document with an apparatus, not a stack of floating cards.
 */
export function Panel({
  title,
  aside,
  children,
  as: Tag = 'section',
  scroll = false,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  as?: 'section' | 'aside' | 'div';
  scroll?: boolean;
}) {
  return (
    <Tag className="panel">
      <header className="panel__head">
        <h2 className="panel__title">{title}</h2>
        {aside !== undefined && <div className="panel__aside">{aside}</div>}
      </header>
      <div className={scroll ? 'panel__body panel__body--scroll' : 'panel__body'}>{children}</div>
    </Tag>
  );
}
