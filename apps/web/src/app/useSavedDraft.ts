import { accept, readLocal, reject, removeLocal, writeLocal } from '@odyssey/persistence';
import { useCallback, useEffect, useRef, useState } from 'react';
import { onOutsideChange } from '../account/sync/status.js';

/**
 * Typed work must survive a reload without the learner having pressed anything.
 *
 * Writes are debounced, and flushed when the page is hidden or the component goes away, so the
 * last keystrokes before a reload are kept. Everything is under `odyssey:`, so the export and
 * "delete everything" controls already cover it.
 */
export const TEXT_DRAFT_PREFIX = 'odyssey:draft:v1:';
export const DRAFT_DELAY_MS = 400;
const MAX_CHARS = 20_000;

/** Debounces one pending write. Returns a stable `schedule`. */
export function useDebouncedSave(delay = DRAFT_DELAY_MS): (write: () => void) => void {
  const pending = useRef<(() => void) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flush = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    const write = pending.current;
    pending.current = null;
    write?.();
  }, []);
  useEffect(() => {
    addEventListener('pagehide', flush);
    return () => {
      removeEventListener('pagehide', flush);
      flush();
    };
  }, [flush]);
  return useCallback(
    (write: () => void) => {
      if (timer.current !== null) clearTimeout(timer.current);
      pending.current = write;
      timer.current = setTimeout(flush, delay);
    },
    [delay, flush],
  );
}

const decodeText = (raw: unknown) => (typeof raw === 'string' && raw.length <= MAX_CHARS ? accept(raw) : reject('The stored draft is not text this build keeps.'));

/**
 * A text field whose contents are kept between visits. `initial` is what an untouched field shows;
 * typing it back removes the stored copy. A stored value that cannot be read is left alone.
 */
export function useSavedText(key: string, initial: string): [string, (next: string) => void] {
  const full = `${TEXT_DRAFT_PREFIX}${key}`;
  const read = () => {
    const d = readLocal(full, decodeText);
    return d.kind === 'ok' ? d.value : initial;
  };
  const [held, setHeld] = useState(() => ({ key: full, value: read() }));
  // A different key (another lesson) shows its own draft in the same render, never the last one's.
  let value = held.value;
  if (held.key !== full) {
    value = read();
    setHeld({ key: full, value });
  }
  const save = useDebouncedSave();
  // Typed here and not yet stored: what arrives from elsewhere must not replace it on screen.
  const typing = useRef(false);
  useEffect(
    () =>
      onOutsideChange(
        (k) => k === full,
        () => {
          if (typing.current) return;
          const d = readLocal(full, decodeText);
          if (d.kind === 'ok' || d.kind === 'absent') setHeld({ key: full, value: d.kind === 'ok' ? d.value : initial });
        },
      ),
    [full, initial],
  );
  const set = useCallback(
    (next: string) => {
      setHeld({ key: full, value: next });
      typing.current = true;
      save(() => {
        typing.current = false;
        if (next === initial) removeLocal(full);
        else if (next.length <= MAX_CHARS) writeLocal(full, next);
      });
    },
    [full, initial, save],
  );
  return [value, set];
}
