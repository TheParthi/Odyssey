import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly sentence: string;
  readonly k: number;
}

const MAX_WORDS = 8;
const MAX_WORD = 8;
const MAX_K = 20;

const header = solveNote(
  'returns the smallest total cost of breaking a sentence into rows of at most k characters, where each row but the last costs (k - its length)²',
  'sentence, the words separated by single spaces, and k, the row width',
  'A plain function is enough: the text is only read and one number comes back.',
  'Laying out text so that the ragged right edge looks even: word processors, captions, terminal output.',
);

function draw(v: Vars, input: In): Viz {
  const lens = input.sentence.split(' ').map((w) => w.length);
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const j = typeof v['j'] === 'number' ? v['j'] : -1;
  const marks: Record<string, number> = {};
  if (i >= 0 && i < lens.length) marks['i'] = i;
  if (j >= 0 && j < lens.length) marks['j'] = j;
  const range: [number, number] | null = i >= 0 && j >= i && j < lens.length ? [i, j] : null;
  const dp = Array.isArray(v['dp']) ? (v['dp'] as unknown[]) : null;
  const settled = dp === null ? [] : dp.flatMap((x, t) => (typeof x === 'number' && Number.isFinite(x) ? [t] : []));
  return arrayViz(lens, { marks, highlight: j >= 0 && j < lens.length ? [j] : [], range, settled });
}

export const minimumCostToSeparateSentenceIntoRows = problem<In, number>({
  id: 'minimum-cost-to-separate-sentence-into-rows',
  title: 'Minimum Cost to Separate Sentence Into Rows',
  source: restCredit(551, 'Minimum Cost to Separate Sentence Into Rows', [
    tufPage('minimum-cost-to-separate-sentence-into-rows', 'Minimum Cost to Separate Sentence Into Rows'),
    doocs(2052, 'Minimum Cost to Separate Sentence Into Rows'),
    leetcode('minimum-cost-to-separate-sentence-into-rows', 2052, 'Minimum Cost to Separate Sentence Into Rows'),
  ]),
  family: 'dp',
  catalogueIds: ['t0551'],
  fields: [
    { name: 'sentence', label: 'Sentence', hint: `Lowercase words separated by spaces. 1 to ${S(MAX_WORDS)} words, each 1 to ${S(MAX_WORD)} letters. The picture shows each word's length.` },
    { name: 'k', label: 'Row width k', hint: `A whole number from 1 to ${S(MAX_K)}, at least as long as the longest word.` },
  ],
  limits: `1–${S(MAX_WORDS)} words of 1–${S(MAX_WORD)} lowercase letters; k from 1 to ${S(MAX_K)} and at least the longest word. (The original allows 5000 characters and k up to 5000; eight words keep the plain recursion inside the step budget.)`,
  parse(raw): Parsed<In> {
    const text = (raw['sentence'] ?? '').trim();
    if (text === '') return err('sentence', 'Enter at least one word of lowercase letters.');
    const words = text.split(/\s+/);
    if (words.length > MAX_WORDS) return err('sentence', `${S(words.length)} words is over the limit of ${S(MAX_WORDS)}.`);
    for (const w of words) {
      if (!/^[a-z]+$/.test(w)) return err('sentence', `"${w}" must be lowercase letters a–z only.`);
      if (w.length > MAX_WORD) return err('sentence', `"${w}" is longer than ${S(MAX_WORD)} letters.`);
    }
    const k = intValue(raw['k'], 'k', 1, MAX_K);
    if (!k.ok) return k;
    const longest = Math.max(...words.map((w) => w.length));
    if (longest > k.input) return err('k', `k = ${S(k.input)} is shorter than the longest word (${S(longest)} letters); every word must fit on a row.`);
    return { ok: true, input: { sentence: words.join(' '), k: k.input } };
  },
  oracle({ sentence, k }) {
    const words = sentence.split(' ');
    const n = words.length;
    let best = Infinity;
    for (let cuts = 0; cuts < 2 ** (n - 1); cuts++) {
      const rows: string[][] = [[]];
      words.forEach((w, t) => {
        rows[rows.length - 1]?.push(w);
        if (t < n - 1 && ((cuts >> t) & 1) === 1) rows.push([]);
      });
      const widths = rows.map((r) => r.join(' ').length);
      if (widths.some((x) => x > k)) continue;
      const cost = widths.slice(0, -1).reduce((s, x) => s + (k - x) ** 2, 0);
      if (cost < best) best = cost;
    }
    return best;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try every place to end the first row',
    idea: 'The first row holds words i..j for some j that still fits. Pay (k - row length)² for it and solve the rest the same way. If everything from i on fits in one row, that row is the last and costs nothing. Without memory the same suffixes are solved many times.',
    watch: ['i', 'j', 'len', 'best'],
    listing: `function solve({ sentence, k }) {
  const lens = sentence.split(' ').map((w) => w.length);
  const n = lens.length;
  function cut(i) {
    let best = Infinity;
    let len = -1;
    for (let j = i; j < n; j++) {
      len += lens[j] + 1;
      if (len > k) {
        break;
      }
      if (j === n - 1) {
        return 0;
      }
      best = Math.min(best, (k - len) * (k - len) + cut(j + 1));
    }
    return best;
  }
  return cut(0);
}`,
    notes: [
      header,
      N(2, 'Turns the sentence into the list of word lengths.', 'Only the lengths matter for fitting rows and for the cost.', 'split(\' \') gives the words; map keeps each word\'s length.', 'Working on the string with indexOf would be fiddlier.', 'Reducing text to the numbers a problem really needs.'),
      N(3, 'Stores the number of words in n.', 'The recursion must know where the sentence ends.', 'Reads lens.length once.', 'Reading lens.length every time also works.', 'Naming a size used in several places.'),
      N(4, 'Declares cut(i): the cheapest way to lay out words i to the end.', 'After choosing the first row, what is left is the same problem on fewer words.', 'One parameter, the index of the first word of the next row.', 'Passing the rows built so far would only be needed to print them.', 'A "where does the next piece end" recursion, as in word break.'),
      N(5, 'Starts best at Infinity.', 'Any real layout of the remaining words is cheaper.', 'Infinity loses every Math.min.', 'Starting at 0 would freeze the minimum at 0.', 'A running minimum with a sentinel.'),
      N(6, 'Starts the row length at -1.', 'Each word adds its letters plus one space; the first word has no space before it.', 'Starting at -1 cancels the extra space added for the first word.', 'Adding the space only when j > i works too but needs a branch.', 'A small offset that keeps a running total branch-free.'),
      N(7, 'Extends the row one word at a time: words i..j.', 'Each j is a possible last word of this row.', 'j runs from i towards the end of the sentence.', 'Trying rows longest-first would work the same.', 'Trying every end point of the next piece.'),
      N(8, 'Adds word j and the space before it to the row length.', 'The row now holds words i..j with single spaces between them.', 'len grows by the word\'s length plus 1.', 'Recomputing the length from scratch each time costs more.', 'A running sum over a growing window.'),
      N(9, 'Checks whether the row has become too wide.', 'A row longer than k is not allowed, and adding more words only makes it longer.', 'len > k means word j does not fit.', 'Checking >= k would wrongly forbid a row of exactly k characters.', 'Stopping a window once it breaks a limit.'),
      N(10, 'Stops trying longer rows.', 'Every longer row would be too wide as well.', 'break leaves the loop at once.', 'continue would keep testing rows that can never fit.', 'Cutting a search short when it can only get worse.'),
      N(12, 'Checks whether this row reaches the last word.', 'The last row costs nothing, and nothing is cheaper than 0.', 'j equal to n - 1 means words i..end all fit on one row.', 'Charging the last row like the others would answer a different question.', 'Spotting the free final piece.'),
      N(13, 'Returns 0: everything left fits on one free last row.', 'No other split of these words can cost less than 0.', 'A plain zero ends this call early.', 'Splitting further would only add cost.', 'An early exit when the best possible value is reached.'),
      N(15, 'Pays for this row and lays out the rest from word j + 1, keeping the cheaper total.', 'The row i..j leaves k - len spaces unused; its cost is that number squared.', '(k - len)² + cut(j + 1), folded into best.', 'Using Math.pow is the same; the product is plainer.', 'The core step of a "cut the next piece" recursion.'),
      N(17, 'Returns the cheapest layout for words i onward.', 'Every allowed first row has been tried.', 'best holds the minimum.', 'Returning the chosen row ends too would allow printing the layout.', 'Ending a recursive step with its best value.'),
      N(19, 'Starts the layout at the first word.', 'The whole sentence is the question.', 'cut(0) returns the cheapest layout.', 'Starting from the last word would need the recursion reversed.', 'Kicking off the recursion.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Between each pair of neighbouring words the recursion may or may not break the line, so up to 2^(n-1) layouts are explored; the call stack is n deep.' },
  },
  better: {
    name: 'Same recursion, remembering each starting word',
    idea: 'cut(i) depends only on i, so there are just n different calls. Store each answer the first time it is worked out; every later request for the same suffix returns at once.',
    watch: ['i', 'j', 'len', 'best', 'memo'],
    listing: `function solve({ sentence, k }) {
  const lens = sentence.split(' ').map((w) => w.length);
  const n = lens.length;
  const memo = new Array(n).fill(null);
  function cut(i) {
    if (memo[i] !== null) {
      return memo[i];
    }
    let best = Infinity;
    let len = -1;
    for (let j = i; j < n; j++) {
      len += lens[j] + 1;
      if (len > k) {
        break;
      }
      if (j === n - 1) {
        best = 0;
        break;
      }
      best = Math.min(best, (k - len) * (k - len) + cut(j + 1));
    }
    memo[i] = best;
    return best;
  }
  return cut(0);
}`,
    notes: [
      header,
      N(2, 'Turns the sentence into the list of word lengths.', 'Only lengths matter for fitting rows and for the cost.', 'split(\' \') then map each word to its length.', 'Working on the raw string would be fiddlier.', 'Reducing text to the numbers that matter.'),
      N(3, 'Stores the number of words in n.', 'The recursion must know where the sentence ends.', 'Reads lens.length once.', 'Reading lens.length every time also works.', 'Naming a size used in several places.'),
      N(4, 'Makes one memo slot per starting word, all empty.', 'Each suffix of the sentence has one cheapest layout.', 'null means "not solved yet".', 'A Map from i to cost works the same.', 'Top-down dynamic programming over suffixes.'),
      N(5, 'Declares cut(i): the cheapest layout of words i to the end.', 'Same question as the plain recursion; only the caching is new.', 'One parameter, the first word of the next row.', 'Adding the current row length as a state would blow up the table.', 'A recursion whose calls repeat with the same argument.'),
      N(6, 'Checks whether this suffix was already solved.', 'Different first rows can leave the same suffix, e.g. [a][b c] and [a b][c] both reach c.', 'Any non-null slot is a finished cost.', 'Using -1 as the marker works too, since costs are never negative.', 'The cache lookup of memoised recursion.'),
      N(7, 'Returns the stored cost without searching again.', 'This suffix was fully explored already.', 'Reads memo[i] straight back.', 'Recomputing gives the same number, only slower.', 'A cache hit in memoised recursion.'),
      N(9, 'Starts best at Infinity.', 'Any real layout of the remaining words is cheaper.', 'Infinity loses every Math.min.', 'Starting at 0 would freeze the minimum at 0.', 'A running minimum with a sentinel.'),
      N(10, 'Starts the row length at -1.', 'The first word of a row has no space before it.', 'Starting at -1 cancels the extra space counted for it.', 'A branch for "first word" would do the same.', 'A small offset that keeps the sum branch-free.'),
      N(11, 'Extends the row one word at a time: words i..j.', 'Each j is a possible last word of this row.', 'j runs from i towards the end.', 'Trying rows longest-first works the same.', 'Trying every end point of the next piece.'),
      N(12, 'Adds word j and its leading space to the row length.', 'The row now holds words i..j.', 'len grows by the word length plus 1.', 'Prefix sums of lengths give the same number in one subtraction.', 'A running sum over a growing window.'),
      N(13, 'Checks whether the row has become too wide.', 'Rows may be at most k characters; longer rows only get worse.', 'len > k means word j does not fit.', 'Using >= would forbid a row of exactly k.', 'Stopping a window once it breaks a limit.'),
      N(14, 'Stops trying longer rows.', 'Every longer row is too wide as well.', 'break leaves the loop.', 'continue would test rows that can never fit.', 'Cutting a search short.'),
      N(16, 'Checks whether this row reaches the last word.', 'The last row is free, and nothing is cheaper than 0.', 'j equal to n - 1 means words i..end all fit.', 'Charging the last row would answer a different question.', 'Spotting the free final piece.'),
      N(17, 'Records 0 as the cost: one free last row holds the rest.', 'No split of these words can cost less.', 'Sets best to 0 so it is stored in the memo below.', 'Returning 0 directly would skip storing it.', 'Reaching the best possible value.'),
      N(18, 'Stops: nothing can beat a cost of 0.', 'Longer rows are impossible anyway, since the sentence ends here.', 'break leaves the loop and goes on to store best.', 'Letting the loop end naturally gives the same result.', 'An early exit once the optimum is known.'),
      N(20, 'Pays for this row and lays out the rest, keeping the cheaper total.', 'Row i..j leaves k - len spaces unused, costing their square; the rest may now be a cache hit.', '(k - len)² + cut(j + 1), folded into best.', 'Math.pow gives the same square.', 'The core step of a "cut the next piece" recursion.'),
      N(22, 'Saves the cost for this suffix.', 'Every later request for cut(i) returns at once.', 'Writes best into memo[i].', 'Saving before the loop ends would store a half-finished minimum.', 'Filling the cache after a state is solved.'),
      N(23, 'Returns the cheapest layout for words i onward.', 'The caller adds its own row cost.', 'best holds the minimum.', 'Returning memo[i] is the same value.', 'Ending a memoised call.'),
      N(25, 'Starts the layout at the first word.', 'The whole sentence is the question.', 'cut(0) returns the cheapest layout.', 'Filling from the end without recursion is the next step.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n suffixes is solved once and tries at most n row ends (really at most about k / 2); the memo and the call stack are O(n).' },
  },
  optimal: {
    name: 'Bottom-up from the last word',
    idea: 'dp[i] is the cheapest layout of words i to the end. Fill it from the last word backwards: for each row i..j that fits, it is free if it reaches the end, otherwise it costs (k - length)² plus dp[j + 1], which is already known.',
    watch: ['i', 'j', 'len', 'dp'],
    listing: `function solve({ sentence, k }) {
  const lens = sentence.split(' ').map((w) => w.length);
  const n = lens.length;
  const dp = new Array(n).fill(Infinity);
  for (let i = n - 1; i >= 0; i--) {
    let len = -1;
    for (let j = i; j < n; j++) {
      len += lens[j] + 1;
      if (len > k) {
        break;
      }
      if (j === n - 1) {
        dp[i] = 0;
      } else {
        dp[i] = Math.min(dp[i], (k - len) * (k - len) + dp[j + 1]);
      }
    }
  }
  return dp[0];
}`,
    notes: [
      header,
      N(2, 'Turns the sentence into the list of word lengths.', 'Only lengths matter for fitting rows and for the cost.', 'split(\' \') then map each word to its length.', 'Working on the raw string would be fiddlier.', 'Reducing text to the numbers that matter.'),
      N(3, 'Stores the number of words in n.', 'The table has one entry per starting word.', 'Reads lens.length once.', 'Reading lens.length every time also works.', 'Naming a size used in several places.'),
      N(4, 'Makes the table dp, one entry per starting word, all "not known".', 'dp[i] will hold the cheapest layout of words i onward.', 'Infinity loses every Math.min, so the first fitting row replaces it.', 'An extra dp[n] = 0 entry is another common way to seed it.', 'Bottom-up dynamic programming over suffixes.'),
      N(5, 'Works out the suffixes from the last word back to the first.', 'dp[i] reads dp[j + 1] for j ≥ i, which must be ready first.', 'i counts down from n - 1 to 0.', 'Counting up would read entries not yet filled.', 'Filling a table in dependency order.'),
      N(6, 'Starts the row length at -1.', 'The first word of a row has no space before it.', 'Starting at -1 cancels the extra space counted for it.', 'A branch for "first word" would do the same.', 'A small offset that keeps the sum branch-free.'),
      N(7, 'Extends the row starting at word i one word at a time.', 'Each j is a possible last word of this row.', 'j runs from i towards the end.', 'Prefix sums would let j be checked in any order.', 'Trying every end point of the next piece.'),
      N(8, 'Adds word j and its leading space to the row length.', 'The row now holds words i..j.', 'len grows by the word length plus 1.', 'Prefix sums give the same number in one subtraction.', 'A running sum over a growing window.'),
      N(9, 'Checks whether the row has become too wide.', 'Rows may be at most k characters; longer rows only get worse.', 'len > k means word j does not fit.', 'Using >= would forbid a row of exactly k.', 'Stopping a window once it breaks a limit.'),
      N(10, 'Stops trying longer rows for this i.', 'Every longer row is too wide as well.', 'break leaves the inner loop.', 'continue would test rows that can never fit.', 'Cutting the inner loop short.'),
      N(12, 'Checks whether this row reaches the last word.', 'A row that ends the sentence is the free last row.', 'j equal to n - 1.', 'Charging the last row would answer a different question.', 'Spotting the free final piece.'),
      N(13, 'Sets dp[i] to 0: words i..end fit on one free row.', 'Nothing can be cheaper than 0.', 'A plain assignment; dp[i] cannot go lower later.', 'Breaking out here would save nothing, as the loop ends anyway.', 'Reaching the best possible value.'),
      N(15, 'Pays for row i..j plus the best layout after it, keeping the cheaper total.', 'The row leaves k - len spaces unused, costing their square; dp[j + 1] is already final.', '(k - len)² + dp[j + 1], folded into dp[i] with Math.min.', 'Storing which j won would let the layout be printed.', 'Relaxing one table cell.'),
      N(19, 'Returns the cheapest layout of the whole sentence.', 'dp[0] covers words 0 to the end.', 'Reads the first entry of the finished table.', 'Returning Math.min(...dp) would answer for the wrong suffix.', 'Reading the answer off a finished table.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n starting words tries at most n row ends (really at most about k / 2 before the row is too wide); the table holds n numbers.' },
  },
  teaching: {
    statement: 'A sentence of lowercase words has to be printed in rows of width k. Words stay in order, are never split, and words on the same row are separated by one space, so a row\'s length is its letters plus its spaces and must be at most k. Every row except the last costs (k - row length)². Find the smallest possible total cost.',
    inputFormat: 'sentence: lowercase words separated by single spaces, no space at either end. k: the row width, at least the length of the longest word.',
    outputFormat: 'One whole number: the smallest total cost over every allowed way of breaking the sentence into rows.',
    intuition: 'Decide where the first row ends. What remains is the same problem on a shorter sentence, whose best cost does not depend on how the first row was chosen. So the cheapest layout of each suffix can be computed once and reused.',
    bruteForce: 'Recursively try every end for the next row and keep the cheapest. A line break can go between any two words, so up to 2^(n-1) layouts: exponential.',
    optimal: 'dp[i] = cheapest layout of words i onward, filled from the end: 0 if the rest fits on one row, else the minimum over fitting rows i..j of (k - len)² + dp[j + 1]. O(n²) time, O(n) memory.',
    edgeCases: ['A single word: it is the last row, so the cost is 0.', 'The whole sentence fits in k: one row, cost 0.', 'k equal to the longest word: that word must sit alone on its row.', 'k = 1: every word is one letter and sits on its own row, each non-last row costing 0.'],
    mistakes: ['Charging the last row as well.', 'Forgetting the spaces between words when measuring a row.', 'Greedily filling each row as much as possible, which can leave a very short, expensive row in the middle.'],
    hints: ['If you knew where the first row ends, what would remain?', 'Why is the answer 0 whenever the remaining words fit on one row?'],
    interview: 'Clarify that the last row is free and spaces count. Give the suffix recurrence, then the bottom-up O(n²) table (O(n · k) if you note that a row holds at most about k / 2 words). Contrast with greedy line filling, which is not optimal for a squared cost.',
  },
  examples: [
    { name: 'Greedy filling loses', raw: { sentence: 'aaa bb cc dddd', k: '6' }, why: 'Packing "aaa bb" into a full first row strands "cc" on a row costing 16; breaking after "aaa" costs 9 + 1 = 10.' },
    { name: 'Everything fits', raw: { sentence: 'go now', k: '10' }, why: 'The whole sentence is one free last row, so the answer is 0.' },
    { name: 'Single word', raw: { sentence: 'x', k: '1' }, why: 'The smallest case: one word, k = 1, cost 0.' },
    { name: 'Many short words', raw: { sentence: 'a bb c dd e ff g', k: '6' }, why: 'Several row breaks are possible and the same suffixes come up again and again.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_WORDS);
    const maxLen = rand() < 0.5 ? 3 : MAX_WORD;
    const words = Array.from({ length: n }, () => Array.from({ length: randInt(rand, 1, maxLen) }, () => String.fromCharCode(97 + randInt(rand, 0, 25))).join(''));
    const longest = Math.max(...words.map((w) => w.length));
    const k = randInt(rand, longest, Math.min(MAX_K, longest + randInt(rand, 0, 12)));
    return { sentence: words.join(' '), k: S(k) };
  },
});
