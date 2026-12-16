import type { Parsed } from '../../../types.js';
import { N, S, doocs, leetcode, problem, restCredit, solveNote, tufPage } from '../kit.js';
import { JSON_MAX_DEPTH, JSON_MAX_LEN, type JsonPair, jsonField, jsonPic, randJson, randJsonText } from './deep-merge-of-two-objects.js';

/** The kind of a JSON value, by its internal class name: Array, Object, Null, Number, String, Boolean. */
function tag(x: unknown): string {
  return Object.prototype.toString.call(x).slice(8, -1);
}

/** Plain reference: compares through entries and filters, building the answer bottom-up. */
function diffRef(a: unknown, b: unknown): unknown {
  if (tag(a) !== tag(b)) return [a, b];
  if (tag(a) !== 'Array' && tag(a) !== 'Object') return a === b ? {} : [a, b];
  const ra = a as Record<string, unknown>;
  const rb = b as Record<string, unknown>;
  const pairs = Object.entries(ra)
    .filter(([k]) => Object.prototype.hasOwnProperty.call(rb, k))
    .map(([k, v]) => [k, diffRef(v, rb[k])] as const)
    .filter(([, d]) => Object.keys(d as object).length > 0);
  return Object.fromEntries(pairs);
}

/** A copy of v with some single values changed, so the two inputs share most of their shape. */
function tweak(rand: () => number, v: unknown): unknown {
  if (Array.isArray(v)) return v.map((x) => tweak(rand, x));
  if (v !== null && typeof v === 'object') return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, tweak(rand, x)]));
  return rand() < 0.3 ? randJson(rand, rand() < 0.2 ? 1 : 0, false) : v;
}

const header = solveNote(
  'reports, for every key both values share, where obj1 and obj2 differ',
  'obj1 and obj2 (already parsed from JSON text)',
  'A plain function with a recursive helper follows the nesting of the data.',
  'Showing what changed between two versions of a saved settings file or API response.',
);

export const differencesBetweenTwoObjects = problem<JsonPair, unknown>({
  id: 'differences-between-two-objects',
  title: 'Differences Between Two Objects',
  source: restCredit(880, 'Differences Between Two Objects', [
    tufPage('difference-between-two-objects', 'Difference Between Two Objects'),
    doocs(2700, 'Differences Between Two Objects'),
    leetcode('differences-between-two-objects', 2700, 'Differences Between Two Objects'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0880'],
  fields: [
    { name: 'obj1', label: 'obj1 (JSON)', hint: `A JSON object or array, e.g. {"lamp": {"watt": 40}}. Up to ${S(JSON_MAX_LEN)} characters, nesting at most ${S(JSON_MAX_DEPTH)} deep, keys of 1–6 lowercase letters.` },
    { name: 'obj2', label: 'obj2 (JSON)', hint: 'A JSON object or array to compare with obj1. Same limits as obj1.' },
  ],
  limits: `Each value is a JSON object or array of 2–${S(JSON_MAX_LEN)} characters, nested at most ${S(JSON_MAX_DEPTH)} deep, with object keys of 1–6 lowercase letters and no backslash escapes. (The original allows texts of up to 10⁵ characters and any keys; short texts keep every step readable, and letter keys keep the key order exactly as written.)`,
  parse(raw): Parsed<JsonPair> {
    const a = jsonField(raw['obj1'], 'obj1', { containerOnly: true });
    if (!a.ok) return a;
    const b = jsonField(raw['obj2'], 'obj2', { containerOnly: true });
    if (!b.ok) return b;
    return { ok: true, input: { obj1: a.input, obj2: b.input } };
  },
  oracle({ obj1, obj2 }) {
    return diffRef(obj1, obj2);
  },
  format: (o) => JSON.stringify(o) ?? 'undefined',
  pic(v) {
    return jsonPic([
      ['a', v['a']],
      ['b', v['b']],
      ['key', v['key']],
      ['sub', v['sub']],
      ['out', v['out']],
    ]);
  },
  brute: {
    name: 'Compare whole texts, find shared keys by scanning',
    idea: 'At every level, first turn both values into JSON text and compare the texts; equal texts mean no difference. Otherwise, if both are objects or both arrays, find the shared keys by scanning b\'s key list for each key of a and recurse. Turning a subtree into text at every level repeats work, and the scans are quadratic.',
    watch: ['a', 'b', 'kindA', 'kindB', 'key', 'other', 'shared', 'sub', 'out'],
    listing: `function solve({ obj1, obj2 }) {
  function diff(a, b) {
    if (JSON.stringify(a) === JSON.stringify(b)) {
      return {};
    }
    const kindA = Array.isArray(a) ? 'array' : a === null ? 'null' : typeof a;
    const kindB = Array.isArray(b) ? 'array' : b === null ? 'null' : typeof b;
    if (kindA !== kindB || (kindA !== 'object' && kindA !== 'array')) {
      return [a, b];
    }
    const out = {};
    const keysB = Object.keys(b);
    let sub = null;
    let shared = false;
    for (const key of Object.keys(a)) {
      shared = false;
      for (const other of keysB) {
        if (other === key) {
          shared = true;
        }
      }
      if (shared) {
        sub = diff(a[key], b[key]);
        if (Object.keys(sub).length > 0) {
          out[key] = sub;
        }
      }
    }
    return out;
  }
  return diff(obj1, obj2);
}`,
    notes: [
      header,
      N(2, 'Declares diff(a, b), which returns the differences between a and b.', 'Nested data needs the same comparison again inside every shared key.', 'It returns {} for "no difference", [a, b] for a changed value, or an object of nested differences.', 'An explicit stack would work too but hides the nesting.', 'Walking two trees side by side.'),
      N(3, 'Checks whether a and b print as exactly the same JSON text.', 'Identical text means identical content, so there is nothing to report.', 'JSON.stringify both and compare the strings.', 'This rebuilds the whole subtree as text at every level; the faster version never does.', 'A quick but costly equality test.'),
      N(4, 'Reports no difference.', 'An empty object is the problem\'s way of saying "nothing changed here".', 'Returns a fresh {}.', 'Returning null would need a special case in the caller.', 'The equal case of a comparison.'),
      N(6, 'Names the kind of a: array, null, object, number, string or boolean.', 'Values of different kinds are never compared key by key.', 'Array.isArray first, then null, then typeof.', 'typeof alone calls arrays and null "object".', 'Classifying a JSON value.'),
      N(7, 'Names the kind of b the same way.', 'The two kinds are compared on the next line.', 'The same three-way expression, on b.', 'A helper function would avoid writing it twice.', 'Classifying the other side.'),
      N(8, 'Checks whether this pair is a changed single value or a change of kind.', 'Then the pair itself is the difference; there are no keys to look inside.', 'Different kinds, or the same kind that is not object or array.', 'Recursing into two numbers would find no keys and lose the change.', 'The base case of a recursive diff.'),
      N(9, 'Reports the pair [old value, new value].', 'The problem shows a change as a two-item array: obj1\'s value, then obj2\'s.', 'A new array of a and b.', 'An object {from, to} would be clearer but is not the required shape.', 'Recording a changed value.'),
      N(11, 'Starts the empty result for this level.', 'Only keys with differences will be added.', 'Always an object, even when a and b are arrays: array positions become keys "0", "1", ….', 'Returning an array for arrays would put holes where nothing changed.', 'Collecting results keyed by position or name.'),
      N(12, 'Lists b\'s keys once.', 'They are scanned for every key of a.', 'Object.keys(b) returns them as an array of strings.', 'A Set of them would make each lookup O(1).', 'Preparing a lookup list.'),
      N(13, 'Declares sub, the difference found under one key.', 'It is tested before being stored.', 'Starts at null and is set by each recursive call.', 'Declaring it inside the loop works too.', 'A holder for a recursive result.'),
      N(14, 'Declares shared, the flag for "b has this key too".', 'Keys only one side has are ignored.', 'Reset for every key in the loop below.', 'b.hasOwnProperty(key) would answer in one step.', 'A flag set by a search loop.'),
      N(15, 'Visits every key of a, in a\'s order.', 'The result lists keys in obj1\'s order.', 'for…of over Object.keys(a).', 'Walking b\'s keys would give obj2\'s order instead.', 'Iterating one side of a comparison.'),
      N(16, 'Resets the flag for this key.', 'The previous key\'s answer must not carry over.', 'Plain assignment.', 'Forgetting this marks later keys as shared by mistake.', 'Resetting a flag each pass.'),
      N(17, 'Scans b\'s keys for this one.', 'The naive way to ask whether b has the key.', 'One comparison per key of b.', 'Object.hasOwn(b, key) is the one-step test.', 'Linear search for membership.'),
      N(18, 'Checks whether this key of b matches.', 'A match means both sides have the key.', 'Strict string comparison.', 'Stopping at the first match would save a little.', 'The test inside a linear search.'),
      N(19, 'Marks the key as shared.', 'The comparison below only runs for shared keys.', 'shared becomes true.', 'Storing the matching index is not needed.', 'Raising a flag when a search hits.'),
      N(22, 'Checks whether the key is in both values.', 'Added or removed keys are not reported, by the problem\'s rule.', 'Reads the flag from the scan.', 'Reporting [value, undefined] would be a different problem.', 'Ignoring one-sided keys.'),
      N(23, 'Compares the two values under this key.', 'The same rules apply one level down.', 'A recursive call; its answer goes into sub.', 'Comparing with === would only work for single values.', 'The recursive step of a diff.'),
      N(24, 'Checks whether anything differed under this key.', 'Unchanged parts must not appear in the answer.', 'An empty object has no keys; a pair or a nested difference has some.', 'Checking sub !== {} is always true, because two objects are never ===.', 'Dropping empty sub-results.'),
      N(25, 'Stores the difference under its key.', 'This is part of the answer at this level.', 'Plain assignment into out.', 'Storing it even when empty would clutter the answer.', 'Building a nested result.'),
      N(29, 'Returns this level\'s differences.', 'The caller stores it under its key, or it is the final answer.', 'out may be {} when the only differences were in one-sided keys.', 'Returning null for "nothing" would need extra checks in the caller.', 'Finishing one level of a recursive build.'),
      N(31, 'Compares the two whole inputs and returns the result.', 'The top level follows the same rules as every level below.', 'One call to diff.', 'Nothing has to be prepared first.', 'Starting a recursion from the root.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n is the total size of both values. Each level turns its whole subtree into text (O(n) per level, O(n·depth) in all), and the key scans cost up to (keys per level)². The texts and the recursion take O(n) memory.' },
  },
  optimal: {
    name: 'One recursive walk with direct key lookups',
    idea: 'Compare kinds first: different kinds are a change. Two single values are a change only if they differ. Two objects or two arrays: for each key of a that b also has (one hasOwn lookup), recurse and keep the result only if it is not empty. Every shared node is visited once.',
    watch: ['a', 'b', 'key', 'sub', 'out'],
    listing: `function solve({ obj1, obj2 }) {
  function diff(a, b) {
    if (kindOf(a) !== kindOf(b)) {
      return [a, b];
    }
    if (a === null || typeof a !== 'object') {
      return a === b ? {} : [a, b];
    }
    const out = {};
    let sub = null;
    for (const key of Object.keys(a)) {
      if (Object.hasOwn(b, key)) {
        sub = diff(a[key], b[key]);
        if (Object.keys(sub).length > 0) {
          out[key] = sub;
        }
      }
    }
    return out;
  }
  function kindOf(x) {
    if (Array.isArray(x)) {
      return 'array';
    }
    return x === null ? 'null' : typeof x;
  }
  return diff(obj1, obj2);
}`,
    notes: [
      header,
      N(2, 'Declares diff(a, b), which returns the differences between a and b.', 'The comparison repeats inside every shared key, so the helper calls itself.', 'Returns {} for no change, [a, b] for a changed value, or an object of nested differences.', 'An explicit stack would work too but hides the nesting.', 'Walking two trees side by side.'),
      N(3, 'Checks whether a and b are of different kinds.', 'An object against an array, or a number against null, is a change of the whole value.', 'kindOf names arrays, null and the typeof kinds separately.', 'Comparing typeof alone would treat arrays, objects and null as one kind.', 'The first base case of a diff.'),
      N(4, 'Reports the pair [obj1\'s value, obj2\'s value].', 'With different kinds there are no shared keys to look inside.', 'A new two-item array.', 'Recursing would compare unrelated keys.', 'Recording a change of kind.'),
      N(6, 'Checks whether a (and so b) is a single value.', 'Numbers, strings, booleans and null have no keys; they are equal or changed.', 'null is tested first because typeof null is "object".', 'Testing typeof a !== "object" alone would let null through to Object.keys.', 'The second base case of a diff.'),
      N(7, 'Returns {} if the two single values are equal, else the pair.', 'Equal values are not a difference; different ones are reported as [old, new].', 'Strict equality is exact for JSON numbers, strings, booleans and null.', 'Loose == would call 0 and false equal, which they are not here.', 'Comparing leaves.'),
      N(9, 'Starts the empty result for this level.', 'Only keys with differences will be added.', 'Always an object, even for arrays: positions become keys "0", "1", ….', 'An array result would need holes where nothing changed.', 'Collecting results by key.'),
      N(10, 'Declares sub, the difference under one key.', 'It is tested before being stored.', 'Declared once before the loop and reused.', 'Declaring it inside the loop would also work.', 'A holder for a recursive result.'),
      N(11, 'Visits every key of a, in a\'s order.', 'The answer lists keys in obj1\'s order.', 'Object.keys gives own keys; on arrays, the positions as text.', 'Walking b\'s keys would give obj2\'s order.', 'Iterating one side of a comparison.'),
      N(12, 'Checks whether b has this key too.', 'Keys that were added or removed are ignored by the problem\'s rule.', 'Object.hasOwn answers in one step.', 'key in b would also see inherited keys.', 'Membership test on an object.'),
      N(13, 'Compares the two values under this key.', 'The same rules apply one level down.', 'A recursive call; its answer goes into sub.', '=== would only work for single values.', 'The recursive step of a diff.'),
      N(14, 'Checks whether anything differed under this key.', 'Unchanged parts must not appear in the answer.', 'An empty object has no keys; a pair or a nested difference has some.', 'sub !== {} is always true, since two objects are never ===.', 'Dropping empty sub-results.'),
      N(15, 'Stores the difference under its key.', 'It is part of the answer at this level.', 'Plain assignment into out.', 'Storing empty results would clutter the answer.', 'Building a nested result.'),
      N(19, 'Returns this level\'s differences.', 'The caller stores it under its key, or it is the final answer.', 'out is {} when nothing shared changed.', 'Returning null for "nothing" needs extra checks above.', 'Finishing one level of a recursive build.'),
      N(21, 'Declares kindOf(x), which names the kind of a JSON value.', 'diff must not compare values of different kinds key by key.', 'Arrays and null get their own names; everything else uses typeof.', 'Object.prototype.toString gives the same split with longer code.', 'A small classifier for JSON values.'),
      N(22, 'Checks whether x is an array.', 'typeof would call an array "object".', 'Array.isArray(x) returns true only for real arrays.', 'instanceof Array also works in one page.', 'Recognising arrays.'),
      N(23, 'Reports "array".', 'x is a list indexed by position.', 'Returns the string.', 'A number code would be harder to read.', 'One answer of the classifier.'),
      N(25, 'Reports "null" for null, otherwise the typeof name.', 'null must not be confused with an object.', 'A conditional expression; typeof gives "object", "number", "string" or "boolean".', 'Leaving null as "object" would compare null with {} key by key.', 'The fallback answer of a classifier.'),
      N(27, 'Compares the two whole inputs and returns the result.', 'The top level follows the same rules as every level below.', 'One call to diff.', 'Nothing has to be prepared first.', 'Starting a recursion from the root.'),
    ],
    complexity: { time: 'O(n)', space: 'O(d)', reason: 'n is the total size of the values: each shared node is compared once with O(1) key lookups. Beyond the answer, only the recursion stack (d levels deep) is extra memory.' },
  },
  teaching: {
    statement: 'Two JSON values obj1 and obj2 are given; each is an object or an array. Report how they differ, looking only at keys that both have (keys added or removed are ignored; array positions count as keys "0", "1", …). Under a shared key: if the two values are of different kinds, or are two different single values, the difference is the pair [obj1\'s value, obj2\'s value]; if both are objects or both arrays, the difference is found the same way one level down and kept only if it is not empty. Return the object of differences.',
    inputFormat: 'obj1 and obj2: two JSON texts, each an object {…} or an array […].',
    outputFormat: 'The differences as JSON text: an object whose keys come in obj1\'s order, each holding a pair [old, new] or a nested object of differences; {} if nothing shared differs.',
    intuition: 'Walk both trees at once. At each pair ask: same kind? If not, the pair is the answer here. Same kind but single values? Equal means nothing, different means the pair. Both containers? Look under each shared key and keep only the non-empty answers.',
    bruteForce: 'Compare each pair by turning both into JSON text first, and find shared keys by scanning the other key list: O(n²) time, because subtrees are turned into text again at every level.',
    optimal: 'One recursive walk that checks kinds, compares leaves directly and finds shared keys with hasOwn: O(n) time, O(depth) extra memory.',
    edgeCases: ['Objects with the same content in a different key order have no differences: the answer is {}.', 'null against a number is a change of kind, reported as [null, number].', 'An object against an array under the same key is reported as the pair, not compared inside.', 'Keys only one side has never appear in the answer.', 'The top-level values themselves may differ in kind ({} against []): the answer is then the pair [{}, []].'],
    mistakes: ['Reporting keys that only one side has.', 'Keeping empty nested results such as "k": {} in the answer.', 'Treating null as an object (typeof null is "object").', 'Comparing JSON texts to decide equality, which calls two objects with the same content but a different key order different.'],
    hints: ['What are the three possible outcomes when you compare one pair of values?', 'When should a nested result be dropped instead of stored?'],
    interview: 'Ask whether added or removed keys count, how arrays are compared (by position) and what a change looks like ([old, new]). Write the per-pair rule first, then the walk over shared keys; mention that dropping empty sub-results keeps the answer minimal.',
  },
  examples: [
    { name: 'One nested change, one-sided keys ignored', raw: { obj1: '{"pen": {"ink": "blue", "cap": 1}, "page": 2, "tag": "old"}', obj2: '{"pen": {"ink": "red", "cap": 1}, "page": 2, "size": "a"}' }, why: 'Only ink changed; tag and size exist on one side only, so they are ignored; cap and page are equal.' },
    { name: 'Arrays compared by position', raw: { obj1: '[1, [2, 3], {"k": null}]', obj2: '[1, [2, 4], {"k": 0}, 5]' }, why: 'Positions become keys: "1" holds a nested change and "2" a change from null to 0; the extra 5 is one-sided.' },
    { name: 'Kind change, and a nested object with no shared keys', raw: { obj1: '{"a": [1], "x": {"p": 1}}', obj2: '{"a": {"b": 1}, "x": {"q": 2}}' }, why: 'Under a an array meets an object, so the pair is reported; under x nothing is shared, so x is dropped.' },
    { name: 'Same content, different key order', raw: { obj1: '{"b": 1, "c": [2]}', obj2: '{"c": [2], "b": 1}' }, why: 'No differences at all, even though the two texts are not identical.' },
    { name: 'Smallest inputs: {} against []', raw: { obj1: '{}', obj2: '[]' }, why: 'Two-character texts; the top-level kinds differ, so the answer is the pair itself.' },
  ],
  generate(rand) {
    for (;;) {
      const t1 = randJsonText(rand, true);
      const t2 = rand() < 0.5 ? JSON.stringify(tweak(rand, JSON.parse(t1))) : randJsonText(rand, true);
      if (jsonField(t2, 'obj2', { containerOnly: true }).ok) return { obj1: t1, obj2: t2 };
    }
  },
});
