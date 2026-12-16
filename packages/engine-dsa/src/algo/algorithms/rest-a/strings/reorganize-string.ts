import type { Parsed, Viz } from '../../../types.js';
import { type TextRow, lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly s: string;
}

const MAX = 6;

const header = solveNote(
  'returns an arrangement of the letters of s in which no two neighbours are equal, or an empty string if none exists',
  's, the string of lowercase letters',
  'A plain function; the search and heap versions keep their helpers inside it so each listing stands alone.',
  'Spreading out repeats: scheduling tasks with cool-downs, seating, interleaving playlist genres.',
);

/** Any valid arrangement is accepted, so the formatted answer names the letters and whether the arrangement is valid. */
function formatAnswer(o: string): string {
  if (o === '') return '"" (impossible)';
  for (let i = 1; i < o.length; i++) if (o[i] === o[i - 1]) return `INVALID "${o}" (equal neighbours at ${S(i - 1)} and ${S(i)})`;
  return `a valid arrangement of the letters "${o.split('').sort().join('')}"`;
}

function reorgPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  if (Array.isArray(v['heap'])) {
    const heap = v['heap'] as unknown[];
    const values = heap.map((e): number => (Array.isArray(e) && typeof e[0] === 'number' ? e[0] : 0));
    const pending = heap.map((e): string => (Array.isArray(e) ? `${S(e[1])} ×${S(e[0])}` : ''));
    const hl: number[] = [];
    for (const k of ['c', 'p', 'm']) {
      const at = v[k];
      if (typeof at === 'number' && at >= 0 && at < values.length) hl.push(at);
    }
    return { kind: 'heap', values, highlight: hl, pending, output: [] };
  }
  const outRaw = v['out'];
  const out = Array.isArray(outRaw) ? outRaw.map((x) => (typeof x === 'string' && x !== '' ? x : '·')).join('') : typeof outRaw === 'string' ? outRaw : '';
  const rows: TextRow[] = [];
  if (Array.isArray(v['chars'])) {
    const used = Array.isArray(v['used']) ? (v['used'] as unknown[]) : [];
    const done = used.flatMap((u, j) => (u === true ? [j] : []));
    const hot = typeof v['i'] === 'number' ? [v['i']] : [];
    rows.push({ label: 'letters (sorted)', text: (v['chars'] as unknown[]).map(S).join(''), done, hot });
  } else {
    rows.push({ label: 's', text: input.s });
  }
  const pos = v['pos'];
  rows.push({ label: 'out', text: out, hot: typeof pos === 'number' && pos < out.length ? [pos] : [] });
  return textViz(rows);
}

export const reorganizeString = problem<In, string>({
  id: 'reorganize-string',
  title: 'Reorganize String',
  source: xCredit('x058', 'Reorganize String', [
    page('TakeUForward article: "Reorganize String"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/reorganize-string'),
    doocs(767, 'Reorganize String'),
    leetcode('reorganize-string', 767, 'Reorganize String'),
  ]),
  family: 'heap',
  catalogueIds: ['x058'],
  fields: [{ name: 's', label: 'Text s', hint: `Lowercase letters a–z, 1 to ${S(MAX)} of them.` }],
  limits: `1–${S(MAX)} lowercase letters. (The original allows 500; the search approach is exponential, so the input is kept short.) Any arrangement without equal neighbours is accepted, so the result is shown as "a valid arrangement of the letters …", or "" when none exists; the three approaches may build different valid strings.`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const left = new Map<string, number>();
    for (const ch of s) left.set(ch, (left.get(ch) ?? 0) + 1);
    if (Math.max(...left.values()) > Math.ceil(s.length / 2)) return '';
    let built = '';
    while (built.length < s.length) {
      let pick = '';
      for (const [ch, n] of [...left].sort((x, y) => (x[0] < y[0] ? -1 : 1))) {
        if (n === 0 || ch === built[built.length - 1]) continue;
        if (pick === '' || n > (left.get(pick) ?? 0)) pick = ch;
      }
      if (pick === '') return '';
      built += pick;
      left.set(pick, (left.get(pick) ?? 0) - 1);
    }
    return built;
  },
  format: formatAnswer,
  pic: reorgPic,
  brute: {
    name: 'Search arrangements letter by letter',
    idea: 'Build the answer one position at a time, trying each unused letter that differs from the previous one, and back up when a position cannot be filled. Equal letters are tried only once per position, so no arrangement is built twice. In the worst case this explores a factorial number of arrangements.',
    watch: ['chars', 'used', 'out', 'found', 'i'],
    listing: `function solve({ s }) {
  const chars = s.split('').sort();
  const used = new Array(chars.length).fill(false);
  const out = [];
  let found = false;
  function place() {
    if (out.length === chars.length) {
      return true;
    }
    for (let i = 0; i < chars.length; i++) {
      if (used[i] || chars[i] === out[out.length - 1]) continue;
      if (i > 0 && chars[i] === chars[i - 1] && !used[i - 1]) continue;
      used[i] = true;
      out.push(chars[i]);
      found = place();
      if (found) {
        return true;
      }
      out.pop();
      used[i] = false;
    }
    return false;
  }
  found = place();
  return found ? out.join('') : '';
}`,
    notes: [
      header,
      N(2, 'Splits s into letters and sorts them.', 'Sorting puts equal letters side by side, which lets the search skip repeated choices.', 'split(\'\') makes an array of single letters; sort orders them alphabetically.', 'Searching over the unsorted letters would try the same arrangement many times.', 'Preparing a multiset for duplicate-free permutation search.'),
      N(3, 'Marks every letter as unused.', 'Each letter of s must appear exactly once in the answer.', 'An array of false, one per letter.', 'Removing letters from a copy and re-inserting them costs more.', 'Tracking choices in a backtracking search.'),
      N(4, 'Starts the arrangement being built, out.', 'Letters are added at the end and removed when the search backs up.', 'An empty array used as a stack.', 'Building strings with + would need a new string at every step.', 'The partial answer of a backtracking search.'),
      N(5, 'Prepares found, whether the last search call succeeded.', 'The result of a recursive call is checked on its own line, not inside a condition.', 'A let starting at false.', 'Writing if (place()) would call place a second time when the step is recorded.', 'Holding the result of a recursive call.'),
      N(6, 'Defines place, which fills the next position of out.', 'Each call chooses one letter and asks the next call to finish the rest.', 'A nested function that reads chars, used and out from solve.', 'An explicit stack of choices works too but is harder to follow.', 'Depth-first backtracking.'),
      N(7, 'Checks whether every position is filled.', 'A full arrangement was built without equal neighbours, so it is an answer.', 'Compares the length of out with the number of letters.', 'Checking the whole string for equal neighbours here is unnecessary: each step already did.', 'The success base case of a backtracking search.'),
      N(8, 'Reports success.', 'The caller stops searching and keeps out as it is.', 'Returns true to the caller.', 'Returning the string itself would also work but mixes two kinds of result.', 'Unwinding a successful search.'),
      N(10, 'Tries each letter position i for the next slot.', 'Any unused letter different from the previous one might work.', 'A counting loop over the sorted letters.', 'Looping over distinct letters with counts is a tidier version of the same search.', 'Enumerating choices at one level of a search.'),
      N(11, 'Skips used letters and letters equal to the last one placed.', 'A used letter cannot appear twice, and an equal neighbour breaks the rule.', 'out[out.length - 1] is undefined for the first slot, so nothing is equal to it.', 'Checking neighbours only at the end would explore many doomed arrangements.', 'Pruning a search early.'),
      N(12, 'Skips a letter equal to an earlier unused one.', 'Choosing either of two equal letters gives the same arrangement, so only the first unused one is tried.', 'If chars[i - 1] is the same letter and still unused, this choice is a repeat.', 'Without this line, "aab" would be explored twice for the two a\'s.', 'Avoiding duplicate permutations of a multiset.'),
      N(13, 'Marks letter i as used.', 'It is now placed and must not be chosen again below.', 'Sets used[i] to true.', 'Removing it from chars would shift the indices of later letters.', 'Making a choice in backtracking.'),
      N(14, 'Appends letter i to the arrangement.', 'This is the letter chosen for the current position.', 'push adds it at the end of out.', 'Writing into a fixed array by depth works the same.', 'Making a choice in backtracking.'),
      N(15, 'Asks the next call to fill the remaining positions.', 'The rest of the arrangement depends on this choice.', 'Calls place recursively and stores whether it succeeded.', 'A loop with an explicit stack would avoid recursion at the cost of clarity.', 'Recursing into a sub-problem.'),
      N(16, 'Checks whether the rest could be filled.', 'If so, the whole arrangement is done.', 'Reads found, set by the recursive call.', 'Continuing the loop after success would overwrite the answer.', 'Propagating success in backtracking.'),
      N(17, 'Passes the success upward.', 'Every caller above also stops at once.', 'Returns true to the caller.', 'Setting a flag and breaking the loop is the same with more lines.', 'Unwinding a successful search.'),
      N(19, 'Takes letter i back out of the arrangement.', 'This choice led nowhere, so the slot is free again.', 'pop removes the last letter.', 'Forgetting this leaves a stale letter in out.', 'Undoing a choice in backtracking.'),
      N(20, 'Marks letter i as unused again.', 'Another arrangement may still use it later.', 'Sets used[i] back to false.', 'Forgetting this would make the letter vanish from all later tries.', 'Undoing a choice in backtracking.'),
      N(22, 'Reports that no letter fits this position.', 'Every choice here failed, so the caller must try something else.', 'Returns false to the caller.', 'Throwing an error would be a heavy way to say "try again".', 'The failure case of a backtracking search.'),
      N(24, 'Starts the search from the first position.', 'The search fills out and says whether it succeeded.', 'Calls place once and stores the result in found.', 'Calling place inside the return line would hide the result from the trace.', 'Kicking off a depth-first search.'),
      N(25, 'Returns the arrangement, or "" if none exists.', 'The problem asks for an empty string when no valid arrangement exists.', 'join(\'\') turns the letter array into a string.', 'Returning null would not match the required output.', 'Reporting the outcome of a search.'),
    ],
    complexity: { time: 'O(n × n!)', space: 'O(n)', reason: 'In the worst case the search tries every ordering of the n letters, n! of them, spending O(n) on each; the recursion depth, flags and arrangement are O(n).' },
  },
  better: {
    name: 'Max-heap of letter counts, two at a time',
    idea: 'Count each letter and put [count, letter] in a max-heap. Repeatedly take the two most frequent letters, write both, and put them back with one less. Taking two different letters each round guarantees they never touch. If one letter is left at the end with more than one copy, no arrangement exists.',
    watch: ['ch', 'count', 'heap', 'out', 'a', 'b', 'v', 'c', 'p', 'top', 'last', 'l', 'm'],
    listing: `function solve({ s }) {
  const count = {};
  const heap = [];
  let out = '';
  let a = null;
  let b = null;
  for (const ch of s) {
    count[ch] = (count[ch] || 0) + 1;
  }
  function push(v) {
    heap.push(v);
    let c = heap.length - 1;
    let p = (c - 1) >> 1;
    while (c > 0 && (heap[c][0] > heap[p][0] || (heap[c][0] === heap[p][0] && heap[c][1] < heap[p][1]))) {
      [heap[c], heap[p]] = [heap[p], heap[c]];
      c = p;
      p = (c - 1) >> 1;
    }
  }
  function pop() {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let c = 0;
      let l = 1;
      let m = 1;
      while (l < heap.length) {
        m = l + 1 < heap.length && (heap[l + 1][0] > heap[l][0] || (heap[l + 1][0] === heap[l][0] && heap[l + 1][1] < heap[l][1])) ? l + 1 : l;
        if (heap[c][0] > heap[m][0] || (heap[c][0] === heap[m][0] && heap[c][1] < heap[m][1])) break;
        [heap[c], heap[m]] = [heap[m], heap[c]];
        c = m;
        l = 2 * c + 1;
      }
    }
    return top;
  }
  for (const ch of Object.keys(count)) {
    push([count[ch], ch]);
  }
  while (heap.length >= 2) {
    a = pop();
    b = pop();
    out += a[1] + b[1];
    if (a[0] > 1) {
      push([a[0] - 1, a[1]]);
    }
    if (b[0] > 1) {
      push([b[0] - 1, b[1]]);
    }
  }
  if (heap.length === 1) {
    if (heap[0][0] > 1) {
      return '';
    }
    out += heap[0][1];
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates an empty table of letter counts.', 'The heap is built from how often each letter appears.', 'A plain object used as a map from letter to count.', 'A Map or an array of 26 counters works the same.', 'Counting before scheduling.'),
      N(3, 'Creates the empty max-heap of [count, letter].', 'The most frequent letters must be placed first, before they run out of room.', 'Index 0 is the root; children of i sit at 2i + 1 and 2i + 2.', 'Re-sorting the counts every round would cost O(k log k) per round.', 'Greedy scheduling by remaining frequency.'),
      N(4, 'Starts the answer string, out.', 'Letters are appended two at a time.', 'An empty string.', 'An array joined at the end avoids building many strings.', 'Building output incrementally.'),
      N(5, 'Prepares a, the most frequent letter of a round.', 'Declaring it once keeps it visible in every step.', 'A let starting at null.', 'A const inside the loop would hide it between rounds.', 'Holding the picks of a greedy round.'),
      N(6, 'Prepares b, the second most frequent letter of a round.', 'Two different letters are written per round.', 'A let starting at null.', 'A const inside the loop would hide it between rounds.', 'Holding the picks of a greedy round.'),
      N(7, 'Visits every letter of s.', 'Each occurrence must be counted.', 'for…of over a string gives one character at a time.', 'A counting loop with s[i] is the same.', 'Building a frequency table.'),
      N(8, 'Adds one to this letter\'s count.', 'The count says how many copies must still be placed.', 'count[ch] || 0 treats a missing letter as 0.', 'The ?? operator would read the same here.', 'Building a frequency table.'),
      N(10, 'Defines push, which adds an entry v to the max-heap.', 'Letters enter at the start and return after each use with one copy less.', 'A nested function that changes heap from solve.', 'A class with push and pop methods is the same thing with more ceremony.', 'Inserting into a binary heap.'),
      N(11, 'Appends v at the next free leaf.', 'The tree stays complete; only the path to the root may be out of order.', 'Array push puts it at the last index.', 'Inserting at the front would break the shape of the tree.', 'The first half of a heap insert.'),
      N(12, 'Points c at the new leaf.', 'c is the position of the entry that may need to rise.', 'The last index of the array.', 'Tracking the value alone would lose where to swap.', 'Starting a sift-up.'),
      N(13, 'Points p at the parent of c.', 'In this max-heap every parent has at least the count of its children.', '(c - 1) >> 1 is the parent index, rounding down.', 'Math.floor((c - 1) / 2) gives the same index for c > 0.', 'Moving from a child to its parent in an array heap.'),
      N(14, 'Keeps rising while c is not the root and should be above its parent.', 'A higher count, or an equal count with an earlier letter, belongs nearer the top.', 'Compares counts first and letters second.', 'Comparing counts only would let equal letters come out in an unpredictable order.', 'The loop of a sift-up with a two-part key.'),
      N(15, 'Swaps the entry with its parent.', 'The entry moves up one level, fixing this parent-child pair.', 'Destructuring assignment swaps two cells in one line.', 'A temporary variable swap does the same in three lines.', 'Repairing heap order along a path.'),
      N(16, 'Moves c up to where the entry now sits.', 'It may still need to pass its new parent.', 'c takes the old parent index.', 'Restarting from the leaf would repeat finished comparisons.', 'Climbing one level in a sift-up.'),
      N(17, 'Recomputes the parent of the new c.', 'The next comparison is with the next ancestor.', 'The same halving formula on the new c.', 'Computing it inside the condition would repeat the formula there.', 'Climbing one level in a sift-up.'),
      N(20, 'Defines pop, which removes and returns the most frequent letter.', 'Each round needs the two letters with the most copies left.', 'A nested function working on the same heap.', 'Scanning all counts each round is the slower version.', 'Removing the maximum from a binary heap.'),
      N(21, 'Saves the root entry as top.', 'The root is overwritten below, so it must be kept first.', 'heap[0] has the largest count.', 'Returning heap[0] at the end would return the wrong entry.', 'The first step of a heap pop.'),
      N(22, 'Removes the last leaf and keeps it as last.', 'Only the last cell can go without leaving a hole in the tree.', 'Array pop removes and returns the final cell.', 'splice(0, 1) would shift every cell and break the layout.', 'Shrinking a heap from the end.'),
      N(23, 'Checks whether entries remain in the heap.', 'If it is now empty, the removed leaf was the root and nothing needs fixing.', 'Tests the length after the removal.', 'Without the check, an empty heap would get the entry back.', 'Guarding the sift-down of a heap pop.'),
      N(24, 'Moves the last leaf into the root slot.', 'The root is free; the last leaf fills it and keeps the tree complete.', 'A plain assignment to index 0.', 'Promoting children one by one would leave a hole to fill.', 'The classic heap delete-max step.'),
      N(25, 'Starts c at the root.', 'The new root is probably out of place and must sink.', 'c is the index of the sinking entry.', 'Starting elsewhere would skip the cell that broke the rule.', 'Starting a sift-down.'),
      N(26, 'Points l at the left child of c.', 'The loop runs only while c still has a child.', 'For c = 0 the left child is index 1.', 'Computing 2 * c + 1 in the condition would repeat the formula.', 'Moving from a parent to its children in an array heap.'),
      N(27, 'Prepares m, the child that belongs higher.', 'The entry swaps with that child so both children stay valid.', 'A let that each pass overwrites.', 'Declaring it inside the loop hides it between passes.', 'Choosing the child to swap with.'),
      N(28, 'Keeps sinking while c has at least a left child.', 'A leaf has no children and cannot break the rule.', 'l < heap.length means the left child exists.', 'A while (true) with an inner break says the same thing less plainly.', 'The loop of a sift-down.'),
      N(29, 'Picks the child with the higher [count, earlier letter] key as m.', 'Swapping with the other child would put it above a sibling that belongs higher.', 'Uses the right child only if it exists and its key wins.', 'Two ifs would do the same in more lines.', 'Choosing the child to swap with, by a two-part key.'),
      N(30, 'Stops if the entry already beats that child.', 'Then the entry is in a valid place and the heap is repaired.', 'Compares keys; letters differ, so there is never a full tie.', 'Comparing counts only would stop on ties, valid but less predictable.', 'The stopping rule of a sift-down.'),
      N(31, 'Swaps the entry with that child.', 'The child moves up, fixing this parent-child pair.', 'Destructuring assignment swaps the two cells.', 'A temporary variable swap is equivalent.', 'Repairing heap order along a path.'),
      N(32, 'Moves c down to where the entry now sits.', 'It may still be out of order with its new children.', 'c takes the child index m.', 'Restarting from the root would repeat finished work.', 'Descending one level in a sift-down.'),
      N(33, 'Points l at the left child of the new c.', 'The loop condition needs the next child index.', '2 * c + 1 is the left child in an array heap.', 'Computing it inside the condition would need c twice there.', 'Descending one level in a sift-down.'),
      N(36, 'Returns the saved top entry.', 'The caller asked for the letter with the most copies left.', 'top was read before the root was overwritten.', 'Returning heap[0] now would give the new root instead.', 'The end of a heap pop.'),
      N(38, 'Visits every distinct letter.', 'Each letter enters the heap once with its count.', 'Object.keys lists the letters in the order they first appeared.', 'for…in over the object gives the same keys.', 'Loading a priority queue from a frequency table.'),
      N(39, 'Pushes [count, letter].', 'The heap orders letters by how many copies are left.', 'Builds the pair and calls push.', 'Pushing the letter alone would need the counts looked up in every comparison.', 'Inserting with a composite key.'),
      N(41, 'Repeats while at least two different letters remain.', 'Writing two different letters per round keeps neighbours apart.', 'Compares the heap size with 2.', 'Taking one letter per round needs a separate "previous letter" hold-back.', 'The main loop of a greedy two-at-a-time schedule.'),
      N(42, 'Pops the most frequent letter into a.', 'The letter with the most copies is the hardest to place, so it goes first.', 'pop returns [count, letter] and repairs the heap.', 'Choosing a less frequent letter could leave the frequent one crowded at the end.', 'A greedy choice by largest remaining count.'),
      N(43, 'Pops the next most frequent letter into b.', 'It is different from a, so writing a then b is safe.', 'A second pop on the repaired heap.', 'Peeking would leave it in the heap twice after the push-back.', 'A greedy choice by second-largest count.'),
      N(44, 'Writes a\'s letter, then b\'s letter.', 'b differs from a, and the next round starts with a letter different from b.', 'String concatenation of the two letters.', 'Writing b first could put b next to the previous round\'s b.', 'Emitting a greedy pair.'),
      N(45, 'Checks whether a still has copies left.', 'Only letters with copies remaining go back into the heap.', 'a[0] is its count before this round.', 'Pushing zero counts would fill the heap with dead letters.', 'Returning a partially used item.'),
      N(46, 'Pushes a back with one copy less.', 'It may be needed again in a later round.', 'Builds [count - 1, letter] and calls push.', 'Changing the count in place would break the heap order.', 'Returning a partially used item.'),
      N(48, 'Checks whether b still has copies left.', 'Only letters with copies remaining go back into the heap.', 'b[0] is its count before this round.', 'Pushing zero counts would fill the heap with dead letters.', 'Returning a partially used item.'),
      N(49, 'Pushes b back with one copy less.', 'It may be needed again in a later round.', 'Builds [count - 1, letter] and calls push.', 'Changing the count in place would break the heap order.', 'Returning a partially used item.'),
      N(52, 'Checks whether exactly one letter is left over.', 'A single letter cannot be paired, so it can only go at the very end.', 'The loop ended with zero or one heap entries.', 'Ignoring it would drop letters from the answer.', 'Handling the tail of a pairing loop.'),
      N(53, 'Checks whether that letter has more than one copy.', 'Two copies of the same letter would have to touch, so no arrangement exists.', 'heap[0][0] is its remaining count.', 'Appending all copies anyway would produce equal neighbours.', 'Detecting an impossible schedule.'),
      N(54, 'Reports that no arrangement exists.', 'The problem asks for an empty string in that case.', 'Returns the empty string at once.', 'Returning the partial out would be a wrong answer.', 'Failing fast on an impossible input.'),
      N(56, 'Appends the last single letter.', 'Its one copy differs from the final letter written, so it fits at the end.', 'Concatenates heap[0][1] to out.', 'Putting it at the front could touch the first letter if equal.', 'Finishing a greedy schedule.'),
      N(58, 'Returns the arrangement.', 'Every letter has been written with no equal neighbours.', 'out is a string of length n.', 'Returning the letters as an array would not match the output type.', 'The end of a greedy schedule.'),
    ],
    complexity: { time: 'O(n log k)', space: 'O(k)', reason: 'Each of the n letters is written once, costing at most a pop and a push on a heap of k distinct letters; the heap and count table hold k entries.' },
  },
  optimal: {
    name: 'Most frequent letter on even slots, the rest after',
    idea: 'If the most frequent letter has more than ceil(n / 2) copies, no arrangement exists. Otherwise write it on slots 0, 2, 4, … first, then pour every other letter into the remaining even slots and, once they run out, into the odd slots 1, 3, 5, …. Copies of one letter always land two apart, so no two neighbours can match.',
    watch: ['ch', 'count', 'out', 'top', 'pos', 'c'],
    listing: `function solve({ s }) {
  const count = new Array(26).fill(0);
  const out = new Array(s.length).fill('');
  let top = 0;
  let pos = 0;
  for (const ch of s) {
    count[ch.charCodeAt(0) - 97]++;
  }
  for (let c = 1; c < 26; c++) {
    if (count[c] > count[top]) {
      top = c;
    }
  }
  if (count[top] > Math.ceil(s.length / 2)) {
    return '';
  }
  while (count[top] > 0) {
    out[pos] = String.fromCharCode(97 + top);
    count[top]--;
    pos += 2;
  }
  for (let c = 0; c < 26; c++) {
    while (count[c] > 0) {
      if (pos >= s.length) {
        pos = 1;
      }
      out[pos] = String.fromCharCode(97 + c);
      count[c]--;
      pos += 2;
    }
  }
  return out.join('');
}`,
    notes: [
      header,
      N(2, 'Makes 26 letter counters, all zero.', 'Only lowercase letters appear, so a fixed array indexed by letter is enough.', 'Index 0 is a, index 25 is z.', 'An object or Map also works and handles any alphabet.', 'Counting over a small fixed alphabet.'),
      N(3, 'Makes the answer slots, all empty.', 'Letters are written into chosen positions, not appended in order.', 'An array of n empty strings.', 'Building a string by appending cannot skip a slot.', 'Filling positions out of order.'),
      N(4, 'Prepares top, the most frequent letter.', 'That letter is the hardest to place and decides whether an answer exists.', 'An index into count, starting at a.', 'Sorting letters by count would also find it in O(k log k).', 'Finding the dominant item.'),
      N(5, 'Starts the write position at slot 0.', 'The most frequent letter takes slots 0, 2, 4, … first.', 'A slot index that jumps by 2.', 'Starting at slot 1 would leave slot 0 to a letter that might need it more.', 'Interleaving by stride 2.'),
      N(6, 'Visits every letter of s.', 'Each occurrence must be counted.', 'for…of over a string gives one character at a time.', 'A counting loop with s[i] is the same.', 'Building a frequency table.'),
      N(7, 'Adds one to this letter\'s counter.', 'The counts decide feasibility and how many slots each letter takes.', 'charCodeAt(0) - 97 turns a…z into 0…25.', 'A Map keyed by the letter avoids the arithmetic.', 'Building a frequency table.'),
      N(9, 'Visits letters b to z to find the most frequent.', 'top starts at a, so the scan compares the rest against it.', 'A counting loop over the alphabet.', 'Math.max on counts would give the count but not the letter.', 'A linear scan for the maximum.'),
      N(10, 'Checks whether letter c is more frequent than top.', 'Only a strictly larger count changes the most frequent letter.', 'Compares two counters.', 'Using >= would prefer later letters on a tie; either is correct.', 'Updating a running maximum.'),
      N(11, 'Makes c the most frequent letter so far.', 'It has more copies than any letter before it.', 'Stores the index.', 'Storing the count alone would lose which letter it is.', 'Updating a running maximum.'),
      N(14, 'Checks whether the most frequent letter has too many copies.', 'Copies must be at least two slots apart, so at most ceil(n / 2) fit.', 'Compares its count with Math.ceil(n / 2).', 'Trying to build and failing later would waste work.', 'A counting test that decides feasibility up front.'),
      N(15, 'Reports that no arrangement exists.', 'The problem asks for an empty string in that case.', 'Returns the empty string at once.', 'Returning the input would be a wrong answer.', 'Failing fast on an impossible input.'),
      N(17, 'Writes the most frequent letter while copies remain.', 'Placing it first, on every other slot, keeps its copies apart.', 'Loops while its counter is above 0.', 'Mixing it with other letters first could crowd it later.', 'Placing the hardest item first.'),
      N(18, 'Writes the letter into slot pos.', 'pos is the next free even slot.', 'String.fromCharCode(97 + top) turns the index back into a letter.', 'Keeping a list of letters avoids the conversion.', 'Filling a slot of the answer.'),
      N(19, 'Uses up one copy of the letter.', 'Its counter must reach 0 before moving on.', 'Subtracts 1 from its count.', 'Counting written copies separately is the same.', 'Consuming a counted item.'),
      N(20, 'Moves to the slot two places on.', 'Slots two apart can never be neighbours.', 'Adds 2 to pos, skipping one slot.', 'Adding 1 would put copies side by side.', 'Interleaving by stride 2.'),
      N(22, 'Visits every letter a to z for the rest of the slots.', 'All remaining letters must be placed somewhere.', 'A counting loop over the alphabet; top\'s counter is already 0.', 'Visiting in count order is not needed: each letter fills slots two apart.', 'Distributing the remaining items.'),
      N(23, 'Writes letter c while copies remain.', 'Each copy takes the next free slot.', 'Loops while its counter is above 0.', 'Writing all copies at once with a slice would hide the wrap to odd slots.', 'Distributing one item\'s copies.'),
      N(24, 'Checks whether the even slots are used up.', 'After the last even slot, writing continues at the odd slots.', 'pos past the end means no even slot is left.', 'Checking pos === s.length misses the case pos = s.length + 1.', 'Wrapping from even to odd slots.'),
      N(25, 'Switches to slot 1.', 'The odd slots 1, 3, 5, … are the second pass.', 'Sets pos to 1, the first odd slot.', 'Starting at 0 again would overwrite letters already placed.', 'Wrapping from even to odd slots.'),
      N(27, 'Writes letter c into slot pos.', 'Copies of c sit two apart, or one at the end of the evens and one at slot 1, far from each other.', 'String.fromCharCode(97 + c) turns the index back into a letter.', 'Appending would lose the stride.', 'Filling a slot of the answer.'),
      N(28, 'Uses up one copy of letter c.', 'Its counter must reach 0 before moving on.', 'Subtracts 1 from its count.', 'Counting written copies separately is the same.', 'Consuming a counted item.'),
      N(29, 'Moves to the slot two places on.', 'Copies of the same letter stay two apart.', 'Adds 2 to pos, skipping one slot.', 'Adding 1 would put copies side by side.', 'Interleaving by stride 2.'),
      N(32, 'Returns the filled slots as a string.', 'Every slot holds a letter and no neighbours match.', 'join(\'\') glues the slots together.', 'Returning the array would not match the output type.', 'The end of a stride fill.'),
    ],
    complexity: { time: 'O(n + k)', space: 'O(k)', reason: 'Counting reads the n letters once, the scans visit the k = 26 counters, and each letter is written once; besides the n-slot answer only the k counters are kept.' },
  },
  teaching: {
    statement: 'Rearrange the letters of a string s so that no two neighbouring letters are the same. Return any such arrangement, or an empty string if it cannot be done.',
    inputFormat: 's: lowercase letters a–z.',
    outputFormat: 'A string using exactly the letters of s with no two equal neighbours, or "" if none exists.',
    intuition: 'Only the most frequent letter can make the task impossible: with n letters there are ceil(n / 2) slots that are pairwise non-adjacent (0, 2, 4, …). If that letter fits there, writing it on every other slot first and pouring the rest into the leftover slots keeps every letter\'s copies apart.',
    bruteForce: 'Search arrangements letter by letter, skipping equal neighbours and repeated letters, backing up on dead ends: exponential, O(n × n!) in the worst case.',
    optimal: 'Count letters; fail if the top count exceeds ceil(n / 2); otherwise fill even slots with the top letter, then the remaining letters into even then odd slots: O(n + k) time. A max-heap that writes the two most frequent letters per round, O(n log k), is the common middle step.',
    edgeCases: ['A single letter: it is already a valid arrangement.', 'A letter with exactly ceil(n / 2) copies (n odd): it must take every even slot, including both ends.', 'A letter with more than ceil(n / 2) copies: the answer is "".', 'All letters different: any order works.'],
    mistakes: ['Using n / 2 instead of ceil(n / 2) as the limit, which rejects valid odd-length inputs.', 'In the heap version, popping one letter at a time without holding back the previous one, which can place it twice in a row.', 'Filling odd slots first, which can leave the most frequent letter without room.'],
    hints: ['Which letter, if any, can make the task impossible? How many copies of it can fit?', 'If you write one letter on slots 0, 2, 4, …, can two of its copies ever touch?'],
    interview: 'Lead with the counting argument (max count ≤ ceil(n / 2)), then either the max-heap greedy (pop two, push back) or the even-slot fill. Mention that "any valid answer" means a checker, not string comparison, is needed to test it.',
  },
  examples: [
    { name: 'Dominant letter just fits', raw: { s: 'aaabc' }, why: 'a has 3 copies and ceil(5 / 2) = 3, so a must take slots 0, 2 and 4; b and c fill the gaps.' },
    { name: 'Impossible', raw: { s: 'aaab' }, why: 'a has 3 copies but only ceil(4 / 2) = 2 non-touching slots exist, so the answer is "".' },
    { name: 'One letter', raw: { s: 'z' }, why: 'The smallest case: a single letter has no neighbours, so it is its own answer.' },
    { name: 'Wrap to odd slots', raw: { s: 'aabbcc' }, why: 'After a takes slots 0 and 2, b fills slot 4, then the even slots run out and b and c continue on slots 1, 3 and 5.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const letters = rand() < 0.5 ? 'aab' : rand() < 0.5 ? 'abc' : 'abcdz';
    return { s: randWord(rand, n, letters) };
  },
});
