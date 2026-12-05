import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ProgressStore,
  reduce,
  type Progress,
  type ProgressEvent,
  type ProgressLoad,
} from '@odyssey/progress';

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
