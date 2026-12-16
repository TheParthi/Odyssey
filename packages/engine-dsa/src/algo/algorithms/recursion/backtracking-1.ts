import { err, intList, intValue, randInt, word } from '../../inputs.js';
import type { AlgorithmDef, Approach, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * Backtracking, part 1 (Odyssey sheet positions 178–183): Combination Sum II, Subsets II,
 * Combination Sum III, Letter Combinations of a Phone Number, Palindrome Partitioning.
 * Each brute force enumerates every candidate answer and filters; each optimal listing is a
 * pruned backtracking search. (Position 179, Subsets I, is not here: see the report.)
 */

const S = String;
const show = (a: ReadonlyArray<number | string>): string => `[${a.join(', ')}]`;

/** Lexicographic order on number lists; a list comes before any longer list it starts. */
function lexNums(x: ReadonlyArray<number>, y: ReadonlyArray<number>): number {
  for (let k = 0; k < x.length && k < y.length; k++) {
    const d = (x[k] ?? 0) - (y[k] ?? 0);
    if (d !== 0) return d;
  }
  return x.length - y.length;
}

/** Lexicographic order on string lists, piece by piece. */
function lexStrs(x: ReadonlyArray<string>, y: ReadonlyArray<string>): number {
  for (let k = 0; k < x.length && k < y.length; k++) {
    const a = x[k] ?? '';
    const b = y[k] ?? '';
    if (a !== b) return a < b ? -1 : 1;
  }
  return x.length - y.length;
}

/** Every number list sorted inside, then the lists in lexicographic order, printed. */
function printLists(o: ReadonlyArray<ReadonlyArray<number>>, noun: string, none: string): string {
  const c = o.map((s) => [...s].sort((a, b) => a - b)).sort(lexNums);
  return c.length === 0 ? none : `${S(c.length)} ${noun}: ${c.map(show).join(' ')}`;
}

/** Every distinct multiset drawn from nums (each value at most as often as it appears). For the oracles. */
function allMultisets(nums: ReadonlyArray<number>): number[][] {
  const counts = new Map<number, number>();
  for (const v of nums) counts.set(v, (counts.get(v) ?? 0) + 1);
  const values = [...counts.keys()].sort((a, b) => a - b);
  let acc: number[][] = [[]];
  for (const v of values) {
    const next: number[][] = [];
    const most = counts.get(v) ?? 0;
    for (const base of acc) {
      for (let c = 0; c <= most; c++) next.push([...base, ...Array.from({ length: c }, () => v)]);
    }
    acc = next;
  }
  return acc;
}

interface CallNode {
  id: number;
  parent: number | null;
  label: string;
  note: string;
  state: 'active' | 'returned';
}

/** The live call stack and the tree of every call so far, for the `calls` picture. */
class CallTree {
  readonly tree: CallNode[] = [];
  readonly frames: string[] = [];
  readonly results: string[] = [];
  current: number | null = null;

  private nextId = 0;

  enter(frame: string, label: string, note: string): number {
    const id = this.nextId;
    this.nextId += 1;
    this.tree.push({ id, parent: this.current, label, note, state: 'active' });
    this.frames.push(frame);
    this.current = id;
    return id;
  }

  leave(id: number): void {
    this.frames.pop();
    const node = this.tree.find((x) => x.id === id);
    if (node !== undefined) {
      node.state = 'returned';
      this.current = node.parent;
    }
  }

  pic(): Viz {
    return { kind: 'calls', frames: this.frames, tree: this.tree, current: this.current, results: this.results };
  }

  /** Removes a returned leaf from the picture (a dead end), so big searches keep a readable, light tree. */
  drop(id: number): void {
    const at = this.tree.findIndex((x) => x.id === id);
    if (at >= 0 && !this.tree.some((x) => x.parent === id)) this.tree.splice(at, 1);
  }
}

const bitsOf = (mask: number, n: number): number[] => Array.from({ length: n }, (_, k) => k).filter((k) => ((mask >> k) & 1) === 1);

// ───────────────────────────── 178. Combination Sum II ─────────────────────────────

interface CS2 {
  readonly candidates: number[];
  readonly target: number;
}

const cs2Brute: Approach<CS2, number[][]> = {
  key: 'brute',
  name: 'Try every group, keep the new ones that hit the target',
  idea: 'Sort the candidates, then read every number from 0 to 2ⁿ − 1 as a bit mask that picks a group. Keep a group when it adds up to the target and its values have not been kept before. All 2ⁿ groups are summed, even hopeless ones.',
  listing: `function solve({ candidates, target }) {
  const a = [...candidates].sort((x, y) => x - y);
  const seen = new Set(), out = [];
  for (let mask = 0; mask < 2 ** a.length; mask++) {
    const pick = a.filter((_, k) => (mask >> k) & 1);
    const sum = pick.reduce((s, v) => s + v, 0);
    if (sum !== target) continue;
    const key = pick.join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(pick);
  }
  out.sort((x, y) => (x.join() < y.join() ? -1 : 1));
  return out;
}`,
  syntaxLines: [12, 15],
  notes: [
    N(1, 'Declares solve, which lists every distinct group of candidates that adds up to target.', 'The playground and the tests call solve with the parsed candidates and target.', 'The input object is destructured so both fields can be used by name.', 'A plain loop over bit masks keeps the brute force easy to check by hand.', 'A first, obviously-correct answer before writing a smarter search.'),
    N(2, 'Sorts a copy of the candidates from small to large.', 'Every group picked from a sorted list comes out sorted, so equal groups print the same.', 'The spread copies the list; the comparator orders numbers by value, not as text.', 'Sorting each group afterwards would also work, but costs a sort per group.', 'Making equal multisets look identical before comparing them.'),
    N(3, 'Creates the set of groups already kept and the answer list.', 'Two different masks can pick the same values when the input has repeats.', 'A Set of text keys answers "seen before?" in constant time on average.', 'Comparing every new group with every kept one also works but costs a pass each time.', 'Removing duplicate results produced by an enumeration.'),
    N(4, 'Counts mask from 0 up to 2ⁿ − 1, one number per possible group.', 'Each of the n candidates is either in or out, so there are exactly 2ⁿ groups.', 'Bit k of mask says whether a[k] is in the group.', 'Recursion over in/out choices enumerates the same groups; a counter is shorter.', 'Enumerating all subsets of a small set (n up to about 20).'),
    N(5, 'Builds the group that this mask picks.', 'The group is needed to add it up and to remember it.', 'filter keeps a[k] exactly when bit k of mask is 1.', 'A loop with push does the same work in more lines.', 'Turning a bit mask back into the items it selects.'),
    N(6, 'Adds up the picked values.', 'Only groups whose total equals the target are answers.', 'reduce starts at 0 and adds each value in turn.', 'Keeping a running sum across masks is possible with Gray codes, but much harder to read.', 'Checking a candidate answer against a numeric goal.'),
    N(7, 'Moves on when the total is not the target.', 'A group with the wrong total is not an answer, whatever its values.', 'continue jumps straight to the next mask.', 'Wrapping the rest of the body in an if would nest it one level deeper.', 'Filtering an enumeration down to the valid answers.'),
    N(8, 'Turns the group into a text key such as "1,2,3".', 'A Set compares arrays by identity, so equal groups need an equal key.', 'join puts commas between the values; the list is sorted, so equal groups give equal keys.', 'JSON.stringify would work as a key too, with a little more text.', 'Using a list as a map or set key.'),
    N(9, 'Skips a group whose values were already kept.', 'The answer must not list the same combination twice.', 'has looks the key up in the set of kept groups.', 'Removing duplicates at the very end would also work, with a second pass.', 'Keeping only the first copy of each distinct result.'),
    N(10, 'Remembers this group as kept.', 'A later mask that picks the same values must be recognised as a repeat.', 'add puts the key into the set.', 'Nothing simpler: the set is the memory of what was kept.', 'The "mark as seen" half of a seen-set filter.'),
    N(11, 'Adds the group to the answers.', 'It hits the target and has not been listed before.', 'push appends the picked array itself; it is a fresh array for every mask.', 'Copying would be wasted work, since nothing changes pick afterwards.', 'Collecting the results of a filtered enumeration.'),
    N(13, 'Sorts the answers into increasing order.', 'Masks are visited in counting order, which is not the order the answer is expected in.', 'Values here are single digits, so comparing the joined text orders the groups like numbers.', 'With larger values a comparator that walks both lists number by number is needed.', 'Putting enumerated results into a required order.'),
    N(14, 'Returns the answers.', 'Every group has been tried, and each distinct hit kept once.', 'A plain return of the sorted list.', 'Nothing else is left to compute.', 'The end of an enumerate-then-filter solution.'),
  ],
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(n · 2ⁿ)', reason: 'All 2ⁿ masks are tried and each one builds and sums a group of up to n values; the set can hold many keys.' },
  run({ candidates, target }, t) {
    const a = [...candidates].sort((x, y) => x - y);
    t.emit('sort', 2, `Sorted copy: ${show(a)}. Any group picked from it is already in increasing order.`, arrayViz(a), [['a', a]]);
    const seen = new Set<string>();
    const out: number[][] = [];
    t.emit('init', 3, 'No groups kept yet, and no group has been seen.', arrayViz(a), [['out', out]]);
    for (let mask = 0; mask < 2 ** a.length; mask++) {
      const idx = bitsOf(mask, a.length);
      const pic = () => arrayViz(a, { highlight: idx });
      t.emit('mask', 4, `mask = ${S(mask)}: the 1 bits are at ${idx.length === 0 ? 'no index' : `index ${idx.join(', ')}`}.`, pic(), [['mask', mask]]);
      const pick = idx.map((k) => a[k] ?? 0);
      t.emit('pick', 5, `This mask picks the group ${show(pick)}.`, pic(), [['mask', mask], ['pick', pick]]);
      const sum = pick.reduce((s, v) => s + v, 0);
      t.emit('sum', 6, `The group adds up to ${S(sum)}.`, pic(), [['pick', pick], ['sum', sum]]);
      t.emit('test', 7, sum !== target ? `${S(sum)} is not the target ${S(target)}: skip this group.` : `${S(sum)} equals the target ${S(target)}: check it is new.`, pic(), [['sum', sum]]);
      if (sum !== target) continue;
      const key = pick.join(',');
      t.emit('key', 8, `Its key is the text "${key}".`, pic(), [['key', key]]);
      if (seen.has(key)) {
        t.emit('repeat', 9, `"${key}" was kept already (repeated values gave the same group again): skip it.`, pic(), [['key', key]]);
        continue;
      }
      t.emit('new', 9, `"${key}" has not been seen before.`, pic(), [['key', key]]);
      seen.add(key);
      t.emit('mark', 10, `Remember "${key}" so a repeat of it is skipped.`, pic(), [['key', key]]);
      out.push(pick);
      t.emit('keep', 11, `Keep ${show(pick)}. ${S(out.length)} answer(s) so far.`, pic(), [['out', out]]);
    }
    out.sort(lexNums);
    t.emit('order', 13, `Put the ${S(out.length)} answer(s) in increasing order.`, arrayViz(a), [['out', out]]);
    t.emit('return', 14, out.length === 0 ? `No group adds up to ${S(target)}; return an empty list.` : `Return the ${S(out.length)} combination(s).`, arrayViz(a), [['out', out]]);
    return out;
  },
};

export const combinationSumII: AlgorithmDef<CS2, number[][]> = {
  id: 'combination-sum-ii',
  title: 'Combination Sum II',
  source: credit(111, 'Combination Sum II', 178, 'combination-sum-ii'),
  family: 'recursion',
  catalogueIds: ['t0111'],
  fields: [
    { name: 'candidates', label: 'Candidates', hint: '1 to 8 whole numbers from 1 to 9, commas between. Repeats are allowed.' },
    { name: 'target', label: 'Target', hint: 'A whole number from 1 to 20.' },
  ],
  limits: '1–8 candidates, each 1–9; target 1–20. (The original allows up to 100 candidates up to 50 and a target up to 30; these limits keep the brute force and the call tree readable.)',
  parse(raw) {
    const c = intList(raw['candidates'], 'candidates', { min: 1, max: 8, lo: 1, hi: 9 });
    if (!c.ok) return c;
    const tg = intValue(raw['target'], 'target', 1, 20);
    if (!tg.ok) return tg;
    return { ok: true, input: { candidates: c.input, target: tg.input } };
  },
  optimalName: 'Sorted backtracking that skips equal values and stops early',
  approaches: [cs2Brute],
  listing: `function solve({ candidates, target }) {
  const a = [...candidates].sort((x, y) => x - y);
  const out = [], picked = [];
  function go(start, left) {
    if (left === 0) {
      out.push([...picked]);
      return;
    }
    for (let i = start; i < a.length; i++) {
      if (i > start && a[i] === a[i - 1]) continue;
      if (a[i] > left) break;
      picked.push(a[i]);
      go(i + 1, left - a[i]);
      picked.pop();
    }
  }
  go(0, target);
  return out;
}`,
  syntaxLines: [8, 15, 16, 19],
  notes: [
    N(1, 'Declares solve, which lists every distinct group of candidates that adds up to target.', 'The playground and the tests call solve with the parsed candidates and target.', 'The input object is destructured so both fields can be used by name.', 'A nested helper does the searching; solve only prepares the data and returns.', 'Any "list every combination" search problem.'),
    N(2, 'Sorts a copy of the candidates from small to large.', 'Sorting puts equal values side by side and lets a value that is too big end the loop at once.', 'The spread copies the list so the caller\'s array is untouched; the comparator orders by value.', 'Without sorting, repeats would need a set of seen groups, which costs time and memory.', 'Before any backtracking that has to skip repeated choices.'),
    N(3, 'Creates the answer list and the group being built.', 'picked is the combination along the current path of choices.', 'Both start empty; picked is shared by every call and changed in place.', 'One shared array with push and pop avoids copying a new array into every call.', 'Any backtracking search that builds a result step by step.'),
    N(4, 'Defines the search step: choose the next number from index start onward.', 'Each call adds one more number, always from further right, so no group is built twice in another order.', 'start is the first index allowed; left is how much of the target is still missing.', 'Passing left down saves adding up picked again in every call.', 'Combination searches where order inside a group does not matter.'),
    N(5, 'Checks whether nothing is left to reach.', 'left equal to 0 means the picked numbers add up to exactly the target.', 'All candidates are positive, so left never drops below 0 (the break on line 11 sees to that).', 'Checking the sum of picked here would repeat work that left already did.', 'The success test of a target-sum search.'),
    N(6, 'Records a copy of the finished group.', 'picked keeps changing as the search backs up, so the answer needs its own copy.', '[...picked] copies the current values into a new array.', 'Pushing picked itself would leave every answer pointing at one array that ends up empty.', 'Saving a result out of shared backtracking state.'),
    N(7, 'Returns from a completed group.', 'Adding anything more would overshoot, since every candidate is at least 1.', 'Control goes back to the caller, which undoes its last pick.', 'An early return reads better than an else around the loop.', 'Ending a branch of a recursion.'),
    N(9, 'Tries each remaining index as the next number of the group.', 'The next number may be any candidate to the right of the last one picked.', 'i runs from start to the end; each value of i is one branch of the search.', 'Choosing "take or skip" for every index also works, but makes skipping repeats harder.', 'Combination generation in increasing index order.'),
    N(10, 'Skips a value equal to the one just tried at this same depth.', 'Starting this slot with the same value again would rebuild exactly the same groups.', 'i > start keeps the first copy allowed; only later copies at this depth are skipped.', 'Skipping here, before recursing, cuts whole branches instead of removing repeats afterwards.', 'Subsets II, Permutations II, any search over a list with repeats.'),
    N(11, 'Stops the loop when this value is bigger than what is left.', 'The list is sorted, so every later value is at least as big and cannot fit either.', 'break leaves the loop at once instead of trying the rest.', 'continue would still be correct, but would test every larger value for nothing.', 'Pruning a search on sorted input.'),
    N(12, 'Adds a[i] to the group.', 'This is the choice being explored on this branch.', 'push appends to the shared picked array.', 'Passing a new array down would avoid the undo, at the cost of a copy per call.', 'The "choose" step of choose, explore, unchoose.'),
    N(13, 'Searches for the rest of the group after index i.', 'Each candidate may be used once, so the next pick starts at i + 1.', 'The amount still missing shrinks by a[i].', 'Starting again at i would allow reusing a[i], which is Combination Sum I.', 'The "explore" step of a backtracking search.'),
    N(14, 'Removes a[i] again.', 'The next value of i must start from the same group this call began with.', 'pop removes exactly what line 12 added.', 'Undoing in place is what makes one shared array safe.', 'The "unchoose" step of backtracking.'),
    N(17, 'Starts the search at index 0 with the whole target missing.', 'Nothing has been picked yet, and any candidate may come first.', 'One top-level call; it returns when every branch is explored.', 'Starting at 0 and moving right keeps each group in sorted order.', 'Kicking off a recursive search.'),
    N(18, 'Returns every combination found.', 'Each one was recorded when its sum reached the target exactly.', 'They come out in increasing order because the candidates were sorted and tried left to right.', 'No extra sort is needed, unlike in the brute force.', 'The end of a backtracking enumeration.'),
  ],
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(n)', reason: 'In the worst case every group is explored and copying one costs up to n, but skipping repeats and stopping at too-big values prune most branches. The recursion and picked hold at most n numbers.' },
  run({ candidates, target }, t) {
    const a = [...candidates].sort((x, y) => x - y);
    const c = new CallTree();
    const out: number[][] = [];
    const picked: number[] = [];
    t.emit('sort', 2, `Sorted copy: ${show(a)}. Equal values now sit together and later values are never smaller.`, c.pic(), [['a', a]]);
    t.emit('init', 3, 'No combinations yet, and nothing picked.', c.pic(), [['picked', picked]]);
    const go = (start: number, left: number): void => {
      const id = c.enter(`go(${S(start)}, ${S(left)})`, S(left), show(picked));
      const vars = (i: number | null) => [['start', start], ['left', left], ['i', i ?? '—'], ['picked', [...picked]]] as const;
      t.emit('call', 4, `Call go(${S(start)}, ${S(left)}): ${show(picked)} picked, ${S(left)} still missing.`, c.pic(), vars(null));
      if (left === 0) {
        t.emit('hit', 5, `Nothing is missing: ${show(picked)} adds up to exactly ${S(target)}.`, c.pic(), vars(null));
        out.push([...picked]);
        c.results.push(show(picked));
        t.emit('collect', 6, `Record a copy of ${show(picked)}.`, c.pic(), vars(null));
        c.leave(id);
        t.emit('return', 7, 'This group is complete, so return to the caller.', c.pic(), vars(null));
        return;
      }
      for (let i = start; i < a.length; i++) {
        const v = a[i] ?? 0;
        t.emit('try', 9, `i = ${S(i)}: consider a[${S(i)}] = ${S(v)} as the next number.`, c.pic(), vars(i));
        if (i > start && v === a[i - 1]) {
          t.emit('skip', 10, `a[${S(i)}] = ${S(v)} equals a[${S(i - 1)}], already tried at this depth: skip it.`, c.pic(), vars(i));
          continue;
        }
        if (v > left) {
          t.emit('stop', 11, `${S(v)} is more than the ${S(left)} still missing, and later values are no smaller: stop this loop.`, c.pic(), vars(i));
          break;
        }
        picked.push(v);
        t.emit('pick', 12, `Take ${S(v)}: picked is now ${show(picked)}.`, c.pic(), vars(i));
        t.emit('recurse', 13, `Find the rest after index ${S(i)}, with ${S(left - v)} still missing.`, c.pic(), vars(i));
        go(i + 1, left - v);
        picked.pop();
        t.emit('undo', 14, `Back in go(${S(start)}, ${S(left)}): remove ${S(v)}, picked is ${show(picked)} again.`, c.pic(), vars(i));
      }
      c.leave(id);
    };
    t.emit('start', 17, `Start at index 0 with all of ${S(target)} missing.`, c.pic(), [['target', target]]);
    go(0, target);
    t.emit('return', 18, out.length === 0 ? `No group adds up to ${S(target)}; return an empty list.` : `Return the ${S(out.length)} combination(s), already in increasing order.`, c.pic(), [['out', out]]);
    return out;
  },
  oracle({ candidates, target }) {
    return allMultisets(candidates).filter((m) => m.reduce((s, v) => s + v, 0) === target);
  },
  format: (o) => printLists(o, 'combination(s)', 'No combination adds up to the target.'),
  teaching: {
    statement: 'You are given a list of positive whole numbers, possibly with repeats, and a target. List every different group of the numbers whose sum is exactly the target. Each number in the list may be used at most once (a value that appears twice may be used twice). No group may be listed twice: groups with the same values count as the same. Print each group in increasing order and the groups in increasing order.',
    inputFormat: 'candidates: a list of positive whole numbers. target: a positive whole number.',
    outputFormat: 'Every distinct group adding up to the target, each sorted, the groups in lexicographic order; an empty list if there is none.',
    intuition: 'Build a group one number at a time, always moving right in the sorted list. Once the sum is reached, record it. Two ideas keep it fast and free of repeats: at one depth never start with the same value twice, and stop as soon as a value is bigger than what is still missing.',
    bruteForce: 'Try all 2ⁿ groups as bit masks, keep those that add up to the target, and drop repeats with a set of text keys. Simple, but every hopeless group is summed too.',
    optimal: 'Backtracking on the sorted list: at each depth try each value once, skip equal neighbours, and break when a value exceeds the remainder. Worst case O(n · 2ⁿ), but most branches are cut early.',
    edgeCases: ['No group reaches the target: the answer is an empty list.', 'Repeated values: [1, 1] with target 2 gives one group, [1, 1], not two.', 'A single candidate equal to the target is one group by itself.'],
    mistakes: ['Skipping every repeat, including the first at a depth (checking i > 0 instead of i > start), which loses groups like [1, 1, 6].', 'Recursing with i instead of i + 1, which reuses a number.', 'Forgetting to sort, so equal values are not neighbours and repeats slip through.'],
    hints: ['Sort the list first. What does that make easy?', 'At one depth of the search, why is trying the value 2 twice pointless?', 'If the value at i is bigger than what is missing, what about the values after it?'],
    interview: 'Start from the plain combination search, then add the two prunings and explain why i > start (not i > 0) is the right repeat check. Compare with Combination Sum I, where a number may be reused.',
  },
  examples: [
    { name: 'Repeats in the list', raw: { candidates: '3, 1, 2, 1, 5, 2', target: '6' }, why: 'Three groups, and both 1s and both 2s show the repeat skip at work.' },
    { name: 'Nothing fits', raw: { candidates: '4, 6', target: '3' }, why: 'The smallest value is already too big: the loop stops at once and the answer is empty.' },
    { name: 'One candidate', raw: { candidates: '7', target: '7' }, why: 'The smallest input: a single number equal to the target.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.6 ? 5 : 9;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    let target = randInt(rand, 1, 20);
    if (rand() < 0.5) {
      const part = nums.filter(() => rand() < 0.5);
      const s = part.reduce((x, y) => x + y, 0);
      if (s >= 1 && s <= 20) target = s;
    }
    return { candidates: nums.join(', '), target: S(target) };
  },
};

// ───────────────────────────── 180. Subsets II ─────────────────────────────

interface Nums {
  readonly nums: number[];
}

const sub2Brute: Approach<Nums, number[][]> = {
  key: 'brute',
  name: 'Every bit mask, keeping each group of values once',
  idea: 'Sort the numbers, read every number from 0 to 2ⁿ − 1 as a bit mask that picks a group, and keep a group only the first time its values appear. With repeats in the input many masks pick the same values, and all of them are still built.',
  listing: `function solve({ nums }) {
  const a = [...nums].sort((x, y) => x - y);
  const seen = new Set(), out = [];
  for (let mask = 0; mask < 2 ** a.length; mask++) {
    const pick = a.filter((_, k) => (mask >> k) & 1);
    const key = pick.join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(pick);
  }
  return out;
}`,
  syntaxLines: [10, 12],
  notes: [
    N(1, 'Declares solve, which lists every different subset of nums.', 'The playground and the tests call solve with the parsed numbers.', 'The input object is destructured so the list can be used by name.', 'A plain loop over bit masks is the simplest correct enumeration.', 'A first, obviously-correct answer to a subsets problem.'),
    N(2, 'Sorts a copy of the numbers.', 'Picks from a sorted list are sorted, so subsets with equal values look identical.', 'The spread copies; the comparator orders by value, so -3 comes before 2.', 'Sorting each subset later works too, at the cost of one sort per subset.', 'Making equal multisets compare equal.'),
    N(3, 'Creates the set of subsets kept so far and the answer list.', 'Repeated input values make different masks pick the same values.', 'A Set of text keys answers "kept already?" quickly.', 'Comparing with every kept subset also works but costs a scan each time.', 'Removing repeats from an enumeration.'),
    N(4, 'Counts mask from 0 to 2ⁿ − 1.', 'Each number is in or out, so there are 2ⁿ ways to pick.', 'Bit k of mask decides whether a[k] is picked.', 'Recursion over in/out choices gives the same picks in a different order.', 'Enumerating all subsets of a small set.'),
    N(5, 'Builds the subset this mask picks.', 'It is needed both as a key and as an answer.', 'filter keeps a[k] when bit k is 1.', 'A loop with push is the same work in more lines.', 'Turning a bit mask back into the items it selects.'),
    N(6, 'Turns the subset into a text key.', 'A Set compares arrays by identity; equal subsets need an equal key.', 'join puts commas between the sorted values, so "-1,2" cannot be confused with "-12".', 'JSON.stringify also works as a key, a little longer.', 'Using a list as a set key.'),
    N(7, 'Skips a subset whose values were already kept.', 'The answer must list each different subset once.', 'has checks the key against everything kept.', 'Removing repeats at the end would need a second pass.', 'Keeping the first copy of each distinct result.'),
    N(8, 'Remembers the subset as kept.', 'A later mask with the same values must be seen as a repeat.', 'add stores the key in the set.', 'The set is the only memory of what was kept; nothing simpler fits.', 'The "mark as seen" half of a seen-set filter.'),
    N(9, 'Adds the subset to the answers.', 'It is new, so it belongs in the result.', 'push appends the array that filter just made.', 'No copy is needed: pick is a fresh array for every mask.', 'Collecting the results of a filtered enumeration.'),
    N(11, 'Returns the distinct subsets.', 'Every mask has been tried and each different subset kept once.', 'They are in mask order; any order is accepted, and Odyssey prints them sorted.', 'Sorting here would match the optimal order but is not required by the problem.', 'The end of an enumerate-then-filter solution.'),
  ],
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(n · 2ⁿ)', reason: 'All 2ⁿ masks build a subset of up to n values and a key for it; the set of keys can hold every distinct subset.' },
  run({ nums }, t) {
    const a = [...nums].sort((x, y) => x - y);
    t.emit('sort', 2, `Sorted copy: ${show(a)}. Equal values now sit together.`, arrayViz(a), [['a', a]]);
    const seen = new Set<string>();
    const out: number[][] = [];
    t.emit('init', 3, 'No subsets kept yet and nothing seen.', arrayViz(a), [['out', out]]);
    for (let mask = 0; mask < 2 ** a.length; mask++) {
      const idx = bitsOf(mask, a.length);
      const pic = () => arrayViz(a, { highlight: idx });
      t.emit('mask', 4, `mask = ${S(mask)}: the 1 bits are at ${idx.length === 0 ? 'no index' : `index ${idx.join(', ')}`}.`, pic(), [['mask', mask]]);
      const pick = idx.map((k) => a[k] ?? 0);
      t.emit('pick', 5, `This mask picks the subset ${show(pick)}.`, pic(), [['pick', pick]]);
      const key = pick.join(',');
      t.emit('key', 6, `Its key is the text "${key}".`, pic(), [['key', key]]);
      if (seen.has(key)) {
        t.emit('repeat', 7, `"${key}" was kept already (another copy of a repeated value): skip it.`, pic(), [['key', key]]);
        continue;
      }
      t.emit('new', 7, `"${key}" has not been seen yet.`, pic(), [['key', key]]);
      seen.add(key);
      t.emit('mark', 8, `Remember "${key}" so its repeats are skipped.`, pic(), [['key', key]]);
      out.push(pick);
      t.emit('keep', 9, `Keep ${show(pick)}. ${S(out.length)} subset(s) so far.`, pic(), [['out', out]]);
    }
    t.emit('return', 11, `Return the ${S(out.length)} different subsets out of ${S(2 ** a.length)} masks.`, arrayViz(a), [['out', out]]);
    return out;
  },
};

export const subsetsII: AlgorithmDef<Nums, number[][]> = {
  id: 'subsets-ii',
  title: 'Subsets II',
  source: credit(128, 'Subsets II', 180, 'subsets-ii'),
  family: 'recursion',
  catalogueIds: ['t0128'],
  fields: [{ name: 'nums', label: 'Numbers', hint: '1 to 8 whole numbers from -10 to 10, commas between. Repeats are allowed.' }],
  limits: '1–8 numbers, each from -10 to 10. (The original allows up to 10 numbers; 8 keep the brute force under 256 masks.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: -10, hi: 10 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  optimalName: 'Backtracking that never starts a depth with the same value twice',
  approaches: [sub2Brute],
  listing: `function solve({ nums }) {
  const a = [...nums].sort((x, y) => x - y);
  const out = [], picked = [];
  function go(start) {
    out.push([...picked]);
    for (let i = start; i < a.length; i++) {
      if (i > start && a[i] === a[i - 1]) continue;
      picked.push(a[i]);
      go(i + 1);
      picked.pop();
    }
  }
  go(0);
  return out;
}`,
  syntaxLines: [11, 12, 15],
  notes: [
    N(1, 'Declares solve, which lists every different subset of nums.', 'The playground and the tests call solve with the parsed numbers.', 'The input object is destructured so the list can be used by name.', 'A nested helper does the search; solve only sorts and returns.', 'Any "all distinct subsets" problem.'),
    N(2, 'Sorts a copy of the numbers.', 'Equal values must be neighbours for the repeat check on line 7 to work.', 'The spread copies; the comparator orders by value, so negatives come first.', 'Without sorting, a set of seen subsets would be needed instead.', 'Before backtracking over a list with repeats.'),
    N(3, 'Creates the answer list and the subset being built.', 'picked is the subset along the current path of choices.', 'Both start empty; picked is shared and changed in place.', 'One shared array with push and pop avoids a copy per call.', 'Any backtracking search.'),
    N(4, 'Defines the search step: picked is a subset, extend it from index start on.', 'Every call stands for one distinct subset, so the search visits each exactly once.', 'start is the first index allowed next, so values are always added left to right.', 'An in/out decision per index also works, but then repeats are hard to skip.', 'Generating combinations or subsets without order.'),
    N(5, 'Records a copy of the current subset.', 'Every call reaches a new distinct subset, including the empty one at the top.', '[...picked] copies the values, since picked keeps changing.', 'Recording only at the leaves would need the in/out form of the search.', 'Collecting every node of a search tree, not only the leaves.'),
    N(6, 'Tries each remaining index as the next value to add.', 'Any value to the right of the last one picked may come next.', 'i runs from start to the end of the list.', 'Going left to right keeps each subset sorted and each one generated once.', 'Combination generation in index order.'),
    N(7, 'Skips a value equal to the one just tried at this depth.', 'Adding the same value at the same depth again would rebuild the same subsets.', 'i > start keeps the first copy; later equal neighbours are skipped.', 'Testing i > 0 instead would lose subsets that use a repeated value twice.', 'Subsets II, Combination Sum II, Permutations II.'),
    N(8, 'Adds a[i] to the subset.', 'This is the choice explored on this branch.', 'push appends to the shared picked array.', 'Passing a new array down avoids the undo but copies on every call.', 'The "choose" step of backtracking.'),
    N(9, 'Extends the subset with values after index i.', 'Each value may be used once, so the next choice starts at i + 1.', 'The recursion goes one level deeper; it is at most n + 1 calls deep.', 'Starting at i would allow reusing the same element.', 'The "explore" step of backtracking.'),
    N(10, 'Removes a[i] again.', 'The next i must extend the same subset this call began with.', 'pop removes exactly what line 8 added.', 'Undoing in place is what keeps the shared array correct.', 'The "unchoose" step of backtracking.'),
    N(13, 'Starts the search from the empty subset.', 'Nothing is picked and every index is still allowed.', 'One top-level call; it returns when all subsets are recorded.', 'Starting at index 0 and moving right keeps everything in sorted order.', 'Kicking off a recursive search.'),
    N(14, 'Returns every distinct subset.', 'Each call recorded one, and no two calls recorded the same values.', 'They come out in lexicographic order, a subset before its extensions.', 'No set of keys is needed, unlike in the brute force.', 'The end of a backtracking enumeration.'),
  ],
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(n)', reason: 'There are at most 2ⁿ distinct subsets, one call each, and copying one costs up to n. Besides the output, only picked and the call stack are kept, both at most n deep.' },
  run({ nums }, t) {
    const a = [...nums].sort((x, y) => x - y);
    const c = new CallTree();
    const out: number[][] = [];
    const picked: number[] = [];
    t.emit('sort', 2, `Sorted copy: ${show(a)}. Equal values now sit side by side.`, c.pic(), [['a', a]]);
    t.emit('init', 3, 'No subsets recorded yet, and nothing picked.', c.pic(), [['picked', picked]]);
    const go = (start: number): void => {
      const id = c.enter(`go(${S(start)})`, S(start), show(picked));
      const vars = (i: number | null) => [['start', start], ['i', i ?? '—'], ['picked', [...picked]]] as const;
      t.emit('call', 4, `Call go(${S(start)}) with ${show(picked)} picked.`, c.pic(), vars(null));
      out.push([...picked]);
      c.results.push(show(picked));
      t.emit('collect', 5, `Record ${show(picked)}: subset number ${S(out.length)}.`, c.pic(), vars(null));
      for (let i = start; i < a.length; i++) {
        const v = a[i] ?? 0;
        t.emit('try', 6, `i = ${S(i)}: try adding a[${S(i)}] = ${S(v)}.`, c.pic(), vars(i));
        if (i > start && v === a[i - 1]) {
          t.emit('skip', 7, `a[${S(i)}] = ${S(v)} equals a[${S(i - 1)}], already tried at this depth: skip it.`, c.pic(), vars(i));
          continue;
        }
        picked.push(v);
        t.emit('pick', 8, `Add ${S(v)}: picked is now ${show(picked)}.`, c.pic(), vars(i));
        t.emit('recurse', 9, `Extend ${show(picked)} with values after index ${S(i)}.`, c.pic(), vars(i));
        go(i + 1);
        picked.pop();
        t.emit('undo', 10, `Back in go(${S(start)}): remove ${S(v)}, picked is ${show(picked)} again.`, c.pic(), vars(i));
      }
      c.leave(id);
    };
    t.emit('start', 13, 'Start from the empty subset at index 0.', c.pic(), []);
    go(0);
    t.emit('return', 14, `Return the ${S(out.length)} different subsets.`, c.pic(), [['count', out.length]]);
    return out;
  },
  oracle: ({ nums }) => allMultisets(nums),
  format: (o) => printLists(o, 'subsets', 'No subsets.'),
  teaching: {
    statement: 'You are given a list of whole numbers that may contain repeats. List every different subset of it, the empty one and the whole list included. Two subsets with the same values (in any order) count as one and must appear only once. The subsets may be listed in any order.',
    inputFormat: 'nums: a list of whole numbers, repeats allowed.',
    outputFormat: 'Every distinct subset once. Odyssey prints each subset sorted and the subsets in lexicographic order.',
    intuition: 'With all-different numbers every subset is a set of in/out choices. Repeats break that: picking the first 2 or the second 2 gives the same subset. Sort the list, then build subsets left to right and, at any one depth, never begin with the same value twice.',
    bruteForce: 'Try all 2ⁿ bit masks and keep a subset only the first time its sorted values appear, using a set of text keys. Every repeated pick is still built before it is thrown away.',
    optimal: 'Sort, then backtrack: each call records the current subset and tries each later index, skipping a value equal to its left neighbour at the same depth. Every call is a new distinct subset, so nothing is wasted: O(n · 2ⁿ) in the worst case, and much less with many repeats.',
    edgeCases: ['One number: the answer is [] and [x].', 'All values equal, like [2, 2, 2]: only 4 subsets, by how many 2s they hold.', 'Negative numbers sort before positive ones and work the same way.'],
    mistakes: ['Skipping repeats with i > 0 instead of i > start, which loses subsets like [2, 2].', 'Not sorting first, so equal values are not neighbours and the skip misses them.', 'Recording picked itself instead of a copy, so every subset ends up empty.'],
    hints: ['Sort the list. Where do equal values end up?', 'At one depth, does it matter which of two equal values you pick first?', 'Could every call of the search record one subset, instead of only the leaves?'],
    interview: 'Show why the plain Subsets search repeats answers when values repeat, then add the sort and the i > start skip. Mention the counting view: a value appearing c times contributes c + 1 choices.',
  },
  examples: [
    { name: 'A repeated value', raw: { nums: '2, 1, 2' }, why: 'Six subsets instead of eight: the two 2s are interchangeable.' },
    { name: 'One number', raw: { nums: '-4' }, why: 'The smallest input, with a negative value: [] and [-4].' },
    { name: 'All the same', raw: { nums: '3, 3, 3' }, why: 'Only four subsets; most branches are skipped.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const pool = rand() < 0.5 ? [-2, 0, 1, 1, 3] : [-10, -5, 0, 4, 7, 10];
    const nums = Array.from({ length: n }, () => pool[randInt(rand, 0, pool.length - 1)] ?? 0);
    return { nums: nums.join(', ') };
  },
};

// ───────────────────────────── 181. Combination Sum III ─────────────────────────────

interface CS3 {
  readonly k: number;
  readonly n: number;
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const cs3Brute: Approach<CS3, number[][]> = {
  key: 'brute',
  name: 'All 512 groups of the digits 1–9, filtered',
  idea: 'There are only nine digits, so read every number from 0 to 511 as a bit mask that picks a group of them, and keep the groups with exactly k digits adding up to n. All 512 groups are built whatever k and n are.',
  listing: `function solve({ k, n }) {
  const out = [];
  for (let mask = 0; mask < 512; mask++) {
    const pick = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => mask & (1 << (d - 1)));
    if (pick.length !== k) continue;
    const sum = pick.reduce((s, v) => s + v, 0);
    if (sum === n) out.push(pick);
  }
  out.sort((x, y) => (x.join() < y.join() ? -1 : 1));
  return out;
}`,
  syntaxLines: [8, 11],
  notes: [
    N(1, 'Declares solve, which lists every group of k different digits from 1 to 9 adding up to n.', 'The playground and the tests call solve with the parsed k and n.', 'The input object is destructured so both numbers can be used by name.', 'A loop over bit masks is the simplest correct enumeration here.', 'A first, obviously-correct answer before writing the search.'),
    N(2, 'Creates the empty answer list.', 'Matching groups are added to it as they are found.', 'An array literal that grows with push.', 'Nothing to precompute: the digits are fixed.', 'Collecting the results of a filter.'),
    N(3, 'Counts mask from 0 to 511, one value per group of digits.', 'Nine digits, each in or out, give 2⁹ = 512 groups.', 'Bit d − 1 of mask says whether digit d is in the group.', 'Nested loops for each size would also work but need a different loop per k.', 'Enumerating all subsets of a tiny fixed set.'),
    N(4, 'Builds the group of digits this mask picks.', 'The group is needed to count and add up its digits.', 'filter keeps digit d when bit d − 1 of mask is set.', 'A loop over the nine bits with push does the same in more lines.', 'Turning a bit mask back into the items it selects.'),
    N(5, 'Skips a group that does not have exactly k digits.', 'Only groups of size k are answers.', 'continue jumps to the next mask without adding anything up.', 'Counting the bits of mask directly is faster but less readable.', 'Filtering an enumeration by size.'),
    N(6, 'Adds up the digits of the group.', 'The group is an answer only if its total is n.', 'reduce starts at 0 and adds each digit.', 'A running total in a loop is the same work.', 'Checking a candidate answer against a numeric goal.'),
    N(7, 'Keeps the group when its total is n.', 'It has k digits and the right total, so it is an answer.', 'push appends the fresh array that filter made.', 'No repeat check is needed: each mask picks a different group.', 'Collecting the results of a filtered enumeration.'),
    N(9, 'Sorts the answers into increasing order.', 'Masks come in counting order, which is not lexicographic.', 'The digits are single characters, so comparing the joined text orders groups like numbers.', 'Any order is accepted; sorting makes the output predictable.', 'Putting enumerated results into a fixed order.'),
    N(10, 'Returns the answers.', 'All 512 groups have been checked.', 'A plain return of the sorted list.', 'Nothing else is left to compute.', 'The end of an enumerate-then-filter solution.'),
  ],
  complexity: { time: 'O(9 · 2⁹)', space: 'O(9 · 2⁹)', reason: 'Every one of the 512 masks builds a group of up to 9 digits; the answers hold at most C(9, k) groups of k digits.' },
  run({ k, n }, t) {
    const out: number[][] = [];
    t.emit('init', 2, 'No groups found yet; all 512 groups of digits will be tried.', arrayViz(DIGITS), [['out', out]]);
    for (let mask = 0; mask < 512; mask++) {
      const idx = bitsOf(mask, 9);
      const pic = () => arrayViz(DIGITS, { highlight: idx });
      t.emit('mask', 3, `mask = ${S(mask)}: ${S(idx.length)} bit(s) set.`, pic(), [['mask', mask]]);
      const pick = idx.map((i) => i + 1);
      t.emit('pick', 4, `This mask picks the digits ${show(pick)}.`, pic(), [['pick', pick]]);
      if (pick.length !== k) {
        t.emit('size', 5, `${S(pick.length)} digit(s), not ${S(k)}: skip this group.`, pic(), [['pick', pick]]);
        continue;
      }
      t.emit('size', 5, `Exactly ${S(k)} digits: check the total.`, pic(), [['pick', pick]]);
      const sum = pick.reduce((s, v) => s + v, 0);
      t.emit('sum', 6, `The digits add up to ${S(sum)}.`, pic(), [['sum', sum]]);
      if (sum === n) out.push(pick);
      t.emit('test', 7, sum === n ? `${S(sum)} = ${S(n)}: keep ${show(pick)}.` : `${S(sum)} is not ${S(n)}: drop it.`, pic(), [['out', out]]);
    }
    out.sort(lexNums);
    t.emit('order', 9, `Put the ${S(out.length)} group(s) in increasing order.`, arrayViz(DIGITS), [['out', out]]);
    t.emit('return', 10, out.length === 0 ? `No ${S(k)} different digits add up to ${S(n)}; return an empty list.` : `Return the ${S(out.length)} group(s).`, arrayViz(DIGITS), [['out', out]]);
    return out;
  },
};

export const combinationSumIII: AlgorithmDef<CS3, number[][]> = {
  id: 'combination-sum-iii',
  title: 'Combination Sum III',
  source: credit(256, 'Combination Sum III', 181, 'combination-sum-iii'),
  family: 'recursion',
  catalogueIds: ['t0256'],
  fields: [
    { name: 'k', label: 'k (how many digits)', hint: 'A whole number from 2 to 3.' },
    { name: 'n', label: 'n (their sum)', hint: 'A whole number from 1 to 30.' },
  ],
  limits: '2 ≤ k ≤ 3 and 1 ≤ n ≤ 30. (The original allows k up to 9 and n up to 60; these limits keep the call tree readable and the trace short.)',
  parse(raw) {
    const k = intValue(raw['k'], 'k', 2, 3);
    if (!k.ok) return k;
    const n = intValue(raw['n'], 'n', 1, 30);
    if (!n.ok) return n;
    return { ok: true, input: { k: k.input, n: n.input } };
  },
  optimalName: 'Backtracking over increasing digits with early stops',
  approaches: [cs3Brute],
  listing: `function solve({ k, n }) {
  const out = [], picked = [];
  function go(start, left) {
    if (picked.length === k) {
      if (left === 0) out.push([...picked]);
      return;
    }
    for (let d = start; d <= 9; d++) {
      if (d > left) break;
      picked.push(d);
      go(d + 1, left - d);
      picked.pop();
    }
  }
  go(1, n);
  return out;
}`,
  syntaxLines: [7, 13, 14, 17],
  notes: [
    N(1, 'Declares solve, which lists every group of k different digits from 1 to 9 adding up to n.', 'The playground and the tests call solve with the parsed k and n.', 'The input object is destructured so both numbers can be used by name.', 'A nested helper does the search; solve only starts it and returns.', 'Any fixed-size combination search.'),
    N(2, 'Creates the answer list and the group being built.', 'picked holds the digits chosen along the current path.', 'Both start empty; picked is shared and changed in place.', 'One shared array with push and pop avoids copying per call.', 'Any backtracking search.'),
    N(3, 'Defines the search step: choose the next digit, at least start.', 'Digits are added in increasing order, so each group is built once and has no repeats.', 'start is the smallest digit allowed next; left is how much of n is still missing.', 'Passing left down saves adding up picked again and again.', 'Combinations where order inside a group does not matter.'),
    N(4, 'Checks whether k digits have been picked.', 'A group of size k is finished: adding more is not allowed.', 'picked.length counts the digits chosen so far.', 'Passing a count down as a parameter would work as well.', 'The size limit of a fixed-size combination search.'),
    N(5, 'Records a copy of the group if its total is exactly n.', 'k digits with nothing missing is an answer; anything else is not.', '[...picked] copies the digits, since picked keeps changing.', 'Checking left before the size would keep searching groups that are already too long.', 'The success test of a target-sum search.'),
    N(6, 'Returns: this group cannot grow.', 'It already has k digits, whether or not it hit n.', 'Control goes back to the caller, which undoes its last digit.', 'An early return keeps the loop below free of size checks.', 'Ending a branch of a recursion.'),
    N(8, 'Tries each digit from start up to 9 as the next one.', 'Only digits larger than the last one picked may follow.', 'd counts up from start; each value is one branch of the search.', 'Taking or skipping each digit in turn also works, with more calls.', 'Generating combinations in increasing order.'),
    N(9, 'Stops when this digit is bigger than what is missing.', 'Every later digit is bigger still, so none of them can fit either.', 'break leaves the loop at once.', 'continue would be correct but would test the larger digits for nothing.', 'Pruning a search over increasing values.'),
    N(10, 'Adds digit d to the group.', 'This is the choice being explored on this branch.', 'push appends to the shared picked array.', 'Passing a new array down avoids the undo, at the cost of a copy.', 'The "choose" step of backtracking.'),
    N(11, 'Searches for the rest of the group using digits above d.', 'Each digit may be used once, so the next one starts at d + 1.', 'The amount missing shrinks by d.', 'Starting again at d would allow repeats, which the problem forbids.', 'The "explore" step of backtracking.'),
    N(12, 'Removes digit d again.', 'The next d must extend the same group this call began with.', 'pop removes exactly what line 10 added.', 'Undoing in place keeps the shared array correct.', 'The "unchoose" step of backtracking.'),
    N(15, 'Starts the search with digit 1 allowed and all of n missing.', 'Nothing is picked yet; the smallest digit is 1.', 'One top-level call; it returns when every branch is explored.', 'Starting at 1 and going up keeps every group in increasing order.', 'Kicking off a recursive search.'),
    N(16, 'Returns every group found.', 'Each was recorded when it had k digits adding up to n.', 'They come out in lexicographic order because digits are tried smallest first.', 'No sort is needed, unlike in the brute force.', 'The end of a backtracking enumeration.'),
  ],
  complexity: { time: 'O(k · C(9, k))', space: 'O(k)', reason: 'At most C(9, k) groups of size k are completed, each copied in O(k); the early stop cuts most others. The recursion and picked are at most k deep.' },
  run({ k, n }, t) {
    const c = new CallTree();
    const out: number[][] = [];
    const picked: number[] = [];
    t.emit('init', 2, 'No groups found yet, and nothing picked.', c.pic(), [['picked', picked]]);
    const go = (start: number, left: number): void => {
      const id = c.enter(`go(${S(start)}, ${S(left)})`, S(left), show(picked));
      const vars = (d: number | null) => [['start', start], ['left', left], ['d', d ?? '—'], ['picked', [...picked]]] as const;
      t.emit('call', 3, `Call go(${S(start)}, ${S(left)}): ${show(picked)} picked, ${S(left)} still missing.`, c.pic(), vars(null));
      if (picked.length === k) {
        t.emit('full', 4, `${S(k)} digits picked: this group cannot grow.`, c.pic(), vars(null));
        if (left === 0) {
          out.push([...picked]);
          c.results.push(show(picked));
        }
        t.emit('check', 5, left === 0 ? `Nothing missing: record ${show(picked)}.` : `${S(left)} still missing, so ${show(picked)} is not an answer.`, c.pic(), vars(null));
        c.leave(id);
        t.emit('return', 6, left === 0 ? 'Return to the caller, which undoes its last digit.' : 'Return to the caller, which undoes its last digit; this dead end is then cleared from the call tree.', c.pic(), vars(null));
        if (left !== 0) c.drop(id);
        return;
      }
      for (let d = start; d <= 9; d++) {
        t.emit('try', 8, `d = ${S(d)}: try ${S(d)} as the next digit.`, c.pic(), vars(d));
        if (d > left) {
          t.emit('stop', 9, `${S(d)} is more than the ${S(left)} missing; larger digits cannot fit either: stop.`, c.pic(), vars(d));
          break;
        }
        picked.push(d);
        t.emit('pick', 10, `Take ${S(d)}: picked is now ${show(picked)}.`, c.pic(), vars(d));
        t.emit('recurse', 11, `Find the rest with digits above ${S(d)}, ${S(left - d)} still missing.`, c.pic(), vars(d));
        go(d + 1, left - d);
        picked.pop();
        t.emit('undo', 12, `Back in go(${S(start)}, ${S(left)}): remove ${S(d)}, picked is ${show(picked)} again.`, c.pic(), vars(d));
      }
      c.leave(id);
    };
    t.emit('start', 15, `Start with digit 1 allowed and all of ${S(n)} missing.`, c.pic(), [['k', k], ['n', n]]);
    go(1, n);
    t.emit('return', 16, out.length === 0 ? `No ${S(k)} different digits add up to ${S(n)}; return an empty list.` : `Return the ${S(out.length)} group(s), already in increasing order.`, c.pic(), [['out', out]]);
    return out;
  },
  oracle({ k, n }) {
    // Grow every group digit by digit (take or leave each of 1..9), then filter.
    let groups: number[][] = [[]];
    for (const d of DIGITS) groups = [...groups, ...groups.map((g) => [...g, d])];
    return groups.filter((g) => g.length === k && g.reduce((s, v) => s + v, 0) === n);
  },
  format: (o) => printLists(o, 'group(s)', 'No group of digits works.'),
  teaching: {
    statement: 'Given two whole numbers k and n, list every group of exactly k different digits, chosen from 1 to 9, whose sum is n. Each digit may appear at most once in a group, and no group may be listed twice. The groups may be listed in any order.',
    inputFormat: 'k: how many digits each group has. n: the sum each group must reach.',
    outputFormat: 'Every valid group of k digits. Odyssey prints each group in increasing order and the groups in lexicographic order; an empty list if there is none.',
    intuition: 'Pick digits in increasing order: the first digit, then a bigger one, and so on. Increasing order means no group appears twice and no digit repeats. Stop a branch as soon as it has k digits, or as soon as the next digit is already bigger than what is left.',
    bruteForce: 'Nine digits give only 512 groups: try every bit mask from 0 to 511 and keep the groups with k digits adding up to n. Fine here because 9 is tiny, but it never stops early.',
    optimal: 'Backtracking over digits start..9 with the remaining sum passed down. A branch ends at k digits, and the loop breaks once a digit exceeds the remainder, so most of the 512 groups are never built.',
    edgeCases: ['n too small for k digits (k = 3, n = 5, but 1 + 2 + 3 = 6): the answer is empty.', 'n too big (k = 2, n = 18, but 8 + 9 = 17): also empty.', 'Exactly one group, as for k = 2, n = 17: only [8, 9].'],
    mistakes: ['Allowing a digit to repeat by recursing with d instead of d + 1.', 'Recording a group before checking that it has exactly k digits.', 'Letting digits go up to 10 or starting at 0; only 1 to 9 are allowed.'],
    hints: ['Why does picking digits in increasing order prevent listing a group twice?', 'Once a group has k digits, is there anything left to try on that branch?', 'If digit d is already bigger than what is missing, what about d + 1?'],
    interview: 'Note that the search space is fixed and tiny (2⁹ groups), so even brute force is O(1) in the input; then show the pruned backtracking and how the same pattern solves Combination Sum II.',
  },
  examples: [
    { name: 'Four groups', raw: { k: '3', n: '10' }, why: 'Several answers and many early stops: [1, 2, 7], [1, 3, 6], [1, 4, 5], [2, 3, 5].' },
    { name: 'Impossible', raw: { k: '2', n: '1' }, why: 'The smallest n: two different digits add up to at least 3, so the answer is empty.' },
    { name: 'Only the largest digits', raw: { k: '2', n: '17' }, why: 'Exactly one group, [8, 9]: the search has to reach the end of the digits.' },
  ],
  generate(rand) {
    const k = randInt(rand, 2, 3);
    let n = randInt(rand, 1, 30);
    if (rand() < 0.5) {
      const pool = [...DIGITS];
      let s = 0;
      for (let j = 0; j < k; j++) s += pool.splice(randInt(rand, 0, pool.length - 1), 1)[0] ?? 0;
      n = Math.min(30, s);
    }
    return { k: S(k), n: S(n) };
  },
};

// ───────────────────────────── 182. Letter Combinations of a Phone Number ─────────────────────────────

interface Digits {
  readonly digits: string;
}

const KEYS = ['', '', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz'];

const lettersBrute: Approach<Digits, string[]> = {
  key: 'brute',
  name: 'Count through every choice of key position, drop the impossible ones',
  idea: 'Every key has at most four letters, so a word is a choice of position 0–3 on each key: count through all 4ⁿ codes in base 4 and spell each one. Codes that point past the end of a three-letter key are thrown away, so some work is wasted.',
  listing: `function solve({ digits }) {
  const keys = ['', '', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz'];
  const out = [];
  for (let code = 0; code < 4 ** digits.length; code++) {
    let word = '', c = code;
    for (let p = digits.length - 1; p >= 0; p--) {
      word = (keys[Number(digits[p])][c % 4] ?? '?') + word;
      c = Math.floor(c / 4);
    }
    if (!word.includes('?')) out.push(word);
  }
  return out;
}`,
  syntaxLines: [9, 11, 13],
  notes: [
    N(1, 'Declares solve, which lists every word the pressed digits can spell.', 'The playground and the tests call solve with the parsed digit string.', 'The input object is destructured so the digits can be used by name.', 'A counting loop needs no recursion at all, which makes it easy to check.', 'A first, obviously-correct answer to a "spell every word" task.'),
    N(2, 'Lists the letters printed on each phone key, by digit.', 'Every word is made of one letter from each pressed key.', 'Index d of the array holds the letters of key d; keys 0 and 1 have none.', 'An object keyed by digit works too; an array indexed by digit is shorter.', 'Lookup tables for small fixed mappings.'),
    N(3, 'Creates the empty answer list.', 'Words are added as they are spelled.', 'An array literal that grows with push.', 'Nothing else needs preparing.', 'Collecting the results of a filter.'),
    N(4, 'Counts code from 0 to 4ⁿ − 1.', 'Read in base 4, a code picks a position 0–3 on each of the n keys.', 'Four is the most letters any key has, so every real word has a code.', 'Using each key\'s own letter count as the base avoids waste but is harder to decode.', 'Enumerating every tuple of small choices with one counter.'),
    N(5, 'Starts an empty word and a copy of the code to take apart.', 'The base-4 digits of the code are read off one by one.', 'c is changed while word is built; code itself stays the loop counter.', 'Converting with code.toString(4) and padding also works.', 'Decoding a number into mixed choices.'),
    N(6, 'Walks the pressed keys from last to first.', 'The lowest base-4 digit of the code belongs to the last key.', 'p counts down from the last index to 0.', 'Walking forwards would need the highest base-4 digit first, which is harder to get.', 'Reading the digits of a number from the right.'),
    N(7, 'Puts the chosen letter of key p in front of the word, or "?" if there is none.', 'Keys like 2 have three letters, so position 3 does not exist there.', 'c % 4 is the position on this key; ?? turns a missing letter into a marker.', 'Rejecting the code straight away would save work but needs a way to leave both loops.', 'Building a string from mixed-radix digits.'),
    N(8, 'Drops the base-4 digit just used.', 'The next key to the left reads the next digit of the code.', 'Dividing by 4 and rounding down shifts the code one base-4 place.', 'Bit shifting by 2 does the same, since 4 is 2².', 'Peeling the digits off a number.'),
    N(10, 'Keeps the word only if every letter existed.', 'A "?" means the code pointed past the end of some key.', 'includes searches the word for the marker.', 'Counting valid codes in advance would avoid the waste, which is what the optimal search does.', 'The filter half of enumerate-then-filter.'),
    N(12, 'Returns every word.', 'Every code has been spelled and the impossible ones dropped.', 'Codes count up with the last key changing fastest, so the words come out in alphabetical order.', 'No sort is needed for that reason.', 'The end of an enumerate-then-filter solution.'),
  ],
  complexity: { time: 'O(n · 4ⁿ)', space: 'O(n · 4ⁿ)', reason: 'All 4ⁿ codes are spelled, each in n steps, even those that are thrown away; the answers can hold up to 4ⁿ words of length n.' },
  run({ digits }, t) {
    const n = digits.length;
    const out: string[] = [];
    const places = (code: number) => Array.from({ length: n }, (_, p) => Math.floor(code / 4 ** (n - 1 - p)) % 4);
    t.emit('keys', 2, 'Look-up table: key 2 is abc, 3 def, 4 ghi, 5 jkl, 6 mno, 7 pqrs, 8 tuv, 9 wxyz.', arrayViz([]), []);
    t.emit('init', 3, 'No words yet.', arrayViz([]), [['out', out]]);
    for (let code = 0; code < 4 ** n; code++) {
      const pl = places(code);
      t.emit('code', 4, `code = ${S(code)}: in base 4 that picks positions ${pl.join(', ')} on the keys ${digits.split('').join(', ')}.`, arrayViz(pl), [['code', code]]);
      let w = '';
      let c = code;
      t.emit('reset', 5, `Start an empty word; c = ${S(code)} will be taken apart.`, arrayViz(pl), [['word', w], ['c', c]]);
      for (let p = n - 1; p >= 0; p--) {
        const key = digits[p] ?? '2';
        t.emit('key', 6, `p = ${S(p)}: key ${key} (letters ${KEYS[Number(key)] ?? ''}).`, arrayViz(pl, { highlight: [p], marks: { p } }), [['p', p], ['c', c]]);
        const ch = (KEYS[Number(key)] ?? '')[c % 4] ?? '?';
        w = ch + w;
        t.emit('letter', 7, ch === '?' ? `Position ${S(c % 4)} does not exist on key ${key}: put "?" in front.` : `Position ${S(c % 4)} on key ${key} is "${ch}": the word is now "${w}".`, arrayViz(pl, { highlight: [p], marks: { p } }), [['p', p], ['word', w]]);
        c = Math.floor(c / 4);
        t.emit('shift', 8, `Drop that base-4 digit: c = ${S(c)}.`, arrayViz(pl, { highlight: [p], marks: { p } }), [['c', c]]);
      }
      const ok = !w.includes('?');
      if (ok) out.push(w);
      t.emit('filter', 10, ok ? `"${w}" uses only real letters: keep it.` : `"${w}" has a missing letter: drop it.`, arrayViz(pl), [['out', out]]);
    }
    t.emit('return', 12, `Return the ${S(out.length)} words out of ${S(4 ** n)} codes.`, arrayViz([]), [['out', out]]);
    return out;
  },
};

export const letterCombinations: AlgorithmDef<Digits, string[]> = {
  id: 'letter-combinations',
  title: 'Letter Combinations of a Phone Number',
  source: credit(43, 'Letter Combinations of a Phone Number', 182, 'letter-combinations-of-a-phone-number'),
  family: 'recursion',
  catalogueIds: ['t0043'],
  fields: [{ name: 'digits', label: 'Digits', hint: '1 to 3 digits from 2 to 9, no spaces, e.g. 47.' }],
  limits: '1–3 digits, each 2–9. (The original allows 4 digits; 3 keep the brute force under 64 codes.)',
  parse(raw) {
    const d = word((raw['digits'] ?? '').replace(/[\s,]+/g, ''), 'digits', { min: 1, max: 3, alphabet: /^[2-9]+$/, describe: 'the digits 2 to 9' });
    if (!d.ok) return d;
    if (d.input.length === 0) return err('digits', 'Enter at least one digit.');
    return { ok: true, input: { digits: d.input } };
  },
  optimalName: 'Backtracking: one letter per key, depth by depth',
  approaches: [lettersBrute],
  listing: `function solve({ digits }) {
  const keys = ['', '', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz'];
  const out = [];
  function go(i, word) {
    if (i === digits.length) {
      out.push(word);
      return;
    }
    for (const ch of keys[Number(digits[i])]) {
      go(i + 1, word + ch);
    }
  }
  go(0, '');
  return out;
}`,
  syntaxLines: [8, 11, 12, 15],
  notes: [
    N(1, 'Declares solve, which lists every word the pressed digits can spell.', 'The playground and the tests call solve with the parsed digit string.', 'The input object is destructured so the digits can be used by name.', 'A nested helper does the search; solve only starts it and returns.', 'Any "every combination of one choice per slot" task.'),
    N(2, 'Lists the letters printed on each phone key, by digit.', 'Each pressed key contributes one of its own letters.', 'Index d holds the letters of key d; 7 and 9 have four letters, the others three.', 'An object keyed by digit works too; an array is shorter.', 'Lookup tables for small fixed mappings.'),
    N(3, 'Creates the empty answer list.', 'Each finished word is pushed onto it.', 'An array literal that grows with push.', 'Nothing else needs preparing.', 'Collecting the leaves of a search.'),
    N(4, 'Defines the search step: word spells the first i keys; extend it.', 'Each depth of the recursion chooses the letter for one key.', 'Strings are values, so word + ch builds a new word and nothing needs undoing.', 'A shared array of letters with push and pop works too, joined at the end.', 'Cartesian products of a few small choice lists.'),
    N(5, 'Checks whether a letter has been chosen for every key.', 'Then word is a complete spelling.', 'i equals the number of digits once every key is used.', 'Stopping one level earlier would need a special case for the last key.', 'The base case of a depth-per-slot recursion.'),
    N(6, 'Records the finished word.', 'It has one letter for each pressed key.', 'Strings never change, so the word can be pushed without copying.', 'With a shared array the letters would have to be joined into a copy here.', 'Collecting one result per leaf.'),
    N(7, 'Returns from a complete word.', 'There are no more keys to choose letters for.', 'Control goes back to the caller, which tries its next letter.', 'An early return keeps the loop below free of checks.', 'Ending a branch of a recursion.'),
    N(9, 'Tries each letter of key i in turn.', 'Every letter on the key leads to different words.', 'for...of walks the characters of the key\'s letter string, in alphabetical order.', 'Only real letters are tried, so no impossible word is built, unlike the base-4 count.', 'Branching once per available option.'),
    N(10, 'Chooses the rest of the letters with ch added.', 'The next key is i + 1, and the word has grown by one letter.', 'The new string is passed down; this call\'s word is unchanged.', 'Passing the same mutable array would need a pop afterwards.', 'The "explore" step of backtracking.'),
    N(13, 'Starts at the first key with an empty word.', 'No letter has been chosen yet.', 'One top-level call; it returns when every word is recorded.', 'Starting at index 0 keeps the words in the order the keys were pressed.', 'Kicking off a recursive search.'),
    N(14, 'Returns every word.', 'Each leaf of the search recorded one.', 'Letters are tried in order on each key, so the words come out alphabetically.', 'No sort and no filter are needed.', 'The end of a backtracking enumeration.'),
  ],
  complexity: { time: 'O(n · 4ⁿ)', space: 'O(n)', reason: 'There are at most 4ⁿ words and building each costs up to n; only real letters are tried. Besides the output, the recursion is n + 1 calls deep.' },
  run({ digits }, t) {
    const c = new CallTree();
    const out: string[] = [];
    t.emit('keys', 2, 'Look-up table: key 2 is abc, 3 def, 4 ghi, 5 jkl, 6 mno, 7 pqrs, 8 tuv, 9 wxyz.', c.pic(), []);
    t.emit('init', 3, 'No words yet.', c.pic(), [['out', out]]);
    const go = (i: number, w: string): void => {
      const id = c.enter(`go(${S(i)}, "${w}")`, w === '' ? '·' : w, `key ${i < digits.length ? digits[i] ?? '' : 'done'}`);
      t.emit('call', 4, `Call go(${S(i)}, "${w}"): ${S(i)} of ${S(digits.length)} keys have a letter.`, c.pic(), [['i', i], ['word', w]]);
      if (i === digits.length) {
        t.emit('full', 5, `Every key has a letter: "${w}" is complete.`, c.pic(), [['i', i], ['word', w]]);
        out.push(w);
        c.results.push(w);
        t.emit('collect', 6, `Record "${w}". ${S(out.length)} word(s) so far.`, c.pic(), [['word', w]]);
        c.leave(id);
        t.emit('return', 7, `go(${S(i)}, "${w}") returns to try the next letter above it.`, c.pic(), [['word', w]]);
        return;
      }
      const key = digits[i] ?? '2';
      for (const ch of KEYS[Number(key)] ?? '') {
        t.emit('letter', 9, `Key ${key} offers "${ch}" for position ${S(i)}.`, c.pic(), [['i', i], ['word', w], ['ch', ch]]);
        t.emit('recurse', 10, `Go deeper with the word "${w + ch}".`, c.pic(), [['i', i], ['word', w], ['ch', ch]]);
        go(i + 1, w + ch);
      }
      c.leave(id);
    };
    t.emit('start', 13, 'Start at the first key with an empty word.', c.pic(), []);
    go(0, '');
    t.emit('return', 14, `Return the ${S(out.length)} words, in alphabetical order.`, c.pic(), [['out', out]]);
    return out;
  },
  oracle({ digits }) {
    // The Cartesian product of the keys' letters, built key by key.
    return digits.split('').reduce<string[]>((acc, d) => acc.flatMap((w) => [...(KEYS[Number(d)] ?? '')].map((ch) => w + ch)), ['']);
  },
  format: (o) => {
    const c = [...o].sort();
    return `${S(c.length)} words: ${c.join(' ')}`;
  },
  teaching: {
    statement: 'On a phone keypad, keys 2 to 9 carry letters: 2 abc, 3 def, 4 ghi, 5 jkl, 6 mno, 7 pqrs, 8 tuv, 9 wxyz. Given the digits pressed, list every string that takes one letter from each pressed key, in the order the keys were pressed. The strings may be listed in any order.',
    inputFormat: 'digits: a string of digits, each from 2 to 9.',
    outputFormat: 'Every possible string, one letter per digit. Odyssey prints them in alphabetical order.',
    intuition: 'It is a choice of one letter for each key. Choose the first key\'s letter, then the second\'s, and so on; each complete set of choices is one string. The choices form a tree whose leaves are the answers.',
    bruteForce: 'Count from 0 to 4ⁿ − 1 and read each number in base 4 as a position on each key, spelling a word; drop the words that point past the end of a three-letter key. Codes for impossible words are spelled and wasted.',
    optimal: 'Recursion with one depth per key, trying only the letters that key really has. The output itself has up to 4ⁿ strings of length n, so O(n · 4ⁿ) is the best possible.',
    edgeCases: ['One digit: the answer is just that key\'s letters.', 'Keys 7 and 9 have four letters, the others three: "79" gives 16 words, "23" gives 9.', 'A repeated digit, like "22": the same key twice, giving aa, ab, … cc.'],
    mistakes: ['Giving 7 or 9 only three letters, losing the words with s or z.', 'Building the word in a shared array and forgetting to undo after the call.', 'Treating the digit character as an index without converting it to a number in languages that need it.'],
    hints: ['How many letters can the first key give? And for each of those, the second key?', 'What should happen when every key already has a letter?', 'Does passing a new string down need any undo step?'],
    interview: 'Draw the tree for two digits, write the recursion, and state the size of the output (product of the keys\' letter counts). Mention the iterative version that grows a list of prefixes key by key.',
  },
  examples: [
    { name: 'Two keys', raw: { digits: '47' }, why: 'Key 7 has four letters: 3 × 4 = 12 words, and the brute force drops 4 impossible codes.' },
    { name: 'One key', raw: { digits: '9' }, why: 'The smallest input: the four letters w, x, y, z.' },
    { name: 'Same key twice', raw: { digits: '22' }, why: 'Nine words from one key used twice; 7 of the 16 codes are impossible.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 3);
    return { digits: Array.from({ length: n }, () => S(randInt(rand, 2, 9))).join('') };
  },
};

// ───────────────────────────── 183. Palindrome Partitioning ─────────────────────────────

interface Str {
  readonly s: string;
}

const isPalText = (x: string): boolean => x === [...x].reverse().join('');

function cutsViz(s: string, mask: number, at: number | null): Viz {
  return { kind: 'bits', width: Math.max(1, s.length - 1), rows: [{ label: `cuts in "${s}"`, value: mask }], hot: at === null ? null : 0 };
}

const palBrute: Approach<Str, string[][]> = {
  key: 'brute',
  name: 'Try every way to cut, keep the all-palindrome ones',
  idea: 'A string of length n has n − 1 gaps, and each gap is cut or not: read every number from 0 to 2ⁿ⁻¹ − 1 as a set of cuts, split the string there, and keep the split when every piece is a palindrome. Every split is built, even when its first piece already fails.',
  listing: `function solve({ s }) {
  const out = [];
  const isPal = (t) => t === [...t].reverse().join('');
  for (let mask = 0; mask < 2 ** (s.length - 1); mask++) {
    let parts = [], from = 0;
    for (let k = 1; k <= s.length; k++) {
      if (k < s.length && !((mask >> (k - 1)) & 1)) continue;
      parts.push(s.slice(from, k));
      from = k;
    }
    if (parts.every(isPal)) out.push(parts);
  }
  return out;
}`,
  syntaxLines: [10, 12, 14],
  notes: [
    N(1, 'Declares solve, which lists every way to cut s into palindromes.', 'The playground and the tests call solve with the parsed string.', 'The input object is destructured so the string can be used by name.', 'A loop over bit masks needs no recursion and is easy to check.', 'A first, obviously-correct answer to a partition problem.'),
    N(2, 'Creates the empty answer list.', 'Every split made only of palindromes is added to it.', 'An array literal that grows with push.', 'Nothing else needs preparing.', 'Collecting the results of a filter.'),
    N(3, 'Defines a test: is a piece the same backwards?', 'Every piece of an answer must be a palindrome.', 'It reverses the characters and compares with the original.', 'Two pointers moving inwards use no extra string; this is shorter to read.', 'Checking palindromes in small inputs.'),
    N(4, 'Counts mask over every set of cuts.', 'n − 1 gaps, each cut or not, give 2ⁿ⁻¹ ways to split the string.', 'Bit k − 1 of mask says whether to cut after the first k characters.', 'Recursion over "cut here or not" gives the same splits.', 'Enumerating all ways to split a sequence.'),
    N(5, 'Starts an empty list of pieces, with the next piece starting at index 0.', 'The split for this mask is built from scratch.', 'from marks where the current piece begins.', 'A fresh array per mask means kept splits are never changed later.', 'Cutting a sequence at chosen positions.'),
    N(6, 'Walks every gap position k, and the end of the string.', 'A piece ends at each cut and at the very end.', 'k runs from 1 to n; k = n is the end of the string.', 'Reading only the set bits of mask would skip the uncut gaps faster.', 'Scanning cut positions left to right.'),
    N(7, 'Moves on when there is no cut after k characters.', 'Without a cut the current piece keeps growing.', 'The end of the string always closes a piece; otherwise bit k − 1 decides.', 'A positive test around lines 8–9 would nest them one level deeper.', 'Skipping positions that do not end a piece.'),
    N(8, 'Cuts the piece from from up to k.', 'It is one piece of this split.', 'slice takes the characters from index from to k − 1.', 'Keeping index pairs instead of strings would save copies but need converting later.', 'Splitting a string at known positions.'),
    N(9, 'Starts the next piece where this one ended.', 'Pieces must cover the string with no gaps or overlaps.', 'from moves to k.', 'Nothing simpler: one index remembers where the next piece starts.', 'Walking a string piece by piece.'),
    N(11, 'Keeps the split if every piece is a palindrome.', 'That is exactly what an answer is.', 'every stops at the first piece that fails.', 'Checking pieces while cutting would stop earlier, which is what the optimal search does.', 'The filter half of enumerate-then-filter.'),
    N(13, 'Returns every palindrome split.', 'All 2ⁿ⁻¹ ways to cut have been checked.', 'They come in mask order; any order is accepted and Odyssey prints them sorted.', 'Sorting here is not required by the problem.', 'The end of an enumerate-then-filter solution.'),
  ],
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(n · 2ⁿ)', reason: 'Each of the 2ⁿ⁻¹ masks splits the string and checks the pieces in O(n); the answers can hold many splits.' },
  run({ s }, t) {
    const out: string[][] = [];
    t.emit('init', 2, 'No palindrome splits found yet.', cutsViz(s, 0, null), [['out', out]]);
    t.emit('helper', 3, 'isPal(t) compares a piece with its own reverse.', cutsViz(s, 0, null), []);
    for (let mask = 0; mask < 2 ** (s.length - 1); mask++) {
      const cuts = bitsOf(mask, s.length - 1).map((b) => b + 1);
      t.emit('mask', 4, `mask = ${S(mask)}: cut after ${cuts.length === 0 ? 'no character (the whole string is one piece)' : `character ${cuts.join(', ')}`}.`, cutsViz(s, mask, mask), [['mask', mask]]);
      const parts: string[] = [];
      let from = 0;
      t.emit('reset', 5, 'Start a new split: no pieces yet, the next piece starts at index 0.', cutsViz(s, mask, mask), [['parts', parts], ['from', from]]);
      for (let k = 1; k <= s.length; k++) {
        t.emit('gap', 6, k < s.length ? `k = ${S(k)}: the gap after character ${S(k)}.` : `k = ${S(k)}: the end of the string.`, cutsViz(s, mask, mask), [['k', k], ['from', from]]);
        if (k < s.length && ((mask >> (k - 1)) & 1) === 0) {
          t.emit('nocut', 7, `No cut after character ${S(k)}: the piece keeps growing.`, cutsViz(s, mask, mask), [['k', k]]);
          continue;
        }
        t.emit('cut', 7, k < s.length ? `Cut after character ${S(k)}.` : 'The end of the string closes the last piece.', cutsViz(s, mask, mask), [['k', k]]);
        parts.push(s.slice(from, k));
        t.emit('piece', 8, `Piece "${s.slice(from, k)}": parts is now ${show(parts)}.`, cutsViz(s, mask, mask), [['parts', parts]]);
        from = k;
        t.emit('from', 9, `The next piece starts at index ${S(from)}.`, cutsViz(s, mask, mask), [['from', from]]);
      }
      const bad = parts.find((p) => !isPalText(p));
      if (bad === undefined) out.push(parts);
      t.emit('filter', 11, bad === undefined ? `Every piece of ${show(parts)} is a palindrome: keep it.` : `"${bad}" is not a palindrome: drop ${show(parts)}.`, cutsViz(s, mask, mask), [['out', out.length]]);
    }
    t.emit('return', 13, `Return the ${S(out.length)} palindrome split(s) out of ${S(2 ** (s.length - 1))}.`, cutsViz(s, 0, null), [['count', out.length]]);
    return out;
  },
};

export const palindromePartitioning: AlgorithmDef<Str, string[][]> = {
  id: 'palindrome-partitioning',
  title: 'Palindrome Partitioning',
  source: credit(136, 'Palindrome partitioning', 183, 'palindrome-partitioning'),
  family: 'recursion',
  catalogueIds: ['t0136'],
  fields: [{ name: 's', label: 'String', hint: '1 to 7 lowercase letters, e.g. abba.' }],
  limits: '1–7 lowercase letters. (The original allows 16; 7 keep the brute force to 64 ways of cutting.)',
  parse(raw) {
    const s = word(raw['s'], 's', { min: 1, max: 7, alphabet: /^[a-z]+$/, describe: 'lowercase letters a to z' });
    return s.ok ? { ok: true, input: { s: s.input } } : s;
  },
  optimalName: 'Backtracking that only cuts off palindromic pieces',
  approaches: [palBrute],
  listing: `function solve({ s }) {
  const out = [], parts = [];
  const isPal = (t) => t === [...t].reverse().join('');
  function go(start) {
    if (start === s.length) {
      out.push([...parts]);
      return;
    }
    for (let end = start + 1; end <= s.length; end++) {
      const piece = s.slice(start, end);
      if (!isPal(piece)) continue;
      parts.push(piece);
      go(end);
      parts.pop();
    }
  }
  go(0);
  return out;
}`,
  syntaxLines: [8, 15, 16, 19],
  notes: [
    N(1, 'Declares solve, which lists every way to cut s into palindromes.', 'The playground and the tests call solve with the parsed string.', 'The input object is destructured so the string can be used by name.', 'A nested helper does the search; solve only starts it and returns.', 'Any "split a sequence every valid way" problem.'),
    N(2, 'Creates the answer list and the pieces cut so far.', 'parts holds the pieces along the current path of choices.', 'Both start empty; parts is shared and changed in place.', 'One shared array with push and pop avoids copying per call.', 'Any backtracking search.'),
    N(3, 'Defines a test: is a piece the same backwards?', 'Only palindromic pieces may be cut off.', 'It reverses the characters and compares with the original.', 'A table of which ranges are palindromes, filled once in O(n²), makes each test O(1) for long strings.', 'Checking palindromes in small inputs.'),
    N(4, 'Defines the search step: everything before start is already cut.', 'Each call chooses the next piece, starting at index start.', 'start is the index where the next piece begins.', 'Deciding "cut or not" for every gap also works, but tests pieces later.', 'Partition searches over a sequence.'),
    N(5, 'Checks whether the whole string has been cut.', 'Then parts is a complete split into palindromes.', 'start reaches the length once the last piece ends at the end.', 'Nothing else signals completion as directly.', 'The base case of a partition recursion.'),
    N(6, 'Records a copy of the pieces.', 'parts keeps changing as the search backs up.', '[...parts] copies the current pieces into a new array.', 'Pushing parts itself would leave every answer pointing at one array that ends up empty.', 'Saving a result out of shared backtracking state.'),
    N(7, 'Returns from a complete split.', 'There is nothing left to cut on this path.', 'Control goes back to the caller, which removes its last piece.', 'An early return keeps the loop below simple.', 'Ending a branch of a recursion.'),
    N(9, 'Tries every end for the next piece, shortest first.', 'The next piece can be any length that fits in the string.', 'end runs from start + 1 to the length; the piece is s[start..end − 1].', 'Trying longest first gives the same splits in reverse order.', 'Choosing the next block of a partition.'),
    N(10, 'Cuts out the candidate piece.', 'It is tested before anything is built on it.', 'slice copies the characters from start to end − 1.', 'Index pairs would avoid copying but need converting later.', 'Taking a substring for a check.'),
    N(11, 'Skips the piece if it is not a palindrome.', 'No split that starts with it can be an answer, so the whole branch is cut off.', 'continue moves to the next, longer piece.', 'This early test is what makes the search faster than trying every cut.', 'Pruning a search as soon as a choice is invalid.'),
    N(12, 'Adds the palindrome piece to the split.', 'This is the choice explored on this branch.', 'push appends to the shared parts array.', 'Passing a new array down avoids the undo, at the cost of a copy.', 'The "choose" step of backtracking.'),
    N(13, 'Cuts the rest of the string, starting at end.', 'Everything up to end is now covered by palindromes.', 'The recursion goes one piece deeper.', 'Recursion mirrors "first piece, then split the rest" directly.', 'The "explore" step of backtracking.'),
    N(14, 'Removes the piece again.', 'The next, longer piece must start from the same split this call began with.', 'pop removes exactly what line 12 added.', 'Undoing in place keeps the shared array correct.', 'The "unchoose" step of backtracking.'),
    N(17, 'Starts cutting at index 0.', 'Nothing has been cut yet.', 'One top-level call; it returns when every split is recorded.', 'Starting at the left keeps the pieces in reading order.', 'Kicking off a recursive search.'),
    N(18, 'Returns every palindrome split.', 'Each was recorded when the cuts reached the end of the string.', 'Shorter first pieces are tried first, so the splits come out in lexicographic order.', 'No sort and no filter are needed.', 'The end of a backtracking enumeration.'),
  ],
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(n)', reason: 'A string like "aaaa" has 2ⁿ⁻¹ splits and each costs O(n) to check and copy, but any piece that is not a palindrome cuts its whole branch. Besides the output, parts and the recursion are at most n deep.' },
  run({ s }, t) {
    const c = new CallTree();
    const out: string[][] = [];
    const parts: string[] = [];
    t.emit('init', 2, 'No splits found yet, and nothing cut.', c.pic(), [['parts', parts]]);
    t.emit('helper', 3, 'isPal(t) compares a piece with its own reverse.', c.pic(), []);
    const go = (start: number): void => {
      const id = c.enter(`go(${S(start)})`, S(start), parts.length === 0 ? '—' : parts.join('|'));
      const vars = (end: number | null) => [['start', start], ['end', end ?? '—'], ['parts', [...parts]]] as const;
      t.emit('call', 4, `Call go(${S(start)}): "${s.slice(0, start)}" is cut as ${show(parts)}, "${s.slice(start)}" is left.`, c.pic(), vars(null));
      if (start === s.length) {
        t.emit('full', 5, `start = ${S(start)} is the end: the whole string is cut into palindromes.`, c.pic(), vars(null));
        out.push([...parts]);
        c.results.push(parts.join(' | '));
        t.emit('collect', 6, `Record ${show(parts)}.`, c.pic(), vars(null));
        c.leave(id);
        t.emit('return', 7, 'This split is complete, so return to the caller.', c.pic(), vars(null));
        return;
      }
      for (let end = start + 1; end <= s.length; end++) {
        t.emit('try', 9, `end = ${S(end)}: try a piece from index ${S(start)} to ${S(end - 1)}.`, c.pic(), vars(end));
        const piece = s.slice(start, end);
        t.emit('piece', 10, `The candidate piece is "${piece}".`, c.pic(), vars(end));
        if (!isPalText(piece)) {
          t.emit('skip', 11, `"${piece}" is not a palindrome: no split can start this way, so skip it.`, c.pic(), vars(end));
          continue;
        }
        t.emit('ok', 11, `"${piece}" reads the same backwards: it can be a piece.`, c.pic(), vars(end));
        parts.push(piece);
        t.emit('pick', 12, `Cut off "${piece}": parts is now ${show(parts)}.`, c.pic(), vars(end));
        t.emit('recurse', 13, `Cut the rest, "${s.slice(end)}", starting at index ${S(end)}.`, c.pic(), vars(end));
        go(end);
        parts.pop();
        t.emit('undo', 14, `Back in go(${S(start)}): remove "${piece}", parts is ${show(parts)} again.`, c.pic(), vars(end));
      }
      c.leave(id);
    };
    t.emit('start', 17, `Start cutting "${s}" at index 0.`, c.pic(), []);
    go(0);
    t.emit('return', 18, `Return the ${S(out.length)} palindrome split(s).`, c.pic(), [['count', out.length]]);
    return out;
  },
  oracle({ s }) {
    // Every split = a palindromic first piece followed by any split of the rest.
    const splits = (x: string): string[][] =>
      x === '' ? [[]] : Array.from({ length: x.length }, (_, j) => x.slice(0, j + 1)).filter((p) => p === p.split('').reverse().join('')).flatMap((p) => splits(x.slice(p.length)).map((r) => [p, ...r]));
    return splits(s);
  },
  format: (o) => {
    const c = [...o].map((p) => [...p]).sort(lexStrs);
    return `${S(c.length)} split(s): ${c.map((p) => `[${p.join(' | ')}]`).join(' ')}`;
  },
  teaching: {
    statement: 'Given a string of lowercase letters, list every way to cut it into consecutive pieces so that every piece is a palindrome (reads the same forwards and backwards). The pieces of a split stay in their original order. The splits may be listed in any order.',
    inputFormat: 's: a string of lowercase letters.',
    outputFormat: 'Every split into palindromic pieces. Odyssey prints the splits in lexicographic order, shorter first pieces first.',
    intuition: 'Choose the first piece: any prefix that is a palindrome. Then split the rest the same way. A prefix that is not a palindrome can never start an answer, so that whole branch is skipped at once.',
    bruteForce: 'A string of length n has n − 1 gaps; try all 2ⁿ⁻¹ ways to cut them and keep the splits whose pieces are all palindromes. Every split is built and checked in full.',
    optimal: 'Backtracking: from index start, try each end, and recurse only when s[start..end − 1] is a palindrome. Still exponential in the worst case ("aaaa…" has 2ⁿ⁻¹ answers), but branches with a bad piece are never explored. For long strings a precomputed palindrome table makes each check O(1).',
    edgeCases: ['One letter: the only split is the letter itself.', 'All letters equal, like "aaaa": every one of the 2ⁿ⁻¹ cuts is an answer.', 'No two neighbours equal and no longer palindromes, like "abc": only the split into single letters.'],
    mistakes: ['Pushing parts instead of a copy, so every recorded split ends up empty.', 'Forgetting to pop the piece after the recursive call.', 'Off-by-one slicing: using end inclusive in a language whose slice excludes the end.'],
    hints: ['Every split begins with some first piece. Which first pieces are allowed?', 'Once the first piece is chosen, what problem is left?', 'If a prefix is not a palindrome, is there any point looking deeper?'],
    interview: 'Write the recursion "palindromic prefix + split of the rest", then mention the O(n²) palindrome table to speed up checks, and the related DP problem of the minimum number of cuts.',
  },
  examples: [
    { name: 'Mixed', raw: { s: 'abaab' }, why: 'Several splits, and many prefixes like "ab" that are skipped at once.' },
    { name: 'One letter', raw: { s: 'z' }, why: 'The smallest input: one split with one piece.' },
    { name: 'All the same', raw: { s: 'aaaa' }, why: 'Every one of the 8 ways to cut is an answer.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 7);
    const letters = rand() < 0.6 ? 'ab' : 'abc';
    return { s: Array.from({ length: n }, () => letters[randInt(rand, 0, letters.length - 1)] ?? 'a').join('') };
  },
};

/** Sheet order: 178, 180, 181, 182, 183. */
export const BACKTRACKING_1 = [combinationSumII, subsetsII, combinationSumIII, letterCombinations, palindromePartitioning] as const;
