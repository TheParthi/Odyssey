import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

type App = [number, number, number];

interface In {
  readonly qualifications: number[];
  readonly applications: App[];
}

const header = solveNote(
  'returns the cheapest total cost of supervision links that make every employee but one report to exactly one higher-qualified supervisor, or -1 if no such hierarchy exists',
  'qualifications and applications',
  'A plain function is enough; each employee\'s choice is made independently.',
  'Building a reporting tree, a dependency tree or a routing tree from offered links with costs.',
);

const INT = /^\d+$/;

function lines(raw: string | undefined): string[] {
  return (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
}

export const hierarchy = problem<In, number>({
  id: 'hierarchy',
  title: 'Hierarchy',
  source: restCredit(1145, 'Hierarchy', [
    page('TakeUForward practice page: "Hierarchy"', 'https://takeuforward.org/practice/dsa/hierarchy'),
    page('Codeforces 17B (a similar task)', 'https://codeforces.com/problemset/problem/17/B', 'related'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1145'],
  fields: [
    { name: 'qualifications', label: 'Qualifications', hint: 'One whole number from 0 to 1000000 per employee, separated by commas. Employees are numbered from 0. 1 to 8 employees.' },
    { name: 'applications', label: 'Applications', hint: 'One per line as "supervisor employee cost": two employee numbers and a cost from 0 to 1000000. The supervisor must be more qualified. 0 to 10 lines (may be empty).', multiline: true },
  ],
  limits: '1–8 employees with qualifications 0 to 10⁶; 0–10 applications with costs 0 to 10⁶. (The original allows 1000 employees and 10⁴ applications; a small staff keeps every choice visible.)',
  parse(raw): Parsed<In> {
    const q = intList(raw['qualifications'], 'qualifications', { min: 1, max: 8, lo: 0, hi: 1000000 });
    if (!q.ok) return q;
    const n = q.input.length;
    const ls = lines(raw['applications']);
    if (ls.length > 10) return err('applications', `${S(ls.length)} applications is over the limit of 10.`);
    const apps: App[] = [];
    for (const [k, l] of ls.entries()) {
      const parts = l.split(/[\s,]+/);
      if (parts.length !== 3 || !parts.every((p) => INT.test(p))) return err('applications', `Line ${S(k + 1)} ("${l}") should be "supervisor employee cost", three whole numbers.`);
      const [u, v, c] = parts.map(Number) as [number, number, number];
      if (u >= n || v >= n) return err('applications', `Line ${S(k + 1)}: employees are numbered 0 to ${S(n - 1)}.`);
      if ((q.input[u] ?? 0) <= (q.input[v] ?? 0)) return err('applications', `Line ${S(k + 1)}: employee ${S(u)} must be strictly more qualified than employee ${S(v)}.`);
      if (c > 1000000) return err('applications', `Line ${S(k + 1)}: cost ${S(c)} is over 1000000.`);
      apps.push([u, v, c]);
    }
    return { ok: true, input: { qualifications: q.input, applications: apps } };
  },
  oracle({ qualifications, applications }) {
    const n = qualifications.length;
    const top = Math.max(...qualifications);
    if (qualifications.filter((x) => x === top).length > 1) return -1;
    let best = -1;
    for (let s = 0; s < 1 << applications.length; s++) {
      const bosses = new Array<number>(n).fill(0);
      let cost = 0;
      applications.forEach(([, w, c], k) => {
        if ((s >> k) & 1) {
          bosses[w] = (bosses[w] ?? 0) + 1;
          cost += c;
        }
      });
      const ok = qualifications.every((x, e) => (x === top ? bosses[e] === 0 : bosses[e] === 1));
      if (ok && (best === -1 || cost < best)) best = cost;
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['v'] === 'number' && v['v'] < input.qualifications.length) marks['v'] = v['v'];
    if (typeof v['worker'] === 'number') marks['worker'] = v['worker'];
    if (Array.isArray(v['best'])) return arrayViz(v['best'] as number[], { marks, highlight: Object.values(marks) });
    return arrayViz(input.qualifications, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'For each employee, scan every application',
    idea: 'Exactly the most qualified employee stays without a supervisor. Every other employee needs one incoming link, and links only go downhill in qualification, so no cycle can form: each employee may simply take its cheapest offer. Here each employee finds that offer by scanning the whole list.',
    watch: ['top', 'roots', 'total', 'v', 'cheapest', 'worker', 'cost'],
    listing: `function solve({ qualifications, applications }) {
  const n = qualifications.length;
  const top = Math.max(...qualifications);
  let roots = 0;
  let total = 0;
  for (let v = 0; v < n; v++) {
    if (qualifications[v] === top) {
      roots++;
      continue;
    }
    let cheapest = -1;
    for (const [boss, worker, cost] of applications) {
      if (worker === v && (cheapest === -1 || cost < cheapest)) {
        cheapest = cost;
      }
    }
    if (cheapest === -1) {
      return -1;
    }
    total += cheapest;
  }
  if (roots > 1) {
    return -1;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Stores the number of employees as n.', 'Every employee is visited once by the loop below.', 'qualifications.length counts them.', 'Reading the length in the loop header works too.', 'Sizing a per-item loop.'),
      N(3, 'Finds top, the highest qualification.', 'Only an employee with the top qualification can have nobody above them.', 'Math.max over the spread list.', 'A manual loop finds the same maximum.', 'Identifying the possible root of a tree.'),
      N(4, 'Starts roots at 0: employees with no possible supervisor.', 'More than one such employee means no single root exists.', 'Counted as the loop meets top-qualified employees.', 'Counting with filter before the loop works too.', 'Checking a tree has exactly one root.'),
      N(5, 'Starts the total cost at 0.', 'The chosen links\' costs are added one by one.', 'total is the answer being built.', 'Summing a list of choices at the end gives the same number.', 'Accumulating a cost.'),
      N(6, 'Visits every employee v.', 'Each one is either the root or needs one supervisor.', 'v runs over 0 to n - 1.', 'Iterating over applications first is the faster version.', 'The outer loop of a per-item choice.'),
      N(7, 'Checks whether v has the top qualification.', 'Nobody is more qualified, so v cannot have a supervisor and must be a root.', 'Compares with top.', 'Comparing with >= is the same here, since nobody exceeds top.', 'Spotting root candidates.'),
      N(8, 'Counts v as a root.', 'Two roots would split the company into separate trees.', 'roots grows by one.', 'Stopping immediately at the second root is a small speed-up.', 'Counting root candidates.'),
      N(9, 'Skips to the next employee.', 'A root needs no supervisor, so there is nothing to look for.', 'continue jumps to the next pass of the loop.', 'An else block around the rest does the same.', 'Skipping the rest of a loop body for a special item.'),
      N(11, 'Sets cheapest to -1: no offer found yet.', 'Costs can be 0, so 0 cannot mean "none".', '-1 is below every real cost, so it stands out.', 'null or Infinity work too, but -1 matches the problem\'s "impossible" answer.', 'A "none yet" value for a running minimum.'),
      N(12, 'Looks at every application.', 'Any of them might be an offer to supervise v.', 'Each line is split into boss, worker and cost.', 'Grouping offers by worker first avoids rescanning; that is the optimal version.', 'A linear scan for matching records.'),
      N(13, 'Checks that this offer is for v and is the cheapest so far.', 'Only offers to supervise v count, and only a lower cost improves.', 'worker must equal v; then cost is compared with cheapest.', 'Checking the boss\'s qualification is not needed: the input guarantees it.', 'Filtered running minimum.'),
      N(14, 'Records this offer\'s cost as the cheapest for v.', 'It is the lowest cost to give v a supervisor seen so far.', 'Assigns the cost.', 'Storing the boss too would let the tree be printed.', 'Updating a running minimum.'),
      N(17, 'Checks whether v got no offer at all.', 'A non-root employee without a supervisor makes the hierarchy impossible.', 'cheapest is still -1 only if no application named v.', 'Nothing simpler detects the missing link.', 'Early failure when a required choice is missing.'),
      N(18, 'Returns -1: no valid hierarchy exists.', 'v can never be given a supervisor.', 'Ends the whole function at once.', 'Setting a flag and finishing the loop also works but wastes time.', 'Failing fast once an answer is certain.'),
      N(20, 'Adds v\'s cheapest supervision cost to the total.', 'Choosing the cheapest link for each employee independently is safe because links go downhill and cannot form a cycle.', 'total grows by cheapest.', 'A minimum spanning tree algorithm for directed graphs would also work but is not needed.', 'Summing independent best choices.'),
      N(22, 'Checks whether more than one employee had the top qualification.', 'Two employees nobody can supervise means two separate trees, never one hierarchy.', 'roots > 1 is the failing case.', 'Checking this before the loop saves the scans.', 'Validating the single-root rule.'),
      N(23, 'Returns -1 for a tie at the top.', 'No valid hierarchy has two roots.', 'Ends the function with the impossible answer.', 'Nothing else could fix a tie.', 'Reporting an impossible structure.'),
      N(25, 'Returns the total cost of the cheapest hierarchy.', 'Every non-root employee has its cheapest supervisor and there is one root.', 'total is the sum of the chosen costs.', 'Returning the chosen links would answer a different question.', 'The end of a greedy sum.'),
    ],
    complexity: { time: 'O(n · m)', space: 'O(1)', reason: 'Each of the n employees scans all m applications; only a few counters are stored.' },
  },
  optimal: {
    name: 'One pass: cheapest offer per employee',
    idea: 'Walk the applications once, keeping for every employee the cheapest offer to supervise them. Then the root is the unique top-qualified employee, and every other employee pays its cheapest offer; a missing offer or a tie at the top means -1.',
    watch: ['best', 'top', 'roots', 'total', 'v', 'worker', 'cost'],
    listing: `function solve({ qualifications, applications }) {
  const n = qualifications.length;
  const best = new Array(n).fill(-1);
  for (const [boss, worker, cost] of applications) {
    if (best[worker] === -1 || cost < best[worker]) {
      best[worker] = cost;
    }
  }
  const top = Math.max(...qualifications);
  let roots = 0;
  let total = 0;
  for (let v = 0; v < n; v++) {
    if (qualifications[v] === top) {
      roots++;
    } else if (best[v] === -1) {
      return -1;
    } else {
      total += best[v];
    }
  }
  if (roots > 1) {
    return -1;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Stores the number of employees as n.', 'The table below has one slot per employee.', 'qualifications.length counts them.', 'Reading the length twice works too.', 'Sizing a per-item table.'),
      N(3, 'Creates best, the cheapest offer per employee, all -1.', 'One pass can then fill every employee\'s cheapest offer at once.', '-1 means "no offer yet"; real costs are 0 or more.', 'A Map from employee to cost also works but an array is simpler for 0..n-1.', 'Grouping records by key with a running minimum.'),
      N(4, 'Takes every application once.', 'Each one is an offer to supervise one employee.', 'Destructures boss, worker and cost.', 'Sorting applications by cost and taking the first per worker is slower.', 'A single pass over records.'),
      N(5, 'Checks whether this offer is the first or cheapest for its worker.', 'Only the cheapest offer per employee is ever used.', 'Tests the "none yet" value, then compares costs.', 'Math.min cannot be used directly because -1 means "none".', 'Running minimum with a sentinel.'),
      N(6, 'Stores this cost as the worker\'s cheapest offer.', 'It beats every earlier offer to supervise this worker.', 'Assigns into best[worker].', 'Storing the boss too would let the tree be drawn.', 'Updating a per-key minimum.'),
      N(9, 'Finds top, the highest qualification.', 'Only a top-qualified employee may be without a supervisor.', 'Math.max over the spread list.', 'Tracking the maximum during the first pass would mix two jobs.', 'Identifying the root of the tree.'),
      N(10, 'Starts roots at 0.', 'A second top-qualified employee would make the task impossible.', 'Counted in the loop below.', 'Counting with filter works too.', 'Checking for a single root.'),
      N(11, 'Starts the total cost at 0.', 'Each non-root employee\'s cheapest offer is added.', 'total is the answer being built.', 'Summing best with reduce would need the root and -1 excluded.', 'Accumulating a cost.'),
      N(12, 'Visits every employee v.', 'Each is either the root, impossible to place, or pays its cheapest offer.', 'v runs from 0 to n - 1.', 'Nothing simpler visits them all.', 'A per-item decision loop.'),
      N(13, 'Checks whether v has the top qualification.', 'Such an employee cannot have a supervisor and is a root.', 'Compares with top.', 'Comparing best[v] with -1 first would wrongly fail the root.', 'Spotting root candidates.'),
      N(14, 'Counts v as a root.', 'More than one root is checked after the loop.', 'roots grows by one.', 'Returning -1 at the second root is a small speed-up.', 'Counting root candidates.'),
      N(15, 'Checks whether a non-root v has no offer.', 'Without an offer v cannot be placed under anyone.', 'best[v] is still -1 only when no application named v.', 'Nothing simpler detects it.', 'Detecting a missing required link.'),
      N(16, 'Returns -1: v can never get a supervisor.', 'The hierarchy is impossible.', 'Ends the function at once.', 'Finishing the loop first gives the same answer more slowly.', 'Failing fast once an answer is certain.'),
      N(18, 'Adds v\'s cheapest offer to the total.', 'Links only go from more to less qualified, so independent cheapest choices can never form a cycle.', 'total grows by best[v].', 'A general directed minimum spanning tree algorithm is not needed here.', 'Summing independent best choices.'),
      N(21, 'Checks whether more than one employee had the top qualification.', 'Two roots mean two separate trees.', 'roots > 1 is the failing case.', 'Checking before the loop works equally well.', 'Validating the single-root rule.'),
      N(22, 'Returns -1 for a tie at the top.', 'No single hierarchy can include both top employees.', 'Ends the function with the impossible answer.', 'Nothing could fix a tie.', 'Reporting an impossible structure.'),
      N(24, 'Returns the total cost.', 'Every non-root has its cheapest supervisor and there is exactly one root.', 'total is the sum of chosen costs.', 'Returning the links would answer a different question.', 'The end of a greedy sum.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n)', reason: 'One pass over the m applications and one over the n employees; the best table holds n entries.' },
  },
  teaching: {
    statement: 'A company has employees numbered from 0, each with a qualification score. Some applications are offered: "a can supervise b for cost c", always with a strictly more qualified than b. Build a hierarchy where exactly one employee has no supervisor and every other employee has exactly one supervisor, using only offered links. Return the smallest possible total cost, or -1 if no such hierarchy exists.',
    inputFormat: 'qualifications: one score per employee. applications: lines "supervisor employee cost"; the list may be empty.',
    outputFormat: 'One whole number: the minimum total cost, or -1.',
    intuition: 'A link always points from higher to lower qualification, so following supervisors upward always climbs and can never loop. That means any choice of one supervisor per non-root forms a tree, and the choices do not affect each other: each employee simply takes its cheapest offer.',
    bruteForce: 'For each employee, scan all applications for its cheapest offer: O(n · m) time, O(1) memory.',
    optimal: 'One pass over the applications fills the cheapest offer per employee, then one pass over employees adds them up: O(n + m) time, O(n) memory.',
    edgeCases: ['A single employee and no applications: the answer is 0.', 'No applications but several employees: -1.', 'Two employees share the highest qualification: -1.', 'An employee below the top with no offer: -1.', 'Costs of 0 are real offers, so 0 cannot mean "none".'],
    mistakes: ['Using 0 as the "no offer" value when costs can be 0.', 'Forgetting the tie at the top, which gives a positive answer for an impossible case.', 'Reaching for a general directed MST algorithm when the downhill rule makes it unnecessary.'],
    hints: ['Can following supervisor links ever lead back to the same employee?', 'If cycles are impossible, does one employee\'s choice of supervisor limit anyone else\'s?'],
    interview: 'Point out that the qualification rule makes the graph acyclic, so the general minimum arborescence problem collapses to "cheapest incoming edge per node". Then cover the two impossible cases: a tie at the top and a node with no incoming edge.',
  },
  examples: [
    { name: 'Several offers per employee', raw: { qualifications: '9, 5, 5, 2', applications: '0 1 4\n0 2 7\n1 3 3\n0 3 6\n2 3 1\n0 1 2' }, why: 'Employees 1, 2 and 3 take their cheapest offers (2, 7 and 1), total 10.' },
    { name: 'Tie at the top', raw: { qualifications: '7, 7, 3', applications: '0 2 5\n1 2 1' }, why: 'Employees 0 and 1 can never be supervised, so two roots: -1.' },
    { name: 'An employee without offers', raw: { qualifications: '4, 2, 1', applications: '0 1 3' }, why: 'Employee 2 has no supervisor offer: -1.' },
    { name: 'One employee', raw: { qualifications: '5', applications: '' }, why: 'The smallest input: the only employee is the root and nothing is paid, so 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const qhi = rand() < 0.3 ? 3 : rand() < 0.9 ? 20 : 1000000;
    const q = Array.from({ length: n }, () => randInt(rand, 0, qhi));
    const pairs: Array<[number, number]> = [];
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if ((q[a] ?? 0) > (q[b] ?? 0)) pairs.push([a, b]);
    const m = pairs.length === 0 ? 0 : randInt(rand, 0, Math.min(10, pairs.length + 3));
    const out: string[] = [];
    for (let k = 0; k < m; k++) {
      const [a, b] = pairs[randInt(rand, 0, pairs.length - 1)] as [number, number];
      out.push(`${S(a)} ${S(b)} ${S(randInt(rand, 0, rand() < 0.9 ? 20 : 1000000))}`);
    }
    return { qualifications: q.join(', '), applications: out.join('\n') };
  },
});
