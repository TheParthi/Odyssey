import type { Parsed, Viz } from '../../../types.js';
import { N, err, gridViz, page, doocs, leetcode, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

const MAX_TEXT = 160;
const MAX_ITEMS = 4;
const MAX_LEAVES = 12;
const MAX_DEPTH = 3;

type Leaf = null | boolean | number | string;
type Json = Leaf | Json[] | { [k: string]: Json };
type Cell = Leaf;

interface In {
  readonly arr: Json[];
}

const header = solveNote(
  'turns a list of nested objects into a table: a sorted header row of leaf paths, then one row of values per object',
  'arr, the parsed list',
  'A plain function with one recursive helper keeps the walk over nested data visible.',
  'Exporting JSON records to a spreadsheet or CSV, where every nested field needs its own column.',
);

const show = (x: unknown): string => (x === undefined ? '' : (JSON.stringify(x) ?? ''));

function tablePic(v: Vars): Viz {
  const matrix = Array.isArray(v['matrix']) ? (v['matrix'] as unknown[][]) : [];
  const rows: string[][] = matrix.map((r) => (Array.isArray(r) ? r.map((x) => (matrix[0] === r ? String(x) : show(x))) : []));
  const labels = matrix.map((_, i) => (i === 0 ? 'header' : `item ${String(i - 1)}`));
  if (Array.isArray(v['row']) && !matrix.includes(v['row'] as unknown[])) {
    rows.push((v['row'] as unknown[]).map(show));
    labels.push('row being built');
  }
  if (rows.length === 0) {
    const cols = Array.isArray(v['cols']) ? (v['cols'] as string[]) : v['seen'] instanceof Set ? [...(v['seen'] as Set<string>)] : [];
    rows.push(cols.length === 0 ? [' '] : cols);
    labels.push('columns found');
    if (typeof v['path'] === 'string') {
      rows.push([v['path'] === '' ? '(item itself)' : v['path']]);
      labels.push('path now');
    }
  }
  const width = Math.max(1, ...rows.map((r) => r.length));
  const cells = rows.map((r) => Array.from({ length: width }, (_, j) => r[j] ?? ''));
  return gridViz(cells, { rowLabels: labels, depsLabel: 'the table so far (strings in quotes, a missing value shown as "")' });
}

/** The playground's own limits: depth, key and string shapes, leaf count. */
function check(x: Json, depth: number, count: { n: number }): string | null {
  if (x === null || typeof x !== 'object') {
    count.n++;
    if (typeof x === 'number' && !Number.isFinite(x)) return `the number ${String(x)} is too large`;
    if (typeof x === 'string' && !/^[A-Za-z0-9 ]{0,8}$/.test(x)) return `the string "${x}" may hold up to 8 letters, digits or spaces`;
    return null;
  }
  if (depth > MAX_DEPTH) return `nesting deeper than ${String(MAX_DEPTH)} levels`;
  if (Array.isArray(x)) {
    for (const k of x) {
      const bad = check(k, depth + 1, count);
      if (bad !== null) return bad;
    }
    return null;
  }
  for (const [k, val] of Object.entries(x)) {
    if (!/^[A-Za-z0-9]{1,8}$/.test(k)) return `the key "${k}" must be 1 to 8 letters or digits`;
    const bad = check(val, depth + 1, count);
    if (bad !== null) return bad;
  }
  return null;
}

const KEYS = ['a', 'b', 'id', 'tag', 'x'];

function randLeaf(rand: () => number): Leaf {
  const r = randInt(rand, 0, 5);
  if (r === 0) return null;
  if (r === 1) return rand() < 0.5;
  if (r === 2) return ['', 'red', 'Kai', 'b2'][randInt(rand, 0, 3)] ?? '';
  return randInt(rand, -20, 99);
}

function randValue(rand: () => number, depth: number, budget: { n: number }): Json {
  const r = rand();
  if (depth < MAX_DEPTH && budget.n > 2 && r < 0.2) return Array.from({ length: randInt(rand, 0, 3) }, () => randValue(rand, depth + 1, budget));
  if (depth < MAX_DEPTH && budget.n > 2 && r < 0.4) return randObject(rand, depth + 1, budget);
  budget.n--;
  return randLeaf(rand);
}

function randObject(rand: () => number, depth: number, budget: { n: number }): { [k: string]: Json } {
  const o: { [k: string]: Json } = {};
  const n = randInt(rand, 0, 3);
  for (let k = 0; k < n; k++) o[KEYS[randInt(rand, 0, KEYS.length - 1)] ?? 'a'] = randValue(rand, depth, budget);
  return o;
}

export const arrayOfObjectsToMatrix = problem<In, Cell[][]>({
  id: 'array-of-objects-to-matrix',
  title: 'Array of Objects to Matrix',
  source: restCredit(847, 'Array of Objects to Matrix', [
    page('TakeUForward practice page: "Convert Array of Object to Matrix"', 'https://takeuforward.org/practice/dsa/convert-array-of-object-to-matrix'),
    doocs(2675, 'Array of Objects to Matrix'),
    leetcode('array-of-objects-to-matrix', 2675, 'Array of Objects to Matrix'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0847'],
  fields: [
    {
      name: 'arr',
      label: 'JSON array',
      hint: `A JSON array of 1 to ${String(MAX_ITEMS)} objects or arrays, up to ${String(MAX_TEXT)} characters and ${String(MAX_LEAVES)} plain values (numbers, short strings, true/false, null). Keys are letters or digits.`,
    },
  ],
  limits: `1–${String(MAX_ITEMS)} items, at most ${String(MAX_LEAVES)} plain values, ${String(MAX_DEPTH)} levels of nesting and ${String(MAX_TEXT)} characters; keys are 1–8 letters or digits, strings up to 8 letters, digits or spaces. (The original allows 1000 items and up to 1000 distinct columns.)`,
  parse(raw): Parsed<In> {
    const text = (raw['arr'] ?? '').trim();
    if (text === '') return err('arr', 'Enter a JSON array of objects, for example [{"a": 1}, {"b": [2, 3]}].');
    if (text.length > MAX_TEXT) return err('arr', `${String(text.length)} characters is over the limit of ${String(MAX_TEXT)}.`);
    let value: Json;
    try {
      value = JSON.parse(text) as Json;
    } catch {
      return err('arr', 'Not valid JSON: check the commas, colons and brackets, and that keys and strings are in double quotes.');
    }
    if (!Array.isArray(value)) return err('arr', 'The input must be a JSON array, starting with [.');
    if (value.length < 1 || value.length > MAX_ITEMS) return err('arr', `The array must hold 1 to ${String(MAX_ITEMS)} items; it holds ${String(value.length)}.`);
    for (const item of value) {
      if (item === null || typeof item !== 'object') return err('arr', `Every item must be an object or an array; ${JSON.stringify(item)} is not.`);
    }
    const count = { n: 0 };
    const bad = check(value, 0, count);
    if (bad !== null) return err('arr', `Not allowed here: ${bad}.`);
    if (count.n > MAX_LEAVES) return err('arr', `${String(count.n)} plain values is over the limit of ${String(MAX_LEAVES)}.`);
    return { ok: true, input: { arr: value } };
  },
  oracle({ arr }) {
    const rows: Array<Record<string, Cell>> = [];
    const names = new Set<string>();
    for (const item of arr) {
      const rec: Record<string, Cell> = Object.create(null) as Record<string, Cell>;
      const stack: Array<[Json, string[]]> = [[item, []]];
      while (stack.length > 0) {
        const top = stack.pop();
        if (top === undefined) break;
        const [x, at] = top;
        if (x !== null && typeof x === 'object') {
          for (const [k, y] of Object.entries(x)) stack.push([y, [...at, k]]);
        } else {
          rec[at.join('.')] = x;
          names.add(at.join('.'));
        }
      }
      rows.push(rec);
    }
    const head = [...names].sort();
    return [head, ...rows.map((rec) => head.map((h) => (h in rec ? (rec[h] ?? null) : '')))];
  },
  format: (o) => JSON.stringify(o),
  pic: tablePic,
  brute: {
    name: 'Collect the paths, then look each cell up by walking its path',
    idea: 'First walk every item and gather each leaf path (keys joined by dots) into a list, checking the list for repeats. Sort it. Then for every item and every column, walk down the item key by key along that column\'s path; a leaf at the end is the cell, anything else is "". Each cell repeats a walk from the top, and every repeat check scans the whole list.',
    watch: ['path', 'cols', 'col', 'key', 'cur', 'row', 'matrix'],
    listing: `function solve({ arr }) {
  const cols = [];
  const matrix = [];
  let row = [];
  let cur = null;
  function collect(v, path) {
    if (v === null || typeof v !== 'object') {
      if (!cols.includes(path)) {
        cols.push(path);
      }
      return;
    }
    for (const k of Object.keys(v)) {
      collect(v[k], path === '' ? k : path + '.' + k);
    }
  }
  for (const item of arr) {
    collect(item, '');
  }
  cols.sort();
  matrix.push(cols);
  for (const item of arr) {
    row = [];
    for (const col of cols) {
      cur = item;
      for (const key of col.split('.')) {
        cur = cur !== null && typeof cur === 'object' && Object.keys(cur).includes(key) ? cur[key] : undefined;
      }
      row.push(cur === undefined || (cur !== null && typeof cur === 'object') ? '' : cur);
    }
    matrix.push(row);
  }
  return matrix;
}`,
    notes: [
      header,
      N(2, 'Creates cols, the list of distinct leaf paths (the future header).', 'Every leaf anywhere in any item becomes a column.', 'An empty array; paths are added as the walk finds them.', 'A Set would make the repeat check constant-time (the optimal approach).', 'Gathering the distinct keys of a data set.'),
      N(3, 'Creates matrix, the table to return.', 'It will hold the header row first and then one row per item.', 'An empty array of rows.', 'Building the header and the rows separately and joining at the end works too.', 'Building a two-dimensional result.'),
      N(4, 'Declares row, the row being filled for the current item.', 'Declared up front so every step can show it.', 'Reset to [] for each item.', 'Declaring it inside the loop is the same.', 'Loop variables declared up front.'),
      N(5, 'Declares cur, the place reached while walking down a path.', 'Looking up "a.b.c" goes one key at a time.', 'Starts at null; set to the item at the start of each walk.', 'A recursive lookup would hide the walk inside calls.', 'Following a path into nested data.'),
      N(6, 'Declares collect(v, path): record every leaf path under v.', 'Nested objects and arrays can go any number of levels deep, so the walk recurses.', 'path is the dotted path from the item down to v ("" at the item itself).', 'An explicit stack would avoid recursion.', 'Depth-first walk over nested data.'),
      N(7, 'Checks whether v is a leaf: null, a number, a string or true/false.', 'Only leaves become columns; objects and arrays are walked into.', 'typeof null is "object", so null is tested first.', 'Checking Array.isArray and plain objects separately is longer.', 'Telling leaves from containers in JSON.'),
      N(8, 'Checks whether this path is new.', 'Two items can share a column; it must appear once in the header.', 'cols.includes scans the whole list.', 'A Set makes this check O(1).', 'De-duplicating while collecting.'),
      N(9, 'Adds the new path to the columns.', 'It is a leaf path not seen before.', 'push adds it at the end of cols.', 'Collecting everything and de-duplicating at the end works too.', 'Gathering distinct values.'),
      N(11, 'Ends this branch of the walk.', 'A leaf has nothing below it.', 'A bare return goes back to the parent call.', 'Falling through would try to list keys of a number or a string.', 'The leaf case of a recursive walk.'),
      N(13, 'Takes each key k of the object or index of the array.', 'Every child may hold leaves.', 'Object.keys gives an array\'s indices as "0", "1", … and an object\'s own key names.', 'Separate loops for arrays and objects would say the same twice.', 'Visiting every child of a container.'),
      N(14, 'Walks into the child with the path extended by its key.', 'Nested keys are joined with dots: a then b gives "a.b".', 'At the item itself (path "") the key alone is the path.', 'Keeping the path as an array and joining at the leaf is equivalent.', 'Building dotted paths in a recursive walk.'),
      N(17, 'Takes each item of the list.', 'Columns come from all items together.', 'A plain for … of loop.', 'Collecting per item and merging later is the same work.', 'Scanning every record.'),
      N(18, 'Collects the leaf paths of this item.', 'The item itself has no path, so the walk starts at "".', 'One call walks the whole item.', 'Items are always objects or arrays here, so "" is never a column.', 'Starting a recursive walk at a root.'),
      N(20, 'Sorts the column names.', 'The header must be in sorted text order.', 'The default sort compares text, so "b.10" comes before "b.2".', 'A numeric-aware sort would give a different, wrong order for this problem.', 'Putting a header in a fixed order.'),
      N(21, 'Puts the header as the first row of the table.', 'The table starts with the column names.', 'push adds the cols array as row 0.', 'Unshifting the header at the end is the same.', 'Writing a header row.'),
      N(22, 'Takes each item again to build its row.', 'Every item gets one row, in input order.', 'A second pass over arr.', 'Building rows during the first pass is impossible: the full header is not known yet.', 'Two-pass table building.'),
      N(23, 'Starts an empty row for this item.', 'Cells are added in header order.', 'A new array per item.', 'Reusing one array would make every row the same object.', 'Starting a record.'),
      N(24, 'Takes each column in header order.', 'Each column gives one cell.', 'col is a dotted path such as "a.b".', 'Looking up only the item\'s own leaves would need them stored first (the optimal approach).', 'Filling a row cell by cell.'),
      N(25, 'Starts the walk at the top of the item.', 'The path is followed from the item down.', 'cur points at the item.', 'Copying the item is unnecessary: nothing is changed.', 'Resetting a cursor before a lookup.'),
      N(26, 'Takes each key of the column\'s path in turn.', 'A path "a.b" means: key a, then key b.', 'split(".") breaks the path into keys.', 'Keys hold no dots here, so splitting is safe.', 'Following a dotted path.'),
      N(27, 'Steps down one key, or falls off to undefined.', 'The item may not have this key, or may hold a leaf where the path goes deeper.', 'Only an object or array that really has the key is entered; Object.keys skips an array\'s length.', 'Plain cur[key] could read characters of a string or an array\'s length by mistake.', 'Safe navigation into nested data.'),
      N(29, 'Adds the cell: the leaf found, or "" if the path is missing or ends at a container.', 'A cell only holds plain values; anything else counts as missing.', 'undefined (fell off) and objects or arrays become ""; null stays null.', 'Turning null into "" too would lose information the problem keeps.', 'Choosing a filler for missing data.'),
      N(31, 'Adds the finished row to the table.', 'The item has a cell for every column.', 'push onto matrix.', 'Writing rows straight to output text is a different format.', 'Finishing a record.'),
      N(33, 'Returns the table.', 'Header plus one row per item, in order.', 'matrix is returned as built.', 'Returning rows without the header would lose the column names.', 'Returning a built table.'),
    ],
    complexity: { time: 'O(L·K + n·K·d·w)', space: 'O(n·K)', reason: 'L leaves each check the K-column list for repeats; then n items × K columns each walk up to d keys, listing up to w keys at each step. The table holds n·K cells.' },
  },
  optimal: {
    name: 'Flatten each item once into a path → value map',
    idea: 'Walk each item once, writing every leaf into that item\'s own map from dotted path to value, and add the path to a set of all columns. Sort the set for the header. Each cell is then one map lookup: the value if the item has that path, "" if not.',
    watch: ['path', 'row', 'seen', 'cols', 'matrix'],
    listing: `function solve({ arr }) {
  const flat = [];
  const seen = new Set();
  let row = new Map();
  function walk(v, path) {
    if (v === null || typeof v !== 'object') {
      row.set(path, v);
      seen.add(path);
      return;
    }
    for (const k of Object.keys(v)) {
      walk(v[k], path === '' ? k : path + '.' + k);
    }
  }
  for (const item of arr) {
    row = new Map();
    walk(item, '');
    flat.push(row);
  }
  const cols = [...seen].sort();
  const matrix = [cols];
  for (const r of flat) {
    matrix.push(cols.map((c) => (r.has(c) ? r.get(c) : '')));
  }
  return matrix;
}`,
    notes: [
      header,
      N(2, 'Creates flat, one path → value map per item.', 'Each item is flattened once, so cells can be looked up directly later.', 'An empty array of Maps, in item order.', 'Plain objects as maps risk clashes with built-in names like "constructor".', 'Flattening nested records.'),
      N(3, 'Creates seen, the set of every leaf path in any item.', 'It becomes the header; a Set keeps each path once.', 'Adding a path already present does nothing.', 'A list with includes checks is the slower brute-force way.', 'Collecting distinct keys.'),
      N(4, 'Declares row, the map of the item being flattened.', 'walk writes into it; declared here so walk and the steps can see it.', 'Replaced by a fresh Map for each item.', 'Passing the map as a parameter to walk works too.', 'A shared accumulator for a recursive walk.'),
      N(5, 'Declares walk(v, path): record every leaf under v with its dotted path.', 'Items can nest objects and arrays to any depth.', 'path is "" at the item itself and grows by ".key" per level.', 'An explicit stack avoids recursion with the same result.', 'Depth-first flattening.'),
      N(6, 'Checks whether v is a leaf: null, a number, a string or true/false.', 'Leaves are values for cells; containers are walked into.', 'typeof null is "object", so null is tested first.', 'Testing for arrays and objects separately says the same at length.', 'Telling leaves from containers in JSON.'),
      N(7, 'Stores the leaf under its path in this item\'s map.', 'This is the value of that column for this item.', 'Map.set(path, v); null is stored as null.', 'Storing only non-null values would turn null into "" wrongly.', 'Writing a flattened record.'),
      N(8, 'Records the path as a column.', 'The header is every path that any item has.', 'Set.add ignores repeats in O(1).', 'Merging all maps\' keys at the end gives the same set.', 'Gathering distinct column names.'),
      N(9, 'Ends this branch of the walk.', 'A leaf has nothing below it.', 'A bare return goes back to the parent call.', 'Falling through would list keys of a plain value.', 'The leaf case of a recursive walk.'),
      N(11, 'Takes each key of the object, or each index of the array.', 'Every child may hold leaves.', 'Object.keys gives array indices as "0", "1", … and object keys by name.', 'Separate loops for arrays and objects would repeat the same code.', 'Visiting every child of a container.'),
      N(12, 'Walks into the child with the path extended.', 'Nested keys are joined with dots; at the item itself the key alone is the path.', 'A recursive call with path + "." + k.', 'Keeping a list of keys and joining at the leaf is the same.', 'Building dotted paths recursively.'),
      N(15, 'Takes each item of the list.', 'Every item is flattened once.', 'A plain for … of loop.', 'Two passes like the brute force would re-walk items per column.', 'Scanning every record.'),
      N(16, 'Starts a fresh map for this item.', 'Each item\'s values must stay separate.', 'A new Map replaces the old one in row.', 'Clearing one shared map would empty the ones already saved.', 'Starting a new record.'),
      N(17, 'Flattens the item into row.', 'Every leaf of the item lands in its map, and its path in seen.', 'One call walks the whole item from path "".', 'Items are objects or arrays here, so "" never becomes a column.', 'Running a recursive walk from a root.'),
      N(18, 'Saves the item\'s map.', 'The rows are built after the header is known.', 'push adds it at the end of flat.', 'Building the row now is impossible: later items may add columns.', 'Keeping intermediate results for a second pass.'),
      N(20, 'Sorts all paths for the header, cols.', 'The header must be in sorted text order.', 'The default sort compares text, so "k.10" comes before "k.2".', 'A numeric-aware sort would not match the required order.', 'Putting a header in a fixed order.'),
      N(21, 'Starts the table with the header row, matrix.', 'The first row holds the column names.', 'An array whose first element is cols.', 'Adding the header at the end with unshift is the same.', 'Writing a header row.'),
      N(22, 'Takes each item\'s map in order.', 'One row per item, in input order.', 'r is that item\'s path → value map.', 'Iterating arr again would need flattening again.', 'Second pass over saved records.'),
      N(23, 'Builds the item\'s row: its value for each column, or "".', 'A missing path means the item has no value there.', 'Map.has then Map.get are O(1) each; null values are kept.', 'Using r.get(c) ?? "" would wrongly turn null into "".', 'Projecting a record onto a fixed header.'),
      N(25, 'Returns the table.', 'Header plus one row per item.', 'matrix is returned as built.', 'Returning the maps would not be the table the problem asks for.', 'Returning a built table.'),
    ],
    complexity: { time: 'O(L·d + K·d·log K + n·K)', space: 'O(n·K)', reason: 'Each of the L leaves is reached once and its path (up to d keys) is built; sorting K paths compares strings of length O(d); each of the n·K cells is one map lookup.' },
  },
  teaching: {
    statement: 'You get a list of items; each item is an object or an array, possibly nested, whose plain values are numbers, strings, true/false or null. Turn it into a table. The first row lists every leaf path that appears in any item, where a path joins the keys (or array positions) from the item down to the value with dots, sorted in text order. Then each item gets one row: under each column its value at that path, or an empty string "" if it has no plain value there. null values stay null.',
    inputFormat: 'arr: a JSON array of objects and/or arrays, nested up to a few levels.',
    outputFormat: 'A list of rows, written as JSON: the sorted header row of paths, then one row of values per item.',
    intuition: 'Nested data is a tree, and each leaf is reached by exactly one path from the root. Flatten each item into "path → value" pairs; the header is the union of paths, and each row reads its values off its own flat list.',
    bruteForce: 'Collect paths into a list (checking for repeats each time), sort, then for every item and every column walk the path down from the top: O(L·K + n·K·d·w).',
    optimal: 'Flatten each item once into a map, gather paths in a set, sort the set, and read each cell with one map lookup: O(L·d + K·d·log K + n·K).',
    edgeCases: ['A list of one item → a header and a single row.', 'An item with no plain values at all ({} or []) → its row is all "".', 'A path that is a value in one item and a container in another ("a" vs "a.x") → both are columns; each item has "" in the one it lacks.', 'null is a real value and stays null, unlike a missing key.'],
    mistakes: ['Treating null as missing and writing "".', 'Sorting paths by number ("k.2" before "k.10"), when the required order is plain text order.', 'Making a column for an empty object or array, which has no leaves.', 'Reading characters of a string when a path goes deeper than a string value.'],
    hints: ['How would you name the value at item.a.b[1]?', 'Can you know the header before you have seen every item?'],
    interview: 'Ask how nested arrays are named (index as a key), what fills missing cells and whether null counts as missing, and the header order. Then flatten once per item and use a set for the header.',
  },
  examples: [
    { name: 'Different keys per item', raw: { arr: '[{"id": 7, "tag": "red"}, {"id": 8, "size": 3}]' }, why: 'Each item lacks a column the other has, so "" fills the gaps; "id" appears in both but once in the header.' },
    { name: 'Value in one, object in the other', raw: { arr: '[{"a": {"x": 1, "y": null}}, {"a": 4, "b": [true, false]}]' }, why: 'Columns a, a.x, a.y, b.0, b.1: "a" is a leaf in one item and a container in the other, null stays null and array positions become keys.' },
    { name: 'One item that is an array', raw: { arr: '[[5, "pen", {"z": 0}]]' }, why: 'The smallest list: one item, itself an array, so its columns are positions 0, 1 and 2.z.' },
    { name: 'Empty item', raw: { arr: '[{}, {"q": "on"}]' }, why: 'The first item has no plain values, so its row is a single "".' },
    { name: 'Text order of positions', raw: { arr: '[{"k": [9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 11]}]' }, why: 'Eleven positions: in text order k.10 comes right after k.1 and before k.2.' },
  ],
  generate(rand) {
    for (let tries = 0; tries < 20; tries++) {
      const budget = { n: MAX_LEAVES };
      const items: Json[] = Array.from({ length: randInt(rand, 1, MAX_ITEMS) }, () =>
        rand() < 0.2 ? Array.from({ length: randInt(rand, 0, 3) }, () => randValue(rand, 2, budget)) : randObject(rand, 1, budget),
      );
      const text = JSON.stringify(items);
      if (text.length <= MAX_TEXT && budget.n >= 0) return { arr: text };
    }
    return { arr: '[{"a": 1}, {"b": [2, 3]}]' };
  },
});
