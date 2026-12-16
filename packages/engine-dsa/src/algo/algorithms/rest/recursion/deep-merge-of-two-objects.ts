import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

/** Two JSON values, already parsed into plain nested data. */
export interface JsonPair {
  readonly obj1: unknown;
  readonly obj2: unknown;
}

export const JSON_MAX_LEN = 60;
export const JSON_MAX_DEPTH = 3;
const KEY = /^[a-z]{1,6}$/;

/** Nesting depth of a parsed JSON value (a primitive is 0). */
function depthOf(v: unknown): number {
  if (Array.isArray(v)) return 1 + Math.max(0, ...v.map(depthOf));
  if (v !== null && typeof v === 'object') return 1 + Math.max(0, ...Object.values(v as Record<string, unknown>).map(depthOf));
  return 0;
}

/** Every object key in a parsed JSON value. */
function keysOf(v: unknown): string[] {
  if (Array.isArray(v)) return v.flatMap(keysOf);
  if (v !== null && typeof v === 'object') return Object.entries(v as Record<string, unknown>).flatMap(([k, x]) => [k, ...keysOf(x)]);
  return [];
}

/**
 * One JSON text field, parsed. Keys are limited to 1–6 lowercase letters so that JavaScript keeps
 * object keys in the order they were written (integer-like keys would jump to the front).
 */
export function jsonField(raw: string | undefined, field: string, opts: { containerOnly: boolean }): Parsed<unknown> {
  const text = (raw ?? '').trim();
  if (text === '') return err(field, opts.containerOnly ? 'Enter a JSON object or array, for example {"pen": 2}.' : 'Enter a JSON value, for example {"pen": 2} or [1, 2] or 7.');
  if (text.length > JSON_MAX_LEN) return err(field, `${S(text.length)} characters is over the limit of ${S(JSON_MAX_LEN)}.`);
  if (text.includes('\\')) return err(field, 'Backslash escapes are not supported here; write strings without \\.');
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return err(field, 'This is not valid JSON. Check the double quotes around keys and strings, the commas and the brackets.');
  }
  if (opts.containerOnly && (value === null || typeof value !== 'object')) return err(field, 'This must be a JSON object {…} or array […], not a single value.');
  if (depthOf(value) > JSON_MAX_DEPTH) return err(field, `Nesting deeper than ${S(JSON_MAX_DEPTH)} levels is over the limit.`);
  const bad = keysOf(value).find((k) => !KEY.test(k));
  if (bad !== undefined) return err(field, `The key "${bad}" is not allowed: use 1 to 6 lowercase letters a–z for keys.`);
  return { ok: true, input: value };
}

/** A random JSON value with keys from a small shared pool, so two values overlap often. */
export function randJson(rand: () => number, depth: number, containerOnly: boolean): unknown {
  const pool = ['a', 'b', 'c', 'd'];
  const r = rand();
  if (depth > 0 && (containerOnly || r < 0.45)) {
    const len = randInt(rand, 0, 3);
    if (rand() < 0.35) return Array.from({ length: len }, () => randJson(rand, depth - 1, false));
    const out: Record<string, unknown> = {};
    for (let k = 0; k < len; k++) out[pool[randInt(rand, 0, pool.length - 1)] ?? 'a'] = randJson(rand, depth - 1, false);
    return out;
  }
  const leaves: unknown[] = [randInt(rand, 0, 9), randInt(rand, 0, 9), 'x', 'y', true, false, null];
  return leaves[randInt(rand, 0, leaves.length - 1)];
}

/** A random JSON text within the limits. */
export function randJsonText(rand: () => number, containerOnly: boolean): string {
  for (;;) {
    const t = JSON.stringify(randJson(rand, randInt(rand, containerOnly ? 1 : 0, JSON_MAX_DEPTH), containerOnly));
    if (t.length <= JSON_MAX_LEN) return t;
  }
}

/** The values a step is looking at, each drawn as one row of text. */
export function jsonPic(rows: ReadonlyArray<readonly [string, unknown]>): Viz {
  const shown = rows.filter(([, v]) => v !== undefined).map(([label, v]) => ({ label, text: typeof v === 'string' && label === 'key' ? v : JSON.stringify(v) ?? '' }));
  return textViz(shown.length > 0 ? shown : [{ label: 'start', text: '' }], 'the values this step works on');
}

function isPlain(x: unknown): x is Record<string, unknown> {
  return x !== null && typeof x === 'object' && !Array.isArray(x);
}

/** Plain reference merge: builds a fresh value, never changes its arguments. */
function mergeRef(a: unknown, b: unknown): unknown {
  if (isPlain(a) && isPlain(b)) {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
    return Object.fromEntries(keys.map((k) => [k, k in b ? (k in a ? mergeRef(a[k], b[k]) : b[k]) : a[k]]));
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (i < a.length && i < b.length ? mergeRef(a[i], b[i]) : i < b.length ? b[i] : a[i]));
  }
  return b;
}

const header = solveNote(
  'deep-merges obj2 into obj1 and returns the merged value',
  'obj1 and obj2 (already parsed from JSON text)',
  'A plain function with a recursive helper mirrors the nesting of the data itself.',
  'Combining a default configuration with a user override, or a saved state with a patch.',
);

export const deepMergeOfTwoObjects = problem<JsonPair, unknown>({
  id: 'deep-merge-of-two-objects',
  title: 'Deep Merge of Two Objects',
  source: restCredit(872, 'Deep Merge of Two Objects', [
    tufPage('deep-merge-of-two-objects', 'Deep Merge of Two Objects'),
    doocs(2755, 'Deep Merge of Two Objects'),
    leetcode('deep-merge-of-two-objects', 2755, 'Deep Merge of Two Objects'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0872'],
  fields: [
    { name: 'obj1', label: 'obj1 (JSON)', hint: `Any JSON value, e.g. {"cup": {"size": 2}}. Up to ${S(JSON_MAX_LEN)} characters, nesting at most ${S(JSON_MAX_DEPTH)} deep, keys of 1–6 lowercase letters.` },
    { name: 'obj2', label: 'obj2 (JSON)', hint: `Any JSON value; where it clashes with obj1, obj2 wins. Same limits as obj1.` },
  ],
  limits: `Each value is valid JSON of 1–${S(JSON_MAX_LEN)} characters, nested at most ${S(JSON_MAX_DEPTH)} deep, with object keys of 1–6 lowercase letters and no backslash escapes. (The original allows texts of up to 5·10⁵ characters and any keys; short texts keep every step readable, and letter keys keep the key order exactly as written.)`,
  parse(raw): Parsed<JsonPair> {
    const a = jsonField(raw['obj1'], 'obj1', { containerOnly: false });
    if (!a.ok) return a;
    const b = jsonField(raw['obj2'], 'obj2', { containerOnly: false });
    if (!b.ok) return b;
    return { ok: true, input: { obj1: a.input, obj2: b.input } };
  },
  oracle({ obj1, obj2 }) {
    return mergeRef(obj1, obj2);
  },
  format: (o) => JSON.stringify(o) ?? 'undefined',
  pic(v) {
    return jsonPic([
      ['merging into', v['obj1']],
      ['a', v['a']],
      ['b', v['b']],
      ['key', v['key']],
      ['out', v['out']],
    ]);
  },
  brute: {
    name: 'Copy everything, find shared keys by scanning',
    idea: 'Build a brand-new result at every level: list both sides\' keys, and for each key of a scan the whole key list of b to see whether it is shared. Shared keys merge recursively, the rest are deep-copied through JSON text. Correct, but the scans make each level quadratic in its key count and every value is copied.',
    watch: ['a', 'b', 'kindA', 'kindB', 'key', 'other', 'found', 'out'],
    listing: `function solve({ obj1, obj2 }) {
  function merge(a, b) {
    const kindA = kindOf(a);
    const kindB = kindOf(b);
    if (kindA !== kindB || kindA === 'leaf') {
      return JSON.parse(JSON.stringify(b));
    }
    const out = kindA === 'array' ? [] : {};
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    let found = false;
    for (const key of keysA) {
      found = false;
      for (const other of keysB) {
        if (other === key) {
          found = true;
        }
      }
      if (found) {
        out[key] = merge(a[key], b[key]);
      } else {
        out[key] = JSON.parse(JSON.stringify(a[key]));
      }
    }
    for (const key of keysB) {
      if (!keysA.includes(key)) {
        out[key] = JSON.parse(JSON.stringify(b[key]));
      }
    }
    return out;
  }
  function kindOf(x) {
    if (Array.isArray(x)) {
      return 'array';
    }
    if (x !== null && typeof x === 'object') {
      return 'object';
    }
    return 'leaf';
  }
  return merge(obj1, obj2);
}`,
    notes: [
      header,
      N(2, 'Declares merge(a, b), which returns a new value: b deep-merged over a.', 'The data is nested, so the same rule has to be applied again inside every shared key.', 'Each call handles one level and calls itself for the level below.', 'An explicit stack of pending pairs would also work but hides the shape of the data.', 'Any task that walks two trees side by side.'),
      N(3, 'Finds what kind of value a is: array, object or leaf.', 'Only two objects or two arrays are merged key by key; anything else is a plain replacement.', 'kindOf checks Array.isArray first, because an array is also typeof "object".', 'Comparing typeof alone would treat an array and an object as the same kind.', 'Telling containers from single values before recursing.'),
      N(4, 'Finds what kind of value b is.', 'The two kinds are compared on the next line.', 'The same kindOf helper, applied to b.', 'Calling kindOf inside the condition twice would repeat the work.', 'Classifying both sides of a pair.'),
      N(5, 'Checks whether this pair cannot be merged key by key.', 'Different kinds, or two single values, mean b simply replaces a.', 'kindA !== kindB catches object-versus-array and container-versus-leaf; kindA === "leaf" catches two leaves.', 'Writing out every combination of kinds would need six separate tests.', 'The base case of a recursive merge.'),
      N(6, 'Returns a fresh copy of b.', 'obj2 wins every clash, and copying keeps the result independent of the inputs.', 'JSON.stringify then JSON.parse rebuilds the whole value from text.', 'Returning b itself would share it; the brute force copies to stay obviously safe.', 'Replacing a value outright when no merge is possible.'),
      N(8, 'Starts an empty result of the same kind as a and b.', 'Arrays merge into an array and objects into an object.', 'A conditional expression picks [] or {}.', 'Writing into a would change obj1; this version always builds new data.', 'Building output of the same shape as the input.'),
      N(9, 'Lists the keys of a, in their order.', 'Keys of a come first in the result, in a\'s own order.', 'Object.keys gives own keys; for an array it gives "0", "1", ….', 'for…in would also walk inherited keys.', 'Iterating an object\'s keys in a fixed order.'),
      N(10, 'Lists the keys of b.', 'They are scanned to find shared keys and then to find keys only b has.', 'Object.keys again, on b.', 'A Set would make each lookup O(1); scanning is the naive choice this version makes.', 'Preparing a lookup list.'),
      N(11, 'Declares found, the flag for "this key is also in b".', 'Each key of a needs a yes/no answer before it is copied or merged.', 'Declared once before the loop and reset for every key.', 'Declaring it inside the loop would also work.', 'A flag set by a search loop.'),
      N(12, 'Visits every key of a.', 'Each of them appears in the result, merged or copied.', 'for…of over the keysA list.', 'A plain index loop would do the same with more noise.', 'Walking one side of a two-sided merge.'),
      N(13, 'Resets found for this key.', 'The answer from the previous key must not carry over.', 'A plain assignment of false.', 'Forgetting the reset would mark later keys as shared by mistake.', 'Resetting a flag at the top of each pass.'),
      N(14, 'Scans every key of b.', 'This is the naive way to ask "does b have this key?".', 'for…of over keysB, one comparison per key.', 'Object.hasOwn(b, key) answers in one step; that is what the faster version uses.', 'Linear search for membership.'),
      N(15, 'Checks whether this key of b is the one being looked for.', 'A match means the key is shared and must be merged.', 'Strict string comparison.', 'Breaking out after a match would save a little; the scan keeps going to stay simple.', 'The test inside a linear search.'),
      N(16, 'Marks the key as shared.', 'The decision after the scan reads this flag.', 'found becomes true.', 'Recording the index of the match is not needed here.', 'Raising a flag when a search hits.'),
      N(19, 'Checks whether the key was found in b.', 'Shared keys merge; keys only in a are copied as they are.', 'Reads the flag the scan set.', 'Testing keysB.includes(key) here would repeat the scan.', 'Choosing between merge and copy.'),
      N(20, 'Merges the two values under this shared key.', 'Both sides have something here, so the same rules apply one level down.', 'A recursive call; its result is stored under the same key.', 'Copying b[key] would lose the parts of a[key] that b does not mention.', 'The recursive step of a deep merge.'),
      N(22, 'Copies a\'s value for a key that b does not have.', 'Keys missing from obj2 keep obj1\'s value.', 'A JSON text round trip makes a deep copy.', 'Sharing a[key] would be safe here but this version never shares.', 'Keeping untouched parts of the original.'),
      N(25, 'Visits every key of b once more.', 'Keys that only b has must be added after a\'s keys.', 'for…of over keysB.', 'Merging both lists first into one key list would need duplicates removed.', 'The second pass of a two-sided merge.'),
      N(26, 'Checks whether this key is missing from a.', 'Shared keys were already handled in the first pass.', 'keysA.includes scans a\'s key list.', 'A Set of a\'s keys would answer in O(1).', 'Finding keys that exist on one side only.'),
      N(27, 'Adds b\'s value under its new key, as a copy.', 'A key only in obj2 is taken from obj2 unchanged.', 'A JSON round trip again makes the copy.', 'For an array this appends the extra positions of the longer b.', 'Adding new entries from the overriding side.'),
      N(30, 'Returns the merged result for this level.', 'The caller stores it under its key, or it is the final answer at the top.', 'out holds a\'s keys first, then b\'s new keys.', 'Returning a changed a would also work if a were allowed to change.', 'Finishing one level of a recursive build.'),
      N(32, 'Declares kindOf(x), which names the kind of a JSON value.', 'merge needs to tell arrays, objects and single values apart.', 'Three tests in order: array, object, otherwise leaf.', 'Object.prototype.toString would give finer names than needed here.', 'A small classifier used by a recursive walk.'),
      N(33, 'Checks whether x is an array.', 'Arrays must be told apart from objects before the typeof test.', 'Array.isArray is reliable for real arrays.', 'x instanceof Array also works in a single page.', 'Recognising arrays among JSON values.'),
      N(34, 'Reports "array".', 'x is a list of values indexed 0, 1, ….', 'Returns the string.', 'Returning a number code would be harder to read.', 'One answer of the classifier.'),
      N(36, 'Checks whether x is a plain object.', 'typeof null is "object" in JavaScript, so null is excluded first.', 'x !== null && typeof x === "object".', 'Leaving out the null test would try to read keys of null.', 'Recognising objects among JSON values.'),
      N(37, 'Reports "object".', 'x has named keys to merge.', 'Returns the string.', 'A boolean "is container" would not separate arrays from objects.', 'One answer of the classifier.'),
      N(39, 'Reports "leaf" for a number, string, boolean or null.', 'Single values are replaced, never merged.', 'Reached when neither test above matched.', 'Naming each leaf type is not needed for this problem.', 'The fallback answer of a classifier.'),
      N(41, 'Merges the two whole inputs and returns the result.', 'The top level follows the same rules as every level below.', 'One call to merge with obj1 and obj2.', 'Nothing has to be prepared first.', 'Starting a recursion from the root.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n is the total size of both values. Scanning b\'s key list for every key of a costs up to (keys per level)² at each level, and every value is copied once; the result and the recursion take O(n) memory.' },
  },
  optimal: {
    name: 'Merge b into a in place, walking only b\'s keys',
    idea: 'Work on obj1 itself (solve receives its own copy). For each key of b: if a has it too, replace a[key] by the merge of the two; otherwise attach b[key]. Keys only in a are never visited, and a key lookup is one hasOwn check, so the work is proportional to the size of obj2.',
    watch: ['obj1', 'a', 'b', 'key'],
    listing: `function solve({ obj1, obj2 }) {
  function merge(a, b) {
    if (!isBox(a) || !isBox(b) || Array.isArray(a) !== Array.isArray(b)) {
      return b;
    }
    for (const key of Object.keys(b)) {
      if (Object.hasOwn(a, key)) {
        a[key] = merge(a[key], b[key]);
      } else {
        a[key] = b[key];
      }
    }
    return a;
  }
  function isBox(x) {
    return x !== null && typeof x === 'object';
  }
  return merge(obj1, obj2);
}`,
    notes: [
      header,
      N(2, 'Declares merge(a, b), which merges b into a and returns the result.', 'Each shared key needs the same rule one level down, so the helper calls itself.', 'a is changed in place; the returned value is what the caller stores.', 'Building a fresh object would cost a copy of everything obj1 holds.', 'In-place recursive updates of nested data.'),
      N(3, 'Checks whether a and b are not both objects or both arrays.', 'Only two objects or two arrays are merged; any other pair is a replacement by b.', 'isBox rules out leaves and null; comparing Array.isArray of both rules out object-versus-array.', 'Testing typeof alone would merge an array into an object.', 'The base case of a deep merge.'),
      N(4, 'Returns b as the value for this place.', 'obj2 wins whenever the two cannot be merged.', 'b is returned as it is; nothing later changes it, so sharing it is safe.', 'Copying b would only cost time.', 'Replacing a value outright.'),
      N(6, 'Visits every key of b.', 'Only keys b mentions can change anything; a\'s other keys stay as they are.', 'Object.keys(b) gives own keys in order; for an array, "0", "1", ….', 'Walking a\'s keys too would visit keys that need no work.', 'Applying a patch key by key.'),
      N(7, 'Checks whether a already has this key.', 'A shared key needs a merge; a new key is just attached.', 'Object.hasOwn answers in one step and ignores inherited keys.', 'key in a would also see inherited keys such as "toString".', 'Membership test on an object.'),
      N(8, 'Merges the two values under the shared key and stores the result.', 'Both sides have content here, and parts of a that b does not mention must survive.', 'A recursive call; the returned value replaces a[key].', 'Assigning b[key] directly would drop a\'s extra nested keys.', 'The recursive step of a deep merge.'),
      N(10, 'Attaches b\'s value under a key that a did not have.', 'A key only obj2 has is taken from obj2.', 'Plain assignment; new keys go after a\'s own keys, and on an array this extends it.', 'A copy is not needed because nothing changes b\'s values later.', 'Adding new entries from a patch.'),
      N(13, 'Returns a, now holding the merge of both.', 'The caller stores it under its key, or it is the final answer.', 'The same object that came in, updated.', 'Returning nothing would force the caller to know a was changed.', 'Finishing one level of an in-place merge.'),
      N(15, 'Declares isBox(x): is x an object or an array?', 'Leaves and null cannot hold keys, so they are never merged into.', 'One expression decides it.', 'Inlining it into line 3 twice would make that line very long.', 'A small type test used by a recursive walk.'),
      N(16, 'Returns true for objects and arrays, false for everything else.', 'typeof null is "object" in JavaScript, so null is excluded explicitly.', 'x !== null && typeof x === "object".', 'Leaving out the null test would try to merge into null.', 'Recognising containers among JSON values.'),
      N(18, 'Merges obj2 into obj1 and returns the result.', 'The top level follows the same rules as every level below.', 'One call to merge; obj1 is solve\'s own copy, so the caller\'s data is not changed.', 'Copying obj1 first would be needed only if the input had to stay intact.', 'Starting a recursion from the root.'),
    ],
    complexity: { time: 'O(m)', space: 'O(d)', reason: 'm is the size of obj2: each of its keys is visited once with an O(1) lookup, and obj1\'s other keys are never touched. Only the recursion stack, d levels deep, is extra memory.' },
  },
  teaching: {
    statement: 'Two JSON values obj1 and obj2 are given. Merge obj2 into obj1 deeply: when both are plain objects, the result has every key of either one, and a key found in both gets the deep merge of its two values; when both are arrays, they merge position by position the same way and the result is as long as the longer one; in every other case (different kinds, or a single value such as a number, string, boolean or null) the result is obj2. Return the merged value.',
    inputFormat: 'obj1 and obj2: two JSON texts, each any JSON value (object, array, number, string, true, false or null).',
    outputFormat: 'The merged value as JSON text. Keys appear in this order: obj1\'s keys in their own order, then the keys only obj2 has, in obj2\'s order.',
    intuition: 'A merge is a walk over two trees at the same time. At each pair of nodes only one question matters: can these two be merged key by key (both objects, or both arrays)? If yes, go one level down for each shared key and take the unshared ones as they are; if no, obj2\'s node wins.',
    bruteForce: 'Build a new result at every level, find shared keys by scanning b\'s whole key list for each key of a, and deep-copy everything that is not merged: O(n²) time in the worst case.',
    optimal: 'Merge obj2 into (a copy of) obj1 in place: walk only obj2\'s keys, test each with one hasOwn lookup, recurse on shared keys and attach new ones. O(m) time for m = size of obj2, O(depth) extra memory.',
    edgeCases: ['Both values are single values, e.g. 3 and "x": the answer is obj2.', 'obj2 is null: null is a single value, so the answer is null.', 'An object and an array under the same key: they are different kinds, so obj2\'s one wins whole.', 'Arrays of different lengths: the shorter one\'s positions merge, the longer one\'s extra positions are kept as they are.', 'An empty object {} merged with anything that is not an object gives that other value.'],
    mistakes: ['Treating null as an object because typeof null is "object".', 'Treating an array and an object as mergeable because both are typeof "object".', 'Replacing a shared key\'s value with obj2\'s value instead of merging it, which loses keys only obj1 has at deeper levels.', 'Cutting the merged array to obj2\'s length when obj1 is longer.'],
    hints: ['Write the rule for one pair of values first: when do you merge, and when does obj2 simply win?', 'Once two objects are being merged, which keys actually need work: obj1\'s, obj2\'s, or both?'],
    interview: 'Ask whether arrays merge by position or are replaced whole, whether null counts as an object, and whether obj1 may be changed. Mention the copy-everything version, then the in-place walk over obj2\'s keys; point out that sharing obj2\'s subtrees is safe only if nobody changes them later.',
  },
  examples: [
    { name: 'Nested objects, new and missing keys', raw: { obj1: '{"cat": {"age": 3, "toys": ["ball"]}, "name": "tom"}', obj2: '{"cat": {"age": 4, "food": "fish"}, "city": "oslo"}' }, why: 'cat merges one level down (age replaced, toys kept, food added); name is kept and city is added at the end.' },
    { name: 'Arrays merge position by position', raw: { obj1: '[1, [2, 3], {"p": 1}]', obj2: '[9, [5], {"q": 2}, 7]' }, why: 'Position 1 keeps obj1\'s extra 3, position 2 merges two objects, and obj2\'s longer tail adds 7.' },
    { name: 'Different kinds: obj2 wins whole', raw: { obj1: '{"x": {"y": 1}, "z": [1, 2]}', obj2: '{"x": [5, 6], "z": {"w": 0}}' }, why: 'An object meets an array under x, and an array meets an object under z: both are replaced, not merged.' },
    { name: 'Single values (smallest input)', raw: { obj1: '1', obj2: 'null' }, why: 'Texts of one and four characters; two single values, so the answer is obj2, here null.' },
  ],
  generate(rand) {
    return { obj1: randJsonText(rand, false), obj2: randJsonText(rand, false) };
  },
});
