import type { LineNote } from '@odyssey/engine-dsa/algo';
import { RichText } from '../../../learning/RichText.js';

/**
 * The listing, with the line that produced the current step marked, and that line's
 * explanation open beside it.
 *
 * The explanation for the active line is shown, not hidden behind a click: the brief asks for
 * explanations that are accessible by default. Choosing another line (a button per line, so
 * it is reachable by keyboard) pins that line's explanation instead, until the step moves.
 */
export function CodePanel({
  listing,
  notes,
  activeLine,
  pinned,
  onPin,
}: {
  listing: string;
  notes: ReadonlyArray<LineNote>;
  activeLine: number | null;
  pinned: number | null;
  onPin: (line: number | null) => void;
}) {
  const lines = listing.split('\n');
  const shown = pinned ?? activeLine;
  const note = notes.find((n) => n.line === shown) ?? null;
  return (
    <div className="bcode">
      <ol className="bcode__lines" aria-label="Solution listing, JavaScript">
        {lines.map((text, i) => {
          const n = i + 1;
          const explained = notes.some((x) => x.line === n);
          return (
            <li key={n} className="bcode__line" data-active={n === activeLine || undefined} data-pinned={n === pinned || undefined}>
              <span className="bcode__no" aria-hidden="true">
                {n}
              </span>
              {explained ? (
                <button
                  type="button"
                  className="bcode__text"
                  aria-current={n === activeLine ? 'step' : undefined}
                  aria-label={`Line ${String(n)}: ${text.trim()}. Show its explanation.`}
                  onClick={() => onPin(pinned === n ? null : n)}
                >
                  <code>{text === '' ? ' ' : text}</code>
                </button>
              ) : (
                <span className="bcode__text bcode__text--syntax">
                  <code>{text === '' ? ' ' : text}</code>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <section className="bcode__note" aria-live="polite" aria-label="Explanation of the selected line">
        {note === null ? (
          <p className="bcode__hint">Step through the run, or choose a line, to read why it is there.</p>
        ) : (
          <>
            <h4 className="bcode__note-h">
              Line {note.line}
              {pinned !== null && (
                <button type="button" className="bcode__unpin" onClick={() => onPin(null)}>
                  follow the run again
                </button>
              )}
            </h4>
            <dl className="bcode__dl">
              <dt>What</dt>
              <dd><RichText>{note.what}</RichText></dd>
              <dt>Why</dt>
              <dd><RichText>{note.why}</RichText></dd>
              <dt>How</dt>
              <dd><RichText>{note.how}</RichText></dd>
              <dt>Why this way, and the alternatives</dt>
              <dd><RichText>{note.choice}</RichText></dd>
              <dt>When to use it</dt>
              <dd><RichText>{note.when}</RichText></dd>
            </dl>
          </>
        )}
      </section>
    </div>
  );
}
