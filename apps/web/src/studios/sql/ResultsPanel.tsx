import { useState } from 'react';
import type { EngineUnavailable } from '@odyssey/contracts';
import {
  ENGINE_SIZE,
  formatMiB,
  type SqlExecution,
  type NetworkReading,
  type PostureDecision,
} from '@odyssey/engine-sql';
import { label } from '@odyssey/provenance';
import { StateMessage, Button, Progress } from '@odyssey/ui';
import { EngineGate } from './EngineGate.js';
import { ExecutionSpine, type SpineStage } from './ExecutionSpine.js';
import { PlanView } from './PlanView.js';
import { ResultTable } from './ResultTable.js';
import type { HistoryEntry } from './history.js';
import './ResultsPanel.css';

/**
 * PostgreSQL's `version()` is a whole build banner — compiler, linker, commit, word size,
 * about 200 characters of it. The learner needs the product and its version; the emscripten
 * build log is noise that pushed everything else off the line.
 */
function shortVersion(v: string | null): string {
  if (v === null) return 'version unknown';
  return /^PostgreSQL [\d.]+ \([^)]*\)/.exec(v)?.[0] ?? v.split(',')[0] ?? v;
}

export type RunState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'needs-consent' }
  | { readonly kind: 'engine-absent'; readonly reason: EngineUnavailable }
  | { readonly kind: 'running'; readonly since: number }
  | { readonly kind: 'fault'; readonly message: string; readonly remedy?: string }
  | { readonly kind: 'done'; readonly execution: SqlExecution; readonly host: string | null };

/** The timeline the spine draws, assembled from the engine's result and its refusals. */
export function spineOf(execution: SqlExecution): ReadonlyArray<SpineStage> {
  const shown: SpineStage[] = execution.timeline.steps
    .filter((s) => s.rowsOut !== undefined)
    .map((s) => ({ kind: 'shown', label: s.label, rows: s.rowsOut! }));
  const refused: SpineStage[] = execution.refusals.map((r) => ({
    kind: 'refused',
    label: r.label,
    reason: r.reason,
  }));
  // Refusals belong where the stage would have been, which is before the stages that survived.
  return [...refused, ...shown];
}

type Tab = 'rows' | 'execution' | 'plan' | 'history';

export function ResultsPanel({
  run,
  history,
  posture,
  reading,
  onRun,
  onCancel,
  onAcceptEngine,
  onDeclineEngine,
  onReplay,
}: {
  run: RunState;
  history: ReadonlyArray<HistoryEntry>;
  posture: PostureDecision;
  reading: NetworkReading;
  onRun: () => void;
  onCancel: () => void;
  onAcceptEngine: () => void;
  onDeclineEngine: () => void;
  onReplay: (sql: string) => void;
}) {
  const [tab, setTab] = useState<Tab>('rows');

  if (run.kind === 'needs-consent') {
    return (
      <EngineGate
        posture={posture}
        reading={reading}
        onAccept={onAcceptEngine}
        onDecline={onDeclineEngine}
      />
    );
  }

  if (run.kind === 'idle') {
    return (
      <StateMessage
        kind="empty"
        heading="Nothing has run yet."
        next="Write a query in the editor and press Run query."
      >
        <p>
          Run the query and this panel will show the rows that came back, the engine&rsquo;s own
          execution plan, and every stage of execution it is willing to account for.
        </p>
      </StateMessage>
    );
  }

  if (run.kind === 'running') {
    return (
      <StateMessage kind="loading" heading="Running your query.">
        <p>
          The database is working. It runs in a background thread, so this page stays usable
          while it does.
        </p>
      </StateMessage>
    );
  }

  if (run.kind === 'engine-absent') {
    const r = run.reason;
    if (r.kind === 'loading') {
      return (
        <StateMessage
          kind="loading"
          heading="Downloading the database engine"
          action={
            <Button variant="quiet" onClick={onCancel}>
              Cancel the download
            </Button>
          }
        >
          <Progress
            label="Database engine"
            value={r.bytesLoaded}
            max={r.bytesTotal}
            detail={
              r.bytesTotal === null
                ? `${formatMiB(r.bytesLoaded)} so far`
                : `${formatMiB(r.bytesLoaded)} of ${formatMiB(r.bytesTotal)}`
            }
          />
          {r.bytesTotal === null && (
            <p>
              Your browser decompresses as it downloads, so the bytes arriving here are not the
              bytes on the wire and there is no honest percentage to show. Expect around{' '}
              {formatMiB(ENGINE_SIZE.rawBytes)} to land.
            </p>
          )}
          <p>Reading the lesson does not wait for this, and cancelling costs you nothing.</p>
        </StateMessage>
      );
    }
    if (r.kind === 'cancelled') {
      return (
        <StateMessage
          kind="empty"
          heading="Download cancelled."
          next="Press Try again when you want the engine, or carry on reading — the lesson does not need it."
          action={
            <Button variant="primary" onClick={onRun}>
              Try again
            </Button>
          }
        >
          <p>The lesson is still here, and nothing was lost.</p>
        </StateMessage>
      );
    }
    if (r.kind === 'failed') {
      return (
        <StateMessage
          kind="blocked"
          heading="The engine did not start, and no results were invented."
          next="Press Try again, or keep reading — nothing in the lesson depends on the engine."
          action={
            <Button variant="primary" onClick={onRun}>
              Try again
            </Button>
          }
        >
          <p className="u-mono">{r.detail}</p>
          <p>
            A failed download is the usual cause. Everything in the lesson still works, and you
            can keep reading while you decide whether to retry.
          </p>
        </StateMessage>
      );
    }
    return (
      <StateMessage
        kind="empty"
        heading="The engine has not been started."
        next="Press Start it and run to download the engine and run your query."
        action={
          <Button variant="primary" onClick={onRun}>
            Start it and run
          </Button>
        }
      />
    );
  }

  if (run.kind === 'fault') {
    return (
      <StateMessage
        kind="fault"
        heading="The database rejected that query."
        next="Read the message below, change the query and run it again."
      >
        <p className="u-mono">{run.message}</p>
        {run.remedy !== undefined && <p>{run.remedy}</p>}
        <p>
          That message is PostgreSQL&rsquo;s own, not a rewrite of it. Reading database errors is
          a skill, and this is the real article.
        </p>
      </StateMessage>
    );
  }

  const { execution } = run;
  const rows = execution.output.value;
  const out = label(execution.output);
  const tabs: ReadonlyArray<{ id: Tab; label: string }> = [
    { id: 'rows', label: 'Rows' },
    { id: 'execution', label: `Execution${execution.refusals.length > 0 ? ` (${String(execution.refusals.length)} refused)` : ''}` },
    { id: 'plan', label: 'Plan' },
    { id: 'history', label: `History (${String(history.length)})` },
  ];

  return (
    <div className="results">
      <p className="results__count">
        {rows.rows.length === 0
          ? 'That query ran and matched no rows.'
          : `${rows.rows.length.toLocaleString()} ${rows.rows.length === 1 ? 'row' : 'rows'}.`}
        <span className="results__metrics u-mono">
          {execution.metrics.queryMs.toFixed(1)} ms
        </span>
        <span className="results__prov">{out.attribution}</span>
      </p>

      <div className="results__tabs" role="tablist" aria-label="Result views">
        {tabs.map((t) => (
          <button
            className="results__tab"
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'rows' && <ResultTable relation={rows} />}

      {tab === 'execution' && (
        <>
          <ExecutionSpine stages={spineOf(execution)} />
          {execution.timelineLimitation !== null && (
            <p className="results__limitation">{execution.timelineLimitation}</p>
          )}
          <p className="results__timing">
            Your query took {execution.metrics.queryMs.toFixed(1)} ms, measured around the call.
            {execution.metrics.planFromSeparateRun && execution.metrics.planExecutionMs !== null
              ? ` PostgreSQL timed itself at ${execution.metrics.planExecutionMs.toFixed(2)} ms — on a second run, because it cannot return rows and an ANALYZE plan from the same execution.`
              : ''}
          </p>
        </>
      )}

      {tab === 'plan' && (
        <PlanView
          nodes={execution.planNodes}
          engine={execution.envelope.engineTag}
          executionMs={execution.metrics.planExecutionMs}
          planningMs={execution.metrics.planningMs}
        />
      )}

      {tab === 'history' && (
        <ol className="results__history">
          {history.length === 0 && <li className="results__history-none">Nothing yet.</li>}
          {history.map((h) => (
            <li className="results__history-item" key={h.id}>
              <pre className="results__history-sql u-mono">{h.sql}</pre>
              <p className="results__history-meta">
                {h.outcome === 'ok'
                  ? `${h.rowCount?.toLocaleString() ?? '—'} rows in ${h.queryMs?.toFixed(1) ?? '—'} ms`
                  : `failed: ${h.message ?? 'unknown'}`}
                {h.refusalCount !== null && h.refusalCount > 0
                  ? ` · ${String(h.refusalCount)} stage${h.refusalCount === 1 ? '' : 's'} refused`
                  : ''}
              </p>
              <Button variant="quiet" onClick={() => onReplay(h.sql)}>
                Put this back in the editor
              </Button>
            </li>
          ))}
        </ol>
      )}

      <p className="results__envelope u-mono">
        {execution.envelope.engineTag} · {shortVersion(execution.envelope.serverVersion)} ·
        dataset {execution.envelope.datasetId} · content {execution.envelope.contentVersion}
        {run.host === null ? '' : ` · ran on the ${run.host === 'worker' ? 'background thread' : 'main thread'}`}
      </p>
    </div>
  );
}
