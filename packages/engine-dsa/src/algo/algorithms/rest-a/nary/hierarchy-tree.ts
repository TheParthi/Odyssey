import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly p: number[];
}

const header = solveNote(
  'returns the fewest groups the employees can be split into so that nobody shares a group with any of their superiors',
  'n, the number of employees, and p, where p[i - 1] is the direct boss of employee i or -1',
  'Boss links already form a forest, so the answer is read straight from the depth of its trees.',
  'Org charts, file systems and any parent-pointer forest where a level-by-level measure is needed.',
);

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

/** The forest drawn as boss → employee edges; the current employee is marked, the current level is the frontier. */
function picture(v: Vars, input: In): Viz {
  const edges = input.p.flatMap((b, k) => (b === -1 ? [] : [{ u: b, v: k + 1, w: 1 }]));
  const cur = [v['at'], v['boss'], v['i']].find((x) => typeof x === 'number' && x >= 1 && x <= input.n);
  const level = nums(v['level']);
  return {
    kind: 'graph',
    n: input.n + 1,
    edges,
    directed: true,
    current: typeof cur === 'number' ? cur : null,
    settled: [],
    frontier: level.map((x) => S(x)),
    frontierLabel: 'employees on the level being processed (node 0 is unused)',
    dist: Array.from({ length: input.n + 1 }, (): number | null => null),
    edge: null,
    treeEdges: [],
  };
}

export const hierarchyTree = problem<In, number>({
  id: 'hierarchy-tree',
  title: 'Hierarchy Tree',
  source: restCredit(1267, 'Hierarchy Tree', [tufPage('hierarchy-tree', 'Hierarchy Tree')]),
  family: 'tree',
  catalogueIds: ['t1267'],
  fields: [
    { name: 'n', label: 'Employees n', hint: 'A whole number from 1 to 10.' },
    { name: 'p', label: 'Bosses p', hint: 'n numbers: the k-th is the direct boss of employee k (1 to n), or -1 for an employee with no boss. No employee may be their own superior.' },
  ],
  limits: '1 ≤ n ≤ 10, each boss is -1 or an employee 1..n, and the boss links contain no cycle. (The original allows n up to 2000; ten keeps every chain visible.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 10);
    if (!n.ok) return n;
    const p = intList(raw['p'], 'p', { min: 1, max: 10, lo: -1, hi: n.input });
    if (!p.ok) return p;
    if (p.input.length !== n.input) return err('p', `p has ${S(p.input.length)} numbers; it needs exactly n = ${S(n.input)}, one boss per employee.`);
    for (const [k, b] of p.input.entries()) {
      if (b === 0) return err('p', `Employee ${S(k + 1)} has boss 0; bosses are numbered 1 to n, or -1 for none.`);
      if (b === k + 1) return err('p', `Employee ${S(k + 1)} is listed as their own boss.`);
    }
    for (let k = 1; k <= n.input; k++) {
      let at = k;
      for (let steps = 0; steps <= n.input; steps++) {
        const b = p.input[at - 1] ?? -1;
        if (b === -1) break;
        at = b;
        if (steps === n.input) return err('p', `The boss links starting at employee ${S(k)} go round in a circle; each chain must end at someone with boss -1.`);
      }
    }
    return { ok: true, input: { n: n.input, p: p.input } };
  },
  oracle({ n, p }) {
    const alive: boolean[] = Array.from({ length: n + 1 }, (_, k): boolean => k >= 1);
    let left = n;
    let rounds = 0;
    while (left > 0) {
      const isBoss: boolean[] = Array.from({ length: n + 1 }, (): boolean => false);
      for (let k = 1; k <= n; k++) {
        const b = p[k - 1] ?? -1;
        if (alive[k] === true && b !== -1) isBoss[b] = true;
      }
      const leaves: number[] = [];
      for (let k = 1; k <= n; k++) if (alive[k] === true && isBoss[k] !== true) leaves.push(k);
      for (const k of leaves) alive[k] = false;
      left -= leaves.length;
      rounds++;
    }
    return rounds;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Climb from every employee to the top',
    idea: 'A group can hold at most one person from any boss-to-subordinate chain, so the answer is the longest chain. From each employee, follow boss links upward until reaching someone with no boss, counting the people passed; the largest count is the answer. Chains are walked again and again, so it is quadratic.',
    watch: ['best', 'i', 'chain', 'at'],
    listing: `function solve({ n, p }) {
  let best = 0;
  for (let i = 1; i <= n; i++) {
    let chain = 1;
    let at = i;
    while (p[at - 1] !== -1) {
      at = p[at - 1];
      chain++;
    }
    if (chain > best) {
      best = chain;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the longest chain found so far at zero.', 'Any real chain has at least one person, so the first one seen replaces it.', 'best is updated after each employee\'s climb.', 'Starting at 1 also works because n is at least 1.', 'Tracking a running maximum.'),
      N(3, 'Takes each employee in turn as the bottom of a chain.', 'The longest chain ends at some employee, so trying every one finds it.', 'i runs from 1 to n, matching the employee numbers.', 'Only employees who boss nobody need trying, but finding them costs a pass of its own.', 'Trying every starting point when the best one is unknown.'),
      N(4, 'Counts the current employee as the first person in the chain.', 'Even an employee with no boss forms a chain of length 1.', 'chain grows by one for every boss passed on the way up.', 'Counting edges instead would need a + 1 at the end.', 'Measuring depth in people, not in links.'),
      N(5, 'Stands on the current employee before climbing.', 'The climb moves this marker upward one boss at a time.', 'at holds an employee number from 1 to n.', 'Reusing i would break the outer loop\'s counting.', 'A separate cursor for an inner walk.'),
      N(6, 'Keeps climbing while the person at the cursor has a boss.', 'The chain ends at a top-level employee, whose boss is -1.', 'p[at - 1] is the boss of employee at, because p is stored from index 0.', 'The input has no cycles, so the climb always stops within n steps.', 'Following parent pointers to a root.'),
      N(7, 'Moves the cursor up to the boss.', 'The boss is the next person in the same chain.', 'at becomes p[at - 1], an employee number again.', 'Storing the whole path is unnecessary; only its length matters.', 'One step up a parent-pointer chain.'),
      N(8, 'Counts the boss as one more person in the chain.', 'Each boss passed lengthens the chain by one.', 'chain++ adds 1 to the count of people.', 'Counting after the move keeps chain equal to the people seen so far.', 'Counting the length of a walk.'),
      N(10, 'Checks whether this chain beats the longest one so far.', 'Only the longest chain decides how many groups are needed.', 'chain and best are both counts of people.', 'Math.max would do the same in one line without a visible check.', 'Keeping the best of several candidates.'),
      N(11, 'Records the new longest chain.', 'This chain needs more groups than any seen before.', 'best takes the value of chain.', 'Keeping the employee too is possible but not asked for.', 'Updating a running maximum.'),
      N(14, 'Returns the longest chain, which is the number of groups needed.', 'People in one chain must all be in different groups, and that many groups is always enough.', 'best is at least 1 because n is at least 1.', 'Returning n would be correct only when everyone is in one chain.', 'Reading the answer off a maximum.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(1)', reason: 'Each of the n climbs can pass up to n bosses, and only a few counters are kept.' },
  },
  optimal: {
    name: 'Walk the forest level by level from the top',
    idea: 'Turn the boss links around into lists of direct reports. Start with every top-level employee as level one, then repeatedly replace the current level by everyone who reports to it. The number of non-empty levels is the depth of the deepest tree, which is the answer, and each employee is handled once.',
    watch: ['kids', 'level', 'i', 'groups', 'next', 'boss'],
    listing: `function solve({ n, p }) {
  const kids = Array.from({ length: n + 1 }, () => []);
  let level = [];
  for (let i = 1; i <= n; i++) {
    if (p[i - 1] === -1) {
      level.push(i);
    } else {
      kids[p[i - 1]].push(i);
    }
  }
  let groups = 0;
  let next = [];
  while (level.length > 0) {
    groups++;
    next = [];
    for (const boss of level) {
      next.push(...kids[boss]);
    }
    level = next;
  }
  return groups;
}`,
    notes: [
      header,
      N(2, 'Makes an empty list of direct reports for every employee.', 'The input points upward; a level-by-level walk needs to point downward.', 'Index k holds the reports of employee k; index 0 stays unused.', 'A Map from boss to reports would work too, with more code.', 'Turning parent pointers into child lists.'),
      N(3, 'Starts the first level empty; it will hold the top-level employees.', 'People with no boss are the top of each tree, so level one is exactly them.', 'level is filled by the next loop.', 'Every tree is walked together, so the deepest one decides the count.', 'Seeding a breadth-first walk with several starting points.'),
      N(4, 'Goes through every employee once.', 'Each employee is either top-level or someone\'s report.', 'i runs from 1 to n, the employee numbers.', 'One pass is enough to build all report lists.', 'A single pass to build an adjacency list.'),
      N(5, 'Checks whether this employee has no boss.', 'Top-level employees start the walk; everyone else is reached from a boss.', 'p[i - 1] is employee i\'s boss because p starts at index 0.', 'Checking for -1 first keeps the else branch free of bad indexes.', 'Spotting the roots of a forest.'),
      N(6, 'Puts the top-level employee on the first level.', 'They need the first group, as nobody is above them.', 'level.push adds the employee number.', 'Order within a level does not change the count.', 'Collecting roots.'),
      N(8, 'Adds the employee to their boss\'s list of reports.', 'The walk will reach this employee from that boss, one level lower.', 'kids[p[i - 1]] is the boss\'s list; push appends i.', 'Each employee lands in exactly one list, so the lists hold n entries in all.', 'Building child lists from parent pointers.'),
      N(11, 'Starts the count of levels, and so of groups, at zero.', 'Each non-empty level will need one more group.', 'groups grows once per pass of the coming loop.', 'Putting each level in its own group is always allowed: nobody in a level is above anyone else in it.', 'Counting the passes of a breadth-first walk.'),
      N(12, 'Declares the list that will collect the following level.', 'It is filled anew on every pass of the loop below.', 'next starts empty and is reset at the top of each pass.', 'Declaring it here keeps it visible in the variables panel throughout.', 'A buffer for the next layer of a breadth-first walk.'),
      N(13, 'Repeats while there is still a level of employees to process.', 'The walk ends when the previous level had no reports at all.', 'level.length > 0 means at least one employee is on this level.', 'A recursive depth function would give the same number with a call stack.', 'Breadth-first walking until the frontier is empty.'),
      N(14, 'Counts this level as one more group.', 'Everyone on this level shares a group, and it differs from every level above.', 'groups++ adds 1 per level.', 'Counting before expanding keeps the count right even for the last level.', 'One group per depth.'),
      N(15, 'Empties the collector for the following level.', 'Reports gathered in an earlier pass must not leak into this one.', 'next = [] gives a fresh list each pass.', 'Clearing the old array in place would also clear level, which points to it.', 'Starting a new layer.'),
      N(16, 'Takes each employee on the current level.', 'Their direct reports form the next level down.', 'boss is an employee number from the level list.', 'The order of bosses does not change which people are on the next level.', 'Expanding a frontier.'),
      N(17, 'Adds all of this boss\'s direct reports to the next level.', 'Those reports sit exactly one level below the boss.', 'The spread puts every entry of kids[boss] into next.', 'Pushing one at a time in a loop does the same with more steps.', 'Moving one level down a tree.'),
      N(19, 'Moves down: the collected reports become the current level.', 'The next pass processes the level just below.', 'level now refers to the list built in this pass.', 'Copying the array is unnecessary because next is replaced, not changed, next pass.', 'Advancing a breadth-first frontier.'),
      N(21, 'Returns the number of levels, which is the fewest groups.', 'The deepest chain needs one group per person, and one group per level is always enough.', 'groups is at least 1 because some employee has no boss.', 'Returning the deepest tree\'s depth is the same number seen as a path length.', 'Answering with the height of a forest.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every employee enters one report list and one level once, and the lists hold n entries in all.' },
  },
  teaching: {
    statement: 'A company has n employees, numbered 1 to n. Each employee has at most one direct boss, given as p (the k-th number is employee k\'s boss, or -1 if they have none); the links never form a circle. A superior of an employee is their boss, their boss\'s boss, and so on up. Split all employees into groups so that no group contains an employee together with any of their superiors. Find the fewest groups needed.',
    inputFormat: 'n: the number of employees, 1 to 10. p: n numbers; the k-th is the boss of employee k (1 to n) or -1 for no boss.',
    outputFormat: 'One whole number: the fewest groups.',
    intuition: 'Along one boss-to-subordinate chain everyone is a superior of everyone below, so a chain of length L needs L different groups. Conversely, putting everyone at depth d in group d works, because two people at the same depth are never superior to one another. So the answer is the length of the longest chain.',
    bruteForce: 'From each employee, climb boss links to the top and count the people passed. The largest count is the answer. Up to n climbs of up to n steps: O(n^2).',
    optimal: 'Build lists of direct reports, start from all employees with no boss, and move down one level at a time. The number of levels is the answer, found in O(n).',
    edgeCases: ['n = 1: one employee with no boss needs one group.', 'Nobody has a boss: everyone can share a single group.', 'One long chain: every employee needs a group of their own, so the answer is n.', 'Several separate trees: the deepest one decides the answer.'],
    mistakes: ['Answering 2 because a boss and a direct report only need to be apart: the rule covers every superior, not just the direct boss.', 'Starting the walk only from employee 1, which misses the other trees of the forest.', 'Reading p[k] as the boss of employee k when the list starts at index 0 (it is p[k - 1]).'],
    hints: ['Who must be in different groups along one chain of bosses?', 'Is giving each depth its own group ever wrong?', 'Can you find the depth of every employee without climbing from each one?'],
    interview: 'State the reduction first: fewest groups equals the height of the forest. Then mention both ways to measure it, climbing parent pointers (with memoisation it becomes linear) or a multi-source breadth-first walk from the roots, and call out the forest, not tree, shape.',
  },
  examples: [
    { name: 'Two trees of different depth', raw: { n: '8', p: '-1 1 1 2 -1 5 4 3' }, why: 'Chain 1 → 2 → 4 → 7 has four people; the tree under 5 has depth 2. Four groups are needed.' },
    { name: 'One employee', raw: { n: '1', p: '-1' }, why: 'The smallest case from the limits: one group.' },
    { name: 'Nobody has a boss', raw: { n: '4', p: '-1 -1 -1 -1' }, why: 'Everyone is top-level, so one group holds them all and no climb takes a step.' },
    { name: 'One long chain', raw: { n: '6', p: '2 3 4 5 6 -1' }, why: 'Employee 6 is at the top and 1 at the bottom: six people in one chain need six groups.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? randInt(rand, 1, 4) : randInt(rand, 5, 10);
    const order = Array.from({ length: n }, (_, k): number => k + 1);
    for (let k = n - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const t = order[k] ?? 1;
      order[k] = order[j] ?? 1;
      order[j] = t;
    }
    const p: number[] = Array.from({ length: n }, (): number => -1);
    order.forEach((emp, k) => {
      if (k > 0 && rand() < 0.8) p[emp - 1] = order[randInt(rand, Math.max(0, k - 3), k - 1)] ?? -1;
    });
    return { n: S(n), p: p.map((x) => S(x)).join(' ') };
  },
});
