import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

type Op = 'INSERT' | 'REMOVE';

interface In {
  readonly operations: Op[];
  readonly values: number[];
}

const header = solveNote(
  'returns which of STACK, QUEUE and MAX_PRIORITY_QUEUE could have produced the observed inserts and removals, or AMBIGUOUS / IMPOSSIBLE',
  'operations (INSERT or REMOVE) and values (the value inserted, or the value seen coming out)',
  'A plain function that runs the three candidates side by side and crosses them out as they fail.',
  'Black-box testing: deciding what a component is from its observed behaviour alone.',
);

const MAX_N = 10;
const LIM = 1_000_000_000;

function parseOps(raw: string | undefined): Parsed<Op[]> {
  const parts = (raw ?? '').trim().split(/[\s,;]+/).filter((p) => p.length > 0);
  if (parts.length === 0) return err('operations', 'Type at least one operation: INSERT or REMOVE, separated by commas.');
  if (parts.length > MAX_N) return err('operations', `${S(parts.length)} operations is over the limit of ${S(MAX_N)} here, so every step stays visible.`);
  const out: Op[] = [];
  for (const [k, p] of parts.entries()) {
    const w = p.toUpperCase();
    if (w !== 'INSERT' && w !== 'REMOVE') return err('operations', `Operation ${S(k + 1)} ("${p}") must be INSERT or REMOVE.`);
    out.push(w);
  }
  return { ok: true, input: out };
}

function picture(v: Vars, input: In): Viz {
  const list = (x: unknown): string => (Array.isArray(x) ? (x as number[]).join(', ') : '');
  const flag = (x: unknown): string => (x === true ? 'yes' : x === false ? 'no' : '');
  const head = typeof v['head'] === 'number' ? v['head'] : 0;
  const queue = Array.isArray(v['queue']) ? (v['queue'] as number[]).slice(head) : null;
  const pq = v['pool'] ?? v['heap'];
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const now = i >= 0 && i < input.operations.length ? `${input.operations[i] ?? ''} ${S(input.values[i] ?? '')}` : '';
  const rows = [
    [now, ''],
    [list(v['stack']), flag(v['isStack'])],
    [list(queue), flag(v['isQueue'])],
    [list(pq), flag(v['isMaxPq'])],
  ];
  const tone = (x: unknown): 'plain' | 'on' | 'off' => (x === false ? 'off' : x === true ? 'on' : 'plain');
  return gridViz(rows, {
    rowLabels: ['operation', 'stack (bottom → top)', 'queue (front → back)', v['heap'] !== undefined ? 'max-heap (array order)' : 'max-PQ pool'],
    colLabels: ['contents', 'still possible'],
    tones: [['on', 'plain'], [tone(v['isStack']), tone(v['isStack'])], [tone(v['isQueue']), tone(v['isQueue'])], [tone(v['isMaxPq']), tone(v['isMaxPq'])]],
    current: [0, 0],
    depsLabel: 'the current operation and what each candidate holds',
  });
}

export const identifyTheDataStructure = problem<In, string>({
  id: 'identify-the-data-structure',
  title: 'Identify the Data Structure',
  source: restCredit(1474, 'Identify the Data Structure', [tufPage('identify-the-data-structure', 'Identify the Data Structure')]),
  family: 'stack-queue',
  catalogueIds: ['t1474'],
  fields: [
    { name: 'operations', label: 'Operations', hint: `1 to ${S(MAX_N)} words, each INSERT or REMOVE, separated by commas.` },
    { name: 'values', label: 'Values', hint: 'One whole number per operation (from -1000000000 to 1000000000): the value inserted, or the value that came out.' },
  ],
  limits: `1–${S(MAX_N)} operations with values in -10^9..10^9, so every candidate\'s contents stay readable. The original allows up to 100,000 operations.`,
  parse(raw): Parsed<In> {
    const o = parseOps(raw['operations']);
    if (!o.ok) return o;
    const v = intList(raw['values'], 'values', { min: 1, max: MAX_N, lo: -LIM, hi: LIM });
    if (!v.ok) return v;
    if (v.input.length !== o.input.length) return err('values', `There are ${S(o.input.length)} operations but ${S(v.input.length)} values; give exactly one value per operation.`);
    return { ok: true, input: { operations: o.input, values: v.input } };
  },
  oracle({ operations, values }) {
    type Item = { readonly v: number; readonly t: number };
    const choosers: Array<(items: Item[]) => number> = [
      (items) => items.reduce((b, it, k) => ((items[b]?.t ?? -1) > it.t ? b : k), 0),
      (items) => items.reduce((b, it, k) => ((items[b]?.t ?? 0) < it.t ? b : k), 0),
      (items) => items.reduce((b, it, k) => ((items[b]?.v ?? 0) >= it.v ? b : k), 0),
    ];
    const names = ['STACK', 'QUEUE', 'MAX_PRIORITY_QUEUE'];
    const ok = names.map((): boolean => true);
    const held: Item[][] = names.map((): Item[] => []);
    operations.forEach((op, t) => {
      const v = values[t] ?? 0;
      held.forEach((items, c) => {
        if (op === 'INSERT') items.push({ v, t });
        else if (ok[c] === true) {
          if (items.length === 0) ok[c] = false;
          else {
            const at = choosers[c]?.(items) ?? 0;
            const [gone] = items.splice(at, 1);
            if (gone?.v !== v) ok[c] = false;
          }
        }
      });
    });
    const left = names.filter((_, c) => ok[c] === true);
    return left.length === 0 ? 'IMPOSSIBLE' : left.length > 1 ? 'AMBIGUOUS' : (left[0] ?? '');
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'Simulate all three with plain arrays',
    idea: 'Keep a stack, a queue and an unordered pool. On INSERT add the value to all three. On REMOVE, take from each still-possible candidate what it would give (last, first, or the largest found by scanning the pool) and cross it out if it is empty or gives the wrong value.',
    watch: ['i', 'x', 'stack', 'queue', 'pool', 'best', 'k', 'isStack', 'isQueue', 'isMaxPq', 'alive'],
    listing: `function solve({ operations, values }) {
  const stack = [];
  const queue = [];
  const pool = [];
  const alive = [];
  let isStack = true;
  let isQueue = true;
  let isMaxPq = true;
  let x = 0;
  let best = -1;
  for (let i = 0; i < operations.length; i++) {
    x = values[i];
    if (operations[i] === 'INSERT') {
      stack.push(x);
      queue.push(x);
      pool.push(x);
      continue;
    }
    if (isStack) {
      isStack = stack.length > 0 && stack.pop() === x;
    }
    if (isQueue) {
      isQueue = queue.length > 0 && queue.shift() === x;
    }
    if (isMaxPq) {
      best = -1;
      for (let k = 0; k < pool.length; k++) {
        if (best === -1 || pool[k] > pool[best]) {
          best = k;
        }
      }
      isMaxPq = best !== -1 && pool.splice(best, 1)[0] === x;
    }
  }
  if (isStack) {
    alive.push('STACK');
  }
  if (isQueue) {
    alive.push('QUEUE');
  }
  if (isMaxPq) {
    alive.push('MAX_PRIORITY_QUEUE');
  }
  if (alive.length === 0) {
    return 'IMPOSSIBLE';
  }
  if (alive.length > 1) {
    return 'AMBIGUOUS';
  }
  return alive[0];
}`,
    notes: [
      header,
      N(2, 'Creates the stack candidate.', 'A stack gives back the most recent value still inside it.', 'A JavaScript array: push adds at the end, pop takes from the end.', 'A linked list would work but arrays are simpler here.', 'Modelling LIFO behaviour.'),
      N(3, 'Creates the queue candidate.', 'A queue gives back the oldest value still inside it.', 'An array: push adds at the end, shift takes from the front.', 'shift is O(n); the optimal version uses a head index instead.', 'Modelling FIFO behaviour.'),
      N(4, 'Creates the max-priority-queue candidate as an unordered pool.', 'It gives back the largest value inside; the pool is searched for it each time.', 'An array scanned in full on every removal.', 'A heap finds the largest in O(log n); the optimal version uses one.', 'A naive priority queue.'),
      N(5, 'Creates alive, the names of candidates that survived.', 'The answer depends on how many are left at the end.', 'An empty array filled after the loop.', 'Counting booleans would also decide the answer but not name it.', 'Collecting surviving options.'),
      N(6, 'Marks the stack as still possible.', 'Every candidate starts innocent until a removal disproves it.', 'A boolean set to true.', 'A set of surviving names would do the same.', 'Elimination by evidence.'),
      N(7, 'Marks the queue as still possible.', 'No observation has contradicted it yet.', 'A boolean set to true.', 'A bit mask of candidates would be more compact but less readable.', 'Elimination by evidence.'),
      N(8, 'Marks the max priority queue as still possible.', 'No observation has contradicted it yet.', 'A boolean set to true.', 'Storing a reason for elimination would help debugging but is not needed.', 'Elimination by evidence.'),
      N(9, 'Declares x, the value of the current operation.', 'Each operation carries one value: inserted or seen coming out.', 'Declared once so it is visible at every step.', 'Reading values[i] everywhere would repeat the lookup.', 'Naming the current item.'),
      N(10, 'Declares best, the pool index of the largest value.', 'The pool scan needs to remember where the maximum is.', 'Starts at -1, meaning nothing found yet.', 'Tracking the value only would not say which entry to remove.', 'Tracking the best candidate in a scan.'),
      N(11, 'Visits the operations in order.', 'The structures change with every operation, so order matters.', 'i runs over every index.', 'A for-of over pairs would need zipping the two arrays first.', 'Replaying a log of events.'),
      N(12, 'Reads this operation\'s value.', 'It is inserted, or compared with what each candidate gives back.', 'values[i] matches operations[i].', 'Destructuring pairs would need a zipped array.', 'Reading parallel arrays.'),
      N(13, 'Checks whether this is an INSERT.', 'An insert only adds; it can never eliminate a candidate.', 'Compares the word with INSERT.', 'Checking REMOVE first works equally well.', 'Dispatching on an event type.'),
      N(14, 'Inserts the value into the stack.', 'Every candidate receives the same inserts.', 'push adds at the end, the top of the stack.', 'Skipping eliminated candidates would save a little work.', 'Feeding a simulated structure.'),
      N(15, 'Inserts the value into the queue.', 'It joins at the back and leaves last.', 'push adds at the end, the back of the queue.', 'unshift at the front with pop at the back works too.', 'Feeding a simulated structure.'),
      N(16, 'Inserts the value into the pool.', 'The priority queue holds the same values; their order does not matter.', 'push adds at the end of the unordered pool.', 'Inserting in sorted position would make removal O(1) but insertion O(n).', 'Feeding a simulated structure.'),
      N(17, 'Skips to the next operation.', 'An insert has nothing to check.', 'continue jumps to the next pass of the loop.', 'An else block would nest the removal code one level deeper.', 'Early exit for the simple case.'),
      N(19, 'Checks whether the stack is still possible.', 'An eliminated candidate stays eliminated and is not simulated further.', 'Reads the boolean.', 'Simulating it anyway would be wasted work.', 'Pruning disproved options.'),
      N(20, 'Removes from the stack and compares with the observed value.', 'The stack is disproved if it is empty or its top differs from x.', 'length > 0 guards the pop; && stops before popping an empty stack.', 'Separate if statements would show the two failure reasons apart.', 'Checking a prediction against an observation.'),
      N(22, 'Checks whether the queue is still possible.', 'Only surviving candidates are simulated.', 'Reads the boolean.', 'Simulating it anyway would be wasted work.', 'Pruning disproved options.'),
      N(23, 'Removes from the queue and compares with the observed value.', 'The queue is disproved if it is empty or its front differs from x.', 'shift takes the front; the && guard handles an empty queue.', 'A head index avoids the O(n) shift.', 'Checking a prediction against an observation.'),
      N(25, 'Checks whether the max priority queue is still possible.', 'Only surviving candidates are simulated.', 'Reads the boolean.', 'Scanning anyway would waste O(n) per removal.', 'Pruning disproved options.'),
      N(26, 'Resets best before scanning the pool.', 'The previous scan\'s index is meaningless now.', 'Assigns -1, meaning none found.', 'Starting at index 0 would need a separate empty check.', 'Starting a running maximum.'),
      N(27, 'Scans every value in the pool.', 'Without order, the largest value can be anywhere.', 'k runs over every index of the pool.', 'A heap would avoid this full scan.', 'Linear search for a maximum.'),
      N(28, 'Checks whether pool[k] beats the best so far.', 'The priority queue removes the largest value; any copy of it gives the same value.', 'Takes the first entry, or any strictly larger one.', 'Using >= would pick the last copy, which gives the same value.', 'Updating a running maximum.'),
      N(29, 'Remembers k as the position of the largest value.', 'It is the value the priority queue would remove.', 'Assigns k to best.', 'Storing the value alone would not say what to splice out.', 'Updating a running maximum.'),
      N(32, 'Removes the largest value and compares it with the observed one.', 'The priority queue is disproved if it is empty or gives a different value.', 'splice(best, 1) removes and returns the entry; best = -1 means empty.', 'Removing by value with indexOf would scan a second time.', 'Checking a prediction against an observation.'),
      N(35, 'Checks whether the stack survived.', 'Survivors are collected to decide the answer.', 'Reads the boolean.', 'Counting with a number would lose the name.', 'Collecting survivors.'),
      N(36, 'Adds STACK to the survivors.', 'Its name is the answer if it is the only survivor.', 'push appends the name.', 'Returning it here would ignore the other candidates.', 'Collecting survivors.'),
      N(38, 'Checks whether the queue survived.', 'Every candidate must be checked.', 'Reads the boolean.', 'A loop over a table of names would scale to more candidates.', 'Collecting survivors.'),
      N(39, 'Adds QUEUE to the survivors.', 'Its name is the answer if it is the only survivor.', 'push appends the name.', 'Returning it here would ignore the third candidate.', 'Collecting survivors.'),
      N(41, 'Checks whether the max priority queue survived.', 'The last candidate to check.', 'Reads the boolean.', 'The same table-driven loop could replace these three checks.', 'Collecting survivors.'),
      N(42, 'Adds MAX_PRIORITY_QUEUE to the survivors.', 'Its name is the answer if it is the only survivor.', 'push appends the name.', 'A shorter label would not match the required output.', 'Collecting survivors.'),
      N(44, 'Checks whether nothing survived.', 'Then no candidate explains the observations.', 'Compares the count with 0.', 'Checking this last would need the counts in a different order.', 'Deciding a verdict from survivors.'),
      N(45, 'Returns IMPOSSIBLE.', 'Every candidate was contradicted at some removal.', 'Returns the fixed word.', 'Returning an empty string would hide the reason.', 'Reporting no consistent explanation.'),
      N(47, 'Checks whether more than one survived.', 'Then the observations cannot tell them apart.', 'Compares the count with 1.', 'Listing the survivors would say more, but the output is one word.', 'Deciding a verdict from survivors.'),
      N(48, 'Returns AMBIGUOUS.', 'Two or three candidates fit everything seen.', 'Returns the fixed word.', 'Picking one of them would be a guess.', 'Reporting several consistent explanations.'),
      N(50, 'Returns the single survivor\'s name.', 'Exactly one candidate fits.', 'alive[0] is that name.', 'A lookup table from flags to names would do the same.', 'Reporting the unique explanation.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each removal scans the whole pool and shift moves the whole queue, both O(n); n operations give O(n²). The three copies of the inserted values take O(n) memory.' },
  },
  optimal: {
    name: 'Stack, head-index queue and max-heap',
    idea: 'Same elimination, with each candidate in its best form: the stack is an array, the queue is an array with a moving head index (no shifting), and the priority queue is a binary max-heap, so every operation costs at most O(log n).',
    watch: ['i', 'x', 'stack', 'queue', 'head', 'heap', 'isStack', 'isQueue', 'isMaxPq', 'alive', 'c', 'p', 'big', 'top', 'last'],
    listing: `function solve({ operations, values }) {
  const stack = [];
  const queue = [];
  const heap = [];
  const alive = [];
  let head = 0;
  let isStack = true;
  let isQueue = true;
  let isMaxPq = true;
  let x = 0;
  for (let i = 0; i < operations.length; i++) {
    x = values[i];
    if (operations[i] === 'INSERT') {
      stack.push(x);
      queue.push(x);
      heapPush(heap, x);
      continue;
    }
    if (isStack) {
      isStack = stack.length > 0 && stack.pop() === x;
    }
    if (isQueue) {
      isQueue = head < queue.length && queue[head] === x;
      head++;
    }
    if (isMaxPq) {
      isMaxPq = heap.length > 0 && heapPop(heap) === x;
    }
  }
  if (isStack) {
    alive.push('STACK');
  }
  if (isQueue) {
    alive.push('QUEUE');
  }
  if (isMaxPq) {
    alive.push('MAX_PRIORITY_QUEUE');
  }
  if (alive.length === 0) {
    return 'IMPOSSIBLE';
  }
  if (alive.length > 1) {
    return 'AMBIGUOUS';
  }
  return alive[0];
}
function heapPush(heap, x) {
  heap.push(x);
  let c = heap.length - 1;
  let p = Math.floor((c - 1) / 2);
  while (c > 0 && heap[p] < heap[c]) {
    [heap[p], heap[c]] = [heap[c], heap[p]];
    c = p;
    p = Math.floor((c - 1) / 2);
  }
}
function heapPop(heap) {
  const top = heap[0];
  const last = heap.pop();
  let p = 0;
  let big = 0;
  if (heap.length > 0) {
    heap[0] = last;
  }
  while (2 * p + 1 < heap.length) {
    big = 2 * p + 1;
    if (big + 1 < heap.length && heap[big + 1] > heap[big]) {
      big = big + 1;
    }
    if (heap[p] >= heap[big]) {
      break;
    }
    [heap[p], heap[big]] = [heap[big], heap[p]];
    p = big;
  }
  return top;
}`,
    notes: [
      header,
      N(2, 'Creates the stack candidate.', 'pop on an array is already O(1), so the stack needs no change.', 'An array used with push and pop.', 'Any LIFO container would do.', 'Modelling LIFO behaviour.'),
      N(3, 'Creates the queue candidate\'s storage.', 'Values are never removed from it; a head index marks the front instead.', 'An array that only grows.', 'shift would be O(n) per removal.', 'An array-backed FIFO queue.'),
      N(4, 'Creates the max-heap.', 'A heap keeps the largest value at index 0 and repairs itself in O(log n).', 'An array where node k has children 2k + 1 and 2k + 2.', 'A sorted array would make insertion O(n).', 'A binary heap priority queue.'),
      N(5, 'Creates alive, the names of surviving candidates.', 'The verdict depends on how many survive.', 'An empty array filled after the loop.', 'A count alone could not name the single survivor.', 'Collecting surviving options.'),
      N(6, 'Sets head, the index of the queue\'s front.', 'Removing from the queue just moves head forward.', 'Starts at 0, the first value ever inserted.', 'A circular buffer would reuse space, which is not needed here.', 'An array-backed FIFO queue.'),
      N(7, 'Marks the stack as still possible.', 'Candidates start possible until disproved.', 'A boolean set to true.', 'A set of names would also work.', 'Elimination by evidence.'),
      N(8, 'Marks the queue as still possible.', 'Nothing has contradicted it yet.', 'A boolean set to true.', 'A bit mask would be more compact.', 'Elimination by evidence.'),
      N(9, 'Marks the max priority queue as still possible.', 'Nothing has contradicted it yet.', 'A boolean set to true.', 'A reason string could record why it failed.', 'Elimination by evidence.'),
      N(10, 'Declares x, the current operation\'s value.', 'It is inserted, or compared with what comes out.', 'Declared once so it is visible at every step.', 'Reading values[i] each time repeats the lookup.', 'Naming the current item.'),
      N(11, 'Visits the operations in order.', 'The candidates change with every operation.', 'i runs over every index.', 'Zipping the two arrays first would add a copy.', 'Replaying a log of events.'),
      N(12, 'Reads this operation\'s value.', 'It pairs with operations[i].', 'Reads values[i] directly.', 'Destructuring would need zipped pairs.', 'Reading parallel arrays.'),
      N(13, 'Checks whether this is an INSERT.', 'Inserts only add; they never eliminate.', 'Compares the word with INSERT.', 'Checking REMOVE first is equivalent.', 'Dispatching on an event type.'),
      N(14, 'Pushes the value onto the stack.', 'Every candidate receives the same inserts.', 'push adds at the top.', 'Skipping eliminated candidates saves a little work.', 'Feeding a simulated structure.'),
      N(15, 'Appends the value at the back of the queue.', 'It leaves after everything inserted before it.', 'push adds at the end; head is unchanged.', 'Inserting at the front would reverse the roles.', 'Feeding a simulated structure.'),
      N(16, 'Inserts the value into the heap.', 'The heap must keep its largest value on top.', 'heapPush adds at the end and sifts it up.', 'Re-sorting would cost O(n log n) per insert.', 'Binary heap insertion.'),
      N(17, 'Skips to the next operation.', 'An insert has nothing to check.', 'continue jumps to the next pass.', 'An else block would nest the rest deeper.', 'Early exit for the simple case.'),
      N(19, 'Checks whether the stack is still possible.', 'Eliminated candidates are not simulated further.', 'Reads the boolean.', 'Simulating them anyway is wasted work.', 'Pruning disproved options.'),
      N(20, 'Pops the stack and compares with the observed value.', 'Empty, or a different top, disproves the stack.', 'The && guard avoids popping an empty stack.', 'Two separate ifs would show which reason applied.', 'Checking a prediction against an observation.'),
      N(22, 'Checks whether the queue is still possible.', 'Only survivors are simulated.', 'Reads the boolean.', 'Simulating it anyway is wasted work.', 'Pruning disproved options.'),
      N(23, 'Compares the queue\'s front with the observed value.', 'Empty (head past the end) or a different front disproves the queue.', 'head < queue.length says the queue is not empty.', 'Using shift would cost O(n) per removal.', 'Checking a prediction against an observation.'),
      N(24, 'Moves the front forward.', 'The front value has left the queue.', 'Increments head.', 'Deleting from the array would shift everything.', 'Dequeue in an array-backed queue.'),
      N(26, 'Checks whether the max priority queue is still possible.', 'Only survivors are simulated.', 'Reads the boolean.', 'Popping anyway costs O(log n) for nothing.', 'Pruning disproved options.'),
      N(27, 'Pops the heap\'s largest value and compares it with the observed one.', 'Empty, or a different largest value, disproves the priority queue.', 'heapPop returns the old top; the && guard skips an empty heap.', 'Scanning an unordered pool would be O(n).', 'Checking a prediction against an observation.'),
      N(30, 'Checks whether the stack survived.', 'Survivors decide the verdict.', 'Reads the boolean.', 'A table of names and flags could loop instead.', 'Collecting survivors.'),
      N(31, 'Adds STACK to the survivors.', 'Its name is the answer if it is alone.', 'push appends the name.', 'Returning here would ignore the others.', 'Collecting survivors.'),
      N(33, 'Checks whether the queue survived.', 'Every candidate is checked.', 'Reads the boolean.', 'Counting only would lose the name.', 'Collecting survivors.'),
      N(34, 'Adds QUEUE to the survivors.', 'Its name is the answer if it is alone.', 'push appends the name.', 'Returning here would ignore the heap.', 'Collecting survivors.'),
      N(36, 'Checks whether the max priority queue survived.', 'The last candidate.', 'Reads the boolean.', 'A loop over a table would scale better.', 'Collecting survivors.'),
      N(37, 'Adds MAX_PRIORITY_QUEUE to the survivors.', 'Its name is the answer if it is alone.', 'push appends the exact required word.', 'A shorter label would not match the output.', 'Collecting survivors.'),
      N(39, 'Checks whether nothing survived.', 'Then no candidate explains the log.', 'Compares the count with 0.', 'Checking the larger counts first needs other tests.', 'Deciding a verdict from survivors.'),
      N(40, 'Returns IMPOSSIBLE.', 'Every candidate was contradicted.', 'Returns the fixed word.', 'An empty string would hide the reason.', 'Reporting no consistent explanation.'),
      N(42, 'Checks whether more than one survived.', 'Then the log cannot tell them apart.', 'Compares the count with 1.', 'Listing them would say more than the output allows.', 'Deciding a verdict from survivors.'),
      N(43, 'Returns AMBIGUOUS.', 'Several candidates fit everything seen.', 'Returns the fixed word.', 'Picking one would be a guess.', 'Reporting several consistent explanations.'),
      N(45, 'Returns the single survivor\'s name.', 'Exactly one candidate fits.', 'alive[0] is that name.', 'A lookup from flags to names does the same.', 'Reporting the unique explanation.'),
      N(47, 'Enters heapPush, which adds x and restores the heap order.', 'A parent must never be smaller than its children.', 'Receives the heap array and the value.', 'A heap class would bundle this with heapPop.', 'Binary heap insertion.'),
      N(48, 'Appends x as a new leaf.', 'The new value starts at the bottom and climbs if needed.', 'push puts it at the next free slot.', 'Inserting at the top would need a full sift-down instead.', 'Binary heap insertion.'),
      N(49, 'Sets c to the new value\'s index.', 'c follows the value as it climbs.', 'The last index of the heap.', 'Passing the index in would duplicate heap.length.', 'The cursor of a heap sift-up.'),
      N(50, 'Sets p to c\'s parent index.', 'The value is compared with its parent.', 'Parent of k is floor((k - 1) / 2); for c = 0 it is -1.', 'A one-based heap uses floor(k / 2) instead.', 'Heap index arithmetic.'),
      N(51, 'Climbs while the value is bigger than its parent.', 'A bigger child breaks the max-heap rule.', 'Stops at the root (c = 0) or when the parent is at least as big.', 'Climbing on equal values too would also be correct, just slower.', 'The sift-up loop of a heap.'),
      N(52, 'Swaps the value with its parent.', 'The bigger value moves up one level.', 'Destructuring swap of heap[p] and heap[c].', 'Holding the value aside and shifting parents down saves writes.', 'One sift-up step in a heap.'),
      N(53, 'Moves c up to the parent\'s index.', 'The value now sits there.', 'Assigns the parent index p to c.', 'Recomputing from scratch would be the same.', 'The cursor of a heap sift-up.'),
      N(54, 'Recomputes the parent of the new c.', 'The next comparison is one level higher.', 'floor((c - 1) / 2) again.', 'Computing it inside the loop condition would repeat the formula.', 'Heap index arithmetic.'),
      N(57, 'Enters heapPop, which removes and returns the largest value.', 'The priority queue removes its largest value.', 'Receives the heap array, known to be non-empty here.', 'A heap class method would hide the array.', 'Removing the top of a binary heap.'),
      N(58, 'Keeps the top value to return.', 'Index 0 holds the largest value of a max-heap.', 'Reads heap[0] before anything moves.', 'Reading it after the swap would return the wrong value.', 'Removing the top of a binary heap.'),
      N(59, 'Takes off the last leaf.', 'The heap shrinks by one; the last leaf fills the hole at the top.', 'pop removes and returns the last element.', 'Removing index 0 with shift would wreck the tree shape.', 'Removing the top of a binary heap.'),
      N(60, 'Sets p, the sift-down cursor, at the root.', 'The moved leaf starts at the top and sinks.', 'Assigns 0, the root index.', 'A recursive sift-down passes the index instead.', 'Sift-down cursor.'),
      N(61, 'Declares big, the larger child\'s index.', 'The value sinks towards its larger child.', 'Starts at 0; set on every pass.', 'Declaring it inside the loop hides it at loop-top steps.', 'Sift-down helper.'),
      N(62, 'Checks whether anything remains after the removal.', 'If the heap is now empty there is no hole to fill.', 'Compares heap.length with 0.', 'Writing heap[0] on an empty heap would recreate a removed value.', 'Heap removal edge case.'),
      N(63, 'Moves the last leaf into the root.', 'The tree keeps its shape; only the order needs repair.', 'Assigns last to heap[0].', 'Rebuilding the heap would cost O(n).', 'Removing the top of a binary heap.'),
      N(65, 'Sinks while p has at least one child.', 'A leaf cannot break the heap rule below it.', 'The left child 2p + 1 must exist.', 'Checking both children separately adds code.', 'The sift-down loop of a heap.'),
      N(66, 'Assumes the left child is the larger.', 'The parent must be compared with its bigger child.', 'Assigns 2p + 1 to big.', 'Starting with the right child would need its own existence check.', 'One sift-down step in a heap.'),
      N(67, 'Checks whether a right child exists and is bigger.', 'Swapping with the smaller child would break the rule on the other side.', 'Tests the index bound, then compares values.', 'Math.max on values would lose the index.', 'Choosing the larger child.'),
      N(68, 'Switches big to the right child.', 'The right child is the larger one.', 'Assigns big + 1.', 'Using 2p + 2 directly is the same number.', 'Choosing the larger child.'),
      N(70, 'Checks whether the value is already at least as big as its larger child.', 'Then the heap rule holds and sinking stops.', 'Compares heap[p] with heap[big].', 'Using > would swap equal values needlessly.', 'Sift-down stop test.'),
      N(71, 'Stops sinking the value.', 'The heap is valid again.', 'break leaves the loop.', 'A flag in the loop condition does the same.', 'Early exit of sift-down.'),
      N(73, 'Swaps the value with its larger child.', 'The larger child moves up and the value sinks one level.', 'Destructuring swap of heap[p] and heap[big].', 'Shifting children up and writing once saves writes.', 'One sift-down step in a heap.'),
      N(74, 'Moves p to where the value now sits.', 'The next comparison is one level lower.', 'Assigns big to p.', 'Recursing on big is the same idea.', 'Sift-down cursor.'),
      N(76, 'Returns the removed largest value.', 'The caller compares it with the observed value.', 'top was saved before the heap changed.', 'Returning heap[0] now would give the next largest.', 'Removing the top of a binary heap.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Stack and queue operations are O(1) each; every heap insert and removal is O(log n), over n operations. The three containers hold O(n) values.' },
  },
  teaching: {
    statement: 'Something started empty, then received a list of operations: INSERT v put v in, and REMOVE v means the value that came out was v. Decide whether that something could be a stack (last in, first out), a queue (first in, first out) or a max priority queue (largest value out first). A candidate is ruled out the first time it would have to remove from empty or would give a different value. Answer the one candidate left, AMBIGUOUS if several are left, or IMPOSSIBLE if none is.',
    inputFormat: 'operations: INSERT or REMOVE words. values: one whole number per operation.',
    outputFormat: 'One word: STACK, QUEUE, MAX_PRIORITY_QUEUE, AMBIGUOUS or IMPOSSIBLE.',
    intuition: 'You cannot reason about all three at once, but you can simply run all three side by side. Each removal is a test: the real structure must give exactly the value seen. A candidate that fails once can never recover.',
    bruteForce: 'Simulate with plain arrays, finding the priority queue\'s maximum by scanning and dequeuing with shift: O(n²) in the worst case.',
    optimal: 'Use a stack array, a queue with a head index and a binary max-heap: O(n log n) time, O(n) space.',
    edgeCases: ['A REMOVE first, on an empty structure → every candidate is ruled out: IMPOSSIBLE.', 'Only INSERTs → nothing is ever contradicted: AMBIGUOUS.', 'Duplicate values: the priority queue may remove any copy of the largest value; the value is the same either way.', 'Negative values and values near ±10^9 are only compared, never added.'],
    mistakes: ['Stopping at the first survivor instead of checking all three.', 'Continuing to simulate an eliminated candidate and letting it "come back".', 'Using a min-heap, or forgetting that equal values make several structures look alike.'],
    hints: ['Can you just run all three structures at the same time?', 'Once a candidate gives a wrong value, does anything later matter for it?'],
    interview: 'Clarify that a removal from an empty structure eliminates the candidate, and whether anything must be empty at the end (here it need not be). Then simulate all three; mention the heap for the priority queue and the head index for the queue to stay O(n log n).',
  },
  examples: [
    { name: 'Only the stack fits', raw: { operations: 'INSERT, INSERT, INSERT, REMOVE, REMOVE', values: '3, 8, 5, 5, 8' }, why: 'The newest value leaves first; the queue would give 3 and the priority queue 8.' },
    { name: 'Deep heap removals', raw: { operations: 'INSERT, INSERT, INSERT, INSERT, INSERT, REMOVE, REMOVE, REMOVE', values: '9, 7, 2, 4, 5, 9, 7, 5' }, why: 'The queue survives two removals before failing; the heap\'s sift-down stops early on the first removal.' },
    { name: 'Removal from empty', raw: { operations: 'REMOVE', values: '3' }, why: 'All three are empty, so all are ruled out: IMPOSSIBLE.' },
    { name: 'Larger right child', raw: { operations: 'INSERT, INSERT, INSERT, INSERT, REMOVE, REMOVE', values: '4, 9, 6, 1, 9, 6' }, why: 'Inserting 9 climbs the heap; after removing 9 the right child is the larger one.' },
    { name: 'Only the queue fits', raw: { operations: 'INSERT, INSERT, REMOVE, INSERT, REMOVE', values: '2, 2, 2, 8, 2' }, why: 'Equal values keep all three alive at first; the second removal tells them apart.' },
    { name: 'Not enough evidence', raw: { operations: 'INSERT, REMOVE, INSERT', values: '6, 6, 3' }, why: 'One value in, the same value out: every candidate agrees, so AMBIGUOUS.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const kind = randInt(rand, 0, 2);
    const held: number[] = [];
    const ops: string[] = [];
    const vals: number[] = [];
    const hi = rand() < 0.4 ? 4 : 30;
    for (let k = 0; k < n; k++) {
      if (held.length === 0 ? rand() < 0.85 : rand() < 0.55) {
        const v = randInt(rand, -hi, hi);
        held.push(v);
        ops.push('INSERT');
        vals.push(v);
        continue;
      }
      ops.push('REMOVE');
      if (held.length === 0 || rand() < 0.2) {
        vals.push(randInt(rand, -hi, hi));
        continue;
      }
      const at = kind === 0 ? held.length - 1 : kind === 1 ? 0 : held.indexOf(Math.max(...held));
      vals.push(held.splice(at, 1)[0] ?? 0);
    }
    return { operations: ops.join(', '), values: vals.join(', ') };
  },
});
