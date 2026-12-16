import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly books: number[];
}

const MAX_N = 10;
const MAX_B = 100;

const header = solveNote(
  'returns the most books you can take from one run of neighbouring shelves when each shelf gives strictly fewer than the next',
  'books (books[i] = how many books stand on shelf i)',
  'A plain function is enough: the input is read once and nothing is kept between calls.',
  'Picking a contiguous range where each choice is capped by its neighbour.',
);

export const maximumNumberOfBooksYouCanTake = problem<In, number>({
  id: 'maximum-number-of-books-you-can-take',
  title: 'Maximum Number of Books You Can Take',
  source: restCredit(586, 'Maximum Number of Books You Can Take', [
    tufPage('maximum-number-of-books-you-can-take', 'Maximum Number of Books You Can Take'),
    doocs(2355, 'Maximum Number of Books You Can Take'),
    leetcode('maximum-number-of-books-you-can-take', 2355, 'Maximum Number of Books You Can Take'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0586'],
  fields: [{ name: 'books', label: 'Books per shelf', hint: `Whole numbers from 0 to ${S(MAX_B)}, separated by commas, shelf 0 first. 1 to ${S(MAX_N)} shelves.` }],
  limits: `1–${S(MAX_N)} shelves, each holding 0 to ${S(MAX_B)} books. (The original allows 10⁵ shelves of up to 10⁵ books.)`,
  parse(raw): Parsed<In> {
    const b = intList(raw['books'], 'books', { min: 1, max: MAX_N, lo: 0, hi: MAX_B });
    if (!b.ok) return b;
    return { ok: true, input: { books: b.input } };
  },
  oracle({ books }) {
    let most = 0;
    for (let l = 0; l < books.length; l++) {
      for (let r = l; r < books.length; r++) {
        let cap = Number.POSITIVE_INFINITY;
        let sum = 0;
        let ok = true;
        for (let s = r; s >= l; s--) {
          const got = Math.min(books[s] ?? 0, cap);
          if (got < 0) ok = false;
          sum += got;
          cap = got - 1;
        }
        if (ok) most = Math.max(most, sum);
      }
    }
    return most;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    const i = v['i'];
    const p = v['p'];
    if (typeof i === 'number' && i < input.books.length) marks['i'] = i;
    if (typeof p === 'number' && p >= 0) marks['p'] = p;
    const rawSt = v['st'];
    const st = Array.isArray(rawSt) ? rawSt.filter((x): x is number => typeof x === 'number') : [];
    return arrayViz(input.books, { marks, highlight: Object.values(marks), settled: st });
  },
  brute: {
    name: 'Fix the last shelf, walk left greedily',
    idea: 'Try every shelf r as the last one of the run. Take all books[r] there; moving left, each shelf can give at most one fewer than its right neighbour and at most what it holds, so take min(books[j], previous - 1) and stop once that reaches 0 or 1. Keep the best total. O(n²).',
    watch: ['best', 'take', 'total', 'j', 'r'],
    pic(v, input) {
      const marks: Record<string, number> = {};
      const r = v['r'];
      const j = v['j'];
      if (typeof r === 'number' && r < input.books.length) marks['r'] = r;
      if (typeof j === 'number' && j >= 0 && j < input.books.length) marks['j'] = j;
      const range: readonly [number, number] | null = typeof r === 'number' && typeof j === 'number' && r < input.books.length ? [Math.max(0, j + 1), r] : null;
      return arrayViz(input.books, { marks, highlight: Object.values(marks), range });
    },
    listing: `function solve({ books }) {
  let best = 0;
  let take = 0;
  let total = 0;
  let j = 0;
  for (let r = 0; r < books.length; r++) {
    take = books[r];
    total = take;
    for (j = r - 1; j >= 0 && take > 1; j--) {
      take = Math.min(books[j], take - 1);
      total += take;
    }
    best = Math.max(best, total);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0, the largest total found so far.', 'Taking nothing is always possible, so 0 is a safe floor.', 'Every run total is at least 0, so the first one replaces or equals it.', 'Starting at -Infinity would also work but 0 is the honest minimum.', 'A running maximum.'),
      N(3, 'Declares take, the books taken from the current shelf.', 'Each shelf\'s amount caps the next one to its left.', 'Updated as the walk moves left.', 'Keeping a whole array of takes is unnecessary: only the last one matters.', 'Carrying one value between steps.'),
      N(4, 'Declares total, the books taken in the current run.', 'The run\'s total is compared with best when the walk ends.', 'Reset for every new last shelf r.', 'Summing an array afterwards needs that array.', 'A running sum over one candidate.'),
      N(5, 'Declares j, the shelf being visited while walking left.', 'Declaring it outside keeps its value visible on every step.', 'The inner for loop reuses it.', 'A for (let j …) scoped to the loop is the usual style.', 'A shared loop index.'),
      N(6, 'Tries each shelf r as the last shelf of the run.', 'The best run ends somewhere; trying every end covers them all.', 'r goes from 0 to n - 1.', 'Trying every start l instead needs a backwards cap that is harder to apply.', 'Fixing one end of a range.'),
      N(7, 'Takes every book on shelf r.', 'Nothing to the right limits the last shelf, and more here only loosens the caps to the left.', 'take = books[r].', 'Taking fewer at r can only lower every amount to its left.', 'The greedy choice at the anchor.'),
      N(8, 'Starts the run total with shelf r\'s books.', 'The run so far is just shelf r.', 'total is set equal to take.', 'Adding inside the loop only would forget shelf r.', 'Seeding a running sum.'),
      N(9, 'Walks left while there is a shelf and the cap still allows at least 1 book.', 'With take ≤ 1, the next shelf could give 0 at best, which adds nothing.', 'j starts at r - 1 and moves down; the loop test checks both conditions.', 'Walking to shelf 0 every time is also correct, just slower.', 'A greedy walk with an early stop.'),
      N(10, 'Takes as many books from shelf j as allowed.', 'It must be strictly fewer than the shelf to its right, and no more than shelf j holds.', 'Math.min of books[j] and take - 1.', 'Taking fewer here would only tighten the caps further left.', 'Applying a cap from the neighbour.'),
      N(11, 'Adds those books to the run total.', 'The run now covers shelves j to r.', 'total grows by take.', 'Recomputing the sum from scratch would cost O(n) each time.', 'Updating a running sum.'),
      N(13, 'Keeps the larger of best and this run\'s total.', 'The best run over all last shelves is the answer.', 'Math.max of the two.', 'Storing every total and taking the max later uses more memory.', 'Updating a running maximum.'),
      N(15, 'Returns the best total over all runs.', 'Every shelf was tried as the last one.', 'best holds the maximum seen.', 'Returning the range too would need l and r stored.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'For each of the n last shelves, the walk left may visit up to n shelves; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Monotonic stack + DP over the last shelf',
    idea: 'Let dp[i] be the best run ending at shelf i with all books[i] taken. Walking left, shelf j would ideally give books[i] - (i - j); it is capped by its own count exactly when books[j] - j < books[i] - i. The nearest such shelf p is found with a stack kept increasing in books[x] - x. Shelves p + 1 … i give a falling run summed in O(1), and from p on the answer is dp[p]. Every index is pushed and popped once: O(n).',
    watch: ['n', 'dp', 'st', 'best', 'p', 'cnt', 'i'],
    listing: `function solve({ books }) {
  const n = books.length;
  const dp = new Array(n).fill(0);
  const st = [];
  let best = 0;
  let p = -1;
  let cnt = 0;
  let i = 0;
  for (i = 0; i < n; i++) {
    while (st.length > 0 && books[st[st.length - 1]] - st[st.length - 1] >= books[i] - i) {
      st.pop();
    }
    p = st.length > 0 ? st[st.length - 1] : -1;
    cnt = p === -1 ? Math.min(books[i], i + 1) : i - p;
    dp[i] = ((2 * books[i] - cnt + 1) * cnt) / 2;
    if (p !== -1) {
      dp[i] += dp[p];
    }
    st.push(i);
    best = Math.max(best, dp[i]);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of shelves, n.', 'The main loop visits every shelf once.', 'books has one entry per shelf.', 'Reading books.length each time works but repeats itself.', 'Naming the input size once.'),
      N(3, 'Makes dp, the best run total ending at each shelf.', 'A later shelf reuses the answer of the shelf p where its falling run gets capped.', 'dp[i] assumes all books[i] are taken at shelf i.', 'Recomputing each run from scratch is the O(n²) brute force.', 'Dynamic programming over the right end.'),
      N(4, 'Makes st, a stack of shelf indices.', 'It finds, for each shelf, the nearest shelf to the left that caps its falling run.', 'Kept with books[x] - x increasing from bottom to top.', 'Scanning left for that shelf each time costs O(n) per shelf.', 'A monotonic stack for "previous smaller" lookups.'),
      N(5, 'Starts best at 0, the largest total so far.', 'Taking nothing is always allowed.', 'Every dp value is at least 0.', 'Taking Math.max(...dp) at the end works too, with a second pass.', 'A running maximum.'),
      N(6, 'Declares p, the capping shelf for the current shelf.', 'Declaring it outside keeps its value visible on every step.', '-1 means no shelf to the left caps the run.', 'A const inside the loop is the usual style.', 'A per-round variable with a "none" value.'),
      N(7, 'Declares cnt, how many shelves the falling run covers.', 'The run\'s sum is computed from its length in O(1).', 'Set for every shelf.', 'Summing the run shelf by shelf costs O(n).', 'Measuring a run for a closed-form sum.'),
      N(8, 'Declares i, the current shelf.', 'Declaring it outside keeps it visible on the final step too.', 'The for loop below reuses it.', 'A for (let i …) scoped to the loop is the usual style.', 'A shared loop index.'),
      N(9, 'Visits each shelf i as the end of a run.', 'dp[i] is built from earlier shelves only.', 'i runs from 0 to n - 1.', 'Going right to left would need a different recurrence.', 'Left-to-right dynamic programming.'),
      N(10, 'Checks whether the shelf on top of the stack does not cap shelf i.', 'A shelf x caps the run only if books[x] - x < books[i] - i; otherwise its own count is never the limit.', 'Compares books[x] - x of the top index with books[i] - i.', 'Comparing books values alone ignores that the run falls by one per shelf.', 'Popping a monotonic stack.'),
      N(11, 'Pops that shelf off the stack.', 'It does not cap shelf i, and it will not cap any later shelf that shelf i does not cap.', 'Array pop, O(1).', 'Keeping it would make the stack lose its order.', 'Discarding dominated candidates.'),
      N(13, 'Reads p, the nearest capping shelf, or -1 if none.', 'Shelves after p give the full falling amounts; from p on, dp[p] is the best.', 'The top of the stack, if any.', 'Storing previous-smaller indices in an array first takes a separate pass.', 'Reading a "previous smaller" answer.'),
      N(14, 'Counts the shelves of the falling run, cnt.', 'Without a cap, the run stops at shelf 0 or when the count would reach 0.', 'i - p shelves when p exists; otherwise min(books[i], i + 1).', 'Forgetting the books[i] limit lets the run go below zero books.', 'Bounding an arithmetic run.'),
      N(15, 'Sums the falling run books[i], books[i] - 1, … over cnt shelves.', 'Those shelves give one fewer book each step to the left.', 'Arithmetic series: (first + last) · count / 2 with last = books[i] - cnt + 1.', 'Adding term by term costs O(cnt).', 'A closed-form arithmetic sum.'),
      N(16, 'Checks whether a capping shelf p exists.', 'Only then does the run continue past the falling part.', 'p is -1 when the stack was empty.', 'Using dp[-1] = 0 by padding the array also works.', 'Guarding a lookup with a sentinel.'),
      N(17, 'Adds dp[p], the best run ending at the capping shelf.', 'At p the cap is p\'s own count, so the best continuation is exactly dp[p].', 'dp[i] grows by dp[p].', 'Recomputing the part left of p would repeat earlier work.', 'Reusing a sub-answer in DP.'),
      N(19, 'Pushes shelf i onto the stack.', 'It may cap the runs of later shelves.', 'Its books[i] - i is larger than everything left below it.', 'Pushing before popping would break the order.', 'Maintaining a monotonic stack.'),
      N(20, 'Keeps the larger of best and dp[i].', 'The answer is the best run ending anywhere.', 'Math.max of the two.', 'A second pass over dp gives the same.', 'Updating a running maximum.'),
      N(22, 'Returns the best total.', 'Every shelf was tried as the end of a run.', 'best holds the largest dp value.', 'Returning dp would give more than was asked.', 'The end of a DP pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every shelf index is pushed once and popped at most once, and each dp value is found in O(1) with the series formula. dp and the stack hold up to n entries.' },
  },
  teaching: {
    statement: 'Shelves stand in a row, and shelf i holds books[i] books. Choose one run of neighbouring shelves l to r and take books from every shelf in it, so that each shelf in the run gives strictly fewer books than the shelf to its right. You cannot take more than a shelf holds. Return the largest number of books you can take.',
    inputFormat: 'books: whole numbers 0 or more, one per shelf, shelf 0 first.',
    outputFormat: 'One whole number: the most books that can be taken from a single valid run of shelves.',
    intuition: 'Fix the last shelf and take everything there; to the left, each shelf gives one fewer than its right neighbour until a shelf is too small and caps the run. That capping shelf is the first one to the left with books[j] - j below books[i] - i, and from there the best is already known.',
    bruteForce: 'For each last shelf, walk left taking min(books[j], previous - 1) until it drops to 0: O(n²) time, O(1) memory.',
    optimal: 'A monotonic stack on books[x] - x finds each shelf\'s capping shelf; dp[i] = falling-run sum + dp[p]: O(n) time and memory.',
    edgeCases: ['A single shelf: the answer is its count.', 'Shelves with 0 books: a run cannot reach past them to the left.', 'A shelf whose count is small stops the falling run early (e.g. 1 book allows nothing to its left).', 'Equal counts in a row: the run still falls by one per shelf.'],
    mistakes: ['Letting the falling run go below zero books.', 'Comparing books values instead of books[x] - x in the stack.', 'Summing the falling run term by term, which brings back O(n²).'],
    hints: ['If you know where a run ends, how many books should you take from that last shelf?', 'Walking left from shelf i, at which shelf does its own count become the limit?', 'Once a shelf limits the run, have you seen the rest of the answer before?'],
    interview: 'Start from the fixed-right-end greedy and show why it is O(n²). Then rewrite the capping condition as books[j] - j < books[i] - i, which is a previous-smaller query solved by a monotonic stack, and combine it with dp.',
  },
  examples: [
    { name: 'Two runs tie', raw: { books: '7, 2, 5, 6, 3, 8' }, why: 'Ending at 8 gives 8 + 3 + 2 + 1 = 14, and ending at 6 gives 6 + 5 + 2 + 1 = 14; both are capped by small shelves.' },
    { name: 'Empty shelves block the run', raw: { books: '0, 0, 3' }, why: 'Shelves with 0 books stop the run at once, so only the 3 books count.' },
    { name: 'One shelf', raw: { books: '5' }, why: 'The smallest case: take all 5.' },
    { name: 'Equal tall shelves', raw: { books: '9, 9, 9, 9' }, why: 'The run falls 9, 8, 7, 6 from the right for 30; nothing caps it before shelf 0.' },
    { name: 'Growing shelves', raw: { books: '1, 3, 2, 6' }, why: 'Ending at 6: 6 + 2 + min(3, 1) = 9, and shelf 0 would need 0 books. Shelf 2 caps the falling run from 6.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 10 : MAX_B;
    const books = Array.from({ length: n }, () => randInt(rand, 0, hi));
    return { books: books.join(', ') };
  },
});
