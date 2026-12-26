import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ProgressStore,
  reduce,
  type Progress,
  type ProgressEvent,
  type ProgressLoad,
} from '@odyssey/progress';
import { onOutsideChange } from '../../account/sync/status.js';

/**
 * Progress is loaded once, reduced in memory and written back on every event. The load
 * OUTCOME is kept, not discarded, so the interface can tell a first visit apart from a visit
 * whose history the browser removed (ADR-0009 §4).
 */
export function useProgress() {
  const store = useMemo(() => new ProgressStore(), []);
  const initial = useRef<ProgressLoad | null>(null);
  initial.current ??= store.load();
  const [progress, setProgress] = useState<Progress>(initial.current.progress);

  // Progress that arrived from another device or tab: the next event is reduced on top of it.
  useEffect(
    () =>
      onOutsideChange(
        (k) => k === 'odyssey:progress',
        () => {
          const now = store.load();
          // Gone counts too: it was deleted, and must not be written back from memory.
          if (now.kind !== 'unreadable') setProgress(now.progress);
        },
      ),
    [store],
  );

  const record = useCallback(
    (event: ProgressEvent) => {
      setProgress((current) => {
        const next = reduce(current, event);
        store.save(next, event.at);
        return next;
      });
    },
    [store],
  );

  const exportJson = useCallback(() => store.export(progress), [store, progress]);

  return { progress, record, load: initial.current, exportJson };
}
