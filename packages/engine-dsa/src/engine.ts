import type {
  Engine,
  ExecutionResult,
  ProgramFault,
  Provenance,
  Refusal,
  Step,
} from '@odyssey/contracts';
import { mintReal } from '@odyssey/provenance/mint';
import { height, inOrder } from './invariants.js';
import { parseProgram, type DsaProgram, type Op } from './program.js';
import { Recorder } from './recorder.js';
import { DynArray } from './structures/array.js';
import { LinkedList } from './structures/list.js';
import { Bst } from './structures/tree.js';
import { ENGINE_ID, type DsaOutcome, type Frame } from './types.js';

export interface DsaRun {
  readonly result: ExecutionResult<Frame, DsaOutcome>;
  readonly labels: ReadonlyArray<string>;
}

export class ProgramFaultError extends Error {
  constructor(readonly fault: ProgramFault) {
    super(fault.message);
    this.name = 'ProgramFaultError';
  }
}

/**
 * The reference engine.
 *
 * Everything it reports as `real` is a residue of work it actually did: counters incremented at
 * the comparison and assignment sites, and a state snapshot taken after each primitive step.
 * It never fills in a number it did not reach by counting, and it never produces a frame for a
 * state it did not pass through — see `refusals` below, which is where it declines instead.
 */
export class DsaEngine implements Engine<DsaProgram, Frame, DsaOutcome> {
  readonly id = ENGINE_ID;
  readonly domain = 'dsa';
  /** ADR-0008 §6. The layout the interface draws is `derived`, and not this engine's to mint. */
  readonly ownedProvenance: ReadonlyArray<Provenance> = ['real'];

  async prepare(): Promise<void> {
    // Nothing to download, compile or seed. Stated rather than silently absent: this is the
    // honest asymmetry with SQL Studio's 3 MB WASM opt-in (ADR-0015 decision 1).
  }

  async execute(program: DsaProgram): Promise<ExecutionResult<Frame, DsaOutcome>> {
    return Promise.resolve(runProgram(program).result);
  }
}

/**
 * Run a program synchronously. Exported for the worker and for tests, which run it in Node with
 * no browser involved at all — `Q-G9`'s "engines independently testable without the UI".
 */
export function runProgram(program: DsaProgram): DsaRun {
  const parsed = parseProgram(program);
  if (parsed.fault !== undefined) throw new ProgramFaultError(parsed.fault);

  const rec = new Recorder();
  const refusals: Refusal[] = [];
  let answer: number | boolean | null = null;
  const notes: string[] = [];

  const refuse = (op: Op, reason: string): void => {
    refusals.push({
      step: rec.recorded.length,
      label: `${op.verb} ${op.args.join(' ')}`.trim(),
      reason,
    });
  };

  if (program.structure === 'array') {
    const a = new DynArray(rec);
    for (const op of parsed.ops) {
      const [x, y] = op.args;
      switch (op.verb) {
        case 'append':
          if (x !== undefined) a.append(x);
          break;
        case 'insert':
          if (x === undefined || y === undefined) break;
          if (x < 0 || x > a.length) {
            refuse(
              op,
              `index ${String(x)} is outside 0–${String(a.length)}, and an array cannot have a hole in it. Nothing was inserted.`,
            );
            break;
          }
          a.insertAt(x, y);
          break;
        case 'remove':
          if (x === undefined) break;
          if (x < 0 || x >= a.length) {
            refuse(
              op,
              `index ${String(x)} is outside the ${String(a.length)} element(s) that exist, so there is nothing there to remove.`,
            );
            break;
          }
          a.removeAt(x);
          break;
        case 'get':
          if (x === undefined) break;
          if (x < 0 || x >= a.length) {
            refuse(
              op,
              `index ${String(x)} is outside the ${String(a.length)} element(s) that exist. A real array would hand back whatever happened to be in memory; this engine declines rather than invent a value.`,
            );
            break;
          }
          answer = a.get(x);
          break;
        case 'set':
          if (x === undefined || y === undefined) break;
          if (x < 0 || x >= a.length) {
            refuse(op, `index ${String(x)} is outside the ${String(a.length)} element(s) that exist.`);
            break;
          }
          a.set(x, y);
          break;
        case 'find':
          if (x !== undefined) answer = a.linearSearch(x);
          break;
        case 'bsearch': {
          if (x === undefined) break;
          const vals = a.values;
          const sorted = vals.every((v, i) => i === 0 || (vals[i - 1] ?? v) <= v);
          if (!sorted) {
            refuse(
              op,
              `binary search is only meaningful on a sorted array, and this one is not sorted. Running it anyway would produce a confident wrong answer, so it was not run.`,
            );
            break;
          }
          answer = a.binarySearch(x);
          break;
        }
        default:
          break;
      }
    }
    notes.push(`array holds [${a.values.join(', ')}] in ${String(a.capacity)} slot(s)`);
  } else if (program.structure === 'list') {
    const l = new LinkedList(rec);
    for (const op of parsed.ops) {
      const [x] = op.args;
      if (x === undefined) continue;
      if (op.verb === 'push_front') l.pushFront(x);
      else if (op.verb === 'push_back') l.pushBack(x);
      else if (op.verb === 'find') answer = l.find(x);
      else if (op.verb === 'delete') answer = l.delete(x);
    }
    notes.push(`list holds [${l.values.join(' → ')}]`);
  } else {
    const t = new Bst(rec);
    for (const op of parsed.ops) {
      const [x] = op.args;
      if (x === undefined) continue;
      if (op.verb === 'insert') t.insert(x);
      else if (op.verb === 'search') answer = t.search(x);
      else if (op.verb === 'delete') answer = t.delete(x);
      else if (op.verb === 'delete_naive') answer = t.deleteNaive(x);
    }
    const last = rec.recorded.at(-1)?.frame.snapshot;
    if (last !== undefined && last.kind === 'tree') {
      notes.push(`in-order walk: ${inOrder(last).join(', ')}`);
      notes.push(`height ${String(height(last))} edge(s)`);
    }
  }

  const recorded = rec.recorded;
  const executedAt = new Date().toISOString();
  const steps: ReadonlyArray<Step<Frame>> = recorded.map((r, index) => ({
    index,
    label: r.label,
    state: mintReal(r.frame, ENGINE_ID, executedAt),
  }));

  const outcome: DsaOutcome = {
    answer,
    note: notes.join(' · '),
    finalCounters: rec.counters,
    intact: rec.intact,
  };

  return {
    labels: recorded.map((r) => r.label),
    result: {
      output: mintReal(outcome, ENGINE_ID, executedAt),
      timeline: {
        steps,
        /**
         * True, and it matters. Every frame is retained, so stepping backwards is a seek rather
         * than a re-execution — the affordance SQL Studio's streaming result cannot offer.
         */
        reversible: true,
      },
      refusals,
    },
  };
}
