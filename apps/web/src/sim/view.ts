import { STATE_WORD, deriveRun, type SimFrame } from './model.js';
import { PillarScene } from './PillarScene.js';
import { deriveStructure, type StructStep } from './structure.js';
import { framing } from './world.js';
import { WorldScene } from './WorldScene.js';

/** What the workspace needs to know about one step, whichever scene draws it. */
export interface ViewFrame {
  readonly line: number;
  /** All the lines to light, when a step covers more than one (a whole SQL clause). */
  readonly lines?: ReadonlyArray<number>;
  readonly vars: ReadonlyArray<{ readonly name: string; readonly text: string; readonly changed: boolean }>;
  readonly word: string;
  readonly stats: ReadonlyArray<readonly [string, string]>;
  /** Variables the scene shows as pointers: listed first. */
  readonly pointers: ReadonlyArray<string>;
  readonly mark: 'pass' | 'swap' | null;
  readonly caption: { readonly what: string; readonly why: string; readonly next: string };
  /** The picture in words, for the canvas's accessible name. */
  readonly summary: string;
  /** How long the step stays on screen at normal speed, when its sentence needs its own time. */
  readonly hold?: number;
}

export interface Scene {
  /** Shows step `at`, moving there over `ms` (0 shows it at once). */
  show(at: number, ms: number): void;
  refreshTheme(): void;
  destroy(): void;
}

export interface View {
  readonly frames: ReadonlyArray<ViewFrame>;
  readonly legend: ReadonlyArray<readonly [string, string]>;
  readonly scene: (canvas: HTMLCanvasElement) => Scene;
}

/**
 * Chooses the scene for a run. A run whose whole story is one row of numbers gets the pillars,
 * with comparisons, swaps and passes; everything else gets the scene of its structures.
 */
export function viewOf(source: string, steps: ReadonlyArray<StructStep>): View {
  const pillars = deriveRun(source, steps);
  const structure = deriveStructure(source, steps);
  if (pillars.refusal === null && pillars.frames.length > 0 && structure.deepest === 1 && (pillars.isSort || !structure.rich)) return pillarView(pillars);
  const views = framing(structure.frames.map((f) => f.world), structure.bounds);
  const told = structure.frames.map((f, i) => {
    // Say what comes next only when the next step is a visible change.
    const n = structure.frames[i + 1];
    return n !== undefined && n.notable && n.word !== 'Finished' && f.caption.next === '' ? { ...f, caption: { ...f.caption, next: `Next: ${n.caption.what}` } } : f;
  });
  return {
    frames: told.map((f) => ({
      line: f.line,
      vars: f.vars,
      word: f.word,
      stats: structure.recursive ? [['Calls running', String(f.depth)]] : [],
      pointers: f.pointers,
      mark: f.notable && f.word !== 'Finished' ? 'swap' : null,
      caption: f.caption,
      summary: f.world.titles.filter((t) => t.key.endsWith('#t')).map((t) => `${t.text}${t.note === undefined ? '' : `, ${t.note}`}`).join('; '),
    })),
    legend: [
      ['compare', 'Looking here'],
      ['swap', 'Just changed'],
      ...(structure.frames.some((f) => f.world.objs.some((o) => o.role === 'done')) ? ([['fixed', 'Done']] as const) : []),
    ],
    scene: (canvas) => {
      const s = new WorldScene(canvas, structure.bounds);
      return { show: (at, ms) => s.setWorld(structure.frames[at]!.world, ms, views[at]!), refreshTheme: () => s.refreshTheme(), destroy: () => s.destroy() };
    },
  };
}

function pillarView(run: ReturnType<typeof deriveRun>): View {
  const end = run.frames[run.frames.length - 1];
  const swaps = (end?.swaps ?? 0) > 0;
  const stats = (f: SimFrame): Array<readonly [string, string]> => [
    ...(run.hasPasses ? ([['Pass', String(f.pass)]] as const) : []),
    ...((end?.comparisons ?? 0) > 0 ? ([['Comparisons', String(f.comparisons)]] as const) : []),
    ...(swaps ? ([['Swaps', String(f.swaps)]] as const) : []),
    ...(run.isSort ? ([['Finished', `${String(f.fixed.filter(Boolean).length)} of ${String(f.items.length)}`]] as const) : []),
  ];
  return {
    frames: run.frames.map((f) => ({
      line: f.line,
      vars: f.vars,
      word: STATE_WORD[f.primary],
      stats: stats(f),
      pointers: f.pointers.flatMap((p) => p.label.split(/[+-]/).filter((w) => /[A-Za-z_]/.test(w))),
      mark: f.events.some((e) => e.type === 'PASS_COMPLETED') ? 'pass' : f.events.some((e) => e.type === 'SWAP_COMPLETED') ? 'swap' : null,
      caption: f.caption,
      summary: `The list is ${f.items.map((x) => x.value).join(', ')}.`,
    })),
    legend: [['compare', 'Comparing'], ['read', 'Reading'], ...(run.frames.some((f) => f.active?.role === 'write') ? ([['write', 'Writing']] as const) : []), ...(swaps ? ([['swap', 'Swapping']] as const) : []), ...(run.isSort ? ([['fixed', 'Finished']] as const) : [])],
    scene: (canvas) => {
      const s = new PillarScene(canvas);
      const values = run.frames.flatMap((f) => [...f.items.map((x) => x.value), ...(f.held === null ? [] : [f.held.value])]);
      s.setRange(Math.min(0, ...values), Math.max(1, ...values), run.frames.find((f) => f.held !== null)?.held?.name ?? null);
      return { show: (at, ms) => s.setFrame(run.frames[at]!, ms), refreshTheme: () => s.refreshTheme(), destroy: () => s.destroy() };
    },
  };
}
