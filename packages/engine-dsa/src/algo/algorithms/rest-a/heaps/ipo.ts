import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly k: number;
  readonly w: number;
  readonly profits: number[];
  readonly capital: number[];
}

const TITLE = 'IPO';

const header = solveNote(
  'returns the money held after finishing at most k projects, each started only when the money held covers its capital need',
  'k, w, profits and capital',
  'A plain function is enough; the only state is the money held and which projects are used.',
  'Choosing investments one at a time when each one unlocks a larger budget for the next.',
);

function heapPic(v: Vars): Viz {
  const heap = Array.isArray(v['heap']) ? (v['heap'] as number[]) : [];
  const highlight: number[] = [];
  for (const key of ['i', 'p', 'j', 'c']) {
    const at = v[key];
    if (typeof at === 'number' && at < heap.length && !highlight.includes(at)) highlight.push(at);
  }
  const pending: string[] = [];
  if (typeof v['money'] === 'number') pending.push(`money ${S(v['money'])}`);
  if (typeof v['round'] === 'number') pending.push(`project ${S(v['round'] + 1)}`);
  if (typeof v['next'] === 'number') pending.push(`next by capital: #${S(v['next'])}`);
  return { kind: 'heap', values: [...heap], highlight, pending, output: [] };
}

export const ipo = problem<In, number>({
  id: 'ipo',
  title: TITLE,
  source: xCredit('x060', TITLE, [
    page(`TakeUForward article: "${TITLE}"`, 'https://takeuforward.org/blogs/data-structure-and-algorithm/ipo'),
    doocs(502, TITLE),
    leetcode('ipo', 502, TITLE),
  ]),
  family: 'heap',
  catalogueIds: ['x060'],
  fields: [
    { name: 'k', label: 'Projects allowed k', hint: 'A whole number from 1 to 8: the most projects you may finish.' },
    { name: 'w', label: 'Starting money w', hint: 'A whole number from 0 to 20.' },
    { name: 'profits', label: 'Profits', hint: 'Whole numbers from 0 to 10, separated by commas. 1 to 8 of them, one per project.' },
    { name: 'capital', label: 'Capital needed', hint: 'Whole numbers from 0 to 20, one per project, in the same order as the profits.' },
  ],
  limits: '1–8 projects; profits 0–10; capital 0–20; k 1–8; w 0–20. (The original allows up to 100,000 projects, k up to 100,000, profits up to 10^4 and capital and w up to 10^9; eight keeps every heap move visible.)',
  parse(raw): Parsed<In> {
    const k = intValue(raw['k'], 'k', 1, 8);
    if (!k.ok) return k;
    const w = intValue(raw['w'], 'w', 0, 20);
    if (!w.ok) return w;
    const p = intList(raw['profits'], 'profits', { min: 1, max: 8, lo: 0, hi: 10 });
    if (!p.ok) return p;
    const c = intList(raw['capital'], 'capital', { min: 1, max: 8, lo: 0, hi: 20 });
    if (!c.ok) return c;
    if (c.input.length !== p.input.length) {
      return { ok: false, errors: [{ field: 'capital', message: `There are ${S(p.input.length)} profits but ${S(c.input.length)} capital values; give one of each per project.` }] };
    }
    return { ok: true, input: { k: k.input, w: w.input, profits: p.input, capital: c.input } };
  },
  oracle({ k, w, profits, capital }) {
    const n = profits.length;
    const memo = new Map<number, number>();
    const best = (mask: number): number => {
      const seen = memo.get(mask);
      if (seen !== undefined) return seen;
      let money = w;
      let used = 0;
      for (let b = 0; b < n; b++) {
        if ((mask >> b) & 1) {
          money += profits[b] ?? 0;
          used++;
        }
      }
      let out = money;
      if (used < k) {
        for (let b = 0; b < n; b++) {
          if (!((mask >> b) & 1) && (capital[b] ?? 0) <= money) out = Math.max(out, best(mask | (1 << b)));
        }
      }
      memo.set(mask, out);
      return out;
    };
    return best(0);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.profits.length) marks['i'] = v['i'];
    if (typeof v['pick'] === 'number' && v['pick'] >= 0) marks['pick'] = v['pick'];
    const done = Array.isArray(v['done']) ? (v['done'] as boolean[]) : [];
    const settled: number[] = [];
    done.forEach((d, idx) => {
      if (d) settled.push(idx);
    });
    return arrayViz(input.profits, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Scan every project each round',
    idea: 'For each of the k rounds, look through all projects not yet done, keep the one with the biggest profit among those the current money can start, finish it and add its profit. Each round costs a full pass, so the work is k times n.',
    watch: ['done', 'money', 'round', 'pick', 'i'],
    listing: `function solve({ k, w, profits, capital }) {
  const done = profits.map(() => false);
  let money = w;
  for (let round = 0; round < k; round++) {
    let pick = -1;
    for (let i = 0; i < profits.length; i++) {
      if (!done[i] && capital[i] <= money && (pick === -1 || profits[i] > profits[pick])) {
        pick = i;
      }
    }
    if (pick === -1) break;
    done[pick] = true;
    money += profits[pick];
  }
  return money;
}`,
    notes: [
      header,
      N(2, 'Creates a done flag for every project, all false.', 'A project can be finished only once, so used ones must be skipped in later rounds.', 'map turns every profit into false, giving one flag per project.', 'Removing finished projects from the arrays would shift indices and cost more.', 'Marking items as used in a repeated selection.'),
      N(3, 'Starts the money held at w.', 'Every capital check compares against the money held right now.', 'A copy of w that grows after each finished project.', 'Changing w itself would work but hides the starting value.', 'A running total that unlocks later choices.'),
      N(4, 'Runs one round per project still allowed.', 'At most k projects may be finished, one per round.', 'round counts from 0 up to k - 1.', 'A while loop on a counter would be the same loop.', 'Repeating a greedy choice a fixed number of times.'),
      N(5, 'Starts the round with no project chosen.', 'The scan below will fill pick with the best affordable project, if any.', '-1 is not a valid index, so it means "nothing found yet".', 'Using null would also work but makes comparisons noisier.', 'A sentinel before a best-so-far scan.'),
      N(6, 'Visits every project index i.', 'Without any ordering, the best affordable project could be anywhere.', 'i runs over all indices in input order.', 'Sorting by capital first would let later rounds skip work; this version does not.', 'The linear scan inside a brute-force greedy.'),
      N(7, 'Checks that i is unused, affordable and more profitable than the current pick.', 'Only a project not yet done whose capital need fits the money held may be started.', 'Three tests joined by &&; the last one accepts i when nothing is picked yet.', 'Splitting it into nested ifs gives the same result over more lines.', 'Filtering candidates and keeping the best in one test.'),
      N(8, 'Records i as the best project this round so far.', 'It beats every affordable project seen before it.', 'A plain assignment of the index.', 'Storing the profit too would avoid one lookup but adds a variable.', 'Updating a running best index.'),
      N(11, 'Stops early when no project is affordable.', 'Money only grows by finishing projects; if none can start now, none ever will.', 'pick still at -1 means the scan found nothing.', 'Running the remaining rounds would just repeat empty scans.', 'Ending a greedy loop once no move is possible.'),
      N(12, 'Marks the chosen project as done.', 'It must not be chosen again in a later round.', 'Sets its flag to true.', 'Setting its profit to -1 instead would damage the input.', 'Recording a used item.'),
      N(13, 'Adds the chosen profit to the money held.', 'Finishing a project returns its profit, which can unlock costlier projects.', 'money grows by profits[pick]; capital is not paid out.', 'Subtracting the capital would be a different problem: here capital is only a threshold.', 'Updating the budget after a greedy step.'),
      N(15, 'Returns the money held at the end.', 'After k rounds, or once nothing is affordable, this is the final capital.', 'money already includes every profit earned.', 'Returning the list of picks would answer a different question.', 'The end of a greedy simulation.'),
    ],
    complexity: { time: 'O(k·n)', space: 'O(n)', reason: 'Each of the k rounds scans all n projects once; the done flags take one slot per project.' },
  },
  optimal: {
    name: 'Sort by capital, keep affordable profits in a max-heap',
    idea: 'Sort projects by capital need. Before each round, move every project the money now covers into a max-heap of profits; then take the heap top. Each project enters the heap once and leaves at most once, so the rounds cost log n each instead of n.',
    watch: ['order', 'heap', 'money', 'next', 'round', 'i', 'p', 'j', 'c'],
    pic: heapPic,
    listing: `function solve({ k, w, profits, capital }) {
  const order = capital.map((_, i) => i).sort((a, b) => capital[a] - capital[b]);
  const heap = [];
  let money = w;
  let next = 0;
  for (let round = 0; round < k; round++) {
    while (next < order.length && capital[order[next]] <= money) {
      heap.push(profits[order[next]]);
      let i = heap.length - 1;
      while (i > 0 && heap[(i - 1) >> 1] < heap[i]) {
        const p = (i - 1) >> 1;
        [heap[i], heap[p]] = [heap[p], heap[i]];
        i = p;
      }
      next++;
    }
    if (heap.length === 0) break;
    money += heap[0];
    heap[0] = heap[heap.length - 1];
    heap.pop();
    let j = 0;
    while (2 * j + 1 < heap.length) {
      let c = 2 * j + 1;
      if (c + 1 < heap.length && heap[c + 1] > heap[c]) c++;
      if (heap[j] >= heap[c]) break;
      [heap[j], heap[c]] = [heap[c], heap[j]];
      j = c;
    }
  }
  return money;
}`,
    notes: [
      header,
      N(2, 'Lists the project indices sorted by capital need, smallest first.', 'Money only grows, so projects become affordable in capital order and a pointer can walk this list once.', 'map makes the indices 0..n-1; sort orders them by their capital value.', 'Sorting pairs [capital, profit] works too; indices keep the input arrays untouched.', 'Unlocking items in threshold order as a budget grows.'),
      N(3, 'Creates an empty max-heap for the profits of affordable projects.', 'Each round needs the largest profit among projects the money covers.', 'A plain array as a binary heap: the parent of slot x is slot (x - 1) >> 1.', 'A sorted list would cost O(n) per insert; the heap costs O(log n).', 'Repeatedly taking the best of a growing candidate set.'),
      N(4, 'Starts the money held at w.', 'Every unlock check compares capital needs against it.', 'A copy of w that grows by each profit taken.', 'Changing w directly hides the starting amount from the trace.', 'A running budget.'),
      N(5, 'Points next at the first project in capital order not yet unlocked.', 'Projects before next are already in the heap or used, so they are never looked at again.', 'An index into order, starting at 0.', 'Removing items from the front of order would shift the array each time.', 'A one-way pointer over a sorted list.'),
      N(6, 'Runs one round per project allowed.', 'At most k projects may be finished, one per round.', 'round counts from 0 up to k - 1.', 'A while loop on a counter is the same loop.', 'Repeating a greedy choice a fixed number of times.'),
      N(7, 'Keeps unlocking while the next project\'s capital need fits the money held.', 'Every newly affordable project must be a candidate before choosing.', 'Stops at the end of order or at the first project still too costly.', 'Scanning all projects each round is the brute force this avoids.', 'Feeding a heap from a sorted stream under a threshold.'),
      N(8, 'Pushes that project\'s profit onto the end of the heap.', 'It is now a candidate for this or a later round.', 'push puts it in the last slot; it then sifts up.', 'Pushing the index instead would need profits[] lookups in every comparison.', 'The first half of a heap insert.'),
      N(9, 'Points i at the new value\'s slot.', 'Sift-up starts from where the value landed.', 'The last index of the heap array.', 'A recursive sift-up works too; the loop keeps the trace short.', 'Starting a sift-up.'),
      N(10, 'Keeps moving up while the parent is smaller.', 'In a max-heap every parent must be at least its children.', 'Compares heap[i] with its parent at (i - 1) >> 1; stops at the root.', 'Comparing with > instead of < would build a min-heap.', 'The loop of a heap sift-up.'),
      N(11, 'Works out the parent slot p.', 'The value swaps with its parent and continues from there.', '(i - 1) >> 1 halves i - 1, rounding down.', 'Math.floor((i - 1) / 2) gives the same index.', 'Heap index arithmetic.'),
      N(12, 'Swaps the value with its parent.', 'The larger value must sit above the smaller one.', 'Destructuring assignment swaps the two slots in one statement.', 'A temporary variable does the same in three lines.', 'The swap inside a sift.'),
      N(13, 'Moves i up to the parent slot.', 'The value now lives there and may need to rise further.', 'i takes the value of p.', 'Recomputing the slot from scratch would be slower.', 'Advancing a sift-up.'),
      N(15, 'Moves next past the project just unlocked.', 'Each project enters the heap exactly once.', 'next grows by one.', 'Forgetting this would push the same project forever.', 'Advancing a pointer over a sorted list.'),
      N(17, 'Stops when no affordable project is left.', 'An empty heap means nothing can start now, and money cannot grow without a project.', 'Checks the heap size before reading its top.', 'Continuing would read heap[0] as undefined and add NaN.', 'Ending a greedy loop once no move is possible.'),
      N(18, 'Finishes the most profitable affordable project.', 'Taking the biggest profit now gives the most money for every later round, so it is never worse.', 'heap[0] is the maximum of a max-heap; it is added to money.', 'Taking the cheapest project instead can leave money on the table.', 'The greedy step of a best-first choice.'),
      N(19, 'Moves the last heap value into the root slot.', 'The top has been used; the last value fills the gap so the array stays compact.', 'A plain assignment from the final slot to slot 0.', 'shift() would remove the root but break the heap layout.', 'The first half of a heap pop.'),
      N(20, 'Removes the now-duplicated last slot.', 'Its value is already copied into the root.', 'pop drops the final element.', 'Splicing at 0 would shift every element.', 'Shrinking a heap after removing its top.'),
      N(21, 'Starts the sift-down at the root, j = 0.', 'The moved value may be smaller than its children.', 'j is the slot of the value being pushed down.', 'A recursive sift-down works too.', 'Starting a sift-down.'),
      N(22, 'Keeps going while slot j has at least one child.', 'A value with no children is already in a valid place.', 'The left child of j is 2j + 1; it must be inside the heap.', 'Checking the right child alone would miss heaps with an odd size.', 'The loop of a heap sift-down.'),
      N(23, 'Picks the left child as the first candidate c.', 'The value must be compared with its larger child.', 'The left child of slot j is 2j + 1.', 'Starting with the right child would need its own bounds check first.', 'Choosing a child during a sift-down.'),
      N(24, 'Switches to the right child when it exists and is larger.', 'Swapping with the larger child keeps both subtrees valid.', 'Bounds check first, then the comparison, then c moves by one.', 'Always using the left child could place a small value over a big one.', 'Picking the larger child in a max-heap.'),
      N(25, 'Stops once the value is at least its larger child.', 'The heap rule now holds everywhere below this slot.', 'A single comparison with the chosen child.', 'Using > would make equal values keep swapping for nothing.', 'Ending a sift-down early.'),
      N(26, 'Swaps the value with its larger child.', 'The larger child must move above it.', 'Destructuring assignment swaps the two slots.', 'A temporary variable does the same in three lines.', 'The swap inside a sift-down.'),
      N(27, 'Moves j down to the child slot.', 'The value now lives there and may need to sink further.', 'j takes the value of c.', 'Recomputing the slot from scratch would be slower.', 'Advancing a sift-down.'),
      N(30, 'Returns the money held at the end.', 'After k rounds, or once nothing is affordable, this is the final capital.', 'money already includes every profit taken.', 'Returning the heap would answer a different question.', 'The end of a heap-driven greedy.'),
    ],
    complexity: { time: 'O(n log n + k log n)', space: 'O(n)', reason: 'Sorting costs O(n log n); each project is pushed once and each of the k rounds pops once, each heap move O(log n). The order list and heap hold up to n values.' },
  },
  teaching: {
    statement: 'You may finish at most k projects, one after another. Project i can only be started when the money you hold is at least capital[i]; finishing it adds profits[i] to your money (the capital is a threshold, not a cost). You start with w. Return the most money you can hold at the end.',
    inputFormat: 'k: the most projects allowed. w: the starting money. profits and capital: two lists of the same length, one entry per project.',
    outputFormat: 'One number: the largest money held after finishing at most k projects.',
    intuition: 'Money never goes down, so any project affordable now stays affordable. At each step the best move is the most profitable project you can start: more money now can only unlock more later. The work is finding that project quickly.',
    bruteForce: 'Each round, scan every unused project and take the most profitable affordable one: O(k·n) time.',
    optimal: 'Sort by capital and keep a pointer; push every newly affordable profit into a max-heap and pop the top each round: O(n log n + k log n).',
    edgeCases: ['Nothing is affordable at the start → the answer is w.', 'k = 1 → only the best affordable profit is added once.', 'w = 0 → only projects with capital 0 can start first.', 'k larger than the number of affordable projects → stop as soon as none is left.', 'A profit of 0 is still a project; it does not change the money.'],
    mistakes: ['Subtracting the capital from money when starting a project; here capital is only a requirement.', 'Not stopping when the heap is empty, which reads an undefined top.', 'Pushing every project into the heap at once, ignoring capital.', 'Using plain sort() on numbers, which sorts them as text.'],
    hints: ['Does taking a project ever lower your money?', 'Among the projects you can start right now, which one is never a worse choice?', 'Projects become affordable in which order as money grows?'],
    interview: 'State the greedy argument first (money only grows, so the biggest affordable profit is safe). Then show the two structures: capital-sorted list with a pointer and a max-heap of profits. Mention that with huge w you can skip the heap if every capital is already covered.',
  },
  examples: [
    { name: 'Profits unlock bigger projects', raw: { k: '3', w: '1', profits: '2, 5, 1, 7', capital: '0, 3, 1, 6' }, why: 'Only cheap projects are affordable at first; each profit unlocks a costlier one.' },
    { name: 'Run out of affordable projects', raw: { k: '4', w: '0', profits: '3, 4, 9', capital: '0, 5, 9' }, why: 'After one project nothing else is affordable, so the loop stops before k rounds.' },
    { name: 'Nothing affordable at all', raw: { k: '2', w: '0', profits: '5', capital: '1' }, why: 'The single project needs more than w, so the answer is w itself.' },
    { name: 'k = 1 picks the best of many', raw: { k: '1', w: '10', profits: '4, 8, 6, 2, 9', capital: '2, 9, 1, 0, 11' }, why: 'Several projects are affordable together; the heap must surface the largest affordable profit, not the largest overall.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const profits = Array.from({ length: n }, (): number => randInt(rand, 0, 10));
    const capital = Array.from({ length: n }, (): number => randInt(rand, 0, rand() < 0.5 ? 8 : 20));
    return { k: S(randInt(rand, 1, 8)), w: S(randInt(rand, 0, rand() < 0.5 ? 3 : 20)), profits: profits.join(', '), capital: capital.join(', ') };
  },
});
