import { caseDatasetId, workDatasetId, type SqlEngine, type SqlProblemDef } from '@odyssey/engine-sql';
import { StateMessage } from '@odyssey/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SimShell } from './SimShell.js';
import { changeView, walkView } from './sqlView.js';
import type { View } from './view.js';
import { Explained, holdFor, useWay, WaySwitch } from './way.js';
import { sqlWordsUsed } from './words.js';

const isWrite = (text: string): boolean => /^\s*(insert|update|delete)\b/i.test(text);

type State = { readonly kind: 'loading' } | { readonly kind: 'view'; readonly view: View } | { readonly kind: 'failed'; readonly heading: string; readonly message: string };

/** What to open with: the learner's own text, or one of the worked queries. */
export type SqlSimOpen = { readonly kind: 'mine'; readonly sql: string } | { readonly kind: 'solution'; readonly index: number };

/**
 * The simulation of a SQL query. PostgreSQL runs the query, and runs the engine's questions about
 * each row of it; the scene shows its answers.
 */
export function SqlSim({ p, open, startCase, ready, onClose }: { p: SqlProblemDef; open: SqlSimOpen; startCase: string; ready: () => Promise<SqlEngine | null>; onClose: () => void }) {
  const options = useMemo(() => [{ name: 'Main solution', sql: p.reference }, ...p.alternatives.map((a) => ({ name: a.verdict === 'differs' ? `${a.name} (gives different rows)` : a.name, sql: a.sql }))], [p]);
  const [choice, setChoice] = useState(open.kind === 'solution' ? open.index : 0);
  const [caseId, setCaseId] = useState(p.cases.some((c) => c.id === startCase) ? startCase : (p.cases[0]?.id ?? ''));
  const sql = open.kind === 'mine' ? open.sql : (options[choice]?.sql ?? p.reference);
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [way, setWay] = useWay();
  const view = state.kind === 'view' ? state.view : null;
  const told = useMemo(() => (view === null || open.kind === 'mine' || way === 'code' ? null : introduced(view, p)), [open.kind, p, view, way]);
  const words = useMemo(() => (told === null ? [] : sqlWordsUsed(told.frames.flatMap((f) => [f.caption.what, f.caption.why]))), [told]);

  // The page remakes `ready` whenever the engine's state moves, which starting a run does: the run
  // must not start over because of it.
  const start = useRef(ready);
  start.current = ready;
  useEffect(() => {
    let live = true;
    setState({ kind: 'loading' });
    void simulate(p, sql, caseId, () => start.current()).then(
      (s) => {
        if (live) setState(s);
      },
      (e: unknown) => {
        if (live) setState({ kind: 'failed', heading: 'PostgreSQL could not run this query.', message: e instanceof Error ? e.message : String(e) });
      },
    );
    return () => {
      live = false;
    };
  }, [p, sql, caseId]);

  return (
    <SimShell
      title={p.title}
      mode={open.kind === 'mine' ? 'Your query' : (options[choice]?.name ?? 'Main solution')}
      studio="sql"
      source={sql}
      lang="sql"
      run={told ?? view}
      explain={told === null ? null : () => <Explained goal={p.teaching.statement} idea={p.teaching.intuition} words={words} />}
      loading={state.kind === 'loading'}
      onClose={onClose}
      pick={
        open.kind === 'solution' && (
          <div className="simws__pick">
            <WaySwitch way={way} onChange={setWay} />
            {options.length > 1 && (
          <label className="simws__lang">
            <span className="u-visually-hidden">Solution</span>
            <select value={choice} onChange={(e) => setChoice(Number(e.target.value))}>
              {options.map((o, i) => (
                <option key={o.name} value={i}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
            )}
          </div>
        )
      }
      message={
        <>
          {state.kind === 'loading' && <StateMessage kind="loading" heading="Running the query…" next="The first run starts the database, which takes a moment." />}
          {state.kind === 'failed' && (
            <StateMessage kind="fault" heading={state.heading} next="Close the simulation, change the query, and simulate again.">
              <p>{state.message}</p>
            </StateMessage>
          )}
        </>
      }
      inputs={
        <label className="simws__field">
          <span>Test data</span>
          <select value={caseId} onChange={(e) => setCaseId(e.target.value)}>
            {p.cases.map((c, i) => (
              <option key={c.id} value={c.id}>
                {i === 0 ? 'Example from the problem' : `Test ${String(i + 1)}: ${c.name}`}
              </option>
            ))}
          </select>
        </label>
      }
    />
  );
}

async function simulate(p: SqlProblemDef, sql: string, caseId: string, ready: () => Promise<SqlEngine | null>): Promise<State> {
  if (sql.trim() === '') return { kind: 'failed', heading: 'There is no query yet.', message: 'Write a query in the editor first.' };
  const e = await ready();
  if (e === null) return { kind: 'failed', heading: 'The database is not running.', message: 'Close the simulation and press Run once to start it.' };
  const c = p.cases.find((x) => x.id === caseId);
  if (isWrite(sql)) {
    if (p.change === undefined) return { kind: 'failed', heading: 'This statement changes data.', message: 'This problem asks for a SELECT, so there is nothing to animate for a change.' };
    const o = await e.checkChange({ sql, datasetId: workDatasetId(p.id, caseId), stateQuery: p.change.stateQuery });
    const table = /\b(?:into|update|from)\s+(?:only\s+)?"?(\w+)/i.exec(sql)?.[1] ?? 'the table';
    return { kind: 'view', view: changeView(sql, table, o.before, o.after) };
  }
  const datasetId = caseDatasetId(p.id, caseId);
  // Run it first: a query PostgreSQL rejects must say so in PostgreSQL's words.
  await e.execute({ sql, datasetId });
  const parts = await e.walk({ sql, datasetId });
  const used = p.tables.filter((t) => new RegExp(`\\b${t.name}\\b`, 'i').test(sql));
  return { kind: 'view', view: walkView(sql, parts, used.map((t) => ({ name: t.name, columns: t.columns.map((x) => x.name), rows: c?.rows[t.name] ?? [] }))) };
}

/** The goal and the idea, told over the first picture, before the first move. */
function introduced(view: View, p: SqlProblemDef): View {
  const first = view.frames[0];
  if (first === undefined) return view;
  const lead = [
    ['The goal', 'What we want', p.teaching.statement],
    ['The idea', 'How we will do it', p.teaching.intuition],
  ] as const;
  return {
    ...view,
    frames: [
      ...lead.map(([word, what, why]) => ({ ...first, word, mark: null, caption: { what, why, next: '' }, hold: holdFor(why) })),
      ...view.frames.map((f) => ({ ...f, caption: { ...f.caption, next: '' }, hold: holdFor(f.caption.what, f.caption.why) })),
    ],
    scene: (canvas) => {
      const s = view.scene(canvas);
      return { show: (at, ms) => s.show(Math.max(0, at - lead.length), ms), refreshTheme: () => s.refreshTheme(), destroy: () => s.destroy() };
    },
  };
}
