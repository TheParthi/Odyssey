import { useCallback, useState } from 'react';
import {
  collectExport,
  exportFilename,
  outcomeMessage,
  persistMessage,
  requestPersistentStorage,
  toExportText,
  type LoadOutcome,
  type WorkspaceStore,
} from '@odyssey/persistence';
import { Button } from '@odyssey/ui';

/**
 * WHERE THE LEARNER'S WORK LIVES, AND WHAT THEY CAN DO ABOUT IT.
 *
 * `Q-G4` asks for three things and the product had one: it disclosed where work is stored, and
 * then told the learner to "export your queries" without giving them an export. The two
 * controls here are the missing two thirds.
 *
 * Both report what actually happened. Asking the browser to keep the work can be refused, and
 * a refusal is shown as a refusal — `S7` measured eviction removing every local store at once,
 * so a reassuring message would be the most expensive lie in the product.
 */
export function WorkspaceActions({
  store,
  storage,
}: {
  store: WorkspaceStore;
  storage: LoadOutcome | null;
}) {
  const [said, setSaid] = useState<string | null>(null);
  const [busy, setBusy] = useState<'none' | 'export' | 'persist'>('none');

  const onExport = useCallback(async () => {
    setBusy('export');
    try {
      const bundle = await collectExport(store);
      const name = exportFilename(bundle.exportedAt);
      const blob = new Blob([toExportText(bundle)], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
      setSaid(
        bundle.snapshots.length === 0
          ? `Downloaded ${name}. Nothing has been saved yet, so the file explains that rather than being empty.`
          : `Downloaded ${name} with ${String(bundle.snapshots.length)} ${bundle.snapshots.length === 1 ? 'lesson' : 'lessons'} of queries.`,
      );
    } catch {
      setSaid('The download did not start. Your work is still here; copy the editor contents if you need it now.');
    } finally {
      setBusy('none');
    }
  }, [store]);

  const onPersist = useCallback(async () => {
    setBusy('persist');
    const outcome = await requestPersistentStorage(navigator.storage);
    setSaid(persistMessage(outcome));
    setBusy('none');
  }, []);

  return (
    <div className="workact">
      {storage !== null && (
        <p
          className="studio__storage"
          data-lost={storage.kind === 'lost' ? 'true' : undefined}
          aria-live="polite"
        >
          {outcomeMessage(storage)}
        </p>
      )}
      <div className="workact__controls">
        {/*
          `secondary`, not `quiet`. Rendered quiet, these two read as prose rather than as
          controls — and `Q-G4` asks for a proactive export PROMPT, which a control that looks
          like a sentence is not. `secondary` is the design system's existing bordered variant;
          nothing new was invented for this.
        */}
        <Button variant="secondary" onClick={() => void onExport()} loading={busy === 'export'}>
          Export my queries
        </Button>
        <Button variant="secondary" onClick={() => void onPersist()} loading={busy === 'persist'}>
          Keep this in my browser
        </Button>
      </div>
      {/* The answer, whatever it is. `role="status"` so it is announced without stealing focus. */}
      {said !== null && (
        <p className="workact__said" role="status">
          {said}
        </p>
      )}
    </div>
  );
}
