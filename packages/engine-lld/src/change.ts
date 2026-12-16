/**
 * L-6: requirement changes the learner can run.
 *
 * A problem's `requirementChanges` are prose. Where one can be expressed as behaviour, an
 * `LldChange` makes it runnable: the operations after the change, and new scenarios (cases and
 * invalid scripts) that only a program with the change passes. The learner changes their own
 * code, runs the v2 scenarios, and still runs the original ones (a change must not break what
 * worked). `designDelta` then compares their classes before and after: which classes were added,
 * which existing ones had to change, and which were left alone. That is the computed open/closed
 * signal; whether the change was made well is the learner's and a reviewer's call.
 */

import type { LldContract } from './contract.js';
import type { CodeClass, CodeMethod } from './fromCode.js';
import type { LldProblem } from './bank/types.js';

export interface LldChange {
  /** The problem id, `lld-NN`. */
  readonly id: string;
  /** Which of the problem's requirementChanges this is (its index), and its text, which must match. */
  readonly index: number;
  readonly change: string;
  /** The operations after the change: the original ones (some may produce new outputs) plus any new ones. */
  readonly ops: LldContract['ops'];
  /** How a script is refused after the change, with any new refusal texts. */
  readonly refusal: string;
  /** Scenarios only a program with the change passes. */
  readonly cases: LldProblem<unknown, unknown>['cases'];
  readonly invalid: LldProblem<unknown, unknown>['invalid'];
}

/** The problem as it is after the change: the v2 scenarios, to pass to `judgeScenarios`. */
export function changedProblem<I, O>(problem: LldProblem<I, O>, change: LldChange): LldProblem<I, O> {
  return { ...problem, cases: change.cases as LldProblem<I, O>['cases'], invalid: change.invalid as LldProblem<I, O>['invalid'] };
}

export interface ClassDelta {
  readonly name: string;
  readonly status: 'added' | 'removed' | 'changed' | 'unchanged';
  /** For changed classes: what differs, in words, each item one fact. */
  readonly differences: ReadonlyArray<string>;
}

export interface DesignDelta {
  readonly classes: ReadonlyArray<ClassDelta>;
  readonly added: number;
  readonly changed: number;
  readonly unchanged: number;
  readonly removed: number;
  /** What the comparison can and cannot see. */
  readonly note: string;
  readonly provenance: 'derived';
}

/** The facts of a method that the readers extract, as comparable text. Lines are left out: moving code is not changing it. */
function methodFacts(m: CodeMethod): string {
  const calls = (m.calls ?? []).map((c) => `${c.via}:${c.field}.${c.method}${c.guarded ? '?' : ''}`).sort();
  const creates = (m.creates ?? []).map((c) => `new ${c.name}${c.returned ? '↩' : ''}`).sort();
  const parts = [
    `params ${(m.params ?? []).length}`,
    `calls ${calls.join(',')}`,
    `creates ${creates.join(',')}`,
    `writes ${[...(m.writes ?? [])].sort().join(',')}`,
    `uses ${[...(m.fieldsUsed ?? [])].sort().join(',')}`,
    `checks ${String((m.typeChecks ?? []).length)}`,
    `throwsOnly ${String(m.throwsOnly === true)}`,
  ];
  return parts.join(' | ');
}

const key = (m: CodeMethod): string => `${m.kind === 'constructor' ? 'constructor' : m.name}${m.isStatic === true ? ' (static)' : ''}`;

/**
 * Compares the learner's classes before and after a change. A class is `changed` when its parent,
 * interfaces, fields or methods differ, or when a method's extracted facts differ (its calls,
 * the objects it creates, the fields it writes or reads, its type checks). An edit inside a method
 * that changes none of those facts (a different constant, a reworded message) is not seen, and
 * the note says so.
 */
export function designDelta(before: ReadonlyArray<CodeClass>, after: ReadonlyArray<CodeClass>): DesignDelta {
  const was = new Map(before.map((c) => [c.name, c]));
  const now = new Map(after.map((c) => [c.name, c]));
  const out: ClassDelta[] = [];
  for (const c of after) {
    const old = was.get(c.name);
    if (old === undefined) {
      out.push({ name: c.name, status: 'added', differences: [] });
      continue;
    }
    const d: string[] = [];
    if ((old.parent ?? null) !== (c.parent ?? null)) d.push(`parent ${old.parent ?? 'none'} → ${c.parent ?? 'none'}`);
    const oi = [...(old.interfaces ?? [])].sort().join(', ');
    const ni = [...(c.interfaces ?? [])].sort().join(', ');
    if (oi !== ni) d.push(`interfaces [${oi}] → [${ni}]`);
    const of = new Set(old.fields.map((f) => f.name));
    const nf = new Set(c.fields.map((f) => f.name));
    for (const f of nf) if (!of.has(f)) d.push(`field ${f} added`);
    for (const f of of) if (!nf.has(f)) d.push(`field ${f} removed`);
    const om = new Map(old.methods.map((m) => [key(m), m]));
    const nm = new Map(c.methods.map((m) => [key(m), m]));
    for (const [k, m] of nm) {
      const o = om.get(k);
      if (o === undefined) d.push(`method ${k} added`);
      else if (methodFacts(o) !== methodFacts(m)) d.push(`method ${k} changed (what it calls, creates, writes or reads)`);
    }
    for (const k of om.keys()) if (!nm.has(k)) d.push(`method ${k} removed`);
    out.push({ name: c.name, status: d.length > 0 ? 'changed' : 'unchanged', differences: d });
  }
  for (const c of before) if (!now.has(c.name)) out.push({ name: c.name, status: 'removed', differences: [] });
  const count = (s: ClassDelta['status']): number => out.filter((x) => x.status === s).length;
  return {
    classes: out,
    added: count('added'),
    changed: count('changed'),
    unchanged: count('unchanged'),
    removed: count('removed'),
    note: 'Compared from the classes Odyssey reads in your code: classes, parents, interfaces, fields, methods, and what each method calls, creates, writes and reads. An edit inside a method that changes none of these (a constant, a message) is not seen.',
    provenance: 'derived',
  };
}
