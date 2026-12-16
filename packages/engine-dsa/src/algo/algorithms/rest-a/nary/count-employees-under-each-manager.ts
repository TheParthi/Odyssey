import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly manager: number[];
}

const MAX_N = 10;

const header = solveNote(
  'returns, for every employee 1 to n, how many people work under them directly or indirectly',
  'n (the number of employees) and manager (manager[i - 2] is the boss of employee i)',
  'A plain function is enough; the company is a tree stored as a parent array.',
  'Org charts, folder sizes, comment threads: counting everything below a node in a hierarchy.',
);

const at = (x: unknown): number | null => (typeof x === 'number' ? x : null);

export const countEmployeesUnderEachManager = problem<In, number[]>({
  id: 'count-employees-under-each-manager',
  title: 'Count Employees Under Each Manager',
  source: restCredit(1125, 'Count Employees Under Each Manager', [tufPage('count-employees-under-each-manager', 'Count Employees Under Each Manager')]),
  family: 'tree',
  catalogueIds: ['t1125'],
  fields: [
    { name: 'n', label: 'Employees n', hint: `A whole number from 1 to ${String(MAX_N)}. Employee 1 is the CEO.` },
    { name: 'manager', label: 'Bosses of employees 2..n', hint: 'n - 1 whole numbers: the first is the boss of employee 2, the next of employee 3, and so on. Leave empty when n = 1.' },
  ],
  limits: `1–${String(MAX_N)} employees, and the bosses must form one company under employee 1 (no loops). (The original allows 200,000 employees; ten keep every chain visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const m = intList(raw['manager'], 'manager', { min: 0, max: MAX_N - 1, lo: 1, hi: n.input });
    if (!m.ok) return m;
    if (m.input.length !== n.input - 1) return err('manager', `With ${S(n.input)} employees there must be exactly ${S(n.input - 1)} bosses (one for each of employees 2 to ${S(n.input)}); ${S(m.input.length)} given.`);
    for (let e = 2; e <= n.input; e++) {
      let cur = e;
      for (let hops = 0; cur !== 1; hops++) {
        if (hops >= n.input) return err('manager', `Following the bosses up from employee ${S(e)} never reaches employee 1: the chart has a loop.`);
        cur = m.input[cur - 2] ?? 1;
      }
    }
    return { ok: true, input: { n: n.input, manager: m.input } };
  },
  oracle({ n, manager }) {
    const below = (boss: number): number => manager.reduce((sum, b, k) => (b === boss ? sum + 1 + below(k + 2) : sum), 0);
    return Array.from({ length: n }, (_, k) => below(k + 1));
  },
  format: (o) => o.join(', '),
  pic(v, input) {
    const fromSub = Array.isArray(v['sub']) ? (v['sub'] as number[]).slice(1) : null;
    const counts = Array.isArray(v['count']) ? (v['count'] as number[]) : fromSub ?? Array.from({ length: input.n }, () => 0);
    const marks: Record<string, number> = {};
    const vv = at(v['v']);
    const boss = at(v['boss']);
    if (vv !== null && vv >= 1 && vv <= input.n) marks['employee'] = vv - 1;
    if (boss !== null && boss >= 1 && boss <= input.n) marks['boss'] = boss - 1;
    return arrayViz(counts, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Walk up the chain from every employee',
    idea: 'Each employee is a subordinate of everyone on the path from their boss up to the CEO. So for each employee 2..n, climb the boss chain and add one to every manager met. Simple, but a long chain makes this about n² steps.',
    watch: ['v', 'boss', 'count'],
    listing: `function solve({ n, manager }) {
  const count = new Array(n).fill(0);
  for (let v = 2; v <= n; v++) {
    let boss = manager[v - 2];
    while (boss !== 0) {
      count[boss - 1]++;
      boss = boss === 1 ? 0 : manager[boss - 2];
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates count, one zero per employee.', 'count[e - 1] will hold how many people are below employee e.', 'new Array(n).fill(0) makes n zeros; index 0 is employee 1.', 'A map from employee to count works but an array is simpler for 1..n labels.', 'A result array filled by many small additions.'),
      N(3, 'Visits every employee v except the CEO.', 'Each such employee is counted once under every manager above them.', 'v runs from 2 to n; the CEO has no boss.', 'Starting at 1 would need a special case for the missing boss.', 'Iterating over the non-root nodes of a tree.'),
      N(4, 'Looks up the direct boss of v.', 'The climb starts at the first manager above v.', 'The boss of employee v sits at index v - 2 of manager.', 'Shifting the array to index by v directly needs a padding slot.', 'Reading a parent pointer.'),
      N(5, 'Keeps climbing while there is a boss to visit.', 'Every manager on the way up to the CEO has v below them.', 'boss becomes 0 after the CEO, which ends the climb.', 'Testing boss !== 1 and handling the CEO after the loop also works.', 'Walking up a parent chain to the root.'),
      N(6, 'Adds one to this boss\'s count.', 'Employee v works under this boss, directly or through others.', 'The boss labelled b is stored at index b - 1.', 'Storing counts by label with an extra slot would avoid the - 1.', 'Crediting every ancestor of a node.'),
      N(7, 'Moves up to the boss\'s own boss, or stops after the CEO.', 'The CEO has no boss, so 0 marks the end of the chain.', 'For a boss b other than 1, its boss is manager[b - 2].', 'A sentinel parent of 0 for the CEO in a padded array removes the test.', 'Stepping to the parent in a parent-pointer tree.'),
      N(10, 'Returns the counts for employees 1 to n.', 'Every employee has credited every manager above them.', 'count is returned in label order.', 'Returning a map would lose the simple position-to-label rule.', 'The end of an ancestor-crediting pass.'),
    ],
    complexity: { time: 'O(n · h)', space: 'O(n)', reason: 'Each employee climbs a chain of at most h managers (h is the height, up to n - 1 for a straight line); the count array takes n slots.' },
  },
  optimal: {
    name: 'Children lists, then sizes from the bottom up',
    idea: 'Build each manager\'s list of direct reports, then list employees from the top down (breadth first). Walking that list backwards visits every employee after all of their reports, so each one can hand "my team size + 1" to their boss in a single pass.',
    watch: ['v', 'k', 'c', 'boss', 'order', 'sub'],
    listing: `function solve({ n, manager }) {
  const kids = Array.from({ length: n + 1 }, () => []);
  for (let v = 2; v <= n; v++) {
    kids[manager[v - 2]].push(v);
  }
  const order = [1];
  for (let k = 0; k < order.length; k++) {
    for (const c of kids[order[k]]) {
      order.push(c);
    }
  }
  const sub = new Array(n + 1).fill(0);
  for (let k = order.length - 1; k > 0; k--) {
    const v = order[k];
    const boss = manager[v - 2];
    sub[boss] += sub[v] + 1;
  }
  return sub.slice(1);
}`,
    notes: [
      header,
      N(2, 'Creates an empty list of direct reports for every label.', 'Going down the tree needs each manager\'s children, which the input does not give directly.', 'n + 1 lists so that label e uses index e; index 0 stays unused.', 'A Map of lists works too; an array is enough for labels 1..n.', 'Turning a parent array into child lists.'),
      N(3, 'Visits every employee v except the CEO.', 'Each one is a direct report of exactly one boss.', 'v runs from 2 to n.', 'Looping over manager with an index gives the same pairs.', 'Building adjacency from parent pointers.'),
      N(4, 'Adds v to the report list of its boss.', 'Now the boss can find v when walking down.', 'manager[v - 2] is the boss; push appends v.', 'Counting children only would not give a visiting order.', 'Recording a parent-to-child edge.'),
      N(6, 'Starts the top-down order with the CEO.', 'Employee 1 is the root, the first in any top-down order.', 'order is a list that the next loop extends while reading it.', 'A recursive depth-first walk gives another valid order.', 'Seeding a breadth-first traversal.'),
      N(7, 'Reads order front to back while it grows.', 'Each employee read adds their reports to the end, so the list ends up holding everyone.', 'k moves forward; order.length grows as reports are pushed.', 'A separate queue with shift() does the same but copies more.', 'Breadth-first search using the output list as the queue.'),
      N(8, 'Goes through the direct reports c of the employee at position k.', 'Every report sits one level below their boss.', 'kids[order[k]] is the list built above.', 'Pushing the whole list at once with spread works in one line.', 'Expanding a node in breadth-first search.'),
      N(9, 'Appends report c to the order.', 'c now comes after its boss, as a top-down order needs.', 'push puts c at the end of order.', 'Recording levels as well would allow level-by-level output.', 'Enqueueing a child.'),
      N(12, 'Creates sub, the team size for each label, all zero.', 'sub[e] will count everyone below employee e.', 'n + 1 zeros so that label e uses index e.', 'Reusing count[e - 1] indexing would need a shift everywhere.', 'A per-node accumulator for subtree sizes.'),
      N(13, 'Walks the order from the back, stopping before the CEO.', 'Backwards, every employee comes after all of their reports, so their own size is final.', 'k counts down from the last position to 1; the CEO at 0 has no boss to update.', 'A recursive post-order walk is equivalent but can overflow the call stack.', 'Processing a tree bottom-up from a reversed BFS order.'),
      N(14, 'Takes the employee v at position k.', 'Their team size sub[v] is complete at this point.', 'A plain read of order[k].', 'Iterating with for...of over a reversed copy works too.', 'Reading the next node in bottom-up order.'),
      N(15, 'Looks up the boss of v.', 'v and all of v\'s team belong under this boss.', 'manager[v - 2] is v\'s direct boss.', 'Storing parents while building order saves the lookup, at the cost of a list.', 'Reading a parent pointer.'),
      N(16, 'Adds v\'s team plus v to the boss\'s total.', 'Everyone under v, and v, are also under the boss.', 'sub[boss] grows by sub[v] + 1.', 'Adding only 1 would count direct reports, not everyone below.', 'Folding a child\'s subtree size into its parent.'),
      N(18, 'Returns team sizes for employees 1 to n.', 'Every employee\'s size has been passed up to their boss.', 'slice(1) drops the unused slot 0.', 'Returning sub as is would shift every answer by one place.', 'The end of a bottom-up subtree pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Building the report lists, the order and the sizes each touch every employee once; the lists, the order and sub each hold about n entries.' },
  },
  teaching: {
    statement: 'A company has n employees labelled 1 to n. Employee 1 is the CEO and has no boss; every other employee has exactly one direct boss. For each employee, count how many people work under them, counting direct reports, their reports, and so on all the way down. Return these counts in label order.',
    inputFormat: 'n: the number of employees. manager: n - 1 labels, where the first is the boss of employee 2, the second of employee 3, and so on.',
    outputFormat: 'n whole numbers, comma separated: the count for employee 1, then 2, and so on.',
    intuition: 'The chart is a tree rooted at the CEO, and the answer for an employee is the size of their subtree minus one. Sizes combine from the bottom up: a boss\'s count is the sum over direct reports of (their count + 1).',
    bruteForce: 'For every employee, climb to the CEO and add one to each manager on the way. O(n · h) time, which is O(n²) for a long chain.',
    optimal: 'Build child lists, take a breadth-first order from the CEO, then walk it backwards adding sub[v] + 1 to v\'s boss. O(n) time, O(n) memory, no recursion.',
    edgeCases: ['n = 1 → only the CEO, with 0 people below.', 'A straight chain 1 → 2 → … → n → counts n - 1, n - 2, …, 0.', 'Everyone reports to the CEO → the CEO has n - 1 and everyone else 0.', 'Employees who manage nobody have 0.'],
    mistakes: ['Counting only direct reports instead of everyone below.', 'Off-by-one between the label of an employee and the index into manager (employee i is at manager[i - 2]).', 'Recursing down a 200,000-long chain, which can overflow the call stack.'],
    hints: ['How is an employee\'s count related to the counts of their direct reports?', 'In what order must employees be processed so that every report is finished before their boss?', 'Can a breadth-first order, read backwards, give that order without recursion?'],
    interview: 'Point out that the input is a parent array of a rooted tree and the answer is subtree size minus one. Give the climb-up brute force, then the bottom-up pass; mention that an iterative order avoids stack overflow on deep charts.',
  },
  examples: [
    { name: 'Two branches', raw: { n: '7', manager: '1, 1, 2, 3, 3, 5' }, why: 'Employee 3 leads a deeper branch (5 and its report 7), so 3 has three people below while 2 has one.' },
    { name: 'Only the CEO', raw: { n: '1', manager: '' }, why: 'Edge case: no bosses to read, and the CEO has nobody below.' },
    { name: 'A straight chain', raw: { n: '5', manager: '1, 2, 3, 4' }, why: 'Edge case: each employee manages the next, so counts fall 4, 3, 2, 1, 0 and the brute force climbs the longest chains.' },
    { name: 'Flat company', raw: { n: '4', manager: '1, 1, 1' }, why: 'Everyone reports to the CEO directly, so only the CEO has a non-zero count.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const chainy = rand() < 0.3;
    const manager = Array.from({ length: n - 1 }, (_, k) => (chainy ? Math.max(1, k + 2 - randInt(rand, 1, 2)) : randInt(rand, 1, k + 1)));
    const perm = Array.from({ length: n }, (_, k) => k + 1);
    for (let k = perm.length - 1; k > 1; k--) {
      const j = randInt(rand, 1, k);
      const t = perm[k] ?? 0;
      perm[k] = perm[j] ?? 0;
      perm[j] = t;
    }
    const label = (x: number): number => perm[x - 1] ?? x;
    const boss = new Array<number>(n + 1).fill(0);
    manager.forEach((b, k) => {
      boss[label(k + 2)] = label(b);
    });
    return { n: S(n), manager: boss.slice(2).join(', ') };
  },
});
