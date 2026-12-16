import { shownText, structurePictures, type DataPanel, type ShownValue, type Viz } from '@odyssey/engine-dsa/algo';
import { Button, StateMessage } from '@odyssey/ui';
import type { LearnerStep, TracedRun } from '@odyssey/learner-js';
import { createContext, useEffect, useState, type ReactNode } from 'react';
import type { SourceFile } from '../ide/runners/types.js';
import { cancelObjectRuns, recordForeignObjects } from './objectsTrace.js';
import type { ObjectsRun } from './objects.js';
import { objectsView } from './objectsView.js';
import type { SimRequest, SimResponse } from './sim.worker.js';
import { cancelSolveRuns, recordSolve } from './solveTrace.js';
import { SimShell } from './SimShell.js';
import { systemView } from './systemView.js';
import type { StructStep } from './structure.js';
import { viewOf, type View } from './view.js';

/** What to open: the learner's code (in whatever language it is), or the reference. */
export type DesignOpen = { readonly kind: 'mine'; readonly language: string; readonly source: string; /** Low-Level Design: the files `source` joins, in order. */ readonly files?: ReadonlyArray<SourceFile> } | { readonly kind: 'solution'; /** The worked solution to play, when it is not one of the bundled references. */ readonly language?: string; readonly source?: string };
/** Set by a problem page: the editor's Simulate opens the workspace through it. */
export const DesignSimContext = createContext<((open: DesignOpen) => void) | null>(null);

/** A System Design problem runs `solve(input)`; a Low-Level Design one runs `simulate(script)`. */
export interface DesignSimProps {
  readonly kind: 'sysdesign' | 'lld';
  readonly id: string;
  readonly title: string;
  readonly open: DesignOpen;
  readonly inputs: ReadonlyArray<{ readonly name: string; readonly value: unknown }>;
  /** System Design: the notes the reference records on an input, in order. */
  readonly notes?: (input: unknown) => ReadonlyArray<string>;
  /** Draws the run as this problem's own subject. Null keeps the usual picture. */
  readonly picture?: (input: unknown, steps: ReadonlyArray<LearnerStep>, drawn: View, end: { readonly answer?: unknown; readonly stopped: boolean; /** Only the first steps of a long run were kept. */ readonly cut?: boolean }) => View | null;
  readonly onClose: () => void;
}

type Recorded = Exclude<TracedRun, { kind: 'compile-error' }>;
type State = { readonly kind: 'loading' } | { readonly kind: 'view'; readonly view: View; readonly source: string; readonly answer: string | null; readonly note: string | null } | { readonly kind: 'failed'; readonly heading: string; readonly message: string; readonly source: string; /** Offer the worked solution in its place. */ readonly offer?: boolean };

const LIMIT_MS = 8_000;
const refs = new Map<string, Promise<Record<string, string>>>();
function reference(kind: DesignSimProps['kind'], id: string): Promise<string> {
  const file = kind === 'lld' ? 'lld' : 'sd';
  let p = refs.get(file);
  if (p === undefined) {
    p = fetch(`${import.meta.env.BASE_URL}sim-refs/${file}.json`).then((r) => {
      if (!r.ok) throw new Error('The reference solutions could not be loaded.');
      return r.json() as Promise<Record<string, string>>;
    });
    p.catch(() => refs.delete(file));
    refs.set(file, p);
  }
  return p.then((all) => {
    const s = all[id];
    if (s === undefined) throw new Error('This problem has no JavaScript reference to animate.');
    return s;
  });
}

function runInWorker(req: SimRequest, onStop: (stop: () => void) => void): Promise<SimResponse> {
  return new Promise((resolve) => {
    const w = new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module', name: 'odyssey-sim' });
    const end = (r: SimResponse) => {
      clearTimeout(timer);
      w.terminate();
      resolve(r);
    };
    const timer = setTimeout(() => end({ op: 'fault', message: 'It was stopped after 8 seconds. Look for a loop that never ends.' }), LIMIT_MS);
    onStop(() => end({ op: 'fault', message: 'Stopped.' }));
    w.onmessage = (e: MessageEvent<SimResponse>) => end(e.data);
    w.onerror = (e) => {
      e.preventDefault();
      end({ op: 'fault', message: e.message || 'The worker could not start.' });
    };
    w.postMessage(req);
  });
}

/** The line the reference says its notes on. */
const SAY = /^\s*say\(/;

export function DesignSim({ kind, id, title, open: asked, inputs, notes, picture, onClose }: DesignSimProps) {
  /** The learner's own code cannot be followed here, and they chose to watch the worked solution. */
  const [worked, setWorked] = useState(false);
  const open: DesignOpen = worked ? { kind: 'solution' } : asked;
  const mine = open.kind === 'mine' ? open.source : null;
  const mineFiles = open.kind === 'mine' ? open.files : undefined;
  const language = open.language ?? 'JavaScript';
  const given = open.kind === 'solution' ? open.source : undefined;
  const [choice, setChoice] = useState(0);
  const [state, setState] = useState<State>({ kind: 'loading' });
  const input = inputs[choice]?.value;

  useEffect(() => {
    let live = true;
    let stop = () => undefined as void;
    setState({ kind: 'loading' });
    const go = async (): Promise<State> => {
const own = language === 'JavaScript' ? null : ({ Java: 'java', 'C++': 'cpp', Python: 'python' } as const)[language];
      if (own === undefined || (own === 'cpp' && kind === 'lld')) return { kind: 'failed', heading: `Your own ${language} code cannot be played here yet.`, message: 'For this kind of problem, code in Java, Python or JavaScript can be played. You can watch the worked solution instead. It shows the answer.', source: mine ?? '', offer: true };
      const source = mine ?? given ?? (await reference(kind, id));
      const failed = (heading: string, message: string): State => ({ kind: 'failed', heading, message, source });
      const keep = (s: () => void) => {
        stop = s;
      };
      /** Turns a recorded run, whatever language it was in, into the simulation. */
      const played = (run: Recorded, gave?: ReadonlyMap<number, string>): State => {
        if (run.steps.length === 0) return failed('The run recorded no steps.', run.kind === 'ok' ? 'Write the solution, then simulate again.' : run.message);
        const pictures = structurePictures(source, run.steps, {}, { together: true });
        const nested = run.steps.some((s) => (s.depth ?? 0) > 1);
        const steps = run.steps.map((s, i): StructStep => ({
          line: s.line,
          vars: s.vars.map(([k, v]) => [k, shownText(v)] as const).filter(([, t]) => !/^ƒ|^undefined$/.test(t)),
          viz: withRecords(pictures[i] ?? null, s.vars),
          ...(nested && s.frames !== undefined ? { stack: { frames: s.frames.map((f) => ({ fn: f.fn, args: f.args.map(([k, v]) => [k, shownText(v)] as const) })), depth: s.depth ?? s.frames.length } } : {}),
        }));
        const drawn = viewOf(source, steps);
        // A system given as a block diagram is drawn as that system, when the run really walks it.
        const view = picture?.(input, run.steps, drawn, { stopped: run.kind === 'error', cut: run.kind === 'budget', ...(run.kind === 'ok' ? { answer: run.value } : {}) }) ?? systemView(input, source, run.steps, drawn, { finished: run.kind === 'ok', answer: run.kind === 'ok' ? run.value : undefined, stopped: run.kind === 'error', ...(gave === undefined ? {} : { gave }) }) ?? drawn;
        return {
          kind: 'view',
          view: mine === null && notes !== undefined ? withNotes(view, source, notes(input)) : view,
          source,
          answer: run.kind === 'ok' ? `The code returns ${short(JSON.stringify(run.value) ?? 'nothing')}.` : run.kind === 'budget' ? 'Choose a shorter input to see the end.' : `The code stopped: ${run.message}`,
          note: run.kind === 'budget' ? 'The run was very long, so only its first steps are shown.' : null,
        };
      };
      /** A design seen at work, as the simulation. */
      const watched = (run: ObjectsRun): State => {
        if (run.kind === 'refused') return failed(run.heading, run.message);
        return { kind: 'view', view: objectsView(run), source, answer: `The program gives back ${run.output.length > 160 ? `${run.output.slice(0, 159)}…` : run.output}.`, note: run.cut ? 'The run was very long, so only its first steps are shown.' : null };
      };
      if (kind === 'lld') {
        if (own === 'java' || own === 'python') {
          stop = cancelObjectRuns;
          return watched(await recordForeignObjects(own, mineFiles ?? [], input));
        }
        const r = await runInWorker({ op: 'objects', source, script: input }, keep);
        return r.op === 'objects' ? watched(r.run) : failed('The run did not finish.', r.op === 'fault' ? r.message : '');
      }
      // `say` only marks the line; what it said is read from the recorded reference run.
      if (own !== null) {
        stop = cancelSolveRuns;
        const t = await recordSolve(own, source, input);
        if (!t.ok) return failed(t.heading, t.message);
        return played(t.run, t.gave);
      }
      const r = await runInWorker({ op: 'solve', source: mine === null && given === undefined ? `${source}\nconst say = String;` : source, input }, keep);
      if (r.op !== 'solve') return failed('The run did not finish.', r.op === 'fault' ? r.message : '');
      if (r.run.kind === 'compile-error') return failed('The code did not start.', r.run.message);
      return played(r.run);
    };
    void go().then(
      (s) => {
        if (live) setState(s);
      },
      (e: unknown) => {
        if (live) setState({ kind: 'failed', heading: 'The simulation could not start.', message: e instanceof Error ? e.message : String(e), source: mine ?? '' });
      },
    );
    return () => {
      live = false;
      stop();
    };
  }, [kind, id, mine, given, mineFiles, language, input, notes, picture]);

  const message: ReactNode =
    state.kind === 'loading' ? (
      <StateMessage kind="loading" heading="Running the code…" />
    ) : state.kind === 'failed' ? (
      <StateMessage
        kind="fault"
        heading={state.heading}
        next={state.offer === true ? 'Or close the simulation to go back to your code.' : mine === null ? 'Choose another input.' : 'Close the simulation, then try again.'}
        {...(state.offer === true ? { action: <Button onClick={() => setWorked(true)}>Watch the worked solution</Button> } : {})}
      >
        <p>{state.message}</p>
      </StateMessage>
    ) : null;
  return (
    <SimShell
      title={title}
      mode={mine === null ? `Reference solution, ${language}` : `Your ${language} code`}
      studio={kind}
      source={state.kind === 'loading' ? (mine ?? '') : state.source}
      lang={language === 'Java' ? 'java' : language === 'C++' ? 'cpp' : language === 'Python' ? 'python' : 'javascript'}
      run={state.kind === 'view' ? state.view : null}
      loading={state.kind === 'loading'}
      answer={state.kind === 'view' ? state.answer : null}
      note={state.kind === 'view' ? state.note : null}
      message={message}
      onClose={onClose}
      inputs={
        <label className="simws__field">
          <span>{kind === 'lld' ? 'Script of requests' : 'Input'}</span>
          <select value={choice} onChange={(e) => setChoice(Number(e.target.value))}>
            {inputs.map((x, i) => (
              <option key={`${String(i)}-${x.name}`} value={i}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
      }
    />
  );
}

const short = (t: string) => (t.length > 160 ? `${t.slice(0, 159)}…` : t);

/**
 * Adds the variables these problems are made of and the algorithm pictures leave out: a list of records (servers, requests)
 * as a row of cards.
 */
function withRecords(viz: Viz | null, vars: ReadonlyArray<readonly [string, ShownValue]>): Viz | null {
  const had = viz?.kind === 'data' ? viz.panels : viz === null ? [] : null;
  if (had === null) return viz;
  const names = new Set(had.map((p) => p.name));
  const extra = vars.flatMap(([name, v]): DataPanel[] => {
    if (names.has(name) || name === 'input') return [];
    if (v.kind === 'array' && v.items.length > 0 && v.items.every((x) => x.kind === 'object')) return [{ type: 'row', name, values: v.items.slice(0, 12).map(shownText), marks: {}, changed: [], more: v.more + Math.max(0, v.items.length - 12), chars: false }];
    return [];
  });
  const panels = [...had, ...extra].slice(0, 8);
  return panels.length === 0 ? viz : { kind: 'data', panels, hidden: 0 };
}

/** Puts the reference's own words on the lines that say them, when every note finds its line. */
function withNotes(view: View, source: string, notes: ReadonlyArray<string>): View {
  const lines = source.split('\n');
  const at = view.frames.flatMap((f, i) => (SAY.test(lines[f.line - 1] ?? '') ? [i] : []));
  if (at.length !== notes.length) return view;
  const said = new Map(at.map((i, k) => [i, notes[k] as string]));
  return { ...view, frames: view.frames.map((f, i) => (said.has(i) ? { ...f, word: 'Explaining', mark: 'pass', caption: { what: said.get(i) as string, why: '', next: f.caption.next } } : f)) };
}
