/**
 * The simulation's execution model.
 *
 * A run is recorded by the real tracers (the learner's or a reference's code, in its own
 * language): one step per executed line, with the variables as they were BEFORE that line ran.
 * This module turns that record into typed events and an ordered list of frames. The code panel,
 * the status bar and the 3D scene all read the same frame, so they cannot disagree, and seeking is
 * an index into an immutable list.
 *
 * Nothing here is invented. Every event is derived from two recorded states and the text of the
 * line that ran between them. When a fact cannot be derived (a comparison behind `&&`, an array
 * that is not whole numbers) no event is emitted for it.
 */

import { windowPair } from './subjects.js';

export type SimLang = 'javascript' | 'java' | 'cpp' | 'python';

/** One executed line, and the variables before it ran, as printed text. */
export interface RawStep {
  readonly line: number;
  readonly vars: ReadonlyArray<readonly [string, string]>;
}

export type CompareOp = '>' | '<' | '>=' | '<=' | '==' | '!=';

export type SimEvent =
  | { readonly type: 'ARRAY_INITIALIZED'; readonly name: string; readonly values: ReadonlyArray<number> }
  | { readonly type: 'PASS_STARTED'; readonly pass: number }
  | { readonly type: 'PASS_COMPLETED'; readonly pass: number }
  | { readonly type: 'COMPARISON_STARTED'; readonly left: number; readonly right: number }
  | { readonly type: 'COMPARISON_RESULT'; readonly left: number; readonly right: number; readonly op: CompareOp; readonly result: boolean }
  | { readonly type: 'VALUE_HELD'; readonly index: number; readonly name: string; readonly value: number }
  | { readonly type: 'SWAP_STARTED'; readonly a: number; readonly b: number }
  | { readonly type: 'SWAP_COMPLETED'; readonly a: number; readonly b: number }
  | { readonly type: 'ELEMENT_WRITTEN'; readonly index: number; readonly value: number }
  | { readonly type: 'ELEMENT_FIXED'; readonly index: number }
  | { readonly type: 'ELEMENT_READ'; readonly indices: ReadonlyArray<number> }
  | { readonly type: 'RUN_COMPLETED'; readonly values: ReadonlyArray<number>; readonly sorted: boolean }
  | { readonly type: 'STATEMENT' };

export type SimEventType = SimEvent['type'];

/** One element of the array. `id` follows the element as it moves; a `ghost` is the stale copy left mid-swap. */
export interface SimItem {
  readonly id: number;
  readonly value: number;
  readonly ghost: boolean;
}

export type ActiveRole = 'compare' | 'swap' | 'write' | 'read';

export interface SimFrame {
  readonly index: number;
  /** The line that ran to produce this frame (1-based, in the shown source). */
  readonly line: number;
  readonly events: ReadonlyArray<SimEvent>;
  /** The event the caption and the status word are about. */
  readonly primary: SimEventType;
  /** Variables after the line ran. */
  readonly vars: ReadonlyArray<{ readonly name: string; readonly text: string; readonly changed: boolean }>;
  /** The array after the line ran, by position. Empty before the array exists. */
  readonly items: ReadonlyArray<SimItem>;
  /** An element lifted out into a temporary variable while a three-line swap is under way. */
  readonly held: { readonly id: number; readonly value: number; readonly name: string; readonly from: number; readonly inArray: boolean } | null;
  readonly pointers: ReadonlyArray<{ readonly label: string; readonly index: number }>;
  /** The range still being searched, when the code keeps one: the rest is faded. */
  readonly range?: { readonly from: number; readonly to: number };
  readonly active: { readonly indices: ReadonlyArray<number>; readonly role: ActiveRole } | null;
  /** A comparison the line made. A side that is not an element of the array has index -1 and a name. */
  readonly verdict: { readonly left: number; readonly right: number; readonly leftValue: number; readonly rightValue: number; readonly op: CompareOp; readonly result: boolean; readonly other?: string; /** The left side is two elements added or subtracted: `a[i] + a[j] == target`. `leftValue` is then the total. */ readonly pair?: { readonly a: number; readonly b: number; readonly bi: number; readonly sign: '+' | '-' } } | null;
  /** Positions the code never reads or writes again. */
  readonly fixed: ReadonlyArray<boolean>;
  readonly pass: number;
  readonly comparisons: number;
  readonly swaps: number;
  readonly caption: { readonly what: string; readonly why: string; readonly next: string };
}

export interface SimRun {
  readonly arrayName: string | null;
  readonly frames: ReadonlyArray<SimFrame>;
  /** True when the source has an outer loop around the comparisons, so "pass" means something. */
  readonly hasPasses: boolean;
  /** True when the run rearranged the array into ascending order: only then is an element called finished. */
  readonly isSort: boolean;
  /** Why no array scene can be drawn, when it cannot. */
  readonly refusal: string | null;
}

/** The longest array the scene draws. */
export const MAX_ITEMS = 48;

const INT_LIST = /^\[\s*(-?\d+(\s*,\s*-?\d+)*)?\s*\]$/;

function parseInts(text: string | undefined): number[] | null {
  if (text === undefined || !INT_LIST.test(text)) return null;
  const inner = text.slice(1, -1).trim();
  return inner === '' ? [] : inner.split(',').map((x) => Number(x.trim()));
}

const indentOf = (line: string) => line.length - line.trimStart().length;

/** A subscript like `j`, `j + 1` or `n - 1 - i`, from the recorded whole-number variables. */
function evalIndex(expr: string, vars: ReadonlyMap<string, string>): number | null {
  const compact = expr.replace(/\s+/g, '');
  if (!/^[A-Za-z_0-9]+([+-][A-Za-z_0-9]+)*$/.test(compact)) return null;
  let total = 0;
  for (const m of compact.matchAll(/([+-]?)([A-Za-z_0-9]+)/g)) {
    const word = m[2] ?? '';
    const text = /^\d+$/.test(word) ? word : vars.get(word);
    if (text === undefined || !/^-?\d+$/.test(text)) return null;
    total += (m[1] === '-' ? -1 : 1) * Number(text);
  }
  return total;
}

const holds = (op: CompareOp, a: number, b: number) => (op === '>' ? a > b : op === '<' ? a < b : op === '>=' ? a >= b : op === '<=' ? a <= b : op === '==' ? a === b : a !== b);

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Loop headers that name a counter, with the lines of their bodies (by indentation). */
function loopsOf(lines: ReadonlyArray<string>): Array<{ line: number; name: string; indent: number; end: number }> {
  const out: Array<{ line: number; name: string; indent: number; end: number }> = [];
  lines.forEach((text, i) => {
    const m = /^\s*for\s*\(\s*(?:[\w:<>]+\s+)?(\w+)\s*=/.exec(text) ?? /^\s*for\s+(\w+)\s+in\b/.exec(text);
    if (m === null) return;
    const indent = indentOf(text);
    let end = i + 1;
    for (let k = i + 1; k < lines.length; k++) {
      const t = lines[k] ?? '';
      if (t.trim() === '') continue;
      // A closing brace at the loop's own indentation still belongs to it.
      if (indentOf(t) <= indent && !/^\s*}/.test(t)) break;
      if (indentOf(t) <= indent && /^\s*}/.test(t)) {
        end = k + 1;
        break;
      }
      end = k + 1;
    }
    out.push({ line: i + 1, name: m[1] ?? '', indent, end });
  });
  return out;
}

interface Draft {
  line: number;
  events: SimEvent[];
  vars: Array<{ name: string; text: string; changed: boolean }>;
  items: SimItem[];
  held: SimFrame['held'];
  active: SimFrame['active'];
  verdict: SimFrame['verdict'];
  touched: number[];
  /** The variables the line saw, for placing pointers on a frame that reads elements. */
  seen: Map<string, string>;
  pass: number;
  comparisons: number;
  swaps: number;
}

/**
 * Builds the frames of a run. `story` adds wording that is only true of a particular algorithm
 * (today: a neighbour-swapping sort); the events themselves never depend on it.
 */
export function deriveRun(source: string, steps: ReadonlyArray<RawStep>): SimRun {
  const lines = source.split('\n');
  const states = steps.map((s) => new Map(s.vars));

  // ---- which array is the subject: one that is written, else one the code compares, else the first.
  const seen: string[] = [];
  const written = new Set<string>();
  const last = new Map<string, string>();
  for (const st of states) {
    for (const [name, text] of st) {
      if (parseInts(text) === null) continue;
      if (!seen.includes(name)) seen.push(name);
      const before = last.get(name);
      if (before !== undefined && before !== text) written.add(name);
      last.set(name, text);
    }
  }
  const compared = seen.find((n) => lines.some((l) => new RegExp(`\\b${escapeRe(n)}\\s*\\[[^\\]]+\\]\\s*(>=|<=|==|!=|>|<)`).test(l)));
  const arrayName = seen.find((n) => written.has(n)) ?? compared ?? seen[0] ?? null;
  if (arrayName === null) return { arrayName: null, frames: [], hasPasses: false, isSort: false, refusal: 'This run holds no list of whole numbers, so there is nothing for the pillars to show.' };
  const longest = Math.max(...states.map((st) => parseInts(st.get(arrayName))?.length ?? 0));
  if (longest > MAX_ITEMS) return { arrayName, frames: [], hasPasses: false, isSort: false, refusal: `The list has ${String(longest)} numbers. Up to ${String(MAX_ITEMS)} are drawn; try a shorter one.` };

  const A = escapeRe(arrayName);
  const cmpRe = new RegExp(`\\b${A}\\s*\\[([^\\]]+)\\]\\s*(>=|<=|==|!=|>|<)\\s*${A}\\s*\\[([^\\]]+)\\]`);
  const subRe = new RegExp(`\\b${A}\\s*\\[([^\\]]+)\\]`, 'g');
  const oneSideRe = new RegExp(`\\b${A}\\s*\\[([^\\]]+)\\]\\s*(>=|<=|==|!=|>|<)\\s*(-?\\w+)\\b(?!\\s*[\\[(.])`);
  const sumRe = new RegExp(`\\b${A}\\s*\\[([^\\]]+)\\]\\s*([+-])\\s*${A}\\s*\\[([^\\]]+)\\]\\s*(>=|<=|==|!=|>|<)\\s*(-?\\w+)\\b(?!\\s*[\\[(.])`);
  /** A match that is only part of a bigger sum (`a[i] + a[j] == t` read as `a[j] == t`) would state a comparison the code never made. */
  const whole = (m: RegExpExecArray, text: string): boolean => {
    const pre = text.slice(0, m.index).trimEnd().slice(-1);
    const post = text.slice(m.index + m[0].length).trimStart().charAt(0);
    if (/[+\-*/%]/.test(pre) || /[+\-*/%]/.test(post)) return false;
    return !(m[0].startsWith('-') && /[\w\])]/.test(pre));
  };
  const flipRe = new RegExp(`(?<![\\w.\\]])(-?\\b\\w+)\\s*(>=|<=|==|!=|>|<)\\s*${A}\\s*\\[([^\\]]+)\\]`);
  const subscripts = [...new Set(lines.flatMap((l) => [...l.matchAll(new RegExp(`\\b${A}\\s*\\[([^\\]]+)\\]`, 'g'))].map((m) => (m[1] ?? '').replace(/\s+/g, ' ').trim())))].filter((e) => /[A-Za-z_]/.test(e));

  /** The array at a state; a step inside a helper that cannot see it keeps the last one seen. */
  const arrays: Array<number[] | null> = [];
  let carried: number[] | null = null;
  for (const st of states) {
    const now = parseInts(st.get(arrayName));
    if (now !== null) carried = now;
    arrays.push(carried);
  }

  let nextId = 0;
  let ids: Array<{ id: number; ghost: boolean }> = [];
  let pending: { p: number; q: number; value: number; id: number; name: string } | null = null;
  let comparisons = 0;
  let swaps = 0;
  const drafts: Draft[] = [];

  for (let k = 0; k < steps.length; k++) {
    const before = states[k] as Map<string, string>;
    const after = states[k + 1] ?? before;
    const old = arrays[k] ?? null;
    const now = arrays[k + 1] ?? (k + 1 < steps.length ? null : old);
    const lineNo = steps[k]?.line ?? 0;
    const text = lines[lineNo - 1] ?? '';
    const events: SimEvent[] = [];
    const touched: number[] = [];
    let active: SimFrame['active'] = null;
    let verdict: SimFrame['verdict'] = null;
    let held: SimFrame['held'] = pending === null ? null : { id: pending.id, value: pending.value, name: pending.name, from: pending.p, inArray: false };

    // ---- a comparison of two elements, read from the line that ran and the values it saw
    if (old !== null && !/&&|\|\||\band\b|\bor\b|\?/.test(text)) {
      // Two elements added or subtracted, against a plain value: `nums[i] + nums[j] == target`.
      const sm = sumRe.exec(text);
      if (sm !== null && whole(sm, text)) {
        const ai = evalIndex(sm[1] ?? '', before);
        const bi = evalIndex(sm[3] ?? '', before);
        const av = ai === null ? undefined : old[ai];
        const bv = bi === null ? undefined : old[bi];
        const word = sm[5] ?? '';
        const otherText = /^-?\d+$/.test(word) ? word : before.get(word);
        if (ai !== null && bi !== null && av !== undefined && bv !== undefined && otherText !== undefined && /^-?\d+$/.test(otherText)) {
          const sign = sm[2] === '-' ? '-' : '+';
          const total = sign === '+' ? av + bv : av - bv;
          const ov = Number(otherText);
          const op = sm[4] as CompareOp;
          const result = holds(op, total, ov);
          const named = /^-?\d+$/.test(word) ? {} : { other: word };
          events.push({ type: 'COMPARISON_STARTED', left: ai, right: bi }, { type: 'COMPARISON_RESULT', left: ai, right: bi, op, result });
          verdict = { left: ai, right: -1, leftValue: total, rightValue: ov, op, result, ...named, pair: { a: av, b: bv, bi, sign } };
          active = { indices: [ai, bi], role: 'compare' };
          touched.push(ai, bi);
          comparisons++;
        }
      }
      const m = verdict === null ? cmpRe.exec(text) : null;
      if (m !== null && whole(m, text)) {
        const left = evalIndex(m[1] ?? '', before);
        const right = evalIndex(m[3] ?? '', before);
        const lv = left === null ? undefined : old[left];
        const rv = right === null ? undefined : old[right];
        if (left !== null && right !== null && lv !== undefined && rv !== undefined) {
          const op = m[2] as CompareOp;
          const result = holds(op, lv, rv);
          events.push({ type: 'COMPARISON_STARTED', left, right }, { type: 'COMPARISON_RESULT', left, right, op, result });
          verdict = { left, right, leftValue: lv, rightValue: rv, op, result };
          active = { indices: [left, right], role: 'compare' };
          touched.push(left, right);
          comparisons++;
        }
      }
      // An element against a plain value: `a[mid] < target`, `best < a[i]`.
      if (verdict === null) {
        const oneRaw = oneSideRe.exec(text);
        const one = oneRaw !== null && whole(oneRaw, text) ? oneRaw : null;
        const flipRaw = one === null ? flipRe.exec(text) : null;
        const flip = flipRaw !== null && whole(flipRaw, text) ? flipRaw : null;
        const idx = evalIndex((one?.[1] ?? flip?.[3]) ?? '', before);
        const word = one?.[3] ?? flip?.[1];
        const op = (one?.[2] ?? flip?.[2]) as CompareOp | undefined;
        const ev = idx === null ? undefined : old[idx];
        const otherText = word === undefined ? undefined : /^-?\d+$/.test(word) ? word : before.get(word);
        if (idx !== null && ev !== undefined && op !== undefined && word !== undefined && otherText !== undefined && /^-?\d+$/.test(otherText)) {
          const ov = Number(otherText);
          const elementFirst = one !== null;
          const result = elementFirst ? holds(op, ev, ov) : holds(op, ov, ev);
          const named = /^-?\d+$/.test(word) ? {} : { other: word };
          events.push({ type: 'COMPARISON_STARTED', left: elementFirst ? idx : -1, right: elementFirst ? -1 : idx }, { type: 'COMPARISON_RESULT', left: elementFirst ? idx : -1, right: elementFirst ? -1 : idx, op, result });
          verdict = { left: elementFirst ? idx : -1, right: elementFirst ? -1 : idx, leftValue: elementFirst ? ev : ov, rightValue: elementFirst ? ov : ev, op, result, ...named };
          active = { indices: [idx], role: 'compare' };
          touched.push(idx);
          comparisons++;
        }
      }
    }
    // Every element the line names is one the code looked at.
    if (old !== null) {
      const read = [...new Set([...text.matchAll(subRe)].map((m) => evalIndex(m[1] ?? '', before)).filter((i): i is number => i !== null && i >= 0 && i < old.length))];
      if (read.length > 0) {
        touched.push(...read);
        if (active === null) {
          active = { indices: read, role: 'read' };
          events.push({ type: 'ELEMENT_READ', indices: read });
        }
      }
    }

    // ---- what the line did to the array
    if (now !== null && (old === null || old.length !== now.length || ids.length !== now.length)) {
      // First sight of the array (it may be a parameter, present before any line ran), or a new one.
      ids = now.map(() => ({ id: nextId++, ghost: false }));
      pending = null;
      held = null;
      events.push({ type: 'ARRAY_INITIALIZED', name: arrayName, values: now });
    } else if (now !== null && old !== null) {
      const diff = now.flatMap((v, i) => (v === old[i] ? [] : [i]));
      const [p, q] = diff;
      if (diff.length === 2 && p !== undefined && q !== undefined && now[p] === old[q] && now[q] === old[p] && pending === null) {
        const a = ids[p];
        ids[p] = ids[q] as (typeof ids)[number];
        ids[q] = a as (typeof ids)[number];
        events.push({ type: 'SWAP_STARTED', a: p, b: q }, { type: 'SWAP_COMPLETED', a: p, b: q });
        active = { indices: [p, q], role: 'swap' };
        touched.push(p, q);
        swaps++;
      } else if (diff.length === 1 && p !== undefined && pending !== null && p === pending.q && now[p] === pending.value) {
        // The third line of a swap through a temporary: the held element lands.
        ids[p] = { id: pending.id, ghost: false };
        events.push({ type: 'SWAP_COMPLETED', a: pending.p, b: pending.q });
        active = { indices: [pending.p, pending.q], role: 'swap' };
        touched.push(pending.p, pending.q);
        pending = null;
        held = null;
        swaps++;
      } else if (diff.length > 0) {
        pending = null;
        held = null;
        // Is this the middle line of a swap through a temporary? Look at the next write to the array.
        let half: { q: number } | null = null;
        if (diff.length === 1 && p !== undefined) {
          const source = old.findIndex((v, i) => i !== p && v === now[p]);
          for (let j = k + 1; j < steps.length && source >= 0; j++) {
            const a0 = arrays[j];
            const a1 = arrays[j + 1];
            if (a0 == null || a1 == null || a0.length !== a1.length) break;
            const d2 = a1.flatMap((v, i) => (v === a0[i] ? [] : [i]));
            if (d2.length === 0) continue;
            if (d2.length === 1 && d2[0] !== p && a1[d2[0] as number] === old[p] && a0[d2[0] as number] === now[p]) half = { q: d2[0] as number };
            break;
          }
        }
        if (half !== null && p !== undefined) {
          const value = old[p] as number;
          // The temporary: a whole-number variable that holds the overwritten value right now.
          const name = [...after].find(([n, t]) => n !== arrayName && t === String(value) && new RegExp(`\\b${escapeRe(n)}\\b`).test(lines.join('\n')) && !subscripts.includes(n))?.[0] ?? 'kept';
          pending = { p, q: half.q, value, id: (ids[p] as (typeof ids)[number]).id, name };
          ids[p] = { id: (ids[half.q] as (typeof ids)[number]).id, ghost: false };
          ids[half.q] = { id: nextId++, ghost: true };
          held = { id: pending.id, value, name, from: p, inArray: false };
          events.push({ type: 'SWAP_STARTED', a: p, b: half.q });
          active = { indices: [p, half.q], role: 'swap' };
          touched.push(p, half.q);
        } else {
          for (const i of diff) {
            ids[i] = { id: nextId++, ghost: false };
            events.push({ type: 'ELEMENT_WRITTEN', index: i, value: now[i] as number });
            touched.push(i);
          }
          active = { indices: diff, role: 'write' };
        }
      }
    }

    const vars = [...after].map(([name, t]) => ({ name, text: t, changed: before.get(name) !== t }));
    const items = now === null ? [] : now.map((value, i) => ({ id: (ids[i] as (typeof ids)[number]).id, value, ghost: (ids[i] as (typeof ids)[number]).ghost }));
    drafts.push({ line: lineNo, events, vars, items, held, active, verdict, touched, seen: before, pass: 0, comparisons, swaps });
  }

  // ---- "temp = a[j]": the line before a swap through a temporary lifts the element it copies
  for (let k = 1; k < drafts.length; k++) {
    const d = drafts[k] as Draft;
    const prev = drafts[k - 1] as Draft;
    if (d.held === null || d.held.inArray || prev.held !== null || prev.events.some((e) => e.type !== 'ELEMENT_READ')) continue;
    const start = d.events.find((e) => e.type === 'SWAP_STARTED');
    if (start === undefined || start.type !== 'SWAP_STARTED') continue;
    if (!prev.vars.some((v) => v.name === d.held?.name && v.changed)) continue;
    prev.events.push({ type: 'VALUE_HELD', index: start.a, name: d.held.name, value: d.held.value });
    prev.held = { ...d.held, inArray: true };
    prev.active = { indices: [start.a, start.b], role: 'swap' };
  }

  // ---- passes: the counter of the outermost loop around the lines that touch the array
  const loops = loopsOf(lines);
  const touching = new Set(drafts.filter((d) => d.touched.length > 0).map((d) => d.line));
  const around = loops.filter((l) => [...touching].some((t) => t > l.line && t <= l.end));
  const outer = around.length >= 2 ? around.reduce((a, b) => (b.indent < a.indent ? b : a)) : null;
  let pass = 0;
  let open = false;
  if (outer !== null) {
    const inside = (line: number | undefined) => line !== undefined && line > outer.line && line <= outer.end;
    for (let k = 0; k < drafts.length; k++) {
      const d = drafts[k] as Draft;
      const counter = d.vars.find((v) => v.name === outer.name);
      const nextLine = drafts[k + 1]?.line;
      const turned = counter !== undefined && counter.changed && inside(nextLine);
      const left = open && !inside(nextLine) && nextLine !== outer.line && !turned;
      if (open && (turned || left)) {
        d.events.push({ type: 'PASS_COMPLETED', pass });
        open = false;
      }
      const closing = d.events.some((e) => e.type === 'PASS_COMPLETED');
      // The frame that ends a pass still belongs to it; the next frame is in the new one.
      d.pass = pass;
      if (turned) {
        pass++;
        open = true;
        d.events.push({ type: 'PASS_STARTED', pass });
        if (!closing) d.pass = pass;
      }
    }
  }

  // ---- finished elements: positions the code never reads or writes again, from the end of that pass
  const lastDraft = drafts[drafts.length - 1];
  const size = lastDraft?.items.length ?? 0;
  const lastTouch = Array.from({ length: size }, () => -1);
  drafts.forEach((d, k) => d.touched.forEach((i) => (lastTouch[i] = k)));
  const ends = drafts.flatMap((d, k) => (d.events.some((e) => e.type === 'PASS_COMPLETED') ? [k] : []));
  const fixedFrom = lastTouch.map((t) => ends.find((e) => e >= t) ?? drafts.length - 1);
  const firstItems = drafts.find((d) => d.items.length > 0)?.items.map((x) => x.value) ?? [];
  const finalItems = lastDraft?.items.map((x) => x.value) ?? [];
  const ascending = finalItems.every((v, i) => i === 0 || (finalItems[i - 1] as number) <= v);
  const isSort = finalItems.length > 1 && ascending && firstItems.join() !== finalItems.join() && [...firstItems].sort((a, b) => a - b).join() === finalItems.join();
  if (isSort) fixedFrom.forEach((k, i) => drafts[k]?.events.push({ type: 'ELEMENT_FIXED', index: i }));
  if (lastDraft !== undefined && lastDraft.items.length > 0) {
    const values = lastDraft.items.map((x) => x.value);
    lastDraft.events.push({ type: 'RUN_COMPLETED', values, sorted: values.every((v, i) => i === 0 || (values[i - 1] as number) <= v) });
  }

  const pair = isSort || arrayName === null ? null : windowPair(source, arrayName, steps);
  const frames: SimFrame[] = drafts.map((d, index) => {
    // A line that looks at elements is drawn with the indices it used, not the ones it left behind.
    const state = d.active !== null ? d.seen : new Map(d.vars.map((v) => [v.name, v.text]));
    const pointers = subscripts
      .map((expr) => ({ label: expr.replace(/\s+/g, ''), index: evalIndex(expr, state) }))
      .filter((p): p is { label: string; index: number } => p.index !== null && p.index >= 0 && p.index < d.items.length)
      .slice(0, 4);
    const ends = (pair ?? []).map((name) => d.vars.find((v) => v.name === name)?.text).filter((v): v is string => v !== undefined && /^-?\d+$/.test(v)).map(Number);
    const range = ends.length === 2 ? { from: ends[0]!, to: ends[1]! } : undefined;
    if (range !== undefined)
      (pair ?? []).forEach((name, i) => {
        const at = ends[i]!;
        if (at >= 0 && at < d.items.length && !pointers.some((p) => p.label === name)) pointers.push({ label: name, index: at });
      });
    if (d.events.length === 0) d.events.push({ type: 'STATEMENT' });
    return {
      index,
      line: d.line,
      events: d.events,
      primary: primaryOf(d.events),
      vars: d.vars,
      items: d.items,
      held: d.held,
      pointers,
      ...(range === undefined ? {} : { range }),
      active: d.active,
      verdict: d.verdict,
      fixed: d.items.map((_, i) => isSort && (fixedFrom[i] ?? Infinity) <= index),
      pass: d.pass,
      comparisons: d.comparisons,
      swaps: d.swaps,
      caption: { what: '', why: '', next: '' },
    };
  });
  const told = frames.map((f, i) => ({ ...f, caption: narrate(f, frames[i + 1], outer !== null) }));
  return { arrayName, frames: told, hasPasses: outer !== null, isSort, refusal: null };
}

const ORDER: ReadonlyArray<SimEventType> = ['RUN_COMPLETED', 'SWAP_COMPLETED', 'SWAP_STARTED', 'COMPARISON_RESULT', 'VALUE_HELD', 'ELEMENT_WRITTEN', 'ARRAY_INITIALIZED', 'PASS_COMPLETED', 'PASS_STARTED', 'ELEMENT_READ', 'STATEMENT'];

function primaryOf(events: ReadonlyArray<SimEvent>): SimEventType {
  return ORDER.find((t) => events.some((e) => e.type === t)) ?? 'STATEMENT';
}

const list = (values: ReadonlyArray<number>) => values.join(', ');
const OP_WORDS: Record<CompareOp, string> = { '>': 'bigger than', '<': 'smaller than', '>=': 'at least', '<=': 'at most', '==': 'equal to', '!=': 'different from' };

/** One short sentence for the status bar. */
export const STATE_WORD: Record<SimEventType, string> = {
  ARRAY_INITIALIZED: 'Setting up',
  PASS_STARTED: 'Starting a pass',
  PASS_COMPLETED: 'Pass finished',
  COMPARISON_STARTED: 'Comparing',
  COMPARISON_RESULT: 'Comparing',
  VALUE_HELD: 'Swapping',
  SWAP_STARTED: 'Swapping',
  SWAP_COMPLETED: 'Swapping',
  ELEMENT_WRITTEN: 'Writing',
  ELEMENT_FIXED: 'Pass finished',
  ELEMENT_READ: 'Reading',
  RUN_COMPLETED: 'Finished',
  STATEMENT: 'Running',
};

function hint(next: SimFrame | undefined): string {
  if (next === undefined) return '';
  const v = next.verdict;
  switch (next.primary) {
    case 'COMPARISON_RESULT':
      return v === null ? '' : `Next: compare ${v.pair === undefined ? String(v.leftValue) : `${String(v.pair.a)} ${v.pair.sign} ${String(v.pair.b)}`} and ${String(v.rightValue)}.`;
    case 'SWAP_COMPLETED':
    case 'SWAP_STARTED':
    case 'VALUE_HELD':
      return next.verdict !== null ? `Next: compare ${String(next.verdict.leftValue)} and ${String(next.verdict.rightValue)}, and swap them if needed.` : 'Next: swap them.';
    case 'PASS_STARTED':
      return `Next: pass ${String(next.pass)} begins.`;
    case 'PASS_COMPLETED':
      return 'Next: this pass ends.';
    case 'RUN_COMPLETED':
      return 'Next: the code returns the list.';
    default:
      return '';
  }
}

/** What happened, why, and what comes next: plain words, facts from the frame only. */
function narrate(f: SimFrame, next: SimFrame | undefined, hasPasses: boolean): SimFrame['caption'] {
  const ev = <T extends SimEventType>(t: T) => f.events.find((e): e is Extract<SimEvent, { type: T }> => e.type === t);
  const fixedNow = f.events.filter((e) => e.type === 'ELEMENT_FIXED').map((e) => (e.type === 'ELEMENT_FIXED' ? f.items[e.index]?.value : undefined)).filter((v): v is number => v !== undefined);
  const settled = fixedNow.length === 0 ? '' : fixedNow.length === 1 ? `${String(fixedNow[0])} is now in its final place. The code will not look at it again.` : `${list(fixedNow)} are now in their final places. The code will not look at them again.`;
  const v = f.verdict;
  const adjacent = v !== null && v.left >= 0 && v.right >= 0 && Math.abs(v.left - v.right) === 1 && v.op === '>';
  const side = (value: number, index: number) => (index >= 0 || v?.other === undefined ? String(value) : `${v.other} (${String(value)})`);
  const leftSide = v === null ? '' : v.pair === undefined ? side(v.leftValue, v.left) : `${String(v.pair.a)} ${v.pair.sign} ${String(v.pair.b)} (that is ${String(v.leftValue)})`;
  const question = v === null ? '' : `Is ${leftSide} ${OP_WORDS[v.op]} ${side(v.rightValue, v.right)}?`;
  const answer =
    v === null
      ? ''
      : adjacent
        ? v.result
          ? 'Yes. The bigger number is on the left, so these two are in the wrong order.'
          : 'No. These two are already in the right order, so nothing moves.'
        : v.result
          ? 'Yes, so the code goes inside the if.'
          : 'No, so the code skips ahead.';
  const more = hint(next);
  switch (f.primary) {
    case 'RUN_COMPLETED': {
      const done = ev('RUN_COMPLETED');
      return { what: `Finished. The list is ${list(done?.values ?? [])}.`, why: done?.sorted === true && f.fixed.some(Boolean) ? 'Every number is in order, from smallest to biggest.' : '', next: '' };
    }
    case 'SWAP_COMPLETED': {
      const s = ev('SWAP_COMPLETED');
      const a = s === undefined ? undefined : f.items[s.a]?.value;
      const b = s === undefined ? undefined : f.items[s.b]?.value;
      if (ev('SWAP_STARTED') === undefined) return { what: `${String(b)} drops into position ${String(s?.b)}. The swap is complete.`, why: `${String(a)} and ${String(b)} have traded places.${settled === '' ? '' : ` ${settled}`}`, next: more };
      return {
        what: v !== null ? `${question} ${v.result ? 'Yes' : 'No'}, so ${String(b)} and ${String(a)} swap places.` : `${String(b)} and ${String(a)} swap places.`,
        why: `${s !== undefined && Math.abs(s.a - s.b) === 1 && f.items[Math.max(s.a, s.b)]?.value === Math.max(a ?? 0, b ?? 0) ? `The bigger number, ${String(Math.max(a ?? 0, b ?? 0))}, moves one step to the right.` : 'They trade positions.'}${settled === '' ? '' : ` ${settled}`}`,
        next: more,
      };
    }
    case 'SWAP_STARTED': {
      const s = ev('SWAP_STARTED');
      const moved = s === undefined ? undefined : f.items[s.a]?.value;
      return { what: `${String(moved)} is copied into position ${String(s?.a)}.`, why: `Position ${String(s?.b)} still shows ${String(moved)} for a moment. ${String(f.held?.value)} is safe in ${f.held?.name ?? 'a variable'}.`, next: `Next: ${String(f.held?.value)} drops into position ${String(s?.b)}.` };
    }
    case 'COMPARISON_RESULT':
      return { what: question, why: `${answer}${settled === '' ? '' : ` ${settled}`}`, next: more };
    case 'VALUE_HELD': {
      const h = ev('VALUE_HELD');
      return { what: `${h?.name ?? 'A variable'} remembers ${String(h?.value)}.`, why: 'Its position is about to be overwritten, so the number is kept safe first.', next: 'Next: the neighbour is copied over it.' };
    }
    case 'ELEMENT_WRITTEN': {
      const w = ev('ELEMENT_WRITTEN');
      return { what: `Position ${String(w?.index)} becomes ${String(w?.value)}.`, why: settled, next: more };
    }
    case 'ARRAY_INITIALIZED': {
      const a = ev('ARRAY_INITIALIZED');
      return { what: `The list starts as ${list(a?.values ?? [])}.`, why: 'Each pillar is one number. A taller pillar is a bigger number.', next: more };
    }
    case 'PASS_COMPLETED': {
      const p = ev('PASS_COMPLETED');
      const started = ev('PASS_STARTED');
      return { what: `Pass ${String(p?.pass)} is finished.`, why: settled === '' ? 'Nothing new reached its final place in this pass.' : settled, next: started !== undefined ? `Next: pass ${String(started.pass)} begins.` : more };
    }
    case 'PASS_STARTED':
      return { what: `Pass ${String(f.pass)} begins.`, why: 'The code walks along the list from the left, looking at two neighbours at a time.', next: more };
    default: {
      const changed = f.vars.filter((x) => x.changed && x.text.length <= 24);
      const read = ev('ELEMENT_READ');
      const looked = read === undefined ? '' : `The code looks at ${read.indices.map((i) => `position ${String(i)} (${String(f.items[i]?.value)})`).join(' and ')}.`;
      const what = changed.length === 0 ? (looked !== '' ? looked : 'This line runs. Nothing in the list changes.') : `${changed.map((x) => `${x.name} is now ${x.text}`).join(', ')}.`;
      return { what, why: changed.length > 0 ? looked : hasPasses && f.pass === 0 ? 'The code is getting ready before the first pass.' : '', next: more };
    }
  }
}
