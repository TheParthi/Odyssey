import { extractClasses } from '@odyssey/learner-js';

/**
 * Watches a design at work: which objects are made, who calls whom with what, what comes back,
 * and what every object holds afterwards. It runs the program for real, inside the simulation
 * worker, with each class's methods wrapped. The program is also run unwatched; if the two
 * outputs differ, watching changed something and nothing is shown.
 */

export interface ObjState {
  readonly id: number;
  readonly cls: string;
  /** Public fields, as text. An object held by another is named, not copied. */
  readonly fields: ReadonlyArray<readonly [string, string]>;
  /** What its lists and maps hold: the field, then its last few entries as name and value. A list's entries have no name. */
  readonly inside?: ReadonlyArray<readonly [string, ReadonlyArray<readonly [string, string]>]>;
}

export type ObjEvent =
  | { readonly kind: 'op'; readonly index: number; readonly text: string }
  | { readonly kind: 'new'; readonly id: number }
  /** `from` is null when the program itself, not an object, makes the call. */
  | { readonly kind: 'call'; readonly from: number | null; readonly to: number; readonly method: string; readonly args: string }
  | { readonly kind: 'return'; readonly from: number | null; readonly to: number; readonly method: string; readonly value: string; readonly threw: boolean };

export interface ObjStep {
  readonly event: ObjEvent;
  /** Line of the method (or class) the event is about; null when unknown. */
  readonly line: number | null;
  /** Objects that are new or hold something different from the step before. */
  readonly changed: ReadonlyArray<ObjState>;
}

export type ObjectsRun =
  | { readonly kind: 'ok'; readonly steps: ReadonlyArray<ObjStep>; readonly output: string; readonly cut: boolean; readonly skipped: ReadonlyArray<string> }
  | { readonly kind: 'refused'; readonly heading: string; readonly message: string };

const MAX_STEPS = 600;
/** How many entries of a list or map are told; the latest ones. */
const INSIDE = 8;
const clip = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

type Maker = (...hooks: unknown[]) => unknown;

/** The program's `simulate`, compiled fresh. */
function compile(code: string, hook: unknown): (script: unknown) => unknown {
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  const f = (new Function('__ody', `"use strict";\n${code}\n;return typeof simulate === 'function' ? simulate : undefined;`) as Maker)(hook);
  if (typeof f !== 'function') throw new Error('There is no function named simulate.');
  return f as (script: unknown) => unknown;
}

/** The list of operations in a script: the script itself, or the field that holds it. */
function opsOf(script: unknown): { list: unknown[]; put: (l: unknown[]) => unknown } | null {
  if (Array.isArray(script)) return { list: script, put: (l) => l };
  if (typeof script !== 'object' || script === null) return null;
  for (const [k, v] of Object.entries(script)) {
    if (Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'object' && x !== null && 'op' in x)) return { list: v, put: (l) => ({ ...script, [k]: l }) };
  }
  return null;
}

/** `insert: coin 25`, from `{ op: 'insert', coin: 25 }`. */
export function opText(op: unknown): string {
  if (typeof op !== 'object' || op === null) return String(op);
  const { op: name, ...rest } = op as Record<string, unknown>;
  const parts = Object.entries(rest).map(([k, v]) => `${k} ${typeof v === 'string' ? v : clip(JSON.stringify(v) ?? '', 40)}`);
  const head = typeof name === 'string' ? name : 'step';
  return clip(parts.length === 0 ? head : `${head}: ${parts.join(', ')}`, 90);
}

export function recordObjects(source: string, script: unknown): ObjectsRun {
  const ex = extractClasses(source);
  if (!ex.ok) return { kind: 'refused', heading: 'The code could not be read.', message: ex.message };
  const names = ex.classes.map((c) => c.name).filter((n) => /^[A-Za-z_$][\w$]*$/.test(n));
  if (names.length === 0) return { kind: 'refused', heading: 'There are no objects to watch yet.', message: 'The animation shows objects of your classes working together. Declare a class first.' };
  const lines = new Map<string, number>();
  for (const c of ex.classes) {
    lines.set(c.name, c.line);
    for (const m of c.methods) if (!lines.has(`${c.name}.${m.name}`)) lines.set(`${c.name}.${m.name}`, m.line);
  }

  let expected: string;
  try {
    expected = JSON.stringify(compile(source, null)(structuredClone(script))) ?? 'undefined';
  } catch (e) {
    return { kind: 'refused', heading: 'The program stopped with an error.', message: e instanceof Error ? e.message : String(e) };
  }

  const steps: ObjStep[] = [];
  const ids = new Map<object, number>();
  const all: object[] = [];
  const last = new Map<number, string>();
  const skipped: string[] = [];
  const stack: number[] = [];
  let cut = false;

  const nameOf = (o: object) => (o.constructor as { name?: string } | undefined)?.name ?? 'object';
  const idOf = (o: object): number => {
    let id = ids.get(o);
    if (id === undefined) {
      ids.set(o, (id = ids.size));
      all.push(o);
    }
    return id;
  };
  const known = (v: object): boolean => names.includes(nameOf(v));
  const say = (v: unknown, room: number): string => {
    if (v === null) return 'null';
    if (v === undefined) return 'nothing';
    if (typeof v === 'string') return clip(v, room);
    if (typeof v === 'function') return 'a function';
    if (typeof v !== 'object') return clip(String(v), room);
    if (known(v)) return `${nameOf(v)} ${String(idOf(v) + 1)}`;
    if (v instanceof Map || v instanceof Set) return v.size === 0 ? 'empty' : `${String(v.size)} ${v.size === 1 ? 'entry' : 'entries'}`;
    if (Array.isArray(v)) return v.length === 0 ? 'empty' : v.length <= 4 && v.every((x) => typeof x !== 'object' || x === null) ? clip(v.map((x) => say(x, 12)).join(', '), room) : `${String(v.length)} ${v.length === 1 ? 'item' : 'items'}`;
    return clip(
      Object.entries(v)
        .slice(0, 3)
        .map(([k, x]) => `${k} ${say(x, 12)}`)
        .join(', '),
      room,
    );
  };
  const entriesOf = (v: unknown): Array<readonly [string, string]> | null => {
    const last = <T,>(it: Iterable<T>): T[] => [...it].slice(-INSIDE);
    if (v instanceof Map) return last(v as Map<unknown, unknown>).map(([k, x]) => [say(k, 22), say(x, 22)] as const);
    if (v instanceof Set || Array.isArray(v)) return last(v as Iterable<unknown>).map((x) => ['', say(x, 22)] as const);
    return null;
  };
  const changes = (): ObjState[] => {
    const out: ObjState[] = [];
    // `all` can grow while it is read: naming a held object gives it a number.
    for (let i = 0; i < all.length; i++) {
      const o = all[i] as object;
      const fields = Object.keys(o).map((k) => [k, say((o as Record<string, unknown>)[k], 22)] as const);
      const inside = Object.keys(o).flatMap((k) => {
        const e = entriesOf((o as Record<string, unknown>)[k]);
        return e === null || e.length === 0 ? [] : [[k, e] as const];
      });
      const text = JSON.stringify([fields, inside]);
      if (last.get(i) === text) continue;
      last.set(i, text);
      out.push({ id: i, cls: nameOf(o), fields, inside });
    }
    return out;
  };
  const add = (event: ObjEvent, line: number | null): void => {
    if (steps.length >= MAX_STEPS) {
      cut = true;
      return;
    }
    steps.push({ event, line, changed: changes() });
  };

  const hook = {
    skip: (n: string) => skipped.push(n),
    cls: (C: new (...a: unknown[]) => object, n: string) => {
      for (const k of Object.getOwnPropertyNames(C.prototype)) {
        if (k === 'constructor') continue;
        const d = Object.getOwnPropertyDescriptor(C.prototype, k);
        if (d === undefined || typeof d.value !== 'function') continue;
        const f = d.value as (...a: unknown[]) => unknown;
        // A generator or async method answers later: wrapping it would claim an answer it has not given.
        if (f.constructor.name !== 'Function') continue;
        (C.prototype as Record<string, unknown>)[k] = function (this: unknown, ...a: unknown[]) {
          if (typeof this !== 'object' || this === null) return f.apply(this, a);
          const to = idOf(this);
          const from = stack.length > 0 ? (stack[stack.length - 1] as number) : null;
          const line = lines.get(`${n}.${k}`) ?? null;
          // A method an object calls on itself is its own business; it is not drawn.
          const shown = from !== to;
          if (shown) add({ kind: 'call', from, to, method: k, args: clip(a.map((x) => say(x, 20)).join(', '), 44) }, line);
          stack.push(to);
          let value: unknown;
          try {
            value = f.apply(this, a);
          } catch (e) {
            stack.pop();
            if (shown) add({ kind: 'return', from, to, method: k, value: e instanceof Error ? clip(e.message, 80) : 'an error', threw: true }, line);
            throw e;
          }
          stack.pop();
          if (shown) add({ kind: 'return', from, to, method: k, value: say(value, 60), threw: false }, line);
          return value;
        };
      }
      return new Proxy(C, {
        construct(target, a, nt) {
          const o = Reflect.construct(target, a, nt) as object;
          const fresh = !ids.has(o);
          const id = idOf(o);
          if (fresh) add({ kind: 'new', id }, lines.get(nameOf(o)) ?? null);
          return o;
        },
      });
    },
  };
  const watched = `${source}\n;${names.map((n) => `try { ${n} = __ody.cls(${n}, "${n}"); } catch (e) { __ody.skip("${n}"); }`).join('\n')}`;
  const copy: unknown = structuredClone(script);
  const ops = opsOf(copy);
  const seen = new Set<number>();
  const input =
    ops === null
      ? copy
      : ops.put(
          new Proxy(ops.list, {
            get(t, k, r) {
              if (typeof k === 'string' && /^\d+$/.test(k) && stack.length === 0) {
                const i = Number(k);
                if (i < t.length && !seen.has(i)) {
                  seen.add(i);
                  add({ kind: 'op', index: i, text: opText(t[i]) }, lines.get('simulate') ?? null);
                }
              }
              return Reflect.get(t, k, r) as unknown;
            },
          }),
        );
  let output: string;
  try {
    output = JSON.stringify(compile(watched, hook)(input)) ?? 'undefined';
  } catch (e) {
    return { kind: 'refused', heading: 'The watched run stopped with an error.', message: e instanceof Error ? e.message : String(e) };
  }
  if (output !== expected) return { kind: 'refused', heading: 'This design cannot be animated truthfully.', message: 'Watching the objects changed what the program gave back, so nothing it saw is shown.' };
  if (steps.length === 0) return { kind: 'refused', heading: 'No objects worked together in this run.', message: 'The script ran, but no object of your classes was made or called.' };
  return { kind: 'ok', steps, output, cut, skipped };
}
