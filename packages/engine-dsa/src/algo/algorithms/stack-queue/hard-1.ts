import { bitGrid, err, intList, intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { arrayViz, gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * Odyssey Sheet positions 301–306: the harder stack and queue problems (min stack, sliding
 * window maximum, trapping rainwater, largest rectangle in a histogram, maximal rectangle of 1s,
 * stock span). Each one is taught brute first; the optimal approach keeps a stack (or a deque)
 * of only the values that can still matter.
 *
 * Helpers stay local to this file on purpose: other stack-queue files are being written in
 * parallel, so nothing here imports from them.
 */

const S = String;
const list = (o: ReadonlyArray<number>): string => `[${o.join(', ')}]`;
const all = (n: number): number[] => Array.from({ length: n }, (_, k) => k);

/** The stack picture: the input as tokens, the stack bottom first, one answer slot per token. */
function stackPic(tokens: ReadonlyArray<string>, at: number | null, stack: ReadonlyArray<string>, output: ReadonlyArray<string>): Viz {
  return { kind: 'stack', tokens: [...tokens], at, stack: [...stack], output: [...output] };
}

// ───────────────────────────── 301 Implement Min Stack ─────────────────────────────

export interface MinOp {
  readonly name: string;
  readonly x: number;
}
export interface MinOps {
  readonly ops: MinOp[];
}

const MIN_NAMES = ['push', 'pop', 'top', 'getMin'] as const;
const MAX_MIN_OPS = 12;

function parseMinOps(raw: string | undefined): Parsed<MinOp[]> {
  const parts = (raw ?? '')
    .split(/[,\n]+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  if (parts.length === 0) return err('ops', 'Enter at least one operation, e.g. "push 4, getMin".');
  if (parts.length > MAX_MIN_OPS) return err('ops', `${S(parts.length)} operations is over the limit of ${S(MAX_MIN_OPS)}.`);
  const out: MinOp[] = [];
  let size = 0;
  for (const p of parts) {
    const words = p.split(/\s+/);
    const name = MIN_NAMES.find((n) => n.toLowerCase() === (words[0] ?? '').toLowerCase());
    if (name === undefined) return err('ops', `"${p}" is not an operation. Use push x, pop, top or getMin.`);
    if (name === 'push') {
      if (words.length !== 2) return err('ops', `"${p}": push needs one value, e.g. "push 7".`);
      const v = intValue(words[1], 'ops', -99, 99);
      if (!v.ok) return err('ops', `"${p}": the pushed value must be a whole number from -99 to 99.`);
      out.push({ name, x: v.input });
      size += 1;
    } else {
      if (words.length !== 1) return err('ops', `"${p}": ${name} takes no value.`);
      if (size === 0) return err('ops', `"${p}" would run on an empty stack. The problem promises pop, top and getMin only run when the stack holds something.`);
      if (name === 'pop') size -= 1;
      out.push({ name, x: 0 });
    }
  }
  return { ok: true, input: out };
}

const minLabel = (o: MinOp): string => (o.name === 'push' ? `push ${S(o.x)}` : o.name);

/** Reference: a plain array; the minimum is recomputed from a sorted copy each time. */
function minOracle({ ops }: MinOps): number[] {
  const items: number[] = [];
  const out: number[] = [];
  for (const o of ops) {
    if (o.name === 'push') items.push(o.x);
    else if (o.name === 'pop') items.pop();
    else if (o.name === 'top') out.push(items.at(-1) ?? 0);
    else out.push([...items].sort((a, b) => a - b)[0] ?? 0);
  }
  return out;
}

/** Output slots for the picture: '—' for a finished push/pop, the value for a finished read. */
function minSlots(ops: ReadonlyArray<MinOp>, done: number, out: ReadonlyArray<number>): string[] {
  let r = 0;
  return ops.map((o, k) => {
    if (k >= done) return '';
    if (o.name === 'push' || o.name === 'pop') return '—';
    const v = out[r];
    r += 1;
    return S(v);
  });
}

const minFn: LineNote = N(1, 'Declares solve, which replays the operations against a min stack and collects the answers.', 'The playground and the tests call solve with the parsed list of operations, in call order.', 'Each operation is an object { name, x }; x is the pushed value and 0 for the other operations.', 'An interview asks for a class with push, pop, top and getMin; replaying a list in one function runs the same code.', 'Design problems: build a structure, then answer a script of calls against it.');
const minOutNote = (line: number): LineNote =>
  N(line, 'Starts out, the list of answers from the reading operations top and getMin.', 'push and pop return nothing, so only top and getMin produce a value to report.', 'An empty array literal; each top or getMin appends exactly one entry.', 'Keeping a null for every void call (as some judges print) would only add noise here.', 'Replaying a sequence of calls and checking the values they return.');
const minLoopNote = (line: number): LineNote =>
  N(line, 'Takes the operations one at a time, in the order they were called.', 'Every answer depends on everything pushed and popped before it, so order matters.', 'for…of walks the array; destructuring pulls name and x out of each operation.', 'An index loop works the same; for…of says only the order matters, not the position.', 'Replaying a log of commands against a data structure.');
const minPushIf = (line: number): LineNote =>
  N(line, 'Checks whether this operation is a push.', 'A push is the only operation that adds a value, so it needs its own branch.', 'The name is compared with the string push; the first matching branch runs.', 'A switch on the name reads the same; an if chain keeps every branch visible in order.', 'Dispatching a command to the code that handles it.');
const minPopIf = (line: number): LineNote =>
  N(line, 'Otherwise checks whether this operation is a pop.', 'A pop removes the newest value and answers nothing, so it has its own branch.', 'The else-if is only tested when the push test failed.', 'Ordering the branches by how common they are would not change the result.', 'Dispatching a command to the code that handles it.');
const minPopNote = (line: number, extra: string): LineNote =>
  N(line, `Removes the newest entry from the stack${extra}.`, 'pop must undo the most recent push that is still on the stack, last in first out.', 'Array pop removes and returns the last element in O(1); the returned value is not needed.', 'The problem promises pop never runs on an empty stack, so no emptiness check is needed.', 'Undo stacks, call stacks and backtracking all drop their newest entry this way.');
const minTopIf = (line: number): LineNote =>
  N(line, 'Otherwise checks whether this operation is top.', 'top reads the newest value without removing it, so it needs its own branch.', 'Tested only when the operation was neither push nor pop.', 'Whatever is left after push, pop and top must be getMin, so it takes the final else.', 'Dispatching a command to the code that handles it.');
const minRetNote = (line: number): LineNote =>
  N(line, 'Returns the answers of every top and getMin, in call order.', 'The whole script has been replayed, so every reading operation has its value recorded.', 'out holds one number per reading operation; push and pop added nothing to it.', 'Returning a list lets the tests compare the whole run against the reference in one go.', 'The end of any replay of a call script.');

const minBrute: Approach<MinOps, number[]> = {
  key: 'brute',
  name: 'Plain stack, scan it for every getMin',
  idea: 'Keep an ordinary stack and, whenever the minimum is asked for, walk every value on it. push, pop and top stay O(1), but getMin costs O(n) each time, which is too slow when it is called often on a deep stack.',
  listing: `function solve({ ops }) {
  const stack = [];
  const out = [];
  for (const { name, x } of ops) {
    if (name === 'push') {
      stack.push(x);
    } else if (name === 'pop') {
      stack.pop();
    } else if (name === 'top') {
      out.push(stack[stack.length - 1]);
    } else {
      let min = stack[0];
      for (let k = 1; k < stack.length; k++) {
        if (stack[k] < min) min = stack[k];
      }
      out.push(min);
    }
  }
  return out;
}`,
  syntaxLines: [11, 15, 17, 18, 20],
  notes: [
    minFn,
    N(2, 'Creates the stack as an empty array whose end is the top.', 'The values must come off in the reverse of the order they went on.', 'push and pop at the end of a JavaScript array are both O(1).', 'A linked list works too, but an array is simpler and just as fast here.', 'Any last-in-first-out store: undo history, call frames, bracket matching.'),
    minOutNote(3),
    minLoopNote(4),
    minPushIf(5),
    N(6, 'Puts x on top of the stack.', 'Nothing else is stored, which is what makes getMin expensive later.', 'Array push appends x at the end, which is the top.', 'Storing the running minimum beside x (the optimal approach) would make getMin O(1).', 'Adding to any stack.'),
    minPopIf(7),
    minPopNote(8, ''),
    minTopIf(9),
    N(10, 'Records the value on top of the stack as the answer.', 'top must report the newest value without changing the stack.', 'The last index, stack.length − 1, is the top; reading it leaves the array as it was.', 'stack.at(-1) reads the same element and is equally fine.', 'Peeking at a stack.'),
    N(12, 'Starts the minimum guess at the bottom value, stack[0].', 'Some value must seed the scan, and the stack is never empty here.', 'min holds a value, not an index; the scan below lowers it.', 'Starting from Infinity also works and needs no non-empty promise.', 'Running minimum over a collection.'),
    N(13, 'Walks every other value on the stack, bottom to top.', 'Any value still on the stack could be the smallest, so all must be seen.', 'k runs from 1 to the last index; this loop is the O(n) cost of getMin.', 'This repeated scan is exactly the work the paired stack avoids.', 'A linear scan for an extreme value.'),
    N(14, 'Lowers min when stack[k] is smaller.', 'After the scan, min is the smallest value on the stack.', 'A strict comparison; equal values leave min unchanged, which gives the same answer.', 'Math.min(min, stack[k]) does the same in one expression.', 'Running minimum.'),
    N(16, 'Records the minimum found by the scan as the answer.', 'getMin must report the smallest value currently on the stack.', 'out.push appends it after any earlier answers, keeping call order.', 'Nothing simpler: the scan already did the work.', 'Reporting the result of a query.'),
    minRetNote(19),
  ],
  complexity: { time: 'O(n) per getMin, O(1) for the rest', space: 'O(n)', reason: 'getMin walks all values on the stack, up to n of them; push, pop and top touch only the end of the array. The stack holds at most n values.' },
  run({ ops }, t) {
    const stack: number[] = [];
    const out: number[] = [];
    const toks = ops.map(minLabel);
    const pic = (at: number | null, done: number): Viz => stackPic(toks, at, stack.map(S), minSlots(ops, done, out));
    t.emit('start', 2, 'The stack starts empty; its end will be the top.', pic(null, 0), [['stack', []]]);
    t.emit('start', 3, 'out starts empty; only top and getMin add answers to it.', pic(null, 0), [['out', []]]);
    ops.forEach((o, i) => {
      t.emit('op', 4, `Operation ${S(i + 1)}: ${minLabel(o)}.`, pic(i, i), [['name', o.name]]);
      if (o.name === 'push') {
        t.emit('branch', 5, 'It is a push: a value goes on the stack.', pic(i, i), [['x', o.x]]);
        stack.push(o.x);
        t.emit('push', 6, `Push ${S(o.x)}. The stack is now ${list(stack)} (top last).`, pic(i, i + 1), [['stack', [...stack]]]);
      } else if (o.name === 'pop') {
        t.emit('branch', 7, 'It is a pop: the newest value leaves the stack.', pic(i, i), [['name', o.name]]);
        const gone = stack.pop();
        t.emit('pop', 8, `Pop ${S(gone)}. The stack is now ${list(stack)}.`, pic(i, i + 1), [['stack', [...stack]]]);
      } else if (o.name === 'top') {
        t.emit('branch', 9, 'It is top: read the newest value without removing it.', pic(i, i), [['name', o.name]]);
        out.push(stack[stack.length - 1] ?? 0);
        t.emit('read', 10, `The top is ${S(stack[stack.length - 1])}. out = ${list(out)}.`, pic(i, i + 1), [['out', [...out]]]);
      } else {
        let min = stack[0] ?? 0;
        t.emit('seed', 12, `getMin: start the scan with the bottom value ${S(min)}.`, pic(i, i), [['min', min]]);
        for (let k = 1; k < stack.length; k++) {
          const v = stack[k] ?? 0;
          t.emit('scan', 13, `Look at the value ${S(v)} at stack position ${S(k)}.`, pic(i, i), [['k', k], ['min', min]]);
          const lower = v < min;
          if (lower) min = v;
          t.emit('compare', 14, lower ? `${S(v)} is smaller, so min becomes ${S(min)}.` : `${S(v)} is not smaller than ${S(min)}; min stays.`, pic(i, i), [['k', k], ['min', min]]);
        }
        out.push(min);
        t.emit('read', 16, `The scan saw every value: the minimum is ${S(min)}. out = ${list(out)}.`, pic(i, i + 1), [['out', [...out]]]);
      }
    });
    t.emit('return', 19, `Every operation is replayed. The answers are ${list(out)}.`, pic(null, ops.length), [['out', [...out]]]);
    return out;
  },
};

const pairLabel = (p: readonly [number, number]): string => `${S(p[0])} (min ${S(p[1])})`;

export const minStack: AlgorithmDef<MinOps, number[]> = {
  id: 'min-stack',
  title: 'Implement Min Stack',
  source: credit(23, 'Implement Min Stack', 301, 'implement-min-stack'),
  family: 'stack-queue',
  catalogueIds: ['t0023'],
  optimalName: 'Store each value with the minimum below it',
  approaches: [minBrute],
  fields: [{ name: 'ops', label: 'Operations', hint: 'push x, pop, top, getMin — commas or new lines between. Up to 12; values -99 to 99.', multiline: true }],
  limits: '1–12 operations; pushed values -99 to 99; pop, top and getMin only on a non-empty stack. (The original allows tens of thousands of calls and values to ±100000; twelve keep every step visible.)',
  parse(raw) {
    const ops = parseMinOps(raw['ops']);
    return ops.ok ? { ok: true, input: { ops: ops.input } } : ops;
  },
  listing: `function solve({ ops }) {
  const stack = [];
  const out = [];
  for (const { name, x } of ops) {
    if (name === 'push') {
      const min = stack.length === 0 ? x : Math.min(x, stack[stack.length - 1][1]);
      stack.push([x, min]);
    } else if (name === 'pop') {
      stack.pop();
    } else if (name === 'top') {
      out.push(stack[stack.length - 1][0]);
    } else {
      out.push(stack[stack.length - 1][1]);
    }
  }
  return out;
}`,
  syntaxLines: [12, 14, 15, 17],
  notes: [
    minFn,
    N(2, 'Creates the stack of pairs [value, minimum of this value and everything below it].', 'If each entry remembers the minimum at the moment it was pushed, the top entry always knows the current minimum.', 'An array of two-element arrays; the end of the outer array is the top.', 'Two parallel stacks (values and minimums) or the encoded 2·x − min trick with one number per entry work too.', 'Any stack that must answer a question about everything below the top in O(1).'),
    minOutNote(3),
    minLoopNote(4),
    minPushIf(5),
    N(6, 'Works out the minimum the stack will have once x is on top.', 'The new minimum is either x itself or the minimum that was already there, stored in the old top pair.', 'An empty stack makes x the minimum; otherwise Math.min compares x with the old top pair\'s second slot.', 'Scanning the whole stack here would cost O(n) per push instead of O(1).', 'Carrying a running aggregate (min, max, sum) forward as items are added.'),
    N(7, 'Pushes the pair [x, min] on top of the stack.', 'The pair keeps the value for top and the minimum for getMin side by side.', 'Array push appends the pair at the end, which is the top.', 'The 2·x − min encoding stores one number instead of a pair but needs care with overflow and decoding.', 'Stacks that snapshot extra state with each entry.'),
    minPopIf(8),
    minPopNote(9, ', taking its remembered minimum with it'),
    minTopIf(10),
    N(11, 'Records the value half of the top pair as the answer.', 'top must report the newest pushed value, which is slot 0 of the top pair.', 'stack.length − 1 is the top index; [0] picks the value out of the pair.', 'A separate values stack would avoid the pair indexing but needs two arrays kept in step.', 'Peeking at a stack of records.'),
    N(13, 'Records the minimum half of the top pair as the getMin answer.', 'The top pair remembers the smallest value on the whole stack, so no scan is needed.', 'stack.length − 1 is the top index; [1] picks the stored minimum out of the pair.', 'This O(1) read is what replaces the brute-force scan of every value.', 'Reading a precomputed aggregate instead of recomputing it.'),
    minRetNote(16),
  ],
  complexity: { time: 'O(1) per operation', space: 'O(n)', reason: 'Every branch touches only the top pair of the stack, so each operation is constant time; the stack holds up to n pairs, two numbers each.' },
  run({ ops }, t) {
    const stack: Array<[number, number]> = [];
    const out: number[] = [];
    const toks = ops.map(minLabel);
    const pic = (at: number | null, done: number): Viz => stackPic(toks, at, stack.map(pairLabel), minSlots(ops, done, out));
    t.emit('start', 2, 'The stack of [value, minimum] pairs starts empty.', pic(null, 0), [['stack', []]]);
    t.emit('start', 3, 'out starts empty; only top and getMin add answers to it.', pic(null, 0), [['out', []]]);
    ops.forEach((o, i) => {
      t.emit('op', 4, `Operation ${S(i + 1)}: ${minLabel(o)}.`, pic(i, i), [['name', o.name]]);
      const top = stack[stack.length - 1];
      if (o.name === 'push') {
        t.emit('branch', 5, 'It is a push: a new pair goes on the stack.', pic(i, i), [['x', o.x]]);
        const min = top === undefined ? o.x : Math.min(o.x, top[1]);
        t.emit('min', 6, top === undefined ? `The stack is empty, so ${S(o.x)} is the minimum by itself.` : `The minimum below is ${S(top[1])}; with ${S(o.x)} on top the minimum is ${S(min)}.`, pic(i, i), [['x', o.x], ['min', min]]);
        stack.push([o.x, min]);
        t.emit('push', 7, `Push the pair [${S(o.x)}, ${S(min)}].`, pic(i, i + 1), [['stack', stack.map((p) => `[${S(p[0])}, ${S(p[1])}]`)]]);
      } else if (o.name === 'pop') {
        t.emit('branch', 8, 'It is a pop: the newest pair leaves the stack.', pic(i, i), [['name', o.name]]);
        stack.pop();
        const now = stack[stack.length - 1];
        t.emit('pop', 9, `Pop ${top === undefined ? '' : pairLabel(top)}. ${now === undefined ? 'The stack is empty now.' : `The minimum goes back to ${S(now[1])}, remembered by the new top.`}`, pic(i, i + 1), [['stack', stack.map((p) => `[${S(p[0])}, ${S(p[1])}]`)]]);
      } else if (o.name === 'top') {
        t.emit('branch', 10, 'It is top: read the value half of the top pair.', pic(i, i), [['name', o.name]]);
        out.push(top?.[0] ?? 0);
        t.emit('read', 11, `The top value is ${S(top?.[0])}. out = ${list(out)}.`, pic(i, i + 1), [['out', [...out]]]);
      } else {
        out.push(top?.[1] ?? 0);
        t.emit('read', 13, `getMin reads the top pair's minimum: ${S(top?.[1])}, no scan needed. out = ${list(out)}.`, pic(i, i + 1), [['out', [...out]]]);
      }
    });
    t.emit('return', 16, `Every operation is replayed. The answers are ${list(out)}.`, pic(null, ops.length), [['out', [...out]]]);
    return out;
  },
  oracle: minOracle,
  format: (o) => (o.length === 0 ? '[] (no top or getMin was called)' : list(o)),
  teaching: {
    statement: 'Build a stack that supports push x, pop, top and getMin, where getMin reports the smallest value currently on the stack, and every operation runs in constant time. Replay a list of operations and report the answers of the top and getMin calls in order.',
    inputFormat: 'Up to 12 operations separated by commas or new lines: push x (x from -99 to 99), pop, top, getMin. pop, top and getMin are only ever called when the stack holds at least one value.',
    outputFormat: 'The values returned by top and getMin, in the order those calls were made. push and pop return nothing and add nothing.',
    intuition: 'The minimum only changes when something is pushed or popped. If each entry remembers what the minimum was when it went on, popping it automatically restores the older minimum stored in the entry beneath.',
    bruteForce: 'Keep a plain stack and scan all of it whenever getMin is called: O(n) per getMin, O(1) for everything else.',
    optimal: 'Push pairs [value, min so far]. getMin reads the top pair\'s second slot in O(1). An alternative stores one number per entry: when x is a new minimum, push 2·x − min instead and update min; popping such an encoded entry recovers the old minimum as 2·min − entry.',
    edgeCases: ['The same minimum pushed twice: popping one copy must leave the other as the minimum, which pairs handle for free.', 'Negative values: the minimum can be below zero, so never seed it with 0.', 'A script with no top or getMin calls produces an empty answer list.'],
    mistakes: ['Keeping a single min variable: after the minimum is popped there is no way to know the previous one.', 'Only pushing onto a separate min stack when x is strictly smaller, then popping it when an equal value leaves, which loses a duplicate minimum.', 'With the 2·x − min trick, forgetting that top must decode an encoded entry back to the real minimum.'],
    hints: ['What would you need to know about the stack below an entry to answer getMin once that entry is on top?', 'When the top is popped, where could the previous minimum come from without scanning?'],
    interview: 'State the O(n)-getMin version first, then add the stored minimum per entry. Mention the 2·x − min encoding as the O(1)-extra-space variant and its overflow caveat in fixed-width languages.',
  },
  examples: [
    { name: 'Minimum leaves', raw: { ops: 'push 4, push 7, push 2, getMin, pop, getMin, top' }, why: 'Popping the minimum 2 must bring back 4 as the minimum without a scan.' },
    { name: 'Repeated minimum', raw: { ops: 'push 3, push 3, push 8, pop, pop, getMin, top' }, why: 'Two equal minimums: removing one copy must keep 3 as the minimum.' },
    { name: 'Negatives', raw: { ops: 'push -6, push 1, push -9, getMin, pop, getMin, pop, top' }, why: 'The minimum is negative and changes as values come off.' },
    { name: 'One value', raw: { ops: 'push 12, top, getMin' }, why: 'The smallest stack: the only value is both the top and the minimum.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_MIN_OPS);
    const hi = rand() < 0.4 ? 5 : 99;
    const parts: string[] = [];
    let size = 0;
    for (let k = 0; k < n; k++) {
      if (size === 0 || rand() < 0.45) {
        parts.push(`push ${S(randInt(rand, -hi, hi))}`);
        size += 1;
      } else {
        const name = ['pop', 'top', 'getMin'][randInt(rand, 0, 2)] ?? 'top';
        if (name === 'pop') size -= 1;
        parts.push(name);
      }
    }
    return { ops: parts.join(', ') };
  },
};

// ───────────────────────────── 302 Sliding Window Maximum ─────────────────────────────

export interface Window {
  readonly nums: number[];
  readonly k: number;
}

const swFn: LineNote = N(1, 'Declares solve, which returns the largest value of every window of k neighbours.', 'The playground and the tests call solve with the list and the window size.', 'The input object is destructured into nums and k; nums is only read, never changed.', 'Returning a fresh list keeps the caller\'s numbers untouched for the picture.', 'Any per-window summary: moving maximum of prices, peak load per minute.');
const swRet = (line: number): LineNote =>
  N(line, 'Returns the list of window maximums, leftmost window first.', 'There are n − k + 1 windows and each one has added exactly one entry.', 'out is already in window order, so it is returned as it is.', 'Nothing else is needed; the windows were visited in order.', 'The end of any sliding-window pass.');

const swBrute: Approach<Window, number[]> = {
  key: 'brute',
  name: 'Scan every window from scratch',
  idea: 'For each of the n − k + 1 windows, walk its k values and keep the largest. Simple and clearly right, but neighbouring windows share k − 1 values that get scanned again and again: O(n·k).',
  listing: `function solve({ nums, k }) {
  const out = [];
  for (let i = 0; i + k <= nums.length; i++) {
    let best = nums[i];
    for (let j = i + 1; j < i + k; j++) {
      if (nums[j] > best) best = nums[j];
    }
    out.push(best);
  }
  return out;
}`,
  syntaxLines: [7, 9, 11],
  notes: [
    swFn,
    N(2, 'Starts out, the list of window maximums, empty.', 'One maximum is appended per window, in order from the left.', 'An empty array literal that grows by one per outer pass.', 'Pre-sizing it to n − k + 1 slots works the same way.', 'Collecting one result per window.'),
    N(3, 'Picks each window by its first index i.', 'A window of k values starting at i must end inside the list, so i + k may not pass n.', 'The condition i + k <= nums.length stops at the last full window.', 'Looping i to n − k inclusive is the same bound written differently.', 'Enumerating all fixed-size windows of a list.'),
    N(4, 'Seeds best with the first value of the window.', 'The window is never empty, so its first value is a safe starting guess.', 'best holds a value; the inner loop raises it when something larger turns up.', 'Starting at -Infinity would also work and avoid the special first value.', 'Running maximum over a range.'),
    N(5, 'Walks the rest of the window, positions i + 1 to i + k − 1.', 'Every value in the window could be its maximum, so all of them must be looked at.', 'j stops before i + k, the first index outside the window.', 'This inner rescan is the repeated work the deque removes.', 'Scanning a subrange for an extreme value.'),
    N(6, 'Raises best when nums[j] is larger.', 'After the walk, best is the largest value in the window.', 'A strict comparison; an equal value would not change the maximum anyway.', 'Math.max(best, nums[j]) does the same in one expression.', 'Running maximum.'),
    N(8, 'Appends this window\'s maximum to out.', 'The window starting at i is finished and its answer is known.', 'out.push adds it after the earlier windows\' answers.', 'Writing out[i] = best into a pre-sized array is equivalent.', 'Recording one answer per outer-loop pass.'),
    swRet(10),
  ],
  complexity: { time: 'O(n·k)', space: 'O(n − k + 1)', reason: 'Each of the n − k + 1 windows scans its k values; only the answer list is extra memory.' },
  run({ nums, k }, t) {
    const out: number[] = [];
    t.emit('start', 2, `out starts empty; there will be ${S(nums.length - k + 1)} window(s) of size ${S(k)}.`, arrayViz(nums), [['out', []]]);
    for (let i = 0; ; i++) {
      const fits = i + k <= nums.length;
      t.emit('window', 3, fits ? `Window ${S(i + 1)} covers positions ${S(i)} to ${S(i + k - 1)}.` : `A window starting at ${S(i)} would run past the end, so every window is done.`, arrayViz(nums, fits ? { marks: { i }, range: [i, i + k - 1] } : {}), [['i', i]]);
      if (!fits) break;
      let best = nums[i] ?? 0;
      t.emit('seed', 4, `Start with the window's first value, best = ${S(best)}.`, arrayViz(nums, { marks: { i }, range: [i, i + k - 1], highlight: [i] }), [['best', best]]);
      let at = i;
      for (let j = i + 1; j < i + k; j++) {
        const v = nums[j] ?? 0;
        t.emit('scan', 5, `Look at ${S(v)} at position ${S(j)}.`, arrayViz(nums, { marks: { i, j }, range: [i, i + k - 1], highlight: [j] }), [['j', j], ['best', best]]);
        const bigger = v > best;
        if (bigger) {
          best = v;
          at = j;
        }
        t.emit('compare', 6, bigger ? `${S(v)} is larger, so best becomes ${S(best)}.` : `${S(v)} does not beat ${S(best)}; best stays.`, arrayViz(nums, { marks: { i, j }, range: [i, i + k - 1], highlight: [at] }), [['j', j], ['best', best]]);
      }
      out.push(best);
      t.emit('push', 8, `The maximum of this window is ${S(best)}. out = ${list(out)}.`, arrayViz(nums, { marks: { i }, range: [i, i + k - 1], best: [at, at] }), [['out', [...out]]]);
    }
    t.emit('return', 10, `Every window is done: ${list(out)}.`, arrayViz(nums), [['out', [...out]]]);
    return out;
  },
};

export const slidingWindowMax: AlgorithmDef<Window, number[]> = {
  id: 'sliding-window-max',
  title: 'Sliding Window Maximum',
  source: credit(57, 'Sliding Window Maximum', 302, 'sliding-window-maximum'),
  family: 'stack-queue',
  catalogueIds: ['t0057'],
  optimalName: 'Monotonic deque of indices',
  approaches: [swBrute],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from -99 to 99, commas between. Up to 10.' },
    { name: 'k', label: 'Window size k', hint: 'A whole number from 1 to the count of numbers.' },
  ],
  limits: '1–10 numbers, each from -99 to 99; 1 ≤ k ≤ count. (The original allows 100000 numbers; ten keep every window visible.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -99, hi: 99 });
    if (!nums.ok) return nums;
    const k = intValue(raw['k'], 'k', 1, nums.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { nums: nums.input, k: k.input } };
  },
  listing: `function solve({ nums, k }) {
  const dq = [];
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    if (dq.length > 0 && dq[0] <= i - k) dq.shift();
    while (dq.length > 0 && nums[dq[dq.length - 1]] <= nums[i]) {
      dq.pop();
    }
    dq.push(i);
    if (i >= k - 1) out.push(nums[dq[0]]);
  }
  return out;
}`,
  syntaxLines: [8, 11, 13],
  notes: [
    swFn,
    N(2, 'Creates dq, a double-ended queue of indices whose values fall from front to back.', 'The front then always holds the index of the largest value in the current window.', 'A JavaScript array used from both ends: shift at the front, pop and push at the back.', 'A max-heap of (value, index) also works in O(n log n); the deque is O(n).', 'Monotonic queues: moving maximum or minimum, some DP optimisations.'),
    N(3, 'Starts out, the list of window maximums, empty.', 'Each completed window adds one maximum, in order from the left.', 'An empty array literal that grows once the first window is full.', 'Pre-sizing to n − k + 1 slots works the same.', 'Collecting one result per window.'),
    N(4, 'Moves the window\'s right edge to each index i in turn.', 'Each value enters the window exactly once, when i reaches it.', 'i runs from 0 to n − 1; the window is positions i − k + 1 to i.', 'Thinking in terms of the right edge lets one pass serve every window.', 'Single-pass sliding windows.'),
    N(5, 'Drops the front index if it has slid out of the window.', 'An index at or before i − k is no longer inside the window, so its value cannot be the maximum.', 'Only the front can be stale, because the indices in dq increase from front to back; at most one leaves per step.', 'Checking the whole deque for stale indices would waste work; only the oldest can expire.', 'Expiring the oldest entry of a time window.'),
    N(6, 'Looks at the back of dq while its value is not larger than nums[i].', 'Such a value is older and no bigger, so it can never again be a window maximum while nums[i] is around.', 'The loop condition compares the value at the back index with the new value.', 'Using < instead of <= would keep equal older values; still correct, but the deque grows for nothing.', 'Maintaining a monotonic deque or stack.'),
    N(7, 'Removes that back index for good.', 'It has just been shown useless for every window still to come.', 'Each index is pushed once and popped at most once, so all pops together cost O(n).', 'Popping is what keeps the whole pass linear: the amortised argument.', 'Every monotonic structure has this line.'),
    N(9, 'Adds index i at the back of dq.', 'nums[i] may become the maximum once larger, older values leave the window.', 'push appends at the back, which keeps the values falling from front to back.', 'Storing indices rather than values is what lets line 5 tell when the front has expired.', 'The last step of each monotonic-queue iteration.'),
    N(10, 'Once the first window is full, records the value at the front of dq.', 'The front index holds the largest value inside the current window.', 'i >= k − 1 means positions i − k + 1 to i form a complete window.', 'Reading the front is O(1); no scan of the window is needed.', 'Reading the answer off a monotonic queue.'),
    swRet(12),
  ],
  complexity: { time: 'O(n)', space: 'O(k) for the deque', reason: 'Every index is pushed once and removed at most once (from the back or the front), so the loops do O(n) work in total. The deque never holds more than k indices; the answer list adds n − k + 1.' },
  run({ nums, k }, t) {
    const dq: number[] = [];
    const out: number[] = [];
    const toks = nums.map(S);
    const slots = (upto: number): string[] => nums.map((_, j) => (j < k - 1 && j <= upto ? '—' : j <= upto ? S(out[j - k + 1]) : ''));
    const pic = (at: number | null, upto: number): Viz => stackPic(toks, at, dq.map((j) => `${S(nums[j])} (index ${S(j)})`), slots(upto));
    t.emit('start', 2, 'dq starts empty. Its front will always hold the index of the window\'s largest value.', pic(null, -1), [['dq', []]]);
    t.emit('start', 3, `out starts empty; each of the ${S(nums.length - k + 1)} window(s) adds one maximum.`, pic(null, -1), [['out', []]]);
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i] ?? 0;
      t.emit('visit', 4, `i = ${S(i)}: ${S(x)} enters the window, which now covers positions ${S(Math.max(0, i - k + 1))} to ${S(i)}.`, pic(i, i - 1), [['i', i]]);
      const front = dq[0];
      if (front !== undefined && front <= i - k) {
        dq.shift();
        t.emit('expire', 5, `Index ${S(front)} (value ${S(nums[front])}) is outside the window now; drop it from the front.`, pic(i, i - 1), [['i', i], ['dq', [...dq]]]);
      }
      while (dq.length > 0 && (nums[dq[dq.length - 1] ?? 0] ?? 0) <= x) {
        const back = dq[dq.length - 1] ?? 0;
        t.emit('compare', 6, `The back holds ${S(nums[back])}, which is not larger than ${S(x)}: it can never be a maximum again.`, pic(i, i - 1), [['i', i], ['back', back]]);
        dq.pop();
        t.emit('pop', 7, `Pop index ${S(back)} off the back.`, pic(i, i - 1), [['dq', [...dq]]]);
      }
      dq.push(i);
      t.emit('push', 9, `Push index ${S(i)} at the back. dq = [${dq.join(', ')}].`, pic(i, i - 1), [['dq', [...dq]]]);
      if (i >= k - 1) {
        out.push(nums[dq[0] ?? 0] ?? 0);
        t.emit('answer', 10, `The window ${S(i - k + 1)}–${S(i)} is full. Its maximum is at the front: ${S(nums[dq[0] ?? 0])}.`, pic(i, i), [['out', [...out]]]);
      } else {
        t.emit('wait', 10, `Only ${S(i + 1)} of ${S(k)} values so far: the first window is not full yet.`, pic(i, i), [['i', i]]);
      }
    }
    t.emit('return', 12, `Every window is done: ${list(out)}.`, pic(null, nums.length - 1), [['out', [...out]]]);
    return out;
  },
  oracle({ nums, k }) {
    const out: number[] = [];
    for (let s = 0; s <= nums.length - k; s++) out.push(Math.max(...nums.slice(s, s + k)));
    return out;
  },
  format: list,
  teaching: {
    statement: 'A window of k neighbouring numbers slides across a list one position at a time, from the left end to the right end. For every position of the window, report the largest number inside it.',
    inputFormat: 'A list of 1 to 10 whole numbers from -99 to 99, and a window size k from 1 to the length of the list.',
    outputFormat: 'n − k + 1 numbers: the maximum of each window, leftmost window first.',
    intuition: 'When a new value arrives, every older value that is not larger can never be a maximum again: the new one is both bigger (or equal) and stays in the window longer. Throwing those away leaves a falling sequence whose head is the answer.',
    bruteForce: 'Scan all k values of each window: O(n·k) time, no extra memory beyond the answers.',
    optimal: 'Keep a deque of indices whose values fall from front to back. For each new index: drop the front if it left the window, pop the back while its value is not larger, push the index, and read the front once the window is full. Each index enters and leaves once: O(n).',
    edgeCases: ['k = 1: every value is its own window maximum.', 'k equal to the length: a single window, the maximum of the whole list.', 'All values negative: never seed a maximum with 0.', 'Repeated maximum values in one window.'],
    mistakes: ['Storing values instead of indices in the deque, so there is no way to tell when the front has left the window.', 'Recording an answer before the first window is full (before i reaches k − 1).', 'Expiring with < instead of <= against i − k, which keeps an index one step too long.'],
    hints: ['When a big value enters the window, which older values can you forget forever?', 'If you only keep the values that could still be a maximum, in what order do they sit?', 'How do you know the oldest kept value has slid out of the window?'],
    interview: 'Start from the O(n·k) scan, mention a heap for O(n log n), then the monotonic deque for O(n), arguing that each index is pushed and popped at most once.',
  },
  examples: [
    { name: 'Mixed', raw: { nums: '2, 9, 4, 4, 1, 6, 3', k: '3' }, why: 'The 9 stays at the front for two windows, then expires; the later 6 takes over.' },
    { name: 'Rising values', raw: { nums: '1, 3, 5, 8', k: '2' }, why: 'Every new value pops the smaller one behind it.' },
    { name: 'k = 1, negatives', raw: { nums: '-3, -8, 5', k: '1' }, why: 'Each value is its own window; negative maximums must be reported as they are.' },
    { name: 'One window', raw: { nums: '7, -2, 7, 1', k: '4' }, why: 'k equals the length, so there is a single window with a repeated maximum.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.4 ? 5 : 99;
    return { nums: Array.from({ length: n }, () => randInt(rand, -hi, hi)).join(', '), k: S(randInt(rand, 1, n)) };
  },
};

// ───────────────────────────── 303 Trapping Rainwater ─────────────────────────────

export interface Bars {
  readonly height: number[];
}

const trFn: LineNote = N(1, 'Declares solve, which returns how many units of rain the bars can hold.', 'The playground and the tests call solve with the list of bar heights.', 'The input object is destructured into height; the list is only read.', 'A plain function keeps the counting visible; nothing needs to be stored between calls.', 'Any elevation-map question: water, sand, or fill between walls.');
const trRet = (line: number): LineNote =>
  N(line, 'Returns the total water held above all the bars.', 'Every bar\'s share has been added exactly once.', 'water is a whole number of units, one unit per cell of width 1 and height 1.', 'Nothing else to compute; the per-bar amounts are not needed by the caller.', 'The end of a summing pass.');
const trAdd = (line: number, l: string, r: string): LineNote =>
  N(line, `Adds the water standing on bar i: the lower of ${l} and ${r}, minus the bar itself.`, 'Water above a bar rises to the shorter of the tallest walls on its two sides and no higher.', 'Both maxima include bar i itself, so the difference is never negative; a wall bar adds 0.', 'Simulating the rain level cell by cell would count the same units much more slowly.', 'Per-position contributions summed into a total.');

const trBrute: Approach<Bars, number> = {
  key: 'brute',
  name: 'Scan left and right from every bar',
  idea: 'For every bar, walk to the left end to find the tallest bar there, and to the right end for the tallest on that side; the water above the bar is the lower of the two minus its own height. Each bar rescans the list: O(n²).',
  listing: `function solve({ height }) {
  let water = 0;
  for (let i = 0; i < height.length; i++) {
    let left = 0;
    for (let j = 0; j <= i; j++) left = Math.max(left, height[j]);
    let right = 0;
    for (let j = i; j < height.length; j++) right = Math.max(right, height[j]);
    water += Math.min(left, right) - height[i];
  }
  return water;
}`,
  syntaxLines: [9, 11],
  notes: [
    trFn,
    N(2, 'Starts the total amount of water at 0.', 'Each bar adds its own share to this running total.', 'A let, because it is increased inside the loop.', 'Collecting per-bar amounts in an array and summing later costs extra memory.', 'Keeping a running total while scanning.'),
    N(3, 'Visits every bar i, left to right.', 'Each bar holds its own column of water, worked out independently.', 'i runs over every index of height.', 'The order does not matter here; each bar\'s answer stands alone.', 'One independent question per element.'),
    N(4, 'Starts the tallest-on-the-left at 0 for bar i.', 'Heights are never negative, so 0 is a safe starting point for a maximum.', 'left is recomputed from scratch for every bar.', 'Reusing the previous bar\'s left maximum is exactly the better approach.', 'Running maximum seeded with the lowest possible value.'),
    N(5, 'Walks bars 0 to i and keeps the tallest in left.', 'Water over bar i cannot rise above the tallest wall on its left.', 'Math.max keeps the larger of the current best and each bar; bar i itself is included.', 'This rescan repeats work for every bar: the cost the prefix arrays remove.', 'Prefix maximum computed by a scan.'),
    N(6, 'Starts the tallest-on-the-right at 0 for bar i.', 'The right side limits the water just as the left side does.', 'right is recomputed from scratch for every bar.', 'Reusing the next bar\'s right maximum is the better approach.', 'Running maximum seeded with the lowest possible value.'),
    N(7, 'Walks bars i to the end and keeps the tallest in right.', 'Water over bar i cannot rise above the tallest wall on its right.', 'Math.max over each bar from i to n − 1; bar i itself is included.', 'This second rescan is also repeated work.', 'Suffix maximum computed by a scan.'),
    trAdd(8, 'left', 'right'),
    trRet(10),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'For each of the n bars, the two inner scans together walk n + 1 bars; only a few counters are kept.' },
  run({ height }, t) {
    let water = 0;
    t.emit('start', 2, 'No water counted yet: water = 0.', arrayViz(height), [['water', 0]]);
    for (let i = 0; i < height.length; i++) {
      t.emit('visit', 3, `Bar ${S(i)} has height ${S(height[i])}. How much water stands on it?`, arrayViz(height, { marks: { i }, highlight: [i], settled: all(i) }), [['i', i]]);
      let left = 0;
      t.emit('seed', 4, 'Look left for the tallest wall; start from 0.', arrayViz(height, { marks: { i }, settled: all(i) }), [['left', 0]]);
      for (let j = 0; j <= i; j++) {
        left = Math.max(left, height[j] ?? 0);
        t.emit('left', 5, `Bar ${S(j)} (height ${S(height[j])}): the tallest on the left so far is ${S(left)}.`, arrayViz(height, { marks: { i, j }, range: [0, i], highlight: [j] }), [['j', j], ['left', left]]);
      }
      let right = 0;
      t.emit('seed', 6, 'Look right for the tallest wall; start from 0.', arrayViz(height, { marks: { i }, settled: all(i) }), [['right', 0]]);
      for (let j = i; j < height.length; j++) {
        right = Math.max(right, height[j] ?? 0);
        t.emit('right', 7, `Bar ${S(j)} (height ${S(height[j])}): the tallest on the right so far is ${S(right)}.`, arrayViz(height, { marks: { i, j }, range: [i, height.length - 1], highlight: [j] }), [['j', j], ['right', right]]);
      }
      const add = Math.min(left, right) - (height[i] ?? 0);
      water += add;
      t.emit('add', 8, `The level over bar ${S(i)} is min(${S(left)}, ${S(right)}) = ${S(Math.min(left, right))}, so it holds ${S(add)}. Total = ${S(water)}.`, arrayViz(height, { marks: { i }, highlight: [i], settled: all(i + 1) }), [['water', water]]);
    }
    t.emit('return', 10, `Every bar is counted: ${S(water)} unit(s) of water.`, arrayViz(height, { settled: all(height.length) }), [['water', water]]);
    return water;
  },
};

/** Rows of the prefix/suffix picture: height, leftMax, rightMax, water per bar. */
function trGrid(height: ReadonlyArray<number>, lm: ReadonlyArray<number | null>, rm: ReadonlyArray<number | null>, wet: ReadonlyArray<number | null>, current: readonly [number, number] | null, deps: Array<readonly [number, number]>): Viz {
  const cell = (v: number | null): string => (v === null ? '' : S(v));
  return gridViz([height.map(S), lm.map(cell), rm.map(cell), wet.map(cell)], { rowLabels: ['height', 'leftMax', 'rightMax', 'water'], current, deps, depsLabel: 'read to compute it' });
}

const trBetter: Approach<Bars, number> = {
  key: 'better',
  name: 'Prefix and suffix maximum arrays',
  idea: 'The tallest bar to the left of i is the tallest to the left of i − 1, or bar i itself; the same holds on the right. Two passes fill those maximums for every bar, and a third adds up the water: O(n) time, but two extra arrays of n.',
  listing: `function solve({ height }) {
  const n = height.length;
  const leftMax = new Array(n).fill(0);
  const rightMax = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    leftMax[i] = Math.max(i > 0 ? leftMax[i - 1] : 0, height[i]);
  }
  for (let i = n - 1; i >= 0; i--) {
    rightMax[i] = Math.max(i < n - 1 ? rightMax[i + 1] : 0, height[i]);
  }
  let water = 0;
  for (let i = 0; i < n; i++) {
    water += Math.min(leftMax[i], rightMax[i]) - height[i];
  }
  return water;
}`,
  syntaxLines: [7, 10, 14, 16],
  notes: [
    trFn,
    N(2, 'Stores the number of bars in n.', 'The three loops below all run over the bars, so a short name helps.', 'A const copy of height.length.', 'Writing height.length everywhere is the same, just longer.', 'Naming a size used several times.'),
    N(3, 'Creates leftMax: for each bar, the tallest bar from the left end up to it.', 'Storing the answers lets every bar read its left wall in O(1) later.', 'An array of n zeros; the first loop overwrites every slot.', 'Recomputing per bar (the brute force) avoids the array but costs O(n) each time.', 'Prefix aggregates: prefix sums, prefix maximums.'),
    N(4, 'Creates rightMax: for each bar, the tallest bar from it to the right end.', 'The right wall needs the same O(1) lookup as the left.', 'An array of n zeros; the second loop overwrites every slot.', 'Two pointers (the optimal approach) avoid both arrays.', 'Suffix aggregates.'),
    N(5, 'Walks the bars left to right to fill leftMax.', 'Each prefix maximum builds on the one just before it.', 'i runs from 0 to n − 1.', 'Left to right is forced: leftMax[i] needs leftMax[i − 1] first.', 'Filling a prefix table.'),
    N(6, 'Sets leftMax[i] to the larger of the previous prefix maximum and bar i.', 'The tallest bar up to i is either already known or is bar i itself.', 'Bar 0 has no previous entry, so 0 stands in for it.', 'One comparison per bar instead of a full rescan.', 'Dynamic programming in its simplest form: reuse the previous answer.'),
    N(8, 'Walks the bars right to left to fill rightMax.', 'Each suffix maximum builds on the one just after it.', 'i runs from n − 1 down to 0.', 'Right to left is forced: rightMax[i] needs rightMax[i + 1] first.', 'Filling a suffix table.'),
    N(9, 'Sets rightMax[i] to the larger of the next suffix maximum and bar i.', 'The tallest bar from i rightwards is either already known or is bar i itself.', 'The last bar has no next entry, so 0 stands in for it.', 'One comparison per bar instead of a full rescan.', 'Reusing a neighbour\'s answer from the other direction.'),
    N(11, 'Starts the total amount of water at 0.', 'The last loop adds each bar\'s share to it.', 'A let, increased inside the loop.', 'Summing in the second fill pass also works, but three passes read more clearly.', 'Keeping a running total while scanning.'),
    N(12, 'Visits every bar to add up its water.', 'Both walls of every bar are now known.', 'i runs over every index again.', 'Any order works; the tables are complete.', 'A final combining pass over precomputed tables.'),
    trAdd(13, 'leftMax[i]', 'rightMax[i]'),
    trRet(15),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Three passes of n bars each, every step O(1); the two maximum arrays hold n numbers each.' },
  run({ height }, t) {
    const n = height.length;
    const lm: Array<number | null> = height.map(() => null);
    const rm: Array<number | null> = height.map(() => null);
    const wet: Array<number | null> = height.map(() => null);
    t.emit('start', 2, `There are ${S(n)} bar(s).`, trGrid(height, lm, rm, wet, null, []), [['n', n]]);
    t.emit('alloc', 3, 'leftMax will hold, per bar, the tallest bar from the left end up to it.', trGrid(height, lm, rm, wet, null, []), [['leftMax', 'n slots']]);
    t.emit('alloc', 4, 'rightMax will hold, per bar, the tallest bar from it to the right end.', trGrid(height, lm, rm, wet, null, []), [['rightMax', 'n slots']]);
    for (let i = 0; i < n; i++) {
      t.emit('visit', 5, `Fill leftMax at bar ${S(i)}.`, trGrid(height, lm, rm, wet, [1, i], []), [['i', i]]);
      const prev = i > 0 ? (lm[i - 1] ?? 0) : 0;
      lm[i] = Math.max(prev, height[i] ?? 0);
      t.emit('left', 6, i > 0 ? `max(leftMax[${S(i - 1)}] = ${S(prev)}, height ${S(height[i])}) = ${S(lm[i])}.` : `Bar 0 has nothing to its left, so leftMax[0] is its own height ${S(lm[i])}.`, trGrid(height, lm, rm, wet, [1, i], i > 0 ? [[1, i - 1], [0, i]] : [[0, i]]), [['i', i], ['leftMax[i]', lm[i]]]);
    }
    for (let i = n - 1; i >= 0; i--) {
      t.emit('visit', 8, `Fill rightMax at bar ${S(i)}.`, trGrid(height, lm, rm, wet, [2, i], []), [['i', i]]);
      const next = i < n - 1 ? (rm[i + 1] ?? 0) : 0;
      rm[i] = Math.max(next, height[i] ?? 0);
      t.emit('right', 9, i < n - 1 ? `max(rightMax[${S(i + 1)}] = ${S(next)}, height ${S(height[i])}) = ${S(rm[i])}.` : `The last bar has nothing to its right, so rightMax is its own height ${S(rm[i])}.`, trGrid(height, lm, rm, wet, [2, i], i < n - 1 ? [[2, i + 1], [0, i]] : [[0, i]]), [['i', i], ['rightMax[i]', rm[i]]]);
    }
    let water = 0;
    t.emit('start', 11, 'Both tables are full. Now add up the water: water = 0.', trGrid(height, lm, rm, wet, null, []), [['water', 0]]);
    for (let i = 0; i < n; i++) {
      t.emit('visit', 12, `Bar ${S(i)}: its walls are ${S(lm[i])} on the left and ${S(rm[i])} on the right.`, trGrid(height, lm, rm, wet, [3, i], []), [['i', i]]);
      const add = Math.min(lm[i] ?? 0, rm[i] ?? 0) - (height[i] ?? 0);
      wet[i] = add;
      water += add;
      t.emit('add', 13, `min(${S(lm[i])}, ${S(rm[i])}) − ${S(height[i])} = ${S(add)} unit(s) on bar ${S(i)}. Total = ${S(water)}.`, trGrid(height, lm, rm, wet, [3, i], [[1, i], [2, i], [0, i]]), [['water', water]]);
    }
    t.emit('return', 15, `Every bar is counted: ${S(water)} unit(s) of water.`, trGrid(height, lm, rm, wet, null, []), [['water', water]]);
    return water;
  },
};

export const trappingRainwater: AlgorithmDef<Bars, number> = {
  id: 'trapping-rainwater',
  title: 'Trapping Rainwater',
  source: credit(9, 'Trapping Rainwater', 303, 'trapping-rainwater'),
  family: 'stack-queue',
  catalogueIds: ['t0009'],
  optimalName: 'Two pointers moving inward',
  approaches: [trBrute, trBetter],
  fields: [{ name: 'height', label: 'Bar heights', hint: 'Whole numbers from 0 to 20, commas between. Up to 10.' }],
  limits: '1–10 bars, each 0 to 20 high. (The original allows 100000 bars up to 100000 high; ten keep every bar visible.)',
  parse(raw) {
    const h = intList(raw['height'], 'height', { min: 1, max: 10, lo: 0, hi: 20 });
    return h.ok ? { ok: true, input: { height: h.input } } : h;
  },
  listing: `function solve({ height }) {
  let l = 0;
  let r = height.length - 1;
  let leftMax = 0;
  let rightMax = 0;
  let water = 0;
  while (l < r) {
    if (height[l] <= height[r]) {
      leftMax = Math.max(leftMax, height[l]);
      water += leftMax - height[l];
      l++;
    } else {
      rightMax = Math.max(rightMax, height[r]);
      water += rightMax - height[r];
      r--;
    }
  }
  return water;
}`,
  syntaxLines: [12, 16, 17, 19],
  notes: [
    trFn,
    N(2, 'Puts the left pointer l on the first bar.', 'Bars are settled from both ends inward, and l marks the next one on the left.', 'l is an index; everything before it is already counted.', 'A single pointer cannot know the far wall; two pointers each know one side.', 'Two-pointer scans from both ends: pair sums, palindromes, containers.'),
    N(3, 'Puts the right pointer r on the last bar.', 'r marks the next bar to settle on the right.', 'r is an index; everything after it is already counted.', 'Starting at the ends means each pointer has seen every bar on its own side.', 'Two-pointer scans from both ends.'),
    N(4, 'leftMax: the tallest bar seen from the left end so far.', 'It is the left wall for the bar at l.', 'Starts at 0 because heights are never negative.', 'A whole prefix array (the better approach) stores this for every bar; one number is enough here.', 'Running maximum instead of a table.'),
    N(5, 'rightMax: the tallest bar seen from the right end so far.', 'It is the right wall for the bar at r.', 'Starts at 0 because heights are never negative.', 'A whole suffix array stores this for every bar; one number is enough here.', 'Running maximum instead of a table.'),
    N(6, 'Starts the total amount of water at 0.', 'Each settled bar adds its share to it.', 'A let, increased as bars are settled.', 'Nothing simpler for a running total.', 'Keeping a running total while scanning.'),
    N(7, 'Keeps going while the pointers have not met.', 'Each pass settles one bar; when l meets r, the tallest bar remains and holds no water.', 'The loop ends with l === r, so the bar where they meet is never counted.', 'Running to l <= r would also count the meeting bar, which always adds 0 here.', 'Converging two-pointer loops.'),
    N(8, 'Compares the two pointed bars and settles the lower side.', 'If height[l] <= height[r], some bar on the right is at least as tall as anything that limits bar l, so the left wall alone decides bar l\'s water.', 'The lower side is safe to settle; the higher side waits.', 'Settling the higher side could overcount: its other wall is not known yet.', 'Greedy two-pointer moves where the smaller side is decided.'),
    N(9, 'Updates leftMax with the bar at l.', 'The wall for bar l includes bar l itself.', 'Math.max keeps the tallest seen from the left.', 'Including bar l means the water below is never negative.', 'Running maximum.'),
    N(10, 'Adds the water standing on bar l: leftMax minus its height.', 'The right side is known to be at least as tall, so leftMax is the true water level here.', 'When bar l is the new leftMax, it adds 0.', 'The min of two walls is not needed: the comparison already showed which wall is lower.', 'Summing per-position amounts.'),
    N(11, 'Moves l one bar to the right.', 'Bar l is settled and never looked at again.', 'l++ increases the index by one.', 'Nothing simpler.', 'Advancing a two-pointer scan.'),
    N(13, 'Updates rightMax with the bar at r.', 'The wall for bar r includes bar r itself.', 'Math.max keeps the tallest seen from the right.', 'Mirror image of the left branch.', 'Running maximum.'),
    N(14, 'Adds the water standing on bar r: rightMax minus its height.', 'Bar l is taller than bar r, so the left side is never the lower wall here.', 'When bar r is the new rightMax, it adds 0.', 'Mirror image of the left branch.', 'Summing per-position amounts.'),
    N(15, 'Moves r one bar to the left.', 'Bar r is settled and never looked at again.', 'r-- decreases the index by one.', 'Nothing simpler.', 'Advancing a two-pointer scan.'),
    trRet(18),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each pass of the while loop moves l or r one step closer, so there are n − 1 passes; only five numbers are kept.' },
  run({ height }, t) {
    let l = 0;
    let r = height.length - 1;
    let leftMax = 0;
    let rightMax = 0;
    let water = 0;
    const done = (): number[] => all(height.length).filter((x) => x < l || x > r);
    const pic = (hi: number[] = []): Viz => arrayViz(height, { marks: { l, r }, highlight: hi, range: [l, r], settled: done() });
    t.emit('start', 2, 'l starts on the first bar.', pic(), [['l', l]]);
    t.emit('start', 3, `r starts on the last bar (index ${S(r)}).`, pic(), [['r', r]]);
    t.emit('start', 4, 'leftMax = 0: no bar seen from the left yet.', pic(), [['leftMax', 0]]);
    t.emit('start', 5, 'rightMax = 0: no bar seen from the right yet.', pic(), [['rightMax', 0]]);
    t.emit('start', 6, 'No water counted yet: water = 0.', pic(), [['water', 0]]);
    for (;;) {
      const go = l < r;
      t.emit('loop', 7, go ? `l = ${S(l)}, r = ${S(r)}: bars are still unsettled between them.` : `l and r meet at bar ${S(l)}; the tallest bar there holds nothing.`, pic(), [['l', l], ['r', r]]);
      if (!go) break;
      const hl = height[l] ?? 0;
      const hr = height[r] ?? 0;
      if (hl <= hr) {
        t.emit('compare', 8, `${S(hl)} ≤ ${S(hr)}: the right side is at least as tall, so settle bar ${S(l)} using the left wall.`, pic([l, r]), [['l', l], ['r', r]]);
        leftMax = Math.max(leftMax, hl);
        t.emit('wall', 9, `leftMax = ${S(leftMax)}.`, pic([l]), [['leftMax', leftMax]]);
        water += leftMax - hl;
        t.emit('add', 10, `Bar ${S(l)} holds ${S(leftMax)} − ${S(hl)} = ${S(leftMax - hl)}. Total = ${S(water)}.`, pic([l]), [['water', water]]);
        l++;
        t.emit('move', 11, `Bar ${S(l - 1)} is settled; l moves to ${S(l)}.`, pic(), [['l', l]]);
      } else {
        t.emit('compare', 8, `${S(hl)} > ${S(hr)}: the left side is taller, so settle bar ${S(r)} using the right wall.`, pic([l, r]), [['l', l], ['r', r]]);
        rightMax = Math.max(rightMax, hr);
        t.emit('wall', 13, `rightMax = ${S(rightMax)}.`, pic([r]), [['rightMax', rightMax]]);
        water += rightMax - hr;
        t.emit('add', 14, `Bar ${S(r)} holds ${S(rightMax)} − ${S(hr)} = ${S(rightMax - hr)}. Total = ${S(water)}.`, pic([r]), [['water', water]]);
        r--;
        t.emit('move', 15, `Bar ${S(r + 1)} is settled; r moves to ${S(r)}.`, pic(), [['r', r]]);
      }
    }
    t.emit('return', 18, `Every bar is settled: ${S(water)} unit(s) of water.`, arrayViz(height, { settled: all(height.length) }), [['water', water]]);
    return water;
  },
  oracle({ height }) {
    // Fill level by level: at each height h, count gaps strictly between the first and last bar reaching h.
    let total = 0;
    const top = Math.max(...height);
    for (let h = 1; h <= top; h++) {
      const tall = height.map((v, k) => (v >= h ? k : -1)).filter((k) => k >= 0);
      const first = tall[0] ?? 0;
      const last = tall[tall.length - 1] ?? 0;
      for (let k = first; k <= last; k++) if ((height[k] ?? 0) < h) total += 1;
    }
    return total;
  },
  format: (o) => `${S(o)} unit(s)`,
  teaching: {
    statement: 'A row of bars of width 1 stands side by side, with the given heights. After rain, water settles in the dips between taller bars. Count how many unit squares of water are held in total.',
    inputFormat: 'A list of 1 to 10 bar heights, whole numbers from 0 to 20.',
    outputFormat: 'One whole number: the total units of water held.',
    intuition: 'The water on one bar rises to the lower of the tallest bar on its left and the tallest bar on its right, and that minus its own height is its share.',
    bruteForce: 'For each bar, scan both sides for their tallest bar: O(n²) time, O(1) space.',
    optimal: 'Better: precompute prefix and suffix maximums for O(n) time and O(n) space. Optimal: two pointers from the ends; always settle the lower side, because the other side is already known to be at least as tall. O(n) time, O(1) space.',
    edgeCases: ['A single bar or two bars hold no water at all.', 'Rising or falling heights hold nothing: one side has no wall.', 'Bars of height 0 at the ends spill everything over the edge.'],
    mistakes: ['Using the maximum of the two walls instead of the minimum.', 'Leaving bar i out of its own left/right maximum, which can make a share negative.', 'In the two-pointer version, moving the taller side instead of the shorter one.'],
    hints: ['Pick one bar. What decides how high the water above it can rise?', 'Can you avoid rescanning by remembering the tallest bar seen from each end?', 'If the left bar is lower than the right bar, do you need to know anything else to settle the left one?'],
    interview: 'Give the per-bar min(leftMax, rightMax) − height formula first, then the prefix/suffix arrays, then argue why the two-pointer version may settle the lower side without knowing the full other side.',
  },
  examples: [
    { name: 'Two basins', raw: { height: '3, 0, 1, 4, 0, 2' }, why: 'Water collects on both sides of the tall 4; the right end is lower, so both pointer branches run.' },
    { name: 'Equal walls', raw: { height: '4, 1, 1, 4' }, why: 'Two equal outer walls trap a flat pool.' },
    { name: 'Rising', raw: { height: '1, 2, 3, 4' }, why: 'Nothing is trapped: every bar is a wall for the ones before it.' },
    { name: 'One bar', raw: { height: '5' }, why: 'The smallest case: a lone bar holds no water.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 5 : 20;
    return { height: Array.from({ length: n }, () => randInt(rand, 0, hi)).join(', ') };
  },
};

// ───────────────────────────── 304 Largest rectangle in a histogram ─────────────────────────────

export interface Histogram {
  readonly heights: number[];
}

const lrFn: LineNote = N(1, 'Declares solve, which returns the area of the largest rectangle that fits inside the histogram.', 'The playground and the tests call solve with the list of bar heights.', 'The input object is destructured into heights; the list is only read.', 'A plain function; nothing has to survive between calls.', 'Largest-area questions over bars: skyline gaps, free memory blocks, maximal rectangles in grids.');
const lrRet = (line: number): LineNote =>
  N(line, 'Returns the largest area found.', 'Every bar has been tried as the height of a rectangle, so the best one has been seen.', 'best is a whole number of unit squares.', 'Returning the area only; the rectangle\'s position is not asked for.', 'The end of a maximum search.');
const lrBest = (line: number, area: string): LineNote =>
  N(line, `Keeps the larger of best and ${area}.`, 'The answer is the largest area over all candidate rectangles.', 'Math.max leaves best unchanged when the new area is not larger.', 'An if statement does the same in two lines.', 'Running maximum over candidates.');

/** The candidate rectangle of a bar, as an index window for the array picture. */
const lrPic = (heights: ReadonlyArray<number>, marks: Record<string, number>, range: readonly [number, number] | null, best: readonly [number, number] | null, hi: number[] = []): Viz =>
  arrayViz(heights, { marks, range, best, highlight: hi });

const lrBrute: Approach<Histogram, number> = {
  key: 'brute',
  name: 'Try every run of neighbouring bars',
  idea: 'For every starting bar i, stretch the rectangle right one bar at a time; its height is the lowest bar in the run, so its area is that times the width. Every pair (i, j) is tried: O(n²).',
  listing: `function solve({ heights }) {
  let best = 0;
  for (let i = 0; i < heights.length; i++) {
    let low = heights[i];
    for (let j = i; j < heights.length; j++) {
      low = Math.min(low, heights[j]);
      best = Math.max(best, low * (j - i + 1));
    }
  }
  return best;
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    lrFn,
    N(2, 'Starts the best area at 0.', 'An area is never negative, and a histogram of zero-height bars has area 0.', 'A let, raised whenever a bigger rectangle is found.', 'Starting at -Infinity would only matter if areas could be negative.', 'Running maximum seeded with the smallest valid answer.'),
    N(3, 'Picks every bar i as the left edge of a rectangle.', 'Any rectangle starts at some bar, so all left edges must be tried.', 'i runs over every index.', 'Choosing each bar as the height instead (the stack approach) needs far fewer tries.', 'Enumerating all subarrays by their start.'),
    N(4, 'Starts low, the lowest bar in the run, at bar i.', 'A run of one bar is as tall as that bar.', 'low only goes down as the run grows to the right.', 'Recomputing the minimum of the run from scratch would add another loop.', 'Running minimum over a growing window.'),
    N(5, 'Stretches the run right, one bar j at a time.', 'Every right edge from i to the end gives a different candidate rectangle.', 'j starts at i so the single-bar rectangle is included.', 'This inner loop is the O(n²) part.', 'Enumerating all subarrays that start at i.'),
    N(6, 'Lowers low if bar j is shorter.', 'A rectangle across bars i..j can be no taller than its shortest bar.', 'Math.min keeps the smaller value.', 'Nothing simpler for a running minimum.', 'Running minimum.'),
    lrBest(7, 'this run\'s area, low × (j − i + 1)'),
    lrRet(10),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Two nested loops visit every pair (i, j) once, n(n + 1)/2 of them, each in O(1); only three numbers are kept.' },
  run({ heights }, t) {
    let best = 0;
    let bestRange: readonly [number, number] | null = null;
    t.emit('start', 2, 'No rectangle measured yet: best = 0.', lrPic(heights, {}, null, null), [['best', 0]]);
    for (let i = 0; i < heights.length; i++) {
      let low = heights[i] ?? 0;
      t.emit('start', 3, `Rectangles starting at bar ${S(i)}.`, lrPic(heights, { i }, null, bestRange, [i]), [['i', i]]);
      t.emit('low', 4, `A single bar: low = ${S(low)}.`, lrPic(heights, { i }, [i, i], bestRange), [['low', low]]);
      for (let j = i; j < heights.length; j++) {
        t.emit('stretch', 5, `Stretch the run to bar ${S(j)} (height ${S(heights[j])}).`, lrPic(heights, { i, j }, [i, j], bestRange, [j]), [['j', j]]);
        low = Math.min(low, heights[j] ?? 0);
        t.emit('low', 6, `The lowest bar in ${S(i)}..${S(j)} is ${S(low)}.`, lrPic(heights, { i, j }, [i, j], bestRange), [['low', low]]);
        const area = low * (j - i + 1);
        const up = area > best;
        if (up) {
          best = area;
          bestRange = [i, j];
        }
        t.emit('area', 7, `Area ${S(low)} × ${S(j - i + 1)} = ${S(area)}. ${up ? `New best: ${S(best)}.` : `Best stays ${S(best)}.`}`, lrPic(heights, { i, j }, [i, j], bestRange), [['area', area], ['best', best]]);
      }
    }
    t.emit('return', 10, `Every run was tried. The largest area is ${S(best)}.`, lrPic(heights, {}, null, bestRange), [['best', best]]);
    return best;
  },
};

const lrBetter: Approach<Histogram, number> = {
  key: 'better',
  name: 'Previous and next smaller bar arrays',
  idea: 'The widest rectangle as tall as bar i stretches until a shorter bar on each side. One stack pass finds the previous shorter bar for every i, a second finds the next shorter one, and a third multiplies: O(n) time, but three passes and two extra arrays.',
  listing: `function solve({ heights }) {
  const n = heights.length;
  const left = new Array(n).fill(-1);
  const right = new Array(n).fill(n);
  const st = [];
  for (let i = 0; i < n; i++) {
    while (st.length > 0 && heights[st[st.length - 1]] >= heights[i]) st.pop();
    if (st.length > 0) left[i] = st[st.length - 1];
    st.push(i);
  }
  st.length = 0;
  for (let i = n - 1; i >= 0; i--) {
    while (st.length > 0 && heights[st[st.length - 1]] >= heights[i]) st.pop();
    if (st.length > 0) right[i] = st[st.length - 1];
    st.push(i);
  }
  let best = 0;
  for (let i = 0; i < n; i++) {
    best = Math.max(best, heights[i] * (right[i] - left[i] - 1));
  }
  return best;
}`,
  syntaxLines: [10, 16, 20, 22],
  notes: [
    lrFn,
    N(2, 'Stores the number of bars in n.', 'It is used as a bound and as the "no shorter bar on the right" marker.', 'A const copy of heights.length.', 'Writing heights.length everywhere is the same, just longer.', 'Naming a size used several times.'),
    N(3, 'Creates left: for each bar, the index of the nearest shorter bar to its left.', '-1 means no shorter bar on the left, so the rectangle reaches the left end.', 'An array of n entries, each -1 until the first pass finds something.', 'Scanning left from each bar would find the same index in O(n) per bar.', 'Previous-smaller-element tables.'),
    N(4, 'Creates right: for each bar, the index of the nearest shorter bar to its right.', 'n means no shorter bar on the right, so the rectangle reaches the right end.', 'An array of n entries, each n until the second pass finds something.', 'Using n rather than -1 keeps the width formula the same for every bar.', 'Next-smaller-element tables.'),
    N(5, 'Creates st, a stack of indices whose heights rise from bottom to top.', 'The top is always the nearest bar that could still be someone\'s shorter neighbour.', 'A JavaScript array used only through push, pop and its last element.', 'The single-pass version (the optimal approach) needs only this one stack.', 'Monotonic stacks: nearest smaller or greater elements.'),
    N(6, 'Walks the bars left to right to find each previous shorter bar.', 'A bar\'s left neighbour must have been seen before it.', 'i runs from 0 to n − 1.', 'Left to right is forced for "previous" questions.', 'Filling a previous-element table.'),
    N(7, 'Pops every index whose bar is at least as tall as bar i.', 'Such a bar is not shorter than bar i, and bar i hides it from everything further right.', 'The while condition reads the top index\'s height; each index is popped at most once.', 'Using > instead of >= would leave equal bars, giving a not-strictly-shorter neighbour.', 'Maintaining a monotonic stack.'),
    N(8, 'If anything is left, the top is the nearest shorter bar on the left.', 'Every bar between it and i was popped for being at least as tall as bar i.', 'Reads the top without removing it; it may serve later bars too.', 'An empty stack leaves left[i] at -1: no shorter bar.', 'Reading an answer off a monotonic stack.'),
    N(9, 'Pushes i as a candidate for the bars to its right.', 'Bar i is the nearest bar of all for the next one.', 'push keeps the heights rising from bottom to top.', 'Pushing indices rather than heights lets the answer be a position.', 'The last step of each monotonic-stack iteration.'),
    N(11, 'Empties the stack for the second pass.', 'The right-to-left pass must start with no candidates.', 'Setting length to 0 drops every element in place.', 'Creating a new array with st = [] would need a let instead of const.', 'Reusing a scratch structure between passes.'),
    N(12, 'Walks the bars right to left to find each next shorter bar.', 'A bar\'s right neighbour must have been seen before it.', 'i runs from n − 1 down to 0.', 'Right to left is forced for "next" questions.', 'Filling a next-element table.'),
    N(13, 'Pops every index whose bar is at least as tall as bar i.', 'Those bars cannot be the next shorter bar for i or anything further left.', 'The same test as the first pass, from the other side.', 'Mirror image of the first pass.', 'Maintaining a monotonic stack.'),
    N(14, 'If anything is left, the top is the nearest shorter bar on the right.', 'Every bar between i and it was popped for being at least as tall.', 'An empty stack leaves right[i] at n: no shorter bar.', 'Mirror image of the first pass.', 'Reading an answer off a monotonic stack.'),
    N(15, 'Pushes i as a candidate for the bars to its left.', 'Bar i is the nearest bar of all for the next one visited.', 'push keeps the heights rising from bottom to top.', 'Mirror image of the first pass.', 'The last step of each monotonic-stack iteration.'),
    N(17, 'Starts the best area at 0.', 'The last loop compares every bar\'s widest rectangle against it.', 'A let, raised when a bigger rectangle is found.', 'Nothing simpler for a running maximum.', 'Running maximum seeded with the smallest valid answer.'),
    N(18, 'Visits every bar as the height of a rectangle.', 'The best rectangle is as tall as its shortest bar, so some bar is its height.', 'i runs over every index.', 'Any order works; both tables are complete.', 'A final combining pass over precomputed tables.'),
    lrBest(19, 'bar i\'s widest rectangle, heights[i] × (right[i] − left[i] − 1)'),
    lrRet(21),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each of the two stack passes pushes and pops every index at most once; the last pass is n steps. left, right and the stack hold up to n numbers each.' },
  run({ heights }, t) {
    const n = heights.length;
    const left = heights.map(() => -1);
    const right = heights.map(() => n);
    const st: number[] = [];
    const toks = heights.map(S);
    const pic = (at: number | null, row: ReadonlyArray<number>, upto: (k: number) => boolean): Viz => stackPic(toks, at, st.map((k) => `${S(heights[k])} (bar ${S(k)})`), row.map((v, k) => (upto(k) ? S(v) : '')));
    t.emit('start', 2, `There are ${S(n)} bar(s).`, pic(null, left, () => false), [['n', n]]);
    t.emit('alloc', 3, 'left[i] will hold the nearest shorter bar on the left; -1 means none.', pic(null, left, () => false), [['left', [...left]]]);
    t.emit('alloc', 4, `right[i] will hold the nearest shorter bar on the right; ${S(n)} means none.`, pic(null, right, () => false), [['right', [...right]]]);
    t.emit('start', 5, 'The stack starts empty; the picture shows left[] filling in first.', pic(null, left, () => false), [['st', []]]);
    for (let i = 0; i < n; i++) {
      const h = heights[i] ?? 0;
      t.emit('visit', 6, `Bar ${S(i)}, height ${S(h)}: find the nearest shorter bar on its left.`, pic(i, left, (k) => k < i), [['i', i]]);
      while (st.length > 0 && (heights[st[st.length - 1] ?? 0] ?? 0) >= h) {
        const p = st.pop() ?? 0;
        t.emit('pop', 7, `Bar ${S(p)} (height ${S(heights[p])}) is not shorter than ${S(h)}: pop it.`, pic(i, left, (k) => k < i), [['st', [...st]]]);
      }
      if (st.length > 0) left[i] = st[st.length - 1] ?? -1;
      t.emit('left', 8, left[i] === -1 ? `Nothing shorter on the left: left[${S(i)}] stays -1.` : `The top, bar ${S(left[i])}, is shorter: left[${S(i)}] = ${S(left[i])}.`, pic(i, left, (k) => k <= i), [['left[i]', left[i]]]);
      st.push(i);
      t.emit('push', 9, `Push bar ${S(i)} as a candidate for the bars to its right.`, pic(i, left, (k) => k <= i), [['st', [...st]]]);
    }
    st.length = 0;
    t.emit('clear', 11, 'Empty the stack; now fill right[] from the right end.', pic(null, right, () => false), [['st', []]]);
    for (let i = n - 1; i >= 0; i--) {
      const h = heights[i] ?? 0;
      t.emit('visit', 12, `Bar ${S(i)}, height ${S(h)}: find the nearest shorter bar on its right.`, pic(i, right, (k) => k > i), [['i', i]]);
      while (st.length > 0 && (heights[st[st.length - 1] ?? 0] ?? 0) >= h) {
        const p = st.pop() ?? 0;
        t.emit('pop', 13, `Bar ${S(p)} (height ${S(heights[p])}) is not shorter than ${S(h)}: pop it.`, pic(i, right, (k) => k > i), [['st', [...st]]]);
      }
      if (st.length > 0) right[i] = st[st.length - 1] ?? n;
      t.emit('right', 14, right[i] === n ? `Nothing shorter on the right: right[${S(i)}] stays ${S(n)}.` : `The top, bar ${S(right[i])}, is shorter: right[${S(i)}] = ${S(right[i])}.`, pic(i, right, (k) => k >= i), [['right[i]', right[i]]]);
      st.push(i);
      t.emit('push', 15, `Push bar ${S(i)} as a candidate for the bars to its left.`, pic(i, right, (k) => k >= i), [['st', [...st]]]);
    }
    let best = 0;
    let bestRange: readonly [number, number] | null = null;
    t.emit('start', 17, 'Both tables are full. best = 0.', lrPic(heights, {}, null, null), [['best', 0]]);
    for (let i = 0; i < n; i++) {
      const L = left[i] ?? -1;
      const R = right[i] ?? n;
      t.emit('visit', 18, `Bar ${S(i)} as the height: its rectangle runs from bar ${S(L + 1)} to bar ${S(R - 1)}.`, lrPic(heights, { i }, [L + 1, R - 1], bestRange, [i]), [['i', i]]);
      const area = (heights[i] ?? 0) * (R - L - 1);
      const up = area > best;
      if (up) {
        best = area;
        bestRange = [L + 1, R - 1];
      }
      t.emit('area', 19, `Area ${S(heights[i])} × ${S(R - L - 1)} = ${S(area)}. ${up ? `New best: ${S(best)}.` : `Best stays ${S(best)}.`}`, lrPic(heights, { i }, [L + 1, R - 1], bestRange), [['area', area], ['best', best]]);
    }
    t.emit('return', 21, `Every bar was tried as the height. The largest area is ${S(best)}.`, lrPic(heights, {}, null, bestRange), [['best', best]]);
    return best;
  },
};

export const largestRectangleHistogram: AlgorithmDef<Histogram, number> = {
  id: 'largest-rectangle-histogram',
  title: 'Largest rectangle in a histogram',
  source: credit(39, 'Largest rectangle in a histogram', 304, 'largest-rectangle-in-a-histogram'),
  family: 'stack-queue',
  catalogueIds: ['t0039'],
  optimalName: 'One pass with a rising stack',
  approaches: [lrBrute, lrBetter],
  fields: [{ name: 'heights', label: 'Bar heights', hint: 'Whole numbers from 0 to 20, commas between. Up to 10.' }],
  limits: '1–10 bars, each 0 to 20 high. (The original allows 100000 bars up to 10000 high; ten keep every bar visible.)',
  parse(raw) {
    const h = intList(raw['heights'], 'heights', { min: 1, max: 10, lo: 0, hi: 20 });
    return h.ok ? { ok: true, input: { heights: h.input } } : h;
  },
  listing: `function solve({ heights }) {
  const st = [];
  let best = 0;
  for (let i = 0; i <= heights.length; i++) {
    const h = i === heights.length ? 0 : heights[i];
    while (st.length > 0 && heights[st[st.length - 1]] >= h) {
      const top = st.pop();
      const left = st.length > 0 ? st[st.length - 1] : -1;
      best = Math.max(best, heights[top] * (i - left - 1));
    }
    st.push(i);
  }
  return best;
}`,
  syntaxLines: [10, 12, 14],
  notes: [
    lrFn,
    N(2, 'Creates st, a stack of bar indices whose heights rise from bottom to top.', 'A bar stays on the stack until a shorter bar shows where its rectangle must stop on the right.', 'A JavaScript array used only through push, pop and its last element.', 'Two separate passes for previous and next shorter bars (the better approach) do the same in three loops.', 'Monotonic stacks: histogram areas, stock spans, next smaller elements.'),
    N(3, 'Starts the best area at 0.', 'An area is never negative; all-zero bars give 0.', 'A let, raised when a popped bar gives a bigger rectangle.', 'Nothing simpler for a running maximum.', 'Running maximum seeded with the smallest valid answer.'),
    N(4, 'Walks every bar, plus one extra step past the end.', 'The extra step acts as a bar of height 0 that flushes every bar still on the stack.', 'i runs from 0 to n inclusive.', 'A separate loop after the main one to empty the stack works too, but repeats the area code.', 'Sentinel values that remove special cases at the end of a scan.'),
    N(5, 'Takes the current height, or 0 for the extra step past the end.', 'Height 0 is shorter than or equal to every bar, so it pops them all.', 'A conditional expression picks the sentinel when i equals the length.', 'Appending a 0 to a copy of the array does the same.', 'Sentinels at the end of a scan.'),
    N(6, 'Pops while the bar on top is at least as tall as the current height.', 'The current bar is the first shorter (or equal) bar to the right of the top one, so the top bar\'s rectangle ends here.', 'Each index is pushed once and popped once, so all pops cost O(n) in total.', 'Popping on >= instead of > is fine: an equal bar further right finishes the same rectangle with the full width.', 'Maintaining a monotonic stack.'),
    N(7, 'Removes the top bar; its rectangle is decided now.', 'Its right edge is just before i, and its left edge is just after the bar now below it.', 'pop returns the index of the bar being finished.', 'Using the height alone would lose the position needed for the width.', 'Every monotonic stack has this line.'),
    N(8, 'Finds the left boundary: the bar now on top, or -1 if the stack is empty.', 'The bar below in the stack is the nearest shorter bar on the left; everything between was taller and already popped.', 'An empty stack means no shorter bar on the left, so the rectangle reaches index 0.', 'A precomputed left[] array (the better approach) stores the same number.', 'Reading the previous smaller element off a stack.'),
    lrBest(9, 'the popped bar\'s rectangle, heights[top] × (i − left − 1)'),
    N(11, 'Pushes i onto the stack.', 'Its own rectangle is not finished until a shorter bar appears on its right.', 'push keeps the heights rising from bottom to top; on the final step it pushes the sentinel index, which is harmless.', 'Pushing indices, not heights, keeps the width computable.', 'The last step of each monotonic-stack iteration.'),
    lrRet(13),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each index is pushed once and popped once across the whole loop, so the while loop does O(n) work in total. The stack holds at most n + 1 indices.' },
  run({ heights }, t) {
    const n = heights.length;
    const st: number[] = [];
    const areas: Array<number | null> = heights.map(() => null);
    let best = 0;
    const toks = [...heights.map(S), 'end (0)'];
    const pic = (at: number | null): Viz => stackPic(toks, at, st.map((k) => (k === n ? 'end' : `${S(heights[k])} (bar ${S(k)})`)), [...areas.map((a) => (a === null ? '' : `area ${S(a)}`)), '']);
    t.emit('start', 2, 'The stack starts empty. Each bar will wait on it until a shorter bar ends its rectangle.', pic(null), [['st', []]]);
    t.emit('start', 3, 'No rectangle measured yet: best = 0.', pic(null), [['best', 0]]);
    for (let i = 0; i <= n; i++) {
      t.emit('visit', 4, i < n ? `Step to bar ${S(i)}.` : 'One step past the end: an imaginary bar of height 0 finishes every bar left.', pic(i), [['i', i]]);
      const h = i === n ? 0 : (heights[i] ?? 0);
      t.emit('height', 5, i < n ? `The current height is ${S(h)}.` : 'The current height is the sentinel 0.', pic(i), [['h', h]]);
      while (st.length > 0 && (heights[st[st.length - 1] ?? 0] ?? 0) >= h) {
        const topI = st[st.length - 1] ?? 0;
        t.emit('compare', 6, `Bar ${S(topI)} (height ${S(heights[topI])}) is not shorter than ${S(h)}: its rectangle cannot reach past index ${S(i - 1)}.`, pic(i), [['i', i], ['top', topI]]);
        const top = st.pop() ?? 0;
        t.emit('pop', 7, `Pop bar ${S(top)}; its rectangle is decided now.`, pic(i), [['top', top]]);
        const left = st.length > 0 ? (st[st.length - 1] ?? -1) : -1;
        t.emit('left', 8, left === -1 ? 'The stack is empty: nothing shorter on the left, so the rectangle starts at bar 0.' : `Bar ${S(left)} below it is shorter, so the rectangle starts at bar ${S(left + 1)}.`, pic(i), [['left', left]]);
        const area = (heights[top] ?? 0) * (i - left - 1);
        areas[top] = area;
        best = Math.max(best, area);
        t.emit('area', 9, `Bar ${S(top)}: ${S(heights[top])} × width ${S(i - left - 1)} = ${S(area)}. best = ${S(best)}.`, pic(i), [['area', area], ['best', best]]);
      }
      st.push(i);
      t.emit('push', 11, i < n ? `Push bar ${S(i)}; its rectangle stays open until a shorter bar arrives.` : 'Push the sentinel index; the loop ends here.', pic(i), [['st', [...st]]]);
    }
    t.emit('return', 13, `Every bar has been popped and measured. The largest area is ${S(best)}.`, pic(null), [['best', best]]);
    return best;
  },
  oracle({ heights }) {
    // For each bar, walk outwards while neighbours are at least as tall.
    let best = 0;
    heights.forEach((h, k) => {
      let a = k;
      let b = k;
      while (a > 0 && (heights[a - 1] ?? 0) >= h) a -= 1;
      while (b < heights.length - 1 && (heights[b + 1] ?? 0) >= h) b += 1;
      best = Math.max(best, h * (b - a + 1));
    });
    return best;
  },
  format: (o) => `area ${S(o)}`,
  teaching: {
    statement: 'Bars of width 1 stand side by side with the given heights. Find the area of the largest axis-aligned rectangle that fits entirely inside the bars.',
    inputFormat: 'A list of 1 to 10 bar heights, whole numbers from 0 to 20.',
    outputFormat: 'One whole number: the largest area.',
    intuition: 'The best rectangle is exactly as tall as its shortest bar. So for each bar, ask how wide a rectangle of that bar\'s height can be: it stretches until a shorter bar on each side.',
    bruteForce: 'Try every run of neighbouring bars, keeping the running minimum height: O(n²) time, O(1) space.',
    optimal: 'Better: two stack passes find the previous and next shorter bar for every bar, then one pass multiplies height by width (O(n) time, three passes). Optimal: one pass with a rising stack; when a shorter bar arrives, pop the taller ones and measure each popped bar\'s rectangle right away, its left edge being the bar beneath it on the stack.',
    edgeCases: ['A single bar: the answer is its height.', 'Zero-height bars split the histogram; nothing can span them.', 'All bars equal: the whole histogram is the answer.'],
    mistakes: ['Computing the width as i − left instead of i − left − 1, off by one.', 'Forgetting to flush the bars still on the stack at the end (no sentinel step).', 'Popping on > only and then mishandling equal heights in the width formula.'],
    hints: ['If you fix the height of the rectangle to one bar\'s height, how far can it stretch?', 'Which bar ends that stretch on the right? On the left?', 'When a shorter bar arrives, which earlier rectangles can no longer grow?'],
    interview: 'Explain the "every bar as the height" idea first, then previous/next smaller arrays, then the single pass. Be ready to justify the width formula with the stack\'s left neighbour.',
  },
  examples: [
    { name: 'Mixed', raw: { heights: '3, 5, 6, 2, 4, 4, 1' }, why: 'The best rectangle is as low as the 2 but spans six bars; taller narrow rectangles lose.' },
    { name: 'Equal bars', raw: { heights: '4, 4, 4' }, why: 'Repeated heights: the whole row is one rectangle.' },
    { name: 'Zero splits', raw: { heights: '2, 0, 2' }, why: 'A zero bar stops every rectangle from crossing it.' },
    { name: 'One bar', raw: { heights: '7' }, why: 'The smallest case: the only rectangle is the bar itself.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 5 : 20;
    return { heights: Array.from({ length: n }, () => randInt(rand, 0, hi)).join(', ') };
  },
};

// ───────────────────────────── 305 Maximal Rectangle ─────────────────────────────

export interface Matrix {
  readonly grid: number[][];
}

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';
interface Box {
  readonly r1: number;
  readonly c1: number;
  readonly r2: number;
  readonly c2: number;
}
const inBox = (b: Box | null, r: number, c: number): boolean => b !== null && r >= b.r1 && r <= b.r2 && c >= b.c1 && c <= b.c2;

/** The matrix with the rectangle being tried (on) and the best one so far (done); 0 cells are off. */
function mrPic(grid: ReadonlyArray<ReadonlyArray<number>>, trying: Box | null, best: Box | null, current: readonly [number, number] | null, extra: ReadonlyArray<string> | null = null, muteFrom = Infinity): Viz {
  const cells = grid.map((row) => row.map(S));
  const tones: Tone[][] = grid.map((row, r) => row.map((v, c): Tone => (inBox(trying, r, c) ? 'on' : inBox(best, r, c) ? 'done' : r > muteFrom ? 'muted' : v === 0 ? 'off' : 'plain')));
  const rowLabels = grid.map((_, r) => `row ${S(r)}`);
  if (extra !== null) {
    cells.push([...extra]);
    tones.push(extra.map((): Tone => 'plain'));
    rowLabels.push('heights');
  }
  return gridViz(cells, { rowLabels, tones, current, depsLabel: 'read to compute it' });
}

const mrFn: LineNote = N(1, 'Declares solve, which returns the area of the largest rectangle made only of 1 cells.', 'The playground and the tests call solve with the parsed 0/1 matrix.', 'The input object is destructured into grid, an array of rows of 0s and 1s; it is only read.', 'A plain function; nothing needs to persist between calls.', 'Largest free block in a floor plan, an image mask or a seat map.');
const mrRet = (line: number): LineNote =>
  N(line, 'Returns the largest area found.', 'Every candidate rectangle has been measured, so the best one has been seen.', 'best counts cells: width times height of the winning rectangle.', 'Only the area is asked for; the position could be tracked alongside if needed.', 'The end of a maximum search.');

const mrBrute: Approach<Matrix, number> = {
  key: 'brute',
  name: 'Grow a rectangle from every top-left cell',
  idea: 'Treat every cell as a top-left corner. Grow downward one row at a time, shrinking the width to the run of 1s that every row so far allows, and measure each shape. Every corner repeats the scanning of the rows below it: O((rows·cols)²) in the worst case.',
  listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  let best = 0;
  for (let r1 = 0; r1 < rows; r1++) {
    for (let c1 = 0; c1 < cols; c1++) {
      let width = cols - c1;
      for (let r2 = r1; r2 < rows && width > 0; r2++) {
        let w = 0;
        while (w < width && grid[r2][c1 + w] === 1) w++;
        width = w;
        best = Math.max(best, width * (r2 - r1 + 1));
      }
    }
  }
  return best;
}`,
  syntaxLines: [13, 14, 15, 17],
  notes: [
    mrFn,
    N(2, 'Stores the number of rows.', 'It bounds both the top-left row and how far a rectangle can grow down.', 'A const copy of grid.length.', 'Writing grid.length everywhere is the same, just longer.', 'Naming a size used several times.'),
    N(3, 'Stores the number of columns.', 'It bounds the top-left column and the widest a rectangle can start.', 'Every row has the same width, so row 0 tells it.', 'Nothing simpler; the parser guarantees equal row widths.', 'Naming a size used several times.'),
    N(4, 'Starts the best area at 0.', 'A matrix of only 0s has no rectangle of 1s, and its answer is 0.', 'A let, raised when a bigger rectangle is measured.', 'Nothing simpler for a running maximum.', 'Running maximum seeded with the smallest valid answer.'),
    N(5, 'Picks every row r1 as the top row of a rectangle.', 'Every rectangle has some top row, so all of them must be tried.', 'r1 runs over every row index.', 'Building row heights instead (the optimal approach) avoids picking corners at all.', 'Enumerating all top-left corners of a grid.'),
    N(6, 'Picks every column c1 as the left column of a rectangle.', 'Together with r1 this fixes the top-left corner.', 'c1 runs over every column index.', 'Nothing simpler for listing every corner.', 'Enumerating all top-left corners of a grid.'),
    N(7, 'Starts the allowed width at everything from c1 to the right edge.', 'Before any row is checked, the rectangle could be as wide as the matrix allows.', 'cols − c1 columns remain from c1 to the right edge.', 'Infinity would work too; the true limit is tidier.', 'An upper bound that only shrinks.'),
    N(8, 'Grows the rectangle down one row r2 at a time, while it still has width.', 'Each extra row gives a taller candidate, until a row has a 0 right at c1.', 'The loop stops early when width reaches 0: no taller shape can start at this corner.', 'Without the width check it would keep scanning rows that can only give area 0.', 'Growing a shape step by step with early exit.'),
    N(9, 'Starts counting the run of 1s in row r2 from column c1.', 'The rectangle\'s width on this row is how many 1s follow c1 in a row.', 'w counts cells, starting from none.', 'Nothing simpler for counting a run.', 'Measuring a run of equal values.'),
    N(10, 'Extends the run while it is still inside the allowed width and the cell is 1.', 'The rectangle cannot be wider than the rows above allowed, nor cross a 0.', 'w stops at the first 0 or at the old width, whichever comes first.', 'This rescan of cells, repeated for every corner, is the brute force\'s cost.', 'Scanning a run with two stopping conditions.'),
    N(11, 'Narrows the allowed width to this row\'s run.', 'Every row of the rectangle must be all 1s across its full width.', 'width only goes down, never up, as rows are added.', 'Keeping a per-row width list would allow the same check later, at extra cost.', 'Running minimum over rows.'),
    N(12, 'Measures width × height for the rectangle from row r1 to r2 and keeps the best.', 'It is a valid all-1 rectangle, so it is a candidate answer.', 'The height is r2 − r1 + 1 rows; Math.max keeps the larger area.', 'An if statement does the same in two lines.', 'Running maximum over candidates.'),
    mrRet(16),
  ],
  complexity: { time: 'O((rows·cols)²)', space: 'O(1)', reason: 'For each of the rows·cols corners, the rows below are scanned up to cols cells each; only a few counters are kept.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    let best = 0;
    let bestBox: Box | null = null;
    t.emit('start', 2, `The matrix has ${S(rows)} row(s).`, mrPic(grid, null, null, null), [['rows', rows]]);
    t.emit('start', 3, `It has ${S(cols)} column(s).`, mrPic(grid, null, null, null), [['cols', cols]]);
    t.emit('start', 4, 'No rectangle measured yet: best = 0.', mrPic(grid, null, null, null), [['best', 0]]);
    for (let r1 = 0; r1 < rows; r1++) {
      t.emit('row', 5, `Top row r1 = ${S(r1)}.`, mrPic(grid, null, bestBox, null), [['r1', r1]]);
      for (let c1 = 0; c1 < cols; c1++) {
        t.emit('corner', 6, `Top-left corner (${S(r1)}, ${S(c1)}).`, mrPic(grid, null, bestBox, [r1, c1]), [['r1', r1], ['c1', c1]]);
        let width = cols - c1;
        t.emit('width', 7, `At most ${S(width)} column(s) fit from column ${S(c1)}.`, mrPic(grid, null, bestBox, [r1, c1]), [['width', width]]);
        for (let r2 = r1; r2 < rows && width > 0; r2++) {
          t.emit('grow', 8, `Try growing the rectangle down to row ${S(r2)}.`, mrPic(grid, { r1, c1, r2: r2 - 1, c2: c1 + width - 1 }, bestBox, [r2, c1]), [['r2', r2], ['width', width]]);
          const row = grid[r2] ?? [];
          let w = 0;
          t.emit('run', 9, `Count the 1s in row ${S(r2)} starting at column ${S(c1)}.`, mrPic(grid, null, bestBox, [r2, c1]), [['w', 0]]);
          while (w < width && row[c1 + w] === 1) {
            w++;
            t.emit('extend', 10, `Cell (${S(r2)}, ${S(c1 + w - 1)}) is 1: the run is ${S(w)} long.`, mrPic(grid, { r1: r2, c1, r2, c2: c1 + w - 1 }, bestBox, [r2, c1 + w - 1]), [['w', w]]);
          }
          if (w < width) t.emit('stop', 10, `Cell (${S(r2)}, ${S(c1 + w)}) is 0: the run stops at ${S(w)}.`, mrPic(grid, null, bestBox, [r2, c1 + w]), [['w', w]]);
          width = w;
          const box: Box | null = width > 0 ? { r1, c1, r2, c2: c1 + width - 1 } : null;
          t.emit('narrow', 11, `The rectangle can be ${S(width)} wide from row ${S(r1)} to row ${S(r2)}.`, mrPic(grid, box, bestBox, null), [['width', width]]);
          const area = width * (r2 - r1 + 1);
          if (area > best) {
            best = area;
            bestBox = box;
          }
          t.emit('area', 12, `Area ${S(width)} × ${S(r2 - r1 + 1)} = ${S(area)}. best = ${S(best)}.`, mrPic(grid, box, bestBox, null), [['area', area], ['best', best]]);
        }
      }
    }
    t.emit('return', 16, `Every corner was tried. The largest area is ${S(best)}.`, mrPic(grid, null, bestBox, null), [['best', best]]);
    return best;
  },
};

export const maximalRectangle: AlgorithmDef<Matrix, number> = {
  id: 'maximal-rectangle',
  title: 'Maximum Rectangles',
  source: credit(312, 'Maximum Rectangles', 305, 'maximum-rectangles'),
  family: 'stack-queue',
  catalogueIds: ['t0312'],
  optimalName: 'Row heights + histogram stack',
  approaches: [mrBrute],
  fields: [{ name: 'grid', label: 'Matrix', hint: 'One row per line, 0s and 1s, e.g. 1101. Up to 5 rows and 5 columns.', multiline: true }],
  limits: '1–5 rows, 1–5 columns, cells 0 or 1. (The original allows 1000 × 1000; five by five keeps every cell visible.)',
  parse(raw) {
    const g = bitGrid(raw['grid'], 'grid', 5, 5);
    return g.ok ? { ok: true, input: { grid: g.input } } : g;
  },
  listing: `function solve({ grid }) {
  const cols = grid[0].length;
  const heights = new Array(cols).fill(0);
  let best = 0;
  for (const row of grid) {
    for (let c = 0; c < cols; c++) {
      heights[c] = row[c] === 1 ? heights[c] + 1 : 0;
    }
    const st = [];
    for (let i = 0; i <= cols; i++) {
      const h = i === cols ? 0 : heights[i];
      while (st.length > 0 && heights[st[st.length - 1]] >= h) {
        const top = st.pop();
        const left = st.length > 0 ? st[st.length - 1] : -1;
        best = Math.max(best, heights[top] * (i - left - 1));
      }
      st.push(i);
    }
  }
  return best;
}`,
  syntaxLines: [8, 16, 18, 19, 21],
  notes: [
    mrFn,
    N(2, 'Stores the number of columns.', 'Each row becomes a histogram with one bar per column.', 'Every row has the same width, so row 0 tells it.', 'Nothing simpler; the parser guarantees equal widths.', 'Naming a size used several times.'),
    N(3, 'Creates heights: for each column, how many 1s stand stacked up to the current row.', 'Read from the current row upward, the matrix is a histogram of these heights.', 'An array of zeros, updated row by row.', 'Recomputing every column\'s run from scratch per row would add a factor of rows.', 'Reducing a 2D problem to a sequence of 1D problems.'),
    N(4, 'Starts the best area at 0.', 'A matrix of only 0s has answer 0.', 'A let, raised when a bigger rectangle is measured.', 'Nothing simpler for a running maximum.', 'Running maximum seeded with the smallest valid answer.'),
    N(5, 'Takes the rows one at a time, top to bottom.', 'Each row is the base of a histogram built from the rows above it.', 'for…of gives the row array; its index is not needed.', 'Processing bottom-up would work equally with heights counted downward.', 'Sweeping a grid row by row.'),
    N(6, 'Visits every column to update its height.', 'Every bar of the histogram may change with the new row.', 'c runs over every column.', 'Nothing simpler.', 'Updating a per-column summary.'),
    N(7, 'Grows the column\'s bar on a 1, or resets it to 0 on a 0.', 'A rectangle resting on this row needs unbroken 1s going up, and a 0 breaks them.', 'The conditional adds 1 to the old height or sets 0.', 'Keeping the old height through a 0 would let rectangles include a 0 cell.', 'Run lengths that reset on a break, like consecutive-day streaks.'),
    N(9, 'Creates an empty stack of column indices for this row\'s histogram.', 'The largest rectangle in a histogram is found with a rising stack, one fresh stack per row.', 'A JavaScript array used through push, pop and its last element.', 'Reusing one stack would need clearing anyway; a new one is clearer.', 'Monotonic stacks: histogram areas.'),
    N(10, 'Walks every column, plus one extra step past the end.', 'The extra step acts as a bar of height 0 that flushes the bars left on the stack.', 'i runs from 0 to cols inclusive.', 'A separate flush loop would repeat the area code.', 'Sentinel values that remove special cases at the end of a scan.'),
    N(11, 'Takes the current bar height, or 0 for the extra step.', 'Height 0 is no taller than any bar, so it pops them all.', 'A conditional expression picks the sentinel when i equals cols.', 'Appending a 0 to a copy of heights does the same.', 'Sentinels at the end of a scan.'),
    N(12, 'Pops while the bar on top is at least as tall as the current one.', 'The current column is the first bar to the right that is not taller, so the top bar\'s rectangle ends just before it.', 'Each column index is pushed and popped once per row: O(cols) per row in total.', 'Popping on >= is safe: an equal bar later finishes the same rectangle with its full width.', 'Maintaining a monotonic stack.'),
    N(13, 'Removes the top bar; its rectangle is decided now.', 'Its right edge is column i − 1 and its left edge is just after the bar below it.', 'pop returns the column index being finished.', 'Keeping the index, not the height, keeps the width computable.', 'Every monotonic stack has this line.'),
    N(14, 'Finds the left boundary: the bar now on top, or -1 when the stack is empty.', 'The bar below on the stack is the nearest shorter column on the left.', 'An empty stack means the rectangle reaches column 0.', 'A precomputed previous-smaller array would hold the same index.', 'Reading the previous smaller element off a stack.'),
    N(15, 'Measures height × width for the popped bar and keeps the best.', 'That rectangle has only 1s: every column in it is at least that tall above this row.', 'The width is i − left − 1 columns; Math.max keeps the larger area.', 'An if statement does the same in two lines.', 'Running maximum over candidates.'),
    N(17, 'Pushes column i onto the stack.', 'Its rectangle stays open until a shorter bar arrives on the right.', 'push keeps heights rising from bottom to top; the sentinel index pushed last is harmless.', 'Pushing indices, not heights, keeps the width computable.', 'The last step of each monotonic-stack iteration.'),
    mrRet(20),
  ],
  complexity: { time: 'O(rows · cols)', space: 'O(cols)', reason: 'Each row updates cols heights and runs one histogram pass in which every column is pushed and popped once. The heights array and the stack hold up to cols + 1 entries.' },
  run({ grid }, t) {
    const cols = grid[0]?.length ?? 0;
    const heights = new Array<number>(cols).fill(0);
    let best = 0;
    let bestBox: Box | null = null;
    let r = -1;
    const hs = (): string[] => heights.map(S);
    const pic = (trying: Box | null, current: readonly [number, number] | null): Viz => mrPic(grid, trying, bestBox, current, hs(), r);
    t.emit('start', 2, `Each row becomes a histogram with ${S(cols)} bar(s).`, pic(null, null), [['cols', cols]]);
    t.emit('start', 3, 'Every column\'s height starts at 0 (the bottom row of the picture).', pic(null, null), [['heights', [...heights]]]);
    t.emit('start', 4, 'No rectangle measured yet: best = 0.', pic(null, null), [['best', 0]]);
    for (const row of grid) {
      r += 1;
      t.emit('row', 5, `Row ${S(r)} is the base of the next histogram.`, pic(null, null), [['row', r]]);
      for (let c = 0; c < cols; c++) {
        t.emit('col', 6, `Column ${S(c)}: cell (${S(r)}, ${S(c)}) is ${S(row[c])}.`, pic(null, [r, c]), [['c', c]]);
        heights[c] = row[c] === 1 ? (heights[c] ?? 0) + 1 : 0;
        t.emit('height', 7, row[c] === 1 ? `A 1 stacks on top: column ${S(c)} is now ${S(heights[c])} tall.` : `A 0 breaks the column: its height resets to 0.`, pic(null, [grid.length, c]), [['heights', [...heights]]]);
      }
      const st: number[] = [];
      t.emit('stack', 9, `Histogram for row ${S(r)}: heights [${heights.join(', ')}]. Start an empty stack.`, pic(null, null), [['st', []]]);
      for (let i = 0; i <= cols; i++) {
        t.emit('visit', 10, i < cols ? `Bar ${S(i)} of this row's histogram.` : 'One step past the last column: a sentinel bar of height 0.', pic(null, i < cols ? [grid.length, i] : null), [['i', i]]);
        const h = i === cols ? 0 : (heights[i] ?? 0);
        t.emit('h', 11, i < cols ? `The current height is ${S(h)}.` : 'The current height is the sentinel 0.', pic(null, i < cols ? [grid.length, i] : null), [['h', h]]);
        while (st.length > 0 && (heights[st[st.length - 1] ?? 0] ?? 0) >= h) {
          const ti = st[st.length - 1] ?? 0;
          t.emit('compare', 12, `Column ${S(ti)} (height ${S(heights[ti])}) is not shorter than ${S(h)}: its rectangle ends at column ${S(i - 1)}.`, pic(null, [grid.length, ti]), [['top', ti], ['st', [...st]]]);
          const top = st.pop() ?? 0;
          t.emit('pop', 13, `Pop column ${S(top)}; its rectangle is decided now.`, pic(null, [grid.length, top]), [['st', [...st]]]);
          const left = st.length > 0 ? (st[st.length - 1] ?? -1) : -1;
          t.emit('left', 14, left === -1 ? 'Nothing shorter on its left: the rectangle reaches column 0.' : `Column ${S(left)} below it is shorter: the rectangle starts at column ${S(left + 1)}.`, pic(null, [grid.length, top]), [['left', left]]);
          const ht = heights[top] ?? 0;
          const area = ht * (i - left - 1);
          const box: Box | null = area > 0 ? { r1: r - ht + 1, c1: left + 1, r2: r, c2: i - 1 } : null;
          if (area > best) {
            best = area;
            bestBox = box;
          }
          t.emit('area', 15, `Height ${S(ht)} × width ${S(i - left - 1)} = ${S(area)}. best = ${S(best)}.`, pic(box, null), [['area', area], ['best', best]]);
        }
        st.push(i);
        t.emit('push', 17, i < cols ? `Push column ${S(i)}; stack = [${st.join(', ')}].` : 'Push the sentinel index; this row is finished.', pic(null, null), [['st', [...st]]]);
      }
    }
    t.emit('return', 20, `Every row's histogram is measured. The largest area is ${S(best)}.`, pic(null, null), [['best', best]]);
    return best;
  },
  oracle({ grid }) {
    // Every rectangle, checked with a 2D prefix sum of ones.
    const R = grid.length;
    const C = grid[0]?.length ?? 0;
    const P = Array.from({ length: R + 1 }, () => new Array<number>(C + 1).fill(0));
    for (let a = 0; a < R; a++) for (let b = 0; b < C; b++) (P[a + 1] as number[])[b + 1] = (grid[a]?.[b] ?? 0) + (P[a]?.[b + 1] ?? 0) + (P[a + 1]?.[b] ?? 0) - (P[a]?.[b] ?? 0);
    const ones = (a1: number, b1: number, a2: number, b2: number): number => (P[a2 + 1]?.[b2 + 1] ?? 0) - (P[a1]?.[b2 + 1] ?? 0) - (P[a2 + 1]?.[b1] ?? 0) + (P[a1]?.[b1] ?? 0);
    let best = 0;
    for (let a1 = 0; a1 < R; a1++)
      for (let b1 = 0; b1 < C; b1++)
        for (let a2 = a1; a2 < R; a2++)
          for (let b2 = b1; b2 < C; b2++) {
            const area = (a2 - a1 + 1) * (b2 - b1 + 1);
            if (ones(a1, b1, a2, b2) === area) best = Math.max(best, area);
          }
    return best;
  },
  format: (o) => `area ${S(o)}`,
  teaching: {
    statement: 'Given a matrix of 0s and 1s, find the largest axis-aligned rectangle that contains only 1s, and report its area (the number of cells in it).',
    inputFormat: 'A matrix of 1 to 5 rows and 1 to 5 columns, one row per line, each cell 0 or 1.',
    outputFormat: 'One whole number: the area of the largest all-1 rectangle, or 0 if there are no 1s.',
    intuition: 'Stand on one row and look up: each column is a bar as tall as the unbroken 1s above it. Any all-1 rectangle whose bottom edge is on this row is a rectangle inside that histogram.',
    bruteForce: 'Take every cell as a top-left corner and grow down row by row, narrowing the width to the run of 1s each row allows: O((rows·cols)²) in the worst case.',
    optimal: 'Keep a heights array: per column, the count of consecutive 1s ending at the current row. After each row, run the largest-rectangle-in-a-histogram stack pass on heights. O(rows·cols) time, O(cols) space.',
    edgeCases: ['No 1s at all: the answer is 0.', 'A single cell: 1 if it is a 1, else 0.', 'All 1s: the whole matrix is the answer.', 'A 0 in a column resets that bar to 0 for the next row.'],
    mistakes: ['Not resetting a column\'s height to 0 on a 0 cell, which lets rectangles cross a 0.', 'Running the histogram only once at the end instead of after every row.', 'Mixing up rows and columns when the matrix is not square.'],
    hints: ['How would you solve this if the matrix had only one row?', 'If you fix the bottom row of the rectangle, what does each column look like above it?', 'You already know how to find the largest rectangle in a histogram.'],
    interview: 'Reduce to the histogram problem: build column heights row by row and reuse the monotonic-stack histogram routine. State the O(rows·cols) cost and the O(cols) extra space.',
  },
  examples: [
    { name: 'Mixed', raw: { grid: '10110\n11110\n01111\n11011' }, why: 'Two different 6-cell rectangles compete; 0s break columns and reset their heights.' },
    { name: 'All ones', raw: { grid: '1111\n1111\n1111' }, why: 'The whole matrix is the rectangle: 12 cells.' },
    { name: 'No ones', raw: { grid: '00\n00' }, why: 'Nothing to measure: the answer is 0.' },
    { name: 'One cell', raw: { grid: '1' }, why: 'The smallest matrix.' },
  ],
  generate(rand) {
    const R = randInt(rand, 1, 5);
    const C = randInt(rand, 1, 5);
    const p = rand() < 0.2 ? 0.95 : 0.65;
    return { grid: Array.from({ length: R }, () => Array.from({ length: C }, () => (rand() < p ? '1' : '0')).join('')).join('\n') };
  },
};

// ───────────────────────────── 306 Stock span ─────────────────────────────

export interface Prices {
  readonly prices: number[];
}

const ssFn: LineNote = N(1, 'Declares solve, which returns the span of every day: how many days in a row, ending today, the price stayed at or below today\'s.', 'The playground and the tests call solve with the list of daily prices.', 'The input object is destructured into prices; the list is only read.', 'Returning a new list leaves the caller\'s prices untouched.', 'Streak questions over time series: how long a price, temperature or score has been a local high.');
const ssOut: LineNote = N(2, 'Starts span, the list of answers: one per day, in day order.', 'Days are answered left to right, so pushing keeps them in order.', 'An empty array literal that grows by one each day.', 'Pre-sizing the array and writing span[i] works the same.', 'Building a per-element result in input order.');
const ssRet = (line: number): LineNote =>
  N(line, 'Returns the span of every day.', 'Each day has been given exactly one answer, in order.', 'span has the same length as prices.', 'Nothing else to compute.', 'The end of a per-element pass.');

const ssBrute: Approach<Prices, number[]> = {
  key: 'brute',
  name: 'Walk back from every day',
  idea: 'For each day, walk backwards while the earlier price is not higher, counting the days. Simple, but on rising prices every walk goes back to the first day: O(n²).',
  listing: `function solve({ prices }) {
  const span = [];
  for (let i = 0; i < prices.length; i++) {
    let days = 1;
    let j = i - 1;
    while (j >= 0 && prices[j] <= prices[i]) {
      days++;
      j--;
    }
    span.push(days);
  }
  return span;
}`,
  syntaxLines: [9, 11, 13],
  notes: [
    ssFn,
    ssOut,
    N(3, 'Visits every day i, from the first to the last.', 'Each day needs its own span, worked out independently.', 'i runs over every index of prices.', 'The order does not matter for this version; each walk stands alone.', 'One independent question per element.'),
    N(4, 'Starts the count at 1: today always counts.', 'The span includes the day itself, so it is never less than 1.', 'days is increased once for each earlier day that qualifies.', 'Starting at 0 and adding 1 at the end is the same, just less direct.', 'Counting a streak that includes the current item.'),
    N(5, 'Starts j on the day before i.', 'The walk goes backwards from yesterday.', 'j = i − 1 is -1 on the first day, so the walk does not run.', 'Nothing simpler for a backward scan.', 'Backward scans from the current position.'),
    N(6, 'Keeps walking back while day j exists and its price is not above today\'s.', 'The span stops at the first earlier day with a strictly higher price.', 'j >= 0 guards the start of the list; <= lets equal prices count.', 'Using < would wrongly stop on an equal price; the span counts equal prices.', 'Scanning back until a blocking value.'),
    N(7, 'Counts day j in the span.', 'Its price was at or below today\'s, so the streak continues.', 'days++ adds one.', 'Nothing simpler.', 'Counting matches during a scan.'),
    N(8, 'Moves j one day further back.', 'The next earlier day must be checked too.', 'j-- steps the index left by one.', 'This one-day-at-a-time walk is what the stack lets you skip.', 'Advancing a backward scan.'),
    N(10, 'Records today\'s span.', 'The walk stopped at a higher price or at the start of the list.', 'push appends days for day i.', 'Writing span[i] = days into a pre-sized array is equivalent.', 'Recording one answer per outer pass.'),
    ssRet(12),
  ],
  complexity: { time: 'O(n²)', space: 'O(1) besides the answer', reason: 'On rising prices the walk from day i visits all i earlier days, about n²/2 steps in total; only two counters are kept.' },
  run({ prices }, t) {
    const span: number[] = [];
    const done = (): number[] => all(span.length);
    t.emit('start', 2, 'span starts empty; one answer per day will be added.', arrayViz(prices), [['span', []]]);
    for (let i = 0; i < prices.length; i++) {
      const p = prices[i] ?? 0;
      t.emit('visit', 3, `Day ${S(i)}, price ${S(p)}: how many days in a row, ending today, were at or below ${S(p)}?`, arrayViz(prices, { marks: { i }, highlight: [i], settled: done() }), [['i', i]]);
      let days = 1;
      t.emit('seed', 4, 'Today counts: days = 1.', arrayViz(prices, { marks: { i }, range: [i, i], settled: done() }), [['days', 1]]);
      let j = i - 1;
      t.emit('seed', 5, i === 0 ? 'j = -1: there is no earlier day.' : `j = ${S(j)}: start the walk with yesterday.`, arrayViz(prices, { marks: j >= 0 ? { i, j } : { i }, range: [i, i], settled: done() }), [['j', j]]);
      for (;;) {
        const ok = j >= 0 && (prices[j] ?? 0) <= p;
        t.emit('compare', 6, j < 0 ? 'No earlier day left: the walk stops.' : ok ? `Day ${S(j)} price ${S(prices[j])} ≤ ${S(p)}: it joins the span.` : `Day ${S(j)} price ${S(prices[j])} is higher than ${S(p)}: the walk stops.`, arrayViz(prices, { marks: j >= 0 ? { i, j } : { i }, range: [j + 1, i], highlight: j >= 0 ? [j] : [], settled: done() }), [['j', j], ['days', days]]);
        if (!ok) break;
        days++;
        t.emit('count', 7, `The span count is now days = ${S(days)}.`, arrayViz(prices, { marks: { i, j }, range: [j, i], settled: done() }), [['days', days]]);
        j--;
        t.emit('back', 8, `Step back to j = ${S(j)}.`, arrayViz(prices, { marks: j >= 0 ? { i, j } : { i }, range: [j + 1, i], settled: done() }), [['j', j]]);
      }
      span.push(days);
      t.emit('push', 10, `Day ${S(i)} has span ${S(days)}. span = ${list(span)}.`, arrayViz(prices, { marks: { i }, range: [i - days + 1, i], settled: done() }), [['span', [...span]]]);
    }
    t.emit('return', 12, `Every day is answered: ${list(span)}.`, arrayViz(prices, { settled: done() }), [['span', [...span]]]);
    return span;
  },
};

export const stockSpan: AlgorithmDef<Prices, number[]> = {
  id: 'stock-span',
  title: 'Stock span problem',
  source: credit(217, 'Stock span problem', 306, 'stock-span-problem'),
  family: 'stack-queue',
  catalogueIds: ['t0217'],
  optimalName: 'Stack of days with higher prices',
  approaches: [ssBrute],
  fields: [{ name: 'prices', label: 'Daily prices', hint: 'Whole numbers from 1 to 99, commas between. Up to 10.' }],
  limits: '1–10 prices, each from 1 to 99. (The original allows 100000 prices up to 10^9; ten keep every day visible.)',
  parse(raw) {
    const p = intList(raw['prices'], 'prices', { min: 1, max: 10, lo: 1, hi: 99 });
    return p.ok ? { ok: true, input: { prices: p.input } } : p;
  },
  listing: `function solve({ prices }) {
  const span = [];
  const st = [];
  for (let i = 0; i < prices.length; i++) {
    while (st.length > 0 && prices[st[st.length - 1]] <= prices[i]) {
      st.pop();
    }
    span.push(st.length === 0 ? i + 1 : i - st[st.length - 1]);
    st.push(i);
  }
  return span;
}`,
  syntaxLines: [7, 10, 12],
  notes: [
    ssFn,
    ssOut,
    N(3, 'Creates st, a stack of day indices whose prices fall from bottom to top.', 'The top is always the nearest earlier day that could still block a later day\'s span.', 'A JavaScript array used only through push, pop and its last element.', 'Walking back day by day (the brute force) finds the same blocker in O(n) per day.', 'Monotonic stacks: previous greater element, histogram areas, temperatures.'),
    N(4, 'Visits every day i, from the first to the last.', 'A day\'s span depends only on earlier days, which have all been processed.', 'i runs over every index of prices.', 'Left to right is forced: the stack is built from the past.', 'Online processing: each answer is ready as soon as its day arrives.'),
    N(5, 'Looks at the top of the stack while its price is not above today\'s.', 'A day whose price is at or below today\'s is inside today\'s span and can never block a later day either: today blocks first.', 'The condition compares the top day\'s price with today\'s; <= lets equal prices join the span.', 'Using < would stop on an equal price and give a span that is too short.', 'Maintaining a monotonic stack.'),
    N(6, 'Removes that day for good.', 'It has been absorbed into today\'s span and will never be a blocker again.', 'Each day is pushed once and popped at most once, so all pops together cost O(n).', 'Popping is what makes the whole pass linear: the amortised argument.', 'Every monotonic stack has this line.'),
    N(8, 'Records today\'s span: the distance back to the nearest higher day, or i + 1 if there is none.', 'The top of the stack is the nearest earlier day with a strictly higher price, and the span runs from just after it to today.', 'An empty stack means every earlier day was at or below today, so the span is all i + 1 days.', 'Storing the span with each stack entry instead of the index gives the same answers.', 'Turning the previous greater element into a distance.'),
    N(9, 'Pushes today\'s index onto the stack.', 'Today may be the blocker for some later day with a lower price.', 'push keeps the prices falling from bottom to top.', 'Pushing indices, not prices, is what lets line 8 compute a distance.', 'The last step of each monotonic-stack iteration.'),
    ssRet(11),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each day is pushed once and popped at most once, so the while loop does O(n) work across the whole pass; the stack holds at most n indices.' },
  run({ prices }, t) {
    const span: number[] = [];
    const st: number[] = [];
    const toks = prices.map(S);
    const pic = (at: number | null): Viz => stackPic(toks, at, st.map((k) => `${S(prices[k])} (day ${S(k)})`), prices.map((_, k) => (k < span.length ? S(span[k]) : '')));
    t.emit('start', 2, 'span starts empty; one answer per day will be added.', pic(null), [['span', []]]);
    t.emit('start', 3, 'The stack starts empty. It will hold earlier days that could still block a span, highest price at the bottom.', pic(null), [['st', []]]);
    for (let i = 0; i < prices.length; i++) {
      const p = prices[i] ?? 0;
      t.emit('visit', 4, `Day ${S(i)}, price ${S(p)}.`, pic(i), [['i', i]]);
      while (st.length > 0 && (prices[st[st.length - 1] ?? 0] ?? 0) <= p) {
        const top = st[st.length - 1] ?? 0;
        t.emit('compare', 5, `Day ${S(top)} price ${S(prices[top])} ≤ ${S(p)}: it is inside today's span and can never block a later day.`, pic(i), [['i', i], ['top', top]]);
        st.pop();
        t.emit('pop', 6, `Pop day ${S(top)} off the stack.`, pic(i), [['st', [...st]]]);
      }
      const prev = st[st.length - 1];
      const s = prev === undefined ? i + 1 : i - prev;
      span.push(s);
      t.emit('span', 8, prev === undefined ? `No higher day before: the span is all ${S(i + 1)} day(s) so far.` : `Day ${S(prev)} (price ${S(prices[prev])}) is the nearest higher day, so the span is ${S(i)} − ${S(prev)} = ${S(s)}.`, pic(i), [['span', [...span]]]);
      st.push(i);
      t.emit('push', 9, `Push day ${S(i)}; it may block a later, lower price.`, pic(i), [['st', [...st]]]);
    }
    t.emit('return', 11, `Every day is answered: ${list(span)}.`, pic(null), [['span', [...span]]]);
    return span;
  },
  oracle({ prices }) {
    // For each day, find the last earlier day with a strictly higher price.
    return prices.map((p, i) => {
      const higher = prices.slice(0, i).map((q, k) => (q > p ? k : -1));
      return i - Math.max(-1, ...higher);
    });
  },
  format: list,
  teaching: {
    statement: 'You are given a stock\'s price for each day. For every day, find its span: the number of consecutive days, ending with that day and counting backwards, on which the price was less than or equal to that day\'s price.',
    inputFormat: 'A list of 1 to 10 daily prices, whole numbers from 1 to 99.',
    outputFormat: 'One span per day, in day order. Every span is at least 1.',
    intuition: 'A day\'s span ends at the nearest earlier day with a strictly higher price. Days that are not higher than today can never be that blocker for any later day, so they can be forgotten.',
    bruteForce: 'Walk back from every day while the prices are not higher, counting: O(n²) in the worst case (rising prices).',
    optimal: 'Keep a stack of day indices with falling prices. For each day, pop the days whose price is at or below today\'s; the top left over is the nearest higher day, and the span is the distance to it (or i + 1 if the stack is empty). Push today. O(n).',
    edgeCases: ['The first day always has span 1.', 'Equal prices count towards the span (at or below, not strictly below).', 'Falling prices give every day span 1; rising prices give 1, 2, 3, …'],
    mistakes: ['Popping on < instead of <=, which stops at an equal price.', 'Pushing prices instead of indices, so the distance cannot be computed.', 'Returning i − top without handling the empty stack (span should be i + 1).'],
    hints: ['Which earlier day ends today\'s span?', 'If yesterday\'s price was lower than today\'s, will it ever end a later day\'s span?', 'How does the span relate to the index of that blocking day?'],
    interview: 'Recognise it as "previous greater element" turned into a distance. Show the O(n²) walk, then the stack with the push-once-pop-once argument; mention it works online, one day at a time.',
  },
  examples: [
    { name: 'Mixed', raw: { prices: '40, 25, 30, 30, 55, 20, 35' }, why: 'Equal prices extend the span; 55 swallows every earlier day; 35 stops at 55.' },
    { name: 'Rising with a tie', raw: { prices: '2, 2, 5' }, why: 'Every day reaches back to the start: spans 1, 2, 3.' },
    { name: 'Falling', raw: { prices: '9, 7, 4' }, why: 'Each day is blocked by the day before it, so every span is 1.' },
    { name: 'One day', raw: { prices: '8' }, why: 'The smallest case: the span is the day itself.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 6 : 99;
    return { prices: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
};
