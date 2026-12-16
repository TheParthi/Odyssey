import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly pages: number[];
  readonly m: number;
}

const header = solveNote(
  'returns the smallest possible largest reading load when the books are split into m runs, or -1 if that cannot be done',
  'pages and m',
  'A plain function is enough: the input is one array and one count, and the answer is one number.',
  'Splitting ordered work fairly: chapters among editors, tasks along a pipeline, boards among painters.',
);

const MAX_N = 8;

export const allocateMinimumNumberOfPages = problem<In, number>({
  id: 'allocate-minimum-number-of-pages',
  title: 'Allocate Minimum Number of Pages',
  source: restCredit(1069, 'Allocate Minimum Number of Pages', [tufPage('allocate-minimum-number-of-pages', 'Allocate Minimum Number of Pages')]),
  family: 'search-sort',
  catalogueIds: ['t1069'],
  fields: [
    { name: 'pages', label: 'Pages per book', hint: `Whole numbers from 1 to 1000, separated by commas, in shelf order. 1 to ${String(MAX_N)} books.` },
    { name: 'm', label: 'Students m', hint: 'A whole number from 1 to 10.' },
  ],
  limits: `1–${String(MAX_N)} books of 1–1000 pages; m from 1 to 10. (The original allows 10^5 books of up to 10^6 pages and m up to 10^5; eight books keep the brute force's every split visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['pages'], 'pages', { min: 1, max: MAX_N, lo: 1, hi: 1000 });
    if (!a.ok) return a;
    const m = intValue(raw['m'], 'm', 1, 10);
    if (!m.ok) return m;
    return { ok: true, input: { pages: a.input, m: m.input } };
  },
  oracle({ pages, m }) {
    const n = pages.length;
    if (m > n) return -1;
    const pre = [0];
    for (const p of pages) pre.push((pre[pre.length - 1] ?? 0) + p);
    let f = pre.slice();
    for (let k = 2; k <= m; k++) {
      const g = Array.from({ length: n + 1 }, () => Infinity);
      for (let i = k; i <= n; i++) {
        for (let j = k - 1; j < i; j++) g[i] = Math.min(g[i] ?? Infinity, Math.max(f[j] ?? Infinity, (pre[i] ?? 0) - (pre[j] ?? 0)));
      }
      f = g;
    }
    return f[n] ?? -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const key of ['start', 'end', 'i']) {
      const x = v[key];
      if (typeof x === 'number' && x < input.pages.length) marks[key] = x;
    }
    return arrayViz(input.pages, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every way to cut the shelf',
    idea: 'Recursively choose where the first student\'s run of books ends, then split the rest among the remaining students the same way; keep the split whose heaviest run is lightest. It tries every placement of the m - 1 cuts, which grows combinatorially with n.',
    watch: ['start', 'left', 'i', 'rest', 'end', 'run', 'worst', 'answer'],
    listing: `function solve({ pages, m }) {
  if (m > pages.length) {
    return -1;
  }
  function best(start, left) {
    if (left === 1) {
      let rest = 0;
      for (let i = start; i < pages.length; i++) {
        rest += pages[i];
      }
      return rest;
    }
    let answer = Infinity;
    let run = 0;
    for (let end = start; end <= pages.length - left; end++) {
      run += pages[end];
      const worst = Math.max(run, best(end + 1, left - 1));
      answer = Math.min(answer, worst);
    }
    return answer;
  }
  return best(0, m);
}`,
    notes: [
      header,
      N(2, 'Checks whether there are more students than books.', 'Each student must get at least one book, so m > n has no valid split.', 'A comparison of m with the number of books.', 'Letting the recursion discover it would waste work and need an extra base case.', 'Rejecting impossible inputs up front.'),
      N(3, 'Returns -1 because no valid split exists.', 'The problem asks for -1 when the books cannot all go out with one or more per student.', 'An early return ends solve here.', 'Throwing an error would force callers to catch it.', 'Signalling "no answer" with a sentinel.'),
      N(5, 'Defines best(start, left): the lightest possible heaviest run for books from start on, shared by left students.', 'The whole problem is best(0, m), and each choice of a first run leaves a smaller copy of it.', 'A nested function that sees pages and calls itself.', 'Memoising on (start, left) would turn this into an O(n² m) dynamic programme.', 'Recursive search over choices.'),
      N(6, 'Checks whether only one student is left.', 'That student must take every remaining book, so there is nothing to choose.', 'A comparison of left with 1.', 'Stopping at left === 0 would need a check that no books remain.', 'The base case of a split recursion.'),
      N(7, 'Starts the last student\'s total at zero.', 'The remaining pages are about to be added up.', 'A running sum that starts empty.', 'A prefix-sum array would give it in O(1) per call.', 'Summing a range.'),
      N(8, 'Walks over every remaining book, from start to the end.', 'All of them go to the last student.', 'i runs from start to the last index.', 'slice(start).reduce would sum the same values with a copy.', 'Summing a suffix of an array.'),
      N(9, 'Adds this book\'s pages to the last student\'s total.', 'The total is the last student\'s load.', 'rest grows by pages[i].', 'Nothing simpler sums the range.', 'Accumulating a sum.'),
      N(11, 'Returns the last student\'s load.', 'With one student it is both the only and the heaviest run.', 'rest is the sum of the remaining pages.', 'Returning the split itself would need more bookkeeping.', 'Answering a base case.'),
      N(13, 'Starts the best answer for this sub-problem at infinity.', 'Any real split is smaller, so the first one tried replaces it.', 'Infinity compares larger than every number.', 'Starting with the total of all pages works as well.', 'A running minimum with a sentinel.'),
      N(14, 'Starts this student\'s run total at zero.', 'The run grows one book at a time as its end moves right.', 'A running sum reused across the loop below.', 'Re-summing the run for each end would cost an extra factor of n.', 'Extending a range incrementally.'),
      N(15, 'Tries every last book end for this student\'s run.', 'The run may stop anywhere, as long as each later student still gets a book.', 'end runs from start up to pages.length - left.', 'Going further would leave a later student with no book.', 'Choosing a cut point.'),
      N(16, 'Adds the book at end to this student\'s run.', 'The run now covers start..end.', 'run grows by pages[end].', 'Summing from start each time would repeat work.', 'Extending a range incrementally.'),
      N(17, 'Finds the heaviest run if this student stops at end.', 'The split\'s cost is the larger of this run and the best the others can do with the rest.', 'best(end + 1, left - 1) solves the rest; Math.max combines.', 'Passing the current maximum down instead also works but mixes two jobs.', 'Combining a choice with a sub-problem\'s answer.'),
      N(18, 'Keeps the lightest heaviest run found so far.', 'The aim is to make the heaviest load as small as possible.', 'Math.min of the old answer and this split\'s cost.', 'An if (worst < answer) does the same.', 'Updating a running minimum.'),
      N(20, 'Returns the best split of these books among these students.', 'Every possible cut for this student has been tried.', 'answer is the minimum over the loop.', 'Returning Infinity cannot happen: the loop runs at least once.', 'Answering a recursive sub-problem.'),
      N(22, 'Solves the whole shelf for all m students.', 'All books from index 0 on, shared by m students, is the original question.', 'A single call to best.', 'Nothing else is needed: the recursion covers every split.', 'Starting a recursive search.'),
    ],
    complexity: { time: 'O(n · C(n, m))', space: 'O(m)', reason: 'Every placement of the m - 1 cuts among n - 1 gaps is tried, each with up to n additions; the recursion is m calls deep.' },
  },
  optimal: {
    name: 'Binary search on the largest load',
    idea: 'Guess a cap on any student\'s pages. Hand books out greedily, starting a new student only when the next book would pass the cap; if that needs at most m students the cap works. Caps that work form a range, so binary search between the biggest book and the total.',
    watch: ['lo', 'hi', 'cap', 'students', 'load', 'p'],
    listing: `function solve({ pages, m }) {
  if (m > pages.length) {
    return -1;
  }
  let lo = Math.max(...pages);
  let hi = pages.reduce((a, b) => a + b, 0);
  while (lo < hi) {
    const cap = Math.floor((lo + hi) / 2);
    let students = 1;
    let load = 0;
    for (const p of pages) {
      if (load + p > cap) {
        students++;
        load = 0;
      }
      load += p;
    }
    if (students <= m) {
      hi = cap;
    } else {
      lo = cap + 1;
    }
  }
  return lo;
}`,
    notes: [
      header,
      N(2, 'Checks whether there are more students than books.', 'Each student needs at least one book, so m > n cannot be served.', 'A comparison of m with the number of books.', 'Without it the search would return a cap that leaves some student empty-handed.', 'Rejecting impossible inputs up front.'),
      N(3, 'Returns -1 because no valid split exists.', 'The problem asks for -1 in this case.', 'An early return ends solve here.', 'Throwing an error would force callers to catch it.', 'Signalling "no answer" with a sentinel.'),
      N(5, 'Sets the lowest possible answer: the biggest single book.', 'Somebody must read that book whole, so no cap can be smaller.', 'Math.max over the spread array.', 'Starting at 1 also works but adds pointless search steps.', 'Bounding a binary search on the answer.'),
      N(6, 'Sets the highest possible answer: all the pages together.', 'One student reading everything is always allowed by the cap, so the answer is at most this.', 'reduce adds every book\'s pages.', 'Any larger bound works but searches longer.', 'Bounding a binary search on the answer.'),
      N(7, 'Keeps searching while the range holds more than one candidate.', 'When lo meets hi, that value is the smallest cap that works.', 'Each pass halves the range, so about log2(total) passes run.', 'Scanning caps upward one by one is the slow version of this loop.', 'Binary search for the first value where a test turns true.'),
      N(8, 'Picks the middle cap to test.', 'Testing the middle splits the remaining range in half.', 'Floor of the average of lo and hi.', 'lo + Math.floor((hi - lo) / 2) avoids overflow in fixed-size integers; JavaScript numbers do not need it here.', 'Choosing a binary-search probe.'),
      N(9, 'Starts the greedy count with one student.', 'The first book always goes to the first student.', 'students counts how many runs the cap forces.', 'Starting at 0 and adding one at the end is equivalent.', 'Counting groups in a greedy pass.'),
      N(10, 'Starts that student\'s load at zero pages.', 'Books are added to the current student until the cap would be passed.', 'load is the current run\'s total.', 'Tracking where each run starts is unnecessary; only the count matters.', 'A running total in a greedy pass.'),
      N(11, 'Hands out the books one by one, in shelf order.', 'Runs must be contiguous, so books are taken in order.', 'for-of gives each page count as p.', 'An index loop would also work; the index is not needed.', 'A single greedy sweep.'),
      N(12, 'Checks whether this book would push the current student past the cap.', 'If so, the book has to start a new student\'s run.', 'Compare load + p with cap.', 'Using >= would forbid loads exactly equal to the cap, which are allowed.', 'The greedy rule: fill each group as far as it goes.'),
      N(13, 'Brings in one more student.', 'The current student is full for this cap.', 'students grows by one.', 'Stopping early once students > m would save a little work.', 'Opening a new group.'),
      N(14, 'Resets the load for the new student.', 'The new student has read nothing yet.', 'load goes back to zero; the book is added on the next line.', 'Setting load = p here and skipping the next line would also work.', 'Starting a new group\'s total.'),
      N(16, 'Gives this book to the current student.', 'Every book must go to someone; the current student takes it.', 'load grows by p.', 'Nothing simpler assigns the book.', 'Accumulating a group\'s total.'),
      N(18, 'Checks whether this cap needed at most m students.', 'Greedy uses the fewest students possible for a cap; fewer than m can be split further, since m ≤ n.', 'Compare the greedy count with m.', 'Requiring exactly m would wrongly reject caps that work.', 'The feasibility test of a binary search on the answer.'),
      N(19, 'This cap works, so the answer is this cap or smaller.', 'The smallest working cap is wanted.', 'hi moves down to cap, keeping cap in the range.', 'hi = cap - 1 could skip the answer itself.', 'Shrinking a binary search from above.'),
      N(21, 'This cap is too small, so the answer is larger.', 'Too many students were needed; any smaller cap needs even more.', 'lo moves to cap + 1.', 'lo = cap would loop forever when hi = lo + 1.', 'Shrinking a binary search from below.'),
      N(24, 'Returns the smallest cap that works.', 'lo and hi met at the first cap that passes the test.', 'lo holds that smallest working cap.', 'Tracking a separate best variable is unnecessary with this loop shape.', 'The end of a binary search on the answer.'),
    ],
    complexity: { time: 'O(n log S)', space: 'O(1)', reason: 'The search range is at most S, the total pages, so about log2 S tests run, each one greedy sweep of n books; only a few counters are kept.' },
  },
  teaching: {
    statement: 'Books stand on a shelf in a fixed order, and you know how many pages each has. Share all of them among m students: each student gets a run of neighbouring books, at least one book, and every book goes to exactly one student. Make the largest number of pages any student has to read as small as possible and return it. If there are more students than books, return -1.',
    inputFormat: 'pages: the page counts in shelf order. m: the number of students.',
    outputFormat: 'One number: the smallest possible largest load, or -1.',
    intuition: 'Turn the question around: "can it be done with nobody reading more than X pages?" is easy to answer greedily, and if X works, any bigger X works too. So binary search for the smallest X that works.',
    bruteForce: 'Recursively try every place to cut the shelf into m runs and keep the split with the lightest heaviest run: O(n · C(n, m)) time.',
    optimal: 'Binary search the cap between the biggest book and the total; test each cap with a greedy sweep that counts students needed. O(n log S) time, O(1) memory.',
    edgeCases: ['One book (n = 1) and m = 1 → the answer is that book.', 'm = 1 → one student reads everything: the answer is the total.', 'm = n → each student gets one book: the answer is the biggest book.', 'm > n → impossible: -1.'],
    mistakes: ['Starting the search at 0 or 1 instead of the biggest book, so a cap smaller than a single book "works" in a buggy check.', 'Forgetting the m > n case, which the greedy test alone would wrongly accept.', 'Using >= in the greedy test, so a load exactly equal to the cap starts a new student.'],
    hints: ['If every student may read at most X pages, how few students can cover the shelf? Hand out books from left to right.', 'If X pages per student is enough, is X + 1 enough as well?'],
    interview: 'Recognise "minimise the maximum" as binary search on the answer. State the bounds (max book, total), the greedy feasibility test and why it is monotone, and handle m > n before searching.',
  },
  examples: [
    { name: 'Three students, five books', raw: { pages: '15, 40, 25, 10, 30', m: '3' }, why: 'Several splits are possible; the best keeps the heaviest run as light as it can be.' },
    { name: 'More students than books', raw: { pages: '5, 8', m: '3' }, why: 'Someone would get no book, so the answer is -1.' },
    { name: 'One book, one student', raw: { pages: '70', m: '1' }, why: 'The smallest case: the only student reads the only book.' },
    { name: 'One book each', raw: { pages: '10, 20, 30, 40', m: '4' }, why: 'With m = n each student takes one book, so the answer is the biggest book.' },
    { name: 'One student for everything', raw: { pages: '9, 3, 7, 1', m: '1' }, why: 'With m = 1 the answer is the total of all pages.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 20 : 1000;
    const pages = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const m = rand() < 0.15 ? randInt(rand, 1, 10) : randInt(rand, 1, n);
    return { pages: pages.join(', '), m: S(m) };
  },
});
