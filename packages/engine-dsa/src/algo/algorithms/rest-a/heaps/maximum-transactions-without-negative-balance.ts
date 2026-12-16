import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote, type Vars } from '../../rest/kit.js';

interface In {
  readonly transactions: number[];
}

const header = solveNote(
  'returns the largest number of transactions that can be kept, in order, without the balance ever going below zero',
  'transactions',
  'A plain function is enough; the only state is a running balance and a count.',
  'Any "keep as many as possible under a running budget" question over an ordered stream.',
);

function heapPic(v: Vars): Viz {
  const heap = Array.isArray(v['heap']) ? (v['heap'] as number[]) : [];
  const highlight: number[] = [];
  for (const key of ['i', 'p', 'j', 'c']) {
    const at = v[key];
    if (typeof at === 'number' && at < heap.length && !highlight.includes(at)) highlight.push(at);
  }
  const balance = typeof v['balance'] === 'number' ? v['balance'] : 0;
  const count = typeof v['count'] === 'number' ? v['count'] : 0;
  return {
    kind: 'heap',
    values: [...heap],
    highlight,
    pending: [`balance ${S(balance)}`, `kept ${S(count)}`, ...(typeof v['worst'] === 'number' ? [`dropped ${S(v['worst'])}`] : [])],
    output: [],
  };
}

export const maximumTransactionsWithoutNegativeBalance = problem<In, number>({
  id: 'maximum-transactions-without-negative-balance',
  title: 'Maximum Transactions Without Negative Balance',
  source: restCredit(1085, 'Maximum Transactions Without Negative Balance', [
    page('TakeUForward practice page: "Maximum Transactions Without Negative Balance"', 'https://takeuforward.org/practice/dsa/maximum-transactions-without-negative-balance'),
  ]),
  family: 'heap',
  catalogueIds: ['t1085'],
  fields: [{ name: 'transactions', label: 'Transactions', hint: 'Whole numbers from -20 to 20, separated by commas. Positive adds money, negative takes it out. 1 to 8 of them.' }],
  limits: '1–8 transactions, each from -20 to 20. (The original allows up to 100,000 values between -10^9 and 10^9; eight keeps the try-everything search readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['transactions'], 'transactions', { min: 1, max: 8, lo: -20, hi: 20 });
    if (!a.ok) return a;
    return { ok: true, input: { transactions: a.input } };
  },
  oracle({ transactions }) {
    const n = transactions.length;
    let most = 0;
    for (let mask = 0; mask < 1 << n; mask++) {
      let money = 0;
      let fine = true;
      let used = 0;
      for (let b = 0; b < n; b++) {
        if ((mask >> b) & 1) {
          money += transactions[b] ?? 0;
          used++;
          if (money < 0) fine = false;
        }
      }
      if (fine && used > most) most = used;
    }
    return most;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.transactions.length) marks['i'] = v['i'];
    return arrayViz(input.transactions, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Take or skip every transaction',
    idea: 'At each transaction, try both skipping it and (if the balance stays at zero or above) taking it, and keep whichever branch keeps more. With n transactions this explores up to 2^n branches.',
    watch: ['i', 'balance', 'answer', 'after'],
    listing: `function solve({ transactions }) {
  function best(i, balance) {
    if (i === transactions.length) return 0;
    let answer = best(i + 1, balance);
    const after = balance + transactions[i];
    if (after >= 0) {
      answer = Math.max(answer, 1 + best(i + 1, after));
    }
    return answer;
  }
  return best(0, 0);
}`,
    notes: [
      header,
      N(2, 'Declares best(i, balance): the most transactions keepable from index i on.', 'The choice at one index only depends on the balance reached so far, so that pair describes the whole subproblem.', 'i is the next transaction to decide; balance is the money held before it.', 'Passing a list of kept indices would work but carries more than the answer needs.', 'Every take-or-skip search over an ordered list.'),
      N(3, 'Stops when every transaction has been decided.', 'Past the end there is nothing more to keep, so zero more can be added.', 'Returns 0 as soon as i reaches the length of the list.', 'Checking i > length instead would read one value past the end.', 'The base case of any index-driven recursion.'),
      N(4, 'Tries skipping transaction i first.', 'Skipping is always allowed: it never changes the balance.', 'Recurses on i + 1 with the same balance and stores what that branch keeps.', 'Trying "take" first gives the same answer; the order only changes the picture.', 'The "leave it" branch of a subset search.'),
      N(5, 'Works out the balance if transaction i were taken.', 'Taking is only legal when this new balance is not negative.', 'Adds the transaction (positive or negative) to the current balance.', 'Computing it inside the condition would hide the value from the trace.', 'Testing a move before making it.'),
      N(6, 'Checks that taking i keeps the balance at zero or more.', 'The rule forbids the balance ever dropping below zero.', 'A single comparison of after with 0.', 'Using > 0 would wrongly forbid ending exactly at zero.', 'Pruning illegal branches early in a search.'),
      N(7, 'Takes transaction i and keeps the better of the two branches.', 'Taking adds one kept transaction plus whatever the rest can add from the new balance.', 'Math.max compares the skip result with 1 plus the take branch.', 'An if comparing two stored numbers does the same in two lines.', 'Combining the branches of a choose-or-skip recursion.'),
      N(9, 'Returns the best count from index i with this balance.', 'The caller needs this number to compare its own two choices.', 'answer holds the larger of the skip branch and the take branch.', 'Memoising on (i, balance) would avoid repeats but balances can be many.', 'Finishing one call of a recursive search.'),
      N(11, 'Starts the search at the first transaction with an empty balance.', 'The account starts at zero before anything is processed.', 'Calls best(0, 0) and returns its result.', 'Starting with a different balance would answer a different question.', 'The entry call of a top-down recursion.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Each transaction can be taken or skipped, so up to 2^n branches are explored; the call stack is at most n deep.' },
  },
  optimal: {
    name: 'Take everything, undo the worst debit with a min-heap',
    idea: 'Take every transaction as it comes and remember each debit in a min-heap. Whenever the balance dips below zero, cancel the largest debit taken so far (the heap top). That restores the balance with the fewest losses, and the count only drops by one.',
    watch: ['t', 'balance', 'count', 'heap', 'i', 'p', 'worst', 'j', 'c'],
    pic: heapPic,
    listing: `function solve({ transactions }) {
  const heap = [];
  let balance = 0;
  let count = 0;
  for (const t of transactions) {
    balance += t;
    count++;
    if (t < 0) {
      heap.push(t);
      let i = heap.length - 1;
      while (i > 0 && heap[(i - 1) >> 1] > heap[i]) {
        const p = (i - 1) >> 1;
        [heap[i], heap[p]] = [heap[p], heap[i]];
        i = p;
      }
    }
    if (balance < 0) {
      const worst = heap[0];
      balance -= worst;
      count--;
      heap[0] = heap[heap.length - 1];
      heap.pop();
      let j = 0;
      while (2 * j + 1 < heap.length) {
        let c = 2 * j + 1;
        if (c + 1 < heap.length && heap[c + 1] < heap[c]) c++;
        if (heap[j] <= heap[c]) break;
        [heap[j], heap[c]] = [heap[c], heap[j]];
        j = c;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates an empty min-heap for the debits taken so far.', 'When the balance goes negative, the most harmful debit must be found quickly.', 'A plain array laid out as a binary heap: the parent of slot x is slot (x - 1) >> 1.', 'A sorted array would need O(n) shifting per insert; the heap needs O(log n).', 'Any "undo the worst choice so far" greedy.'),
      N(3, 'Starts the balance at zero.', 'The account holds no money before the first transaction.', 'A running sum of every transaction still kept.', 'Recomputing the sum each time would cost O(n) per step.', 'Tracking a running total over a stream.'),
      N(4, 'Starts the kept-transaction count at zero.', 'This count is the answer once the stream ends.', 'It goes up on every take and down on every undo.', 'Using heap size would miss the credits, which are never stored.', 'Counting the items in a greedy selection.'),
      N(5, 'Visits the transactions in their given order.', 'The order is fixed: kept transactions must run in the original sequence.', 'A for-of loop hands each value to t.', 'An index loop would also work; the index itself is never needed.', 'Single pass over a stream.'),
      N(6, 'Adds transaction t to the balance.', 'The greedy first assumes every transaction is kept.', 'A credit raises the balance, a debit lowers it.', 'Testing first and only then adding would lose debits that are worth swapping in.', 'Optimistic greedy: take now, repair later.'),
      N(7, 'Counts transaction t as kept.', 'It is kept unless a later repair removes something.', 'count grows by one.', 'Counting only at the end would need a second pass.', 'Tracking the size of a greedy selection.'),
      N(8, 'Checks whether t is a debit.', 'Only debits can ever need cancelling; credits only help the balance.', 'A negative value means money leaves the account.', 'Storing credits too would be harmless but wasteful.', 'Filtering what the repair structure needs to remember.'),
      N(9, 'Adds the debit to the end of the heap.', 'It becomes a candidate for cancelling later.', 'push puts it in the last slot; it then sifts up.', 'Inserting it into sorted position would be slower.', 'The first half of a heap insert.'),
      N(10, 'Points i at the new debit\'s slot.', 'Sift-up starts from where the value landed.', 'The last index of the heap array.', 'Recursion could sift up, but a loop keeps the trace short.', 'Starting a sift-up.'),
      N(11, 'Keeps lifting while the parent is larger than this value.', 'A min-heap needs every parent to be no larger than its children.', 'Stops at the root or once the parent is small enough.', 'Comparing with >= would swap equal values for no reason.', 'The loop of a heap sift-up.'),
      N(12, 'Finds the parent slot of i.', 'The new value is compared with and swapped toward its parent.', 'Integer division by two using a right shift on i - 1.', 'Math.floor((i - 1) / 2) gives the same index.', 'Navigating an array-shaped heap.'),
      N(13, 'Swaps the value with its parent.', 'The smaller value moves up toward the root.', 'Array destructuring swaps two slots in one statement.', 'A temporary variable does the same in three lines.', 'One step of sift-up.'),
      N(14, 'Moves i up to the parent slot.', 'The value is now there and may need to rise further.', 'i takes the parent index.', 'Recomputing the parent from scratch next pass happens anyway in the condition.', 'Advancing a sift-up.'),
      N(17, 'Checks whether the balance has gone below zero.', 'That breaks the rule, so one kept debit must be cancelled.', 'A single comparison with zero.', 'Fixing it only at the end would allow a negative dip in the middle.', 'Detecting when a greedy must repair its choice.'),
      N(18, 'Reads the largest debit taken so far: the heap\'s top.', 'Cancelling the most negative value restores the most money for one lost transaction.', 'heap[0] is the minimum, i.e. the biggest withdrawal.', 'Cancelling the newest debit instead could leave a larger one in place.', 'Exchange-argument greedy with a heap.'),
      N(19, 'Gives that debit back to the balance.', 'The cancelled transaction no longer counts toward the balance.', 'Subtracting a negative number raises the balance.', 'Adding Math.abs(worst) says the same thing.', 'Undoing a choice in a running total.'),
      N(20, 'Counts one fewer kept transaction.', 'The cancelled debit is no longer part of the selection.', 'count shrinks by one.', 'Tracking kept indices would allow printing them; only the count is asked.', 'Undoing a choice in a running count.'),
      N(21, 'Moves the last heap value into the root slot.', 'The top has been used, and the hole must be filled to keep the array compact.', 'Copies heap[heap.length - 1] into heap[0].', 'Shifting every element left would cost O(n).', 'The first half of a heap pop.'),
      N(22, 'Removes the now-duplicated last slot.', 'Its value already sits at the root.', 'pop drops the last array element.', 'splice(0, 1) would break the heap shape.', 'The second half of a heap pop.'),
      N(23, 'Starts sift-down at the root.', 'The moved value may be larger than its children.', 'j is the slot being repaired.', 'A recursive helper could sift down instead.', 'Starting a sift-down.'),
      N(24, 'Keeps going while slot j has at least a left child.', 'A slot with no children cannot break the heap order.', 'The left child of j is 2j + 1.', 'Checking the right child alone would miss heaps with an odd number of slots.', 'The loop of a heap sift-down.'),
      N(25, 'Takes the left child as the smaller child for now.', 'The value must swap with its smaller child to keep the order.', 'c starts at 2j + 1.', 'Starting from the right child would need the same comparison reversed.', 'Choosing a child in sift-down.'),
      N(26, 'Switches to the right child if it exists and is smaller.', 'Swapping with the larger child would put it above a smaller sibling.', 'Checks the right child is inside the heap before comparing.', 'Skipping the bounds check reads undefined at the end of the array.', 'Picking the smaller child in a min-heap.'),
      N(27, 'Stops if the value is already no larger than its smaller child.', 'The heap order then holds everywhere below.', 'break leaves the sift-down loop.', 'Continuing would swap equal values for nothing.', 'The stopping test of sift-down.'),
      N(28, 'Swaps the value with its smaller child.', 'The smaller value moves up, keeping the parent rule.', 'Destructuring swap of two array slots.', 'A temporary variable works the same way.', 'One step of sift-down.'),
      N(29, 'Moves j down to the child slot.', 'The value now sits there and may need to sink further.', 'j takes the child index c.', 'Recomputing from the root would repeat work.', 'Advancing a sift-down.'),
      N(33, 'Returns how many transactions remain kept.', 'Each repair removed exactly one, the fewest possible, so the count is the maximum.', 'count after the whole stream.', 'Returning the heap size would ignore the credits.', 'Ending a single-pass greedy.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each transaction is pushed at most once and popped at most once, each heap operation costing O(log n); the heap may hold every debit.' },
  },
  teaching: {
    statement: 'You get a list of transactions in time order: a positive number puts money into an account, a negative number takes money out. The account starts empty. You may skip any transactions you like, but the ones you keep run in their original order, and the balance may never go below zero. Return the largest number of transactions you can keep.',
    inputFormat: 'transactions: a list of whole numbers (positive = credit, negative = debit), in time order.',
    outputFormat: 'One whole number: the most transactions that can be kept.',
    intuition: 'Keep everything optimistically. The first time the balance goes negative, one kept transaction must go — and the best one to drop is the largest withdrawal so far, because it gives back the most money for the same loss of one transaction. A min-heap hands you that withdrawal in O(log n).',
    bruteForce: 'Recursively take or skip each transaction, refusing a take that makes the balance negative, and keep the best count: O(2^n) time.',
    optimal: 'One pass with a min-heap of the debits taken. Add each transaction; if the balance dips below zero, cancel the heap top. The final count is the answer: O(n log n) time, O(n) memory.',
    edgeCases: ['One transaction that is negative → nothing can be kept: 0.', 'One transaction that is positive or zero → it is kept: 1.', 'All credits → every transaction is kept.', 'A balance landing exactly on zero is allowed.', 'With the original limits (up to 10^5 values of size 10^9) the balance can exceed 32-bit integers; use 64-bit sums.'],
    mistakes: ['Skipping a debit the moment it does not fit, instead of comparing it with earlier debits — a later big debit may be worth less than two small ones.', 'Cancelling the most recent debit rather than the largest one.', 'Forbidding a balance of exactly zero (using > 0 instead of >= 0).'],
    hints: ['If you had to drop one kept transaction to fix a negative balance, which one would give back the most money?', 'What data structure hands you the smallest (most negative) value seen so far, quickly?'],
    interview: 'Say the 2^n take-or-skip baseline, then argue the exchange: dropping the biggest debit restores the most balance for one lost transaction. Mention 64-bit sums for the full limits. Same pattern as "maximise potions drunk with health never negative".',
  },
  examples: [
    { name: 'Two big withdrawals get cancelled', raw: { transactions: '10, -3, -4, -2, -5, -6' }, why: 'The balance dips twice; each time the largest debit so far (-5, then -6) is dropped, keeping 4.' },
    { name: 'Smaller debits are swapped out', raw: { transactions: '5, -1, -2, -3, -4' }, why: 'Dropping -3 and -4 keeps 3 transactions; the heap stays in order after each pop.' },
    { name: 'A single debit', raw: { transactions: '-7' }, why: 'The smallest input: the only transaction would make the balance negative, so 0 are kept.' },
    { name: 'All credits', raw: { transactions: '3, 0, 4' }, why: 'Nothing ever needs cancelling, so every transaction is kept.' },
    { name: 'Late credit after a cancelled debit', raw: { transactions: '-1, 2, -2, -1, 1, -3' }, why: 'Debits are cancelled when they first break the rule; a later credit does not bring them back.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.5 ? 6 : 20;
    const values = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { transactions: values.join(', ') };
  },
});
