import {
  SqlFault,
  caseDatasetId,
  compareRelations,
  labDatasetId,
  workDatasetId,
  type ChangeOutcome,
  type Comparison,
  type Relation,
  type LogicalTrace,
  type SqlEngine,
  type SqlProblemDef,
} from '@odyssey/engine-sql';
import { Button } from '@odyssey/ui';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useDebouncedSave } from '../../../app/useSavedDraft.js';
import { recordAttempt, useTimedLock } from '../../../practice/index.js';
import {
  LeftTabs,
  NO_EVENTS,
  ProblemLayout,
  SolutionReveal,
  SubmissionsList,
  useBreakpoint,
  useSubmissions,
  type LeftTab,
  type PhonePane,
  type ProgressEvents,
} from '../../../problem/index.js';
import { RichText } from '../../../learning/RichText.js';
import type { useBank } from '../../dsa/bank/bankStore.js';
import { executionHost, STOPPED_MESSAGE } from '../engine/loader.js';
import { remember, type HistoryEntry } from '../history.js';
import { ResultTable } from '../ResultTable.js';
import { ResultsPanel, type RunState } from '../ResultsPanel.js';
import { SqlEditor } from '../SqlEditor.js';
import { useEngine } from '../useEngine.js';
import { Alternative, Debug, Experiment, Hints, type Outcome } from './Labs.js';
import { SqlSim, type SqlSimOpen } from '../../../sim/SqlSim.js';
import { ChangeView } from './ChangeView.js';
import { Difference } from './Difference.js';
import { StatementTab } from './StatementTab.js';
import { TraceView } from './TraceView.js';
import '../SqlStudio.css';

type Tab = 'problem' | 'solution' | 'alternatives' | 'experiments' | 'debugging' | 'practice' | 'submissions' | 'notes';

type CaseResult = { readonly id: string; readonly name: string; readonly outcome: Comparison | string; readonly actual?: Relation };

const passedCount = (all: ReadonlyArray<CaseResult>): number => all.filter((o) => typeof o.outcome !== 'string' && o.outcome.matches).length;

/** The SQL sequence. A problem page has no Simulate button, so its step does not name one. */

/** A statement that changes data. Anything else in a data-changing problem is a read. */
const isWrite = (text: string): boolean => /^\s*(insert|update|delete)\b/i.test(text);

/**
 * A data-changing answer is right when the table ends up in the expected state AND PostgreSQL
 * reports the same number of affected rows as the reference — both measured, neither guessed.
 */
function changeComparison(o: ChangeOutcome, expected: Relation, affected: number | undefined, orderMatters: boolean): Comparison {
  const c = compareRelations(o.after, expected, orderMatters);
  if (!c.matches || affected === undefined || o.affectedRows === affected) return c;
  return {
    ...c,
    matches: false,
    reason: `The table ends up as expected, but PostgreSQL reports ${o.affectedRows === null ? 'no' : String(o.affectedRows)} affected rows where the reference statement affects ${String(affected)}.`,
  };
}

/**
 * A problem's workspace: the problem and its data, a playground on a real PostgreSQL, the worked
 * solution explained line by line, and the three labs. Every result on this page is the
 * engine's; the only values written down in advance are the expected outputs, and the test
 * suite re-measures those on every run.
 */
export function Workspace({
  p,
  entryId,
  bank,
  intro,
  bar,
  notes,
}: {
  p: SqlProblemDef;
  entryId: string;
  bank: ReturnType<typeof useBank>;
  /** Where the problem came from and where it stands: the top of the Problem tab. */
  intro: ReactNode;
  /** The problem bar, given this page's actions (Run, Submit). */
  bar: (actions: ReactNode) => ReactNode;
  /** The Notes tab's content (notes, star, revision). */
  notes: ReactNode;
}) {
  const engine = useEngine();
  const [tab, setTab] = useState<Tab>('problem');
  const [pane, setPane] = useState<PhonePane>('problem');
  const bp = useBreakpoint();
  const { locked, mode } = useTimedLock();
  const subs = useSubmissions('sql', entryId);
  const [submitting, setSubmitting] = useState(false);
  const [notSaved, setNotSaved] = useState(false);
  const [openedAt] = useState(() => Date.now());
  /** What has really happened on this visit, for the step bar: a step is ticked by nothing else. */
  const [, setEvents] = useState<ProgressEvents>(NO_EVENTS);
  const happened = useCallback((next: Partial<ProgressEvents>) => setEvents((e) => ({ ...e, ...next })), []);
  /** The tables completion offers: this problem's own schema. */
  const schema = useMemo(() => Object.fromEntries(p.tables.map((tb) => [tb.name, tb.columns.map((c) => c.name)])), [p.tables]);
  const [caseId, setCaseId] = useState(p.cases[0]?.id ?? '');
  const [useLab, setUseLab] = useState(false);
  const [sql, setSql] = useState(() => bank.state.code[p.id] ?? '');
  const saveDraft = useDebouncedSave();
  /** Every change to the editor is kept, so a reload without Run loses nothing. */
  const editSql = (next: string) => {
    setSql(next);
    if (next !== sql) happened({ edited: true });
    if (next !== (bank.state.code[p.id] ?? '')) saveDraft(() => bank.saveCode(p.id, next));
  };
  const [run, setRun] = useState<RunState>({ kind: 'idle' });
  const [history, setHistory] = useState<ReadonlyArray<HistoryEntry>>([]);
  const [comparison, setComparison] = useState<Comparison | null>(null);
  /** The rows the verdict above was reached on. */
  const [judged, setJudged] = useState<Relation | null>(null);
  const [trace, setTrace] = useState<LogicalTrace | null>(null);
  const [allCases, setAllCases] = useState<ReadonlyArray<CaseResult> | null>(null);
  const [labNote, setLabNote] = useState<string | null>(null);
  const [change, setChange] = useState<ChangeOutcome | null>(null);
  const [sim, setSim] = useState<SqlSimOpen | null>(null);
  const expected = p.expected[caseId];
  const datasetId = useLab ? labDatasetId(p.id) : caseDatasetId(p.id, caseId);

  /** The engine, or null after putting the reason it is unavailable in the playground. */
  const ready = useCallback(async (): Promise<SqlEngine | null> => {
    if (engine.needsConsent) {
      setRun({ kind: 'needs-consent' });
      setPane('code');
      return null;
    }
    const slot = await engine.request();
    if (slot.kind === 'absent') {
      setRun({ kind: 'engine-absent', reason: slot.reason });
      setPane('code');
      return null;
    }
    return slot.engine;
  }, [engine]);

  const runSql = useCallback(
    async (text: string) => {
      bank.saveCode(p.id, text);
      // Every earlier verdict belongs to an earlier query: none may stand beside this run's answer.
      setComparison(null);
      setAllCases(null);
      setTrace(null);
      setChange(null);
      // Running from the press, so the first run shows the database starting instead of "Nothing has run yet".
      setRun({ kind: 'running', since: Date.now() });
      const e = await ready();
      if (e === null) return;
      try {
        // A data-changing answer runs on a private copy of the chosen dataset, never on the
        // read-only case: what it is judged on is the state it leaves behind.
        if (p.change !== undefined && !useLab && isWrite(text)) {
          const o = await e.checkChange({ sql: text, datasetId: workDatasetId(p.id, caseId), stateQuery: p.change.stateQuery });
          setRun({ kind: 'idle' });
          setChange(o);
          if (expected !== undefined) {
            setJudged(o.after);
            const verdict = changeComparison(o, expected, p.change.affected[caseId], p.orderMatters);
            setComparison(verdict);
            const word = verdict.matches ? 'pass' : 'fail';
            happened({ lastRun: word, latest: word });
          }
          return;
        }
        const execution = await e.execute({ sql: text, datasetId });
        setRun({ kind: 'done', execution, host: executionHost() });
        setHistory((h) =>
          remember(h, {
            id: `${String(Date.now())}-${String(h.length)}`,
            sql: text,
            at: execution.envelope.executedAt,
            outcome: 'ok',
            rowCount: execution.output.value.rows.length,
            queryMs: execution.metrics.queryMs,
            refusalCount: execution.refusals.length,
            message: null,
            engineTag: execution.envelope.engineTag,
            planDigest: execution.envelope.planDigest,
          }),
        );
        if (useLab) {
          setLabNote(
            execution.envelope.datasetHash.endsWith('+modified-since-seed')
              ? 'The editable copy has been changed since it was last reset.'
              : 'The editable copy still matches the sample data.',
          );
        } else if (expected !== undefined) {
          setJudged(execution.output.value);
          const verdict = compareRelations(execution.output.value, expected, p.orderMatters);
          setComparison(verdict);
          const word = verdict.matches ? 'pass' : 'fail';
          happened({ lastRun: word, latest: word });
        }
        // A statement that changed data has no trace: tracing re-reads the tables, and the
        // picture would show the data after the change as if it were the input.
        if (execution.metrics.affectedRows === null) setTrace(await e.trace({ sql: text, datasetId }));
      } catch (err) {
        happened({ lastRun: 'fail', latest: 'fail' });
        const fault = err instanceof SqlFault ? err : null;
        const message = fault?.message ?? (err instanceof Error ? err.message : String(err));
        setRun({
          kind: 'fault',
          message,
          ...(fault?.remedy === undefined ? {} : { remedy: fault.remedy }),
          ...(fault?.offset === undefined ? {} : { offset: fault.offset, sql: text }),
          fromDatabase: fault?.fromDatabase === true,
        });
        setHistory((h) =>
          remember(h, {
            id: `${String(Date.now())}-${String(h.length)}`,
            sql: text,
            at: new Date().toISOString(),
            outcome: 'fault',
            rowCount: null,
            queryMs: null,
            refusalCount: null,
            message,
            engineTag: null,
            planDigest: null,
          }),
        );
      }
    },
    [bank, p, ready, datasetId, useLab, expected, caseId, happened],
  );

  const runAll = useCallback(async () => {
    bank.saveCode(p.id, sql);
    // The same the other way round: Submit's verdicts replace the last run's error or verdict.
    setComparison(null);
    setAllCases(null);
    setRun({ kind: 'running', since: Date.now() });
    const e = await ready();
    if (e === null) return undefined;
    const out: CaseResult[] = [];
    for (const c of p.cases) {
      try {
        if (p.change !== undefined && isWrite(sql)) {
          const o = await e.checkChange({ sql, datasetId: workDatasetId(p.id, c.id), stateQuery: p.change.stateQuery });
          out.push({ id: c.id, name: c.name, outcome: changeComparison(o, p.expected[c.id] ?? { columns: [], rows: [] }, p.change.affected[c.id], p.orderMatters), actual: o.after });
          continue;
        }
        const r = await e.execute({ sql, datasetId: caseDatasetId(p.id, c.id) });
        out.push({ id: c.id, name: c.name, outcome: compareRelations(r.output.value, p.expected[c.id] ?? { columns: [], rows: [] }, p.orderMatters), actual: r.output.value });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        const own = err instanceof SqlFault && err.fromDatabase;
        out.push({ id: c.id, name: c.name, outcome: own ? `PostgreSQL error: ${message}` : `Not completed: ${message}` });
        // A stopped engine is gone; the remaining datasets would only repeat the stop.
        if (message === STOPPED_MESSAGE) break;
      }
    }
    setRun({ kind: 'idle' });
    setAllCases(out);
    const passedAll = out.length === p.cases.length && out.every((o) => typeof o.outcome !== 'string' && o.outcome.matches);
    if (passedAll) bank.recordPassed(entryId, new Date().toISOString());
    return out;
  }, [bank, p, sql, ready, entryId]);

  /**
   * Submit: run on every dataset and compare with the expected output (the engine's real rows),
   * then record it as a submission and as an attempt in the practice record.
   */
  const submit = useCallback(async () => {
    setSubmitting(true);
    try {
      const out = await runAll();
      if (out === undefined) return;
      const passed = out.filter((o) => typeof o.outcome !== 'string' && o.outcome.matches).length;
      const total = p.cases.length;
      const anyError = out.some((o) => typeof o.outcome === 'string');
      subs.add({ at: Date.now(), lang: 'sql', verdict: passed === total ? 'accepted' : anyError ? 'error' : 'wrong', passed, total, code: [{ name: 'query.sql', content: sql }] });
      const r = recordAttempt({
        studio: 'sql',
        problemId: entryId,
        language: 'sql',
        at: new Date().toISOString(),
        timeMs: Date.now() - openedAt,
        hintsUsed: 0,
        verdict: passed === total ? 'passed' : 'failed',
        mode,
      });
      setNotSaved(r === 'refused');
      const word = passed === total ? 'pass' : 'fail';
      happened({ lastSubmit: word, latest: word });
    } finally {
      setSubmitting(false);
    }
  }, [runAll, subs, sql, p, entryId, openedAt, mode, happened]);

  /** Run one statement for a lab section and report rows or PostgreSQL's own error. */
  const outcome = useCallback(
    async (text: string, dataset: string): Promise<Outcome> => {
      const e = await ready();
      if (e === null) return { kind: 'blocked' };
      try {
        // A data-changing statement aimed at a case runs on that case's private copy, and its
        // result is the state it leaves — the same rule the playground and the tests use.
        if (p.change !== undefined && isWrite(text) && dataset.startsWith('sqlp:')) {
          const caseOf = dataset.split(':')[2] ?? '';
          const o = await e.checkChange({ sql: text, datasetId: workDatasetId(p.id, caseOf), stateQuery: p.change.stateQuery });
          return { kind: 'rows', relation: o.after };
        }
        return { kind: 'rows', relation: (await e.execute({ sql: text, datasetId: dataset })).output.value };
      } catch (err) {
        return { kind: 'error', message: err instanceof Error ? err.message : String(err), fromDatabase: err instanceof SqlFault && err.fromDatabase };
      }
    },
    [ready, p],
  );

  const resetLab = useCallback(async () => {
    const e = await ready();
    if (e === null) return;
    await e.resetDataset(labDatasetId(p.id));
    setLabNote('The editable copy was rebuilt from the sample data.');
  }, [ready, p.id]);

  const t = p.teaching;
  // The answer to a press must be in view: the editor is tall and the verdict sits under it.
  const answer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (comparison === null && allCases === null && run.kind !== 'fault' && run.kind !== 'done') return;
    answer.current?.scrollIntoView?.({ block: 'nearest' });
  }, [comparison, allCases, run]);

  const openInPlayground = (text: string) => {
    setSql(text);
    setPane('code');
  };

  const tabs: ReadonlyArray<LeftTab> = [
    {
      id: 'problem',
      label: 'Problem',
      render: () => (
        <div className="sqlp__tab">
          <StatementTab p={p} about={intro} />
        </div>
      ),
    },
    {
      id: 'solution',
      label: 'Solution',
      render: () => (
        <div className="sqlp__tab">
          {locked ? (
            <p className="sbank-note">The solution is hidden while a timed session runs. It opens again when the session ends.</p>
          ) : (
            <SolutionReveal attempted={run.kind !== 'idle' || allCases !== null || change !== null}>
              {() => (
          <section aria-labelledby="sp-sol">
            <h3 className="bprob__h" id="sp-sol">
              Worked solution
            </h3>
            <p>
              <Button variant="primary" onClick={() => setSim({ kind: 'solution', index: 0 })}>
                Simulate this solution
              </Button>
            </p>
            <h4 className="sbank-h4">Initial intuition</h4>
            <p className="u-measure">
              <RichText>{t.intuition}</RichText>
            </p>
            <h4 className="sbank-h4">Building the query</h4>
            <ol className="sbank-list">
              {t.construction.map((s) => (
                <li key={s}>
                  <RichText>{s}</RichText>
                </li>
              ))}
            </ol>
            <h4 className="sbank-h4">The reference query, line by line</h4>
            <ol className="sbank-lines">
              {p.reference.split('\n').map((line, i) => {
                const n = p.notes.find((x) => x.line === i + 1);
                return (
                  <li key={i} className="sbank-line">
                    <pre className="sbank-code u-mono">{line}</pre>
                    {n !== undefined && (
                      <dl className="sbank-note-dl">
                        <dt>What</dt>
                        <dd>
                          <RichText>{n.what}</RichText>
                        </dd>
                        <dt>Why</dt>
                        <dd>
                          <RichText>{n.why}</RichText>
                        </dd>
                        <dt>How</dt>
                        <dd>
                          <RichText>{n.how}</RichText>
                        </dd>
                        <dt>Alternatives</dt>
                        <dd>
                          <RichText>{n.alternatives}</RichText>
                        </dd>
                        <dt>Trade-off</dt>
                        <dd>
                          <RichText>{n.tradeoff}</RichText>
                        </dd>
                        <dt>When to use</dt>
                        <dd>
                          <RichText>{n.when}</RichText>
                        </dd>
                      </dl>
                    )}
                  </li>
                );
              })}
            </ol>
            <h4 className="sbank-h4">How the clauses work together</h4>
            <p className="u-measure">
              <RichText>{t.processing}</RichText>
            </p>
            <h4 className="sbank-h4">Performance</h4>
            <p className="u-measure">
              <RichText>{t.complexity}</RichText>
            </p>
            <Button onClick={() => openInPlayground(p.reference)}>Load the reference into the editor</Button>
          </section>
              )}
            </SolutionReveal>
          )}
        </div>
      ),
    },
    { id: 'alternatives', label: 'Alternatives', render: () => <div className="sqlp__tab">{locked ? <p className="sbank-note">Hidden while a timed session runs.</p> : (
          <section aria-labelledby="sp-alt">
            <h3 className="bprob__h" id="sp-alt">
              Other ways to write it
            </h3>
            {p.alternatives.map((a) => (
              <Alternative key={a.name} p={p} a={a} outcome={outcome} onOpen={openInPlayground} />
            ))}
          </section>
    )}</div> },
    { id: 'experiments', label: 'Experiments', render: () => <div className="sqlp__tab">
          <section aria-labelledby="sp-exp">
            <h3 className="bprob__h" id="sp-exp">
              Experiments: change one thing, run both
            </h3>
            {p.experiments.map((x) => (
              <Experiment key={x.name} p={p} x={x} outcome={outcome} ready={ready} />
            ))}
          </section>
    </div> },
    { id: 'debugging', label: 'Debugging', render: () => <div className="sqlp__tab">
          <section aria-labelledby="sp-dbg">
            <h3 className="bprob__h" id="sp-dbg">
              Debugging: broken queries and what PostgreSQL says
            </h3>
            {p.debugging.map((d) => (
              <Debug key={d.name} p={p} d={d} outcome={outcome} />
            ))}
          </section>
    </div> },
    { id: 'practice', label: 'Practice', render: () => <div className="sqlp__tab">
          <section aria-labelledby="sp-pr">
            <h3 className="bprob__h" id="sp-pr">
              Hints, mistakes and practice
            </h3>
            {locked ? <p className="sbank-note">Hints are hidden while a timed session runs.</p> : <Hints hints={t.hints} />}
            <h4 className="sbank-h4">Common mistakes</h4>
            <ul className="sbank-list">
              {t.mistakes.map((m) => (
                <li key={m}>
                  <RichText>{m}</RichText>
                </li>
              ))}
            </ul>
            <h4 className="sbank-h4">Edge cases</h4>
            <ul className="sbank-list">
              {t.edgeCases.map((m) => (
                <li key={m}>
                  <RichText>{m}</RichText>
                </li>
              ))}
            </ul>
            {t.postgresNotes !== undefined && t.postgresNotes.length > 0 && (
              <>
                <h4 className="sbank-h4">PostgreSQL compared with MySQL</h4>
                <ul className="sbank-list">
                  {t.postgresNotes.map((m) => (
                    <li key={m}>
                      <RichText>{m}</RichText>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <h4 className="sbank-h4">Independent practice</h4>
            <p className="u-measure">
              <RichText>{t.practice}</RichText>
            </p>
            <p className="u-measure sbank-note">
              Practise on the editable copy in the playground. This exercise has no answer key; your own reasoning is the check.
            </p>
          </section>
    </div> },
    {
      id: 'submissions',
      label: 'Submissions',
      render: () => (
        <div className="sqlp__tab">
          <SubmissionsList
            list={subs.list}
            notice={subs.notice}
            saved={subs.saved}
            dropped={subs.dropped}
            verdictWords={{ accepted: 'Correct on every test', wrong: 'Different rows', error: 'Error', timeout: 'Stopped' }}
            emptyNext="Submit runs your query on every test and compares it with the expected output; the result appears here."
            onLoad={(x) => {
              setSql(x.code[0]?.content ?? '');
              setPane('code');
            }}
          />
        </div>
      ),
    },
    { id: 'notes', label: 'Notes', render: () => <div className="sqlp__tab">{notes}</div> },
  ];


  const actions = (
    <div className="sqlp__bar-actions">
      <Button onClick={() => { setPane('code'); void runSql(sql); }}>Run</Button>
      <Button onClick={() => setSim({ kind: 'mine', sql })}>Simulate</Button>
      <Button variant="primary" loading={submitting} onClick={() => { setPane('code'); void submit(); }}>
        Submit
      </Button>
    </div>
  );

  return (
    <div className="studio sqlp sbank-work" data-sql-problem="">
      {sim !== null && <SqlSim p={p} open={sim} startCase={caseId} ready={ready} onClose={() => setSim(null)} />}
      <ProblemLayout
        studio="sql"
        pane={pane}
        onPaneChange={setPane}
        bar={bar(actions)}
        left={<LeftTabs tabs={tabs} value={tab} onChange={(x) => setTab(x as Tab)} fold={bp === 'tablet' ? 3 : 5} />}
        right={
          <div className="sqlp__bench">
            <div className="sqlp__results sbank-bench" role="region" aria-label="Your query and its results" tabIndex={0}>
              {notSaved && (
                <p className="sbank-note" role="status">
                  This attempt was not saved to your practice record: this browser refused to store it.
                </p>
              )}
          <section aria-labelledby="sp-play">
            <h3 className="u-visually-hidden" id="sp-play">
              Your query
            </h3>
            <p className="u-measure sbank-note">
              Runs on a real PostgreSQL inside this page.
              {p.change !== undefined
                ? ' An INSERT, UPDATE or DELETE runs on a private copy of the chosen test data, rebuilt before and after. A SELECT reads the test data as it is.'
                : ''}
            </p>
            <div className="sbank-controls">
              <label className="sbank-field" htmlFor={`${p.id}-dataset`}>
                Test data
              </label>
                <select
                  id={`${p.id}-dataset`}
                  aria-describedby={useLab ? undefined : `${p.id}-dataset-help`}
                  value={useLab ? 'lab' : caseId}
                  onChange={(ev) => {
                    const v = ev.target.value;
                    setComparison(null);
                    setTrace(null);
                    if (v === 'lab') setUseLab(true);
                    else {
                      setUseLab(false);
                      setCaseId(v);
                    }
                  }}
                >
                  {p.cases.map((c, i) => (
                    <option key={c.id} value={c.id}>
                      {i === 0 ? 'Example from the problem' : `Test ${String(i + 1)}: ${c.name}`}
                    </option>
                  ))}
                  <option value="lab">My own copy (I can change the rows)</option>
                </select>
              {useLab && (
                <Button variant="quiet" onClick={() => void resetLab()}>
                  Reset data
                </Button>
              )}
            </div>
            {!useLab && (
              <>
                <p className="sbank-note u-measure" id={`${p.id}-dataset-help`}>
                  {caseId === p.cases[0]?.id
                    ? 'These are the rows your query runs on. You can leave this as it is: Submit tries every test for you.'
                    : 'Same tables, different rows. Use it to see whether your query still works.'}
                </p>
                <details className="sbank-more sbank-rows">
                  <summary>See the rows in this test</summary>
                  {p.tables.map((tb) => (
                    <div key={tb.name} className="sbank-data">
                      <p className="sbank-label u-mono">{tb.name}</p>
                      <ResultTable
                        relation={{ columns: tb.columns.map((x) => x.name), rows: p.cases.find((c) => c.id === caseId)?.rows[tb.name] ?? [] }}
                        name={`Rows in this test: ${tb.name}`}
                      />
                    </div>
                  ))}
                </details>
              </>
            )}
            {useLab && (
              <p className="sbank-note" data-lab="">
                This copy accepts INSERT, UPDATE and DELETE so you can change the data and watch the answer change. It is never
                compared with the expected output. {labNote ?? ''}
              </p>
            )}
            <SqlEditor value={sql} onChange={editSql} onRun={() => void runSql(sql)} schema={schema} />
            <div className="sbank-controls">
              <Button variant="quiet" onClick={() => editSql(`select *\nfrom ${p.tables[0]?.name ?? ''};`)}>
                Reset the query
              </Button>
            </div>
            <div className="sbank-answer" ref={answer}>
            {comparison !== null && (
              <p className="sbank-verdict" data-verdict={comparison.matches ? 'pass' : 'fail'} role="status">
                {comparison.matches
                  ? 'Matches the expected output for this test.'
                  : `Does not match the expected output for this test. ${comparison.reason ?? ''}`}
              </p>
            )}
            {allCases !== null && (
              <>
              <p className="sbank-verdict" data-verdict={passedCount(allCases) === p.cases.length ? 'pass' : 'fail'} role="status">
                Submit: {passedCount(allCases)} of {p.cases.length} tests match.
                {allCases.length < p.cases.length ? ` The check stopped after ${String(allCases.length)}.` : ''}
              </p>
              <ul className="sbank-cases" aria-label="Every test">
                {allCases.map((c) => (
                  <li key={c.id} data-verdict={typeof c.outcome !== 'string' && c.outcome.matches ? 'pass' : 'fail'}>
                    <strong>{c.name}:</strong>{' '}
                    {typeof c.outcome === 'string'
                      ? c.outcome
                      : c.outcome.matches
                        ? 'matches'
                        : `does not match. ${c.outcome.reason ?? ''}`}
                    {typeof c.outcome !== 'string' && !c.outcome.matches && c.actual !== undefined && (
                      <details className="sbank-cases__diff">
                        <summary>Show what differs</summary>
                        <Difference actual={c.actual} expected={p.expected[c.id] ?? { columns: [], rows: [] }} comparison={c.outcome} />
                      </details>
                    )}
                  </li>
                ))}
              </ul>
              </>
            )}
            {expected !== undefined && !useLab && judged !== null && comparison?.matches === false && (
              <Difference actual={judged} expected={expected} comparison={comparison} heading="Expected output for this test" />
            )}
            {/* After Submit there is no single run to show, and "nothing has run" would be false. */}
            {!(run.kind === 'idle' && (allCases !== null || change !== null)) && <ResultsPanel
              idleNext="Write a query and press Run. Submit checks it on every test."
              expected={useLab || expected === undefined ? { kind: 'lab' } : { kind: 'stored', relation: expected, dataset: p.cases.find((c) => c.id === caseId)?.name ?? caseId }}
              run={run.kind === 'running' && engine.state.kind === 'absent' && engine.state.reason.kind === 'loading' ? { kind: 'engine-absent', reason: engine.state.reason } : run}
              history={history}
              posture={engine.posture}
              reading={engine.reading}
              onRun={() => void runSql(sql)}
              onCancel={engine.cancel}
              onAcceptEngine={() => {
                engine.grant();
                void runSql(sql);
              }}
              onDeclineEngine={() => setRun({ kind: 'idle' })}
              onReplay={(text) => setSql(text)}
            />}
            </div>
            {change !== null && (
              <section aria-labelledby="sp-change" className="sbank-trace">
                <h3 className="bprob__h" id="sp-change">
                  What the statement changed
                </h3>
                <ChangeView outcome={change} expectedAffected={p.change?.affected[caseId]} />
              </section>
            )}
            {trace !== null && (
              <section aria-labelledby="sp-trace" className="sbank-trace">
                <h3 className="bprob__h" id="sp-trace">
                  How the query turned the tables into the result
                </h3>
                <TraceView trace={trace} />
              </section>
            )}
          </section>
            </div>
          </div>
        }
        phoneDock={actions}
      />
    </div>
  );
}
