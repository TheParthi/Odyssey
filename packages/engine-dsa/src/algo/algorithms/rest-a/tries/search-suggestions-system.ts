import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, wordList } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly products: string[];
  readonly searchWord: string;
}

const TITLE = 'Search Suggestions System';

const header = solveNote(
  'returns, for every prefix of the typed word, the three alphabetically smallest products that start with it',
  'products and searchWord',
  'A plain function is enough: the trie is two parallel arrays built inside it, no class needed.',
  'Autocomplete boxes that show a short list of suggestions after each key the user presses.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const str = (x: unknown): string | null => (typeof x === 'string' ? x : null);
const rows = (x: unknown): string[][] => (Array.isArray(x) ? x.map((r) => (Array.isArray(r) ? r.map((w) => S(w)) : [])) : []);

/** The trie built from `kids` (child links) and `top` (up to three products kept per node). */
function triePic(v: Vars, input: In, line: number): Viz {
  const kids = Array.isArray(v['kids']) ? (v['kids'] as Array<Record<string, number>>) : [{}];
  const top = Array.isArray(v['top']) ? (v['top'] as string[][]) : [[]];
  const nodes: { id: number; ch: string; parent: number | null; end: number; prefix: number }[] = [{ id: 0, ch: '', parent: null, end: 0, prefix: (top[0] ?? []).length }];
  const parent: number[] = [-1];
  const text: string[] = [''];
  kids.forEach((links, id) => {
    for (const [ch, child] of Object.entries(links)) {
      parent[child] = id;
      text[child] = (text[id] ?? '') + ch;
    }
  });
  kids.forEach((links, id) => {
    for (const [ch, child] of Object.entries(links)) {
      nodes.push({ id: child, ch, parent: id, end: input.products.includes(text[child] ?? '') ? 1 : 0, prefix: (top[child] ?? []).length });
    }
  });
  nodes.sort((a, b) => a.id - b.id);
  const path: number[] = [];
  let at = num(v['node']);
  while (at !== null && at >= 0 && path.length <= nodes.length) {
    path.unshift(at);
    at = at === 0 ? null : (parent[at] ?? null);
  }
  const query = line >= 27;
  const word = query ? input.searchWord : (str(v['w']) ?? '');
  const k = num(v['k']);
  const answers = rows(v['out']).map((r, j) => `${input.searchWord.slice(0, j + 1)}: ${r.length === 0 ? '(none)' : r.join(', ')}`);
  return { kind: 'trie', nodes, path, word, at: k !== null && k < word.length ? k : null, answers };
}

/** The sorted product list with the one being tested highlighted (brute force). */
function listPic(v: Vars): Viz {
  const sorted = Array.isArray(v['sorted']) ? (v['sorted'] as string[]) : [];
  const i = num(v['i']);
  const row = Array.isArray(v['row']) ? (v['row'] as string[]) : [];
  return {
    kind: 'hash',
    values: [],
    marks: {},
    highlight: [],
    table: sorted.map((w, k) => ({ key: S(k), value: row.includes(w) ? `${w} (picked)` : w })),
    hot: i !== null && i < sorted.length ? S(i) : null,
    found: null,
  };
}

export const searchSuggestionsSystem = problem<In, string[][]>({
  id: 'search-suggestions-system',
  title: TITLE,
  source: xCredit('x050', TITLE, [
    page(`TakeUForward article: "${TITLE}"`, 'https://takeuforward.org/blogs/data-structure-and-algorithm/search-suggestions-system'),
    doocs(1268, TITLE),
    leetcode('search-suggestions-system', 1268, TITLE),
  ]),
  family: 'trie',
  catalogueIds: ['x050'],
  fields: [
    { name: 'products', label: 'Products', hint: '1 to 8 different words of 1–6 lowercase letters, separated by commas or spaces.' },
    { name: 'searchWord', label: 'Typed word', hint: 'One word of 1–6 lowercase letters, typed one letter at a time.' },
  ],
  limits: '1–8 different products of 1–6 letters a–z; a typed word of 1–6 letters. (The original allows 1,000 products, 20,000 letters in all, and a typed word of up to 1,000 letters; a small list keeps every trie node drawable.)',
  parse(raw): Parsed<In> {
    const p = wordList(raw['products'], 'products', { min: 1, max: 8, maxLen: 6 });
    if (!p.ok) return p;
    if (new Set(p.input).size !== p.input.length) return err('products', 'Every product must be different; remove the repeated word.');
    const s = lower(raw['searchWord'], 'searchWord', 6);
    if (!s.ok) return s;
    return { ok: true, input: { products: p.input, searchWord: s.input } };
  },
  oracle({ products, searchWord }) {
    const out: string[][] = [];
    for (let len = 1; len <= searchWord.length; len++) {
      const pre = searchWord.slice(0, len);
      const hits = products.filter((w) => w.slice(0, len) === pre);
      hits.sort((a, b) => a.localeCompare(b, 'en'));
      out.push(hits.slice(0, 3));
    }
    return out;
  },
  format: (o) => JSON.stringify(o),
  pic: triePic,
  brute: {
    name: 'Sort once, then scan the whole list for every prefix',
    idea: 'Sort the products alphabetically. For each prefix of the typed word, walk the sorted list from the start and keep the first three products that begin with that prefix. Every prefix re-reads every product, so the work is prefixes × products × letters compared.',
    watch: ['sorted', 'out', 'p', 'prefix', 'row', 'i'],
    pic: listPic,
    listing: `function solve({ products, searchWord }) {
  const sorted = products.slice().sort();
  const out = [];
  let p = 0;
  let prefix = '';
  let row = [];
  let i = 0;
  for (p = 1; p <= searchWord.length; p++) {
    prefix = searchWord.slice(0, p);
    row = [];
    for (i = 0; i < sorted.length; i++) {
      if (row.length < 3 && sorted[i].startsWith(prefix)) {
        row.push(sorted[i]);
      }
    }
    out.push(row);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Makes an alphabetically sorted copy of the products.', 'In sorted order the first three matches of any prefix are exactly the three smallest ones.', 'slice copies the array; sort with no comparator orders strings letter by letter.', 'Sorting the matches of each prefix separately would repeat the sort for every prefix.', 'Any time "smallest few in dictionary order" is asked.'),
      N(3, 'Starts the answer as an empty list of suggestion lists.', 'The answer holds one suggestion list per typed letter.', 'A plain array; one row is appended per prefix.', 'Pre-sizing it with the word length would need index bookkeeping.', 'Collecting one result per step of a scan.'),
      N(4, 'Declares p, the length of the current prefix.', 'p is watched on every step, so it is declared once at the top.', 'let p = 0, then reused by the outer loop.', 'Declaring it in the loop header would hide it between passes.', 'Loop counters that a trace should keep showing.'),
      N(5, 'Declares prefix, the letters typed so far.', 'Each pass compares products against this prefix.', "Starts as the empty string until the first pass sets it.", 'Recomputing searchWord.slice inside the inner test would repeat work.', 'Naming the value a scan compares against.'),
      N(6, 'Declares row, the suggestions for the current prefix.', 'Each prefix gets its own list of at most three products.', 'Starts as an empty array and is replaced on every pass.', 'Reusing one array and copying it would work too, with more code.', 'Building one small result per query.'),
      N(7, 'Declares i, the index into the sorted products.', 'i is watched, so it lives at the top of solve.', 'let i = 0, reused by the inner loop.', 'A for-header declaration would hide it from the trace between passes.', 'Inner loop counters shown in a trace.'),
      N(8, 'Grows the prefix one letter at a time.', 'Suggestions are asked for after every typed letter.', 'p runs from 1 up to the full word length.', 'Starting at 0 would add a row for the empty prefix, which is not asked for.', 'Replaying keystrokes of a typed word.'),
      N(9, 'Takes the first p letters of the typed word.', 'These are the letters the user has typed so far.', 'slice(0, p) copies the first p characters.', 'Appending one letter to the previous prefix gives the same string.', 'Building each prefix of a word.'),
      N(10, 'Starts a fresh, empty suggestion row.', 'The previous prefix row is already stored in out.', 'A new array, so the stored row is not changed.', 'Clearing the old array with length = 0 would also empty the stored row.', 'Per-query fresh results.'),
      N(11, 'Walks the sorted products from the smallest.', 'Without an index, every product must be checked for this prefix.', 'i runs over every index of sorted.', 'A binary search would jump straight to the first match.', 'Linear scan over a sorted list.'),
      N(12, 'Checks the row still has room and this product starts with the prefix.', 'Only matching products are suggested, and at most three of them.', 'Both tests must hold; && skips startsWith once the row is full.', 'Breaking out of the loop at three would save steps but add a line.', 'Filtering while capping how many results are kept.'),
      N(13, 'Adds this product to the suggestions.', 'Sorted order means it is the next smallest match.', 'row.push appends the product.', 'Collecting all matches and slicing later would store more than needed.', 'Keeping the first few matches of a sorted scan.'),
      N(16, 'Stores this prefix’s suggestion row in the answer.', 'The answer has one row per typed letter, even when empty.', 'out.push(row) appends the row.', 'Skipping empty rows would misalign rows with letters.', 'Recording one result per query.'),
      N(18, 'Returns every suggestion row.', 'All prefixes have been answered.', 'out has one row per letter of the typed word.', 'Returning early when a row is empty would drop the later empty rows.', 'The end of a per-prefix scan.'),
    ],
    complexity: { time: 'O(n log n + m·n·L)', space: 'O(n)', reason: 'Sorting n products costs O(n log n) comparisons; each of the m prefixes then scans all n products, comparing up to L letters. The sorted copy takes O(n) slots.' },
  },
  optimal: {
    name: 'Trie over the sorted products, three suggestions stored per node',
    idea: 'Insert the products into a trie in sorted order. Every node keeps the first three products that pass through it, which are exactly its three smallest. Then walk the typed word down the trie: each letter’s node already holds its answer, and once a letter falls off the trie every later row is empty.',
    watch: ['sorted', 'kids', 'top', 'out', 'node', 'w', 'ch', 'i', 'k'],
    listing: `function solve({ products, searchWord }) {
  const sorted = products.slice().sort();
  const kids = [{}];
  const top = [[]];
  const out = [];
  let node = 0;
  let w = '';
  let ch = '';
  let i = 0;
  let k = 0;
  for (i = 0; i < sorted.length; i++) {
    w = sorted[i];
    node = 0;
    for (k = 0; k < w.length; k++) {
      ch = w[k];
      if (kids[node][ch] === undefined) {
        kids[node][ch] = kids.length;
        kids.push({});
        top.push([]);
      }
      node = kids[node][ch];
      if (top[node].length < 3) {
        top[node].push(w);
      }
    }
  }
  node = 0;
  for (k = 0; k < searchWord.length; k++) {
    ch = searchWord[k];
    if (node !== -1 && kids[node][ch] !== undefined) {
      node = kids[node][ch];
    } else {
      node = -1;
    }
    out.push(node === -1 ? [] : top[node].slice());
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Makes an alphabetically sorted copy of the products.', 'Inserting in sorted order means the first three words to reach a node are its three smallest.', 'slice copies; sort with no comparator orders strings letter by letter.', 'Keeping each node’s list sorted on insert would avoid the sort but cost more per node.', 'Preparing data so a later structure fills in the right order.'),
      N(3, 'Creates the trie as a list of child-link objects, starting with the root.', 'Node 0 is the root; each object maps a letter to a child node number.', 'An array of plain objects; a node number is an index into it.', 'Node objects with pointers work too, but numbered nodes are easier to draw.', 'Tries stored as flat arrays of links.'),
      N(4, 'Creates the per-node suggestion lists, one per node.', 'Each node remembers up to three products passing through it.', 'top[n] is the list for node n; the root gets an empty list.', 'Storing all passing products would need trimming at query time.', 'Caching a small answer inside every trie node.'),
      N(5, 'Starts the answer as an empty list of rows.', 'There will be one row per typed letter.', 'A plain array filled during the walk.', 'Building the rows during insertion is impossible: the typed word comes after.', 'Collecting one result per query step.'),
      N(6, 'Declares node, the trie node currently reached.', 'Both insertion and the final walk move one node at a time.', 'let node = 0, the root; -1 will mean "fell off the trie".', 'A separate flag for falling off would need one more variable.', 'Cursor variables for walking a tree.'),
      N(7, 'Declares w, the product being inserted.', 'w is watched, so it is declared once at the top.', "let w = '' until the first product is read.", 'Reading sorted[i] everywhere would be harder to follow.', 'Naming the current item of a loop.'),
      N(8, 'Declares ch, the letter being followed.', 'Each step of insertion and of the walk follows one letter.', "let ch = '' until the first letter is read.", 'Indexing w[k] or searchWord[k] inline would repeat the lookup.', 'Naming the current character of a string scan.'),
      N(9, 'Declares i, the product index.', 'i is watched on every step, so it lives at the top.', 'let i = 0, reused by the insertion loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(10, 'Declares k, the letter index.', 'k is reused by the insertion loop and by the final walk.', 'let k = 0, reused by both loops.', 'Two separate counters would be clearer to some readers but add a name.', 'Loop counters shown in a trace.'),
      N(11, 'Inserts the products one by one in sorted order.', 'Every product must be in the trie before any prefix is answered.', 'i runs over every index of sorted.', 'Inserting in input order would put the wrong three in each node.', 'Building a trie from a word list.'),
      N(12, 'Reads the product to insert.', 'Its letters decide the path through the trie.', 'w = sorted[i], the next product in order.', 'Nothing simpler reads it.', 'Reading the current item.'),
      N(13, 'Goes back to the root.', 'Every product’s path starts at the root.', 'node = 0, the root node number.', 'Nothing else restarts the walk.', 'Starting each trie insertion at the root.'),
      N(14, 'Follows the product letter by letter.', 'Each letter is one level deeper in the trie.', 'k runs over every index of w.', 'Recursion per letter would add a call frame per level.', 'Walking a word through a trie.'),
      N(15, 'Reads the next letter of the product.', 'This letter picks the child to follow or create.', 'ch = w[k], the letter at index k.', 'Nothing simpler reads it.', 'Reading the current character.'),
      N(16, 'Checks whether the node has a child for this letter yet.', 'A missing child must be created before it can be followed.', 'Looks up the letter in the node’s link object.', "Using the 'in' operator gives the same test.", 'Lazy creation of trie nodes.'),
      N(17, 'Links the letter to a new node number.', 'The new node will be the next slot of kids.', 'kids.length is the number the next pushed node receives.', 'A counter variable could hand out numbers, but length already does.', 'Allocating a node in an array-backed tree.'),
      N(18, 'Adds the new node’s empty link object.', 'Its number must now exist as a slot in kids.', 'kids.push({}) creates the slot.', 'Nothing simpler creates it.', 'Allocating a node in an array-backed tree.'),
      N(19, 'Gives the new node an empty suggestion list.', 'top must stay the same length as kids.', 'top.push([]) keeps the arrays parallel.', 'A map from node number to list would not need this, at the cost of lookups.', 'Keeping parallel arrays in step.'),
      N(21, 'Moves down to the child for this letter.', 'The rest of the product continues from there.', 'node = kids[node][ch].', 'Nothing simpler moves the cursor.', 'Descending a trie.'),
      N(22, 'Checks whether this node still has room for a suggestion.', 'Each node keeps only the three smallest products through it.', 'Products arrive sorted, so the first three to arrive are the smallest.', 'Keeping all and sorting per node would cost more memory and time.', 'Capping a cached list at a fixed size.'),
      N(23, 'Records this product as a suggestion for the node’s prefix.', 'The product starts with the node’s prefix and is among the three smallest.', 'top[node].push(w).', 'Storing the product index instead of the word saves memory in big inputs.', 'Filling a per-node cache while inserting.'),
      N(27, 'Goes back to the root for the typed word.', 'The walk for the typed word starts at the root.', 'node = 0, reusing the cursor.', 'A new variable would also work.', 'Starting a trie lookup.'),
      N(28, 'Follows the typed word letter by letter.', 'Each typed letter needs its own row of suggestions.', 'k runs over every index of searchWord.', 'Stopping at the first missing letter would drop the later empty rows.', 'Answering every prefix of one word.'),
      N(29, 'Reads the next typed letter.', 'It picks the child to follow.', 'ch = searchWord[k].', 'Nothing simpler reads it.', 'Reading the current character.'),
      N(30, 'Checks that the walk is still on the trie and the letter has a child.', 'Only then do products with this prefix exist.', 'node -1 means an earlier letter already fell off.', 'Checking node first avoids reading kids[-1].', 'Guarded descent in a trie lookup.'),
      N(31, 'Moves down to the child for this letter.', 'Its node holds this prefix’s suggestions.', 'node = kids[node][ch].', 'Nothing simpler moves the cursor.', 'Descending a trie.'),
      N(33, 'Marks the walk as fallen off the trie.', 'No product starts with this prefix, nor with any longer one.', 'node = -1 makes every later row empty.', 'Breaking out of the loop would need the empty rows added separately.', 'Sentinel values for "not found".'),
      N(35, 'Stores this letter’s row: the node’s suggestions, or none.', 'The node already holds the three smallest matching products.', 'A copy of top[node], or an empty list once off the trie.', 'Pushing top[node] itself would share the array with the trie.', 'Reading a cached answer per query.'),
      N(37, 'Returns every suggestion row.', 'Every typed letter has been answered.', 'out has one row per letter.', 'Nothing else is left to compute.', 'The end of a trie lookup.'),
    ],
    complexity: { time: 'O(n log n + S + m)', space: 'O(S)', reason: 'Sorting costs O(n log n) comparisons; inserting touches each of the S letters in all products once; the typed word walks m nodes, each row being at most three words. The trie has at most S nodes.' },
  },
  teaching: {
    statement: 'A shop has a list of different product names. A customer types a word one letter at a time. After each letter, show up to three product names that begin with the letters typed so far; when more than three match, show the three that come first in dictionary order. Return the list of suggestions shown after each letter.',
    inputFormat: 'products: different words of lowercase letters. searchWord: one word of lowercase letters (what the customer types).',
    outputFormat: 'One list per letter of searchWord; each list has 0–3 product names in dictionary order.',
    intuition: 'In a sorted list, the products that start with a prefix sit next to each other, and the first three of them are the answer. A trie built from the sorted list lets each prefix node remember those first three as they arrive.',
    bruteForce: 'Sort once; for every prefix scan the whole sorted list and keep the first three matches: O(m·n·L) after the sort.',
    optimal: 'Insert the sorted products into a trie, keeping up to three products per node; then walk the typed word and read each node’s list: O(n log n + S + m).',
    edgeCases: [
      'A single product and a one-letter typed word → one row.',
      'The first typed letter matches nothing → every row is empty.',
      'More than three products share a prefix → only the three smallest are shown.',
      'Once a prefix matches nothing, every longer prefix also matches nothing.',
      'A product equal to the typed prefix is itself a suggestion.',
    ],
    mistakes: [
      'Forgetting the empty rows after the typed word falls off the trie.',
      'Inserting products unsorted and keeping the first three, which are then not the smallest.',
      'Sharing one row array between steps, so a later change rewrites an earlier answer.',
    ],
    hints: [
      'If the products are sorted, where do all products starting with "ca" sit in the list?',
      'Could each trie node remember the first three products that passed through it?',
      'What should happen to the rows after a typed letter has no matching product?',
    ],
    interview: 'Ask about the sizes: with a short product list the sort-and-scan version is fine. A sort plus binary search per prefix (first index not smaller than the prefix, then check up to three entries) is a common alternative; the trie version answers each letter in constant time once built.',
  },
  examples: [
    { name: 'Falls off after three letters', raw: { products: 'cart, car, cast, cat, dog, care', searchWord: 'cars' }, why: 'Rows for c, ca and car hold three of the four c-products; "cars" matches nothing, so the last row is empty.' },
    { name: 'More than three share a prefix', raw: { products: 'mint, mild, mile, mist, map, mop', searchWord: 'mi' }, why: 'Six products start with m and four with mi, so each node keeps only its three smallest.' },
    { name: 'Nothing matches the first letter', raw: { products: 'bee, bat', searchWord: 'ax' }, why: 'The walk falls off at the root, so both rows are empty.' },
    { name: 'Smallest input', raw: { products: 'a', searchWord: 'a' }, why: 'One product of one letter, typed word of one letter: one row holding that product.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const set = new Set<string>();
    for (let k = 0; k < n; k++) set.add(randWord(rand, randInt(rand, 1, 5), 'abc'));
    const products = [...set];
    let searchWord: string;
    if (rand() < 0.6) {
      const base = products[randInt(rand, 0, products.length - 1)] ?? 'a';
      searchWord = (base + randWord(rand, randInt(rand, 0, 2), 'abc')).slice(0, 6);
    } else {
      searchWord = randWord(rand, randInt(rand, 1, 4), 'abcd');
    }
    return { products: products.join(', '), searchWord };
  },
});
