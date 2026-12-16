import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord } from '../../basics/kit.js';
import { N, S, gfg, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX = 8;

const header = solveNote(
  'returns how many different non-empty substrings s has, each counted once however often it occurs',
  's',
  'A plain function is enough: one string in, one count out.',
  'Measuring how varied a text is, or sizing an index of all its pieces.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The substrings collected so far, with the current one highlighted (brute and better). */
function storePic(v: Vars): Viz {
  const raw = v['list'] ?? v['seen'];
  const items = raw instanceof Set ? [...(raw as Set<string>)] : Array.isArray(raw) ? (raw as string[]) : [];
  const sub = typeof v['sub'] === 'string' && v['sub'] !== '' ? v['sub'] : null;
  return {
    kind: 'hash',
    values: [],
    marks: {},
    highlight: [],
    table: items.map((x, k) => ({ key: S(k + 1), value: x })),
    hot: sub,
    found: sub === null ? null : items.includes(sub),
  };
}

/** The suffix trie built so far; every node except the root is one distinct substring. */
function triePic(v: Vars, input: In): Viz {
  const kids = Array.isArray(v['kids']) ? (v['kids'] as Array<Record<string, number>>) : [{}];
  const nodes: { id: number; ch: string; parent: number | null; end: number; prefix: number }[] = [{ id: 0, ch: '', parent: null, end: 0, prefix: 0 }];
  const parent: number[] = [-1];
  kids.forEach((links, id) => {
    for (const [ch, child] of Object.entries(links)) {
      parent[child] = id;
      nodes.push({ id: child, ch, parent: id, end: 1, prefix: 0 });
    }
  });
  nodes.sort((a, b) => a.id - b.id);
  const path: number[] = [];
  let at = num(v['node']);
  while (at !== null && at >= 0 && path.length <= nodes.length) {
    path.unshift(at);
    at = at === 0 ? null : (parent[at] ?? null);
  }
  const i = num(v['i']);
  const j = num(v['j']);
  const word = i !== null && i < input.s.length ? input.s.slice(i) : '';
  const answers = typeof v['count'] === 'number' ? [`${S(v['count'])} distinct so far`] : [];
  return { kind: 'trie', nodes, path, word, at: i !== null && j !== null && j - i < word.length && j >= i ? j - i : null, answers };
}

export const countDistinctNonEmptySubstrings = problem<In, number>({
  id: 'count-distinct-non-empty-substrings',
  title: 'Distinct Substrings',
  source: restCredit(563, 'Distinct Substrings', [
    tufPage('distinct-substrings', 'Distinct Substrings'),
    gfg('distinct-substrings2516', 'Distinct Substrings (not checked whether it counts the empty substring)', 'related'),
    page('CSES Problem Set: "Distinct Substrings" (same count of non-empty substrings, much longer strings)', 'https://cses.fi/problemset/task/2105', 'related'),
  ]),
  family: 'trie',
  catalogueIds: ['t0563'],
  fields: [{ name: 's', label: 'Text s', hint: `Lowercase letters a–z, 1 to ${S(MAX)} of them.` }],
  limits: `1–${S(MAX)} lowercase letters. (The original allows 1,000; Odyssey keeps it short because the suffix trie has up to n(n+1)/2 nodes to draw.) The empty substring is not counted.`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX);
    return s.ok ? { ok: true, input: { s: s.input } } : s;
  },
  oracle({ s }) {
    const suffixes = Array.from({ length: s.length }, (_, k) => s.slice(k)).sort();
    let shared = 0;
    for (let k = 1; k < suffixes.length; k++) {
      const a = suffixes[k - 1] ?? '';
      const b = suffixes[k] ?? '';
      let l = 0;
      while (l < a.length && l < b.length && a[l] === b[l]) l++;
      shared += l;
    }
    return (s.length * (s.length + 1)) / 2 - shared;
  },
  format: (o) => S(o),
  pic: triePic,
  brute: {
    name: 'List every substring, skipping ones already listed',
    idea: 'Cut out every substring s[i..j] and look it up in a plain list of the ones kept so far; add it only if it is not there. The answer is the list length. The lookup scans the whole list each time, so the work grows very fast with n.',
    watch: ['i', 'j', 'sub', 'list'],
    pic: storePic,
    listing: `function solve({ s }) {
  const list = [];
  let i = 0;
  let j = 0;
  let sub = '';
  for (i = 0; i < s.length; i++) {
    for (j = i + 1; j <= s.length; j++) {
      sub = s.slice(i, j);
      if (!list.includes(sub)) {
        list.push(sub);
      }
    }
  }
  return list.length;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of the distinct substrings found.', 'Each different substring is kept once; its length is the answer.', 'A plain array, searched from the front on every lookup.', 'A Set makes each lookup fast; that is the next approach.', 'Collecting unique items the naive way.'),
      N(3, 'Declares the start index i before the loops.', 'i is watched on every step.', 'let i = 0, reused by the outer loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(4, 'Declares the end index j before the loops.', 'j is watched on every step.', 'let j = 0, reused by the inner loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(5, 'Declares sub, the substring being considered.', 'It is looked up and maybe stored.', "let sub = '' until the first cut.", 'Slicing twice (once to test, once to store) would repeat work.', 'Naming a candidate before judging it.'),
      N(6, 'Picks every start position.', 'A substring may begin at any letter.', 'i runs from 0 to the last letter.', 'Nothing smaller covers every start.', 'Enumerating all substrings.'),
      N(7, 'Picks every end after the start.', 'Each (start, end) pair is one non-empty substring.', 'j runs from i + 1 to s.length; the end is exclusive.', 'Starting j at i would include the empty substring, which is not counted.', 'Enumerating all substrings.'),
      N(8, 'Cuts out the substring from i up to j.', 'It is the candidate to look up.', 's.slice(i, j) copies those letters.', 'Comparing in place without copying is possible but awkward.', 'Taking a substring.'),
      N(9, 'Checks whether this substring is new.', 'Repeats must be counted once only.', 'includes scans the whole list comparing strings.', 'A Set lookup does the same in about constant time per check.', 'Deduplication by search.'),
      N(10, 'Adds the new substring to the list.', 'It has not been seen before.', 'list.push(sub) appends it.', 'Nothing simpler stores it.', 'Collecting unique items.'),
      N(14, 'Returns how many distinct substrings were kept.', 'Each different non-empty substring is in the list exactly once.', 'list.length, read once at the end.', 'Counting as they are added gives the same number.', 'Counting a deduplicated collection.'),
    ],
    complexity: { time: 'O(n^4)', space: 'O(n^3)', reason: 'There are n(n+1)/2 substrings; each lookup compares against up to n same-length entries at O(n) each, and the list stores up to n² strings of up to n letters.' },
  },
  better: {
    name: 'Put every substring in a Set',
    idea: 'Cut out every substring and add it to a Set, which ignores repeats by itself and checks membership by hashing instead of scanning. The Set’s size is the answer. Each substring still costs O(n) to cut out and hash.',
    watch: ['i', 'j', 'sub', 'seen'],
    pic: storePic,
    listing: `function solve({ s }) {
  const seen = new Set();
  let i = 0;
  let j = 0;
  let sub = '';
  for (i = 0; i < s.length; i++) {
    for (j = i + 1; j <= s.length; j++) {
      sub = s.slice(i, j);
      seen.add(sub);
    }
  }
  return seen.size;
}`,
    notes: [
      header,
      N(2, 'Starts an empty Set of substrings.', 'A Set keeps one copy of each value, so repeats are dropped automatically.', 'new Set() hashes each string it is given.', 'A plain list needs a full scan per lookup.', 'Deduplication with a hash set.'),
      N(3, 'Declares the start index i before the loops.', 'i is watched on every step.', 'let i = 0, reused by the outer loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(4, 'Declares the end index j before the loops.', 'j is watched on every step.', 'let j = 0, reused by the inner loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(5, 'Declares sub, the substring being added.', 'Naming it lets the trace show it.', "let sub = '' until the first cut.", 'Passing the slice straight to add works the same.', 'Naming a value for the trace.'),
      N(6, 'Picks every start position.', 'A substring may begin at any letter.', 'i runs from 0 to the last letter.', 'Nothing smaller covers every start.', 'Enumerating all substrings.'),
      N(7, 'Picks every end after the start.', 'Each (start, end) pair is one non-empty substring.', 'j runs from i + 1 to s.length; the end is exclusive.', 'Starting j at i would add the empty string as well.', 'Enumerating all substrings.'),
      N(8, 'Cuts out the substring from i up to j.', 'It is the value added to the Set.', 's.slice(i, j) copies those letters.', 'Rolling hashes avoid the copy, with collision risk.', 'Taking a substring.'),
      N(9, 'Adds the substring to the Set.', 'A repeat is ignored, a new one is kept.', 'seen.add hashes the string and stores it if absent.', 'Checking has() first is unnecessary: add already ignores repeats.', 'Deduplication with a hash set.'),
      N(12, 'Returns how many distinct substrings the Set holds.', 'Each different non-empty substring is in it once.', 'seen.size, read once at the end.', 'Counting new ones while adding gives the same number.', 'Counting a deduplicated collection.'),
    ],
    complexity: { time: 'O(n^3)', space: 'O(n^3)', reason: 'n(n+1)/2 substrings are each copied and hashed in O(n); the Set stores up to n² strings of up to n letters.' },
  },
  optimal: {
    name: 'Insert every suffix into a trie and count the new nodes',
    idea: 'Every substring is a prefix of some suffix. Insert all suffixes into one trie: each trie node (other than the root) then stands for exactly one distinct substring, because equal substrings follow the same path. So count the nodes as they are created. No substring is ever copied.',
    watch: ['i', 'j', 'node', 'count', 'kids'],
    listing: `function solve({ s }) {
  const kids = [{}];
  let count = 0;
  let i = 0;
  let j = 0;
  let node = 0;
  for (i = 0; i < s.length; i++) {
    node = 0;
    for (j = i; j < s.length; j++) {
      if (kids[node][s[j]] === undefined) {
        kids[node][s[j]] = kids.length;
        kids.push({});
        count++;
      }
      node = kids[node][s[j]];
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates the trie\u2019s child links, with one empty root.', 'kids[n] maps a letter to the child of node n; node 0 is the root and stands for the empty string.', 'An array of plain objects; each new node is a new {}.', 'Node objects with pointers work too; flat arrays are easy to draw.', 'Array-based tries.'),
      N(3, 'Starts the count of distinct substrings at zero.', 'The root is the empty substring, which is not counted.', 'count = 0; each new node adds one.', 'Counting kids.length - 1 at the end gives the same number.', 'Counting nodes as they are created.'),
      N(4, 'Declares the suffix start i before the loops.', 'i is watched on every step.', 'let i = 0, reused by the outer loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(5, 'Declares the letter index j before the loops.', 'j is watched on every step.', 'let j = 0, reused by the inner loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(6, 'Declares node, the current trie node.', 'The walk moves it down one letter at a time.', 'let node = 0, the root.', 'Nothing simpler tracks the walk.', 'Trie walks from the root downward.'),
      N(7, 'Takes every suffix of s in turn.', 'Every substring is a prefix of the suffix that starts where it starts.', 'i runs from 0 to the last letter.', 'Inserting all n² substrings separately would repeat shared work.', 'Suffix tries built suffix by suffix.'),
      N(8, 'Starts this suffix at the root.', 'Every suffix is inserted from the root.', 'node goes back to 0.', 'Nothing simpler names the root.', 'Trie insertion from the root.'),
      N(9, 'Walks the suffix letter by letter.', 'Each step down is one more letter of the substring s[i..j].', 'j runs from i to the end of s.', 'Nothing smaller covers the suffix.', 'Inserting a string into a trie.'),
      N(10, 'Checks whether s[i..j] has a node yet.', 'A missing child means this substring was never seen before.', 'Looks up s[j] in the current node\u2019s links.', 'The in operator tests the same thing.', 'Detecting a new path in a trie.'),
      N(11, 'Links the letter to a new node number.', 'The new node will be the next array slot.', 'kids.length is the index the push below creates.', 'A separate counter would also work.', 'Allocating ids in an array-based trie.'),
      N(12, 'Adds the new node\u2019s empty links.', 'It has no children yet.', 'kids.push({}) adds an empty link table.', 'Nothing simpler creates it.', 'Growing an array-based trie.'),
      N(13, 'Counts s[i..j] as a new distinct substring.', 'Its node did not exist, so no earlier suffix contained it at its start.', 'count grows by one.', 'Nothing simpler records it.', 'Counting distinct items by first appearance.'),
      N(15, 'Moves down to the node for s[i..j].', 'The next letter extends this substring.', 'node takes the child\u2019s number.', 'Nothing simpler moves down.', 'Trie walks from the root downward.'),
      N(18, 'Returns the number of distinct non-empty substrings.', 'Each created node is one distinct substring; the root (empty) was never counted.', 'count is a plain number.', 'Returning kids.length would include the empty substring.', 'Counting with a suffix trie.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n^2)', reason: 'Each of the n suffixes is walked letter by letter, n(n+1)/2 steps in all with constant work per step; the trie can have up to n(n+1)/2 nodes. (A suffix automaton or suffix array does it in about O(n).)' },
  },
  teaching: {
    statement: 'Given a string s, count its different non-empty substrings. A substring is a run of consecutive letters of s; a substring that occurs several times counts once. The empty substring is not counted.',
    inputFormat: 's: one string of lowercase letters a–z.',
    outputFormat: 'One whole number: how many different non-empty substrings s has.',
    intuition: 'Every substring is the beginning of some suffix. Put all suffixes in a trie and equal substrings share one path, so the nodes of the trie (minus the root) are exactly the distinct substrings.',
    bruteForce: 'Cut out every substring and keep the ones not seen before in a list (O(n^4)), or in a Set (O(n^3)).',
    optimal: 'Insert every suffix into a trie and count each node as it is created: O(n²) time and nodes.',
    edgeCases: ['A one-letter s has exactly one distinct substring.', 'All letters the same ("aaaa") → only n distinct substrings, one per length.', 'All letters different → every one of the n(n+1)/2 substrings is distinct.', 'The empty substring is not counted (some versions of this problem do count it, adding 1).'],
    mistakes: ['Counting the empty substring (or the trie root) when the question asks for non-empty ones.', 'Counting occurrences instead of distinct substrings.', 'Using j <= s.length with slice but starting at j = i, which adds the empty string.'],
    hints: ['Every substring starts somewhere: of which suffix is it a beginning?', 'If all suffixes go into one trie, what does one trie node stand for?'],
    interview: 'Clarify whether the empty substring counts. Start with the Set of substrings, then the suffix trie (O(n²)). For long strings mention the suffix array with LCP (n(n+1)/2 minus the sum of LCPs) or a suffix automaton, both about O(n log n) or O(n).',
  },
  examples: [
    { name: 'Some repeats', raw: { s: 'mama' }, why: '"m", "a" and "ma" appear twice but count once: 10 substrings in all, 7 distinct.' },
    { name: 'One letter', raw: { s: 'z' }, why: 'The smallest input: one substring, "z".' },
    { name: 'All the same letter', raw: { s: 'ooooo' }, why: 'Only one distinct substring per length: 5.' },
    { name: 'Almost all different', raw: { s: 'river' }, why: 'Only "r" repeats; the walk creates a node for every other substring.' },
  ],
  generate(rand) {
    return { s: randWord(rand, randInt(rand, 1, MAX), rand() < 0.5 ? 'ab' : 'abcd') };
  },
});
