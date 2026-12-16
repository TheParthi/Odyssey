import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

/** How an `undefined` from the input is held, so it survives the JSON the steps are saved as. */
const MARK = '<undefined>';
const MAX_TEXT = 80;
const MAX_VALUES = 20;
const MAX_DEPTH = 4;

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

interface In {
  readonly obj: Json;
}

const header = solveNote(
  'returns a copy of obj in which every undefined, at any depth, has become null',
  'obj',
  'A plain function; the recursive version keeps its helper inside so the steps stay in one listing.',
  'Cleaning data before it is sent as JSON, where undefined would silently disappear.',
);

/** JSON text with the marker printed back as the word undefined. */
function show(x: unknown): string {
  if (x === undefined) return '';
  return (JSON.stringify(x) ?? '').split(JSON.stringify(MARK)).join('undefined');
}

function nullPic(v: Vars, input: In): Viz {
  if (typeof v['text'] === 'string' || typeof v['fixed'] === 'string') {
    const rows = [{ label: 'text', text: typeof v['text'] === 'string' ? v['text'] : '' }];
    if (typeof v['fixed'] === 'string') rows.push({ label: 'fixed', text: v['fixed'] });
    return textViz(rows, 'the input as JSON text, then with every marker replaced by null');
  }
  const rows = [{ label: 'input', text: show(input.obj) }];
  if ('value' in v && v['value'] !== undefined) rows.push({ label: 'value', text: show(v['value']) });
  const built = v['arr'] !== undefined ? v['arr'] : v['out'];
  if (built !== undefined) rows.push({ label: 'built', text: show(built) });
  return textViz(rows, 'the whole input, the value this call is converting, and what it has built so far');
}

/** Turns the learner's text into JSON text, writing each bare undefined as the marker string. */
function markUndefined(text: string): string | { bad: string } {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const c = text[i] ?? '';
    if (c === '"') {
      const end = text.indexOf('"', i + 1);
      if (end < 0) return { bad: 'a string is not closed with "' };
      const body = text.slice(i + 1, end);
      if (!/^[A-Za-z0-9 ]*$/.test(body)) return { bad: `the string "${body}" may hold only letters, digits and spaces` };
      out += text.slice(i, end + 1);
      i = end + 1;
    } else if (text.startsWith('undefined', i) && !/[A-Za-z0-9_]/.test(text[i + 9] ?? '') && !/[A-Za-z0-9_]/.test(text[i - 1] ?? '')) {
      out += JSON.stringify(MARK);
      i += 9;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/** Number of values (containers included) and nesting depth. */
function measure(x: Json, depth: number): { values: number; depth: number } {
  if (x === null || typeof x !== 'object') return { values: 1, depth };
  const kids = Array.isArray(x) ? x : Object.values(x);
  let values = 1;
  let deepest = depth;
  for (const k of kids) {
    const m = measure(k, depth + 1);
    values += m.values;
    deepest = Math.max(deepest, m.depth);
  }
  return { values, depth: deepest };
}

/** A copy with every marker replaced by null, by an explicit stack of containers (no recursion). */
function oracle({ obj }: In): Json {
  const root = structuredClone(obj);
  if (root === MARK) return null;
  const stack: Json[] = [root];
  while (stack.length > 0) {
    const c = stack.pop() as Record<string, Json>;
    for (const k of Object.keys(c)) {
      const x = c[k] ?? null;
      if (x === MARK) c[k] = null;
      else if (x !== null && typeof x === 'object') stack.push(x);
    }
  }
  return root;
}

function randValue(rand: () => number, depth: number): Json {
  const r = rand();
  if (depth < 3 && r < 0.3) return Array.from({ length: randInt(rand, 0, 3) }, () => randValue(rand, depth + 1));
  if (depth < 3 && r < 0.5) {
    const o: Record<string, Json> = {};
    const n = randInt(rand, 0, 3);
    for (let k = 0; k < n; k++) o['abcdxyz'[randInt(rand, 0, 6)] ?? 'a'] = randValue(rand, depth + 1);
    return o;
  }
  const leaf = randInt(rand, 0, 5);
  if (leaf <= 1) return MARK;
  if (leaf === 2) return randInt(rand, -9, 99);
  if (leaf === 3) return ['ab', 'x1', 'ok', ''][randInt(rand, 0, 3)] ?? '';
  if (leaf === 4) return rand() < 0.5;
  return null;
}

export const undefinedToNull = problem<In, Json>({
  id: 'undefined-to-null',
  title: 'Undefined to Null',
  source: restCredit(809, 'Undefined to Null', [
    page('TakeUForward practice page: "Undefined to Null"', 'https://takeuforward.org/practice/dsa/undefined-to-null'),
    doocs(2775, 'Undefined to Null'),
    leetcode('undefined-to-null', 2775, 'Undefined to Null'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0809'],
  fields: [
    {
      name: 'obj',
      label: 'Object or array',
      hint: `JSON-like text, up to ${String(MAX_TEXT)} characters: an object {…} or array […]; the bare word undefined may appear as a value. Strings hold letters, digits and spaces.`,
    },
  ],
  limits: `Up to ${String(MAX_TEXT)} characters, ${String(MAX_VALUES)} values and ${String(MAX_DEPTH)} levels of nesting; strings and keys hold only letters, digits and spaces. (The original allows JSON text up to 10^5 characters.) Each undefined is held as the marker text "${MARK}" so it survives the JSON the steps are saved in.`,
  parse(raw): Parsed<In> {
    const text = (raw['obj'] ?? '').trim();
    if (text === '') return err('obj', 'Enter an object {…} or an array […]; undefined may appear as a value.');
    if (text.length > MAX_TEXT) return err('obj', `${String(text.length)} characters is over the limit of ${String(MAX_TEXT)}.`);
    const marked = markUndefined(text);
    if (typeof marked !== 'string') return err('obj', `Not readable: ${marked.bad}.`);
    let value: Json;
    try {
      value = JSON.parse(marked) as Json;
    } catch {
      return err('obj', 'Not valid JSON-like text: check the commas, colons and brackets, and that keys are in double quotes.');
    }
    if (value === null || typeof value !== 'object') return err('obj', 'The top level must be an object {…} or an array […].');
    const m = measure(value, 1);
    if (m.values > MAX_VALUES) return err('obj', `${String(m.values)} values is over the limit of ${String(MAX_VALUES)}.`);
    if (m.depth > MAX_DEPTH) return err('obj', `Nesting ${String(m.depth)} levels deep is over the limit of ${String(MAX_DEPTH)}.`);
    return { ok: true, input: { obj: value } };
  },
  oracle,
  format: (o) => JSON.stringify(o),
  pic: nullPic,
  brute: {
    name: 'Write it out as text and patch the text',
    idea: 'Turn the whole value into JSON text, replace every undefined marker in the text with null, and read the text back. Short, but it copies everything twice, depends on the exact text form, and (with a real undefined) needs a replacer because JSON.stringify drops undefined object keys.',
    watch: ['text', 'fixed'],
    listing: `function solve({ obj }) {
  const text = JSON.stringify(obj);
  const fixed = text.split('"<undefined>"').join('null');
  return JSON.parse(fixed);
}`,
    notes: [
      header,
      N(2, 'Writes the whole value as JSON text, text.', 'In text form every undefined marker is a plain substring that can be found.', 'JSON.stringify walks the value and prints it with no spaces.', 'With a real undefined, a replacer (k, v) => v === undefined ? null : v would be needed.', 'Quick one-off clean-ups of small data.'),
      N(3, 'Replaces every quoted marker in the text with null, fixed.', 'null is how JSON writes "no value"; the marker stands for undefined.', 'split cuts the text at each marker and join glues the pieces back with null between them.', 'A global regular expression replace does the same.', 'Search-and-replace on serialised data.'),
      N(4, 'Reads the patched text back into a value and returns it.', 'The caller wants a value, not text.', 'JSON.parse builds fresh arrays and objects from the text.', 'Returning fixed would give text instead of the structure.', 'Round-tripping data through JSON.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'L is the length of the JSON text: it is written once, scanned once and read once, and two full copies of the text are held.' },
  },
  optimal: {
    name: 'Walk the structure recursively',
    idea: 'A recursive helper looks at one value. The undefined marker becomes null; an array becomes a new array of its converted items; an object becomes a new object with each key\'s value converted; anything else is kept as it is. Every value is visited exactly once.',
    watch: ['value', 'i', 'arr', 'key', 'out'],
    listing: `function solve({ obj }) {
  function fix(value) {
    if (value === '<undefined>') {
      return null;
    }
    if (Array.isArray(value)) {
      const arr = [];
      for (let i = 0; i < value.length; i++) {
        arr.push(fix(value[i]));
      }
      return arr;
    }
    if (value !== null && typeof value === 'object') {
      const out = {};
      for (const key of Object.keys(value)) {
        out[key] = fix(value[key]);
      }
      return out;
    }
    return value;
  }
  return fix(obj);
}`,
    notes: [
      header,
      N(2, 'Declares fix, which converts one value and everything inside it.', 'Arrays and objects can nest to any depth, and each level is handled the same way.', 'It returns a new value and leaves its argument alone.', 'An explicit stack of containers avoids recursion for very deep input.', 'Recursive processing of nested data (JSON, trees, configs).'),
      N(3, 'Checks whether value is the undefined marker.', 'That is the only value the problem changes.', 'A strict comparison with the marker text (in plain JavaScript: value === undefined).', 'Loose == null would also catch real nulls, which are fine as they are.', 'The base case that does the actual work.'),
      N(4, 'Returns null in place of undefined.', 'null survives JSON.stringify; undefined is dropped from objects and printed as null in arrays.', 'The literal null.', 'Deleting the key instead would change the shape of the data.', 'Normalising missing values.'),
      N(6, 'Checks whether value is an array.', 'Each item needs converting, and the result must stay an array.', 'Array.isArray is true only for arrays.', 'typeof gives "object" for arrays too, so it cannot tell them apart.', 'Branching on the kind of a JSON value.'),
      N(7, 'Starts the converted array, arr.', 'Building a new array leaves the input untouched.', 'An empty array literal, filled in order.', 'Changing value[i] in place also works if mutation is allowed.', 'Copy-on-convert of a list.'),
      N(8, 'Walks the items of the array by index, i.', 'Every item may hide an undefined, however deep.', 'i runs from 0 to the last index.', 'value.map(fix) does the same in one call.', 'Visiting every element of a list.'),
      N(9, 'Converts item i and appends the result.', 'The recursive call handles whatever kind of value the item is.', 'fix runs to completion first, then push adds its result.', 'arr[i] = fix(value[i]) is equivalent.', 'Recursing into children of a container.'),
      N(11, 'Returns the converted array.', 'All items have been handled.', 'The new array, same length and order as value.', 'Returning value would give back the unconverted items.', 'Finishing a container.'),
      N(13, 'Checks whether value is a plain object.', 'Its values need converting under the same keys.', 'Not null (typeof null is "object") and typeof "object"; arrays were caught above.', 'Checking value.constructor === Object is stricter but not needed for JSON.', 'Branching on the kind of a JSON value.'),
      N(14, 'Starts the converted object, out.', 'A new object leaves the input untouched.', 'An empty object literal, filled key by key.', 'Changing value[key] in place also works if mutation is allowed.', 'Copy-on-convert of a record.'),
      N(15, 'Walks the keys of the object, key.', 'Every value under every key may hide an undefined.', 'Object.keys gives the own keys in their usual order.', 'for … in would also visit inherited keys.', 'Visiting every field of a record.'),
      N(16, 'Converts the value under key and stores it in out.', 'The key is kept even when its value was undefined; it now holds null.', 'out[key] receives fix of the original value.', 'Skipping undefined keys would lose them, which the problem forbids.', 'Recursing into children of a container.'),
      N(18, 'Returns the converted object.', 'All keys have been handled.', 'The new object with the same keys in the same order.', 'Returning value would give back the unconverted fields.', 'Finishing a container.'),
      N(20, 'Returns any other value unchanged.', 'Numbers, strings, booleans and null are already fine.', 'The same value goes back to the caller.', 'Copying a primitive is unnecessary; it cannot be changed.', 'The leaf case of a recursive walk.'),
      N(22, 'Converts the whole input and returns it.', 'The top level is just the first value fix sees.', 'One call; the recursion reaches everything else.', 'A loop over the top level only would miss nested undefined values.', 'Starting a recursive walk at the root.'),
    ],
    complexity: { time: 'O(V)', space: 'O(V)', reason: 'Each of the V values is visited once with constant work besides its children; the new copy takes O(V) and the recursion is as deep as the nesting.' },
  },
  teaching: {
    statement: 'You get a JavaScript object or array that may be nested to any depth. Some values in it are undefined. Return the same data with every undefined value, at every level, replaced by null; keys and positions stay as they are and nothing else changes. (In this playground an undefined is held as the marker text "<undefined>", because the steps are saved as JSON, which drops undefined.)',
    inputFormat: 'obj: JSON-like text for an object or array; the bare word undefined may stand where a value goes.',
    outputFormat: 'The converted value written as compact JSON text, with null where each undefined was.',
    intuition: 'Nested data is a tree: an object or array is a node whose children are its values. Converting the whole tree is converting the root, which means converting each child the same way. The undefined leaves turn into null; everything else is copied.',
    bruteForce: 'Serialise to text, replace every undefined marker with null and parse it back: linear, but it copies everything twice and depends on the text form (with a real undefined, JSON.stringify would drop object keys unless a replacer is used).',
    optimal: 'A recursive walk: marker → null, arrays and objects → new containers of converted children, other values unchanged. O(V) time, O(V) space for the copy.',
    edgeCases: ['An empty array or object → returned empty.', 'No undefined anywhere → the same data comes back.', 'undefined deep inside nested arrays and objects → still replaced.', 'A real null stays null; false and 0 are not undefined and must stay.'],
    mistakes: ['Only converting the top level.', 'Using a falsy test (if (!value)) that also turns 0, false and "" into null.', 'Treating arrays as plain objects and returning {"0": …} instead of an array.'],
    hints: ['What does JSON.stringify do with undefined inside an object, and inside an array?', 'How would you convert one level? Now call the same function on every child.', 'How do you tell an array from an object, and null from an object?'],
    interview: 'Ask whether mutating the input is allowed (the reference style mutates and returns it). Explain the type checks (Array.isArray, typeof, null), the recursion, and mention a stack-based walk for very deep input.',
  },
  examples: [
    { name: 'Mixed object', raw: { obj: '{"name": "kit", "size": undefined, "tags": [1, undefined, 3]}' }, why: 'undefined both as an object value and inside an array; the key "size" is kept with null.' },
    { name: 'Array of undefined', raw: { obj: '[undefined, undefined, {"x": undefined}]' }, why: 'Every item is or contains undefined.' },
    { name: 'Deep nesting, real null kept', raw: { obj: '{"a": {"b": {"c": undefined}}, "d": null, "e": false}' }, why: 'The undefined sits three levels down; null and false must not change.' },
    { name: 'Empty array', raw: { obj: '[]' }, why: 'The smallest input (two characters): nothing to convert.' },
    { name: 'Nothing to change', raw: { obj: '{"ok": true, "n": 0}' }, why: 'No undefined at all; 0 and true come back unchanged.' },
  ],
  generate(rand) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const top: Json = rand() < 0.5 ? Array.from({ length: randInt(rand, 1, 4) }, () => randValue(rand, 1)) : Object.fromEntries(Array.from({ length: randInt(rand, 1, 4) }, (_, k) => ['pqrs'[k] ?? 'p', randValue(rand, 1)]));
      const text = show(top);
      const m = measure(top, 1);
      if (text.length <= MAX_TEXT && m.values <= MAX_VALUES && m.depth <= MAX_DEPTH) return { obj: text };
    }
    return { obj: '[undefined]' };
  },
});
