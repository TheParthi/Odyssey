import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, leetcode, doocs, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly m: number;
  readonly group: number[];
  readonly beforeItems: number[][];
}

const MAX_N = 8;

const header = solveNote(
  'returns the lexicographically smallest order of the items that keeps every group together and every prerequisite earlier, or an empty list if none exists',
  'n (items 0 to n - 1), m (groups 0 to m - 1), group (each item\'s group, -1 for none) and beforeItems (each item\'s prerequisites)',
  'A plain function over arrays; groups and items are just numbers, so no classes are needed.',
  'Scheduling tasks that belong to teams: each team\'s tasks must run back to back, and some tasks must wait for others.',
);

const numOr = (x: unknown): number | null => (typeof x === 'number' ? x : null);

export const sortItemsByGroupsRespectingDependencies = problem<In, number[]>({
  id: 'sort-items-by-groups-respecting-dependencies',
  title: 'Sort Items by Groups Respecting Dependencies',
  source: restCredit(1283, 'Sort Items by Groups Respecting Dependencies', [
    tufPage('sort-items-by-groups-respecting-dependencies', 'Sort Items by Groups Respecting Dependencies'),
    doocs(1203, 'Sort Items by Groups Respecting Dependencies'),
    leetcode('sort-items-by-groups-respecting-dependencies', 1203, 'Sort Items by Groups Respecting Dependencies'),
  ]),
  family: 'graph',
  catalogueIds: ['t1283'],
  fields: [
    { name: 'n', label: 'Items n', hint: `A whole number from 1 to ${S(MAX_N)}. Items are numbered 0 to n - 1.` },
    { name: 'm', label: 'Groups m', hint: 'A whole number from 1 to n. Groups are numbered 0 to m - 1.' },
    { name: 'group', label: 'Group of each item', hint: 'n whole numbers, each from -1 to m - 1; -1 means the item belongs to no group.' },
    { name: 'beforeItems', label: 'Prerequisites', hint: 'n lists separated by ";" — list i holds the items that must come before item i (empty when none). Example for 3 items: "; 0; 0 1".' },
  ],
  limits: `1–${S(MAX_N)} items, 1 to n groups, each item in a group 0..m - 1 or -1; prerequisites are other items, no repeats. (The original allows 30,000 items; eight keep every pass visible.) The original accepts any valid order; Odyssey returns the lexicographically smallest one, so answers can be compared.`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const m = intValue(raw['m'], 'm', 1, n.input);
    if (!m.ok) return m;
    const g = intList(raw['group'], 'group', { min: n.input, max: n.input, lo: -1, hi: m.input - 1 });
    if (!g.ok) return g;
    const parts = (raw['beforeItems'] ?? '').split(';');
    if (parts.length !== n.input) return err('beforeItems', `Give exactly ${S(n.input)} lists separated by ";" (one per item, empty when none); ${S(parts.length)} found.`);
    const before: number[][] = [];
    for (const [i, part] of parts.entries()) {
      const list = intList(part, 'beforeItems', { min: 0, max: n.input - 1, lo: 0, hi: n.input - 1 });
      if (!list.ok) return err('beforeItems', `List ${S(i)}: ${list.errors[0]?.message ?? 'not valid'}`);
      if (list.input.includes(i)) return err('beforeItems', `List ${S(i)}: an item cannot be its own prerequisite.`);
      if (new Set(list.input).size !== list.input.length) return err('beforeItems', `List ${S(i)}: a prerequisite is repeated.`);
      before.push(list.input);
    }
    return { ok: true, input: { n: n.input, m: m.input, group: g.input, beforeItems: before } };
  },
  oracle({ n, m, group, beforeItems }) {
    const team = group.map((g, i): number => (g === -1 ? m + i : g));
    const remaining = new Map<number, number>();
    for (const t of team) remaining.set(t, (remaining.get(t) ?? 0) + 1);
    const used: boolean[] = new Array<boolean>(n).fill(false);
    const out: number[] = [];
    const search = (open: number): boolean => {
      if (out.length === n) return true;
      for (let i = 0; i < n; i++) {
        if (used[i] === true) continue;
        const t = team[i] ?? 0;
        if (open !== -1 && t !== open) continue;
        if (!(beforeItems[i] ?? []).every((b) => used[b] === true)) continue;
        used[i] = true;
        out.push(i);
        remaining.set(t, (remaining.get(t) ?? 1) - 1);
        if (search((remaining.get(t) ?? 0) > 0 ? t : -1)) return true;
        remaining.set(t, (remaining.get(t) ?? 0) + 1);
        out.pop();
        used[i] = false;
      }
      return false;
    };
    return search(-1) ? out : [];
  },
  format: (o) => (o.length === 0 ? 'empty list (impossible)' : o.join(', ')),
  pic(v, input) {
    const gid = Array.isArray(v['gid']) ? (v['gid'] as number[]) : input.group;
    const order = Array.isArray(v['order']) ? (v['order'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
    const marks: Record<string, number> = {};
    for (const name of ['i', 'start', 'j', 'next', 'v', 'u', 'w']) {
      const x = numOr(v[name]);
      if (x !== null && x >= 0 && x < input.n) marks[name] = x;
    }
    return arrayViz(gid, { marks, highlight: Object.values(marks), settled: order });
  },
  brute: {
    name: 'Rescan for the smallest item that can go next',
    idea: 'Give every ungrouped item a group of its own. Repeatedly scan the items for the smallest one that can open its group: it is free (its prerequisites are placed) and no member of its group still waits for an item outside the group. Then keep scanning for the smallest free member of that group until the group is done. Recomputing everything by scanning costs about O(n² · (n + E)).',
    watch: ['gid', 'placed', 'order', 'start', 'i', 'free', 'outsideDone', 'g', 'left', 'next', 'j'],
    listing: `function solve({ n, m, group, beforeItems }) {
  const gid = group.map((g, i) => (g === -1 ? m + i : g));
  const placed = new Array(n).fill(false);
  const order = [];
  while (order.length < n) {
    let start = -1;
    for (let i = 0; i < n && start === -1; i++) {
      const free = !placed[i] && beforeItems[i].every((b) => placed[b]);
      const outsideDone = gid.every((x, t) => x !== gid[i] || beforeItems[t].every((b) => placed[b] || gid[b] === x));
      if (free && outsideDone) start = i;
    }
    if (start === -1) return [];
    const g = gid[start];
    let left = gid.filter((x) => x === g).length;
    while (left > 0) {
      let next = -1;
      for (let j = 0; j < n && next === -1; j++) {
        if (!placed[j] && gid[j] === g && beforeItems[j].every((b) => placed[b])) next = j;
      }
      if (next === -1) return [];
      placed[next] = true;
      order.push(next);
      left--;
    }
  }
  return order;
}`,
    notes: [
      header,
      N(2, 'Builds gid, the group of every item, giving each ungrouped item its own group m + i.', 'An item with group -1 must still sit somewhere; alone, it forms a group of one.', 'map keeps real groups and turns -1 into the unused number m + i.', 'Treating all -1 items as one shared group would wrongly force them together.', 'Normalising "no group" into singleton groups.'),
      N(3, 'Creates placed, one false flag per item.', 'An item can go next only when all its prerequisites are already placed.', 'new Array(n).fill(false).', 'Checking membership in order with includes would cost O(n) each time.', 'Tracking which items are done.'),
      N(4, 'Starts the answer order empty.', 'Items are appended in the order they are placed.', 'An empty array that only grows.', 'Filling a fixed array by position needs a separate counter.', 'Building an output sequence step by step.'),
      N(5, 'Keeps going until every item is placed.', 'Each pass places one whole group.', 'Compares the length of order with n.', 'Counting groups instead would need them listed first.', 'Repeating until the output is complete.'),
      N(6, 'Starts start, the item that opens the next group, at -1 (none).', 'If nothing can open a group, the groups depend on each other in a circle.', '-1 is not an item number, so it means "not found".', 'Using null works too but -1 keeps the type numeric.', 'A sentinel for "no candidate yet".'),
      N(7, 'Scans the items from smallest up until an opener is found.', 'Taking the smallest valid opener keeps the order lexicographically smallest.', 'i runs from 0; start === -1 stops the scan at the first hit.', 'Keeping in-degree counts avoids rescanning everything.', 'Linear search for the first item that qualifies.'),
      N(8, 'Computes free: item i is unplaced and every prerequisite is placed.', 'An item may only appear after all its prerequisites.', 'every over beforeItems[i] checks the placed flags.', 'A counter of unplaced prerequisites per item gives this in O(1).', 'Testing readiness in a topological order.'),
      N(9, 'Computes outsideDone: no member of i\'s group waits for an unplaced item outside the group.', 'Once a group starts it must finish without a break, so outside needs must be met first.', 'every over all items of the same group and their prerequisites.', 'A per-group count of unmet outside prerequisites gives this in O(1).', 'Checking a whole block is ready before opening it.'),
      N(10, 'Takes i as the opener when both tests pass.', 'It is the smallest item that can start a group right now.', 'start becomes i, which also ends the scan.', 'Collecting all openers and taking the minimum gives the same item.', 'Choosing the first qualifying candidate.'),
      N(12, 'Returns an empty list when no item can open a group.', 'Unplaced groups wait on each other in a circle, so no valid order exists.', 'start is still -1 after the full scan.', 'Throwing an error would force callers to catch it.', 'Detecting a cycle in a dependency graph.'),
      N(13, 'Reads the group g of the opener.', 'All of g\'s members must now be placed back to back.', 'gid[start] reads the group id.', 'Passing start around and reading gid each time reads worse.', 'Naming the block being processed.'),
      N(14, 'Counts left, the number of members of group g.', 'The inner loop stops when all of them are placed.', 'filter keeps the members; length counts them.', 'Precomputing group sizes once avoids this filter per group.', 'Sizing a block before processing it.'),
      N(15, 'Keeps placing members of g while some are left.', 'The group must be finished before any other item goes in.', 'left counts down to 0.', 'Placing items of other groups here would break the "together" rule.', 'Processing one block to completion.'),
      N(16, 'Starts next, the member to place now, at -1 (none).', 'If no member is free, the group\'s own items wait on each other in a circle.', '-1 means "not found".', 'null would work too.', 'A sentinel for "no candidate yet".'),
      N(17, 'Scans items from smallest up for a free member of g.', 'The smallest free member keeps the order lexicographically smallest.', 'j runs from 0; next === -1 stops at the first hit.', 'A sorted ready list per group avoids rescanning.', 'Linear search for the first qualifying item.'),
      N(18, 'Takes j when it is unplaced, in group g, and all its prerequisites are placed.', 'Outside prerequisites were already checked; this waits for ones inside the group.', 'Three tests joined with &&; next becomes j.', 'Checking only the group would place items before their prerequisites.', 'Topological choice inside one block.'),
      N(20, 'Returns an empty list when no member of g is free.', 'The remaining members wait on each other in a circle inside the group.', 'next is still -1 after the scan.', 'Skipping the group would break the "together" rule anyway.', 'Detecting a cycle inside a block.'),
      N(21, 'Marks the chosen member as placed.', 'Items that wait for it may now become free.', 'placed[next] becomes true.', 'Removing it from a pending list works too.', 'Recording progress in a topological order.'),
      N(22, 'Appends the chosen member to the order.', 'This is its position in the answer.', 'push to the end of order.', 'Writing into a fixed slot needs an extra index.', 'Emitting the next item of a sequence.'),
      N(23, 'Counts one fewer member left in g.', 'The group ends when this reaches 0.', 'left-- decrements it.', 'Recounting unplaced members each pass costs O(n).', 'Counting down a block.'),
      N(26, 'Returns the finished order.', 'Every item was placed with its group together and its prerequisites earlier.', 'order holds all n items.', 'Returning a copy is unnecessary; order is not used again.', 'The end of a constructive search.'),
    ],
    complexity: { time: 'O(n² · (n + E))', space: 'O(n)', reason: 'For each of up to n groups the opener scan tries n items and each test reads all prerequisites (E in total) and all items; the inner scans cost O(n · (n + E)) in all. Only flags and the order are stored.' },
  },
  optimal: {
    name: 'Topological sort on two levels',
    idea: 'Build two graphs: a prerequisite inside a group becomes an item edge, one across groups becomes a group edge. Run Kahn\'s algorithm on groups (in-degree 0 = ready); when a group is taken, run Kahn\'s algorithm on its items. Picking the smallest ready item (and the ready group whose smallest starting item is smallest) gives the lexicographically smallest order; a group or item left over means a cycle.',
    watch: ['gid', 'G', 'itemIn', 'groupIn', 'itemOut', 'groupOut', 'v', 'u', 'size', 'key', 'readyG', 'order', 'g', 'ready', 'done', 'w', 'h'],
    listing: `function solve({ n, m, group, beforeItems }) {
  const gid = group.map((g, i) => (g === -1 ? m + i : g));
  const G = m + n;
  const itemIn = new Array(n).fill(0);
  const groupIn = new Array(G).fill(0);
  const itemOut = Array.from({ length: n }, () => []);
  const groupOut = Array.from({ length: G }, () => []);
  for (let v = 0; v < n; v++) {
    for (const u of beforeItems[v]) {
      if (gid[u] === gid[v]) {
        itemOut[u].push(v);
        itemIn[v]++;
      } else {
        groupOut[gid[u]].push(gid[v]);
        groupIn[gid[v]]++;
      }
    }
  }
  const size = new Array(G).fill(0);
  const key = new Array(G).fill(Infinity);
  for (let v = 0; v < n; v++) {
    size[gid[v]]++;
    if (itemIn[v] === 0) key[gid[v]] = Math.min(key[gid[v]], v);
  }
  const readyG = size.flatMap((s, x) => (s > 0 && groupIn[x] === 0 ? [x] : []));
  const order = [];
  while (readyG.length > 0) {
    const g = readyG.reduce((a, b) => (key[b] < key[a] ? b : a));
    readyG.splice(readyG.indexOf(g), 1);
    const ready = gid.flatMap((x, i) => (x === g && itemIn[i] === 0 ? [i] : []));
    let done = 0;
    while (ready.length > 0) {
      const v = Math.min(...ready);
      ready.splice(ready.indexOf(v), 1);
      order.push(v);
      done++;
      for (const w of itemOut[v]) {
        itemIn[w]--;
        if (itemIn[w] === 0) ready.push(w);
      }
    }
    if (done < size[g]) return [];
    for (const h of groupOut[g]) {
      groupIn[h]--;
      if (groupIn[h] === 0) readyG.push(h);
    }
  }
  return order.length === n ? order : [];
}`,
    notes: [
      header,
      N(2, 'Builds gid, each item\'s group, giving ungrouped items their own group m + i.', 'Every item must belong to exactly one group for the group-level sort.', 'map keeps real groups and turns -1 into the unused number m + i.', 'Lumping all -1 items into one group would force them together wrongly.', 'Normalising "no group" into singleton groups.'),
      N(3, 'Sets G, the number of group slots, to m + n.', 'Real groups use 0..m - 1 and singleton groups use m..m + n - 1.', 'A plain sum; some slots stay empty.', 'Renumbering only the used groups saves a little memory.', 'Sizing arrays indexed by an id range.'),
      N(4, 'Creates itemIn, each item\'s count of unplaced prerequisites inside its group.', 'An item is ready inside its group when this reaches 0.', 'new Array(n).fill(0).', 'Rescanning prerequisites each time is what the brute force does.', 'In-degree counts for Kahn\'s algorithm.'),
      N(5, 'Creates groupIn, each group\'s count of prerequisite edges from other groups.', 'A group can start when this reaches 0.', 'new Array(G).fill(0).', 'Counting distinct source groups instead also works if edges are de-duplicated.', 'In-degree counts for Kahn\'s algorithm.'),
      N(6, 'Creates itemOut, the items that wait for each item inside the same group.', 'Placing an item lowers the counts of exactly these items.', 'Array.from with a factory gives n separate lists.', 'fill([]) would share one list between all items.', 'Adjacency lists for a dependency graph.'),
      N(7, 'Creates groupOut, the groups that wait for each group.', 'Finishing a group lowers the counts of exactly these groups.', 'Array.from with a factory gives G separate lists.', 'A Set per group would drop repeated edges; counts stay consistent either way.', 'Adjacency lists for a dependency graph.'),
      N(8, 'Visits every item v.', 'Each of v\'s prerequisites becomes one edge.', 'v runs over 0..n - 1.', 'Iterating over a flat edge list would need one built first.', 'Turning prerequisite lists into edges.'),
      N(9, 'Visits each prerequisite u of item v.', 'u must come before v.', 'for...of over beforeItems[v].', 'Indexing with a counter reads worse.', 'Reading one item\'s dependencies.'),
      N(10, 'Checks whether u and v are in the same group.', 'Inside a group the order is decided by items; across groups it is decided by groups.', 'Compares the two group ids.', 'Putting every edge in one item graph cannot keep groups together.', 'Splitting edges between two levels of a graph.'),
      N(11, 'Records that v waits for u inside the group.', 'When u is placed, v\'s count must drop.', 'push v onto itemOut[u].', 'Storing u under v instead would need a reverse lookup later.', 'Adding a directed edge u → v.'),
      N(12, 'Adds one to v\'s inside-group count.', 'v cannot be placed until u is.', 'itemIn[v]++ adds one to the count.', 'Computing in-degrees later from itemOut works too.', 'Counting in-edges for Kahn\'s algorithm.'),
      N(14, 'Records that v\'s group waits for u\'s group.', 'All of u\'s group must come before any of v\'s group.', 'push gid[v] onto groupOut[gid[u]].', 'Skipping repeated group pairs would save some work.', 'Lifting an item edge to a group edge.'),
      N(15, 'Adds one to the waiting count of v\'s group.', 'That group cannot start until u\'s group is finished.', 'groupIn[gid[v]]++.', 'Counting each group pair once needs de-duplication.', 'Counting in-edges for Kahn\'s algorithm.'),
      N(19, 'Creates size, the number of items in each group slot.', 'A group is finished when that many of its items are placed; empty slots are skipped.', 'new Array(G).fill(0), filled in the next loop.', 'Building member lists per group also gives the sizes.', 'Counting members per group.'),
      N(20, 'Creates key, each group\'s smallest item that is ready at the start, Infinity for none.', 'Among ready groups, the one whose first item is smallest keeps the order lexicographically smallest.', 'new Array(G).fill(Infinity), lowered in the next loop.', 'Choosing any ready group is fine when any order is accepted.', 'A priority for choosing between candidates.'),
      N(21, 'Visits every item v again.', 'Sizes and keys need the finished in-degree counts.', 'v runs over 0..n - 1.', 'Merging this into the edge loop would read counts too early.', 'A second pass over finished counts.'),
      N(22, 'Counts v in its group\'s size.', 'The group check after its inner sort needs the size.', 'size[gid[v]]++ adds one to the count.', 'filter per group would rescan all items.', 'Counting members per group.'),
      N(23, 'Lowers v\'s group key to v when v has no inside-group prerequisites.', 'Such an item can be the first of its group.', 'Math.min keeps the smaller of the key and v.', 'Without a tie-break, any ready group may go first.', 'Computing a minimum per group.'),
      N(25, 'Builds readyG, the non-empty groups with no waiting edges.', 'These groups can start right away.', 'flatMap keeps index x when the group has items and groupIn[x] is 0.', 'A loop with push does the same.', 'Seeding Kahn\'s algorithm.'),
      N(26, 'Starts the answer order empty.', 'Items are appended as they are placed.', 'An empty array that grows.', 'A fixed array with an index works too.', 'Building an output sequence.'),
      N(27, 'Keeps going while some group is ready.', 'Each pass places one whole group.', 'Stops when readyG is empty.', 'A for loop over a counter needs the number of groups first.', 'The main loop of Kahn\'s algorithm.'),
      N(28, 'Picks g, the ready group with the smallest key.', 'Its first item is the smallest item that can go next.', 'reduce keeps the group whose key is smaller.', 'A min-heap makes this O(log G) instead of O(G).', 'Choosing the minimum candidate.'),
      N(29, 'Removes g from the ready list.', 'A group is processed once.', 'splice at g\'s index.', 'Swapping with the last entry and popping is O(1).', 'Taking an item off a ready set.'),
      N(30, 'Builds ready, g\'s items with no unplaced inside-group prerequisites.', 'They can be placed first inside the group.', 'flatMap keeps index i when it is in g and itemIn[i] is 0.', 'Keeping member lists per group avoids scanning all items.', 'Seeding Kahn\'s algorithm inside a group.'),
      N(31, 'Starts done, the number of g\'s items placed, at 0.', 'If it ends below g\'s size, the group has a cycle inside.', 'A plain counter starting at 0.', 'Comparing order lengths before and after does the same.', 'Counting progress to detect a cycle.'),
      N(32, 'Keeps placing items while some member of g is ready.', 'All of g must be placed before any other group.', 'Stops when ready is empty.', 'Recursion would also work but adds call depth.', 'The inner Kahn loop.'),
      N(33, 'Takes v, the smallest ready item.', 'The smallest one keeps the order lexicographically smallest.', 'Math.min over the ready list.', 'A min-heap is faster for big groups; any item is fine if any order is accepted.', 'Choosing the minimum candidate.'),
      N(34, 'Removes v from the ready list.', 'Each item is placed once.', 'splice at v\'s index.', 'Swap-and-pop removal is O(1).', 'Taking an item off a ready set.'),
      N(35, 'Appends v to the order.', 'This is its position in the answer.', 'push to the end of order.', 'A fixed array with an index works too.', 'Emitting the next item of a topological order.'),
      N(36, 'Counts v as one more placed member of g.', 'The total is compared with g\'s size after the loop.', 'done++ adds one to the counter.', 'Checking ready after every step cannot spot a cycle.', 'Counting progress.'),
      N(37, 'Visits each item w that waits for v inside the group.', 'Their counts drop now that v is placed.', 'for...of over itemOut[v].', 'Scanning all items would cost O(n) per placement.', 'Relaxing out-edges in Kahn\'s algorithm.'),
      N(38, 'Lowers w\'s waiting count by one.', 'One of w\'s prerequisites is now placed.', 'itemIn[w]-- takes one off the count.', 'Recomputing w\'s whole count is slower.', 'Decrementing an in-degree.'),
      N(39, 'Adds w to the ready list when nothing inside the group blocks it any more.', 'It can be placed next.', 'push when itemIn[w] reached 0.', 'Pushing before it reaches 0 would place w too early.', 'Releasing a node in Kahn\'s algorithm.'),
      N(42, 'Returns an empty list when g could not be finished.', 'Its leftover items wait on each other in a circle, so no order works.', 'done is smaller than size[g].', 'Skipping the group would break the "together" rule anyway.', 'Detecting a cycle inside a block.'),
      N(43, 'Visits each group h that waits for g.', 'Their counts drop now that g is finished.', 'for...of over groupOut[g].', 'Scanning all groups would cost O(G) per group.', 'Relaxing out-edges at the group level.'),
      N(44, 'Lowers h\'s waiting count by one.', 'One edge into h is now satisfied.', 'groupIn[h]-- takes one off the count.', 'De-duplicated group edges would decrement once per source group.', 'Decrementing an in-degree.'),
      N(45, 'Adds h to the ready groups when nothing blocks it any more.', 'h can start next.', 'push when groupIn[h] reached 0.', 'Pushing earlier would start h before its prerequisites.', 'Releasing a node in Kahn\'s algorithm.'),
      N(48, 'Returns the order, or an empty list if some groups never became ready.', 'Groups left over wait on each other in a circle.', 'order has all n items only when every group was processed.', 'Checking readyG alone cannot tell success from a cycle.', 'Detecting a cycle at the end of Kahn\'s algorithm.'),
    ],
    complexity: { time: 'O(n² + m + E)', space: 'O(n + m + E)', reason: 'Building both graphs reads every prerequisite once (E in all). Picking the minimum by scanning costs O(n) per pick, so O(n²) as written; with min-heaps it is O((n + m + E) log n), and with plain queues (any order accepted, as in the original) O(n + m + E). The graphs and counts take O(n + m + E).' },
  },
  teaching: {
    statement: 'There are n items numbered 0 to n - 1 and m groups numbered 0 to m - 1. Each item belongs to one group, or to none (-1). Each item also has a list of items that must come before it. Arrange all n items in one list so that every prerequisite comes earlier and all items of the same group sit next to each other. Odyssey asks for the lexicographically smallest such list (the original accepts any); return an empty list when no arrangement exists.',
    inputFormat: 'n and m: whole numbers. group: n numbers, each -1 or a group number. beforeItems: n lists, list i holding the items that must come before item i.',
    outputFormat: 'The items in order, or an empty list when it is impossible.',
    intuition: 'Two orders are needed at once: which group comes first, and within a group which item comes first. A prerequisite between two groups only says something about the groups; one inside a group only says something about the items. So split the edges into a group graph and an item graph and topologically sort each.',
    bruteForce: 'Repeatedly scan for the smallest item that can open its group (its prerequisites are placed, and no member waits for an unplaced outsider), then scan for free members until the group is done: roughly O(n² · (n + E)).',
    optimal: 'Give ungrouped items their own groups, split prerequisite edges into group edges and item edges, and run Kahn\'s algorithm on groups and, inside each group, on its items: O(n + m + E) with plain queues (any order), O(n² + m + E) as written with smallest-first picking.',
    edgeCases: ['All items ungrouped and no prerequisites → the items in increasing order.', 'Two groups that need each other (a cycle between groups) → empty list.', 'A cycle among items of one group → empty list, even if the groups themselves are fine.', 'A group number that no item uses is simply ignored.', 'A single item → that item alone.'],
    mistakes: ['Putting all -1 items into one shared group, which forces unrelated items together.', 'Sorting only items and hoping groups stay together: they do not.', 'Forgetting to check that every group (and every item) was actually output, which hides cycles.'],
    hints: ['If item a in group X must come before item b in group Y, what does that say about X and Y?', 'How would you treat an item that has no group so that the same rules apply to it?'],
    interview: 'Explain the split into a group graph and an item graph, and the trick of giving each ungrouped item its own group. Run Kahn\'s algorithm on both levels and detect cycles by counting outputs. Mention that any valid order is accepted in the original, so plain queues give O(n + m + E).',
  },
  examples: [
    { name: 'Groups and singles mixed', raw: { n: '7', m: '2', group: '0, 1, -1, 0, 1, -1, 0', beforeItems: '5; ; 1; 0; 1; ; ' }, why: 'Group 1 (items 1, 4) can go first, then item 2 which needs 1, then item 5, then group 0 (0, 3, 6) because item 0 needs 5: 1, 4, 2, 5, 0, 3, 6.' },
    { name: 'Groups need each other', raw: { n: '3', m: '2', group: '0, 1, 0', beforeItems: '; 0; 1' }, why: 'Item 2 (group 0) needs item 1 (group 1), which needs item 0 (group 0): group 0 would have to come both before and after group 1, so the list is empty.' },
    { name: 'Cycle inside a group', raw: { n: '3', m: '1', group: '0, 0, 0', beforeItems: '; 2; 1' }, why: 'Items 1 and 2 wait for each other; item 0 can be placed but the group can never be finished: empty list.' },
    { name: 'No groups, no rules', raw: { n: '3', m: '1', group: '-1, -1, -1', beforeItems: ';;' }, why: 'Every item is its own group with nothing to wait for, so the smallest order is 0, 1, 2.' },
    { name: 'One item', raw: { n: '1', m: '1', group: '0', beforeItems: '' }, why: 'The smallest input: the answer is just item 0.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 1, 2) : randInt(rand, 3, MAX_N);
    const m = randInt(rand, 1, n);
    const group = Array.from({ length: n }, (): number => (rand() < 0.3 ? -1 : randInt(rand, 0, m - 1)));
    const rank = Array.from({ length: n }, (_, k): number => k).sort(() => rand() - 0.5);
    const lists: string[] = [];
    for (let i = 0; i < n; i++) {
      const pre: number[] = [];
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const forward = (rank[j] ?? 0) < (rank[i] ?? 0);
        if ((forward && rand() < 0.25) || (!forward && rand() < 0.03)) pre.push(j);
      }
      lists.push(pre.join(' '));
    }
    return { n: S(n), m: S(m), group: group.join(', '), beforeItems: lists.join('; ') };
  },
});
