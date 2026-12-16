import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly sentence1: string[];
  readonly sentence2: string[];
  readonly similarPairs: [string, string][];
}

const MAX_WORDS = 6;
const MAX_LEN = 10;
const MAX_PAIRS = 8;
const WORD = /^[A-Za-z]+$/;

const header = solveNote(
  'returns true when the two sentences match word by word, where similarity passes along chains of listed pairs',
  'sentence1, sentence2 and similarPairs',
  'A plain function keeps the whole check visible; nothing needs to persist between calls.',
  'Matching phrasings through a synonym list where synonyms of synonyms also count.',
);

function sentence(raw: string | undefined, field: string): Parsed<string[]> {
  const parts = (raw ?? '').split(/[\s,]+/).filter((p) => p.length > 0);
  if (parts.length === 0) return err(field, 'Enter at least one word, separated by spaces.');
  if (parts.length > MAX_WORDS) return err(field, `${S(parts.length)} words is over the limit of ${S(MAX_WORDS)}.`);
  for (const p of parts) {
    if (!WORD.test(p)) return err(field, `"${p}" must be made of English letters only.`);
    if (p.length > MAX_LEN) return err(field, `"${p}" is longer than ${S(MAX_LEN)} letters.`);
  }
  return { ok: true, input: parts };
}

function pairList(raw: string | undefined, field: string): Parsed<[string, string][]> {
  const parts = (raw ?? '').split(',').map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length > MAX_PAIRS) return err(field, `${S(parts.length)} pairs is over the limit of ${S(MAX_PAIRS)}.`);
  const out: [string, string][] = [];
  const keys = new Set<string>();
  for (const p of parts) {
    const ws = p.split(':').map((w) => w.trim());
    if (ws.length !== 2) return err(field, `"${p}" should be two words joined by a colon, like big:large.`);
    const [x, y] = ws as [string, string];
    for (const w of [x, y]) {
      if (!WORD.test(w)) return err(field, `"${w}" in pair "${p}" must be made of English letters only.`);
      if (w.length > MAX_LEN) return err(field, `"${w}" in pair "${p}" is longer than ${S(MAX_LEN)} letters.`);
    }
    if (keys.has(`${x}:${y}`)) return err(field, `The pair "${p}" is listed twice; every pair must be different.`);
    keys.add(`${x}:${y}`);
    out.push([x, y]);
  }
  return { ok: true, input: out };
}

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  if (typeof v['i'] === 'number') {
    const width = Math.max(input.sentence1.length, input.sentence2.length);
    const i = v['i'] < width ? v['i'] : null;
    const cells = [input.sentence1, input.sentence2].map((row) => Array.from({ length: width }, (_, j) => row[j] ?? ''));
    const tones = cells.map((row) => row.map((_, j) => (i === null ? ('done' as const) : j === i ? ('on' as const) : j < i ? ('done' as const) : ('plain' as const))));
    return gridViz(cells, { tones, rowLabels: ['sentence1', 'sentence2'], current: i === null ? null : ([0, i] as const), depsLabel: 'words compared at the same position' });
  }
  const map = v['parent'] instanceof Map ? (v['parent'] as Map<string, string>) : v['adj'] instanceof Map ? (v['adj'] as Map<string, string[]>) : new Map<string, string | string[]>();
  const table = [...map].map(([k, x]) => ({ key: k, value: Array.isArray(x) ? x.join(', ') : `parent ${x}` }));
  const hot = typeof v['rx'] === 'string' && v['rx'] !== '' ? v['rx'] : typeof v['x'] === 'string' && v['x'] !== '' ? v['x'] : null;
  return { kind: 'hash', values: table.map((e) => e.key.length), marks: {}, highlight: [], table, hot, found: hot === null ? null : map.has(hot) };
}

export const sentenceSimilarityII = problem<In, boolean>({
  id: 'sentence-similarity-ii',
  title: 'Sentence Similarity II',
  source: restCredit(471, 'Sentence Similarity II', [
    tufPage('sentence-similarity-ii', 'Sentence Similarity II'),
    doocs(737, 'Sentence Similarity II'),
    leetcode('sentence-similarity-ii', 737, 'Sentence Similarity II'),
  ]),
  family: 'dsu',
  catalogueIds: ['t0471'],
  fields: [
    { name: 'sentence1', label: 'Sentence 1', hint: `Words of English letters separated by spaces. 1 to ${S(MAX_WORDS)} words, each up to ${S(MAX_LEN)} letters.` },
    { name: 'sentence2', label: 'Sentence 2', hint: `Words of English letters separated by spaces. 1 to ${S(MAX_WORDS)} words, each up to ${S(MAX_LEN)} letters.` },
    { name: 'similarPairs', label: 'Similar pairs', hint: `Pairs like big:large separated by commas. Up to ${S(MAX_PAIRS)}; may be empty. Case matters.` },
  ],
  limits: `1–${S(MAX_WORDS)} words per sentence, words of 1–${S(MAX_LEN)} English letters, 0–${S(MAX_PAIRS)} similar pairs. (The original allows 1000 words, 20 letters per word and 2000 pairs; this size keeps every step visible.)`,
  parse(raw): Parsed<In> {
    const a = sentence(raw['sentence1'], 'sentence1');
    if (!a.ok) return a;
    const b = sentence(raw['sentence2'], 'sentence2');
    if (!b.ok) return b;
    const p = pairList(raw['similarPairs'], 'similarPairs');
    if (!p.ok) return p;
    return { ok: true, input: { sentence1: a.input, sentence2: b.input, similarPairs: p.input } };
  },
  oracle({ sentence1, sentence2, similarPairs }) {
    if (sentence1.length !== sentence2.length) return false;
    const label = new Map<string, string>();
    for (const w of [...sentence1, ...sentence2, ...similarPairs.flat()]) label.set(w, w);
    let moved = true;
    while (moved) {
      moved = false;
      for (const [x, y] of similarPairs) {
        const lx = label.get(x) ?? x;
        const ly = label.get(y) ?? y;
        if (lx === ly) continue;
        const low = lx < ly ? lx : ly;
        label.set(x, low);
        label.set(y, low);
        moved = true;
      }
    }
    return sentence1.every((w, k) => label.get(w) === label.get(sentence2[k] ?? ''));
  },
  format: (o) => (o ? 'true' : 'false'),
  pic,
  brute: {
    name: 'Search the synonym graph for every position',
    idea: 'Build a graph with an edge for each similar pair. For each position, run a breadth-first search from the word in sentence 1 and see whether it reaches the word in sentence 2. Correct, but the same groups are searched again and again.',
    watch: ['adj', 'x', 'y', 'i', 'seen', 'queue', 'w'],
    listing: `function solve({ sentence1, sentence2, similarPairs }) {
  if (sentence1.length !== sentence2.length) {
    return false;
  }
  const adj = new Map();
  let x = '';
  let y = '';
  for ([x, y] of similarPairs) {
    if (!adj.has(x)) {
      adj.set(x, []);
    }
    if (!adj.has(y)) {
      adj.set(y, []);
    }
    adj.get(x).push(y);
    adj.get(y).push(x);
  }
  let seen = new Set();
  let queue = [];
  let w = '';
  let i = 0;
  for (i = 0; i < sentence1.length; i++) {
    seen = new Set([sentence1[i]]);
    queue = [sentence1[i]];
    while (queue.length > 0 && !seen.has(sentence2[i])) {
      w = queue.shift();
      for (y of adj.get(w) ?? []) {
        if (!seen.has(y)) {
          seen.add(y);
          queue.push(y);
        }
      }
    }
    if (!seen.has(sentence2[i])) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Checks whether the sentences have different word counts.', 'Words are matched position by position, so the counts must agree.', 'Compares the two array lengths.', 'Comparing up to the shorter length would wrongly accept extra words.', 'A cheap size check before real work.'),
      N(3, 'Returns false: the sentences cannot line up.', 'A word without a partner cannot be similar to anything.', 'Leaves before building the graph.', 'Building the graph first would waste work.', 'Failing fast on a size mismatch.'),
      N(5, 'Creates the synonym graph: word → list of listed partners.', 'Searching for chains of similarity needs each word\'s direct partners.', 'A Map from word to an array of words.', 'An object works too, but a Map takes any string key safely.', 'Adjacency lists keyed by strings.'),
      N(6, 'Declares x, the first word of a pair.', 'Declared before the loop so the picture shows it.', 'Filled by the destructuring for…of.', 'Reading pair[0] each time works too.', 'Naming the two ends of an edge.'),
      N(7, 'Declares y, the second word of a pair (and later a neighbour).', 'Declared once so it stays visible between loops.', 'Filled by the for…of loops.', 'A separate name per loop would add lines.', 'Keeping a loop variable visible for tracing.'),
      N(8, 'Walks every similar pair.', 'Each pair becomes an edge both ways.', 'Destructures each pair into x and y.', 'The order of pairs does not change any answer.', 'Loading a graph from an edge list.'),
      N(9, 'Checks whether x has no list yet.', 'A word gets its list the first time it appears.', 'Map.has tests for the key.', 'adj.get(x) ?? [] each time would lose pushes to a throwaway array.', 'Creating map entries on demand.'),
      N(10, 'Gives x an empty partner list.', 'The push below needs a list to append to.', 'Map.set stores a new array under x.', 'A default-dict helper would hide this step.', 'Initialising a map entry.'),
      N(12, 'Checks whether y has no list yet.', 'Same rule for the second word.', 'Map.has tests for the key.', 'Same reason as for x.', 'Creating map entries on demand.'),
      N(13, 'Gives y an empty partner list.', 'The mirror push below needs it.', 'Map.set stores a new array under y.', 'Same reason as for x.', 'Initialising a map entry.'),
      N(15, 'Records y as a partner of x.', 'From x, a search can step to y.', 'push appends to x\'s list.', 'A Set per word would drop repeats; the parser already refuses repeated pairs.', 'Adding an undirected edge, one direction.'),
      N(16, 'Records x as a partner of y.', 'Similarity works both ways.', 'push appends to y\'s list.', 'Leaving this out would make the graph one-way and miss reversed pairs.', 'Adding an undirected edge, other direction.'),
      N(18, 'Declares seen, the words reached by the current search.', 'Each search must not revisit words or loop forever.', 'A Set, replaced for every position.', 'An array with includes would be slower.', 'The visited set of a graph search.'),
      N(19, 'Declares queue, the words found but not yet expanded.', 'Breadth-first search expands words in the order found.', 'An array used first-in, first-out.', 'A stack gives depth-first order and the same reach.', 'The frontier of a search.'),
      N(20, 'Declares w, the word being expanded.', 'Declared before the loops so the picture shows it.', 'Filled by shift each pass.', 'A const in the loop would vanish between passes.', 'Keeping a loop variable visible for tracing.'),
      N(21, 'Declares i, the position being compared.', 'Each position is checked on its own.', 'The for loop sets it.', 'A let in the for header hides it after the loop.', 'Keeping a loop variable visible for tracing.'),
      N(22, 'Takes each position i in turn.', 'Every pair of words at the same position must be similar.', 'i runs from 0 to the last index.', 'Stopping at the first mismatch is what the return below does.', 'Position-by-position comparison.'),
      N(23, 'Starts the search with only sentence1\'s word seen.', 'A word is always similar to itself.', 'new Set with one word.', 'Reusing the old set would carry over words from another position.', 'Seeding a search.'),
      N(24, 'Puts sentence1\'s word in the queue.', 'The search grows outward from it.', 'A one-element array.', 'Starting from sentence2\'s word gives the same verdict.', 'Seeding breadth-first search.'),
      N(25, 'Searches while words wait and the target is not yet reached.', 'Once sentence2\'s word is seen, the answer for this position is known.', 'Two tests joined with &&.', 'Searching the whole group every time works but wastes steps.', 'Breadth-first search with an early stop.'),
      N(26, 'Takes the oldest waiting word.', 'Its partners are looked at next.', 'shift removes the first entry.', 'pop would make the search depth-first.', 'Dequeuing in breadth-first order.'),
      N(27, 'Looks at each listed partner y of w.', 'Any partner is similar to w, and so to the start word.', 'for…of over w\'s list, or nothing if w is in no pair.', 'adj.get(w) alone would crash on words without pairs.', 'Expanding a node in a search.'),
      N(28, 'Checks whether y is new to this search.', 'Only new words are queued, so each is processed once.', 'Set.has, negated.', 'Skipping the test lets the search loop forever.', 'The visited check of every search.'),
      N(29, 'Marks y as reached.', 'It is now known to be similar to the start word.', 'Set.add puts y into seen.', 'Marking when dequeued could queue a word twice.', 'Marking a node in breadth-first search.'),
      N(30, 'Queues y so its own partners are tried.', 'Chains of similarity go through it.', 'push appends y to the queue.', 'A recursive call on y would do the same depth-first.', 'Enqueuing in breadth-first search.'),
      N(34, 'Checks whether sentence2\'s word was never reached.', 'Then no chain of pairs links the two words.', 'Set.has, negated.', 'Checking queue emptiness alone would not say which way the loop ended.', 'Reading the result of a reachability search.'),
      N(35, 'Returns false: position i does not match.', 'One unmatched position makes the sentences dissimilar.', 'Leaves at once; later positions are not searched.', 'Counting all mismatches answers a different question.', 'Failing fast on the first mismatch.'),
      N(38, 'Returns true: every position matched.', 'Each pair of words is equal or linked by a chain.', 'Reached only after the loop finished.', 'Collecting per-position verdicts would also give the answer.', 'The success end of an "all positions" check.'),
    ],
    complexity: { time: 'O(n · p · L)', space: 'O(p · L)', reason: 'Each of the n positions may search the whole graph of up to 2p words and p pairs, and hashing a word costs its length L. The graph stores every pair twice.' },
  },
  optimal: {
    name: 'Union-find over words',
    idea: 'Similarity chains make groups: two words are similar exactly when they are in the same group. Merge the two words of every pair with union-find, then compare the group roots of the words at each position.',
    watch: ['parent', 'size', 'x', 'y', 'rx', 'ry', 'i'],
    listing: `function solve({ sentence1, sentence2, similarPairs }) {
  if (sentence1.length !== sentence2.length) {
    return false;
  }
  const parent = new Map();
  const size = new Map();
  let x = '';
  let y = '';
  let rx = '';
  let ry = '';
  for ([x, y] of similarPairs) {
    rx = x;
    while (parent.has(rx)) {
      rx = parent.get(rx);
    }
    ry = y;
    while (parent.has(ry)) {
      ry = parent.get(ry);
    }
    if (rx === ry) {
      continue;
    }
    if ((size.get(rx) ?? 1) < (size.get(ry) ?? 1)) {
      [rx, ry] = [ry, rx];
    }
    parent.set(ry, rx);
    size.set(rx, (size.get(rx) ?? 1) + (size.get(ry) ?? 1));
  }
  let i = 0;
  for (i = 0; i < sentence1.length; i++) {
    rx = sentence1[i];
    while (parent.has(rx)) {
      rx = parent.get(rx);
    }
    ry = sentence2[i];
    while (parent.has(ry)) {
      ry = parent.get(ry);
    }
    if (rx !== ry) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Checks whether the sentences have different word counts.', 'Words are matched position by position, so the counts must agree.', 'Compares the two array lengths.', 'Comparing up to the shorter length would wrongly accept extra words.', 'A cheap size check before real work.'),
      N(3, 'Returns false: the sentences cannot line up.', 'A word without a partner cannot be similar to anything.', 'Leaves before any union work.', 'Doing the unions first would waste work.', 'Failing fast on a size mismatch.'),
      N(5, 'Creates parent: word → the word above it in its group.', 'Following parents leads to the group\'s root, which names the group.', 'A Map; a word with no entry is its own root.', 'Numbering the words first would allow plain arrays, at the cost of an extra map.', 'Union-find keyed by strings.'),
      N(6, 'Creates size: root → number of words in its group.', 'The smaller group is hung under the larger to keep climbs short.', 'A Map; a missing root counts as size 1.', 'Union by rank works equally well.', 'Union by size in union-find.'),
      N(7, 'Declares x, the first word of a pair.', 'Declared before the loop so the picture shows it.', 'Filled by the destructuring for…of.', 'Reading pair[0] each time works too.', 'Naming the two ends of an edge.'),
      N(8, 'Declares y, the second word of a pair.', 'Declared before the loop so the picture shows it.', 'Filled by the destructuring for…of.', 'Same reason as x.', 'Naming the two ends of an edge.'),
      N(9, 'Declares rx, the root reached from x (or from sentence1\'s word).', 'Roots are compared to decide whether two words share a group.', 'Starts empty and is set before each climb.', 'A find helper function would hide the climb.', 'Keeping a loop variable visible for tracing.'),
      N(10, 'Declares ry, the root reached from y (or from sentence2\'s word).', 'The second root of each comparison.', 'Starts empty and is set before each climb.', 'Same reason as rx.', 'Keeping a loop variable visible for tracing.'),
      N(11, 'Walks every similar pair.', 'Each pair merges the groups of its two words.', 'Destructures each pair into x and y.', 'The order of pairs does not change the final groups.', 'Building groups from a relation.'),
      N(12, 'Starts the climb at x.', 'x\'s root names its group.', 'Assigns x to rx.', 'A recursive find works but is less visible here.', 'The find step of union-find.'),
      N(13, 'Keeps climbing while rx has a parent.', 'Only a root has no parent entry.', 'Map.has tests for an entry.', 'Storing roots as their own parent needs an extra entry per word.', 'The find loop of union-find.'),
      N(14, 'Moves rx up to its parent.', 'Each step gets closer to the root.', 'Map.get reads the parent.', 'Path compression would also re-point words to the root.', 'Walking up a parent-pointer tree.'),
      N(16, 'Starts the climb at y.', 'y\'s root names its group.', 'Assigns y to ry.', 'The same start as for x, on the other word.', 'The find step of union-find.'),
      N(17, 'Keeps climbing while ry has a parent.', 'Stops at y\'s root.', 'Map.has tests for an entry.', 'The same climb as for x, on the other word.', 'The find loop of union-find.'),
      N(18, 'Moves ry up to its parent.', 'Each step gets closer to y\'s root.', 'Map.get reads the parent.', 'The same climb as for x, on the other word.', 'Walking up a parent-pointer tree.'),
      N(20, 'Checks whether x and y already share a root.', 'Then this pair adds nothing new.', 'Compares the two roots.', 'Merging anyway would point a root at itself and break the climb.', 'Skipping redundant unions.'),
      N(21, 'Skips this pair.', 'Its words are already in one group.', 'continue moves to the next pair.', 'An else block would nest the merge deeper.', 'Early skip in a loop.'),
      N(23, 'Checks whether x\'s group is smaller than y\'s.', 'The smaller group should hang under the larger.', 'Missing sizes count as 1 through ?? 1.', 'Always hanging ry under rx can build long chains.', 'Union by size in union-find.'),
      N(24, 'Swaps rx and ry so rx names the larger group.', 'The next line always hangs ry under rx.', 'Destructuring assignment swaps both in one statement.', 'A temporary variable takes three lines.', 'Normalising two values before a merge.'),
      N(26, 'Hangs the smaller group\'s root under the larger one\'s.', 'The two groups become one.', 'Map.set gives ry a parent.', 'Relabelling every word of the group would cost its size.', 'The union step of union-find.'),
      N(27, 'Stores the merged group\'s size under rx.', 'Later merges compare this size.', 'Adds both sizes, each defaulting to 1.', 'Union by rank would bump the rank only on ties.', 'Keeping group sizes correct.'),
      N(29, 'Declares i, the position being compared.', 'Declared before the loop so the picture shows it.', 'The for loop sets it.', 'A let in the for header hides it after the loop.', 'Keeping a loop variable visible for tracing.'),
      N(30, 'Takes each position i in turn.', 'The words at the same position must be in one group.', 'i runs over every index.', 'Stopping at the first mismatch is the return below.', 'Position-by-position comparison.'),
      N(31, 'Starts a climb at sentence1\'s word.', 'Its root names its group; a word in no pair is its own root.', 'Assigns the word to rx.', 'Words outside every pair need no map entry at all.', 'The find step of union-find.'),
      N(32, 'Keeps climbing while rx has a parent.', 'Stops at the group\'s root.', 'Map.has tests for an entry.', 'Same climb as in the union phase.', 'The find loop of union-find.'),
      N(33, 'Moves rx up to its parent.', 'Each step gets closer to the root.', 'Map.get reads the parent.', 'Path compression would shorten later climbs.', 'Walking up a parent-pointer tree.'),
      N(35, 'Starts a climb at sentence2\'s word.', 'Its root names its group.', 'Assigns the word to ry.', 'Same as for sentence1\'s word.', 'The find step of union-find.'),
      N(36, 'Keeps climbing while ry has a parent.', 'Stops at the group\'s root.', 'Map.has tests for an entry.', 'Same climb as above.', 'The find loop of union-find.'),
      N(37, 'Moves ry up to its parent.', 'Each step gets closer to the root.', 'Map.get reads the parent.', 'The same climb as for rx, on the other word.', 'Walking up a parent-pointer tree.'),
      N(39, 'Checks whether the two words are in different groups.', 'Different roots mean no chain of pairs links them; equal words share a root automatically.', 'Compares the roots.', 'Comparing the words alone would miss chains.', 'Same-group test in union-find.'),
      N(40, 'Returns false: position i does not match.', 'One dissimilar position makes the sentences dissimilar.', 'Leaves at once; later positions are not checked.', 'Counting mismatches answers a different question.', 'Failing fast on the first mismatch.'),
      N(43, 'Returns true: every position matched.', 'Each pair of words shares a group.', 'Reached only after the loop finished.', 'Nothing else needs checking.', 'The success end of an "all positions" check.'),
    ],
    complexity: { time: 'O((p + n) · log p · L)', space: 'O(p · L)', reason: 'Each pair and each position climbs to two roots; union by size keeps every climb to O(log p) steps, and each map lookup hashes a word of length L. The maps hold at most 2p words.' },
  },
  teaching: {
    statement: 'Two sentences are given as lists of words, along with a list of similar word pairs. Similarity works both ways and passes along chains: if a is similar to b and b to c, then a is similar to c, and every word is similar to itself. The sentences are similar when they have the same number of words and the words at each position are similar. Decide whether they are.',
    inputFormat: 'sentence1, sentence2: words of English letters separated by spaces. similarPairs: pairs like big:large separated by commas; may be empty. Upper and lower case are different letters.',
    outputFormat: 'true when every position holds similar words (and the lengths match), false otherwise.',
    intuition: 'Because similarity chains, the pairs split the words into groups, and two words are similar exactly when they are in the same group. Groups that keep merging are what union-find is built for.',
    bruteForce: 'Build a graph from the pairs and, for each position, search from one word to see whether the other is reachable: O(n · p · L).',
    optimal: 'Union the two words of every pair, then compare the group roots at each position: O((p + n) · log p · L) with union by size.',
    edgeCases: [
      'Different word counts → false at once.',
      'No pairs at all → only identical words match.',
      'One-word sentences and one-letter words are allowed.',
      'A word that appears in no pair is a group of its own.',
      'Case matters: "Sun" and "sun" are different words unless paired.',
    ],
    mistakes: [
      'Checking only direct pairs, which answers Sentence Similarity I instead.',
      'Treating pairs as one-way.',
      'Forgetting that identical words match even when they appear in no pair.',
    ],
    hints: [
      'If similarity passes along chains, what shape do the similar words form?',
      'How could you tell in near-constant time whether two words are in the same group?',
      'What should happen to a word that is not in any pair?',
    ],
    interview: 'Contrast with the first version: transitivity turns pairs into connected components. Offer DFS/BFS per query, then union-find for many queries; mention union by size and path compression and the O((p + n) · α · L) bound. Ask whether case matters and whether lengths may differ.',
  },
  examples: [
    { name: 'Matched through a chain', raw: { sentence1: 'my tiny auto runs', sentence2: 'my small car runs', similarPairs: 'small:little, little:tiny, car:auto, vehicle:auto, tiny:small' }, why: 'small and tiny are linked only through little, and car:auto is direct. The pair tiny:small repeats a link already present, and vehicle:auto merges a single word into a larger group.' },
    { name: 'Two separate groups', raw: { sentence1: 'boat fast', sentence2: 'ship quick', similarPairs: 'fast:rapid, quick:speedy, boat:ship' }, why: 'boat and ship match through their direct pair, but fast and quick sit in different groups, so position 1 fails and the answer is false.' },
    { name: 'One word, no pairs', raw: { sentence1: 'Sun', sentence2: 'Sun', similarPairs: '' }, why: 'The smallest case: identical words match even with an empty pair list.' },
    { name: 'Different lengths', raw: { sentence1: 'go now', sentence2: 'go', similarPairs: 'now:soon' }, why: 'Two words against one: false before any pair is read.' },
  ],
  generate(rand) {
    const vocab = ['ox', 'yak', 'Elk', 'ant', 'bee', 'cat', 'B', 'emu'];
    const pick = (): string => vocab[randInt(rand, 0, vocab.length - 1)] ?? 'ox';
    const n = randInt(rand, 1, MAX_WORDS);
    const m = rand() < 0.85 ? n : randInt(rand, 1, MAX_WORDS);
    const s1 = Array.from({ length: n }, pick);
    const s2 = Array.from({ length: m }, (_, k) => (rand() < 0.4 && k < n ? (s1[k] ?? pick()) : pick()));
    const keys = new Set<string>();
    const pairs: string[] = [];
    const want = randInt(rand, 0, MAX_PAIRS);
    for (let k = 0; k < want; k++) {
      const key = `${pick()}:${pick()}`;
      if (keys.has(key)) continue;
      keys.add(key);
      pairs.push(key);
    }
    return { sentence1: s1.join(' '), sentence2: s2.join(' '), similarPairs: pairs.join(', ') };
  },
});
