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
import { QUERY_LIMIT_MS } from './engine/loader.js';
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
  | {
      readonly kind: 'fault';
      readonly message: string;
      readonly remedy?: string;
      /** `SqlFault.offset` — PostgreSQL's position minus one, so **0-based**. */
      readonly offset?: number;
      /** The query the fault came from, so the position can be pointed at rather than named. */
      readonly sql?: string;
      /** True only when `message` is PostgreSQL's own. */
      readonly fromDatabase?: boolean;
    }
  | { readonly kind: 'done'; readonly execution: SqlExecution; readonly host: string | null };

/** The timeline the spine draws, assembled from the engine's result and its refusals. */
export function spineOf(execution: SqlExecution): ReadonlyArray<SpineStage> {
  // `from` is the previous shown stage's output: what reached this stage. It is read off the
  // same timeline rather than asked of the engine, because that IS what the engine recorded —
  // and it is what lets the spine draw a fan-out instead of printing two numbers and hoping
  // the learner divides them (`J2` step 3).
  const withRows = execution.timeline.steps.filter((s) => s.rowsOut !== undefined);
  const shown: SpineStage[] = withRows.map((s, i) => {
    const previous = i === 0 ? undefined : withRows[i - 1]!.rowsOut;
    return previous === undefined
      ? { kind: 'shown', label: s.label, rows: s.rowsOut! }
      : { kind: 'shown', label: s.label, rows: s.rowsOut!, from: previous };
  });
  const refused: SpineStage[] = execution.refusals.map((r) => ({
    kind: 'refused',
    label: r.label,
    reason: r.reason,
  }));
  // Refusals belong where the stage would have been, which is before the stages that survived.
  return [...refused, ...shown];
}

type Tab = 'rows' | 'expected' | 'plan' | 'history';

/**
 * The expected output for the lesson's query exercise: the reference query's rows, run on the
 * same engine and data. Only produced when the learner submits, so it is never a typed constant.
 */
export type ExpectedState =
  | { readonly kind: 'none' }
  | { readonly kind: 'not-yet' }
  | { readonly kind: 'running' }
  | { readonly kind: 'fault'; readonly message: string }
  | { readonly kind: 'done'; readonly relation: SqlExecution['output']['value']; readonly exercise: string }
  /** A problem's written-down expected output for one dataset (re-measured by the tests). */
  | { readonly kind: 'stored'; readonly relation: SqlExecution['output']['value']; readonly dataset: string }
  /** The editable copy: nothing to compare with. */
  | { readonly kind: 'lab' };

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
  expected = { kind: 'none' },
  initialTab,
  idleNext = 'Write a query and press Run. Simulate also shows each stage the engine took.',
}: {
  /** What the empty panel tells the learner to do; it names only buttons this page has. */
  idleNext?: string;
  /** The reference rows for the lesson's query exercise (the Expected tab). */
  expected?: ExpectedState;
  /** Which view opens first: Simulate opens the plan. */
  initialTab?: Tab;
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
  const [tab, setTab] = useState<Tab>(initialTab ?? 'rows');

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
      <StateMessage kind="empty" heading="Nothing has run yet." next={idleNext} />
    );
  }

  if (run.kind === 'running') {
    return (
      <StateMessage kind="loading" heading="Running your query.">
        <p>
          The database is working in a background thread, so this page stays usable. A statement
          still running after {QUERY_LIMIT_MS / 1000} seconds is stopped.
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
        heading={run.fromDatabase === true ? 'The database rejected that query.' : 'That query was not completed.'}
        next="Read the message, change the query and run it again."
      >
        <p className="u-mono">{run.message}</p>
        {run.offset !== undefined && run.sql !== undefined && (
          <FaultPosition offset={run.offset} sql={run.sql} />
        )}
        {run.remedy !== undefined && <p>{run.remedy}</p>}
        <p>
          {run.fromDatabase === true
            ? 'That message is PostgreSQL’s own, not a rewrite of it. Reading database errors is a skill, and this is the real article.'
            : 'This message comes from Odyssey, not from PostgreSQL.'}
        </p>
      </StateMessage>
    );
  }

  const { execution } = run;
  const rows = execution.output.value;
  const out = label(execution.output);
  const tabs: ReadonlyArray<{ id: Tab; label: string }> = [
    { id: 'rows', label: 'Results' },
    { id: 'expected', label: 'Expected' },
    { id: 'plan', label: `Plan${execution.refusals.length > 0 ? ` (${String(execution.refusals.length)} not shown)` : ''}` },
    { id: 'history', label: `Console (${String(history.length)})` },
  ];

  return (
    <div className="results">
      <p className="results__count">
        {/*
          A statement that changed data reports two numbers, and they are different facts:
          what PostgreSQL changed, and what it handed back. "Matched no rows" under an INSERT
          that added three would be a false account of what just happened.
        */}
        {execution.metrics.affectedRows !== null
          ? `${execution.metrics.affectedRows.toLocaleString()} ${
              execution.metrics.affectedRows === 1 ? 'row' : 'rows'
            } changed. ${
              rows.rows.length === 0
                ? 'Nothing was returned — add RETURNING to see the rows themselves.'
                : `${rows.rows.length.toLocaleString()} returned.`
            }`
          : rows.rows.length === 0
            ? 'The query ran and returned no rows.'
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

      {tab === 'expected' && <ExpectedView expected={expected} />}

      {tab === 'plan' && (
        <>
          <ExecutionSpine stages={spineOf(execution)} />
          {execution.timelineLimitation !== null && (
            <p className="results__limitation">{execution.timelineLimitation}</p>
          )}
          {/*
            AC-MVP-24, owner decision of 2026-12-05: the documented-limitation route, which the
            criterion permits in terms — "an accessible data equivalent, validated with a
            screen-reader user — OR the limitation is documented plainly".

            It is stated here, on the surface it is about, and not only in a document nobody
            reads. The equivalent is real: every number and every judgment above is text in the
            same reading order, and the bars and marks are redundant channels. What has not
            happened is a session with somebody who actually uses a screen reader, so the
            honest claim is "equivalent exists, unvalidated" — never "accessible".
          */}
          <p className="results__a11y">
            Everything in the diagram above is also written out as text, in the same order, so a
            screen reader has the same figures and the same wording. That equivalent has{' '}
            <strong>not yet been checked with anyone who uses a screen reader</strong>, and two
            things are known to be weaker than they should be: the list of stages does not
            announce what it is, and each row reads as one long sentence rather than labelled
            fields. Validation with a screen-reader user is outstanding work before the next
            major release.
          </p>
          <p className="results__timing">
            Your query took {execution.metrics.queryMs.toFixed(1)} ms, measured around the call.
            {execution.metrics.planFromSeparateRun && execution.metrics.planExecutionMs !== null
              ? ` PostgreSQL timed itself at ${execution.metrics.planExecutionMs.toFixed(2)} ms — on a second run, because it cannot return rows and an ANALYZE plan from the same execution.`
              : ''}
          </p>
        </>
      )}

      {tab === 'plan' && (
        <details className="results__plan" open>
          <summary className="results__plan-summary">The engine&rsquo;s plan, node by node</summary>
          <PlanView
            nodes={execution.planNodes}
            engine={execution.envelope.engineTag}
            executionMs={execution.metrics.planExecutionMs}
            planningMs={execution.metrics.planningMs}
            why={execution.metrics.affectedRows === null ? null : execution.timelineLimitation}
          />
        </details>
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

/**
 * Point at the character PostgreSQL named, rather than describing it.
 *
 * `J1` step 7 wants the position, not just the message. PostgreSQL gives a 1-based character
 * offset into the statement it was handed, so the only honest way to show it is to echo the
 * learner's own line and put a caret under it. Nothing here re-parses the SQL or guesses a
 * cause: if the engine reported no offset, this renders nothing at all.
 *
 * The caret row is `aria-hidden` and a sentence carries the same information in words, because
 * a column of spaces and a `^` is meaningless to a screen reader — the same rule the execution
 * spine follows.
 */
function FaultPosition({ offset, sql }: { offset: number; sql: string }) {
  // `SqlFault.offset` is ZERO-based: `pglite-engine.ts` stores PostgreSQL's 1-based `position`
  // minus one. Everything shown to the learner is converted back to 1-based, because that is
  // what PostgreSQL itself prints and what every other tool will agree with. The off-by-one
  // this comment exists to prevent was real, and the browser test now pins the exact number.
  const i = Math.max(0, offset);
  const before = sql.slice(0, i);
  const multiline = sql.includes('\n');
  const lineNumber = before.split('\n').length;
  const lineStart = before.lastIndexOf('\n') + 1;
  const column = i - lineStart + 1;
  const line = sql.split('\n')[lineNumber - 1] ?? '';
  if (line.length === 0) return null;
  const at = line.slice(column - 1, column + 12).trim();
  const where = multiline
    ? `line ${String(lineNumber)}, column ${String(column)}`
    : `column ${String(column)}`;
  return (
    <div className="results__at">
      <p>
        PostgreSQL stopped at <strong>character {i + 1}</strong> of your query &mdash; {where}.
      </p>
      <pre className="results__at-line u-mono" aria-hidden="true">
        {`${line}\n${' '.repeat(column - 1)}^`}
      </pre>
      <p className="u-visually-hidden">
        That is {where}, at {at === '' ? 'the end of the line' : `“${at}”`}.
      </p>
    </div>
  );
}

/** The Expected tab: the reference query's real rows, or why there are none to show. */
function ExpectedView({ expected }: { expected: ExpectedState }) {
  switch (expected.kind) {
    case 'none':
      return <p className="results__note">This lesson has no query exercise, so there is no expected output to compare with.</p>;
    case 'not-yet':
      return <p className="results__note">Press Submit to check your query. The expected rows appear here, run by the same engine on the same data.</p>;
    case 'running':
      return <p className="results__note">Running the reference query…</p>;
    case 'lab':
      return <p className="results__note">The editable copy has no expected output: it is for changing the data and watching the answer change. Choose a dataset to compare.</p>;
    case 'stored':
      return (
        <>
          <p className="results__note">
            Expected output for the &ldquo;{expected.dataset}&rdquo; dataset: {expected.relation.rows.length.toLocaleString()} {expected.relation.rows.length === 1 ? 'row' : 'rows'}.
          </p>
          <ResultTable relation={expected.relation} name="Expected output" />
        </>
      );
    case 'fault':
      return (
        <p className="results__note" role="alert">
          The reference query did not run: {expected.message}
        </p>
      );
    case 'done':
      return (
        <>
          <p className="results__note">
            Expected for &ldquo;{expected.exercise}&rdquo;: {expected.relation.rows.length.toLocaleString()} {expected.relation.rows.length === 1 ? 'row' : 'rows'}, from the reference query on this
            engine.
          </p>
          <ResultTable relation={expected.relation} />
        </>
      );
  }
}
