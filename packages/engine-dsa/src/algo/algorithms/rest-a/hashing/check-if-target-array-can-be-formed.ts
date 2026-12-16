import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly arr1: number[];
  readonly arr2: number[];
  readonly updates: number[];
}

const header = solveNote(
  'answers whether some choice of positions for the fixed updates turns arr1 into arr2',
  'arr1, arr2 and updates',
  'A plain function is enough; the answer is one true or false.',
  'Replaying a log of writes whose targets were lost, to see if it can explain the final state.',
);

export const checkIfTargetArrayCanBeFormed = problem<In, boolean>({
  id: 'check-if-target-array-can-be-formed',
  title: 'Check If Target Array Can Be Formed',
  source: restCredit(1168, 'Check If Target Array Can Be Formed', [
    page('TakeUForward practice page: "Check If Target Array Can Be Formed"', 'https://takeuforward.org/practice/dsa/check-if-target-array-can-be-formed'),
  ]),
  family: 'hashing',
  catalogueIds: ['t1168'],
  fields: [
    { name: 'arr1', label: 'Start array arr1', hint: 'Whole numbers from 1 to 20, separated by commas. 1 to 4 of them.' },
    { name: 'arr2', label: 'Target array arr2', hint: 'Same length as arr1, whole numbers from 1 to 20.' },
    { name: 'updates', label: 'Update values, in order', hint: 'Whole numbers from 1 to 20. 1 to 3 of them.' },
  ],
  limits: 'arr1 and arr2: 1–4 numbers each (same length), updates: 1–3 numbers, every value 1–20. (The original allows 200,000 of each and values up to 10^9; the small sizes keep the try-every-position search readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr1'], 'arr1', { min: 1, max: 4, lo: 1, hi: 20 });
    if (!a.ok) return a;
    const b = intList(raw['arr2'], 'arr2', { min: 1, max: 4, lo: 1, hi: 20 });
    if (!b.ok) return b;
    if (b.input.length !== a.input.length) return { ok: false, errors: [{ field: 'arr2', message: `arr2 has ${S(b.input.length)} numbers but arr1 has ${S(a.input.length)}; they must be the same length.` }] };
    const u = intList(raw['updates'], 'updates', { min: 1, max: 3, lo: 1, hi: 20 });
    if (!u.ok) return u;
    return { ok: true, input: { arr1: a.input, arr2: b.input, updates: u.input } };
  },
  oracle({ arr1, arr2, updates }) {
    let states = new Set<string>([arr1.join(',')]);
    for (const u of updates) {
      const next = new Set<string>();
      for (const s of states) {
        const parts = s.split(',');
        parts.forEach((_, i) => next.add(parts.map((x, k) => (k === i ? S(u) : x)).join(',')));
      }
      states = next;
    }
    return states.has(arr2.join(','));
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['cur'])) {
      const marks: Record<string, number> = {};
      if (typeof v['c'] === 'number' && v['c'] < input.arr1.length) marks['c'] = v['c'];
      return arrayViz(v['cur'] as number[], { marks, highlight: Object.values(marks) });
    }
    const table = v['have'] instanceof Map ? (v['have'] as Map<number, number>) : new Map<number, number>();
    const i = typeof v['i'] === 'number' && v['i'] < input.arr2.length ? v['i'] : null;
    return hashViz(input.arr2, table, i, i === null ? null : S(input.arr2[i]));
  },
  brute: {
    name: 'Try every position for every update',
    idea: 'Walk through the updates in order and, for each one, try writing it at every index, undoing the write afterwards. When all updates are placed, compare with arr2. With n positions and m updates that is n^m complete plans.',
    watch: ['cur', 'j', 'c', 'old', 'ok'],
    listing: `function solve({ arr1, arr2, updates }) {
  const cur = arr1.slice();
  function tryFrom(j) {
    if (j === updates.length) {
      return cur.every((x, i) => x === arr2[i]);
    }
    for (let c = 0; c < cur.length; c++) {
      const old = cur[c];
      cur[c] = updates[j];
      const ok = tryFrom(j + 1);
      cur[c] = old;
      if (ok) {
        return true;
      }
    }
    return false;
  }
  return tryFrom(0);
}`,
    notes: [
      header,
      N(2, 'Copies arr1 into cur, the array the updates will be written into.', 'The search writes and undoes values, so it needs its own working array.', 'slice makes a shallow copy of the numbers.', 'Writing into arr1 directly would work too but would change the input.', 'Any backtracking search that edits a shared state and restores it.'),
      N(3, 'Defines tryFrom(j): can updates j onwards be placed so cur ends as arr2?', 'Each update has the same question to answer, so one recursive helper covers all.', 'j is the index of the next update to place; cur holds the writes so far.', 'An explicit stack of choices would do the same without recursion.', 'Backtracking where every step picks one of a few options.'),
      N(4, 'Checks whether every update has been placed.', 'Once all writes are done, the array is final and can be compared.', 'j equals the number of updates exactly when none are left.', 'Checking earlier for a mismatch is not safe: a later write can still fix it.', 'The base case of a recursion over a list.'),
      N(5, 'Returns whether the finished array equals arr2 position by position.', 'This is one complete plan; it either produces the target or it does not.', 'every stops at the first index where cur and arr2 differ.', 'Joining both into strings and comparing also works but builds two strings.', 'Checking a finished candidate in an exhaustive search.'),
      N(7, 'Tries each index c as the target of update j.', 'The positions are free to choose, so every one of them must be tried.', 'c runs over every index of cur, 0 to n - 1.', 'Skipping indices whose value already equals the update would miss useful overwrites.', 'Enumerating the choices at one level of a search.'),
      N(8, 'Remembers the value at index c before it is overwritten.', 'After trying this choice the write has to be undone for the next one.', 'old keeps a plain copy of the number at cur[c].', 'Copying the whole array per choice also works but costs O(n) each time.', 'Making a change reversible in backtracking.'),
      N(9, 'Writes update j at index c.', 'This is the choice being tried: update j lands on position c.', 'Assigns updates[j] into cur[c].', 'There is no other way to apply an update; only its position is chosen.', 'Applying the move under test in a search.'),
      N(10, 'Asks whether the remaining updates can finish the job from here.', 'The rest of the plan is the same question, one update shorter.', 'Recurses with j + 1 and stores the true/false answer in ok.', 'Returning the call directly would skip the undo on the next line.', 'The recursive step of backtracking.'),
      N(11, 'Restores the value that was at index c.', 'The next choice of c must start from the same array as this one did.', 'Puts old back into cur[c].', 'Restoring before the check keeps cur correct even when returning early.', 'Undoing a move after exploring it.'),
      N(12, 'Checks whether this choice led to the target.', 'One working plan is enough to answer true.', 'ok holds the answer of the recursive call.', 'Collecting every working plan is a different, larger question.', 'Stopping a search at the first success.'),
      N(13, 'Reports success up the chain of calls.', 'A plan was found, so no other choice needs trying.', 'Returns true from this call; callers return it in turn.', 'Continuing the loop would only waste work.', 'Short-circuiting a successful search.'),
      N(16, 'Reports that no position for update j can lead to arr2.', 'Every index was tried and none worked from this state.', 'Returns false after the loop ends.', 'Memoising states would avoid repeats but the state is the whole array.', 'The failure exit of a backtracking level.'),
      N(18, 'Starts the search with the first update.', 'All m updates still need a place.', 'Calls tryFrom(0) and returns its answer.', 'Nothing has to be prepared beyond the working copy.', 'Launching a recursive search.'),
    ],
    complexity: { time: 'O(n^m · n)', space: 'O(n + m)', reason: 'Each of the m updates tries n positions, giving n^m plans, each checked in O(n); the copy and the recursion depth take O(n + m).' },
  },
  optimal: {
    name: 'Count the values, then check the last update',
    idea: 'Every position where arr1 and arr2 differ needs its own update carrying arr2\'s value, so count the update values and spend one per such position. Unused updates can all be dumped on the position the last update writes, which only works if arr2 holds the last update\'s value somewhere.',
    watch: ['have', 'u', 'i', 'left', 'last'],
    listing: `function solve({ arr1, arr2, updates }) {
  const have = new Map();
  for (const u of updates) {
    have.set(u, (have.get(u) || 0) + 1);
  }
  for (let i = 0; i < arr1.length; i++) {
    if (arr1[i] !== arr2[i]) {
      const left = (have.get(arr2[i]) || 0) - 1;
      if (left < 0) {
        return false;
      }
      have.set(arr2[i], left);
    }
  }
  const last = updates[updates.length - 1];
  return arr2.includes(last);
}`,
    notes: [
      header,
      N(2, 'Creates have, a map from update value to how many updates carry it.', 'Which update fixes which position only matters through its value.', 'A Map keyed by value, starting empty.', 'An object would turn number keys into strings; a Map keeps them as numbers.', 'Counting a multiset before matching it against needs.'),
      N(3, 'Visits each update value u.', 'Every update value must be counted once.', 'for...of walks the updates array from first to last.', 'An index loop would work but the index is not needed here.', 'Building a frequency table.'),
      N(4, 'Adds one to the count of value u.', 'have must say how many updates can supply each value.', 'Reads the old count (0 if missing) and stores it plus one.', 'have.get(u) ?? 0 reads the same way; || 0 is fine because counts are never 0 here.', 'The standard counting step of a hash map.'),
      N(6, 'Visits each position i of the arrays.', 'Each position either already matches or needs an update.', 'i runs from 0 to n - 1 over arr1 and arr2 together.', 'Counting needs per value first and comparing maps after also works.', 'Comparing two arrays position by position.'),
      N(7, 'Checks whether position i still has the wrong value.', 'Only differing positions need an update with arr2\'s value to land last on them.', 'Compares arr1[i] with arr2[i].', 'Matching positions need nothing: they can be left untouched.', 'Finding the places a transformation must change.'),
      N(8, 'Takes one update with value arr2[i] off the count, into left.', 'This position consumes one update carrying exactly its target value.', 'Reads the count (0 if absent) and subtracts one.', 'Decrementing first and checking after keeps the code to one lookup.', 'Spending from a frequency table.'),
      N(9, 'Checks whether that value ran out.', 'A negative count means more positions need this value than updates supply it.', 'left < 0 only when the count was already 0.', 'Comparing need and supply maps at the end gives the same verdict.', 'Detecting a shortage while matching demand to supply.'),
      N(10, 'Answers false: some position can never get its target value.', 'No order or placement of the updates can create a value they do not carry.', 'Returns false straight away.', 'Finishing the scan first would only report the same failure later.', 'Failing fast when a requirement cannot be met.'),
      N(12, 'Stores the reduced count for value arr2[i].', 'Later positions needing the same value must see one fewer available.', 'Writes left back into the map.', 'Mutating a copy of the map is unnecessary; it is built here and used once.', 'Updating a frequency table after a use.'),
      N(15, 'Reads the value of the very last update into last.', 'The last write is never overwritten, so its value must survive into arr2.', 'Takes updates[m - 1].', 'Searching from the end of the updates is not needed: only this one write is forced.', 'Reasoning about the final, unavoidable step of a process.'),
      N(16, 'Answers whether arr2 contains last somewhere.', 'If it does, every spare update can be written there first and overwritten by the last one.', 'includes scans arr2 for the value.', 'Checking only differing positions would miss a matching unchanged position that can host the dumps.', 'Closing a feasibility check with its one global condition.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(m)', reason: 'Counting the updates is one pass over m values and matching the positions is one pass over n; the map holds at most m distinct values.' },
  },
  teaching: {
    statement: 'You start with an array arr1 and want to end with arr2 (same length). A list of update values is applied in order: each update overwrites one position of your choice with its value. You may choose any position for each update, even the same one many times, but every update must be applied and their order is fixed. Decide whether some choice of positions ends with exactly arr2.',
    inputFormat: 'arr1 and arr2: two lists of positive whole numbers of the same length. updates: a list of positive whole numbers, applied first to last.',
    outputFormat: 'true if arr2 can be reached, otherwise false.',
    intuition: 'A position that has to change needs some update with its target value to be the last write there, and two positions cannot share one update. Everything else is a spare update, and spares can be thrown at one position as long as the final update later fixes it. The final update is never overwritten, so arr2 must contain its value.',
    bruteForce: 'Try every position for every update in order (n^m plans) and compare each finished array with arr2: O(n^m · n).',
    optimal: 'Count update values in a hash map, spend one per position that differs (fail on a shortage), then check that arr2 contains the last update value: O(n + m).',
    edgeCases: ['arr1 already equals arr2 but the last update value appears nowhere in arr2: false, because that write cannot be hidden.', 'A single position (n = 1): the final value is the last update, so arr2[0] must equal it.', 'A single update (m = 1): it alone must fix the only differing position, or land on a position that already has its value.', 'Several positions need the same value: each needs its own update with that value.'],
    mistakes: ['Forgetting that the last update always stays visible, and answering true whenever the counts are enough.', 'Letting two differing positions share one update of the right value.', 'Requiring the last update to go to a position that differed; an unchanged position with the same value works too.'],
    hints: ['Which update can never be overwritten by a later one?', 'Where can an update that is not needed be written without leaving a trace?'],
    interview: 'Say the brute force aloud (n^m placements), then argue the two conditions: enough copies of each needed value, and the last update must match some target value. Prove sufficiency by the "dump spares under the last write" construction; interviewers like seeing why the conditions are enough, not only necessary.',
  },
  examples: [
    { name: 'One update fixes one position', raw: { arr1: '1, 2, 3', arr2: '1, 5, 3', updates: '5' }, why: 'The only differing position takes the only update, which is also the last one.' },
    { name: 'Two equal updates, two positions', raw: { arr1: '4, 4, 4, 4', arr2: '4, 7, 4, 7', updates: '7, 7' }, why: 'Both copies of 7 are needed; the brute force tries all 16 placements until one works.' },
    { name: 'Already equal, yet impossible', raw: { arr1: '1, 2', arr2: '1, 2', updates: '5' }, why: 'Nothing needs changing, but the forced write of 5 cannot be hidden: false.' },
    { name: 'Not enough copies', raw: { arr1: '1, 2, 3', arr2: '4, 4, 3', updates: '4, 9' }, why: 'Two positions need a 4 and only one update carries it, so the count runs out.' },
    { name: 'Spare update dumped and overwritten', raw: { arr1: '2, 6', arr2: '3, 6', updates: '8, 3' }, why: 'The 8 is written on position 0 first and the last update 3 covers it.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 4);
    const m = randInt(rand, 1, 3);
    const hi = rand() < 0.6 ? 4 : 20;
    const arr1 = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    const updates = Array.from({ length: m }, (): number => randInt(rand, 1, hi));
    const arr2 = arr1.slice();
    if (rand() < 0.6) {
      for (const u of updates) arr2[randInt(rand, 0, n - 1)] = u;
    } else {
      for (let i = 0; i < n; i++) if (rand() < 0.4) arr2[i] = randInt(rand, 1, hi);
    }
    return { arr1: arr1.join(', '), arr2: arr2.join(', '), updates: updates.join(', ') };
  },
});
