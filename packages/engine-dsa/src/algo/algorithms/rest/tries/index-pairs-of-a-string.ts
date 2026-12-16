import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz, wordList } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly text: string;
  readonly words: string[];
}

type Pair = [number, number];

const header = solveNote(
  'returns every [i, j] such that text from index i to index j (both included) is one of the words, sorted by i then j',
  'text and words',
  'A plain function is enough; the trie lives in two local arrays instead of a class.',
  'Highlighting every dictionary word inside a longer string, such as marking keywords in a log line.',
);

interface TNode {
  id: number;
  ch: string;
  parent: number | null;
  end: number;
  prefix: number;
}

/** The trie the optimal listing builds, with the same node numbering (node 0 is the root). */
function trieOf(words: ReadonlyArray<string>, upto: number): TNode[] {
  const nodes: TNode[] = [{ id: 0, ch: '', parent: null, end: 0, prefix: 0 }];
  const kids: Array<Record<string, number>> = [{}];
  words.forEach((w, wi) => {
    let node = 0;
    for (const ch of w) {
      const here = kids[node] ?? {};
      let next = here[ch];
      if (next === undefined) {
        next = nodes.length;
        here[ch] = next;
        kids.push({});
        nodes.push({ id: next, ch, parent: node, end: 0, prefix: 0 });
      }
      node = next;
      const t = nodes[node];
      if (t !== undefined && wi < upto) t.prefix++;
    }
    const t = nodes[node];
    if (t !== undefined && wi < upto) t.end++;
  });
  return nodes;
}

function pathTo(nodes: ReadonlyArray<TNode>, at: number): number[] {
  const out: number[] = [];
  let x: number | null = at;
  while (x !== null && x !== undefined) {
    out.unshift(x);
    x = nodes[x]?.parent ?? null;
  }
  return out;
}

const pairText = (p: ReadonlyArray<ReadonlyArray<number>>): string => (p.length === 0 ? '[]' : p.map(([a, b]) => `[${S(a)}, ${S(b)}]`).join(' '));
const pairsOf = (v: unknown): Pair[] => (Array.isArray(v) ? (v as Pair[]) : []);

function triePic(input: In, v: Readonly<Record<string, unknown>>): Viz {
  const searching = typeof v['i'] === 'number';
  const idx = typeof v['w'] === 'string' && !searching ? input.words.indexOf(v['w']) : input.words.length;
  const all = trieOf(input.words, idx);
  const count = typeof v['kids.length'] === 'number' ? v['kids.length'] : all.length;
  const nodes = all.filter((x) => x.id < count);
  const at = typeof v['node'] === 'number' && v['node'] < count ? v['node'] : null;
  const i = typeof v['i'] === 'number' ? v['i'] : 0;
  const j = typeof v['j'] === 'number' ? v['j'] : i;
  const word = searching ? input.text.slice(i, j + 1) : typeof v['w'] === 'string' ? v['w'] : '';
  return {
    kind: 'trie',
    nodes,
    path: at === null ? [] : pathTo(nodes, at),
    word,
    at,
    answers: pairsOf(v['pairs']).map(([a, b]) => `[${S(a)}, ${S(b)}] ${input.text.slice(a, b + 1)}`),
  };
}

function textPic(input: In, v: Readonly<Record<string, unknown>>): Viz {
  const i = typeof v['i'] === 'number' ? v['i'] : null;
  const w = typeof v['w'] === 'string' ? v['w'] : '';
  const hot = i === null || i >= input.text.length ? [] : Array.from({ length: Math.min(w.length, input.text.length - i) }, (_, k) => i + k);
  const done = pairsOf(v['pairs']).flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, k) => a + k));
  return textViz([
    { label: 'text', text: input.text, hot, done },
    { label: 'word', text: i === null ? w : ' '.repeat(i) + w, hot: hot },
  ], 'the word laid under the text at start i');
}

export const indexPairsOfAString = problem<In, Pair[]>({
  id: 'index-pairs-of-a-string',
  title: 'Index Pairs of a String',
  source: restCredit(633, 'Index Pairs of a String', [
    page('TakeUForward practice page: "Index Pairs of a String"', 'https://takeuforward.org/practice/dsa/index-pairs-of-a-string'),
    doocs(1065, 'Index Pairs of a String'),
    leetcode('index-pairs-of-a-string', 1065, 'Index Pairs of a String'),
  ]),
  family: 'trie',
  catalogueIds: ['t0633'],
  fields: [
    { name: 'text', label: 'Text', hint: 'Lowercase letters a–z, 1 to 12 of them.' },
    { name: 'words', label: 'Words', hint: '1 to 5 different lowercase words, each 1 to 6 letters, separated by spaces or commas.' },
  ],
  limits: 'text: 1–12 lowercase letters; words: 1–5 different lowercase words of 1–6 letters. (The original allows a text of 100 letters and 20 words of up to 50 letters; this size keeps every step readable.)',
  parse(raw): Parsed<In> {
    const t = lower(raw['text'], 'text', 12);
    if (!t.ok) return t;
    const w = wordList(raw['words'], 'words', { min: 1, max: 5, maxLen: 6 });
    if (!w.ok) return w;
    if (new Set(w.input).size !== w.input.length) return err('words', 'A word is listed twice; every word must be different.');
    return { ok: true, input: { text: t.input, words: w.input } };
  },
  oracle({ text, words }) {
    const out: Pair[] = [];
    for (let i = 0; i < text.length; i++) {
      for (let j = i; j < text.length; j++) {
        if (words.includes(text.slice(i, j + 1))) out.push([i, j]);
      }
    }
    return out;
  },
  format: (o) => pairText(o),
  pic: (v, input) => triePic(input, v),
  brute: {
    name: 'Slide every word along the text',
    idea: 'For each word, lay it under the text at every start position and compare letter by letter. Every match gives a pair; sort the pairs at the end because they were found word by word, not left to right.',
    watch: ['w', 'i', 'pairs'],
    pic: (v, input) => textPic(input, v),
    listing: `function solve({ text, words }) {
  const pairs = [];
  for (const w of words) {
    for (let i = 0; i + w.length <= text.length; i++) {
      if (text.slice(i, i + w.length) === w) {
        pairs.push([i, i + w.length - 1]);
      }
    }
  }
  pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return pairs;
}`,
    notes: [
      header,
      N(2, 'Creates the empty list of found pairs.', 'Every match found below is collected here before sorting.', 'An empty array that grows with push.', 'Printing matches directly would leave them in word order, not the order asked for.', 'Collecting results before putting them in order.'),
      N(3, 'Takes the next word from the list.', 'Each word is searched for on its own, independently of the others.', 'A for…of loop over the words array.', 'Searching all words at once is what the trie version does.', 'Running one simple search per pattern.'),
      N(4, 'Tries every start position i where the word still fits.', 'A word that would run past the end of the text cannot match there.', 'i stops once i + w.length would exceed text.length; a word longer than the text gets no passes at all.', 'Looping to text.length and checking the bound inside would waste passes.', 'Sliding a window of fixed width along a string.'),
      N(5, 'Compares the piece of text starting at i with the word.', 'Only an exact, letter-for-letter match counts.', 'slice copies w.length letters from i, then === compares the two strings.', 'text.startsWith(w, i) does the same without making a copy.', 'Naive pattern matching at one position.'),
      N(6, 'Records the pair: start i and the index of the last matched letter.', 'Both ends are included, so the end is i + w.length - 1, not i + w.length.', 'Pushes a two-number array.', 'Storing the word too would help printing but is not asked for.', 'Turning a match into inclusive index bounds.'),
      N(10, 'Sorts the pairs by start, then by end.', 'Pairs were found word by word, but the answer must go left to right.', 'The comparator subtracts starts; when they tie (0), || falls through to the ends.', 'Collecting per start position instead avoids the sort; the trie version does that.', 'Restoring a required output order after an unordered search.'),
      N(11, 'Returns the sorted pairs.', 'Every word has been tried at every position, so nothing is missing.', 'pairs may be empty when no word occurs.', 'Returning strings instead of index pairs would be a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(W·T·L + P log P)', space: 'O(P + L)', reason: 'Each of the W words is compared at up to T start positions, costing up to L letters each; the P pairs found are then sorted. The slice copy takes O(L).' },
  },
  optimal: {
    name: 'Put the words in a trie, walk it from every start',
    idea: 'Store all words in one trie. Then, for each start i, walk down the trie letter by letter along the text; every node that ends a word gives a pair [i, j], and the walk stops as soon as no word continues. Pairs come out already sorted.',
    watch: ['w', 'ch', 'node', 'kids.length', 'i', 'j', 'pairs'],
    listing: `function solve({ text, words }) {
  const pairs = [];
  const kids = [{}];
  const end = [false];
  let node = 0;
  for (const w of words) {
    node = 0;
    for (const ch of w) {
      if (kids[node][ch] === undefined) {
        kids[node][ch] = kids.length;
        kids.push({});
        end.push(false);
      }
      node = kids[node][ch];
    }
    end[node] = true;
  }
  for (let i = 0; i < text.length; i++) {
    node = 0;
    for (let j = i; j < text.length; j++) {
      node = kids[node][text[j]];
      if (node === undefined) {
        break;
      }
      if (end[node]) {
        pairs.push([i, j]);
      }
    }
  }
  return pairs;
}`,
    notes: [
      header,
      N(2, 'Creates the empty list of found pairs.', 'Pairs are pushed in the final order, so no sort is needed later.', 'An empty array that grows with push.', 'Declaring it here, before the loops, keeps it visible on every step.', 'Collecting results in the order they are produced.'),
      N(3, 'Creates the trie with only its root, node 0.', 'kids[x] maps a letter to the number of the child node below x.', 'An array of plain objects; a node is just its index in the array.', 'Node objects with child pointers work too, but numbered nodes are easier to show and copy.', 'Building a trie in flat arrays.'),
      N(4, 'Marks the root as not ending any word.', 'end[x] says whether the letters from the root down to x spell a whole word.', 'A boolean array kept the same length as kids.', 'A Set of end nodes would also work.', 'Storing a flag per trie node.'),
      N(5, 'Declares node, the trie position being walked.', 'Both the insert loop and the search loop move this one pointer.', 'Starts at 0, the root.', 'Declaring it once (instead of inside each loop) keeps it visible throughout.', 'A cursor into a tree.'),
      N(6, 'Takes the next word to insert.', 'Every word must be in the trie before any search starts.', 'A for…of loop over the words.', 'Inserting lazily during the search would miss earlier starts.', 'Building a dictionary trie.'),
      N(7, 'Goes back to the root for this word.', 'Every word is spelled from the root downward.', 'node is reset to 0.', 'Forgetting this would hang the word under the previous one.', 'Starting a fresh path in a trie.'),
      N(8, 'Takes the next letter of the word.', 'The trie has one level per letter position.', 'A for…of loop over the characters of w.', 'An index loop over w works the same.', 'Spelling a word into a trie.'),
      N(9, 'Checks whether this node has no child for the letter yet.', 'A missing child must be created; an existing one is shared with earlier words.', 'Looks up the letter in kids[node]; undefined means absent.', 'Using the in operator would read the same.', 'Insert-if-missing in a trie.'),
      N(10, 'Links the letter to a new node number.', 'The new node will be the next index in kids.', 'kids.length is the index the next push will use.', 'Pushing first and then using length - 1 is equivalent.', 'Allocating a node by index.'),
      N(11, 'Creates the new node with no children.', 'Later letters will add children below it.', 'Pushes an empty object onto kids.', 'A Map per node works too but costs more to copy.', 'Growing a flat trie.'),
      N(12, 'Marks the new node as not ending a word, for now.', 'end must stay the same length as kids.', 'Pushes false onto end.', 'Only the last letter of a word sets it to true.', 'Keeping parallel arrays in step.'),
      N(14, 'Steps down to the child for this letter.', 'The next letter is placed below this one.', 'Reads the child number from kids[node].', 'Nothing else changes the position.', 'Walking one level down a trie.'),
      N(16, 'Marks the word\'s last node as a word end.', 'A search that reaches this node has spelled a whole word.', 'Sets end[node] to true.', 'Storing the word itself here would let the search print it.', 'Ending an insertion.'),
      N(18, 'Picks the start position i in the text.', 'Every word occurrence begins at some i, so each start is tried once.', 'i runs from 0 to the last index.', 'Starting from each word instead is the brute force above.', 'Trying every start for a multi-pattern search.'),
      N(19, 'Starts the walk at the root.', 'Nothing of the text has been matched yet from start i.', 'node is reset to 0.', 'Keeping the old position would mix two starts.', 'Starting a fresh trie walk.'),
      N(20, 'Extends the match one letter further, to index j.', 'Longer words starting at i are found deeper in the trie.', 'j runs from i towards the end of the text, but the walk usually stops early.', 'Testing every slice text[i..j] against all words is the slow way.', 'Following a string down a trie.'),
      N(21, 'Steps down to the child for text[j].', 'If some word continues with this letter, the child exists.', 'Reads kids[node][text[j]]; undefined when no word continues.', 'A has-check first and then a read would read twice.', 'Walking one level down a trie.'),
      N(22, 'Checks whether the walk fell off the trie.', 'No word starts with text[i..j], so no longer piece can match either.', 'undefined means there was no child for that letter.', 'Carrying on would only find more misses.', 'Pruning a search as soon as a prefix is dead.'),
      N(23, 'Stops extending from this start.', 'Every longer piece from i shares the missing prefix.', 'break leaves only the inner loop; the next start i follows.', 'continue would keep reading a dead path.', 'Early exit in a trie walk.'),
      N(25, 'Checks whether the letters i..j spell a whole word.', 'Reaching a node is not enough; the word must end exactly here.', 'end[node] was set to true when a word ended at this node.', 'Comparing slices with the word list would undo the trie\'s savings.', 'Telling a prefix from a whole word.'),
      N(26, 'Records the pair [i, j].', 'Starts increase in the outer loop and ends in the inner one, so pairs arrive sorted.', 'Pushes a two-number array.', 'No final sort is needed, unlike the brute force.', 'Producing results directly in the required order.'),
      N(30, 'Returns every pair, already in order.', 'All starts have been walked as far as any word allowed.', 'pairs may be empty when nothing matched.', 'Sorting again here would change nothing.', 'The end of a multi-pattern search.'),
    ],
    complexity: { time: 'O(S + T·L)', space: 'O(S)', reason: 'Inserting the words costs one step per letter, S in all. Each of the T starts walks at most L letters, where L is the longest word. The trie has at most S + 1 nodes.' },
  },
  teaching: {
    statement: 'You are given a text and a list of different words. Find every place where one of the words appears inside the text. Report each appearance as a pair [i, j]: the index of its first letter and the index of its last letter, both counted from 0 and both included. Appearances may overlap. List the pairs by start index, and by end index when two share a start.',
    inputFormat: 'text: a string of lowercase letters. words: a list of different lowercase words.',
    outputFormat: 'A list of [i, j] pairs in increasing order of i, then of j; an empty list when no word appears.',
    intuition: 'Checking every word at every position repeats work: words that share a beginning compare those letters again and again. A trie stores shared beginnings once, so from each start one walk down the trie tests all words together, and it stops the moment no word can continue.',
    bruteForce: 'For each word, compare it with the text at every start position and record matches, then sort the pairs: O(W·T·L) comparisons plus the sort.',
    optimal: 'Insert all words into a trie, then walk the trie from every start position of the text, recording a pair at each word end: O(S + T·L) time and the pairs come out sorted.',
    edgeCases: ['A text of one letter: the only possible pair is [0, 0].', 'A word longer than the text can never appear.', 'One word is a prefix of another (say "see" and "sees"): both pairs share a start and are ordered by end.', 'Overlapping appearances (in "aaaa", "aa" appears at 0, 1 and 2) all count.'],
    mistakes: ['Returning the exclusive end i + length instead of the inclusive end i + length - 1.', 'Stopping the walk at the first word end, which loses longer words with the same start.', 'Forgetting to sort when searching word by word, so pairs come out grouped by word.'],
    hints: ['From one start position, can you check all the words in a single left-to-right pass?', 'What structure lets words that begin with the same letters share that work?', 'If you walk from start 0, then 1, then 2 …, in what order do the pairs appear?'],
    interview: 'State the inclusive bounds and the order first. The brute force is fine to mention; then build a trie of the words and walk it from each start. Aho–Corasick goes further (one pass over the text) but is rarely expected for this size.',
  },
  examples: [
    { name: 'Overlaps and a prefix word', raw: { text: 'seesawsee', words: 'see, saw, sees, aw' }, why: '"see" and "sees" share a start, "saw" and "aw" overlap, and walks fall off the trie often.' },
    { name: 'Nothing appears', raw: { text: 'abc', words: 'd, abcd' }, why: 'One word is longer than the text and the other letter never occurs: the answer is an empty list.' },
    { name: 'One letter text', raw: { text: 'q', words: 'q' }, why: 'The smallest case: one letter, one one-letter word, one pair [0, 0].' },
    { name: 'Repeated letters', raw: { text: 'mmmm', words: 'mm, m' }, why: 'Every start finds both words; the answer lists seven overlapping pairs in order.' },
  ],
  generate(rand) {
    const letters = rand() < 0.5 ? 'ab' : 'abc';
    const text = randWord(rand, randInt(rand, 1, 12), letters);
    const count = randInt(rand, 1, 5);
    const words = new Set<string>();
    for (let k = 0; k < count * 3 && words.size < count; k++) {
      if (rand() < 0.6) {
        const a = randInt(rand, 0, text.length - 1);
        const b = randInt(rand, a, Math.min(text.length - 1, a + 5));
        words.add(text.slice(a, b + 1));
      } else {
        words.add(randWord(rand, randInt(rand, 1, 6), letters));
      }
    }
    return { text, words: [...words].join(', ') };
  },
});
