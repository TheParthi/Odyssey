import type { Parsed, Viz } from '../../../types.js';
import { N, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly o1: unknown;
  readonly o2: unknown;
}

const header = solveNote(
  'returns true when the two parsed JSON values are deeply equal: same type, same primitive values, same array items in the same order, same object keys with deeply equal values',
  'o1 and o2, two already-parsed JSON values',
  'A plain function holding a recursive helper: the nesting of the data is what the recursion follows.',
  'Comparing two API responses, two saved configurations, or a test result with its expected value.',
);

const MAX_LEN = 40;
const MAX_DEPTH = 5;

function depthOf(x: unknown): number {
  if (x === null || typeof x !== 'object') return 0;
  const kids = Object.values(x as Record<string, unknown>);
  return 1 + Math.max(0, ...kids.map(depthOf));
}

function show(x: unknown): string {
  return x === undefined ? '' : JSON.stringify(x);
}

/** The two inputs as JSON text, with the pair (or the single value) the step is working on beneath them. */
function jsonPic(rows: ReadonlyArray<readonly [string, string, boolean]>): Viz {
  return gridViz(
    rows.map(([, text]) => [text]),
    {
      rowLabels: rows.map(([label]) => label),
      colLabels: ['JSON'],
      tones: rows.map(([, text, hot]) => [hot && text !== '' ? ('on' as const) : ('plain' as const)]),
      depsLabel: 'the values being compared',
    },
  );
}

function readJson(raw: string | undefined, field: string): Parsed<unknown> {
  const t = (raw ?? '').trim();
  if (t === '') return err(field, 'Enter a JSON value, for example {"a": [1, 2]} or 5.');
  if (t.length > MAX_LEN) return err(field, `${String(t.length)} characters is over the limit of ${String(MAX_LEN)}.`);
  let v: unknown;
  try {
    v = JSON.parse(t);
  } catch {
    return err(field, `"${t}" is not valid JSON (keys and strings need double quotes).`);
  }
  if (depthOf(v) > MAX_DEPTH) return err(field, `The value is nested more than ${String(MAX_DEPTH)} levels deep.`);
  return { ok: true, input: v };
}

/** An explicit-stack comparison, written independently of both listings. */
function stackEqual(x: unknown, y: unknown): boolean {
  const todo: [unknown, unknown][] = [[x, y]];
  while (todo.length > 0) {
    const [a, b] = todo.pop() ?? [null, null];
    const ka = a === null ? 'null' : typeof a === 'object' ? (Array.isArray(a) ? 'array' : 'object') : typeof a;
    const kb = b === null ? 'null' : typeof b === 'object' ? (Array.isArray(b) ? 'array' : 'object') : typeof b;
    if (ka !== kb) return false;
    if (ka !== 'array' && ka !== 'object') {
      if (a !== b) return false;
      continue;
    }
    const ra = a as Record<string, unknown>;
    const rb = b as Record<string, unknown>;
    const keys = Object.keys(ra);
    if (keys.length !== Object.keys(rb).length) return false;
    for (const k of keys) {
      if (!Object.prototype.hasOwnProperty.call(rb, k)) return false;
      todo.push([ra[k], rb[k]]);
    }
  }
  return true;
}

function randValue(rand: () => number, depth: number): unknown {
  const r = rand();
  if (depth <= 0 || r < 0.35) {
    const p = randInt(rand, 0, 4);
    return p === 0 ? null : p === 1 ? rand() < 0.5 : p === 2 ? 'x' : randInt(rand, 0, 3);
  }
  if (r < 0.65) return Array.from({ length: randInt(rand, 0, 3) }, () => randValue(rand, depth - 1));
  const o: Record<string, unknown> = {};
  for (const k of ['a', 'b', 'c']) if (rand() < 0.6) o[k] = randValue(rand, depth - 1);
  return o;
}

/** A copy of x with every object's keys in reverse order, and sometimes one leaf changed. */
function variant(rand: () => number, x: unknown, change: boolean): unknown {
  if (x === null || typeof x !== 'object') {
    if (!change) return x;
    return typeof x === 'number' ? x + 1 : x === null ? 0 : typeof x === 'boolean' ? !x : 'y';
  }
  if (Array.isArray(x)) {
    const at = change ? randInt(rand, 0, Math.max(0, x.length - 1)) : -1;
    return x.map((item, i) => variant(rand, item, i === at));
  }
  const keys = Object.keys(x).reverse();
  const at = change && keys.length > 0 ? keys[randInt(rand, 0, keys.length - 1)] : undefined;
  const o: Record<string, unknown> = {};
  for (const k of keys) o[k] = variant(rand, (x as Record<string, unknown>)[k], k === at);
  return o;
}

export const jsonDeepEqual = problem<In, boolean>({
  id: 'json-deep-equal',
  title: 'JSON Deep Equal',
  source: restCredit(1050, 'JSON Deep Equal', [tufPage('json-deep-equal', 'JSON Deep Equal'), doocs(2628, 'JSON Deep Equal'), leetcode('json-deep-equal', 2628, 'JSON Deep Equal')]),
  family: 'recursion',
  catalogueIds: ['t1050'],
  fields: [
    { name: 'o1', label: 'First value o1', hint: `Any JSON value, up to ${String(MAX_LEN)} characters, for example {"a": [1, 2], "b": null}.` },
    { name: 'o2', label: 'Second value o2', hint: `Any JSON value, up to ${String(MAX_LEN)} characters.` },
  ],
  limits: `Each value is valid JSON of at most ${String(MAX_LEN)} characters, nested at most ${String(MAX_DEPTH)} levels. (The original allows 100,000 characters and 100 levels; short values keep every comparison visible.)`,
  parse(raw): Parsed<In> {
    const a = readJson(raw['o1'], 'o1');
    if (!a.ok) return a;
    const b = readJson(raw['o2'], 'o2');
    if (!b.ok) return b;
    return { ok: true, input: { o1: a.input, o2: b.input } };
  },
  oracle({ o1, o2 }) {
    return stackEqual(o1, o2);
  },
  format: (o) => String(o),
  pic(v, input) {
    return jsonPic([
      ['o1', show(input.o1), false],
      ['o2', show(input.o2), false],
      ['a (now)', show(v['a']), true],
      ['b (now)', show(v['b']), true],
    ]);
  },
  brute: {
    name: 'Write both in a canonical form and compare the text',
    idea: 'Turn each value into text in one fixed way: object keys sorted, no spaces, arrays in their own order. Two values are deeply equal exactly when their canonical texts are the same string. Simple, but both values are always written out in full and every object\'s keys are sorted, even when the first characters already differ.',
    watch: ['x', 'items', 'item', 'keys', 'key', 'parts', 'left', 'right'],
    pic(v, input) {
      return jsonPic([
        ['o1', show(input.o1), false],
        ['o2', show(input.o2), false],
        ['x (now)', show(v['x']), true],
        ['left text', typeof v['left'] === 'string' ? v['left'] : '', false],
        ['right text', typeof v['right'] === 'string' ? v['right'] : '', false],
      ]);
    },
    listing: `function solve({ o1, o2 }) {
  function canon(x) {
    if (x === null || typeof x !== 'object') return JSON.stringify(x);
    if (Array.isArray(x)) {
      const items = [];
      for (const item of x) {
        items.push(canon(item));
      }
      return '[' + items.join(',') + ']';
    }
    const keys = Object.keys(x).sort();
    const parts = [];
    for (const key of keys) {
      parts.push(JSON.stringify(key) + ':' + canon(x[key]));
    }
    return '{' + parts.join(',') + '}';
  }
  const left = canon(o1);
  const right = canon(o2);
  return left === right;
}`,
    notes: [
      header,
      N(2, 'Declares canon, which writes one JSON value as canonical text.', 'Equal values must produce identical text, whatever order their keys were written in.', 'canon calls itself on every nested value, so it follows the nesting all the way down.', 'Plain JSON.stringify keeps key order, so {"a":1,"b":2} and {"b":2,"a":1} would differ.', 'Normalising data before comparing or hashing it.'),
      N(3, 'Writes a primitive (number, string, boolean or null) directly.', 'A primitive has no parts, so its JSON text is already canonical.', 'typeof null is "object" in JavaScript, so null is tested separately first.', 'String(x) would lose the quotes that tell the number 1 from the string "1".', 'The base case of a recursive walk over data.'),
      N(4, 'Checks whether x is an array.', 'Arrays keep their order, so their items are written in place, never sorted.', 'Array.isArray is the reliable test; typeof says "object" for arrays too.', 'x instanceof Array also works for values made in the same page.', 'Telling arrays from plain objects.'),
      N(5, 'Starts an empty list for the items\' canonical texts.', 'Each item is written separately, then the pieces are joined with commas.', 'An empty array literal.', 'Building the string directly needs care with the commas.', 'Collecting pieces before joining them.'),
      N(6, 'Visits each item of the array in order.', 'Order matters for arrays: [1, 2] and [2, 1] are different.', 'for...of walks the items from first to last.', 'x.map(canon) would do the same in one expression.', 'Walking the children of a node.'),
      N(7, 'Writes the item canonically and keeps the text.', 'Nested arrays and objects must be canonical too.', 'A recursive call; its result is pushed onto items.', 'Inlining the item handling would repeat all of canon.', 'Recursing into a child.'),
      N(9, 'Returns the array as "[item,item,...]".', 'All items have been written in their original order.', 'join(\',\') puts commas between items; brackets go around.', 'A template string gives the same text.', 'Combining children\'s results.'),
      N(11, 'Lists the object\'s keys in sorted order.', 'Key order does not matter for equality, so a fixed order makes equal objects print identically.', 'Object.keys gives the own keys; sort orders them as text.', 'Comparing key by key, as the optimal version does, avoids sorting altogether.', 'Removing an irrelevant order before comparing.'),
      N(12, 'Starts an empty list for "key:value" pieces.', 'Each key and its canonical value form one piece.', 'An empty array literal.', 'Building the string directly needs care with the commas.', 'Collecting pieces before joining them.'),
      N(13, 'Visits the keys in sorted order.', 'Writing them in that order is what makes the text canonical.', 'for...of over the sorted key list.', 'Walking the unsorted keys would keep the original order and break equality.', 'Walking the children of a node.'),
      N(14, 'Writes "key":value for this key, value written canonically.', 'The key text must be quoted exactly as JSON quotes it, and the value may be nested.', 'JSON.stringify(key) adds the quotes; canon(x[key]) recurses.', 'Writing the key without quotes could make different keys look alike.', 'Recursing into a child with its label.'),
      N(16, 'Returns the object as "{key:value,...}".', 'All keys have been written in sorted order.', 'join(\',\') puts commas between pieces; braces go around.', 'A template string gives the same text.', 'Combining children\'s results.'),
      N(18, 'Writes the first value canonically.', 'Its text is one side of the final comparison.', 'Calls canon on o1; the whole value is always written.', 'There is no early exit here, which is the cost of this approach.', 'Normalising the first operand.'),
      N(19, 'Writes the second value canonically.', 'Its text is the other side of the comparison.', 'Calls canon on o2.', 'Comparing while writing would allow stopping at the first difference.', 'Normalising the second operand.'),
      N(20, 'Returns whether the two canonical texts are identical.', 'Canonical texts are equal exactly when the values are deeply equal.', 'A single string comparison with ===.', 'Hashing both texts would compare faster when the same value is checked many times.', 'Comparing normalised forms.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Both values are always written out in full, and each object\'s keys are sorted (n log n in the worst case); the two texts and the recursion take O(n) memory.' },
  },
  optimal: {
    name: 'Compare side by side, recursively, and stop at the first difference',
    idea: 'Walk both values together. Identical primitives are equal; a primitive against anything else, or an array against an object, is not. For two containers, check they have the same number of keys, then that every key of the first exists in the second with a deeply equal value. Stop the moment one check fails.',
    watch: ['a', 'b', 'keysA', 'keysB', 'key', 'same'],
    listing: `function solve({ o1, o2 }) {
  function equal(a, b) {
    if (a === b) return true;
    if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    for (const key of keysA) {
      if (!(key in b)) return false;
      const same = equal(a[key], b[key]);
      if (!same) return false;
    }
    return true;
  }
  return equal(o1, o2);
}`,
    notes: [
      header,
      N(2, 'Declares equal, which compares two values a and b deeply.', 'The two inputs nest the same way when they are equal, so one recursive call per pair of children follows them together.', 'equal calls itself on each pair of matching children.', 'An explicit stack of pairs avoids deep recursion for very deep data.', 'Walking two trees in lockstep.'),
      N(3, 'Returns true at once when a and b are the same primitive.', 'Equal numbers, strings, booleans or two nulls need no further work.', '=== is true for equal primitives; parsed containers are never the same object, so they go on.', 'Object.is would differ only for NaN and -0, which JSON cannot contain.', 'The quick-accept base case.'),
      N(4, 'Returns false when either side is a primitive (or null) and they were not identical.', 'A primitive can only equal an identical primitive, which line 3 already accepted.', 'typeof null is "object", so null is checked by name.', 'Comparing typeof a and typeof b first would split the cases differently.', 'The quick-reject base case.'),
      N(5, 'Returns false when one is an array and the other a plain object.', '[1] and {"0": 1} have the same keys, but they are different JSON values.', 'Array.isArray of each side must agree.', 'Skipping this test would wrongly call them equal.', 'Checking that two nodes have the same kind.'),
      N(6, 'Lists the keys of a.', 'Every key of a must be matched in b.', 'Object.keys gives array indices or object keys as strings.', 'for...in would also visit inherited keys, which plain JSON never has but other objects might.', 'Reading the children of a node.'),
      N(7, 'Lists the keys of b.', 'Only its count is needed: same count plus every key of a found in b means the key sets match.', 'Object.keys on b.', 'Checking every key of b against a too would also work, at twice the lookups.', 'Reading the children of a node.'),
      N(8, 'Returns false when the two have a different number of keys or items.', 'A missing or extra key, or a longer array, already makes them unequal.', 'Compares the two lengths.', 'Without this test, b having extra keys would go unnoticed.', 'A cheap size check before a detailed one.'),
      N(9, 'Visits each key of a.', 'Each child of a must have an equal child under the same key in b.', 'for...of over keysA; array indices come in order.', 'keysA.every(...) expresses the same in one expression.', 'Walking matching children of two nodes.'),
      N(10, 'Returns false when b has no such key.', 'A key present in a but missing in b makes the objects different.', 'The in operator tests whether b has the key.', 'b[key] === undefined is not safe if a value could be undefined.', 'Matching children by name.'),
      N(11, 'Compares the two children under this key, deeply.', 'The containers are equal only if every pair of children is.', 'A recursive call; its answer is stored in same.', 'Calling it inside the if condition would run it twice in this traced view.', 'Recursing into a pair of children.'),
      N(12, 'Returns false as soon as one pair of children differs.', 'One difference anywhere is enough; the remaining keys need no checking.', '!same is true when the recursive call said "different".', 'Continuing the loop gives the same answer with more work.', 'Stopping a search at the first failure.'),
      N(14, 'Returns true: every key matched with an equal value.', 'Same kind, same size, and every child equal means the containers are equal.', 'Reached only when the loop found no difference.', 'Counting matches and comparing with the size is a longer way to say the same.', 'The accept case after all children pass.'),
      N(16, 'Starts the comparison at the two top-level values.', 'The whole answer is whether the two roots are deeply equal.', 'Calls equal(o1, o2) and returns its result.', 'Nothing else is needed: the helper does all the work.', 'Kicking off a recursive comparison.'),
    ],
    complexity: { time: 'O(n)', space: 'O(d)', reason: 'Each pair of matching values is compared once, n being the size of the smaller value, and the walk stops at the first difference; the recursion holds one frame per nesting level d.' },
  },
  teaching: {
    statement: 'You are given two values that came from JSON: numbers, strings, booleans, null, arrays and objects, nested in any way. Decide whether they are deeply equal. Two primitives are equal when they are the same value. Two arrays are equal when they have the same length and equal items at every position. Two objects are equal when they have exactly the same keys and equal values under each key; the order the keys were written in does not matter. An array is never equal to an object.',
    inputFormat: 'o1 and o2: each a valid JSON value, for example {"a": [1, 2], "b": null} or 3.',
    outputFormat: 'true if the values are deeply equal, otherwise false.',
    intuition: 'Equality of nested data is defined recursively: two containers are equal when their children are equal. So the comparison walks both values together, one level at a time, and can give up the moment any pair of children disagrees.',
    bruteForce: 'Write both values as canonical text (sorted keys, fixed formatting) and compare the strings. Correct, but it always processes both values in full and sorts every key list: O(n log n).',
    optimal: 'Recursive side-by-side comparison: kind, size, then each key with its value, stopping at the first difference. O(n) time, O(depth) stack.',
    edgeCases: ['The smallest inputs are single characters, such as 1 and 1 (equal) or 1 and 2.', 'Same keys in a different order → equal.', 'Same items in a different array order → not equal.', 'An array against an object with keys "0", "1", ... → not equal.', 'null against {} → not equal, even though typeof null is "object".', 'One object has an extra key → not equal (the size check catches it).'],
    mistakes: ['Using JSON.stringify on both: key order then makes equal objects look different.', 'Forgetting that typeof null is "object" and crashing on Object.keys(null).', 'Checking only that every key of the first exists in the second, which misses extra keys in the second.', 'Treating arrays and objects alike because both are "object".'],
    hints: ['What makes two arrays equal in terms of their items? Two objects in terms of their keys?', 'If you already know the key counts match, how many directions do you need to check key presence in?'],
    interview: 'Clarify that key order does not matter but array order does, and that arrays and objects never match. Present the recursive comparison with early exit; mention the canonical-string idea as a quick but slower alternative and an explicit stack for very deep nesting.',
  },
  examples: [
    { name: 'Keys in a different order', raw: { o1: '{"x": 1, "y": [1, {"z": null}]}', o2: '{"y": [1, {"z": null}], "x": 1}' }, why: 'Every key and value matches; only the key order differs, which does not matter: true.' },
    { name: 'Array order matters', raw: { o1: '[1, 2, 3]', o2: '[1, 3, 2]' }, why: 'Same items, different positions, so the arrays differ at index 1: false.' },
    { name: 'Smallest values', raw: { o1: '1', o2: '1' }, why: 'Two one-character inputs holding the same number: true at the very first check.' },
    { name: 'Array against object', raw: { o1: '[7]', o2: '{"0": 7}' }, why: 'Both have one key "0" holding 7, but one is an array and the other an object: false.' },
    { name: 'Extra key', raw: { o1: '{"a": 1}', o2: '{"a": 1, "b": 2}' }, why: 'The second object has a key the first lacks; the size check rejects it: false.' },
    { name: 'Same size, different key', raw: { o1: '{"a": true}', o2: '{"b": true}' }, why: 'One key each, but the key names differ: false.' },
    { name: 'Null against an empty object', raw: { o1: 'null', o2: '{}' }, why: 'typeof null is "object", yet null is a primitive and never equals a container: false.' },
  ],
  generate(rand) {
    for (let tries = 0; tries < 20; tries++) {
      const a = randValue(rand, randInt(rand, 0, 3));
      const r = rand();
      const b = r < 0.4 ? variant(rand, a, false) : r < 0.8 ? variant(rand, a, true) : randValue(rand, randInt(rand, 0, 2));
      const ta = JSON.stringify(a);
      const tb = JSON.stringify(b);
      if (ta.length <= MAX_LEN && tb.length <= MAX_LEN) return { o1: ta, o2: tb };
    }
    return { o1: '{"a":[1,2]}', o2: '{"a":[1,2]}' };
  },
});
