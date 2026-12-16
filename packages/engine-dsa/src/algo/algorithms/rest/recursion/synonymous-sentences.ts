import type { Parsed, Viz } from '../../../types.js';
import { wordList } from '../../basics/kit.js';
import { N, doocs, err, gridViz, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly synonyms: ReadonlyArray<readonly [string, string]>;
  readonly text: string;
}

const MAX_SENTENCES = 16;

const header = solveNote(
  'returns every sentence reachable by swapping words for synonyms, in sorted order',
  'synonyms (a list of word pairs) and text (one sentence)',
  'A plain function is enough; the helpers it needs are declared inside it.',
  'Generating every variant of a phrase, such as search-query expansion.',
);

/** Words drawn as rows of cells, one cell per word, with the current column lit. */
function wordsViz(rows: ReadonlyArray<{ readonly label: string; readonly words: ReadonlyArray<string> }>, col: number | null): Viz {
  const width = Math.max(1, ...rows.map((r) => r.words.length));
  const cells = rows.map((r) => Array.from({ length: width }, (_, j) => r.words[j] ?? ''));
  const tones = rows.map((r) => Array.from({ length: width }, (_, j) => (j === col ? ('on' as const) : j < r.words.length ? ('plain' as const) : ('muted' as const))));
  return gridViz(cells, { tones, rowLabels: rows.map((r) => r.label), colLabels: Array.from({ length: width }, (_, j) => `word ${String(j)}`), depsLabel: 'the word position being decided' });
}

/** Groups of words joined by synonym pairs (components of the pair graph), each sorted. */
function groupsOf(synonyms: ReadonlyArray<readonly [string, string]>): Map<string, string[]> {
  const adj = new Map<string, string[]>();
  for (const [x, y] of synonyms) {
    adj.set(x, [...(adj.get(x) ?? []), y]);
    adj.set(y, [...(adj.get(y) ?? []), x]);
  }
  const out = new Map<string, string[]>();
  for (const start of adj.keys()) {
    if (out.has(start)) continue;
    const comp = [start];
    for (let k = 0; k < comp.length; k++) for (const nb of adj.get(comp[k] ?? '') ?? []) if (!comp.includes(nb)) comp.push(nb);
    comp.sort();
    for (const w of comp) out.set(w, comp);
  }
  return out;
}

function parsePairs(raw: string | undefined): Parsed<Array<readonly [string, string]>> {
  const parts = (raw ?? '').split(/[;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length > 5) return err('synonyms', `${String(parts.length)} pairs is over the limit of 5.`);
  const pairs: Array<readonly [string, string]> = [];
  const keys = new Set<string>();
  for (const p of parts) {
    const w = p.split(/[\s,]+/).filter((x) => x.length > 0);
    if (w.length !== 2) return err('synonyms', `"${p}" must be exactly two words; separate pairs with ";".`);
    const [x, y] = w as [string, string];
    for (const s of [x, y]) {
      if (!/^[a-z]+$/.test(s)) return err('synonyms', `"${s}" is not made of lowercase letters a–z only.`);
      if (s.length > 6) return err('synonyms', `"${s}" is longer than 6 letters.`);
    }
    if (x === y) return err('synonyms', `"${p}" pairs a word with itself.`);
    const key = [x, y].sort().join(' ');
    if (keys.has(key)) return err('synonyms', `The pair "${p}" appears twice.`);
    keys.add(key);
    pairs.push([x, y]);
  }
  return { ok: true, input: pairs };
}

function parse(raw: Readonly<Record<string, string>>): Parsed<In> {
  const s = parsePairs(raw['synonyms']);
  if (!s.ok) return s;
  const t = wordList(raw['text'], 'text', { min: 1, max: 6, maxLen: 6 });
  if (!t.ok) return t;
  const groups = groupsOf(s.input);
  const count = t.input.reduce((acc, w) => acc * (groups.get(w)?.length ?? 1), 1);
  if (count > MAX_SENTENCES) return err('text', `This text has ${String(count)} synonymous sentences, over the limit of ${String(MAX_SENTENCES)}. Use fewer words that have synonyms.`);
  return { ok: true, input: { synonyms: s.input, text: t.input.join(' ') } };
}

const POOL = ['sun', 'moon', 'star', 'sky', 'dawn', 'dusk', 'glow', 'rain', 'mist', 'a', 'b'];
const FILL = ['the', 'is', 'red', 'cold', 'we', 'go'];

export const synonymousSentences = problem<In, string[]>({
  id: 'synonymous-sentences',
  title: 'Synonymous Sentences',
  source: restCredit(426, 'Synonymous Sentences', [
    page('TakeUForward practice page: "Synonymous Sentences"', 'https://takeuforward.org/practice/dsa/synonymous-sentences'),
    doocs(1258, 'Synonymous Sentences'),
    leetcode('synonymous-sentences', 1258, 'Synonymous Sentences'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0426'],
  fields: [
    { name: 'synonyms', label: 'Synonym pairs', hint: 'Pairs of lowercase words, two words per pair, pairs separated by ";" (e.g. "big large; large huge"). 0 to 5 pairs; leave empty for none.' },
    { name: 'text', label: 'Text', hint: 'One sentence of 1 to 6 lowercase words (each up to 6 letters), separated by spaces.' },
  ],
  limits: '0–5 synonym pairs; text of 1–6 words; words of 1–6 lowercase letters; at most 16 resulting sentences. (The original allows 10 pairs, 10 words and words of 10 letters; the cap keeps every sentence on screen.)',
  parse,
  oracle({ synonyms, text }) {
    const groups = groupsOf(synonyms);
    let all: string[][] = [[]];
    for (const w of text.split(' ')) all = all.flatMap((pre) => (groups.get(w) ?? [w]).map((c) => [...pre, c]));
    return all.map((ws) => ws.join(' ')).sort();
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    if (Array.isArray(v['pick'])) return wordsViz([{ label: 'text', words: input.text.split(' ') }, { label: 'chosen so far', words: v['pick'] as string[] }], i);
    const words = Array.isArray(v['words']) ? (v['words'] as string[]) : input.text.split(' ');
    return wordsViz([{ label: 'original text', words: input.text.split(' ') }, { label: 'sentence taken from the queue', words }], i);
  },
  brute: {
    name: 'Swap one word at a time, breadth-first',
    idea: 'Treat each sentence as a state. From a sentence, swapping one word for its direct partner in one pair gives a neighbour. A queue visits every sentence reachable this way, which covers chains like a→b→c without ever building groups.',
    watch: ['head', 'words', 'i', 'x', 'y', 'other', 'next', 'queue'],
    listing: `function solve({ synonyms, text }) {
  const seen = new Set([text]);
  const queue = [text];
  let head = 0;
  while (head < queue.length) {
    const words = queue[head].split(' ');
    head++;
    for (let i = 0; i < words.length; i++) {
      for (const [x, y] of synonyms) {
        const other = words[i] === x ? y : words[i] === y ? x : '';
        if (other === '') {
          continue;
        }
        const next = [...words.slice(0, i), other, ...words.slice(i + 1)].join(' ');
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
  }
  return [...seen].sort();
}`,
    notes: [
      header,
      N(2, 'Creates the set of sentences already found, holding the text.', 'The original text is itself one of the answers and must never be queued twice.', 'A Set gives a constant-time "seen before?" test on whole sentence strings.', 'An array with includes would work but costs a scan per lookup.', 'Any breadth-first search over states needs a visited set.'),
      N(3, 'Starts the queue of sentences still to expand with the text.', 'Every other sentence is reached from the text by a chain of single swaps.', 'An array used first-in, first-out through the head index.', 'A stack would also visit everything; the order of visiting does not matter here.', 'The start of a breadth-first search.'),
      N(4, 'Sets head, the index of the next sentence to take from the queue.', 'Moving an index is cheaper than removing the first array element each time.', 'head starts at 0 and only grows.', 'queue.shift() reads the same but copies the array on every call.', 'A light queue built on a plain array.'),
      N(5, 'Loops while some found sentence has not been expanded yet.', 'Once head catches up with the queue, no new sentence can appear.', 'head < queue.length is true while unprocessed sentences remain.', 'Counting rounds instead would not know when the closure is complete.', 'The main loop of a breadth-first search.'),
      N(6, 'Takes the next sentence and splits it into its words.', 'Swaps happen word by word, so the sentence is needed as a list.', 'split on a single space, since words are separated by single spaces.', 'Keeping the queue as word arrays would avoid the split but make the seen set harder.', 'Turning a stored state back into its parts.'),
      N(7, 'Moves head past the sentence just taken.', 'That sentence is now being expanded and must not be taken again.', 'A plain increment of the queue index.', 'Incrementing at the end of the loop body works too; here it is done at once.', 'Advancing the front of an array-based queue.'),
      N(8, 'Picks the word position i to try swapping.', 'A neighbour differs from this sentence in exactly one position.', 'i runs over every index of words.', 'Swapping several words at once is unnecessary: chains of single swaps reach them.', 'Generating neighbours one position at a time.'),
      N(9, 'Takes each synonym pair (x, y) in turn.', 'The word at position i may match either side of any pair.', 'The pair is unpacked into x and y.', 'A prebuilt word → partners map would skip non-matching pairs faster.', 'Scanning a small list of rules against one item.'),
      N(10, 'Finds the partner of the word at i in this pair, or "" if it is in neither side.', 'Only a word that appears in the pair can be swapped by it.', 'A chained conditional: match x gives y, match y gives x, else the empty string.', 'Two separate if statements would do the same in more lines.', 'Looking up the other end of an undirected edge.'),
      N(11, 'Checks whether this pair does not apply to the word.', 'With no partner there is no neighbour to build.', 'other is "" exactly when neither side matched.', 'Nesting the rest inside an if (other !== "") is the same logic.', 'Skipping rules that do not apply.'),
      N(12, 'Skips to the next pair.', 'Nothing can be swapped with this pair at this position.', 'continue jumps to the next pass of the pair loop.', 'An else block would indent the rest one level deeper.', 'Early exit from one pass of a loop.'),
      N(14, 'Builds the neighbour: the same words with position i replaced by its partner.', 'This is the sentence one swap away from the current one.', 'The words before i, then other, then the words after i, joined with spaces.', 'Changing words in place and undoing it later would save copies but is easy to get wrong.', 'Making a neighbour state from the current state.'),
      N(15, 'Checks whether this neighbour is new.', 'A sentence already found must not be queued again, or the search would loop forever.', 'seen.has looks the whole sentence up in the set.', 'Checking the queue array instead would cost a scan each time.', 'The visited test of a breadth-first search.'),
      N(16, 'Records the neighbour as found.', 'It is one of the answers and must not be added a second time.', 'seen.add stores the sentence string.', 'Marking it when it is taken from the queue instead would allow duplicates in the queue.', 'Marking a state visited as soon as it is discovered.'),
      N(17, 'Queues the neighbour to be expanded later.', 'Its own neighbours may hold sentences not found yet.', 'push adds it to the back of the queue.', 'Expanding it right away (recursion) would also work: the order does not matter.', 'Growing the frontier of a breadth-first search.'),
      N(22, 'Returns every found sentence in sorted order.', 'The problem asks for the sentences sorted lexicographically.', 'The set is spread into an array and sorted as text.', 'Keeping a sorted structure while searching would cost more than one sort at the end.', 'The end of an exhaustive search whose answer is a sorted list.'),
    ],
    complexity: { time: 'O(S · n · p · L)', space: 'O(S · L)', reason: 'Each of the S answer sentences is expanded once: n positions times p pairs, and each neighbour of length L is built and hashed. Memory holds all S sentences.' },
  },
  optimal: {
    name: 'Union-find groups, then backtrack word by word',
    idea: 'Synonymy is transitive, so pairs join words into groups. Union-find builds the groups; sorting each group and then choosing one member per word position, left to right, lists every sentence exactly once and already in sorted order.',
    watch: ['w', 'x', 'y', 'parent', 'root', 'groups', 'i', 'options', 'option', 'pick', 'res'],
    listing: `function solve({ synonyms, text }) {
  const parent = new Map();
  function find(w) {
    while (parent.get(w) !== w) {
      w = parent.get(w);
    }
    return w;
  }
  for (const [x, y] of synonyms) {
    parent.set(x, x);
    parent.set(y, y);
  }
  for (const [x, y] of synonyms) {
    parent.set(find(x), find(y));
  }
  const groups = new Map();
  for (const w of parent.keys()) {
    const root = find(w);
    if (!groups.has(root)) {
      groups.set(root, []);
    }
    groups.get(root).push(w);
  }
  for (const list of groups.values()) {
    list.sort();
  }
  const words = text.split(' ');
  const res = [];
  const pick = [];
  function build(i) {
    if (i === words.length) {
      res.push(pick.join(' '));
      return;
    }
    const options = parent.has(words[i]) ? groups.get(find(words[i])) : [words[i]];
    for (const option of options) {
      pick.push(option);
      build(i + 1);
      pick.pop();
    }
  }
  build(0);
  return res;
}`,
    notes: [
      header,
      N(2, 'Creates parent, the union-find map from each word to its parent word.', 'Following parents from any word ends at its group\'s root, which names the group.', 'A Map keyed by the word string.', 'Numbering the words and using an array is the same idea with an extra lookup table.', 'Union-find over items that are strings.'),
      N(3, 'Declares find, which returns the root word of w\'s group.', 'Two words are synonyms exactly when they have the same root.', 'It follows parent links until a word is its own parent.', 'Path compression would shorten later walks; with at most 10 words it is not needed.', 'The lookup half of union-find.'),
      N(4, 'Loops while w is not its own parent.', 'Only a root points to itself, so a different parent means w is not the root yet.', 'parent.get(w) is compared with w.', 'A recursive find reads the same but uses the call stack.', 'Climbing a union-find tree.'),
      N(5, 'Moves w up to its parent.', 'Each step gets one level closer to the root.', 'w is replaced by parent.get(w).', 'Remembering the path to compress it afterwards is the usual speed-up.', 'One step of a root search.'),
      N(7, 'Returns the root word of the group.', 'The caller compares or merges groups by their roots.', 'The loop stopped at the word that is its own parent.', 'Returning a group number instead would need a separate numbering.', 'The end of every union-find lookup.'),
      N(9, 'Takes each synonym pair to register its two words.', 'Every word in some pair must exist in parent before any merging.', 'The pair is unpacked into x and y.', 'Adding words lazily inside find would mix two jobs in one function.', 'Initialising union-find over the items that appear.'),
      N(10, 'Makes x its own parent: a group of one.', 'Before any merge, each word stands alone.', 'parent.set(x, x) marks x as a root.', 'Setting it again for a repeated word is harmless, as no merge has happened yet.', 'The starting state of union-find.'),
      N(11, 'Makes y its own parent too.', 'The second word of the pair also starts as its own group.', 'parent.set(y, y) marks y as a root.', 'A has-check before setting would skip repeats but changes nothing here.', 'The starting state of union-find.'),
      N(13, 'Takes each pair again, this time to merge.', 'Every pair says its two words belong to one group.', 'The pair is unpacked into x and y.', 'Merging in the first loop would risk resetting a word already merged.', 'The union pass of union-find.'),
      N(14, 'Joins the two groups by pointing x\'s root at y\'s root.', 'After this, every word of either group finds the same root.', 'find(x) and find(y) give the roots; parent.set links one to the other.', 'Union by size keeps trees short; ten words do not need it.', 'The merge half of union-find.'),
      N(16, 'Creates groups, mapping each root to the list of its words.', 'Each word of the text will need the full list of its synonyms.', 'A Map from root word to an array.', 'Calling find for every candidate later would repeat the same work.', 'Collecting union-find components into lists.'),
      N(17, 'Visits every word that appears in some pair.', 'Each must be filed under its group\'s root.', 'parent.keys() lists every registered word once.', 'Walking the pairs again would visit words twice.', 'Grouping items by their component.'),
      N(18, 'Finds the root of this word.', 'The root is the key of the word\'s group.', 'find climbs the parent links.', 'Storing the root earlier is not possible: roots change while merging.', 'Labelling an item with its component.'),
      N(19, 'Checks whether this root has no list yet.', 'The first word of a group must create the list.', 'groups.has tests for the root key.', 'groups.get(root) ?? [] would also work, with an extra set afterwards.', 'Creating a bucket on first use.'),
      N(20, 'Starts an empty list for this group.', 'The word on the next line needs a list to go into.', 'groups.set(root, []).', 'Prefilling lists for every root up front needs a separate pass.', 'Creating a bucket on first use.'),
      N(22, 'Adds the word to its group\'s list.', 'The list is every choice for any text word in this group.', 'groups.get(root) returns the list; push appends.', 'A Set per group would also work but must be sorted as an array later.', 'Filling the buckets of a grouping.'),
      N(24, 'Visits every group list.', 'Each list must be sorted so the sentences come out in order.', 'groups.values() gives the lists.', 'Sorting the final sentences instead works too, at a higher cost.', 'Preparing choices so backtracking emits in order.'),
      N(25, 'Sorts the group\'s words alphabetically.', 'Choosing members in sorted order, left to right, makes the sentences sorted.', 'Default sort compares strings, which is right for words.', 'Sorting numbers this way would be wrong; for words it is exactly what is needed.', 'Ordering the options of a backtracking search.'),
      N(27, 'Splits the text into its words.', 'The search decides one word position at a time.', 'split on the single spaces between words.', 'Working on the string directly would need index arithmetic.', 'Turning input text into positions to fill.'),
      N(28, 'Creates res, the list of finished sentences.', 'Each completed choice of words is one answer.', 'An empty array filled at the leaves of the search.', 'A Set is not needed: each path makes a different sentence.', 'Collecting the outputs of a backtracking search.'),
      N(29, 'Creates pick, the words chosen so far.', 'It is the partial sentence the search is building.', 'Push to choose, pop to undo.', 'Passing a new array down each call avoids undoing but copies every time.', 'The path of a backtracking search.'),
      N(30, 'Declares build(i), which fills word positions i onward.', 'Each call decides one position, then hands the rest to a deeper call.', 'Positions before i are already chosen in pick.', 'Nested loops cannot be used: the number of words varies.', 'Backtracking over a varying number of positions.'),
      N(31, 'Checks whether every position has been filled.', 'A full pick is a complete sentence.', 'i reaching words.length means pick holds one word per position.', 'Checking pick.length is the same test.', 'The leaf test of backtracking.'),
      N(32, 'Saves the finished sentence.', 'This choice of words is one of the answers.', 'pick is joined with single spaces into a string.', 'Pushing pick itself would store a list later emptied by pops.', 'Recording a solution at a leaf.'),
      N(33, 'Returns to the caller to try other choices.', 'Nothing remains to fill on this path.', 'A bare return ends this call.', 'Letting the code fall through would index past the last word.', 'Ending a leaf call in backtracking.'),
      N(35, 'Gets the choices for position i: its whole group, or just the word itself.', 'A word in no pair has only itself as a choice.', 'parent.has tells whether the word is in some pair; groups.get(find(...)) gives its sorted group.', 'Adding every text word to union-find would remove the special case at some memory cost.', 'Computing the options for one decision.'),
      N(36, 'Tries each choice in sorted order.', 'Every member of the group gives a different sentence.', 'option takes each word of options in turn.', 'Random order would need a final sort.', 'The branching loop of backtracking.'),
      N(37, 'Chooses option for position i.', 'The deeper call needs the partial sentence including this word.', 'push adds it to the end of pick.', 'Writing pick[i] = option also works and needs no pop.', 'The "choose" step of backtracking.'),
      N(38, 'Fills the remaining positions after i.', 'Each completion of this prefix is a separate answer.', 'A recursive call with the next index.', 'An explicit stack could replace the recursion.', 'The "explore" step of backtracking.'),
      N(39, 'Removes the choice so the next option can take its place.', 'pick must be back to its old state before trying another word.', 'pop removes the last pushed word.', 'Skipping the undo would let words from old paths pile up.', 'The "unchoose" step of backtracking.'),
      N(42, 'Starts the search at the first word.', 'Nothing has been chosen yet.', 'build(0) fills every position.', 'Starting from the last word would build sentences backwards.', 'The first call of a recursive search.'),
      N(43, 'Returns every sentence, already in sorted order.', 'The left-to-right choice in sorted groups emits them sorted, since a space sorts before any letter.', 'res is returned as built.', 'A final res.sort() would be a harmless safety net.', 'Returning a backtracking result.'),
    ],
    complexity: { time: 'O(p² + S · n · L)', space: 'O(p + S · L)', reason: 'Union-find without path compression costs up to O(p) per find over p pairs; then each of the S sentences is built once from n words of total length L. Memory holds the map and the S answers.' },
  },
  teaching: {
    statement: 'You get a list of synonym pairs and a sentence. Two words are synonyms if a pair links them, directly or through a chain of pairs (if a~b and b~c, then a~c). Return every sentence you can make by replacing any words of the sentence with synonyms (the sentence itself included), sorted alphabetically.',
    inputFormat: 'synonyms: 0 or more pairs of lowercase words, separated by ";". text: lowercase words separated by single spaces.',
    outputFormat: 'A list of sentences (strings), sorted lexicographically, with no repeats.',
    intuition: 'Pairs connect words like edges in a graph; each connected group is a set of interchangeable words. Every position of the text then chooses freely from its word\'s group, so the answers are all combinations of those choices.',
    bruteForce: 'Explore sentences breadth-first: from each sentence, swap one word with its direct partner from one pair; keep every new sentence. When nothing new appears, sort. Cost grows with answers × words × pairs.',
    optimal: 'Union-find the pairs into groups, sort each group, then backtrack over word positions choosing one group member each. Every sentence is produced exactly once, already sorted.',
    edgeCases: ['No synonym pairs → the only answer is the text itself.', 'Pairs whose words never appear in the text change nothing.', 'One-letter words still work as synonyms.', 'A chain of pairs links words that never share a pair directly.'],
    mistakes: ['Using only direct pairs and missing chains (a~b, b~c gives a~c).', 'Forgetting to include the original sentence.', 'Forgetting to sort the output, or sorting only within each group but not ordering the backtracking.', 'Pushing the shared pick array into the result instead of a joined copy.'],
    hints: ['If a~b and b~c, which word can replace a? What structure tracks "same group" cheaply?', 'Once each word has its list of choices, how many sentences are there, and how would you list them in order?'],
    interview: 'Ask whether synonymy is transitive and whether the output must be sorted. Mention the breadth-first swap search as a baseline, then union-find (or DFS components) plus backtracking. Note that the answer size is the product of group sizes, so no method beats output size.',
  },
  examples: [
    { name: 'A chain of synonyms', raw: { synonyms: 'quick fast; fast rapid; calm still', text: 'a quick calm cat' }, why: 'quick and rapid are linked only through fast; two positions vary, giving 3 × 2 = 6 sentences.' },
    { name: 'No pairs at all', raw: { synonyms: '', text: 'just one way' }, why: 'With zero synonym pairs the only sentence is the text itself.' },
    { name: 'One-letter words', raw: { synonyms: 'a b; c d', text: 'a c e' }, why: 'The smallest words; two separate groups give 2 × 2 = 4 sentences.' },
    { name: 'Pairs that never apply', raw: { synonyms: 'big large', text: 'small cat' }, why: 'The pair exists but none of its words is in the text, so the text stands alone.' },
  ],
  generate(rand) {
    for (let attempt = 0; attempt < 20; attempt++) {
      const pairs: string[] = [];
      const used = new Set<string>();
      const np = randInt(rand, 0, 5);
      for (let k = 0; k < np; k++) {
        const x = POOL[randInt(rand, 0, POOL.length - 1)] ?? 'sun';
        const y = POOL[randInt(rand, 0, POOL.length - 1)] ?? 'moon';
        const key = [x, y].sort().join(' ');
        if (x === y || used.has(key)) continue;
        used.add(key);
        pairs.push(`${x} ${y}`);
      }
      const n = randInt(rand, 1, 6);
      const words = Array.from({ length: n }, () => (rand() < 0.6 ? POOL[randInt(rand, 0, POOL.length - 1)] : FILL[randInt(rand, 0, FILL.length - 1)]) ?? 'we');
      const raw = { synonyms: pairs.join('; '), text: words.join(' ') };
      if (parse(raw).ok) return raw;
    }
    return { synonyms: 'sun star', text: 'the sun' };
  },
});
