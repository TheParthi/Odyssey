import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, err, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

const MAX_TEXT = 80;
const MAX_VALUES = 20;
const MAX_DEPTH = 4;

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

interface In {
  readonly value: Json;
}

const header = solveNote(
  'returns the compact JSON text of value, written by hand without JSON.stringify',
  'value',
  'A plain function with one recursive helper inside, so every step stays in one listing.',
  'Serialisers: saving data, sending it over a network, printing nested structures.',
);

function jsonPic(v: Vars): Viz {
  const built = Array.isArray(v['parts']) ? (v['parts'] as string[]).join('') : typeof v['text'] === 'string' ? v['text'] : '';
  const rows = [{ label: Array.isArray(v['parts']) ? 'output' : 'this level', text: built }];
  if ('v' in v && v['v'] !== undefined) rows.push({ label: 'value', text: JSON.stringify(v['v']) ?? '' });
  return textViz(rows, 'the text written so far and the value being written now');
}

/** Checks the limits the playground adds: finite numbers, simple strings, keys starting with a letter. */
function check(x: Json, depth: number, count: { n: number }): string | null {
  count.n++;
  if (depth > MAX_DEPTH) return `nesting deeper than ${String(MAX_DEPTH)} levels`;
  if (typeof x === 'number' && !Number.isFinite(x)) return `the number ${String(x)} is too large`;
  if (typeof x === 'string' && !/^[A-Za-z0-9]*$/.test(x)) return `the string "${x}" may hold only letters and digits`;
  if (x === null || typeof x !== 'object') return null;
  if (Array.isArray(x)) {
    for (const k of x) {
      const bad = check(k, depth + 1, count);
      if (bad !== null) return bad;
    }
    return null;
  }
  for (const [k, val] of Object.entries(x)) {
    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(k)) return `the key "${k}" must start with a letter and hold only letters and digits`;
    const bad = check(val, depth + 1, count);
    if (bad !== null) return bad;
  }
  return null;
}

function randValue(rand: () => number, depth: number): Json {
  const r = rand();
  if (depth < 3 && r < 0.25) return Array.from({ length: randInt(rand, 0, 3) }, () => randValue(rand, depth + 1));
  if (depth < 3 && r < 0.45) {
    const o: Record<string, Json> = {};
    const n = randInt(rand, 0, 3);
    for (let k = 0; k < n; k++) o[['id', 'ok', 'x', 'name', 'v2'][randInt(rand, 0, 4)] ?? 'x'] = randValue(rand, depth + 1);
    return o;
  }
  const leaf = randInt(rand, 0, 4);
  if (leaf === 0) return null;
  if (leaf === 1) return rand() < 0.5;
  if (leaf === 2) return rand() < 0.7 ? randInt(rand, -50, 500) : randInt(rand, -99, 99) / 4;
  return ['', 'a', 'pen', 'Zed9', 'r2d2'][randInt(rand, 0, 4)] ?? '';
}

export const convertObjectsToJsonString = problem<In, string>({
  id: 'convert-objects-to-json-string',
  title: 'Convert Objects to JSON String',
  source: restCredit(858, 'Convert Objects to JSON String', [
    page('TakeUForward practice page: "Convert Objects to JSON String"', 'https://takeuforward.org/practice/dsa/convert-objects-to-json-string'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0858'],
  fields: [
    {
      name: 'value',
      label: 'JSON value',
      hint: `Any JSON value, up to ${String(MAX_TEXT)} characters: null, true/false, a number, a string, an array or an object. Strings and keys hold letters and digits only.`,
    },
  ],
  limits: `Up to ${String(MAX_TEXT)} characters, ${String(MAX_VALUES)} values and ${String(MAX_DEPTH)} levels of nesting; strings hold only letters and digits, keys start with a letter. (The original allows 10^4 characters and 100 levels.)`,
  parse(raw): Parsed<In> {
    const text = (raw['value'] ?? '').trim();
    if (text === '') return err('value', 'Enter a JSON value, for example {"a": [1, 2]} or 7.');
    if (text.length > MAX_TEXT) return err('value', `${String(text.length)} characters is over the limit of ${String(MAX_TEXT)}.`);
    let value: Json;
    try {
      value = JSON.parse(text) as Json;
    } catch {
      return err('value', 'Not valid JSON: check the commas, colons and brackets, and that strings and keys are in double quotes.');
    }
    const count = { n: 0 };
    const bad = check(value, 1, count);
    if (bad !== null) return err('value', `Not allowed here: ${bad}.`);
    if (count.n > MAX_VALUES) return err('value', `${String(count.n)} values is over the limit of ${String(MAX_VALUES)}.`);
    return { ok: true, input: { value } };
  },
  oracle: ({ value }) => JSON.stringify(value),
  format: (o) => o,
  pic: jsonPic,
  brute: {
    name: 'Each level returns its own text',
    idea: 'A recursive function returns the text of a value: null, strings in quotes, other primitives as written, and for arrays and objects the bracket, then each child\'s text (from a recursive call) joined by commas. Simple, but each level copies the full text of everything below it into a longer string, so deep data is copied once per level.',
    watch: ['v', 'keys', 'text', 'i'],
    listing: `function solve({ value }) {
  function str(v) {
    if (v === null) {
      return 'null';
    }
    if (typeof v === 'string') {
      return '"' + v + '"';
    }
    if (typeof v !== 'object') {
      return String(v);
    }
    const keys = Object.keys(v);
    let text = Array.isArray(v) ? '[' : '{';
    for (let i = 0; i < keys.length; i++) {
      if (i > 0) text += ',';
      text += Array.isArray(v) ? str(v[i]) : '"' + keys[i] + '":' + str(v[keys[i]]);
    }
    return text + (Array.isArray(v) ? ']' : '}');
  }
  return str(value);
}`,
    notes: [
      header,
      N(2, 'Declares str, which returns the JSON text of one value.', 'A value\'s text is made from its children\'s texts, so the same function handles every level.', 'It returns a new string and does not change v.', 'A shared output list avoids re-copying (the optimal approach).', 'Recursive serialisation of nested data.'),
      N(3, 'Checks for null.', 'null must be written as the word null, and typeof null is "object", so it is caught first.', 'A strict comparison with null.', 'Checking typeof first would send null into the object branch.', 'Handling the odd case of JavaScript types first.'),
      N(4, 'Returns the text null.', 'That is how JSON writes an empty value.', 'A fixed four-letter string.', 'String(null) gives the same text.', 'Leaf values of a serialiser.'),
      N(6, 'Checks for a string.', 'Strings need double quotes around them.', 'typeof v is "string".', 'Without quotes the output would not be valid JSON.', 'Leaf values of a serialiser.'),
      N(7, 'Returns the string wrapped in double quotes.', 'Strings here hold only letters and digits, so nothing needs escaping.', 'Concatenates a quote, the text and a quote.', 'Real JSON would also escape quotes, backslashes and control characters.', 'Quoting text in an output format.'),
      N(9, 'Checks for any other non-container value.', 'Numbers and booleans are written as they print.', 'Anything that is not an object at this point is a number or a boolean.', 'Separate checks for number and boolean would give the same text.', 'Leaf values of a serialiser.'),
      N(10, 'Returns the number or boolean as text.', 'JSON writes them exactly as JavaScript prints them.', 'String(v) gives "12", "-0.5", "true".', 'Template literals give the same text.', 'Leaf values of a serialiser.'),
      N(12, 'Lists the keys of the container, keys.', 'For an array they are the positions "0", "1", …; for an object, its key names in order.', 'Object.keys works for both, in the order JSON.parse created them.', 'A separate loop for arrays and objects is clearer but longer.', 'Iterating any container uniformly.'),
      N(13, 'Starts this level\'s text with the opening bracket, text.', 'Arrays open with [ and objects with {.', 'Array.isArray picks the bracket.', 'Two separate branches would repeat the loop.', 'Writing the start of a container.'),
      N(14, 'Walks the children by position, i.', 'Every child must appear in the output, in order.', 'i runs over the keys list.', 'for … of keys would lose the index used for commas.', 'Visiting every child of a container.'),
      N(15, 'Adds a comma before every child except the first.', 'JSON separates items with commas and allows none at the end.', 'i > 0 means a child was already written.', 'Building a list and joining with "," does the same.', 'Writing separated lists.'),
      N(16, 'Appends the child\'s text (with its key for objects).', 'The recursive call returns the full text of the child, which is copied onto this level\'s text.', 'Arrays add str(v[i]); objects add "key": then str of the value.', 'Pushing pieces into one shared list avoids copying the child text again.', 'Concatenating child results.'),
      N(18, 'Returns this level\'s text with the closing bracket.', 'The container is complete.', '] for arrays, } for objects.', 'Adding the bracket inside the loop would break empty containers.', 'Writing the end of a container.'),
      N(20, 'Returns the text of the whole value.', 'The top level is just the first value str sees.', 'One call; the recursion writes everything else.', 'JSON.stringify(value) is the built-in the problem rules out.', 'Starting a recursive walk at the root.'),
    ],
    complexity: { time: 'O(L · d)', space: 'O(L · d)', reason: 'L is the output length and d the nesting depth: every level copies the text of everything below it once more, and those partial strings can be alive at the same time down a deep path.' },
  },
  optimal: {
    name: 'One walk into a shared list of pieces',
    idea: 'Walk the value once and push every piece of output (brackets, commas, quoted keys, leaf texts) onto one shared list in the order it will appear; join the list once at the end. No piece is copied more than once, however deep the nesting.',
    watch: ['parts', 'v', 'isArr', 'keys', 'i'],
    listing: `function solve({ value }) {
  const parts = [];
  function write(v) {
    if (v === null || typeof v !== 'object') {
      parts.push(typeof v === 'string' ? '"' + v + '"' : String(v));
      return;
    }
    const isArr = Array.isArray(v);
    const keys = Object.keys(v);
    parts.push(isArr ? '[' : '{');
    for (let i = 0; i < keys.length; i++) {
      if (i > 0) parts.push(',');
      if (!isArr) parts.push('"' + keys[i] + '":');
      write(v[keys[i]]);
    }
    parts.push(isArr ? ']' : '}');
  }
  write(value);
  return parts.join('');
}`,
    notes: [
      header,
      N(2, 'Starts the shared list of output pieces, parts.', 'Every call appends to the same list, so nothing is copied between levels.', 'An empty array; join at the end turns it into one string.', 'A single string grown with += would be copied repeatedly in some engines.', 'String builders in any language.'),
      N(3, 'Declares write, which appends the text of one value to parts.', 'Nested values are written by the same rules at every level.', 'It returns nothing; its effect is the pieces it pushes.', 'Returning strings (the brute force) copies text once per level.', 'Recursive serialisation into a builder.'),
      N(4, 'Checks for a leaf: null, a string, a number or a boolean.', 'Leaves are written in one piece; only containers have children.', 'null is tested first because typeof null is "object".', 'Four separate checks give the same result with more lines.', 'Splitting leaves from containers.'),
      N(5, 'Pushes the leaf\'s text: strings in quotes, the rest as they print.', 'JSON quotes strings; null, numbers and booleans print as themselves.', 'String(null) is "null", String(true) is "true", String(4.5) is "4.5".', 'Strings here need no escaping because they hold only letters and digits.', 'Writing leaf values.'),
      N(6, 'Returns from this call.', 'A leaf has nothing more to write.', 'A bare return; the pieces are already in parts.', 'An else block around the rest would nest the code deeper.', 'Ending a base case.'),
      N(8, 'Records whether v is an array, isArr.', 'Arrays and objects differ in brackets and in whether keys are written.', 'Array.isArray, stored once for the three places that need it.', 'Calling Array.isArray each time gives the same answer.', 'Caching a test used several times.'),
      N(9, 'Lists the keys of the container, keys.', 'Arrays give "0", "1", …; objects give their key names in order.', 'Object.keys works for both kinds.', 'for … in would also visit inherited keys.', 'Iterating any container uniformly.'),
      N(10, 'Pushes the opening bracket.', 'Arrays open with [ and objects with {.', 'isArr picks the bracket.', 'Pushing both and removing one is wasteful.', 'Writing the start of a container.'),
      N(11, 'Walks the children by position, i.', 'Every child appears once, in order.', 'i runs over the keys list.', 'for … of keys would need a separate first-item flag for commas.', 'Visiting every child of a container.'),
      N(12, 'Pushes a comma before every child except the first.', 'JSON puts commas between items and none after the last.', 'i > 0 means a child was already written.', 'Writing a comma after every child and removing the last one is clumsier.', 'Writing separated lists.'),
      N(13, 'For an object, pushes the quoted key and a colon.', 'Object entries are written as "key":value.', 'The key goes in double quotes; arrays skip this line.', 'Pushing the key and colon as two pieces works the same.', 'Writing key-value pairs.'),
      N(14, 'Writes the child by recursion.', 'The child may itself be a container at any depth.', 'write appends the child\'s pieces straight to the shared list.', 'Returning and concatenating the child text copies it again.', 'Recursing into children of a container.'),
      N(16, 'Pushes the closing bracket.', 'The container is complete.', '] for arrays, } for objects; empty containers get [] and {}.', 'Writing it inside the loop would miss empty containers.', 'Writing the end of a container.'),
      N(18, 'Writes the whole value into parts.', 'The top level is just the first value write sees.', 'One call; the recursion writes everything else.', 'Calling JSON.stringify is ruled out by the problem.', 'Starting a recursive walk at the root.'),
      N(19, 'Joins all the pieces into the answer and returns it.', 'Each piece is copied exactly once, here.', 'join with an empty separator glues the pieces in order.', 'Joining with spaces would add whitespace the format forbids.', 'Finishing a string builder.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'L is the output length: each piece is pushed once and copied once by the final join; the list of pieces and the recursion (as deep as the nesting) fit in O(L).' },
  },
  teaching: {
    statement: 'Given any JSON value (null, a boolean, a number, a string, an array or an object, possibly nested), return its JSON text without calling JSON.stringify. Write it compactly with no spaces, keep the keys of each object in their existing order, put strings in double quotes, and separate items with commas.',
    inputFormat: 'value: a JSON value written as text; the playground reads it into a JavaScript value first.',
    outputFormat: 'The compact JSON text of the value, exactly as JSON.stringify would write it.',
    intuition: 'JSON is defined recursively: a value is a leaf or a container of values. So the writer is recursive too: write a leaf directly; for a container, write its bracket, then each child (with its key for objects) separated by commas, then the closing bracket.',
    bruteForce: 'Let each call return the full text of its value and concatenate the children\'s texts: correct, but each level copies everything below it again, O(L · d) for depth d.',
    optimal: 'Push every output piece to one shared list during a single walk and join once at the end: O(L) time and space.',
    edgeCases: ['A single character such as 7 (the smallest input) → "7".', 'Empty containers [] and {} → written as [] and {}.', 'null, true and false at the top level.', 'Nested arrays inside objects inside arrays.', 'Negative and decimal numbers keep their sign and decimals.'],
    mistakes: ['Treating null as an object (typeof null is "object").', 'Leaving a trailing comma after the last item.', 'Forgetting the quotes around keys or string values.', 'Writing arrays as objects with "0", "1" keys.'],
    hints: ['Which kinds of values can contain other values?', 'Where do commas go: before every item but the first, or after every item but the last?', 'What does typeof return for null and for an array?'],
    interview: 'Clarify spacing, key order and escaping (here none is needed). Walk through the type checks, then mention the string-builder improvement over per-level concatenation and that real serialisers also escape strings and handle cycles.',
  },
  examples: [
    { name: 'Mixed object', raw: { value: '{"id": 7, "tags": ["red", "blue"], "meta": {"ok": true, "note": null}}' }, why: 'Every kind of value in one input; keys keep their order and spaces are removed.' },
    { name: 'Nested arrays and empties', raw: { value: '[1, [2, [3, []]], {}]' }, why: 'Depth three, plus an empty array and an empty object.' },
    { name: 'A single digit', raw: { value: '5' }, why: 'The smallest input: one character, a number at the top level.' },
    { name: 'Top-level string', raw: { value: '"hello"' }, why: 'A string on its own still needs its quotes.' },
    { name: 'Negative decimal and false', raw: { value: '{"a": false, "b": -3.5}' }, why: 'Numbers keep their sign and fraction; false is not null.' },
  ],
  generate(rand) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const value = randValue(rand, 0);
      const text = JSON.stringify(value);
      const count = { n: 0 };
      if (text.length <= MAX_TEXT && check(value, 1, count) === null && count.n <= MAX_VALUES) return { value: text };
    }
    return { value: '[]' };
  },
});
