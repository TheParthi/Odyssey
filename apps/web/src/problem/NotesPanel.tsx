import { Button, Icon } from '@odyssey/ui';
import { useId, type ReactNode } from 'react';
import type { SaveState } from './notes.js';
import type { ReadNotice } from './storage.js';

const SAVE_WORD: Record<SaveState, string> = {
  idle: 'Saved in this browser',
  pending: 'Saving…',
  saved: 'Saved in this browser',
  refused: 'Not saved: this browser refused storage. Copy your note before leaving.',
};

/**
 * Notes & revision: a note (autosaved), the star, and the studio's revision controls
 * (`revision`, e.g. the bank's scheduleRevision and Mark done), which this page does not own.
 */
export function NotesPanel({
  text,
  onText,
  save,
  notice,
  star,
  revision,
}: {
  text: string;
  onText: (t: string) => void;
  save: SaveState;
  notice: ReadNotice;
  star?: { on: boolean; toggle: () => void };
  revision?: ReactNode;
}) {
  const ids = useId();
  return (
    <div className="pnotes">
      {notice === 'corrupt' && (
        <p className="psubs__notice" role="note">
          Notes stored earlier in this browser could not be read, so they are not shown. A copy was kept.
        </p>
      )}
      <label htmlFor={`${ids}-n`} className="pnotes__label">
        Your notes
      </label>
      <textarea
        id={`${ids}-n`}
        className="pnotes__text"
        value={text}
        rows={8}
        aria-describedby={`${ids}-s`}
        placeholder="What tripped you up, the pattern to remember, an edge case…"
        onChange={(e) => onText(e.target.value)}
      />
      <p id={`${ids}-s`} className="pnotes__status" data-state={save} aria-live="polite">
        {SAVE_WORD[save]}
      </p>
      {(star !== undefined || revision !== undefined) && (
        <div className="pnotes__row">
          {star !== undefined && (
            <Button variant="secondary" aria-pressed={star.on} onClick={star.toggle}>
              <span className="pnotes__star" data-on={star.on}>
                <Icon name={star.on ? 'star-filled' : 'star'} size={18} />
              </span>
              {star.on ? 'Starred for revision' : 'Star for revision'}
            </Button>
          )}
          {revision}
        </div>
      )}
    </div>
  );
}
