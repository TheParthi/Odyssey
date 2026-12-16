import type { Parsed } from '../../../types.js';
import { lower, randWord, textViz, wordList, type TextRow } from '../../basics/kit.js';
import { N, arrayViz, problem, randInt, restCredit, solveNote, tufPage, S } from '../../rest/kit.js';

interface In {
  readonly stickers: string[];
  readonly target: string;
}

const header = solveNote(
  'returns the fewest stickers whose letters, cut out and rearranged, spell target, or -1 if no number of stickers can',
  'stickers (the words available, each in unlimited supply) and target (the word to spell)',
  'A plain function with a helper keeps the idea visible; nothing needs a class.',
  'Covering problems: pick the fewest items whose contents together cover a small requirement.',
);

export const minimumStickersToFormTarget = problem<In, number>({
  id: 'minimum-stickers-to-form-target',
  title: 'Minimum Stickers to Form Target',
  source: restCredit(1346, 'Minimum Stickers to Form Target', [tufPage('minimum-stickers-to-form-target', 'Minimum Stickers to Form Target')]),
  family: 'dp',
  catalogueIds: ['t1346'],
  fields: [
    { name: 'stickers', label: 'Stickers', hint: '1 to 3 words of lowercase letters, separated by spaces or commas; each 1 to 4 letters.' },
    { name: 'target', label: 'Target', hint: '1 to 5 lowercase letters.' },
  ],
  limits: '1–3 stickers of 1–4 lowercase letters; target of 1–5 letters. (The original allows 50 stickers of up to 10 letters and a 15-letter target; these sizes keep every subset of the target visible.)',
  parse(raw): Parsed<In> {
    const st = wordList(raw['stickers'], 'stickers', { min: 1, max: 3, maxLen: 4 });
    if (!st.ok) return st;
    const t = lower(raw['target'], 'target', 5);
    if (!t.ok) return t;
    return { ok: true, input: { stickers: st.input, target: t.input } };
  },
  oracle({ stickers, target }) {
    const key = (counts: ReadonlyArray<number>): string => counts.join(',');
    const start: number[] = new Array<number>(26).fill(0);
    for (const ch of target) start[ch.charCodeAt(0) - 97] = (start[ch.charCodeAt(0) - 97] ?? 0) + 1;
    const goal = key(new Array<number>(26).fill(0));
    if (key(start) === goal) return 0;
    const dist = new Map<string, number>([[key(start), 0]]);
    let layer: number[][] = [start];
    let used = 0;
    while (layer.length > 0) {
      used++;
      const nextLayer: number[][] = [];
      for (const counts of layer) {
        for (const st of stickers) {
          const left = counts.slice();
          for (const ch of st) {
            const c = ch.charCodeAt(0) - 97;
            if ((left[c] ?? 0) > 0) left[c] = (left[c] ?? 0) - 1;
          }
          const k = key(left);
          if (k === goal) return used;
          if (!dist.has(k)) {
            dist.set(k, used);
            nextLayer.push(left);
          }
        }
      }
      layer = nextLayer;
    }
    return -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['dp'])) {
      const marks: Record<string, number> = {};
      if (typeof v['mask'] === 'number') marks['mask'] = v['mask'];
      if (typeof v['cur'] === 'number') marks['cur'] = v['cur'];
      return arrayViz(v['dp'] as number[], { marks, highlight: Object.values(marks) });
    }
    const rows: TextRow[] = [{ label: 'target', text: input.target }];
    if (typeof v['need'] === 'string') rows.push({ label: 'need', text: v['need'] || '·', hot: [0] });
    if (typeof v['st'] === 'string') rows.push({ label: 'sticker', text: v['st'] });
    if (typeof v['rest'] === 'string') rows.push({ label: 'rest', text: v['rest'] || '·' });
    return textViz(rows, 'letters still needed and the sticker being tried');
  },
  brute: {
    name: 'Plain recursion on the letters still needed',
    idea: 'Keep the letters still needed as a sorted string. Some sticker must supply its first letter, so try each sticker that has it, remove the letters that sticker covers, and recurse on what is left; the answer is one more than the best recursive result. Nothing is remembered, so the same leftover is solved again and again.',
    watch: ['total', 'need', 'best', 'st', 'rest', 'sub'],
    listing: `function solve({ stickers, target }) {
  let total = 0;
  function go(need) {
    if (need === '') return 0;
    let best = Infinity;
    for (const st of stickers) {
      if (!st.includes(need[0])) continue;
      const rest = [...st].reduce((left, ch) => left.replace(ch, ''), need);
      const sub = go(rest);
      if (sub + 1 < best) {
        best = sub + 1;
      }
    }
    return best;
  }
  total = go([...target].sort().join(''));
  return total === Infinity ? -1 : total;
}`,
    notes: [
      header,
      N(2, 'Prepares total, which will hold the recursive answer.', 'Declaring it first keeps it readable while the helper runs.', 'It is overwritten once the search finishes.', 'Declaring it after the helper works too, but it would not exist during the search.', 'Holding the result of a top-level recursive call.'),
      N(3, 'Defines go, the fewest stickers needed for the letters in need.', 'The whole problem is the same question asked about smaller leftovers.', 'need is a sorted string of the letters not yet covered.', 'Passing a count array would also work; a string is easier to read in the trace.', 'Recursion over a shrinking requirement.'),
      N(4, 'Returns 0 when nothing is needed any more.', 'An empty requirement costs no stickers: this is the base case.', 'The empty string is compared directly.', 'Checking need.length === 0 is the same test.', 'The base case of a covering recursion.'),
      N(5, 'Starts best at Infinity, meaning "not possible yet".', 'If no sticker helps, the leftover cannot be spelled.', 'Any real count found below replaces it.', 'Using -1 as "impossible" would need extra checks in every comparison.', 'A running minimum with an impossible sentinel.'),
      N(6, 'Tries each sticker as the next one used.', 'Any sticker might be part of the best plan.', 'st runs over the sticker words in input order.', 'Sorting stickers first does not change the result.', 'Branching over choices in a recursive search.'),
      N(7, 'Skips stickers that lack the first needed letter.', 'Some sticker must cover that letter, so only those are worth trying first; the order stickers are used in does not matter.', 'includes checks whether the letter occurs in st.', 'Trying every sticker would explore the same plans in many orders.', 'Pruning by forcing a decision about one specific item.'),
      N(8, 'Removes from need every letter this sticker can supply.', 'Each letter of the sticker covers at most one needed copy of that letter.', 'For each sticker letter, replace deletes its first occurrence in the leftover, if any.', 'Count arrays subtract faster, but strings are easier to follow here.', 'Applying one choice to a multiset requirement.'),
      N(9, 'Solves the smaller leftover, sub.', 'The best plan after this sticker is the best plan for what remains.', 'A recursive call on rest; it returns Infinity when rest cannot be spelled.', 'Caching results by rest would turn this into memoised search.', 'The recursive step of a top-down solution.'),
      N(10, 'Checks whether using this sticker beats the best so far.', 'This sticker plus the best plan for the rest costs sub + 1.', 'Infinity + 1 is still Infinity, so impossible branches never win.', 'Math.min(best, sub + 1) does the same in one line.', 'Keeping the cheapest branch.'),
      N(11, 'Records sub + 1 as the new best.', 'It is the cheapest plan found for need so far.', 'A plain assignment.', 'Remembering which sticker won would let the plan be printed.', 'Updating a running minimum.'),
      N(14, 'Returns the fewest stickers for need.', 'All useful first stickers have been tried.', 'best is Infinity if none worked.', 'Returning -1 here would need special handling in the caller\'s + 1.', 'The return of a recursive minimum.'),
      N(16, 'Runs the search on the whole target, with its letters sorted.', 'Sorting makes equal leftovers look the same, which keeps the strings tidy.', 'Spread into letters, sort, join back, then call go.', 'Without sorting the answer is the same, the trace just reads less clearly.', 'Starting a recursion from a normalised state.'),
      N(17, 'Returns the count, or -1 when target cannot be spelled.', 'The problem reports impossibility as -1.', 'Infinity means some letter of target appears on no sticker.', 'Checking letters up front would also detect the -1 case early.', 'Translating a sentinel into the required output.'),
    ],
    complexity: { time: 'O(s^t · t·L)', space: 'O(t)', reason: 'Each call can branch into up to s stickers and the depth is at most t (one letter covered per level at least), with O(t·L) string work per branch; the recursion stack is at most t deep.' },
  },
  optimal: {
    name: 'Bitmask DP over which target letters are covered',
    idea: 'Number the target\'s letters 0 to t - 1. A mask says which of them are already covered. dp[mask] is the fewest stickers that cover exactly that set when letters are always filled at their first free matching position. From each reachable mask, try every sticker once and relax the mask it leads to.',
    watch: ['t', 'full', 'dp', 'mask', 'st', 'cur', 'ch', 'at'],
    listing: `function solve({ stickers, target }) {
  const t = target.length;
  const full = (1 << t) - 1;
  const dp = new Array(full + 1).fill(-1);
  dp[0] = 0;
  for (let mask = 0; mask < full; mask++) {
    if (dp[mask] === -1) continue;
    for (const st of stickers) {
      let cur = mask;
      for (const ch of st) {
        const at = [...target].findIndex((x, i) => x === ch && ((cur >> i) & 1) === 0);
        if (at >= 0) cur |= 1 << at;
      }
      if (dp[cur] === -1 || dp[mask] + 1 < dp[cur]) {
        dp[cur] = dp[mask] + 1;
      }
    }
  }
  return dp[full];
}`,
    notes: [
      header,
      N(2, 'Stores the target length, t.', 'There is one bit per target letter, so t sets the number of masks.', 'target.length read once.', 'Re-reading target.length each time is the same, only longer.', 'Sizing a subset DP.'),
      N(3, 'Builds full, the mask with every target letter covered.', 'dp[full] is the answer.', '1 << t is 2^t; minus one sets the lowest t bits.', 'Building it with a loop of ORs gives the same number.', 'The "everything chosen" state of a bitmask DP.'),
      N(4, 'Creates dp with -1 for "not reachable yet" in every mask.', 'Most masks are never reachable; -1 marks them.', 'An array of 2^t slots indexed by mask.', 'Infinity would also work, but -1 prints clearly and reads as "no plan".', 'Tabulation over subsets.'),
      N(5, 'Sets dp[0] = 0: nothing covered needs no stickers.', 'Every plan starts from the empty set.', 'A plain assignment to the first slot.', 'Starting from full and removing letters is the reverse formulation.', 'The base state of a forward DP.'),
      N(6, 'Visits masks in increasing order.', 'A sticker only adds bits, so every mask it leads to is larger: its dp is final before it is used.', 'mask runs from 0 up to full - 1; full itself needs no expanding.', 'A queue of reachable masks (breadth-first) also works.', 'Forward DP over a topological order of states.'),
      N(7, 'Skips masks that no plan reaches.', 'Expanding an unreachable state would invent plans.', 'dp[mask] still holding -1 means unreachable.', 'Expanding anyway and guarding later costs needless work.', 'Pruning unreachable states.'),
      N(8, 'Tries each sticker as the next one used.', 'Any sticker might be the next step of the best plan.', 'st runs over the sticker words.', 'Dropping stickers that are subsets of others is an extra speed-up.', 'Transitions of a DP: one per choice.'),
      N(9, 'Starts cur from the current mask.', 'cur becomes the mask after this sticker is applied.', 'A copy of the number mask.', 'Changing mask itself would break the outer loop.', 'Building a successor state.'),
      N(10, 'Goes through the sticker\'s letters one by one.', 'Each letter may cover one more target position.', 'ch takes each letter of st in turn.', 'Counting letters first would handle repeats in one go.', 'Applying a choice piece by piece.'),
      N(11, 'Finds at, the first uncovered target position holding ch.', 'Filling the first free match is enough: equal letters are interchangeable.', 'findIndex scans target for ch at a position whose bit in cur is 0; -1 if none.', 'Precomputing positions per letter avoids the scan.', 'Greedy filling inside a subset DP.'),
      N(12, 'Covers that position if one was found.', 'The letter is used up on this target position.', 'OR-ing 1 << at sets its bit in cur.', 'Skipping the check would set bit -1 by mistake.', 'Setting a bit in a mask.'),
      N(14, 'Checks whether this sticker gives a better plan for cur.', 'cur is reached with one more sticker than mask.', 'Either cur had no plan yet (-1) or the new count is smaller.', 'Math.min cannot be used directly because -1 means "none".', 'The relaxation step of a DP.'),
      N(15, 'Records the better count for cur.', 'It is the fewest stickers known to reach that set of letters.', 'dp[mask] + 1 stored in dp[cur].', 'Storing the parent mask too would let the plan be rebuilt.', 'Updating a DP cell.'),
      N(19, 'Returns dp[full], or -1 if full was never reached.', 'full means every target letter is covered.', '-1 survives exactly when some letter is on no sticker.', 'Converting a sentinel would be needed if Infinity were used.', 'Reading the answer from the final DP state.'),
    ],
    complexity: { time: 'O(2^t · s · L · t)', space: 'O(2^t)', reason: 'Each of the 2^t masks tries s stickers of up to L letters, and each letter scans t target positions; the table has 2^t entries.' },
  },
  teaching: {
    statement: 'You have a few sticker words and unlimited copies of each. You may cut individual letters out of sticker copies and rearrange them, and each cut letter is used at most once. Find the fewest sticker copies needed to spell a target word, or -1 if it cannot be spelled at all.',
    inputFormat: 'stickers: lowercase words. target: one lowercase word.',
    outputFormat: 'One number: the fewest stickers, or -1.',
    intuition: 'Only which target letters are already covered matters, not how. With a short target, that is a subset of positions: a bitmask. From each covered set, using one more sticker leads to a bigger covered set, so the problem is a shortest path (or DP) over at most 2^t states.',
    bruteForce: 'Recurse on the letters still needed, trying every sticker that contains the first needed letter, without remembering anything: exponential in the target length.',
    optimal: 'Bitmask DP: dp[mask] = fewest stickers to cover that set, filled forward in increasing mask order; O(2^t · s · L · t).',
    edgeCases: ['A target letter that appears on no sticker: the answer is -1.', 'A single sticker and a single-letter target: 1 if the letter is on it, otherwise -1.', 'Target letters repeated more often than on any sticker: several copies of one sticker are needed.', 'A one-letter sticker: it covers at most one position per copy.'],
    mistakes: ['Letting one sticker letter cover two target letters.', 'Treating each sticker as usable only once; every sticker has unlimited copies.', 'Greedily taking the sticker that covers the most letters, which is not always optimal.'],
    hints: ['Does it matter which sticker covered a target letter, or only that it is covered?', 'How many different "covered" states can a 15-letter target have?'],
    interview: 'State the subset-of-positions model, give the 2^t state count, and explain why processing masks in increasing order is safe. Mention memoised recursion on the leftover string as the equivalent top-down version, and the pruning "the next sticker must contain the first missing letter".',
  },
  examples: [
    { name: 'Every sticker needed', raw: { stickers: 'tan, ole, rx', target: 'later' }, why: 'Each sticker supplies letters the others lack (t and a, l and e, r), so one copy of each of the three is needed.' },
    { name: 'Missing letter', raw: { stickers: 'ab, bc', target: 'abd' }, why: 'd appears on no sticker, so the answer is -1.' },
    { name: 'Smallest case', raw: { stickers: 'a', target: 'a' }, why: 'One sticker of one letter, a one-letter target: exactly one copy is needed.' },
    { name: 'Repeats need copies', raw: { stickers: 'ab', target: 'aab' }, why: 'The single sticker holds only one a, so two copies are needed.' },
  ],
  generate(rand) {
    const count = randInt(rand, 1, 3);
    const letters = rand() < 0.5 ? 'abc' : 'abcde';
    const stickers = Array.from({ length: count }, () => randWord(rand, randInt(rand, 1, 4), letters));
    const target = randWord(rand, randInt(rand, 1, rand() < 0.4 ? 3 : 5), letters);
    return { stickers: stickers.join(', '), target };
  },
});
