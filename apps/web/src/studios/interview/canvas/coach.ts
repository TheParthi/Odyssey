import type { CheckResult, ComponentEval, Design, Targets, Validation, Verdict } from '@odyssey/engine-sysdesign';
import { updateComponent } from './edit.js';
import { nameOf, PART, putPart } from './parts.js';
import { fmt, ms, nines } from './verdicts.js';

/**
 * The studio's guide: the one thing to do next, why, and (when it is a single step) a button that
 * does it. It decides nothing about the design itself. What is wrong comes from the engine's
 * `validateDesign()` and `check()`; this puts the first of those things in plain words.
 */
export interface Advice {
  readonly tone: 'next' | 'problem' | 'done';
  readonly say: string;
  readonly why: string;
  readonly fix?: { readonly label: string; readonly design: Design };
  /** The part it is about, so the board can point at it. */
  readonly part?: string;
}

/** Copies needed so the part is no busier than `headroom` with what reaches it now. */
export function copiesFor(e: ComponentEval, replicas: number, headroom: number): number {
  return e.utilisation <= 0 ? replicas : Math.max(1, Math.ceil((replicas * e.utilisation) / headroom - 1e-9));
}

const count = (n: number): string => `${fmt(n)} ${n === 1 ? 'copy' : 'copies'}`;

/** Fewer copies where far more run than the traffic needs, never below two. Null when there is nothing to take away. */
export function trimmed(design: Design, result: CheckResult, headroom: number): Design | null {
  let d = design;
  for (const e of result.atPeak.components) {
    const c = design.components.find((x) => x.id === e.id);
    if (c === undefined || c.kind === 'client' || e.rps <= 0) continue;
    const need = Math.max(2, copiesFor(e, c.replicas, headroom));
    if (need < c.replicas) d = updateComponent(d, c.id, { replicas: need });
  }
  return d === design ? null : d;
}

export function coach(design: Design, starter: Design, targets: Targets, validation: Validation, result: CheckResult | null): Advice {
  const headroom = targets.headroom ?? 0.8;
  const find = (id: string | undefined) => design.components.find((c) => c.id === id);
  const others = design.components.filter((c) => c.id !== design.entry);
  const entry = find(design.entry);

  if (others.length === 0) {
    return { tone: 'next', say: 'Add the first part: something to receive the requests.', why: 'Your users need one door to come in by. Press Load balancer or Gateway below, or drag it onto the board.' };
  }
  const error = validation.problems.find((p) => p.severity === 'error');
  if (error !== undefined) return { tone: 'problem', say: 'Something on the board needs fixing first.', why: error.message, ...(error.component === undefined ? {} : { part: error.component }) };
  if (entry !== undefined && !design.links.some((l) => l.from === entry.id)) {
    return { tone: 'next', say: `Connect ${nameOf(entry)} to the first part.`, why: `Press the round dot beside ${nameOf(entry)}, then press the part the requests should go to.`, part: entry.id };
  }
  const alone = validation.problems.find((p) => p.code === 'unreached');
  const lonely = find(alone?.component);
  if (lonely !== undefined) return { tone: 'next', say: `Nothing is connected to ${nameOf(lonely)} yet.`, why: 'Press the round dot beside the part that should send to it, then press this one.', part: lonely.id };

  const has = (kind: string) => design.components.some((c) => c.kind === kind);
  const last = design.components.at(-1)?.id ?? design.entry;
  for (const kind of ['service', 'worker'] as const) {
    if (starter.components.some((c) => c.kind === kind) && !has('service') && !has('worker')) {
      return { tone: 'next', say: `Add ${kind === 'service' ? 'an app server' : 'a worker'}. Nothing does the work yet.`, why: PART[kind].job, fix: { label: `Add it after ${nameOf(find(last) ?? design.components[0]!)}`, design: putPart(design, starter, kind, last).design } };
    }
  }
  if (result === null) return { tone: 'problem', say: 'This design could not be checked.', why: 'Undo your last change and try again.' };

  const bad = result.verdicts.filter((v) => v.status === 'not-met');
  const pick = (t: Verdict['target'], from: ReadonlyArray<Verdict> = bad) => from.find((v) => v.target === t);
  const evalOf = (id: string | undefined) => result.atPeak.components.find((e) => e.id === id);

  const need = pick('capability');
  if (need !== undefined) {
    const kind = String(need.evidence['kind']) as keyof typeof PART;
    const why = targets.capabilities?.find((c) => c.kind === kind)?.why ?? PART[kind].job;
    return { tone: 'next', say: `This system needs a ${PART[kind].name.toLowerCase()}.`, why: `${PART[kind].job} Here: ${why}.` };
  }

  const more = (v: Verdict): Advice | null => {
    const [c, e] = [find(v.component), evalOf(v.component)];
    if (c === undefined || e === undefined) return null;
    const n = copiesFor(e, c.replicas, headroom);
    if (n <= c.replicas) return null;
    const each = e.capacity / Math.max(1, e.instances);
    return {
      tone: 'problem',
      say: e.saturated ? `${nameOf(c)} is overloaded.` : `${nameOf(c)} is nearly full.`,
      why: `${fmt(e.rps)} requests arrive every second. One copy can serve ${fmt(each)}, and you have ${count(c.replicas)}. ${fmt(n)} would carry it with room to spare.`,
      fix: { label: `Use ${count(n)}`, design: updateComponent(design, c.id, { replicas: n }) },
      part: c.id,
    };
  };
  const capacity = pick('capacity');
  if (capacity !== undefined) {
    const a = more(capacity);
    if (a !== null) return a;
  }
  const single = result.verdicts.find((v) => v.target === 'reliability');
  const one = find(single?.component);
  if (one !== undefined) {
    return { tone: 'problem', say: `There is only one ${nameOf(one)}. If it stops, everything stops.`, why: 'Every request goes through it. A second copy keeps the system running when one breaks.', fix: { label: 'Use 2 copies', design: updateComponent(design, one.id, { replicas: one.replicas + 1 }) }, part: one.id };
  }
  const down = pick('availability');
  const weak = find(down?.component);
  if (down !== undefined && weak !== undefined) {
    return { tone: 'problem', say: `It is up ${nines(result.atPeak.availability)} of the time. It must be up ${nines(targets.availability)}.`, why: `The weakest part is ${nameOf(weak)}. One more copy makes it less likely that all of them are down together.`, fix: { label: `Use ${count(weak.replicas + 1)}`, design: updateComponent(design, weak.id, { replicas: weak.replicas + 1 }) }, part: weak.id };
  }
  const behind = pick('backlog');
  if (behind !== undefined) {
    const a = more(behind);
    if (a !== null) return { ...a, say: `The queue keeps growing: ${nameOf(find(a.part)!)} cannot keep up.` };
  }
  const slow = pick('latency') ?? pick('component-latency');
  if (slow !== undefined) {
    const c = find(slow.component);
    return { tone: 'problem', say: `An answer takes ${ms(result.atPeak.latencyMs)}. It must take ${ms(targets.latencyMs)} or less.`, why: c === undefined ? slow.says : `Most of the wait is at ${nameOf(c)}. Put a cache in front of it, or hand slow work to a queue so the user does not wait for it.`, ...(c === undefined ? {} : { part: c.id }) };
  }
  const nearly = pick('capacity', result.verdicts.filter((v) => v.status === 'at-risk'));
  if (nearly !== undefined) {
    const a = more(nearly);
    if (a !== null) return a;
  }
  const cost = pick('cost');
  if (cost !== undefined) {
    const less = trimmed(design, result, headroom);
    const c = find(cost.component);
    return {
      tone: 'problem',
      say: 'It works, but it costs too much.',
      why: less !== null ? 'Some parts have far more copies than the traffic needs.' : `The most expensive part is ${c === undefined ? 'the largest one' : nameOf(c)}. Send it fewer requests: a cache in front answers many of them, and a link can carry less than 100%.`,
      ...(less === null ? {} : { fix: { label: 'Remove the spare copies', design: less } }),
      ...(c === undefined ? {} : { part: c.id }),
    };
  }
  return { tone: 'done', say: 'Your design meets every goal.', why: 'Now try to break it. Press a part and switch it off, or send more traffic, and see what happens.' };
}
