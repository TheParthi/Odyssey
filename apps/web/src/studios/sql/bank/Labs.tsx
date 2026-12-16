import { caseDatasetId, compareRelations, labDatasetId, type Relation, type SqlEngine, type SqlProblemDef } from '@odyssey/engine-sql';
import { Button } from '@odyssey/ui';
import { useState } from 'react';
import { RichText } from '../../../learning/RichText.js';
import { ResultTable } from '../ResultTable.js';

/** One run's outcome in a lab section: the engine's rows, or the engine's own error message. */
export type Outcome = { kind: 'rows'; relation: Relation } | { kind: 'error'; message: string; fromDatabase?: boolean } | { kind: 'blocked' };

type Run = (sql: string, dataset: string) => Promise<Outcome>;

function OutcomeView({ o, label }: { o: Outcome | null; label: string }) {
  if (o === null) return null;
  if (o.kind === 'blocked') return <p className="sbank-note">The engine is not running yet; the playground tab says why.</p>;
  if (o.kind === 'error') {
    return (
      <p className="sbank-error" role="alert" data-pg-error="">
        <strong>{o.fromDatabase === true ? 'PostgreSQL said:' : 'Not run:'}</strong> {o.message}
      </p>
    );
  }
  return (
    <>
      <p className="sbank-label">{label}</p>
      <ResultTable relation={o.relation} />
    </>
  );
}

/** An alternative query, run on every dataset and compared with the expected output. */
export function Alternative({ p, a, outcome, onOpen }: { p: SqlProblemDef; a: SqlProblemDef['alternatives'][number]; outcome: Run; onOpen: (sql: string) => void }) {
  const [results, setResults] = useState<ReadonlyArray<{ name: string; text: string; same: boolean | null }> | null>(null);
  const check = async () => {
    const out: Array<{ name: string; text: string; same: boolean | null }> = [];
    for (const c of p.cases) {
      const o = await outcome(a.sql, caseDatasetId(p.id, c.id));
      if (o.kind === 'blocked') return;
      if (o.kind === 'error') out.push({ name: c.name, text: `${o.fromDatabase === true ? 'PostgreSQL error' : 'Not run'}: ${o.message}`, same: null });
      else {
        const cmp = compareRelations(o.relation, p.expected[c.id] ?? { columns: [], rows: [] }, p.orderMatters);
        out.push({ name: c.name, text: cmp.matches ? 'same rows as the reference' : `different — ${cmp.reason ?? ''}`, same: cmp.matches });
      }
    }
    setResults(out);
  };
  const differs = (a.differsOn ?? []).map((id) => p.cases.find((c) => c.id === id)?.name ?? id);
  return (
    <article className="sbank-card" data-verdict={a.verdict}>
      <h4 className="sbank-h4">{a.name}</h4>
      <p className="sbank-tag">{a.verdict === 'equivalent' ? 'Same result as the reference on every test' : `Different result on: ${differs.join(', ')}`}</p>
      <pre className="sbank-code u-mono">{a.sql}</pre>
      <dl className="sbank-note-dl">
        <dt>What happens</dt>
        <dd>
          <RichText>{a.explanation}</RichText>
        </dd>
        <dt>Readability</dt>
        <dd>
          <RichText>{a.readability}</RichText>
        </dd>
        <dt>Performance</dt>
        <dd>
          <RichText>{a.performance}</RichText>
        </dd>
        <dt>Which to prefer here</dt>
        <dd>
          <RichText>{a.prefer}</RichText>
        </dd>
      </dl>
      <div className="sbank-controls">
        <Button onClick={() => void check()}>Run it on every test</Button>
        <Button variant="quiet" onClick={() => onOpen(a.sql)}>
          Open in the playground
        </Button>
      </div>
      {results !== null && (
        <ul className="sbank-cases">
          {results.map((r) => (
            <li key={r.name} data-verdict={r.same === true ? 'pass' : 'fail'}>
              <strong>{r.name}:</strong> {r.text}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

/** Change one thing, run both on the real engine, show both results and whether they differ. */
export function Experiment({
  p,
  x,
  outcome,
  ready,
}: {
  p: SqlProblemDef;
  x: SqlProblemDef['experiments'][number];
  outcome: Run;
  ready: () => Promise<SqlEngine | null>;
}) {
  const [after, setAfter] = useState(x.after);
  const [ran, setRan] = useState<{ before: Outcome; after: Outcome } | null>(null);
  const caseName = p.cases.find((c) => c.id === x.caseId)?.name ?? x.caseId;
  const go = async () => {
    const before = await outcome(x.before, caseDatasetId(p.id, x.caseId));
    if (before.kind === 'blocked') return;
    let second: Outcome;
    if (x.dataChange !== undefined) {
      const e = await ready();
      if (e === null) return;
      const lab = labDatasetId(p.id);
      await e.resetDataset(lab);
      try {
        let failed: Outcome | null = null;
        for (const stmt of x.dataChange) {
          const o = await outcome(stmt, lab);
          if (o.kind === 'error') failed = o;
        }
        second = failed ?? (await outcome(after, lab));
      } finally {
        await e.resetDataset(lab);
      }
    } else {
      second = await outcome(after, caseDatasetId(p.id, x.caseId));
    }
    setRan({ before, after: second });
  };
  const same =
    ran !== null && ran.before.kind === 'rows' && ran.after.kind === 'rows'
      ? ran.before.relation.columns.length === ran.after.relation.columns.length && compareRelations(ran.after.relation, ran.before.relation, true).matches
      : null;
  return (
    <article className="sbank-card">
      <h4 className="sbank-h4">{x.name}</h4>
      <p className="u-measure">
        <strong>Hypothesis:</strong> <RichText>{x.hypothesis}</RichText> Test data: {caseName}.
      </p>
      <p className="sbank-label">Before</p>
      <pre className="sbank-code u-mono">{x.before}</pre>
      {x.dataChange !== undefined && (
        <>
          <p className="sbank-label">Then change the data, on a temporary copy that is reset afterwards</p>
          <pre className="sbank-code u-mono">{x.dataChange.join(';\n')};</pre>
        </>
      )}
      <label className="sbank-field sbank-field--block">
        After: edit it and run again
        <textarea
          className="sbank-textarea u-mono"
          value={after}
          onChange={(e) => setAfter(e.target.value)}
          spellCheck={false}
          rows={Math.min(10, after.split('\n').length + 1)}
        />
      </label>
      <Button onClick={() => void go()}>Run both</Button>
      {ran !== null && (
        <div className="sbank-pair">
          <div>
            <OutcomeView o={ran.before} label="Before" />
          </div>
          <div>
            <OutcomeView o={ran.after} label="After" />
          </div>
          {same !== null && (
            <p className="sbank-verdict" data-verdict={same ? 'same' : 'changed'} role="status">
              {same ? 'The two results are identical.' : 'The results differ.'}
            </p>
          )}
          <p className="u-measure">
            <strong>Why:</strong> <RichText>{x.why}</RichText>
          </p>
          <p className="u-measure">
            <strong>Conclusion:</strong> <RichText>{x.conclusion}</RichText>
          </p>
        </div>
      )}
    </article>
  );
}

/** A broken query, run for real, with PostgreSQL's own message and how to deal with it. */
export function Debug({ p, d, outcome }: { p: SqlProblemDef; d: SqlProblemDef['debugging'][number]; outcome: Run }) {
  const [o, setO] = useState<Outcome | null>(null);
  const first = p.cases[0];
  return (
    <article className="sbank-card">
      <h4 className="sbank-h4">{d.name}</h4>
      <pre className="sbank-code u-mono">{d.sql}</pre>
      <Button
        onClick={() => {
          if (first !== undefined) void outcome(d.sql, caseDatasetId(p.id, first.id)).then(setO);
        }}
      >
        Run it on the sample
      </Button>
      <OutcomeView o={o} label="It runs without an error, and returns this" />
      <dl className="sbank-note-dl">
        <dt>What failed</dt>
        <dd>
          <RichText>{d.what}</RichText>
        </dd>
        <dt>Where</dt>
        <dd>
          <RichText>{d.where}</RichText>
        </dd>
        <dt>Why</dt>
        <dd>
          <RichText>{d.why}</RichText>
        </dd>
        <dt>How to diagnose it</dt>
        <dd>
          <RichText>{d.diagnose}</RichText>
        </dd>
        <dt>How to fix it</dt>
        <dd>
          <RichText>{d.fix}</RichText>
        </dd>
        <dt>How to prevent it</dt>
        <dd>
          <RichText>{d.prevent}</RichText>
        </dd>
      </dl>
    </article>
  );
}

/** Hints revealed one at a time, so the learner takes only as much help as they need. */
export function Hints({ hints }: { hints: ReadonlyArray<string> }) {
  const [shown, setShown] = useState(0);
  return (
    <div className="sbank-hints">
      <h4 className="sbank-h4">Hints, one at a time</h4>
      {shown > 0 && (
        <ol className="sbank-list">
          {hints.slice(0, shown).map((h) => (
            <li key={h}>
              <RichText>{h}</RichText>
            </li>
          ))}
        </ol>
      )}
      {shown < hints.length ? (
        <Button variant="quiet" onClick={() => setShown((n) => n + 1)}>
          Show hint {shown + 1} of {hints.length}
        </Button>
      ) : (
        <p className="sbank-note">That is every hint.</p>
      )}
    </div>
  );
}
