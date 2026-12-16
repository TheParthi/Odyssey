import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly plates: number[];
}

const header = solveNote(
  'returns the length of the longest prefix of plates that can be sent through the soapy stacks onto the clean stack in increasing order',
  'plates',
  'A plain function is enough; the answer is one length.',
  'Sorting a stream with several stacks, as in rail-yard shunting or stack-sortable permutations.',
);

/**
 * Independent check: explore every reachable state (next dirty plate, soapy stacks, plates washed)
 * with explicit moves — place on any stack, open a new one, or wash the leftmost top — for each
 * prefix length, longest first.
 */
function prefixWorks(plates: ReadonlyArray<number>, k: number): boolean {
  const order = plates.slice(0, k).sort((a, b) => a - b);
  const seen = new Set<string>();
  const todo: Array<[number, number[][], number]> = [[0, [], 0]];
  while (todo.length > 0) {
    const [i, stacks, w] = todo.pop() as [number, number[][], number];
    const key = `${String(i)}|${JSON.stringify(stacks)}|${String(w)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (w === k) return true;
    const first = stacks[0];
    if (first !== undefined && first[first.length - 1] === order[w]) {
      const after = stacks.map((s) => s.slice());
      after[0]?.pop();
      if (after[0]?.length === 0) after.shift();
      todo.push([i, after, w + 1]);
    }
    if (i < k) {
      for (let j = 0; j <= stacks.length; j++) {
        const after = stacks.map((s) => s.slice());
        if (j === stacks.length) after.push([plates[i] ?? 0]);
        else after[j]?.push(plates[i] ?? 0);
        todo.push([i + 1, after, w]);
      }
    }
  }
  return false;
}

function stacksOf(v: unknown): number[][] | null {
  if (!Array.isArray(v)) return null;
  return v.map((s): number[] => (Array.isArray(s) ? s.filter((x): x is number => typeof x === 'number') : []));
}

export const maximumWashablePrefix = problem<In, number>({
  id: 'maximum-washable-prefix',
  title: 'Maximum Washable Prefix',
  source: restCredit(1303, 'Maximum Washable Prefix', [
    page('TakeUForward practice page: "Maximum Washable Prefix"', 'https://takeuforward.org/practice/dsa/maximum-washable-prefix'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t1303'],
  fields: [{ name: 'plates', label: 'Plates (top of the dirty pile first)', hint: 'The numbers 1 to n in any order, each once, separated by commas. n from 1 to 5.' }],
  limits: 'n from 1 to 5, and plates holds each of 1..n exactly once. (The original allows up to 100,000 plates; the exhaustive search branches over every pile for every plate, and five plates keep it within the step budget.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['plates'], 'plates', { min: 1, max: 5, lo: 1, hi: 5 });
    if (!a.ok) return a;
    const n = a.input.length;
    const sorted = a.input.slice().sort((x, y) => x - y);
    for (let k = 0; k < n; k++) {
      if (sorted[k] !== k + 1) return err('plates', `plates must hold each number from 1 to ${String(n)} exactly once (a permutation).`);
    }
    return { ok: true, input: { plates: a.input } };
  },
  oracle({ plates }) {
    for (let k = plates.length; k >= 1; k--) if (prefixWorks(plates, k)) return k;
    return 0;
  },
  format: (o) => S(o),
  pic(v, input): Viz {
    const n = input.plates.length;
    const st = stacksOf(v['next']) ?? stacksOf(v['st']) ?? stacksOf(v['stacks']) ?? [];
    const width = Math.max(n, ...st.map((s) => s.length), 1);
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const cells: string[][] = [Array.from({ length: width }, (_, c): string => (c < n ? S(input.plates[c]) : ''))];
    const tones: Array<Array<'plain' | 'on' | 'done' | 'muted'>> = [Array.from({ length: width }, (_, c): 'plain' | 'on' | 'done' | 'muted' => (c === i ? 'on' : i !== null && c < i ? 'done' : 'plain'))];
    const labels = ['dirty, top first'];
    st.forEach((s, r) => {
      cells.push(Array.from({ length: width }, (_, c): string => (c < s.length ? S(s[c]) : '')));
      tones.push(Array.from({ length: width }, (_, c): 'plain' | 'on' | 'done' | 'muted' => (c === s.length - 1 ? 'on' : 'plain')));
      labels.push(`soapy ${String(r + 1)} (bottom→top)`);
    });
    const washed = typeof v['last'] === 'number' ? v['last'] : typeof v['done'] === 'number' ? v['done'] : null;
    if (washed !== null) {
      cells.push(Array.from({ length: width }, (_, c): string => (c === 0 ? S(washed) : '')));
      tones.push(Array.from({ length: width }, (_, c): 'plain' | 'on' | 'done' | 'muted' => (c === 0 ? 'done' : 'plain')));
      labels.push(typeof v['last'] === 'number' ? 'last washed' : 'plates washed');
    }
    return gridViz(cells, { tones, rowLabels: labels, colLabels: Array.from({ length: width }, (_, c) => S(c)), depsLabel: 'plates and soapy stacks' });
  },
  brute: {
    name: 'Try every stack for every plate',
    idea: 'For a prefix length k, the clean stack must receive the k labels in sorted order. Search over where each plate goes (any soapy stack whose top is larger, or a new stack on the right), washing the next needed plate whenever it sits on top of the leftmost stack. Try k from the full length downwards.',
    watch: ['k', 'need', 'i', 'stacks', 'w', 'st', 'done', 'j', 'next', 'ok', 'fits'],
    listing: `function solve({ plates }) {
  function canFinish(k, need, i, stacks, w) {
    const st = stacks.map((s) => s.slice());
    let done = w;
    while (st.length > 0 && st[0][st[0].length - 1] === need[done]) {
      st[0].pop();
      done++;
      if (st[0].length === 0) st.shift();
    }
    if (i === k) return done === k;
    for (let j = 0; j <= st.length; j++) {
      if (j < st.length && st[j][st[j].length - 1] < plates[i]) continue;
      const next = st.map((s) => s.slice());
      if (j === next.length) next.push([]);
      next[j].push(plates[i]);
      const ok = canFinish(k, need, i + 1, next, done);
      if (ok) return true;
    }
    return false;
  }
  for (let k = 2; k <= plates.length; k++) {
    const need = plates.slice(0, k).sort((a, b) => a - b);
    const fits = canFinish(k, need, 0, [], 0);
    if (!fits) return k - 1;
  }
  return plates.length;
}`,
    notes: [
      header,
      N(2, 'Declares canFinish: can the first k plates all be washed, from this state?', 'The search state is the next dirty plate i, the soapy stacks and how many plates are washed.', 'Called recursively once per plate placed; need lists the k labels in washing order.', 'A queue of states (breadth-first) would explore the same space without recursion.', 'Exhaustive search with backtracking.'),
      N(3, 'Copies the soapy stacks into st.', 'Each branch of the search must not disturb the stacks of its siblings.', 'map with slice copies every stack.', 'Undoing changes after each call avoids copies but needs more care.', 'Copy-on-branch backtracking.'),
      N(4, 'Copies the washed count into done.', 'Washing below may increase it for this branch only.', 'A local number starting from w.', 'Changing w directly also works since numbers are passed by value.', 'Local state in a recursive search.'),
      N(5, 'Washes while the leftmost top is the next label the clean stack needs.', 'Washing the needed plate at once never hurts: it must go next anyway, and it frees space.', 'Compares the top of stack 0 with need[done].', 'Washing lazily would add a "wash" choice to the search and blow it up.', 'Taking a forced, safe move eagerly.'),
      N(6, 'Takes that plate off the leftmost soapy stack.', 'It moves to the clean stack.', 'pop removes the top.', 'Only the leftmost stack may be washed from, by the rules.', 'Popping a stack.'),
      N(7, 'Counts one more washed plate.', 'need[done] now points to the next label required.', 'done++ adds one to the washed count.', 'Pushing to a real clean array would show the same thing with more memory.', 'Advancing through a required order.'),
      N(8, 'Removes the leftmost stack when it is empty.', 'The next stack to the right becomes the one plates are washed from.', 'shift removes the first array.', 'Keeping empty stacks would make the "leftmost top" test fail.', 'Dropping an exhausted stack.'),
      N(10, 'Stops when every plate of the prefix has been placed.', 'Nothing more can be washed than what the loop above already washed.', 'Succeeds exactly when all k plates were washed.', 'Continuing would have no plates left to place.', 'Base case of the search.'),
      N(11, 'Tries every soapy stack, plus one new stack on the right, for plate i.', 'The rules let a plate go on top of any soapy stack or start a new one at the right end.', 'j = st.length means "open a new stack".', 'Trying only the leftmost fitting stack is the greedy insight; here every choice is tried.', 'Branching over all placements.'),
      N(12, 'Skips stacks whose top is smaller than plate i.', 'The smaller plate underneath would have to be washed after a larger one, breaking the order.', 'Compares the stack\'s top with plates[i].', 'Without this prune the search tries hopeless branches too.', 'Pruning a branch that can never succeed.'),
      N(13, 'Copies the stacks for this choice.', 'The next branch must start from the untouched st.', 'map with slice again.', 'Push, recurse, then pop would avoid the copy.', 'Copy-on-branch backtracking.'),
      N(14, 'Opens a new empty stack on the right when j is past the end.', 'That is the "start a new soapy stack" choice.', 'Pushes an empty array as the new last stack.', 'Pushing [plates[i]] directly would save one line.', 'Creating a new pile.'),
      N(15, 'Puts plate i on top of stack j.', 'This is the move being tried.', 'push adds it to the end of stack j, which is its top.', 'Storing stacks top-first would need unshift instead.', 'Making one move in a search.'),
      N(16, 'Recurses on the next plate with this placement.', 'The branch succeeds only if the remaining plates can also be placed and washed.', 'canFinish with i + 1, the new stacks and the washed count; the result is kept in ok.', 'Calling it inside the if would run the whole search twice in a traced listing.', 'Depth-first search over choices.'),
      N(17, 'Succeeds as soon as one placement works.', 'One working choice is enough to show the prefix can be washed.', 'Returns true up through every waiting call.', 'Collecting all successes is unnecessary; the first one answers yes.', 'Depth-first search with early success.'),
      N(19, 'Reports failure when no choice for plate i worked.', 'Every placement led to a dead end.', 'Returned after the for loop ends.', 'Memoising failed states would speed this up a lot.', 'Backtracking from a dead end.'),
      N(21, 'Tries prefix lengths k from 2 upwards.', 'A prefix of a washable prefix is washable too, so the first k that fails ends the search.', 'k grows by one each pass; length 1 is always possible and needs no search.', 'Binary searching on k also works, since feasibility only changes once.', 'Finding the largest feasible size of a monotone property.'),
      N(22, 'Lists the first k labels in the order the clean stack needs them.', 'Plates must be washed in increasing label order.', 'slice copies the prefix and sort orders it numerically.', 'Without the comparator, sort would order labels as text (10 before 9).', 'Fixing the target sequence.'),
      N(23, 'Runs the search for the first k plates.', 'The answer for this k decides whether to keep growing the prefix.', 'Starts from no soapy stacks and nothing washed; the result is kept in fits.', 'Calling it inside the if would run the search twice in a traced listing.', 'Feasibility check for one size.'),
      N(24, 'Returns k - 1 when the first k plates cannot all be washed.', 'Every shorter prefix already passed, so k - 1 is the longest washable one.', 'fits is false, so this k is the first that fails.', 'Starting from the state of the previous k is not valid: the target order changes with k.', 'Ending at the first infeasible size.'),
      N(26, 'Returns the full length when every prefix passed.', 'Even the whole pile can be washed in order.', 'Reached after the loop, or at once for a single plate.', 'Testing k = 1 inside the loop would add a pointless search.', 'Success of a full feasibility scan.'),
    ],
    complexity: { time: 'O(n · n!)', space: 'O(n²)', reason: 'For each prefix length the search can branch over up to n stacks for each of n plates, which grows factorially; one path holds copies of at most n stacks of n plates.' },
  },
  optimal: {
    name: 'Greedy placement on the leftmost fitting stack',
    idea: 'Keep stack bottoms increasing from left to right and each stack decreasing upwards. A plate x goes on the leftmost stack whose bottom is larger (found by binary search), or on a new stack at the right. If that stack\'s top is smaller than x, everything smaller than x must be washed first. The first plate smaller than the last washed one ends the prefix.',
    watch: ['stacks', 'last', 'i', 'x', 'lo', 'hi', 'mid', 'target'],
    listing: `function solve({ plates }) {
  const stacks = [];
  let last = 0;
  for (let i = 0; i < plates.length; i++) {
    const x = plates[i];
    if (x < last) return i;
    let lo = 0;
    let hi = stacks.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (stacks[mid][0] < x) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    if (lo === stacks.length) {
      stacks.push([x]);
      continue;
    }
    const target = stacks[lo];
    if (target[target.length - 1] < x) {
      while (stacks[0][stacks[0].length - 1] < x) {
        last = stacks[0].pop();
        if (stacks[0].length === 0) stacks.shift();
      }
      lo = 0;
    }
    stacks[lo].push(x);
  }
  return plates.length;
}`,
    notes: [
      header,
      N(2, 'Starts with no soapy stacks.', 'Stacks appear as plates arrive; each is an array, bottom first.', 'An array of arrays; stacks[0] is the leftmost.', 'A list of linked stacks works the same way.', 'Modelling several piles at once.'),
      N(3, 'Records that nothing has been washed yet.', 'Every later washed plate must be larger than the last one washed.', 'Labels start at 1, so 0 is below all of them.', 'Keeping the whole clean stack would show the same order with more memory.', 'Remembering the last item of a required increasing output.'),
      N(4, 'Takes the dirty plates from the top, one by one.', 'The answer is how far this can go before the rules break.', 'i is also the length of the prefix handled so far.', 'Processing all plates and searching afterwards would lose where it failed.', 'Simulating a process step by step.'),
      N(5, 'Reads the label of the next dirty plate, x.', 'Where x may go depends on its label.', 'Reads plates[i] into a constant.', 'Reading plates[i] everywhere works but is noisier.', 'Naming the current item.'),
      N(6, 'Stops when x is smaller than a plate already washed.', 'x would reach the clean stack after a larger label, so the prefix ends just before x.', 'The prefix of length i is the answer.', 'Continuing could never repair the clean stack.', 'Detecting the first violation.'),
      N(7, 'Starts a binary search at the leftmost stack.', 'Stack bottoms increase from left to right, so the first bottom above x can be found by halving.', 'lo is the lowest candidate index.', 'A left-to-right scan finds the same stack in O(number of stacks).', 'Binary search over a sorted property.'),
      N(8, 'Ends the search range just past the last stack.', 'Index stacks.length means "no stack has a bottom above x".', 'hi is one past the highest candidate.', 'Using stacks.length - 1 needs a different loop condition.', 'Half-open binary search ranges.'),
      N(9, 'Keeps halving while the range is not empty.', 'lo and hi meet at the first stack whose bottom exceeds x.', 'Classic lower-bound loop.', 'A for loop with a fixed count of halvings is equivalent.', 'Lower-bound binary search.'),
      N(10, 'Takes the middle stack of the range.', 'Its bottom decides which half still contains the answer.', '>> 1 halves and rounds down.', 'Math.floor((lo + hi) / 2) is the same.', 'Choosing a probe in binary search.'),
      N(11, 'Checks whether the middle stack\'s bottom is below x.', 'A bottom below x means x cannot sit anywhere in that stack, nor further left.', 'stacks[mid][0] is that stack\'s bottom plate.', 'Comparing tops instead would break the sorted order the search needs.', 'The test of a lower-bound search.'),
      N(12, 'Moves the range past mid.', 'The answer lies to the right of mid.', 'lo = mid + 1 drops mid and everything left of it.', 'Setting lo = mid could loop forever.', 'Narrowing a binary search from the left.'),
      N(14, 'Keeps mid as a possible answer.', 'Its bottom is above x, so the first such stack is mid or earlier.', 'hi = mid keeps mid inside the range.', 'Setting hi = mid - 1 could skip the answer.', 'Narrowing a binary search from the right.'),
      N(17, 'Checks whether no stack has a bottom above x.', 'Then x is larger than every bottom and cannot go on any stack without blocking a smaller plate.', 'lo reached the end of the list.', 'Placing x on top of a smaller plate would break the order.', 'Handling "not found" after a binary search.'),
      N(18, 'Opens a new stack on the right with x.', 'A new right-hand stack is allowed and keeps bottoms increasing.', 'push([x]) appends a stack holding x.', 'Opening it on the left is not allowed by the rules.', 'Starting a new pile.'),
      N(19, 'Moves on to the next plate.', 'x is placed; nothing else to do for it.', 'continue skips the rest of the loop body.', 'An else block would do the same with deeper nesting.', 'Ending one iteration early.'),
      N(21, 'Names the chosen stack target.', 'x will go on top of it, possibly after washing smaller plates.', 'A reference to stacks[lo], not a copy.', 'Writing stacks[lo] twice is equivalent.', 'Naming a selected item.'),
      N(22, 'Checks whether target\'s top is smaller than x.', 'A smaller plate under x would have to be washed after x, which is not allowed, so it must be washed now.', 'Compares the top (last element) with x.', 'If the top is larger, x can simply go on it.', 'Deciding whether forced work is needed.'),
      N(23, 'Washes from the leftmost stack while its top is below x.', 'Stacks left of target hold only plates below x; target\'s small tops must go too, and only the leftmost stack can be washed.', 'Stops at target\'s first plate above x, which exists because its bottom is above x.', 'Washing only target is impossible while stacks to its left still exist.', 'Forced moves before a placement.'),
      N(24, 'Moves the leftmost top to the clean stack.', 'It is the smallest plate available, so the clean order stays increasing.', 'pop returns the plate; last remembers it.', 'Keeping a list of washed plates would show the clean stack itself.', 'Popping into an ordered output.'),
      N(25, 'Drops the leftmost stack once it is empty.', 'The next stack becomes the one to wash from.', 'shift removes the first array.', 'An index to the first live stack would avoid shifting.', 'Removing an exhausted pile.'),
      N(27, 'Points lo at the leftmost stack, which is now target.', 'Every stack left of target was emptied and removed.', 'lo = 0 names the new leftmost stack.', 'Searching again would find the same stack.', 'Fixing an index after the list shifted.'),
      N(29, 'Puts x on top of the chosen stack.', 'Its top is now above x (or it was just cleared down to one), keeping the stack decreasing upwards.', 'push adds x as the new top.', 'Any stack further right would also hold x, but taking the leftmost keeps more options open.', 'Greedy placement.'),
      N(31, 'Returns the full length when every plate was processed.', 'No plate broke the rules, so the whole list can be washed.', 'The remaining stacks can always be washed in order from the left.', 'Counting placed plates in a variable gives the same number.', 'Success after a full simulation.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each plate costs one binary search over the stack bottoms and is pushed and washed at most once; the stacks hold at most n plates.' },
  },
  teaching: {
    statement: 'A pile of dirty plates is labelled 1 to n in some order (the first label is the top plate). Take plates from the top one at a time and put each on a soapy pile: on top of an existing soapy pile, or as a new pile to the right of all others. At any time you may move the top plate of the leftmost soapy pile to the clean pile. The clean pile must receive plates in increasing label order. Return the length of the longest starting part of the dirty pile that can be fully moved to the clean pile this way.',
    inputFormat: 'plates: the numbers 1 to n, each once, top of the dirty pile first.',
    outputFormat: 'One number: the length of the longest washable prefix.',
    intuition: 'A plate on top of a smaller plate is a dead end, so each soapy pile must decrease upwards, and the piles\' bottoms end up increasing left to right. Then each plate has one best place: the leftmost pile whose bottom is bigger. If that pile\'s top is smaller, those small plates (and everything to their left) must be washed now; once something is washed, any later plate smaller than it is too late.',
    bruteForce: 'For each prefix length from longest down, search every way to place each plate (any fitting pile or a new one), washing the next needed plate as soon as it is reachable. Exponential.',
    optimal: 'Simulate the greedy: binary search the leftmost pile with a larger bottom, wash smaller plates when forced, and stop at the first plate smaller than the last washed one: O(n log n).',
    edgeCases: ['One plate → always washable: 1.', 'Already in increasing order → every plate can be washed right away: n.', 'A small label late in the list after larger ones were forced out → the prefix stops there.', 'n up to 100,000 in the original → only the greedy is fast enough.'],
    mistakes: ['Putting a plate on a pile whose top is smaller, which can never be washed in order.', 'Washing more than necessary: plates should leave only when a placement forces them.', 'Placing on any fitting pile instead of the leftmost one with a larger bottom.'],
    hints: ['Can a plate ever sit directly on a smaller plate?', 'Once a plate is washed, what happens if a smaller plate arrives later?', 'Which pile should a new plate go on so that the fewest plates are forced out?'],
    interview: 'Show the invariant (piles decrease upwards, bottoms increase left to right) before the greedy. The answer is monotone in the prefix length, so a feasibility check plus binary search on length is a valid slower plan; the one-pass greedy stops exactly at the first failure.',
  },
  examples: [
    { name: 'Forced wash, then too late', raw: { plates: '5, 2, 4, 1, 3' }, why: 'Plate 4 must go on the pile 5, 2, so 2 is washed first; when 1 arrives, 2 is already clean and 1 is too late. Answer 3.' },
    { name: 'One plate', raw: { plates: '1' }, why: 'The smallest input: one plate is always washable.' },
    { name: 'Washing empties the left pile', raw: { plates: '1, 4, 2, 3, 5' }, why: 'Plate 3 must go on the pile 4, 2, so the whole left pile (1) and then 2 are washed first, and the left pile disappears. All 5 plates work.' },
    { name: 'Several piles, no forced washing', raw: { plates: '2, 5, 1, 4, 3' }, why: 'Each plate finds a pile with a larger bottom and a larger top, so nothing is washed early: all 5 plates work.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const p = Array.from({ length: n }, (_, k): number => k + 1);
    for (let k = n - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const t = p[k] ?? 0;
      p[k] = p[j] ?? 0;
      p[j] = t;
    }
    return { plates: p.join(', ') };
  },
});
