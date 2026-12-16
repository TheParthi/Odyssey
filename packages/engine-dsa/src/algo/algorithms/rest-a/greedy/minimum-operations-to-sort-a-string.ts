import type { Parsed } from '../../../types.js';
import { lower, randWord, textViz, type TextRow } from '../../basics/kit.js';
import { N, S, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the fewest "sort a proper substring" moves that sort s, or -1 when no number of moves can',
  's',
  'A plain function is enough; the answer is one number.',
  'Puzzles where a restricted move (here: never the whole string) must reach a target arrangement.',
);

/** All strings one move away: sort any substring of length at least 2 that is not the whole string. */
function moves(t: string): string[] {
  const out: string[] = [];
  for (let a = 0; a < t.length; a++) {
    for (let b = a + 2; b <= t.length; b++) {
      if (a === 0 && b === t.length) continue;
      out.push(t.slice(0, a) + [...t.slice(a, b)].sort().join('') + t.slice(b));
    }
  }
  return out;
}

export const minimumOperationsToSortAString = problem<In, number>({
  id: 'minimum-operations-to-sort-a-string',
  title: 'Minimum Operations to Sort a String',
  source: restCredit(1300, 'Minimum Operations to Sort a String', [
    page('TakeUForward practice page: "Minimum Operations to Sort a String"', 'https://takeuforward.org/practice/dsa/minimum-operations-to-sort-a-string'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1300'],
  fields: [{ name: 's', label: 'Text s', hint: 'Lowercase letters a–z, 1 to 4 of them.' }],
  limits: '1–4 lowercase letters. (The original allows up to 100,000; four keeps the breadth-first search over every reachable string traceable.)',
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', 4);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const goal = [...s].sort().join('');
    const best = new Map<string, number>([[s, 0]]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const [t, d] of [...best]) {
        for (const u of moves(t)) {
          const old = best.get(u);
          if (old === undefined || old > d + 1) {
            best.set(u, d + 1);
            changed = true;
          }
        }
      }
    }
    return best.get(goal) ?? -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const rows: TextRow[] = [];
    const cur = typeof v['cur'] === 'string' ? v['cur'] : input.s;
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const j = typeof v['j'] === 'number' ? v['j'] : null;
    const hot = i !== null && j !== null ? Array.from({ length: Math.max(0, Math.min(j, cur.length) - i) }, (_, k): number => i + k) : i !== null ? [i] : [];
    rows.push({ label: typeof v['cur'] === 'string' ? 'current' : 's', text: cur, hot });
    if (typeof v['next'] === 'string') rows.push({ label: 'after sort', text: v['next'], hot });
    if (typeof v['goal'] === 'string') rows.push({ label: 'goal', text: v['goal'] });
    if (typeof v['low'] === 'string' && typeof v['high'] === 'string') rows.push({ label: 'min, max', text: v['low'] + v['high'] });
    return textViz(rows);
  },
  brute: {
    name: 'Breadth-first search over strings',
    idea: 'Treat every arrangement of the letters as a node and every allowed sort as an edge. A breadth-first search from s reaches strings in order of the number of moves used, so the first time the sorted string comes out of the queue, its distance is the fewest moves.',
    watch: ['goal', 'dist', 'queue', 'head', 'cur', 'i', 'j', 'next'],
    listing: `function solve({ s }) {
  const goal = s.split('').sort().join('');
  const dist = new Map([[s, 0]]);
  const queue = [s];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head];
    head++;
    if (cur === goal) return dist.get(cur);
    for (let i = 0; i < cur.length; i++) {
      for (let j = i + 2; j <= cur.length; j++) {
        if (i === 0 && j === cur.length) continue;
        const next = cur.slice(0, i) + cur.slice(i, j).split('').sort().join('') + cur.slice(j);
        if (!dist.has(next)) {
          dist.set(next, dist.get(cur) + 1);
          queue.push(next);
        }
      }
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Computes the sorted target string, goal.', 'The search stops when it reaches this exact arrangement.', 'split into letters, sort them, join them back.', 'Counting letters and rebuilding the string also works in O(n).', 'Fixing the target state of a search.'),
      N(3, 'Records that s itself is reached after 0 moves.', 'The map doubles as the "already seen" set, so no string is queued twice.', 'A Map from string to its number of moves.', 'A Set for seen plus a level counter would also work.', 'Distance table of a breadth-first search.'),
      N(4, 'Puts s into the queue of strings to expand.', 'Breadth-first search expands strings in the order they were found.', 'An array used as a queue, read from the front.', 'Array.shift would also read the front but costs O(length) per call.', 'Starting a breadth-first search.'),
      N(5, 'Points head at the next string to take from the queue.', 'Moving an index is cheaper than removing items from the front.', 'head starts at 0 and only grows.', 'A linked list queue avoids keeping old items, at more code.', 'An index-based queue.'),
      N(6, 'Keeps going while unexpanded strings remain.', 'When the queue runs dry, every reachable string has been seen.', 'head < queue.length means there is something left.', 'Recursion would explore depth-first and not find the fewest moves directly.', 'The main loop of breadth-first search.'),
      N(7, 'Takes the next string, cur, from the queue.', 'Strings come out in order of how many moves reached them.', 'Reads queue[head].', 'Shift would remove it, at a higher cost.', 'Dequeuing in breadth-first search.'),
      N(8, 'Moves head past the string just taken.', 'The next pass must read the following string.', 'head++ adds one.', 'Folding this into the read with queue[head++] hides the step.', 'Advancing an index-based queue.'),
      N(9, 'Stops when cur is already sorted.', 'Breadth-first order means its recorded distance is the fewest moves.', 'Compares cur with goal and returns its distance from the map.', 'Checking when a string is first discovered would stop one level sooner.', 'Goal test in breadth-first search.'),
      N(10, 'Picks the start i of the substring to sort.', 'Any start position may begin a move.', 'i runs over every index of cur.', 'Limiting i to positions where a drop happens would prune moves.', 'Enumerating all moves from a state.'),
      N(11, 'Picks the end j (exclusive), at least two letters after i.', 'Sorting one letter changes nothing, so only lengths of 2 or more matter.', 'j runs from i + 2 to cur.length.', 'Including length-1 substrings would only add useless edges back to cur.', 'Enumerating substrings by start and end.'),
      N(12, 'Skips the whole string, which is not allowed.', 'The move must sort a proper substring, never all of s at once.', 'i = 0 with j = length covers everything, so continue.', 'Starting j below cur.length when i is 0 would encode the same rule.', 'Applying a rule that forbids one move.'),
      N(13, 'Builds the string after sorting letters i to j - 1.', 'This is the neighbour reached with one more move.', 'Keeps the part before i, sorts the middle, keeps the part from j on.', 'Sorting a copied array of letters in place is the same work.', 'Generating a neighbour state.'),
      N(14, 'Checks whether this neighbour is new.', 'A string seen before was already reached with no more moves.', 'dist.has looks the string up.', 'Allowing repeats would make the queue grow without bound.', 'The visited check of breadth-first search.'),
      N(15, 'Records the neighbour as one move further than cur.', 'It is first reached from cur, so this is its fewest moves.', 'dist.get(cur) + 1 stored under next.', 'Storing the parent too would let the moves be printed.', 'Setting a distance on discovery.'),
      N(16, 'Adds the neighbour to the back of the queue.', 'It will be expanded after every string that needs fewer moves.', 'queue.push appends it.', 'A stack instead of a queue would turn this into depth-first search.', 'Enqueuing in breadth-first search.'),
      N(21, 'Returns -1 when the sorted string was never reached.', 'Every reachable arrangement was tried and none was sorted.', 'Only happens for two unsorted letters, where no proper substring has length 2.', 'Throwing an error would not match the stated -1 answer.', 'Reporting an unreachable target.'),
    ],
    complexity: { time: 'O(n!·n³)', space: 'O(n!·n)', reason: 'Up to n! arrangements of the letters, each with about n²/2 moves that each cost O(n) to build; every arrangement is stored.' },
  },
  optimal: {
    name: 'Case analysis on the ends',
    idea: 'Sorted needs 0. With two unsorted letters nothing proper can help: -1. If s already starts with its smallest letter, sort everything after it; if it already ends with its largest, sort everything before it: 1 move. If the smallest letter appears anywhere before the last spot (or the largest anywhere after the first), one move brings it to the end that needs it: 2 moves. Otherwise 3.',
    watch: ['n', 'sorted', 'low', 'high', 'i'],
    listing: `function solve({ s }) {
  const n = s.length;
  let sorted = true;
  let low = s[0];
  let high = s[0];
  for (let i = 1; i < n; i++) {
    if (s[i] < s[i - 1]) sorted = false;
    if (s[i] < low) low = s[i];
    if (s[i] > high) high = s[i];
  }
  if (sorted) return 0;
  if (n === 2) return -1;
  if (s[0] === low || s[n - 1] === high) return 1;
  if (s.slice(0, n - 1).includes(low) || s.slice(1).includes(high)) return 2;
  return 3;
}`,
    notes: [
      header,
      N(2, 'Stores the length of s in n.', 'The two ends, index 0 and index n - 1, decide the answer.', 'Reads s.length once.', 'Writing s.length each time is fine but longer.', 'Any rule that looks at both ends of a sequence.'),
      N(3, 'Assumes s is sorted until a drop is seen.', 'A sorted string needs no moves at all.', 'A boolean flag the scan may clear.', 'Comparing s with its sorted copy costs a sort.', 'Checking order in one pass.'),
      N(4, 'Starts the smallest letter at s[0].', 'Whether the smallest letter already sits at the front decides the one-move case.', 'Every later letter will be compared with it.', "Starting at 'z' also works because every letter is at most z.", 'Running minimum.'),
      N(5, 'Starts the largest letter at s[0].', 'Whether the largest letter already sits at the back decides the one-move case.', 'Every later letter will be compared with it.', "Starting at 'a' also works because every letter is at least a.", 'Running maximum.'),
      N(6, 'Scans the letters after the first.', 'One pass gathers the order check, the minimum and the maximum together.', 'i runs from 1 to n - 1.', 'Three separate passes give the same values with more code.', 'A single combined scan.'),
      N(7, 'Clears sorted when a letter is smaller than the one before it.', 'Any such drop means s is not in order.', 'Compares neighbours; equal letters are still in order.', 'Breaking out here would skip the min and max updates.', 'Detecting an inversion between neighbours.'),
      N(8, 'Updates the smallest letter seen.', 'The answer depends on where the smallest letter sits.', 'Letters compare alphabetically with <.', 'Math.min only works on numbers, so a comparison is used.', 'Running minimum over characters.'),
      N(9, 'Updates the largest letter seen.', 'The answer depends on where the largest letter sits.', 'Letters compare alphabetically with >.', 'Tracking positions instead of letters would also work.', 'Running maximum over characters.'),
      N(11, 'Returns 0 when s is already sorted.', 'No move is needed.', 'Reads the flag from the scan.', 'Every later rule assumes s is not sorted, so this comes first.', 'Handling the trivial case early.'),
      N(12, 'Returns -1 for two letters out of order.', 'The only proper substrings are single letters, and sorting one letter changes nothing.', 'n = 2 and not sorted means no move can help.', 'A length-1 string is always sorted, so it never reaches here.', 'The impossible case of a restricted move.'),
      N(13, 'Returns 1 when one end is already right.', 'Smallest letter at the front: sort s[1..]. Largest at the back: sort s[..n-2]. Either finishes in one move.', 'Compares s[0] with low and s[n - 1] with high.', 'Trying all single moves would also find these, much more slowly.', 'Spotting a one-step finish.'),
      N(14, 'Returns 2 when a smallest letter is not stuck at the back, or a largest not stuck at the front.', 'Sorting s[..n-2] pulls a smallest letter to the front (or sorting s[1..] pushes a largest to the back), then one more move finishes.', 'includes searches the slice that leaves out the stuck end.', 'Searching for an index with indexOf and comparing positions is equivalent.', 'Two-step plans: fix one end, then sort the rest.'),
      N(15, 'Returns 3 in the remaining case.', 'The only largest letter is at the front and the only smallest at the back; each move can fix at most one of them, so 1 or 2 moves cannot finish, and 3 always do.', 'Reached only when every earlier test failed.', 'A search would confirm 3, but the argument makes it unnecessary.', 'The worst case of a case analysis.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One scan for order, minimum and maximum, plus two slices searched once; the slices are copies of length n - 1 (an index loop would make it O(1) memory).' },
  },
  teaching: {
    statement: 'You have a string of lowercase letters. One move picks a substring that is not the entire string and sorts its letters into alphabetical order. Return the fewest moves that leave the whole string sorted, or -1 if it can never be sorted this way.',
    inputFormat: 's: a string of lowercase letters a–z.',
    outputFormat: 'One number: the fewest moves, or -1.',
    intuition: 'A sort on everything except the first letter finishes the job whenever the first letter is already the smallest (and the mirror for the last letter). So the question is how many moves it takes to get one end right. The hardest string has its only largest letter at the front and its only smallest at the back: no move can repair both ends at once.',
    bruteForce: 'Breadth-first search over arrangements of the letters, with one edge per allowed sort; the first time the sorted string is reached gives the answer. Exponential in n.',
    optimal: 'Answer by cases in O(n): 0 if sorted; -1 if two letters out of order; 1 if s starts with its smallest or ends with its largest letter; 2 if a smallest letter appears before the last spot or a largest after the first; otherwise 3.',
    edgeCases: ['One letter → already sorted, 0.', 'Two letters in the wrong order → -1, because no proper substring has two letters.', 'Repeated smallest letter (one at the back, one in the middle) → 2, not 3.', 'Up to 100,000 letters in the original → any search is hopeless; the case analysis is linear.'],
    mistakes: ['Forgetting that the move may not cover the whole string, and answering 1 for every unsorted string.', 'Answering 1 for two letters out of order.', 'Checking only whether the first letter is the largest and missing a second copy of the largest letter elsewhere.'],
    hints: ['If the first letter is already the smallest, what single move finishes everything?', 'When can no single move fix either end? How many moves does it take then?'],
    interview: 'Start with the brute force as a model (states and moves), then argue the answer is at most 3 and classify which case applies. Prove the 3 case is tight: the first move leaves one end wrong.',
  },
  examples: [
    { name: 'Largest at the front, smallest at the back', raw: { s: 'dbca' }, why: 'The only d is first and the only a is last, so 3 moves are needed.' },
    { name: 'Two letters out of order', raw: { s: 'ba' }, why: 'No proper substring has length 2, so sorting is impossible: -1.' },
    { name: 'Last letter is already the largest', raw: { s: 'cabd' }, why: 'd is already last, so sorting the first three letters finishes in 1 move.' },
    { name: 'Smallest letter in the middle', raw: { s: 'cadb' }, why: 'The first and last letters are both wrong, but the a can be pulled to the front with one move: 2 moves.' },
    { name: 'Already sorted', raw: { s: 'aabc' }, why: 'Nothing to do: 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 4);
    return { s: randWord(rand, n, rand() < 0.5 ? 'abc' : 'abcdef') };
  },
});
