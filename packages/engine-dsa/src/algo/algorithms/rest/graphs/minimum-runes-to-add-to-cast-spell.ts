import type { Parsed, Viz } from '../../../types.js';
import { type Edge, edgePairs, edgeText, graphViz } from '../../graph/kit.js';
import { N, S, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

/** Points 0..n-1, the points holding crystals, and the one-way runes between points. */
interface In {
  readonly n: number;
  readonly crystals: number[];
  readonly runes: Edge[];
}

const MAX_N = 8;
const MAX_RUNES = 10;

const header = solveNote(
  'returns the fewest new one-way runes needed so that magic from the crystals reaches every point',
  'n (points 0 to n − 1), crystals (points that hold a crystal) and runes (pairs [from, to])',
  'A plain function; the rune graph is built inside it as adjacency lists.',
  'Deciding how few new feeds make every node of a network reachable from the existing sources.',
);

const nums = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const flags = (v: unknown): number[] => (Array.isArray(v) ? v.flatMap((f, i) => (f === true ? [i] : [])) : []);
const at = (v: unknown): number | null => (typeof v === 'number' && v >= 0 ? v : null);

function pic(v: Readonly<Record<string, unknown>>, input: In, line: number): Viz {
  const order = nums(v['order']);
  const reachPhase = Array.isArray(v['reach']) && line < 30;
  const settled = reachPhase ? flags(v['seen']) : flags(v['lit']);
  const cur = at(v['x']) ?? at(v['u']);
  const other = at(v['v']) ?? at(v['y']);
  const from = at(v['w']) ?? at(v['u']) ?? at(v['x']);
  return graphViz(input.n, input.runes, {
    directed: true,
    current: at(v['w']) ?? cur,
    settled,
    frontier: nums(v['stack']),
    frontierLabel: 'Stack (lit or seen, still to spread)',
    dist: Array.from({ length: input.n }, (_, i) => (order.includes(i) ? order.indexOf(i) : null)),
    edge: from !== null && other !== null && input.runes.some(([a, b]) => a === from && b === other) ? [from, other] : null,
  });
}

export const minimumRunesToAddToCastSpell = problem<In, number>({
  id: 'minimum-runes-to-add-to-cast-spell',
  title: 'Minimum Runes to Add to Cast Spell',
  source: restCredit(746, 'Minimum Runes to Add to Cast Spell', [
    tufPage('minimum-additional-runes-for-spell-casting', 'Minimum Additional Runes for Spell Casting'),
    doocs(3383, 'Minimum Runes to Add to Cast Spell'),
    leetcode('minimum-runes-to-add-to-cast-spell', 3383, 'Minimum Runes to Add to Cast Spell'),
  ]),
  family: 'graph',
  catalogueIds: ['t0746'],
  fields: [
    { name: 'n', label: 'Number of points', hint: `Points are numbered 0 to n − 1. 2 to ${S(MAX_N)}.` },
    { name: 'crystals', label: 'Crystal points', hint: 'Different point numbers separated by commas; at least one.' },
    { name: 'runes', label: 'Runes', hint: `One-way pairs like 0-3 (magic flows from 0 to 3), commas between them. Up to ${S(MAX_RUNES)}; may be empty.`, multiline: true },
  ],
  limits: `2–${S(MAX_N)} points, 1–n different crystal points, 0–${S(MAX_RUNES)} one-way runes with no repeats and no rune from a point to itself. (The original allows 10^5 points and 2·10^5 runes and gives at least one rune; an empty rune list is accepted here.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    const c = intList(raw['crystals'], 'crystals', { min: 1, max: n.input, lo: 0, hi: n.input - 1 });
    if (!c.ok) return c;
    if (new Set(c.input).size !== c.input.length) return err('crystals', 'A point is listed twice; each crystal point may appear once.');
    const r = edgePairs(raw['runes'], 'runes', n.input, { maxEdges: MAX_RUNES, directed: true });
    if (!r.ok) return r;
    return { ok: true, input: { n: n.input, crystals: c.input, runes: r.input } };
  },
  oracle({ n, crystals, runes }) {
    const reachesAll = (sources: number[]): boolean => {
      const got = new Set(sources);
      let grew = true;
      while (grew) {
        grew = false;
        for (const [a, b] of runes) {
          if (got.has(a) && !got.has(b)) {
            got.add(b);
            grew = true;
          }
        }
      }
      return got.size === n;
    };
    let best = n;
    for (let mask = 0; mask < 1 << n; mask++) {
      const extra = Array.from({ length: n }, (_, i) => i).filter((i) => (mask >> i) & 1);
      if (extra.length < best && reachesAll([...crystals, ...extra])) best = extra.length;
    }
    return best;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Reachability table, then count the first point of each unfed source group',
    idea: 'Walk the runes from every point to fill a table "a reaches b". Points reached by a crystal are lit. An unlit point needs its own new rune only if nothing upstream of it is unlit; points in one loop share a rune, so only the smallest-numbered one counts.',
    watch: ['adj', 'reach', 'lit', 'seen', 'stack', 'u', 'v', 'x', 'added', 'first'],
    listing: `function solve({ n, crystals, runes }) {
  const adj = Array.from({ length: n }, () => []);
  const reach = [];
  const lit = new Array(n).fill(false);
  let seen = [];
  let stack = [];
  let u = 0;
  let v = 0;
  let x = 0;
  let added = 0;
  let first = false;
  for ([u, v] of runes) {
    adj[u].push(v);
  }
  for (u = 0; u < n; u++) {
    seen = new Array(n).fill(false);
    seen[u] = true;
    stack = [u];
    while (stack.length > 0) {
      x = stack.pop();
      for (v of adj[x]) {
        if (!seen[v]) {
          seen[v] = true;
          stack.push(v);
        }
      }
    }
    reach.push(seen);
  }
  for (x of crystals) {
    for (v = 0; v < n; v++) {
      if (reach[x][v]) {
        lit[v] = true;
      }
    }
  }
  for (u = 0; u < n; u++) {
    if (lit[u]) {
      continue;
    }
    first = true;
    for (v = 0; v < n; v++) {
      if (v !== u && reach[v][u] && (!reach[u][v] || v < u)) {
        first = false;
      }
    }
    if (first) {
      added++;
    }
  }
  return added;
}`,
    notes: [
      header,
      N(2, 'Creates one empty list of outgoing runes per point.', 'Walking the graph needs, for each point, the points its runes lead to.', 'Array.from with a function makes n separate arrays, not one shared array.', 'An n × n matrix would also work but costs n² memory for a sparse graph.', 'Turning a list of one-way links into something you can walk.'),
      N(3, 'Starts the reachability table, one row per point.', 'reach[a][b] will say whether magic placed at a would flow to b.', 'Rows are pushed in point order by the loop below.', 'Floyd–Warshall style closure fills the same table in n³ steps.', 'Precomputing "who can reach whom" when n is small.'),
      N(4, 'Marks every point as not yet lit.', 'A lit point already receives magic from some crystal.', 'fill(false) gives n flags in one array.', 'A Set of lit points would work; flags are simpler to index.', 'Tracking which nodes a set of sources already covers.'),
      N(5, 'Declares seen, the points reached in the current walk.', 'Each starting point gets its own fresh walk.', 'Reassigned to a new array for every start.', 'Reusing one array would mix walks from different starts.', 'Per-search visited flags.'),
      N(6, 'Declares the stack of points still to expand.', 'A depth-first walk keeps the points it still has to follow here.', 'An array used with push and pop.', 'A queue (breadth-first) visits the same points in another order.', 'Iterative graph search without recursion.'),
      N(7, 'Declares u, the start point (and later the point being judged).', 'Declared once so the picture can show it at every step.', 'The loops below assign it.', 'Declaring it in each loop header would hide it between loops.', 'Keeping a loop variable visible for tracing.'),
      N(8, 'Declares v, the far end of a rune or the point being compared.', 'Several loops reuse this name for "the other point".', 'Assigned by the loops below.', 'Separate names per loop would add lines without new meaning.', 'Keeping a loop variable visible for tracing.'),
      N(9, 'Declares x, the point being expanded or the crystal being read.', 'The walk and the crystal loop both need a "current point".', 'Assigned by the loops below.', 'Reusing u here would overwrite the start point mid-walk.', 'Keeping a loop variable visible for tracing.'),
      N(10, 'Starts the count of new runes at 0.', 'This count is the answer.', 'A plain counter that grows by one per counted point.', 'Collecting the chosen points in a list would also show which ones.', 'Counting how many items pass a test.'),
      N(11, 'Declares first, the verdict for the point being judged.', 'It says whether the point is the first of an unfed source group.', 'Reset to true for each unlit point, then disproved or not.', 'A helper function returning the verdict would hide the steps.', 'A yes-or-no flag for a scan.'),
      N(12, 'Walks the runes in the order they were typed.', 'Each rune becomes an entry in its start point\'s list.', 'Destructuring names the rune\'s ends u and v.', 'Order does not change the answer, only the walk order.', 'Loading a directed graph from an edge list.'),
      N(13, 'Records that magic at u flows on to v.', 'Runes are one-way, so only u\'s list gets v.', 'push appends v to adj[u].', 'Adding u to adj[v] as well would treat runes as two-way, which is wrong here.', 'Building forward adjacency lists.'),
      N(15, 'Picks each point in turn as the start of a walk.', 'The table needs a full row for every possible start.', 'u runs from 0 to n − 1.', 'Walking only from unlit points would be enough but less clear.', 'All-sources reachability by repeated search.'),
      N(16, 'Clears the seen flags for this walk.', 'Each start\'s walk must begin with nothing reached.', 'A fresh array of n false values.', 'Resetting the old array in place would also change the row already stored.', 'Starting a new search.'),
      N(17, 'Marks the start point as reached.', 'Magic placed at u is at u, so u reaches itself.', 'Sets seen[u] to true.', 'Leaving it false would let a loop push u again.', 'Seeding a search.'),
      N(18, 'Puts the start point on the stack.', 'The walk spreads from here.', 'A one-element array.', 'A recursive DFS call would do the same with the call stack.', 'Seeding an iterative DFS.'),
      N(19, 'Keeps walking while points remain to expand.', 'An empty stack means everything reachable from u is marked.', 'Checks the stack length.', 'A for loop cannot know in advance how many points will be found.', 'The main loop of an iterative search.'),
      N(20, 'Takes the most recently found point, x, off the stack.', 'Its runes lead to the next points to mark.', 'pop removes and returns the last element.', 'shift would take the oldest instead, giving breadth-first order.', 'Depth-first expansion.'),
      N(21, 'Looks at each point v that a rune from x leads to.', 'Magic at x flows along every one of its runes.', 'for…of over adj[x].', 'Scanning all runes each time would cost the full list per point.', 'Following outgoing edges.'),
      N(22, 'Checks whether v has not been reached in this walk.', 'A point already marked must not be pushed again, or loops would never end.', 'Reads the flag seen[v].', 'Pushing first and checking on pop also works, with a bigger stack.', 'Avoiding repeat visits in a search.'),
      N(23, 'Marks v as reached from u.', 'Magic from u can arrive at v.', 'Sets seen[v] to true.', 'Marking on pop instead would let v be pushed twice.', 'Recording a newly found node.'),
      N(24, 'Pushes v so its own runes are followed later.', 'Points beyond v are reachable too.', 'push appends v to the stack.', 'A recursive call here would follow v at once.', 'Growing the search frontier.'),
      N(28, 'Stores this walk as row u of the table.', 'reach[u][b] now says whether u reaches b.', 'push appends the seen array, which is not reused afterwards.', 'Storing a list of reached points would make lookups slower.', 'Saving one row of a reachability table.'),
      N(30, 'Goes through each crystal point x.', 'Every point a crystal reaches already has magic.', 'for…of over crystals.', 'One multi-source walk would mark the same points directly.', 'Applying several sources at once.'),
      N(31, 'Looks at every point v.', 'Row x of the table says which ones the crystal feeds.', 'v runs from 0 to n − 1.', 'Walking the graph again would repeat work the table already did.', 'Reading a row of a precomputed table.'),
      N(32, 'Checks whether the crystal at x reaches v.', 'Then v is already fed and needs no new rune.', 'Reads reach[x][v].', 'Checking every crystal per point is the same work in the other order.', 'Looking up reachability.'),
      N(33, 'Marks point v as lit.', 'Magic from a crystal arrives at v.', 'Sets lit[v] to true.', 'Counting how many crystals reach v is not needed.', 'Marking covered nodes.'),
      N(37, 'Judges every point u in turn.', 'Each unlit point either needs its own rune or is fed by another new rune.', 'u runs from 0 to n − 1.', 'Grouping the points into strongly connected components first is the optimal route.', 'Scanning candidates against a rule.'),
      N(38, 'Checks whether u is already lit.', 'A lit point needs nothing.', 'Reads the flag lit[u].', 'Filtering unlit points into a list first would do the same.', 'Skipping finished items.'),
      N(39, 'Skips the lit point.', 'There is nothing to decide for it.', 'continue jumps to the next u.', 'An else block would nest the rest one level deeper.', 'Early skip in a scan.'),
      N(41, 'Assumes u is the first point of an unfed source group.', 'Only an upstream unlit point, or a smaller point in the same loop, can disprove it.', 'Sets first to true.', 'Counting the disproving points and testing for zero gives the same verdict.', 'An "all of" check with a flag.'),
      N(42, 'Compares u with every point v.', 'Any other point could be upstream of u.', 'v runs from 0 to n − 1.', 'Only unlit points matter, but a lit v cannot reach an unlit u anyway.', 'Pairwise checks against a table.'),
      N(43, 'Checks whether v feeds u and is either strictly upstream or a smaller point in the same loop.', 'If v reaches u but u does not reach back, a rune into v\'s side also feeds u. If they reach each other, one rune feeds both, so only the smallest point counts.', 'reach[v][u] says v reaches u; !reach[u][v] says u cannot reach back; v < u breaks the tie inside a loop.', 'Without the tie-break every point of a loop would be counted.', 'Finding source components from a reachability table.'),
      N(44, 'Marks u as not counted.', 'Some other point already stands for u\'s rune.', 'Sets first to false.', 'Breaking out of the loop here would save a few checks.', 'Failing an "all of" check.'),
      N(47, 'Checks whether u survived every comparison.', 'Then u is the smallest point of an unlit group with nothing unlit upstream.', 'Reads the flag first.', 'Adding inside the inner loop would count before all checks ran.', 'Acting on a verdict.'),
      N(48, 'Counts one new rune, aimed at u.', 'A rune from any crystal into u feeds u\'s whole group and everything below it.', 'added grows by one.', 'Recording u would also tell where to place the rune.', 'Counting the chosen items.'),
      N(51, 'Returns the number of new runes needed.', 'Every unfed source group got exactly one rune, and fewer cannot work.', 'Reads the counter added.', 'Returning the list of target points answers a different question.', 'The end of a counting scan.'),
    ],
    complexity: { time: 'O(n · (n + m) + n²)', space: 'O(n²)', reason: 'One walk of up to n + m work from each of the n points fills the n × n table; the final judging compares every pair of points.' },
  },
  optimal: {
    name: 'Light from the crystals, then add runes in reverse finishing order',
    idea: 'Spread magic from every crystal and mark what it reaches. Among the unlit points, a depth-first search records the order in which points finish; the point that finishes last sits in a group nothing unlit feeds. Taking points from last-finished to first, each one still unlit gets a new rune and spreads its magic, which also lights everything downstream.',
    watch: ['lit', 'done', 'order', 'stack', 'u', 'v', 'x', 'w', 'y', 'k', 'added'],
    listing: `function solve({ n, crystals, runes }) {
  const adj = Array.from({ length: n }, () => []);
  let u = 0;
  let v = 0;
  let x = 0;
  for ([u, v] of runes) {
    adj[u].push(v);
  }
  const lit = new Array(n).fill(false);
  const done = new Array(n).fill(false);
  const order = [];
  let stack = [];
  let added = 0;
  let k = 0;
  function light(start) {
    lit[start] = true;
    stack = [start];
    while (stack.length > 0) {
      u = stack.pop();
      for (v of adj[u]) {
        if (!lit[v]) {
          lit[v] = true;
          stack.push(v);
        }
      }
    }
  }
  function finish(w) {
    done[w] = true;
    for (const y of adj[w]) {
      if (!lit[y] && !done[y]) {
        finish(y);
      }
    }
    order.push(w);
  }
  for (x of crystals) {
    if (!lit[x]) {
      light(x);
    }
  }
  for (x = 0; x < n; x++) {
    if (!lit[x] && !done[x]) {
      finish(x);
    }
  }
  for (k = order.length - 1; k >= 0; k--) {
    x = order[k];
    if (!lit[x]) {
      added++;
      light(x);
    }
  }
  return added;
}`,
    notes: [
      header,
      N(2, 'Creates one empty list of outgoing runes per point.', 'Both the spreading and the ordering walk follow runes forward.', 'Array.from with a function makes n separate arrays.', 'fill([]) would put the same array in every slot.', 'Turning a list of one-way links into something you can walk.'),
      N(3, 'Declares u, the point being expanded while magic spreads.', 'Declared once so the picture can show it at every step.', 'Assigned by the loops below.', 'A const inside each loop would hide it from the trace between passes.', 'Keeping a loop variable visible for tracing.'),
      N(4, 'Declares v, the point a rune leads to.', 'The spreading loop reads each rune\'s far end into it.', 'Assigned by the loops below.', 'Reading rune[1] each time would be less readable.', 'Keeping a loop variable visible for tracing.'),
      N(5, 'Declares x, the crystal or point the outer loops are on.', 'Three outer loops use a "current point" in turn.', 'Assigned by the loops below.', 'Separate names per loop would add lines without new meaning.', 'Keeping a loop variable visible for tracing.'),
      N(6, 'Walks the runes in the order they were typed.', 'Each rune becomes an entry in its start point\'s list.', 'Destructuring names the ends u and v.', 'Order affects only the walk order, never the count.', 'Loading a directed graph from an edge list.'),
      N(7, 'Records that magic at u flows on to v.', 'Runes are one-way, so only u\'s list gets v.', 'push appends v to adj[u].', 'A two-way list would let magic flow backwards, which is wrong.', 'Building forward adjacency lists.'),
      N(9, 'Marks every point as not yet lit.', 'A lit point receives magic from a crystal or from a rune already added.', 'fill(false) gives n flags.', 'A Set of lit points would work; flags index faster.', 'Tracking which nodes the sources cover.'),
      N(10, 'Marks every point as not yet finished by the ordering walk.', 'The ordering walk must visit each unlit point once.', 'fill(false) gives n flags.', 'Reusing lit for this would mix two different meanings.', 'Visited flags for a depth-first search.'),
      N(11, 'Starts the finishing order, empty.', 'A point is appended when every point it leads to has been finished.', 'An array filled by push.', 'A stack of points works the same: read it from the back.', 'Recording DFS finishing times.'),
      N(12, 'Declares the stack used while magic spreads.', 'Spreading is an iterative depth-first walk.', 'Reassigned at the start of every spread.', 'A queue would light the same points in a different order.', 'Iterative graph search without recursion.'),
      N(13, 'Starts the count of new runes at 0.', 'This count is the answer.', 'Grows by one per rune added.', 'Collecting target points in a list would also show where to add them.', 'Counting the chosen items.'),
      N(14, 'Declares k, the position in the finishing order.', 'The last loop reads the order from the back.', 'Assigned by that loop.', 'Reversing the order array first would allow a for…of instead.', 'Keeping a loop variable visible for tracing.'),
      N(15, 'Defines light(start): put magic at start and spread it along every rune.', 'Both the crystals and every new rune\'s target spread magic the same way.', 'A helper called once per crystal and once per added rune.', 'Copying the walk twice would repeat the same lines.', 'Flood-filling the nodes reachable from a source.'),
      N(16, 'Marks the start point as lit.', 'Magic placed here is here.', 'Sets lit[start] to true.', 'Marking it on pop would let it be pushed twice.', 'Seeding a search.'),
      N(17, 'Puts the start point on the stack.', 'The spread grows from here.', 'A one-element array.', 'A recursive call per point would also work.', 'Seeding an iterative DFS.'),
      N(18, 'Keeps spreading while points remain to expand.', 'An empty stack means everything reachable is lit.', 'Checks the stack length.', 'A for loop cannot know how many points will be found.', 'The main loop of an iterative search.'),
      N(19, 'Takes the next point u off the stack.', 'Its runes carry the magic further.', 'pop removes the most recently pushed point.', 'shift would give breadth-first order with the same result.', 'Depth-first expansion.'),
      N(20, 'Looks at each point v that a rune from u leads to.', 'Magic at u flows along every one of its runes.', 'for…of over adj[u].', 'Scanning all runes would cost the full list per point.', 'Following outgoing edges.'),
      N(21, 'Checks whether v is still unlit.', 'A lit point has already spread its magic; pushing it again would loop forever.', 'Reads the flag lit[v].', 'Checking on pop also works, with a bigger stack.', 'Avoiding repeat visits in a search.'),
      N(22, 'Lights point v as well.', 'Magic from u arrives at v.', 'Sets lit[v] to true.', 'Delaying the mark could push v several times.', 'Recording a newly reached node.'),
      N(23, 'Pushes v so its runes are followed too.', 'Points beyond v receive the magic as well.', 'push appends v to the stack.', 'A recursive call here would follow v at once.', 'Growing the search frontier.'),
      N(28, 'Defines finish(w): a depth-first walk over unlit points that records w once everything after it is done.', 'The point finished last is in a group no unlit point feeds, so it must get a rune.', 'It recurses into unlit, unvisited neighbours and appends w at the end.', 'Tarjan\'s or Kosaraju\'s algorithm would find the groups explicitly, with more code.', 'Ordering a graph so that sources come first (the first half of Kosaraju).'),
      N(29, 'Marks w as visited by the ordering walk.', 'Each unlit point is ordered once.', 'Sets done[w] to true.', 'Marking after the loop would let a cycle recurse forever.', 'Visited flags in a recursive DFS.'),
      N(30, 'Looks at each point y that a rune from w leads to.', 'Points after w must finish before w does.', 'for…of over adj[w].', 'Visiting in another order changes the order array, not the answer.', 'Following outgoing edges in a DFS.'),
      N(31, 'Checks that y is unlit and not yet visited.', 'Lit points need nothing, and visited ones are already being handled.', 'Two flags must both be false.', 'Including lit points would only add useless work.', 'Restricting a search to the part still to solve.'),
      N(32, 'Walks on into y.', 'y and everything after it finish before w.', 'A recursive call; it returns once y is finished.', 'An explicit stack would avoid recursion depth limits on large graphs.', 'Recursive depth-first search.'),
      N(35, 'Records that w is finished.', 'Every point w leads to is already in the order, so w comes after them.', 'push appends w to order.', 'Recording on entry instead would give a preorder, which does not put sources last.', 'Recording a DFS finishing time.'),
      N(37, 'Goes through every crystal point x.', 'Each crystal spreads magic before any rune is added.', 'for…of over crystals.', 'Pushing all crystals on one stack is the same multi-source spread.', 'Starting a multi-source search.'),
      N(38, 'Checks whether this crystal is still unlit.', 'Another crystal may already have reached it; spreading again would find nothing new.', 'Reads the flag lit[x].', 'Calling light anyway would be harmless but wasteful.', 'Skipping sources already covered.'),
      N(39, 'Spreads magic from crystal x.', 'Everything downstream of a crystal needs no new rune.', 'Calls the helper light(x).', 'One call per crystal keeps the spreading code in one place.', 'Flood-filling from a source.'),
      N(42, 'Looks at every point x for the ordering walk.', 'Every unlit point must appear in the finishing order.', 'x runs from 0 to n − 1.', 'Starting only at points with no incoming rune would miss loops.', 'Starting a DFS from every unvisited node.'),
      N(43, 'Checks that x is unlit and not yet ordered.', 'Only unlit points matter, and each is ordered once.', 'Two flags must both be false.', 'Including lit points would not change the answer, only the work.', 'Restricting a search to the part still to solve.'),
      N(44, 'Orders x and everything unlit after it.', 'The walk appends points as they finish.', 'Calls finish(x).', 'An iterative version needs an explicit stack of iterators.', 'Kicking off a DFS from a new root.'),
      N(47, 'Takes the points from last finished to first finished.', 'The last-finished unlit point lies in a group nothing unlit feeds.', 'k runs down from the end of order.', 'Reading the order forwards would add runes to downstream points first and overcount.', 'Processing nodes in reverse finishing order.'),
      N(48, 'Reads the point x at position k.', 'It is the next candidate for a new rune.', 'A plain array read.', 'Popping from order would do the same and empty it.', 'Reading the next item of an ordering.'),
      N(49, 'Checks whether x is still unlit.', 'If magic from an earlier rune reached it, it needs nothing.', 'Reads the flag lit[x].', 'Without this check every point would get a rune.', 'Skipping covered nodes.'),
      N(50, 'Counts one new rune, from a crystal into x.', 'Nothing lit can reach x, so x must be fed directly.', 'added grows by one.', 'Recording x would also say where the rune goes.', 'Counting a chosen item.'),
      N(51, 'Spreads magic from x.', 'Everything x reaches is now fed by this same rune.', 'Calls the helper light(x).', 'Lighting only x would make later downstream points count again.', 'Covering a node and its descendants.'),
      N(54, 'Returns the number of new runes.', 'Each counted point headed a group nothing else could feed, so none can be saved.', 'Reads the counter added.', 'Returning the points chosen answers a different question.', 'The end of a greedy covering pass.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'Each point is lit once and ordered once, and each rune is followed a constant number of times. The lists, flags, order and stack take O(n + m).' },
  },
  teaching: {
    statement: 'A magic circle has n points, numbered 0 to n − 1. Some points hold a crystal. One-way runes join pairs of points: a rune [a, b] carries magic from a to b. Magic starts at every crystal and flows along runes as far as it can. You may add new one-way runes. Return the fewest new runes needed so that magic reaches every point.',
    inputFormat: 'n: the number of points. crystals: the points that hold a crystal, all different. runes: one-way pairs like 2-5 (from 2 to 5), separated by commas.',
    outputFormat: 'One whole number: the smallest count of new runes that makes every point receive magic.',
    intuition: 'A new rune should start at a crystal and end at some point, and it feeds that point plus everything downstream. So only the unlit groups that nothing unlit feeds need a rune each: a group whose points all reach each other (a loop) is fed by one rune, and every unlit point below such a group is fed for free. The answer is the number of such top unlit groups.',
    bruteForce: 'Fill an n × n "reaches" table with one walk per point, light what the crystals reach, then count an unlit point when nothing unlit upstream exists and it is the smallest point of its loop: O(n · (n + m) + n²).',
    optimal: 'Spread magic from the crystals; order the unlit points by depth-first finishing time; walk that order backwards and give a rune to every point still unlit, spreading its magic each time: O(n + m).',
    edgeCases: [
      'Every point already lit → 0.',
      'A loop of unlit points needs only one rune, not one per point.',
      'An unlit chain a → b → c needs one rune at a, not three.',
      'Every point holds a crystal → 0, whatever the runes are.',
    ],
    mistakes: [
      'Counting unlit points with no incoming rune: a loop of unlit points has incoming runes but still needs one rune.',
      'Taking points in plain number order and giving each unlit one a rune, which overcounts when a downstream point has a smaller number.',
      'Treating runes as two-way when spreading magic.',
    ],
    hints: [
      'If you add a rune into point p, which other points become lit for free?',
      'When can one rune feed several points that do not feed each other? When can it feed a whole loop?',
      'Which unlit point can you be sure nothing unlit feeds? Think about depth-first finishing order.',
    ],
    interview: 'Reframe as "cover every node from sources": after removing what the crystals reach, the answer is the number of source strongly connected components left. Explain why one rune per such component suffices and is needed, then give the O(n + m) reverse-finishing-order sweep (or Tarjan/Kosaraju plus in-degree counting on the condensed graph).',
  },
  examples: [
    { name: 'A loop and two separate starts', raw: { n: '7', crystals: '0', runes: '0-1, 2-3, 3-2, 4-5, 6-5' }, why: 'Points 2 and 3 form a loop that one rune feeds; 4 and 6 both lead into 5 but nothing feeds them, so they need one rune each: 3.' },
    { name: 'Everything already lit', raw: { n: '4', crystals: '2', runes: '2-0, 0-1, 1-3' }, why: 'The crystal at 2 reaches every point along one chain, so no rune is needed: 0.' },
    { name: 'Two lonely points', raw: { n: '3', crystals: '1', runes: '0-1' }, why: 'The rune leads into the crystal, not out of it, so points 0 and 2 each need their own rune: 2.' },
    { name: 'A chain into a loop', raw: { n: '6', crystals: '5', runes: '0-1, 1-2, 2-1, 3-0, 4-3' }, why: 'Points 0 to 4 are all unlit, but point 4 feeds the whole chain and the loop 1-2, so one rune at 4 is enough: 1. Numbering order would wrongly pick 0 first.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const pts = Array.from({ length: n }, (_, i) => i).sort(() => rand() - 0.5);
    const crystals = pts.slice(0, randInt(rand, 1, Math.min(n, rand() < 0.8 ? 2 : n)));
    const keys = new Set<string>();
    const runes: Edge[] = [];
    const want = randInt(rand, 0, MAX_RUNES);
    for (let t = 0; t < want * 3 && runes.length < want; t++) {
      const a = randInt(rand, 0, n - 1);
      const b = randInt(rand, 0, n - 1);
      if (a === b || keys.has(`${S(a)}>${S(b)}`)) continue;
      keys.add(`${S(a)}>${S(b)}`);
      runes.push([a, b]);
    }
    return { n: S(n), crystals: crystals.join(', '), runes: edgeText(runes) };
  },
});
