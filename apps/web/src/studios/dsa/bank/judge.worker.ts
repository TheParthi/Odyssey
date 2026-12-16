/// <reference lib="webworker" />
import type { AlgorithmDef, GrowthReport, JudgeReport, LearnerTrace } from '@odyssey/engine-dsa/algo';
// The judge itself, imported from its own module: the package's index also imports the whole
// registry, and this worker should download only the one problem it is judging.
import { judge, measureGrowth, traceLearnerAnyStyle } from '../../../../../../packages/engine-dsa/src/algo/judge/index.js';
import { runTraced } from '@odyssey/learner-js';
import { JUDGE_SOURCES } from './judge-sources.generated.js';

type Def = AlgorithmDef<unknown, unknown>;
type Mod = Record<string, unknown>;

/** One lazily loaded chunk per batch file (and per core algorithm file): see judge-sources.test.ts. */
const LOADERS: Readonly<Record<string, () => Promise<Mod>>> = {
  ...import.meta.glob<Mod>('../../../../../../packages/engine-dsa/src/algo/batch-*.ts'),
  ...import.meta.glob<Mod>('../../../../../../packages/engine-dsa/src/algo/algorithms/*.ts'),
};

async function loadDef(id: string): Promise<Def | undefined> {
  const file = JUDGE_SOURCES[id];
  if (file === undefined) return undefined;
  const key = Object.keys(LOADERS).find((k) => k.endsWith(`/algo/${file}`));
  if (file === 'registry' || key === undefined) {
    const { ALGORITHM_BY_ID } = await import('@odyssey/engine-dsa/algo');
    return ALGORITHM_BY_ID.get(id) as Def | undefined;
  }
  const mod = await (LOADERS[key] as () => Promise<Mod>)();
  for (const v of Object.values(mod)) {
    if (Array.isArray(v)) {
      const hit = (v as Def[]).find((d) => d.id === id);
      if (hit !== undefined) return hit;
    } else if ((v as Def | null)?.id === id) return v as Def;
  }
  return undefined;
}

/**
 * Judges, measures and traces the learner's JavaScript off the main thread, with the DSA engine's
 * own judge (`engine-dsa/src/algo/judge`). The engine stops runaway loops by counting steps; this
 * worker exists so the page can also terminate a run outright (see JudgePanel's timeout).
 *
 * As in the playground worker, network and storage are switched off to make accidents loud. It
 * is not a security sandbox: the learner is running their own code in their own browser.
 */

export type JudgeRequest =
  | { readonly id: number; readonly op: 'judge'; readonly problem: string; readonly source: string }
  | { readonly id: number; readonly op: 'growth'; readonly problem: string; readonly source: string }
  | { readonly id: number; readonly op: 'trace'; readonly problem: string; readonly source: string; readonly raw: Readonly<Record<string, string>>; /** One picture with everything the step held, for the simulation workspace. */ readonly together?: boolean };

export type JudgeResponse =
  /** The problem is loaded and the learner's code is about to run: the page's time limit starts here. */
  | { readonly id: number; readonly op: 'started' }
  | { readonly id: number; readonly op: 'judge'; readonly report: JudgeReport }
  | { readonly id: number; readonly op: 'growth'; readonly report: GrowthReport }
  | { readonly id: number; readonly op: 'trace'; readonly trace: LearnerTrace }
  | { readonly id: number; readonly op: 'fault'; readonly message: string };

const scope = self as unknown as DedicatedWorkerGlobalScope & Record<string, unknown>;
for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB']) {
  try {
    Object.defineProperty(scope, name, {
      configurable: false,
      get() {
        throw new Error(`${name} is switched off while your code is judged: it runs without network or storage access.`);
      },
    });
  } catch {
    // A property the platform will not let us redefine stays as it is; nothing claims otherwise.
  }
}

scope.onmessage = async (e: MessageEvent<JudgeRequest>) => {
  const req = e.data;
  const def = await loadDef(req.problem);
  if (def === undefined) {
    scope.postMessage({ id: req.id, op: 'fault', message: `There is no problem ${req.problem} in this build.` } satisfies JudgeResponse);
    return;
  }
  scope.postMessage({ id: req.id, op: 'started' } satisfies JudgeResponse);
  try {
    const res: JudgeResponse =
      req.op === 'judge'
        ? { id: req.id, op: 'judge', report: judge(def, req.source) }
        : req.op === 'growth'
          ? { id: req.id, op: 'growth', report: measureGrowth(def, req.source) }
          : { id: req.id, op: 'trace', trace: traceLearnerAnyStyle(def, req.source, req.raw, runTraced, { together: req.together === true }) };
    scope.postMessage(res);
  } catch (err) {
    scope.postMessage({ id: req.id, op: 'fault', message: err instanceof Error ? `${err.name}: ${err.message}` : String(err) } satisfies JudgeResponse);
  }
};
