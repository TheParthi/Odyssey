import type { Parsed, Viz } from '../../../types.js';
import { randWord } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

type Op = 'add' | 'search';

interface In {
  readonly ops: Array<[Op, string]>;
}

const TITLE = 'Design Add and Search Words Data Structure';
const MAX_OPS = 10;

const header = solveNote(
  'runs the add and search calls in order on one word store and returns each result, null for add',
  'ops, a list of [operation, word] pairs',
  'A design problem: the listing drives the store the way a caller would, one call per operation.',
  'Word games and crossword helpers where some letters of a word are unknown.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const str = (x: unknown): string | null => (typeof x === 'string' ? x : null);

/** The trie drawn from its child links and end flags. */
function triePic(v: Vars): Viz {
  const kids = (v['this.kids'] ?? v['dict.kids']) as Array<Record<string, number>> | undefined;
  const end = ((v['this.end'] ?? v['dict.end']) as boolean[] | undefined) ?? [false];
  const nodes: { id: number; ch: string; parent: number | null; end: number; prefix: number }[] = [{ id: 0, ch: '', parent: null, end: 0, prefix: 0 }];
  const parent: number[] = [-1];
  if (Array.isArray(kids)) {
    kids.forEach((links, id) => {
      for (const [ch, child] of Object.entries(links)) {
        parent[child] = id;
        nodes.push({ id: child, ch, parent: id, end: end[child] === true ? 1 : 0, prefix: 0 });
      }
    });
  }
  nodes.sort((a, b) => a.id - b.id);
  const below = new Map<number, number>();
  for (let n = nodes.length - 1; n >= 0; n--) {
    const node = nodes[n];
    if (node === undefined) continue;
    below.set(node.id, (below.get(node.id) ?? 0) + node.end);
    if (node.parent !== null) below.set(node.parent, (below.get(node.parent) ?? 0) + (below.get(node.id) ?? 0));
  }
  const drawn = nodes.map((nd) => ({ ...nd, prefix: below.get(nd.id) ?? 0 }));
  const path: number[] = [];
  let at = num(v['node']);
  while (at !== null && at >= 0 && path.length <= nodes.length) {
    path.unshift(at);
    at = at === 0 ? null : (parent[at] ?? null);
  }
  const word = str(v['word']) ?? '';
  const i = num(v['i']);
  const out = Array.isArray(v['out']) ? (v['out'] as unknown[]).map((a) => (a === null ? 'null' : S(a))) : [];
  return { kind: 'trie', nodes: drawn, path, word, at: i !== null && i < word.length ? i : null, answers: out };
}

/** The plain list of stored words (brute force). */
function listPic(v: Vars): Viz {
  const words = Array.isArray(v['words']) ? (v['words'] as string[]) : [];
  const t = num(v['t']);
  return { kind: 'hash', values: [], marks: {}, highlight: [], table: words.map((x, k) => ({ key: S(k), value: x })), hot: t !== null && t < words.length ? S(t) : null, found: null };
}

export const designAddAndSearchWordsDataStructure = problem<In, Array<boolean | null>>({
  id: 'design-add-and-search-words-data-structure',
  title: TITLE,
  source: xCredit('x052', TITLE, [
    page(`TakeUForward article: "${TITLE}"`, 'https://takeuforward.org/blogs/data-structure-and-algorithm/design-add-and-search-words-data-structure'),
    doocs(211, TITLE),
    leetcode('design-add-and-search-words-data-structure', 211, TITLE),
  ]),
  family: 'trie',
  catalogueIds: ['x052'],
  fields: [
    {
      name: 'ops',
      label: 'Operations',
      hint: 'One per line: "add word" or "search pattern", e.g. "add bad" then "search .ad". Words of 1–5 letters a–z; a pattern may use "." for any one letter, at most 2 dots. Up to 10 lines.',
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_OPS)} operations; words of 1–5 letters a–z; search patterns of 1–5 characters, letters or ".", with at most 2 dots. (The original allows 10,000 calls on words of up to 25 letters, also with at most 2 dots per search; a few short words keep the trie drawable.)`,
  parse(raw): Parsed<In> {
    const lines = (raw['ops'] ?? '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('ops', 'Enter at least one operation, such as "add bad".');
    if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
    const ops: Array<[Op, string]> = [];
    for (const line of lines) {
      const parts = line.split(/\s+/);
      const name = parts[0] ?? '';
      const w = parts[1] ?? '';
      if (name !== 'add' && name !== 'search') return err('ops', `"${name}" is not an operation; use add or search.`);
      if (parts.length !== 2) return err('ops', `"${line}" needs exactly one word after the operation name.`);
      if (name === 'add' && !/^[a-z]{1,5}$/.test(w)) return err('ops', `"${line}": add takes 1–5 lowercase letters.`);
      if (name === 'search' && !/^[a-z.]{1,5}$/.test(w)) return err('ops', `"${line}": search takes 1–5 characters, each a lowercase letter or ".".`);
      if ((w.match(/\./g) ?? []).length > 2) return err('ops', `"${line}" has more than 2 dots.`);
      ops.push([name as Op, w]);
    }
    return { ok: true, input: { ops } };
  },
  oracle({ ops }) {
    const stored: string[] = [];
    return ops.map(([op, w]): boolean | null => {
      if (op === 'add') {
        stored.push(w);
        return null;
      }
      const re = new RegExp(`^${w}$`);
      return stored.some((x) => re.test(x));
    });
  },
  format: (o) => JSON.stringify(o),
  pic: triePic,
  brute: {
    name: 'A plain list of words, scanned for every search',
    idea: 'Keep every added word in a list. A search walks the list and compares the pattern with each word of the same length, letter by letter, where a dot accepts any letter. Adding is instant, but every search may compare against all stored words.',
    watch: ['words', 'out', 'k', 'p', 't', 'j', 'ok'],
    pic: listPic,
    listing: `function solve({ ops }) {
  const words = [];
  const out = [];
  let k = 0;
  let p = '';
  let t = 0;
  let j = 0;
  let ok = false;
  for (k = 0; k < ops.length; k++) {
    p = ops[k][1];
    if (ops[k][0] === 'add') {
      words.push(p);
      out.push(null);
    } else {
      ok = false;
      for (t = 0; t < words.length && !ok; t++) {
        ok = words[t].length === p.length;
        for (j = 0; j < p.length && ok; j++) {
          ok = p[j] === '.' || p[j] === words[t][j];
        }
      }
      out.push(ok);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the store as an empty list of words.', 'Every added word is kept exactly as given.', 'A plain array; add appends to it.', 'Grouping words by length would skip some comparisons.', 'The simplest possible word store.'),
      N(3, 'Starts the list of results.', 'Every call adds one entry, null for add.', 'A plain array returned at the end.', 'Printing results as they come would lose the one-answer format.', 'Collecting one result per call in a design problem.'),
      N(4, 'Declares the operation index k.', 'k is watched on every step, so it is declared once at the top.', 'let k = 0, reused by the for loop.', 'A for-header declaration hides it from the trace between passes.', 'Loop counters shown in a trace.'),
      N(5, 'Declares p, the word or pattern of the current call.', 'Both operations take one string.', "let p = '' until the first call is read.", 'Reading ops[k][1] everywhere would be harder to follow.', 'Naming a command argument.'),
      N(6, 'Declares t, the index of the stored word being compared.', 't is watched, so it is declared once at the top.', 'let t = 0, reused by the scan loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(7, 'Declares j, the letter position being compared.', 'j is watched, so it is declared once at the top.', 'let j = 0, reused by the letter loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(8, 'Declares ok, whether the current word still fits the pattern.', 'It carries the comparison result between letters and stops both loops.', 'let ok = false until a search sets it.', 'A helper function returning true or false would hide the steps.', 'A running match flag.'),
      N(9, 'Runs the calls one by one, in order.', 'Each search sees exactly the words added before it.', 'k runs over every operation.', 'Nothing else keeps the calls in order.', 'Replaying a sequence of calls on one object.'),
      N(10, 'Reads the word or pattern of this call.', 'Both branches below use it.', 'The second entry of the pair, p = ops[k][1].', 'Destructuring [op, p] = ops[k] would read both at once.', 'Reading a command argument.'),
      N(11, 'Checks whether this call is an add.', 'Adding and searching do different work.', "Compares the operation name with 'add'.", 'A switch would also dispatch, but the listing rules allow only if/else.', 'Dispatching on a command name.'),
      N(12, 'Stores the word in the list.', 'Later searches must be able to find it.', 'words.push(p) appends it.', 'Keeping the list sorted would not help with dots.', 'Appending to a store.'),
      N(13, 'Records null as the result of add.', 'add returns nothing, and the output keeps one entry per call.', 'out.push(null) adds a placeholder.', 'Skipping it would misalign results and calls.', 'Void results in a design problem.'),
      N(15, 'Starts the search as "no match yet".', 'The previous search’s answer must not carry over.', 'ok = false before any word is compared.', 'Nothing else resets it.', 'Per-query resets.'),
      N(16, 'Walks the stored words until one matches.', 'Any one matching word makes the answer true.', 't runs over the words while ok is false.', 'Scanning on after a match would only repeat the same answer.', 'Linear search with early exit.'),
      N(17, 'Checks that the word has the pattern’s length.', 'A dot stands for exactly one letter, so lengths must be equal.', 'ok becomes the result of comparing lengths.', 'Skipping this check would let "ba" match the pattern "b.d".', 'Cheap rejection before a letter-by-letter test.'),
      N(18, 'Compares letter by letter while the word still fits.', 'A single mismatch rules the word out.', 'j runs over the pattern while ok stays true.', 'A regular expression would do this in one call, hiding the work.', 'Character-by-character matching.'),
      N(19, 'Checks this position: a dot fits any letter, otherwise the letters must be equal.', 'This is the whole rule for matching a pattern.', 'ok becomes the result of the comparison.', 'Treating the dot as a real letter would miss matches.', 'Wildcard matching of one position.'),
      N(22, 'Records whether any stored word matched.', 'search returns true or false.', 'out.push(ok) appends the result.', 'Nothing simpler records it.', 'Collecting query results.'),
      N(25, 'Returns every result in call order.', 'The caller expects one entry per call.', 'out holds nulls and true/false values.', 'Returning only the search results would lose which call produced them.', 'The end of a replayed call sequence.'),
    ],
    complexity: { time: 'O(q·W·L)', space: 'O(W·L)', reason: 'Each of q searches may compare the pattern with all W stored words, up to L letters each; an add is O(1). The list holds every letter of every word.' },
  },
  optimal: {
    name: 'Trie, branching into every child at a dot',
    idea: 'Store the words in a trie. Adding walks or creates one node per letter and marks the last node as a word end. Searching follows the trie letter by letter; at a dot it tries every child of the current node, and succeeds if any branch reaches a word end exactly when the pattern runs out.',
    watch: ['k', 'out', 'dict.kids', 'dict.end', 'this.kids', 'this.end', 'word', 'node', 'i'],
    listing: `function solve({ ops }) {
  const dict = new WordDictionary();
  const out = [];
  let k = 0;
  for (k = 0; k < ops.length; k++) {
    if (ops[k][0] === 'add') {
      dict.addWord(ops[k][1]);
      out.push(null);
    } else {
      out.push(dict.search(ops[k][1]));
    }
  }
  return out;
}
class WordDictionary {
  constructor() {
    this.kids = [{}];
    this.end = [false];
  }
  addWord(word) {
    let node = 0;
    let i = 0;
    for (i = 0; i < word.length; i++) {
      if (this.kids[node][word[i]] === undefined) {
        this.kids[node][word[i]] = this.kids.length;
        this.kids.push({});
        this.end.push(false);
      }
      node = this.kids[node][word[i]];
    }
    this.end[node] = true;
  }
  search(word) {
    return this.match(0, word, 0);
  }
  match(node, word, i) {
    if (i === word.length) {
      return this.end[node];
    }
    if (word[i] !== '.') {
      return this.kids[node][word[i]] !== undefined && this.match(this.kids[node][word[i]], word, i + 1);
    }
    return Object.values(this.kids[node]).some((child) => this.match(child, word, i + 1));
  }
}`,
    notes: [
      header,
      N(2, 'Creates the word store.', 'Every call below goes to this one object, as a caller of the design would.', 'new WordDictionary() runs the constructor, which makes an empty trie.', 'Plain arrays in solve would work but hide the design shape.', 'Driving a designed class from a call list.'),
      N(3, 'Starts the list of results.', 'Every call adds one entry, null for addWord.', 'A plain array returned at the end.', 'Printing results as they come would lose the one-answer format.', 'Collecting one result per call in a design problem.'),
      N(4, 'Declares the call index k.', 'k is watched on every step, so it is declared once at the top.', 'let k = 0, reused by the for loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(5, 'Runs the calls one by one, in order.', 'Each search sees exactly the words added before it.', 'k runs over every operation.', 'Nothing else keeps the calls in order.', 'Replaying a sequence of calls on one object.'),
      N(6, 'Checks whether this call is an add.', 'Adding and searching call different methods.', "Compares the operation name with 'add'.", 'A switch would also dispatch, but the listing rules allow only if/else.', 'Dispatching on a command name.'),
      N(7, 'Adds the word to the trie.', 'Later searches must be able to find it.', 'Calls addWord with the word.', 'Nothing simpler stores it.', 'Calling a mutating method of a design.'),
      N(8, 'Records null as the result of addWord.', 'addWord returns nothing, and the output keeps one entry per call.', 'out.push(null) adds a placeholder.', 'Skipping it would misalign results and calls.', 'Void results in a design problem.'),
      N(10, 'Runs a search and records its true/false answer.', 'search is the only other operation.', 'Calls search with the pattern and appends the result.', 'Storing the result in a variable first would add a line.', 'Calling a query method of a design.'),
      N(13, 'Returns every result in call order.', 'The caller expects one entry per call.', 'out holds nulls and true/false values.', 'Returning only search results would lose which call produced them.', 'The end of a replayed call sequence.'),
      N(15, 'Declares the WordDictionary class.', 'The problem asks for an object with addWord and search.', 'Its fields are made in the constructor; its methods follow.', 'Closures over arrays would also work, but a class matches the task.', 'Design problems with a fixed method interface.'),
      N(16, 'Defines the constructor, which makes an empty trie.', 'A new store must hold no words.', 'Runs once, when new WordDictionary() is called.', 'Lazily creating the root on first add would complicate search.', 'Initialising the fields of a class.'),
      N(17, 'Creates the child links, with node 0 as the root.', 'kids[n] maps a letter to the child node number of node n.', 'An array of plain objects; nodes are numbered by position.', 'Node objects with pointers also work; numbered nodes are easier to draw.', 'Array-backed tries.'),
      N(18, 'Creates the word-end flags, false for the root.', 'A node is a word end only if some added word stops there.', 'end[n] is true when a word ends at node n.', 'A count instead of a flag would also allow repeated words to be counted.', 'Marking where keys end in a trie.'),
      N(20, 'Defines addWord, which stores one word.', 'Each letter becomes, or reuses, one trie node.', 'Walks from the root, creating missing children.', 'A recursive insert would add one call per letter.', 'Inserting a key into a trie.'),
      N(21, 'Starts at the root.', 'Every word’s path starts at the root.', 'let node = 0, the root node number.', 'Nothing else marks the start.', 'Cursor variables for walking a tree.'),
      N(22, 'Declares the letter index i.', 'i is watched, so it is declared before the loop.', 'let i = 0, reused by the for loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(23, 'Follows the word letter by letter.', 'Each letter is one level deeper in the trie.', 'i runs over every index of word.', 'Nothing simpler walks the word.', 'Walking a word through a trie.'),
      N(24, 'Checks whether this letter has a child node yet.', 'A missing child must be created before it can be followed.', 'Looks up the letter in the node’s link object.', "The 'in' operator gives the same test.", 'Lazy creation of trie nodes.'),
      N(25, 'Links the letter to a new node number.', 'The new node will be the next slot of kids.', 'this.kids.length is the number the next node receives.', 'A separate counter would hand out the same numbers.', 'Allocating a node in an array-backed tree.'),
      N(26, 'Adds the new node’s empty link object.', 'Its number must now exist as a slot.', 'this.kids.push({}) creates it.', 'Nothing simpler creates it.', 'Allocating a node in an array-backed tree.'),
      N(27, 'Gives the new node a false end flag.', 'end must stay the same length as kids.', 'this.end.push(false) keeps the arrays parallel.', 'A set of end nodes would not need this, but costs lookups.', 'Keeping parallel arrays in step.'),
      N(29, 'Moves down to the child for this letter.', 'The rest of the word continues from there.', 'node = this.kids[node][word[i]].', 'Nothing simpler moves the cursor.', 'Descending a trie.'),
      N(31, 'Marks the last node as a word end.', 'A search must stop exactly here to match this word.', 'this.end[node] = true.', 'Without the flag, every prefix of a word would look like a word.', 'Marking word ends in a trie.'),
      N(33, 'Defines search, the public query.', 'Callers ask with just the pattern.', 'It starts the recursive match at the root and letter 0.', 'Exposing match directly would leak the node numbers.', 'A thin public wrapper around a recursive helper.'),
      N(34, 'Starts matching at the root with the first character.', 'Every match begins at the root.', 'Returns whatever match reports.', 'An explicit stack of (node, index) pairs would avoid recursion.', 'Launching a recursive trie search.'),
      N(36, 'Defines match: can the pattern from position i be matched starting at trie node node?', 'A dot needs to branch, which recursion handles naturally.', 'Each call handles one character and recurses on the next.', 'A breadth-first set of current nodes per character also works.', 'Recursive search with wildcards in a trie.'),
      N(37, 'Checks whether the whole pattern has been matched.', 'At the end, the node must be a word end, not just a prefix.', 'i equal to the pattern length means nothing is left.', 'Returning true here would let "ba" match a stored "bad".', 'The base case of a trie match.'),
      N(38, 'Returns whether a word ends at this node.', 'Only a full word counts as a match.', 'this.end[node] is true or false.', 'Nothing simpler answers it.', 'Ending a trie match.'),
      N(40, 'Checks whether the character is a plain letter.', 'A letter has only one place to go; a dot has many.', "Compares the character with '.'.", 'Handling the dot first would read the same.', 'Splitting the exact case from the wildcard case.'),
      N(41, 'Follows the one child for this letter, if it exists.', 'With no such child, no stored word fits.', '&& stops at a missing child; otherwise the match continues one level down.', 'Two lines (check, then recurse) would show the same steps.', 'Exact descent in a trie.'),
      N(43, 'At a dot, tries every child and succeeds if any branch does.', 'The dot may stand for any letter present in the trie here.', 'some stops at the first branch that returns true; an empty node returns false.', 'Trying all 26 letters would waste calls on missing children.', 'Wildcard branching in a trie search.'),
    ],
    complexity: { time: 'O(L) per add, O(26^d·L) per search', space: 'O(T)', reason: 'addWord walks L letters. A search without dots walks L nodes; each of at most d dots (d ≤ 2 here) can branch into up to 26 children. The trie has at most T nodes, one per stored letter.' },
  },
  teaching: {
    statement: 'Build a word store with two calls. addWord(word) stores a word. search(pattern) answers whether some stored word matches the pattern, where the pattern has the same length as the word and every "." stands for any single letter. Run a list of calls and return each result (null for addWord).',
    inputFormat: 'ops: one call per line, "add word" or "search pattern". Words are lowercase letters; patterns are lowercase letters and dots.',
    outputFormat: 'A list with one entry per call: null for add, true or false for search.',
    intuition: 'Words that share a beginning share a path in a trie, so a search follows one path. A dot cannot choose a path, so it tries every child of the current node; with only a couple of dots this branching stays small.',
    bruteForce: 'Keep a list and compare each search pattern with every stored word of the same length: O(W·L) per search.',
    optimal: 'A trie with end flags; follow letters directly and branch into every child at a dot: O(L) per add and O(26^d·L) per search with d dots.',
    edgeCases: [
      'A search before any word is added → false.',
      'A pattern that is a prefix of a stored word ("ba" when "bad" is stored) → false.',
      'A pattern made only of dots matches any stored word of that length.',
      'One-letter words and one-character patterns.',
    ],
    mistakes: [
      'Returning true when the pattern ends at a node that is not a word end.',
      'Treating "." as a literal letter.',
      'Letting a dot match zero or several letters instead of exactly one.',
    ],
    hints: [
      'With no dots, this is ordinary trie lookup. What changes at a dot?',
      'When the pattern runs out, what must be true of the node you are on?',
    ],
    interview: 'Confirm what "." means (exactly one letter) and the dot limit. Start from the list scan, then the trie; discuss that the cost of a search grows with the number of dots, and that grouping words by length is a cheap improvement for the list version.',
  },
  examples: [
    { name: 'Letters, dots and a prefix', raw: { ops: 'add bad\nadd dad\nadd mad\nsearch pad\nsearch bad\nsearch .ad\nsearch b..\nsearch ..' }, why: 'pad has no p-branch, .ad and b.. branch at dots, and .. reaches nodes that are prefixes, not word ends.' },
    { name: 'Search before any add', raw: { ops: 'search ..\nadd ab\nsearch .b\nsearch a.' }, why: 'The empty store answers false; after adding ab both one-dot patterns match.' },
    { name: 'One-letter word', raw: { ops: 'add a\nsearch .\nsearch a\nsearch b' }, why: 'The smallest words: a single dot matches the single stored letter; b has no branch.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_OPS);
    const added: string[] = [];
    const lines: string[] = [];
    for (let k = 0; k < n; k++) {
      if (rand() < 0.45 || (added.length === 0 && rand() < 0.7)) {
        const w = randWord(rand, randInt(rand, 1, 3), 'abc');
        added.push(w);
        lines.push(`add ${w}`);
      } else {
        const base = added.length > 0 && rand() < 0.6 ? (added[randInt(rand, 0, added.length - 1)] ?? 'a') : randWord(rand, randInt(rand, 1, 3), 'abc');
        const chars = base.split('');
        const dots = randInt(rand, 0, Math.min(2, chars.length));
        for (let d = 0; d < dots; d++) chars[randInt(rand, 0, chars.length - 1)] = '.';
        lines.push(`search ${chars.join('')}`);
      }
    }
    return { ops: lines.join('\n') };
  },
});
