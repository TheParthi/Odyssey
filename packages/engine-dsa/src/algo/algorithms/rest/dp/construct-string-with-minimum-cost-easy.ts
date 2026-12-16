import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz, wordList } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly target: string;
  readonly words: string[];
  readonly costs: number[];
}

const MAX_T = 7;
const MAX_W = 5;
const MAX_COST = 100;

const header = solveNote(
  'returns the cheapest total cost of building target by gluing words end to end, or -1 if it cannot be built',
  'target, words and costs',
  'A plain function keeps the idea visible; the word list is small and fixed.',
  'Splitting a string into dictionary pieces at the least total price.',
);

function draw(v: Vars, input: In): Viz {
  const n = input.target.length;
  const hot: number[] = [];
  const done: number[] = [];
  const i = typeof v['i'] === 'number' && v['i'] < n ? v['i'] : null;
  if (i !== null) for (let k = 0; k < i; k++) done.push(k);
  if (i !== null) hot.push(i);
  const rows = [{ label: 'target', text: input.target, hot, done }];
  const w = typeof v['w'] === 'number' ? input.words[v['w']] : undefined;
  if (w !== undefined) rows.push({ label: `word ${S(v['w'])} (cost ${S(input.costs[v['w'] as number])})`, text: (i === null ? '' : ' '.repeat(i)) + w, hot: [], done: [] });
  return textViz(rows, 'target, with the word being tried lined up under position i');
}

function drawTable(v: Vars, input: In): Viz {
  if (!Array.isArray(v['dp'])) return draw(v, input);
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] <= input.target.length) marks['i'] = v['i'];
  if (typeof v['j'] === 'number' && v['j'] + 1 <= input.target.length) marks['j + 1'] = v['j'] + 1;
  return arrayViz(v['dp'] as number[], { marks, highlight: Object.values(marks) });
}

export const constructStringWithMinimumCostEasy = problem<In, number>({
  id: 'construct-string-with-minimum-cost-easy',
  title: 'Construct String with Minimum Cost (Easy)',
  source: restCredit(817, 'Construct String with Minimum Cost (Easy)', [
    tufPage('construct-string-with-minimum-cost-easy', 'Construct String with Minimum Cost (Easy)'),
    doocs(3253, 'Construct String with Minimum Cost (Easy)'),
    leetcode('construct-string-with-minimum-cost-easy', 3253, 'Construct String with Minimum Cost (Easy)'),
  ]),
  family: 'dp',
  catalogueIds: ['t0817'],
  fields: [
    { name: 'target', label: 'Target', hint: `1 to ${S(MAX_T)} lowercase letters a–z.` },
    { name: 'words', label: 'Words', hint: `1 to ${S(MAX_W)} different lowercase words, separated by spaces or commas, none longer than the target.` },
    { name: 'costs', label: 'Costs', hint: `One whole number from 1 to ${S(MAX_COST)} per word, in the same order.` },
  ],
  limits: `target 1–${S(MAX_T)} letters; 1–${S(MAX_W)} different words, each no longer than the target; costs 1–${S(MAX_COST)}. (The original allows a 2000-letter target, 50 words that may repeat, and costs up to 100,000; these keep the plain search inside the step budget.)`,
  parse(raw): Parsed<In> {
    const t = lower(raw['target'], 'target', MAX_T);
    if (!t.ok) return t;
    const w = wordList(raw['words'], 'words', { min: 1, max: MAX_W, maxLen: MAX_T });
    if (!w.ok) return w;
    const long = w.input.find((x) => x.length > t.input.length);
    if (long !== undefined) return err('words', `"${long}" is longer than the target; every word must be at most ${S(t.input.length)} letters.`);
    const twice = w.input.find((x, k) => w.input.indexOf(x) !== k);
    if (twice !== undefined) return err('words', `"${twice}" is listed twice; give each word once (with its cheapest cost) so the plain search stays inside the step budget.`);
    const c = intList(raw['costs'], 'costs', { min: 1, max: MAX_W, lo: 1, hi: MAX_COST });
    if (!c.ok) return c;
    if (c.input.length !== w.input.length) return err('costs', `There are ${S(w.input.length)} words but ${S(c.input.length)} costs; give exactly one cost per word.`);
    return { ok: true, input: { target: t.input, words: w.input, costs: c.input } };
  },
  oracle({ target, words, costs }) {
    const n = target.length;
    const dist: number[] = new Array<number>(n + 1).fill(Number.POSITIVE_INFINITY);
    dist[0] = 0;
    let changed = true;
    while (changed) {
      changed = false;
      for (let p = 0; p < n; p++) {
        const here = dist[p] ?? Number.POSITIVE_INFINITY;
        if (here === Number.POSITIVE_INFINITY) continue;
        words.forEach((word, k) => {
          const end = p + word.length;
          if (end <= n && target.slice(p, end) === word && here + (costs[k] ?? 0) < (dist[end] ?? Number.POSITIVE_INFINITY)) {
            dist[end] = here + (costs[k] ?? 0);
            changed = true;
          }
        });
      }
    }
    const d = dist[n] ?? Number.POSITIVE_INFINITY;
    return d === Number.POSITIVE_INFINITY ? -1 : d;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try every word that fits at each position',
    idea: 'Standing at position i of the target, any word that matches the target starting at i can be glued on next. Try each one, solve the rest from where it ends the same way, and keep the cheapest total. Nothing is remembered, so a position is solved again for every way of reaching it.',
    watch: ['n', 'i', 'w', 'rest', 'best'],
    listing: `function solve({ target, words, costs }) {
  const n = target.length;
  function cheapest(i) {
    if (i === n) {
      return 0;
    }
    let best = -1;
    for (let w = 0; w < words.length; w++) {
      if (target.startsWith(words[w], i)) {
        const rest = cheapest(i + words[w].length);
        if (rest !== -1 && (best === -1 || costs[w] + rest < best)) {
          best = costs[w] + rest;
        }
      }
    }
    return best;
  }
  return cheapest(0);
}`,
    notes: [
      header,
      N(2, 'Stores the target\'s length as n.', 'Reaching position n means the whole target is built.', 'Reads target.length once.', 'Repeating target.length works but reads worse.', 'Naming a size used many times.'),
      N(3, 'Declares cheapest(i): the least cost to build target[i..n-1], or -1 if it cannot be built.', 'What was glued before i does not change how the rest can be built.', 'i is the first letter not built yet.', 'Passing the string built so far would work but blocks reuse.', 'A suffix recursion for splitting a string.'),
      N(4, 'Checks whether the whole target is built.', 'Nothing is left, so nothing more costs anything.', 'i equal to n means every letter is built.', 'Checking i > n is not needed: a word is glued only if it fits.', 'The base case of a suffix recursion.'),
      N(5, 'Returns cost 0 for the empty rest.', 'No more words are needed.', 'Returns 0 to the caller.', 'Returning -1 here would mark every build as impossible.', 'A neutral base value for a minimum of sums.'),
      N(7, 'Starts the best cost at -1, meaning "no way found yet".', 'If no word fits, -1 is the right answer for this position.', '-1 is never a real cost, since costs are positive.', 'Infinity also works but prints badly and needs converting at the end.', 'Keeping a minimum with a "none" sentinel.'),
      N(8, 'Tries each word in turn.', 'Any word could be the next piece.', 'w runs over the word indices.', 'A trie skips words that cannot match; the optimal approach uses one.', 'Branching over every choice.'),
      N(9, 'Checks whether this word matches the target starting at i.', 'Only a matching word can be glued here.', 'startsWith with a start position compares in place, without copying.', 'target.slice(i, i + len) === word also works but makes a copy.', 'Testing a dictionary piece at a position.'),
      N(10, 'Solves the rest of the target after this word.', 'The total is this word\'s cost plus the cheapest way to finish.', 'cheapest(i + word length) returns a cost or -1.', 'Adding the cost inside the call would mix up the -1 marker.', 'Recursing on what is left after a choice.'),
      N(11, 'Checks that the rest can be built and that this total beats the best so far.', 'A -1 rest is a dead end; a larger total is no improvement.', 'Rejects -1, then compares with best unless best is still -1.', 'Using Infinity instead of -1 would turn this into one comparison.', 'Updating a minimum with a sentinel.'),
      N(12, 'Records the cheaper total.', 'It is the best way found so far from position i.', 'cost of the word plus the cost of the rest.', 'Storing which word was used would let the split be printed.', 'Updating a running minimum.'),
      N(16, 'Returns the cheapest cost from i, or -1.', 'Every word that fits at i has been tried.', 'best is still -1 when nothing worked.', 'Returning the list of words is a different question.', 'Ending a minimising recursion.'),
      N(18, 'Asks for the cheapest way to build the whole target.', 'Building starts at position 0.', 'cheapest(0) is the answer, -1 included.', 'A loop from the left with a table removes the recursion.', 'Kicking off a suffix recursion.'),
    ],
    complexity: { time: 'O(m · 2^n · n)', space: 'O(n)', reason: 'A target can be split in up to 2^(n - 1) ways and each call tries all m words with an O(n) match; the recursion is at most n deep.' },
  },
  better: {
    name: 'Same search, remembering each position',
    idea: 'cheapest(i) depends only on i, but the plain search reaches the same position through many different splits of the prefix. Store each position\'s answer the first time; there are only n + 1 positions, each trying m words.',
    watch: ['n', 'memo', 'i', 'w', 'rest', 'best'],
    listing: `function solve({ target, words, costs }) {
  const n = target.length;
  const memo = new Map();
  function cheapest(i) {
    if (i === n) {
      return 0;
    }
    if (memo.has(i)) {
      return memo.get(i);
    }
    let best = -1;
    for (let w = 0; w < words.length; w++) {
      if (target.startsWith(words[w], i)) {
        const rest = cheapest(i + words[w].length);
        if (rest !== -1 && (best === -1 || costs[w] + rest < best)) {
          best = costs[w] + rest;
        }
      }
    }
    memo.set(i, best);
    return best;
  }
  return cheapest(0);
}`,
    notes: [
      header,
      N(2, 'Stores the target\'s length as n.', 'Position n means the target is finished.', 'Reads target.length once.', 'Repeating target.length works but reads worse.', 'Naming a size used many times.'),
      N(3, 'Makes an empty memo of finished positions.', 'Different splits of the prefix lead to the same position.', 'A Map from position to cost (or -1).', 'An array with a "not yet" marker such as -2 works too.', 'Top-down dynamic programming on one index.'),
      N(4, 'Declares cheapest(i), the same question as the plain search.', 'Caching changes how often it runs, not what it means.', 'i is the first letter not built yet.', 'A loop with a table is the bottom-up version.', 'Wrapping a recursion with a cache.'),
      N(5, 'Checks whether the whole target is built.', 'The empty rest costs nothing.', 'i equal to n means nothing is left.', 'Caching this trivial case would waste space.', 'The base case of a suffix recursion.'),
      N(6, 'Returns cost 0 for the empty rest.', 'No more words are needed.', 'Returns 0 to the caller.', 'Any other value shifts every total.', 'A neutral base value.'),
      N(8, 'Checks whether position i is already solved.', 'If so, the search below it is skipped.', 'Map.has looks it up; -1 answers are stored too.', 'Using -1 as "unknown" would clash with "impossible".', 'The cache lookup of memoised recursion.'),
      N(9, 'Returns the stored answer for i.', 'It was worked out on an earlier path.', 'Map.get reads it back.', 'Recomputing gives the same value slowly.', 'A cache hit in memoised recursion.'),
      N(11, 'Starts the best cost at -1, "no way found yet".', 'If no word fits, -1 is the answer here.', 'Costs are positive, so -1 is never a real total.', 'Infinity also works but prints badly.', 'Keeping a minimum with a sentinel.'),
      N(12, 'Tries each word in turn.', 'Any word could be the next piece.', 'w runs over the word indices.', 'A trie avoids testing words that cannot match.', 'Branching over every choice.'),
      N(13, 'Checks whether this word matches the target at i.', 'Only a matching word can be glued here.', 'startsWith with a start position compares in place.', 'slice and === does the same with a copy.', 'Testing a dictionary piece at a position.'),
      N(14, 'Solves the rest after this word (often from the memo).', 'The total is this word\'s cost plus the cheapest finish.', 'cheapest(i + word length) returns a cost or -1.', 'Adding the cost inside the call would mix with -1.', 'Recursing on what is left after a choice.'),
      N(15, 'Checks the rest is buildable and the total beats the best.', 'Dead ends and worse totals are skipped.', 'Rejects -1, then compares with best unless best is -1.', 'Infinity as "none" makes it a single comparison.', 'Updating a minimum with a sentinel.'),
      N(16, 'Records the cheaper total.', 'It is the best way from i found so far.', 'cost of the word plus the cost of the rest.', 'Recording the word as well allows printing the split.', 'Updating a running minimum.'),
      N(20, 'Saves the answer for position i, even when it is -1.', 'Remembering dead ends matters as much as remembering costs.', 'Map.set writes best.', 'Skipping -1 answers would re-search every dead end.', 'Filling the cache after a miss.'),
      N(21, 'Returns the answer for position i.', 'The caller adds a word\'s cost to it.', 'Returns best, the value just stored.', 'Returning memo.get(i) is the same value.', 'Ending a memoised call.'),
      N(23, 'Asks for the cheapest way to build the whole target.', 'Building starts at position 0.', 'cheapest(0) is called once from solve.', 'A forward table removes the recursion.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n · m · L)', space: 'O(n)', reason: 'Each of the n positions is solved once, trying m words with a match of up to L letters each; the memo and the call stack are O(n).' },
  },
  optimal: {
    name: 'Trie of words plus a forward table',
    idea: 'Put every word in a trie, keeping the cheapest cost where each word ends. dp[i] is the cheapest cost to build the first i letters. From each reachable i, walk the trie along target[i], target[i+1], …; every word end met at j gives a way to reach j + 1. Each start walks at most n letters, whatever the number of words.',
    watch: ['w', 'ch', 'node', 'n', 'i', 'j', 'dp'],
    pic: drawTable,
    listing: `function solve({ target, words, costs }) {
  const root = {};
  for (let w = 0; w < words.length; w++) {
    let node = root;
    for (const ch of words[w]) {
      if (!(ch in node)) {
        node[ch] = {};
      }
      node = node[ch];
    }
    if (!('cost' in node) || costs[w] < node.cost) {
      node.cost = costs[w];
    }
  }
  const n = target.length;
  const dp = new Array(n + 1).fill(-1);
  dp[0] = 0;
  for (let i = 0; i < n; i++) {
    if (dp[i] === -1) {
      continue;
    }
    let node = root;
    for (let j = i; j < n; j++) {
      if (!(target[j] in node)) {
        break;
      }
      node = node[target[j]];
      if ('cost' in node && (dp[j + 1] === -1 || dp[i] + node.cost < dp[j + 1])) {
        dp[j + 1] = dp[i] + node.cost;
      }
    }
  }
  return dp[n];
}`,
    notes: [
      header,
      N(2, 'Makes the empty root of the trie.', 'Every word is stored as a path of letters from here.', 'A plain object; its keys are letters, each leading to a child object.', 'A Node class with a children map is the textbook form; plain objects are shorter.', 'Building a trie for prefix matching.'),
      N(3, 'Takes each word in turn to insert it.', 'Every word must be findable while walking the target.', 'w runs over the word indices.', 'Sorting the words first is not needed.', 'Filling a trie from a word list.'),
      N(4, 'Starts the insert at the root.', 'Each word\'s path starts from the root.', 'node is a moving pointer into the trie.', 'Recursion would also work but adds calls.', 'Walking a trie with a pointer.'),
      N(5, 'Takes the word\'s letters one by one.', 'Each letter is one step down the trie.', 'for…of over the string gives its characters.', 'An index loop over the word works the same.', 'Inserting a word letter by letter.'),
      N(6, 'Checks whether this letter has no child yet.', 'A missing child must be created before stepping into it.', 'The in operator checks for the key.', 'node[ch] === undefined also works.', 'Creating trie nodes on demand.'),
      N(7, 'Creates an empty child for this letter.', 'The path for this word continues through it.', 'Assigns a new empty object under the letter.', 'Pre-building 26 children per node wastes memory.', 'Growing a trie one node at a time.'),
      N(9, 'Steps down to the letter\'s child.', 'The next letter is inserted below it.', 'node now points at the child object.', 'Keeping a list of nodes on the path is not needed.', 'Walking a trie with a pointer.'),
      N(11, 'Checks whether this word end has no cost yet or this copy is cheaper.', 'The original allows the same word twice with different costs (this playground asks for each word once); only the cheapest matters.', 'Reads the "cost" key, which can never clash with a one-letter child key.', 'Storing every cost in a list and taking the minimum later is longer.', 'Keeping the best value at a trie end.'),
      N(12, 'Stores this word\'s cost at its end node.', 'Reaching this node while walking the target means the whole word matched.', 'Writes node.cost.', 'A separate Map from word to cost would need the word rebuilt while walking.', 'Marking a word end in a trie.'),
      N(15, 'Stores the target\'s length as n.', 'dp has a slot for every prefix length 0..n.', 'Reads target.length once.', 'Repeating target.length reads worse.', 'Naming a size used many times.'),
      N(16, 'Makes dp[0..n], all -1.', 'dp[i] will be the cheapest cost to build the first i letters; -1 means not reachable yet.', 'Costs are positive, so -1 is never a real cost.', 'Infinity also works but prints badly and needs converting at the end.', 'Setting up a forward shortest-path table.'),
      N(17, 'Sets dp[0] to 0.', 'Building nothing costs nothing; every build starts there.', 'A single assignment into slot 0.', 'Leaving it -1 would make nothing reachable.', 'Seeding a forward table.'),
      N(18, 'Takes each start position i from left to right.', 'dp[i] is final once every earlier position has pushed its words forward.', 'i runs from 0 to n - 1.', 'Pulling into dp[i] from earlier positions needs suffix checks instead.', 'The outer loop of a forward ("push") table.'),
      N(19, 'Checks whether position i cannot be reached.', 'Words cannot be glued after an unreachable prefix.', 'dp[i] still -1 means no split reaches i.', 'Letting it through would add costs to -1.', 'Skipping unreachable states.'),
      N(20, 'Moves on to the next start.', 'Nothing can be pushed from here.', 'continue skips the rest of this pass.', 'Wrapping the rest in an if block is the same thing nested.', 'Skipping unreachable states.'),
      N(22, 'Starts a trie walk at the root for this start i.', 'Words glued at i begin from the root.', 'node is the trie pointer for this walk.', 'Testing every word with startsWith is the slower O(m · L) way.', 'Matching all words at once with a trie.'),
      N(23, 'Extends the match one target letter at a time, from i.', 'Each step tells which words still match and which have ended.', 'j runs from i to n - 1.', 'Walking further than the longest word is stopped by the break below.', 'Walking a trie along a text.'),
      N(24, 'Checks whether the trie has no child for target[j].', 'Then no word continues the match, and no longer word can match either.', 'The in operator checks for the letter key.', 'Going on would read undefined.', 'Ending a trie walk early.'),
      N(25, 'Stops this walk.', 'No word matches target[i..j] as a prefix.', 'break leaves the inner loop.', 'continue would keep testing letters past a dead end.', 'Ending a trie walk early.'),
      N(27, 'Steps down to the child for target[j].', 'The match now covers target[i..j].', 'node becomes the child object.', 'Nothing simpler follows the match.', 'Walking a trie along a text.'),
      N(28, 'Checks whether a word ends here and whether it gives a cheaper way to reach j + 1.', 'A word ending at this node exactly covers target[i..j].', 'Has a cost, and dp[j + 1] is unreached or more expensive.', 'Infinity as "unreached" would make it a single comparison.', 'Relaxing an edge in a left-to-right table.'),
      N(29, 'Records the cheaper cost for the first j + 1 letters.', 'Building up to i, then gluing this word, reaches j + 1 for this total.', 'dp[i] plus the cost stored at the word end.', 'Storing the word too would allow printing the split.', 'Updating a forward table.'),
      N(33, 'Returns the cheapest cost for the whole target, or -1.', 'dp[n] is -1 exactly when no split reaches the end.', 'Reads the last slot.', 'Converting from Infinity would need an extra check.', 'Reading the answer off a forward table.'),
    ],
    complexity: { time: 'O(n² + L)', space: 'O(n + L)', reason: 'Inserting all words costs L, their total length; each of the n start positions then walks at most n letters of the trie. The trie holds at most L nodes and the table n + 1 slots.' },
  },
  teaching: {
    statement: 'You want to write a target string by starting from an empty string and repeatedly gluing a whole word from a given list onto the end. Each word has a price that you pay every time you use it, and a word may be used any number of times. Find the smallest total price that produces exactly the target, or -1 if the target cannot be produced.',
    inputFormat: 'target: lowercase letters. words: a list of lowercase words, none longer than the target. costs: one positive whole number per word, in the same order.',
    outputFormat: 'One whole number: the smallest total price that builds the target exactly, or -1 if no sequence of words builds it.',
    intuition: 'Only the length of the prefix built so far matters. So let dp[i] be the cheapest way to build the first i letters; a word that matches the target starting at i links i to i + its length. A trie lets one walk from i find every matching word at once.',
    bruteForce: 'Recursively try every word that matches at the current position and solve the rest the same way, keeping the cheapest total. Without memory the number of splits explodes.',
    optimal: 'Insert the words into a trie (cheapest cost at each end), then push costs forward: from each reachable i walk the trie along the target and update dp[j + 1] at every word end. O(n² + L) time.',
    edgeCases: ['A one-letter target and a single one-letter word: the answer is that word\'s cost.', 'No word starts the target → -1.', 'In the original the same word can be listed twice with different costs: use the cheaper (this playground lists each word once).', 'A cheap long word can lose to two short words, or win, so every split must be compared.'],
    mistakes: ['Greedily taking the longest (or cheapest) matching word at each position.', 'Treating -1 as a cost and adding to it.', 'Forgetting that a word may be used many times.', 'Overwriting a word\'s cost in the trie with a more expensive duplicate.'],
    hints: ['Does it matter which words built the prefix, or only how long the prefix is?', 'How many positions can the build be at? What links one position to another?', 'How can all the words that start at position i be found in one walk?'],
    interview: 'Frame it as shortest path over prefix lengths 0..n. Give the memoised recursion with startsWith first (O(n · m · L)), then the trie to find every matching word from a start in one walk. Mention that the hard version needs hashing or Aho–Corasick for long targets.',
  },
  examples: [
    { name: 'Two short words beat one long one', raw: { target: 'pqpqr', words: 'pq, pqpq, r, qr, p', costs: '3, 9, 2, 1, 1' }, why: 'pq + pq + r costs 8, but p + qp… is impossible and pq + p + qr costs 3 + 1 + 1 = 5, the cheapest.' },
    { name: 'Cannot be built', raw: { target: 'xyz', words: 'xy, yz', costs: '4, 4' }, why: 'After xy only z is left and no word is z, so the answer is -1.' },
    { name: 'Smallest input', raw: { target: 'm', words: 'm', costs: '7' }, why: 'One letter and one word: the answer is that word\'s cost, 7.' },
    { name: 'Repeated letters, many splits', raw: { target: 'aaaaa', words: 'a, aa, aaa', costs: '5, 6, 8' }, why: 'Many splits reach the same positions, so the memo pays off; aaa + aa = 14 beats five single letters (25).' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_T);
    const letters = rand() < 0.5 ? 'ab' : 'abc';
    const target = randWord(rand, n, letters);
    const m = randInt(rand, 1, MAX_W);
    const words: string[] = [];
    for (let k = 0; k < m * 3 && words.length < m; k++) {
      const len = randInt(rand, 1, Math.min(n, 3));
      if (rand() < 0.6) {
        const at = randInt(rand, 0, n - len);
        const piece = target.slice(at, at + len);
        if (!words.includes(piece)) words.push(piece);
      } else {
        const piece = randWord(rand, len, letters);
        if (!words.includes(piece)) words.push(piece);
      }
    }
    const costs = words.map(() => S(randInt(rand, 1, MAX_COST)));
    return { target, words: words.join(', '), costs: costs.join(', ') };
  },
});
