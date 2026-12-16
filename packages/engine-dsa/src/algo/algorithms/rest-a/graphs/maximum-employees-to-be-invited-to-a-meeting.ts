import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly favorite: number[];
}

const header = solveNote(
  'returns the largest number of employees that can sit at one round table so that everyone seated sits next to their favourite person',
  'favorite, where favorite[i] is the one colleague employee i must sit beside',
  'A plain function with arrays indexed by employee; nothing here needs a class.',
  'Functional graphs (every node has exactly one out-edge): cycle detection, "who points to whom" chains, permutation cycles.',
);

const MAX = 8;

/** The favourite graph: an arrow from each employee to their favourite. */
function seatingPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.favorite.length;
  const pick = (name: string): number | null => (typeof v[name] === 'number' && (v[name] as number) >= 0 && (v[name] as number) < n ? (v[name] as number) : null);
  const current = pick('u') ?? pick('cur') ?? pick('s') ?? pick('a') ?? pick('i');
  const queue = Array.isArray(v['queue']) ? (v['queue'] as number[]) : Array.isArray(v['seen']) ? (v['seen'] as number[]) : [];
  const label = Array.isArray(v['queue']) ? 'no one points here any more (peel next)' : 'walk so far';
  const depth = Array.isArray(v['depth']) ? (v['depth'] as number[]) : Array.isArray(v['tail']) ? (v['tail'] as number[]) : null;
  const indeg = Array.isArray(v['indeg']) ? (v['indeg'] as number[]) : null;
  const settled = indeg === null ? [] : indeg.flatMap((d, k) => (d === 0 ? [k] : []));
  const edge: [number, number] | null = current === null ? null : [current, input.favorite[current] ?? 0];
  return {
    kind: 'graph',
    n,
    edges: input.favorite.map((f, k) => ({ u: k, v: f, w: 1 })),
    directed: true,
    current,
    settled,
    frontier: queue.map((x) => S(x)),
    frontierLabel: label,
    dist: Array.from({ length: n }, (_, k) => (depth === null ? null : (depth[k] ?? null))),
    edge,
    treeEdges: [],
  };
}

export const maximumEmployeesToBeInvitedToAMeeting = problem<In, number>({
  id: 'maximum-employees-to-be-invited-to-a-meeting',
  title: 'Maximum Employees to Be Invited to a Meeting',
  source: restCredit(1114, 'Maximum Employees to Be Invited to a Meeting', [
    tufPage('maximum-employees-to-be-invited-to-a-meeting', 'Maximum Employees to Be Invited to a Meeting'),
    doocs(2127, 'Maximum Employees to Be Invited to a Meeting'),
    leetcode('maximum-employees-to-be-invited-to-a-meeting', 2127, 'Maximum Employees to Be Invited to a Meeting'),
  ]),
  family: 'graph',
  catalogueIds: ['t1114'],
  fields: [{ name: 'favorite', label: 'Favourite of each employee', hint: `2 to ${String(MAX)} whole numbers separated by commas; entry i is the employee that employee i wants to sit beside (0-based, never i itself).` }],
  limits: `2–${String(MAX)} employees. (The original allows 100,000; eight keep every arrow in the picture readable.)`,
  parse(raw): Parsed<In> {
    const f = intList(raw['favorite'], 'favorite', { min: 2, max: MAX, lo: 0, hi: MAX - 1 });
    if (!f.ok) return f;
    const n = f.input.length;
    for (const [i, x] of f.input.entries()) {
      if (x >= n) return err('favorite', `Entry ${String(i)} is ${String(x)}, but employees are numbered 0 to ${String(n - 1)}.`);
      if (x === i) return err('favorite', `Employee ${String(i)} cannot be their own favourite.`);
    }
    return { ok: true, input: { favorite: f.input } };
  },
  oracle({ favorite: f }) {
    const n = f.length;
    let best = 0;
    const seq: number[] = [];
    const used = new Array<boolean>(n).fill(false);
    const happy = (pos: number, m: number): boolean => {
      const who = seq[pos] ?? -1;
      return f[who] === seq[(pos + m - 1) % m] || f[who] === seq[(pos + 1) % m];
    };
    const grow = (): void => {
      const m = seq.length;
      if (m >= 2 && m > best && happy(0, m) && happy(m - 1, m)) best = m;
      if (m === n) return;
      for (let x = (seq[0] ?? 0) + 1; x < n; x++) {
        if (used[x] === true) continue;
        const prev = seq[m - 1] ?? -1;
        if (m >= 2 && f[prev] !== seq[m - 2] && f[prev] !== x) continue;
        used[x] = true;
        seq.push(x);
        grow();
        seq.pop();
        used[x] = false;
      }
    };
    for (let first = 0; first < n; first++) {
      seq.push(first);
      used[first] = true;
      grow();
      used[first] = false;
      seq.pop();
    }
    return best;
  },
  format: (o) => S(o),
  pic: seatingPic,
  brute: {
    name: 'Walk from every employee',
    idea: 'Follow the favourite arrows from each employee until someone repeats: that finds the loop the walk falls into and how many people led up to it. Big loops can be seated alone; each mutual pair can carry the longest chain hanging off each side. Every walk may take n steps, so this is O(n²).',
    watch: ['s', 'seen', 'cur', 'start', 'loop', 'bigCycle', 'tail', 'a', 'pairs'],
    listing: `function solve({ favorite }) {
  const n = favorite.length;
  const tail = new Array(n).fill(0);
  let bigCycle = 0;
  for (let s = 0; s < n; s++) {
    const seen = [s];
    let cur = favorite[s];
    while (!seen.includes(cur)) {
      seen.push(cur);
      cur = favorite[cur];
    }
    const start = seen.indexOf(cur);
    const loop = seen.length - start;
    if (loop > 2) {
      bigCycle = Math.max(bigCycle, loop);
    } else {
      tail[cur] = Math.max(tail[cur], start);
    }
  }
  let pairs = 0;
  for (let a = 0; a < n; a++) {
    if (favorite[favorite[a]] === a && a < favorite[a]) {
      pairs += 2 + tail[a] + tail[favorite[a]];
    }
  }
  return Math.max(bigCycle, pairs);
}`,
    notes: [
      header,
      N(2, 'Counts the employees, n.', 'Every array below has one slot per employee.', 'Reads the length of favorite.', 'Using favorite.length everywhere is the same but longer to read.', 'Sizing per-node arrays for a graph.'),
      N(3, 'Makes tail: for each member of a mutual pair, the longest chain of people leading into them.', 'A pair can be seated with a chain hanging off each side, so the longest chain into each member is what counts.', 'An array of n zeros; only pair members ever get raised.', 'A Map keyed by employee would work but arrays are simpler for 0..n-1.', 'Recording the best value per node while scanning.'),
      N(4, 'Starts the largest loop of three or more at 0.', 'A loop of 3+ people can sit around the table on its own, in loop order.', 'A running maximum.', 'Collecting every loop length and taking the max later needs a list.', 'Tracking the best cycle length.'),
      N(5, 'Starts a walk from each employee s in turn.', 'Every employee is either on a loop or on a chain leading into one; each walk reveals which.', 's runs over 0..n - 1.', 'Walking only from unvisited employees is the faster idea the optimal approach refines.', 'The outer loop of an "explore from every node" search.'),
      N(6, 'Begins the walk\'s record with s itself.', 'The walk stops when it reaches someone already on it.', 'An array of the people visited, in order.', 'A Set would make the membership test faster but loses the order needed for the chain length.', 'Recording a path while following pointers.'),
      N(7, 'Steps to s\'s favourite.', 'The walk follows the one arrow out of each employee.', 'cur is favorite[s].', 'Starting cur at s would make the loop stop at once.', 'Following a pointer in a functional graph.'),
      N(8, 'Keeps walking until the walk meets someone already on it.', 'With one arrow per person, every walk must eventually repeat; the repeat closes a loop.', 'includes scans the walk so far.', 'A visited array would be O(1) per check, at the cost of clearing it per walk.', 'Detecting a cycle by following pointers.'),
      N(9, 'Adds the current employee to the walk.', 'They have not been seen yet on this walk.', 'push appends cur.', 'Pushing after moving would record the wrong person.', 'Extending a recorded path.'),
      N(10, 'Moves on to the current employee\'s favourite.', 'The walk continues along the arrows.', 'cur becomes favorite[cur].', 'There is only one arrow to follow, so no choice is made here.', 'Following a pointer in a functional graph.'),
      N(12, 'Finds where the loop starts on the walk.', 'Everything before that position is the chain leading into the loop.', 'indexOf gives the position of the first repeated person; it equals the chain length.', 'Floyd\'s two-pointer method finds the same point without storing the walk.', 'Splitting a "rho"-shaped path into tail and cycle.'),
      N(13, 'Measures the loop\'s length.', 'Its size decides whether it is a big loop or a mutual pair.', 'The walk\'s length minus the chain before the loop.', 'Walking the loop again and counting gives the same number.', 'Cycle length from a recorded path.'),
      N(14, 'Checks whether the loop has three or more people.', 'Such a loop fills a table on its own; nobody else can join it.', 'A single comparison on loop.', 'Treating pairs as loops would ignore the chains a pair can carry.', 'Splitting the two cases of this problem.'),
      N(15, 'Keeps the largest such loop.', 'Only one big loop can be seated, so the biggest wins.', 'Math.max with bigCycle.', 'Summing big loops would be wrong: two of them cannot share a table.', 'Tracking a running maximum.'),
      N(17, 'Records the chain length into the pair member where the walk entered.', 'Everyone on that chain can sit in a line behind this pair member.', 'Raises tail[cur] to start if it is longer.', 'Recording every chain would only matter if more than the longest could sit.', 'Keeping the longest incoming chain per node.'),
      N(20, 'Starts the total for all mutual pairs at 0.', 'Different pairs, each with its chains, can all share one table side by side.', 'A running sum that starts empty.', 'Taking only the best pair would undercount: they all fit together.', 'Summing independent groups.'),
      N(21, 'Looks at each employee a as a possible pair member.', 'Every mutual pair has to be found once.', 'a runs over 0..n - 1.', 'Tracking pairs during the walks would mix two concerns.', 'Scanning nodes for a local pattern.'),
      N(22, 'Checks that a and a\'s favourite like each other, counting each pair once.', 'Only a mutual pair (a loop of 2) can carry chains on both sides.', 'favorite[favorite[a]] === a finds the pair; a < favorite[a] keeps one of the two orders.', 'Without the a < favorite[a] test each pair would be added twice.', 'Detecting 2-cycles in a functional graph.'),
      N(23, 'Adds the pair plus the longest chain into each member.', 'The two sit together; each chain extends outwards from its member.', 'Adds 2 + tail[a] + tail[favorite[a]].', 'Adding every chain into a member would seat people next to the wrong neighbour.', 'Combining a cycle with its longest tails.'),
      N(26, 'Returns the better of one big loop or all pairs with their chains.', 'A big loop needs the whole table, so the two options cannot be combined.', 'Math.max of bigCycle and pairs.', 'Adding them would seat a closed loop next to people it cannot be beside.', 'Choosing between two incompatible plans.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n walks can visit all n people, and includes scans the walk; the walk and the tail array hold up to n entries.' },
  },
  optimal: {
    name: 'Peel chains, then measure loops',
    idea: 'Count how many people point at each employee. Repeatedly remove people nobody points at (topological order), passing each chain length forward to the person they point to. What is left are exactly the loops, with the longest chain into each loop member already known; measure each loop once.',
    watch: ['i', 'indeg', 'queue', 'u', 'v', 'depth', 'len', 'cur', 'bigCycle', 'pairs'],
    listing: `function solve({ favorite }) {
  const n = favorite.length;
  const indeg = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    indeg[favorite[i]]++;
  }
  const depth = new Array(n).fill(0);
  const queue = [];
  for (let i = 0; i < n; i++) {
    if (indeg[i] === 0) queue.push(i);
  }
  while (queue.length > 0) {
    const u = queue.shift();
    const v = favorite[u];
    depth[v] = Math.max(depth[v], depth[u] + 1);
    indeg[v]--;
    if (indeg[v] === 0) queue.push(v);
  }
  let bigCycle = 0;
  let pairs = 0;
  for (let i = 0; i < n; i++) {
    if (indeg[i] === 0) continue;
    let len = 0;
    let cur = i;
    while (indeg[cur] > 0) {
      indeg[cur] = 0;
      len++;
      cur = favorite[cur];
    }
    if (len === 2) {
      pairs += 2 + depth[i] + depth[favorite[i]];
    } else {
      bigCycle = Math.max(bigCycle, len);
    }
  }
  return Math.max(bigCycle, pairs);
}`,
    notes: [
      header,
      N(2, 'Counts the employees, n.', 'Every array below has one slot per employee.', 'Reads the length of favorite.', 'Writing favorite.length each time is the same but noisier.', 'Sizing per-node arrays for a graph.'),
      N(3, 'Makes indeg: how many people point at each employee.', 'People with nobody pointing at them start chains and can be peeled first.', 'An array of n zeros, filled by the next loop.', 'Building full reverse adjacency lists is only needed for other directions of search.', 'The in-degree count of Kahn\'s topological sort.'),
      N(4, 'Visits every employee\'s arrow once.', 'Each arrow adds one to its target\'s count.', 'i runs over 0..n - 1.', 'reduce over favorite does the same in one expression.', 'Counting in-degrees.'),
      N(5, 'Adds one to the count of i\'s favourite.', 'That person has one more admirer.', 'indeg[favorite[i]] grows by one.', 'A Map counter would also work but needs default values.', 'Counting in-degrees.'),
      N(7, 'Makes depth: the longest chain of people leading into each employee.', 'A pair member can carry the longest chain behind them at the table.', 'An array of n zeros, raised as chains are peeled.', 'Recomputing chain lengths by walking backwards later needs reverse edges.', 'Longest path in a DAG via topological order.'),
      N(8, 'Makes an empty queue of people ready to peel.', 'Kahn\'s method removes people in an order where all their admirers come first.', 'A plain array used first-in first-out.', 'A stack (pop instead of shift) peels in another order with the same result.', 'The work list of a topological sort.'),
      N(9, 'Looks for people nobody points at.', 'They are the free ends of the chains.', 'i runs over 0..n - 1.', 'Filtering indices with a callback hides the steps.', 'Seeding Kahn\'s queue.'),
      N(10, 'Queues i if nobody points at i.', 'Such a person is never someone\'s favourite, so they can only sit at the end of a chain.', 'Checks indeg[i] === 0 and pushes i.', 'Queuing everyone and skipping later wastes passes.', 'Seeding Kahn\'s queue with sources.'),
      N(12, 'Keeps peeling while someone is ready.', 'When the queue empties, everyone left is on a loop.', 'Tests the queue\'s length.', 'A recursive DFS for chain lengths also works but may overflow the stack on long chains.', 'The main loop of Kahn\'s algorithm.'),
      N(13, 'Takes the next person u off the front of the queue.', 'All admirers of u have been peeled already, so depth[u] is final.', 'shift removes and returns the first element.', 'An index pointer instead of shift avoids O(n) shifts on big inputs.', 'Dequeuing in a BFS-style loop.'),
      N(14, 'Finds v, the one person u points at.', 'u\'s chain continues into v.', 'v is favorite[u].', 'There is only one arrow out of u, so no loop over neighbours is needed.', 'Following the single out-edge of a functional graph.'),
      N(15, 'Extends v\'s longest incoming chain through u if that is longer.', 'The chain ending at u, plus u, reaches v.', 'Math.max of depth[v] and depth[u] + 1.', 'Summing would count all chains, but only one can sit beside v.', 'Longest-path relaxation in topological order.'),
      N(16, 'Removes u\'s arrow from v\'s admirer count.', 'u is peeled, so it no longer blocks v.', 'indeg[v] shrinks by one.', 'Marking u as removed and recounting later is slower.', 'Removing an edge in Kahn\'s algorithm.'),
      N(17, 'Queues v once nobody unpeeled points at it.', 'v is then on a chain, not a loop, and its depth is final.', 'Checks indeg[v] === 0 and pushes v.', 'Queuing v earlier would process it before all its chains arrive.', 'Releasing a node in Kahn\'s algorithm.'),
      N(19, 'Starts the largest loop of three or more at 0.', 'A big loop fills a table on its own.', 'A running maximum.', 'Storing every loop length is unnecessary; only the largest matters.', 'Tracking the best cycle length.'),
      N(20, 'Starts the total for mutual pairs at 0.', 'All pairs, each with their chains, fit at one table together.', 'A running sum that starts empty.', 'Keeping only the best pair would undercount.', 'Summing independent groups.'),
      N(21, 'Visits each employee to find the loops left over.', 'Every employee with indeg still above 0 lies on a loop.', 'i runs over 0..n - 1.', 'Walking from the queue\'s leftovers would need another list.', 'Scanning for unvisited cycles.'),
      N(22, 'Skips people already peeled or already measured.', 'Chains were handled by the peeling; loops are zeroed once measured.', 'continue when indeg[i] is 0.', 'A separate visited array would duplicate what indeg already says.', 'Skipping visited nodes in a cycle scan.'),
      N(23, 'Starts this loop\'s length at 0.', 'It is counted while walking round the loop once.', 'A plain counter.', 'Recording the loop members in a list is only needed to print them.', 'Measuring a cycle.'),
      N(24, 'Starts the walk at i.', 'i is on a loop that has not been measured yet.', 'cur is set to i.', 'Starting at favorite[i] would measure the same loop.', 'Starting a cycle walk.'),
      N(25, 'Keeps walking until it returns to someone already zeroed.', 'Zeroing marks loop members, so the walk stops after one full lap.', 'Tests indeg[cur] > 0.', 'Comparing cur with i also stops after one lap but needs a do-while shape.', 'Walking a cycle exactly once.'),
      N(26, 'Marks the current person as measured.', 'This stops the lap and keeps the outer loop from measuring this loop again.', 'Sets indeg[cur] to 0.', 'A separate visited array would leave indeg untouched at the cost of memory.', 'Marking nodes visited in place.'),
      N(27, 'Counts one more person on the loop.', 'The loop\'s size decides which seating plan it belongs to.', 'len grows by one.', 'Counting edges instead of nodes gives the same number on a cycle.', 'Measuring a cycle.'),
      N(28, 'Steps to the next person on the loop.', 'The loop is followed along the arrows.', 'cur becomes favorite[cur].', 'There is only one arrow to follow.', 'Following a pointer in a functional graph.'),
      N(30, 'Checks whether the loop is a mutual pair.', 'A pair can carry chains on both sides; a bigger loop cannot.', 'Compares len with 2.', 'Checking favorite[favorite[i]] === i says the same thing.', 'Splitting the two cases of this problem.'),
      N(31, 'Adds the pair and the longest chain into each member.', 'The two sit together, each with their longest chain stretching outward.', 'Adds 2 + depth[i] + depth[favorite[i]].', 'Adding every chain would seat people beside someone who is not their favourite.', 'Combining a 2-cycle with its longest tails.'),
      N(33, 'Keeps the largest loop of three or more.', 'Only one big loop can be seated, and nobody else can join it.', 'Math.max with bigCycle.', 'Adding big loops together would need several tables.', 'Tracking a running maximum.'),
      N(36, 'Returns the better plan: one big loop, or all pairs with their chains.', 'The two plans cannot share a table.', 'Math.max of bigCycle and pairs.', 'Adding them would break the closed loop\'s seating.', 'Choosing between two incompatible plans.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each employee is queued and peeled at most once, and each loop is walked once; three arrays and a queue of size n are used.' },
  },
  teaching: {
    statement: 'n employees, numbered 0 to n - 1, are invited to sit around one big round table. Each employee has exactly one favourite colleague (never themselves) and will only come if they can sit right next to that colleague. Choose who to invite and how to seat them so that everyone seated is beside their favourite. Return the largest number of employees that can be seated.',
    inputFormat: 'favorite: n whole numbers (2 to 8 here); favorite[i] is the favourite of employee i.',
    outputFormat: 'One number: the most employees that can be seated.',
    intuition: 'Draw an arrow from each person to their favourite. Every person has one arrow out, so the picture is loops with chains hanging into them. A loop of 3+ can sit in loop order but takes the whole table. A mutual pair is different: each member\'s neighbour on one side is the partner, so the other side is free for a chain of admirers. All pairs with their longest chains can sit together.',
    bruteForce: 'Walk the arrows from every person to find their loop and chain length: O(n²). (Trying every subset and seating order is far worse.)',
    optimal: 'Kahn-style peeling of people nobody points at computes the longest chain into each loop member; then measure each loop once: O(n).',
    edgeCases: ['Everyone forms one loop → the answer is n.', 'Two people who like each other → the answer is 2.', 'Several mutual pairs → they all fit together, each with its chains.', 'A big loop and a pair-with-chains → the answer is the larger of the two plans, never the sum.', 'n up to 100,000 in the original: quadratic walking is too slow.'],
    mistakes: ['Adding a big loop and the pairs together.', 'Taking only the best mutual pair instead of the sum of all pairs.', 'Adding every chain into a pair member instead of only the longest one.', 'Counting each mutual pair twice.'],
    hints: ['Draw an arrow from each person to their favourite. What shapes can the picture have?', 'In a loop of two, who sits on the far side of each member?'],
    interview: 'Name the structure (a functional graph: cycles with in-trees). Separate the two cases clearly, then explain topological peeling for longest chains. Mention it is O(n) time and memory.',
  },
  examples: [
    { name: 'One big loop wins', raw: { favorite: '1, 2, 3, 0, 0' }, why: 'Employees 0→1→2→3→0 form a loop of four; employee 4 cannot join it. The answer is 4.' },
    { name: 'Pair with chains', raw: { favorite: '1, 0, 0, 2, 1, 6, 7, 5' }, why: 'The pair 0↔1 carries the chains 3→2→0 and 4→1, seating 5, which beats the loop 5→6→7 of three.' },
    { name: 'Two people', raw: { favorite: '1, 0' }, why: 'The smallest input: one mutual pair, so 2.' },
    { name: 'Two pairs share the table', raw: { favorite: '1, 0, 3, 2, 3' }, why: 'Pairs 0↔1 and 2↔3 sit side by side, and 4 joins beside 3: 5 in all.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX);
    const favorite = Array.from({ length: n }, (_, i) => {
      const x = randInt(rand, 0, n - 2);
      return x >= i ? x + 1 : x;
    });
    if (rand() < 0.3 && n >= 2) {
      favorite[0] = 1;
      favorite[1] = 0;
    }
    return { favorite: favorite.join(', ') };
  },
});
