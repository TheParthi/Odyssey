import { useId, type ReactNode } from 'react';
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
  const titleId = useId();
  return (
    <Tag className="panel">
      <header className="panel__head">
        <h2 className="panel__title" id={titleId}>
          {title}
        </h2>
        {aside !== undefined && <div className="panel__aside">{aside}</div>}
      </header>
      {scroll ? (
        /**
         * A scrolling panel body is focusable, which is not decoration.
         *
         * `overflow: auto` with nothing focusable inside is a region a mouse can scroll and a
         * keyboard cannot: axe reported it as a serious WCAG 2.1.1 / 2.1.3 failure on the
         * narrow layouts, where the schema panel is the one that scrolls. `tabindex=0` makes it
         * a tab stop so the arrow keys work, and it is labelled by the panel's own heading so
         * that landing there announces what it is rather than "group".
         */
        <div
          className="panel__body panel__body--scroll"
          tabIndex={0}
          role="region"
          aria-labelledby={titleId}
        >
          {children}
        </div>
      ) : (
        <div className="panel__body">{children}</div>
      )}
    </Tag>
  );
}
