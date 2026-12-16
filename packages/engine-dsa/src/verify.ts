import { ProgramFaultError, runProgram } from './engine.js';
import { height, inOrder } from './invariants.js';
import type { DsaProgram } from './program.js';
import type { Snapshot, StructureId } from './types.js';

export type OpsVerdict =
  | { readonly kind: 'pass'; readonly message: string; readonly shape: string }
  | {
      readonly kind: 'fail';
      readonly message: string;
      readonly yours: string;
      readonly wanted: string;
    }
  | { readonly kind: 'fault'; readonly message: string; readonly remedy?: string }
  | { readonly kind: 'refused'; readonly message: string; readonly reason: string };

/**
 * Mark a `write-operations` exercise by executing it.
 *
 * `AC-MVP-06` forbids grading by text comparison, and this is the data-structure half of that
 * rule. The learner's operations **and** the reference operations are both run against the same
 * engine from the same empty starting state, and the two resulting structures are compared in a
 * canonical form that ignores allocation order. A learner who reaches the right structure by a
 * different sequence passes, and should.
 *
 * What is compared is the *shape and contents*, not the cost: two different routes to the same
 * tree legitimately cost different numbers of comparisons, and failing someone for taking the
 * scenic route would be grading the wrong thing. Where an exercise is about cost, the exercise
 * carries an `expectedCounter` and that is checked separately.
 */
export function verifyOperations(
  structure: StructureId,
  learnerSource: string,
  referenceOps: ReadonlyArray<string>,
): OpsVerdict {
  const reference = execute({ structure, source: referenceOps.join('\n') });
  if (reference.kind !== 'ok') {
    return {
      kind: 'fault',
      message: 'The reference operations for this exercise did not run. That is our bug, not yours.',
    };
  }

  const learner = execute({ structure, source: learnerSource });
  if (learner.kind === 'fault') {
    return {
      kind: 'fault',
      message: learner.message,
      ...(learner.remedy === undefined ? {} : { remedy: learner.remedy }),
    };
  }
  if (learner.kind === 'refused') {
    return {
      kind: 'refused',
      message: 'The engine declined one of your operations rather than guess at it.',
      reason: learner.reason,
    };
  }

  if (learner.shape === reference.shape && learner.answer === reference.answer) {
    return {
      kind: 'pass',
      message: 'That produces the structure the exercise asked for.',
      shape: learner.shape,
    };
  }

  return {
    kind: 'fail',
    message:
      learner.shape === reference.shape
        ? 'The structure is right, but the operations did not answer the question the exercise asked.'
        : 'That runs, but the structure it leaves behind is not the one the exercise asked for.',
    yours: learner.shape,
    wanted: reference.shape,
  };
}

type Outcome =
  | { kind: 'ok'; shape: string; answer: string }
  | { kind: 'fault'; message: string; remedy?: string }
  | { kind: 'refused'; reason: string };

function execute(program: DsaProgram): Outcome {
  try {
    const run = runProgram(program);
    const refusal = run.result.refusals[0];
    if (refusal !== undefined) return { kind: 'refused', reason: refusal.reason };
    const last = run.result.timeline.steps.at(-1);
    if (last === undefined) {
      return { kind: 'fault', message: 'Those operations produced no steps at all.' };
    }
    return {
      kind: 'ok',
      shape: canonical(last.state.value.snapshot),
      answer: String(run.result.output.value.answer),
    };
  } catch (err) {
    if (err instanceof ProgramFaultError) {
      return {
        kind: 'fault',
        message: err.fault.message,
        ...(err.fault.remedy === undefined ? {} : { remedy: err.fault.remedy }),
      };
    }
    return { kind: 'fault', message: 'The engine failed to run those operations.' };
  }
}

/**
 * A comparable description of a structure.
 *
 * Node ids are allocation order and carry no meaning to a learner, so they are not part of it.
 * For a tree the nesting **is** part of it: lesson 5 asks for a particular height, so two trees
 * with identical contents and different shapes are genuinely different answers.
 */
export function canonical(s: Snapshot): string {
  if (s.kind === 'array') {
    const values = s.cells.filter((c) => c.index < s.length).map((c) => String(c.value ?? ''));
    return `array[${values.join(',')}]`;
  }
  if (s.kind === 'list') {
    const byId = new Map(s.nodes.map((n) => [n.id, n]));
    const out: string[] = [];
    const seen = new Set<number>();
    let at = s.head;
    while (at !== null && !seen.has(at)) {
      seen.add(at);
      const node = byId.get(at);
      if (node === undefined) break;
      out.push(String(node.value));
      at = node.next;
    }
    return `list[${out.join('>')}]`;
  }
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const seen = new Set<number>();
  const shape = (id: number | null): string => {
    if (id === null) return '.';
    if (seen.has(id)) return '!cycle';
    seen.add(id);
    const node = byId.get(id);
    if (node === undefined) return '.';
    return `(${String(node.value)} ${shape(node.left)} ${shape(node.right)})`;
  };
  return `tree${shape(s.root)}|h${String(height(s))}|io[${inOrder(s).join(',')}]`;
}
