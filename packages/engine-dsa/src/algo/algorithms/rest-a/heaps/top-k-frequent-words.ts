import type { Parsed, Viz } from '../../../types.js';
import { randWord, wordList } from '../../basics/kit.js';
import { N, S, doocs, err, intValue, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly words: string[];
  readonly k: number;
}

const TITLE = 'Top K Frequent Words';

const header = solveNote(
  'returns the k most frequent words, most frequent first, with ties broken by dictionary order',
  'words and k',
  'A plain function; the counting map and the heap are local arrays and maps.',
  'Trending-term lists, top search queries, or the most used tags in a feed.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The word counts, or the heap of [count, word] entries once it is in use. */
function tablePic(v: Vars, input: In, line: number): Viz {
  const freq = v['freq'] instanceof Map ? (v['freq'] as Map<string, number>) : new Map<string, number>();
  const heap = Array.isArray(v['heap']) ? (v['heap'] as Array<[number, string]>) : null;
  const keys = Array.isArray(v['keys']) ? (v['keys'] as string[]) : null;
  const i = num(v['i']);
  if (heap !== null && line >= 12) {
    const at = num(v['at']);
    return {
      kind: 'hash',
      values: [],
      marks: {},
      highlight: [],
      table: heap.map(([c, w], n) => ({ key: `heap[${S(n)}]`, value: `${w} ×${S(c)}` })),
      hot: at !== null && at < heap.length ? `heap[${S(at)}]` : null,
      found: null,
    };
  }
  if (keys !== null && line >= 8) {
    return { kind: 'hash', values: [], marks: {}, highlight: [], table: keys.map((w, n) => ({ key: S(n), value: `${w} ×${S(freq.get(w) ?? 0)}` })), hot: null, found: null };
  }
  const hot = i !== null && i < input.words.length ? (input.words[i] ?? null) : null;
  return { kind: 'hash', values: [], marks: {}, highlight: [], table: [...freq].map(([w, c]) => ({ key: w, value: S(c) })), hot, found: null };
}

export const topKFrequentWords = problem<In, string[]>({
  id: 'top-k-frequent-words',
  title: TITLE,
  source: xCredit('x054', TITLE, [
    page(`TakeUForward article: "${TITLE}"`, 'https://takeuforward.org/blogs/data-structure-and-algorithm/top-k-frequent-words'),
    doocs(692, TITLE),
    leetcode('top-k-frequent-words', 692, TITLE),
  ]),
  family: 'heap',
  catalogueIds: ['x054'],
  fields: [
    { name: 'words', label: 'Words', hint: '1 to 10 words of 1–4 lowercase letters, separated by commas or spaces. Repeats are what get counted.' },
    { name: 'k', label: 'k', hint: 'How many words to return: from 1 up to the number of different words.' },
  ],
  limits: '1–10 words of 1–4 letters a–z; k from 1 to the number of different words. (The original allows 500 words of up to 10 letters; ten keep every heap step readable.)',
  parse(raw): Parsed<In> {
    const w = wordList(raw['words'], 'words', { min: 1, max: 10, maxLen: 4 });
    if (!w.ok) return w;
    const distinct = new Set(w.input).size;
    const k = intValue(raw['k'], 'k', 1, 10);
    if (!k.ok) return k;
    if (k.input > distinct) return err('k', `k is ${S(k.input)}, but there are only ${S(distinct)} different words.`);
    return { ok: true, input: { words: w.input, k: k.input } };
  },
  oracle({ words, k }) {
    const left = [...new Set(words)];
    const out: string[] = [];
    for (let round = 0; round < k; round++) {
      let best = '';
      let bestCount = -1;
      for (const w of left) {
        const c = words.filter((x) => x === w).length;
        if (c > bestCount || (c === bestCount && w < best)) {
          best = w;
          bestCount = c;
        }
      }
      out.push(best);
      left.splice(left.indexOf(best), 1);
    }
    return out;
  },
  format: (o) => JSON.stringify(o),
  pic: tablePic,
  brute: {
    name: 'Count, then sort every different word',
    idea: 'Count each word in a map. Put all the different words in a list and sort it by count, largest first, and alphabetically for equal counts. The first k entries are the answer. Sorting all U different words costs O(U log U) even when k is small.',
    watch: ['freq', 'keys', 'i'],
    listing: `function solve({ words, k }) {
  const freq = new Map();
  let keys = [];
  let i = 0;
  for (i = 0; i < words.length; i++) {
    freq.set(words[i], (freq.get(words[i]) ?? 0) + 1);
  }
  keys = [...freq.keys()];
  keys.sort((a, b) => freq.get(b) - freq.get(a) || (a < b ? -1 : 1));
  return keys.slice(0, k);
}`,
    notes: [
      header,
      N(2, 'Creates an empty map from word to count.', 'Each word’s count must be found and updated quickly.', 'A Map keeps keys as strings and remembers first-seen order.', 'A plain object works too, but a Map has no inherited keys.', 'Counting occurrences of keys.'),
      N(3, 'Declares keys, the list of different words.', 'keys is watched, so it is declared before it is filled.', 'let keys = [] until the counting is done.', 'Declaring it on line 8 would leave it unseen in the early steps.', 'Naming a list built in a later phase.'),
      N(4, 'Declares i, the word index.', 'i is watched, so it is declared once at the top.', 'let i = 0, reused by the counting loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(5, 'Reads the words one by one.', 'Every occurrence must be counted.', 'i runs over every index of words.', 'Nothing simpler visits them all.', 'A single counting pass.'),
      N(6, 'Adds one to this word’s count.', 'A word seen for the first time starts from 0.', 'freq.get returns undefined for a new word; ?? 0 turns that into 0.', 'Checking freq.has first would take one more line.', 'Incrementing a counter in a map.'),
      N(8, 'Copies the different words into a list.', 'Only a list can be sorted.', 'The spread turns the map’s keys into an array.', 'Array.from(freq.keys()) does the same.', 'Turning a map’s keys into a sortable list.'),
      N(9, 'Sorts the words by count, largest first, then alphabetically.', 'The answer is the first k words in exactly this order.', 'A positive count difference puts b first; on a tie, the smaller word comes first.', 'localeCompare for the tie works too, but < matches plain letter order exactly.', 'Sorting by two keys.'),
      N(10, 'Returns the first k words of the sorted list.', 'They are the k most frequent, in the required order.', 'slice(0, k) copies the first k entries.', 'Returning the whole list would give more than asked.', 'Taking the top of a sorted list.'),
    ],
    complexity: { time: 'O(N + U log U)', space: 'O(U)', reason: 'Counting reads each of the N words once; sorting the U different words costs O(U log U) comparisons. The map and the list hold U entries.' },
  },
  optimal: {
    name: 'Count, then keep a heap of the k best',
    idea: 'Count each word. Keep a min-heap of at most k [count, word] entries whose top is the weakest kept entry (smallest count, and for equal counts the alphabetically larger word). Push each different word; when the heap grows past k, drop the top. At the end the heap holds exactly the k best; sort those k for the final order.',
    watch: ['freq', 'heap', 'out', 'i', 'word', 'count', 'at', 'up', 'kid'],
    listing: `function solve({ words, k }) {
  const freq = new Map();
  const heap = [];
  let out = [];
  let i = 0;
  let at = 0;
  let up = 0;
  let kid = 0;
  for (i = 0; i < words.length; i++) {
    freq.set(words[i], (freq.get(words[i]) ?? 0) + 1);
  }
  for (const [word, count] of freq) {
    heap.push([count, word]);
    at = heap.length - 1;
    up = (at - 1) >> 1;
    while (at > 0 && (heap[at][0] < heap[up][0] || (heap[at][0] === heap[up][0] && heap[at][1] > heap[up][1]))) {
      [heap[at], heap[up]] = [heap[up], heap[at]];
      at = up;
      up = (at - 1) >> 1;
    }
    if (heap.length > k) {
      heap[0] = heap.pop();
      at = 0;
      kid = 1;
      while (kid < heap.length) {
        if (kid + 1 < heap.length && (heap[kid + 1][0] < heap[kid][0] || (heap[kid + 1][0] === heap[kid][0] && heap[kid + 1][1] > heap[kid][1]))) {
          kid++;
        }
        if (heap[at][0] < heap[kid][0] || (heap[at][0] === heap[kid][0] && heap[at][1] > heap[kid][1])) {
          break;
        }
        [heap[at], heap[kid]] = [heap[kid], heap[at]];
        at = kid;
        kid = 2 * at + 1;
      }
    }
  }
  out = heap.sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1)).map((e) => e[1]);
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates an empty map from word to count.', 'Each word’s count must be found and updated quickly.', 'A Map keeps keys as strings and remembers first-seen order.', 'A plain object works too, but a Map has no inherited keys.', 'Counting occurrences of keys.'),
      N(3, 'Creates the heap as an empty array.', 'It will hold at most k [count, word] entries, weakest on top.', 'Index 0 is the top; the children of n are 2n + 1 and 2n + 2.', 'A ready-made priority queue is not part of plain JavaScript.', 'Array-backed binary heaps.'),
      N(4, 'Declares out, the final answer list.', 'out is watched, so it is declared at the top.', 'let out = [] until the heap is read out at the end.', 'Declaring it on the last lines would leave it unseen earlier.', 'Naming a result built at the end.'),
      N(5, 'Declares i, the word index.', 'i is watched, so it is declared once at the top.', 'let i = 0, reused by the counting loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(6, 'Declares at, the heap slot being moved.', 'Both sifting loops move one entry slot by slot.', 'let at = 0 until the first push.', 'Separate names for the two loops would add clutter.', 'Cursor variables in heap operations.'),
      N(7, 'Declares up, the parent slot of at.', 'Sifting up compares an entry with its parent.', 'let up = 0; the parent of slot n is (n - 1) >> 1.', 'Computing the parent inline each time would repeat the formula.', 'Parent index in an array heap.'),
      N(8, 'Declares kid, the child slot being compared.', 'Sifting down compares an entry with its weaker child.', 'let kid = 0; the children of n are 2n + 1 and 2n + 2.', 'Computing both children inline would repeat the formulas.', 'Child index in an array heap.'),
      N(9, 'Reads the words one by one.', 'Every occurrence must be counted before ranking.', 'i runs over every index of words.', 'Nothing simpler visits them all.', 'A single counting pass.'),
      N(10, 'Adds one to this word’s count.', 'A word seen for the first time starts from 0.', 'freq.get returns undefined for a new word; ?? 0 turns that into 0.', 'Checking freq.has first would take one more line.', 'Incrementing a counter in a map.'),
      N(12, 'Takes each different word with its count.', 'Each one is a candidate for the top k.', 'for...of over a Map gives [key, value] pairs.', 'Iterating freq.keys() and calling get would be longer.', 'Walking the entries of a map.'),
      N(13, 'Adds the candidate at the bottom of the heap.', 'A new entry starts in the last slot and moves up if it is weaker than its parent.', 'heap.push([count, word]) appends it.', 'Pushing only when it beats the top would avoid some work, with an extra test.', 'Inserting into a binary heap.'),
      N(14, 'Points at the new entry’s slot.', 'Sifting up starts from it.', 'at = heap.length - 1, the last slot.', 'Nothing simpler finds it.', 'Starting a sift-up.'),
      N(15, 'Finds the parent slot of at.', 'The new entry is compared with its parent.', '(at - 1) >> 1 halves and rounds down.', 'Math.floor((at - 1) / 2) gives the same number.', 'Parent index in an array heap.'),
      N(16, 'Keeps moving up while the entry is weaker than its parent.', 'The weakest entry must end at the top.', 'Weaker means a smaller count, or the same count and a larger word.', 'Comparing only counts would get ties in the wrong order.', 'Sift-up with a two-key ordering.'),
      N(17, 'Swaps the entry with its parent.', 'The weaker of the two must sit higher.', 'A destructuring swap exchanges the two slots.', 'A temporary variable would do it in three lines.', 'Swapping heap slots.'),
      N(18, 'Follows the entry to its new slot.', 'It may still be weaker than its new parent.', 'at = up, the parent slot.', 'Nothing simpler moves the cursor.', 'Continuing a sift-up.'),
      N(19, 'Finds the parent of the new slot.', 'The next comparison is one level higher.', '(at - 1) >> 1 halves and rounds down.', 'Math.floor((at - 1) / 2) gives the same number.', 'Continuing a sift-up.'),
      N(21, 'Checks whether the heap holds more than k entries.', 'Only k entries may stay; the extra one is the weakest.', 'heap.length is compared with k.', 'Letting the heap grow to all U words would turn this back into a full sort.', 'Bounded heaps for top-k questions.'),
      N(22, 'Replaces the top, the weakest entry, with the last entry.', 'The weakest of k + 1 entries cannot be in the top k.', 'pop removes the last entry; it is written into slot 0.', 'Shifting the whole array left would cost O(k).', 'Removing the top of an array heap.'),
      N(23, 'Starts sifting down from the top.', 'The entry moved into slot 0 may be stronger than its children.', 'at = 0, the top slot.', 'Nothing simpler starts there.', 'Starting a sift-down.'),
      N(24, 'Points at the first child of the top.', 'Sifting down compares with the weaker child.', 'kid = 1, the left child of slot 0.', 'Nothing simpler finds it.', 'Child index in an array heap.'),
      N(25, 'Keeps going while the slot has a child.', 'At a leaf there is nothing left to compare.', 'kid < heap.length means the child exists.', 'A recursive sift would need a helper function.', 'The sift-down loop.'),
      N(26, 'Checks whether the right child exists and is weaker than the left.', 'The entry must be compared with the weaker child to keep the weakest on top.', 'The right child is kid + 1; weaker means smaller count or larger word.', 'Comparing with the left child only could put a stronger entry above a weaker one.', 'Choosing the child in a sift-down.'),
      N(27, 'Moves kid to the right child.', 'It is the weaker of the two children.', 'kid grows by one.', 'Nothing simpler picks it.', 'Choosing the child in a sift-down.'),
      N(29, 'Checks whether the entry is already weaker than that child.', 'Then the heap order holds and sifting can stop.', 'Same two-key test: smaller count, or same count and larger word.', 'Continuing anyway would swap entries into the wrong order.', 'The stopping test of a sift-down.'),
      N(30, 'Stops sifting down.', 'The entry has found its slot.', 'break leaves the while loop.', 'A flag in the loop condition would do the same with more lines.', 'Early exit from a sift-down.'),
      N(32, 'Swaps the entry with its weaker child.', 'The weaker one must sit higher.', 'A destructuring swap exchanges the two slots.', 'A temporary variable would do it in three lines.', 'Swapping heap slots.'),
      N(33, 'Follows the entry to its new slot.', 'It may still be stronger than its new children.', 'at = kid, the child slot.', 'Nothing simpler moves the cursor.', 'Continuing a sift-down.'),
      N(34, 'Finds the first child of the new slot.', 'The next comparison is one level lower.', 'kid = 2 * at + 1.', 'Nothing simpler finds it.', 'Child index in an array heap.'),
      N(38, 'Orders the k kept entries strongest first and keeps the words.', 'The heap only knows which k are best, not their final order.', 'Sort by count descending, ties by word ascending; then map to the word.', 'Popping k times and reversing gives the same order at the same cost.', 'Reading out a bounded heap.'),
      N(39, 'Returns the k most frequent words.', 'They are in the required order.', 'out holds exactly k words.', 'Nothing is left to compute.', 'The end of a top-k query.'),
    ],
    complexity: { time: 'O(N + U log k)', space: 'O(U + k)', reason: 'Counting reads the N words once. Each of the U different words is pushed and possibly popped in a heap of at most k + 1 entries, O(log k) each; the final sort of k entries is O(k log k). The map holds U entries and the heap k.' },
  },
  teaching: {
    statement: 'Given a list of words and a number k, return the k words that appear most often. Order them from most to least frequent; when two words appear equally often, the one that comes first in dictionary order goes first.',
    inputFormat: 'words: lowercase words, repeats allowed. k: a whole number from 1 to the number of different words.',
    outputFormat: 'A list of k words in the required order.',
    intuition: 'Only the best k matter. A heap that always exposes its weakest kept word can decide in O(log k) whether a new word deserves a place, so the other words never need full sorting.',
    bruteForce: 'Count the words, sort all U different words by (count descending, word ascending) and take the first k: O(N + U log U).',
    optimal: 'Count, then keep a min-heap of at most k entries ordered weakest-first, dropping the top whenever it grows past k; sort the k kept entries at the end: O(N + U log k).',
    edgeCases: [
      'A single word with k = 1.',
      'All words different → every count is 1, so the answer is the k smallest words alphabetically.',
      'k equal to the number of different words → every word is returned, in order.',
      'Ties between counts are broken alphabetically, not by first appearance.',
    ],
    mistakes: [
      'Breaking ties in the heap the same way as in the answer: the heap must treat the alphabetically larger word as weaker.',
      'Keeping a max-heap of all words, which is really a full sort.',
      'Returning the heap order without the final sort.',
    ],
    hints: [
      'If you only need the best k, which kept word should be the first to be thrown out?',
      'For two words with the same count, which one is "weaker"?',
    ],
    interview: 'Clarify the tie rule first. Give the count-and-sort answer, then improve to a size-k heap for O(N + U log k). Bucketing words by count is another linear-time option worth mentioning.',
  },
  examples: [
    { name: 'Ties on both levels', raw: { words: 'the, sun, the, day, sun, the, is, day, is, sun', k: '3' }, why: 'the and sun appear 3 times and day and is twice; alphabetical order settles both ties.' },
    { name: 'All different', raw: { words: 'bee, dog, cat, ant', k: '3' }, why: 'Every count is 1, so the three alphabetically smallest words win; the heap drops dog, the alphabetically largest.' },
    { name: 'New top already weakest', raw: { words: 'cat, bee, ant, dog', k: '2' }, why: 'When dog is dropped, the entry moved to the top is already weaker than its child, so the sift-down stops at once.' },
    { name: 'Single word', raw: { words: 'a', k: '1' }, why: 'The smallest input: one word, k = 1.' },
    { name: 'k equals the number of different words', raw: { words: 'b, a, b', k: '2' }, why: 'Both words are returned; b first because it appears twice.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const words = Array.from({ length: n }, (): string => randWord(rand, randInt(rand, 1, 2), 'abc'));
    const distinct = new Set(words).size;
    return { words: words.join(', '), k: S(randInt(rand, 1, distinct)) };
  },
});
