import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly equations: string[][];
  readonly values: number[];
}

const MAX_EQ = 8;
const EPS = 1e-5;

/** One "A B value" per line (or separated by semicolons): A / B = value. */
function equationLines(raw: string | undefined): Parsed<In> {
  const parts = (raw ?? '').split(/[;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length === 0) return err('equations', 'Enter at least one equation: two names and a value, like x y 2.5 (meaning x / y = 2.5).');
  if (parts.length > MAX_EQ) return err('equations', `${S(parts.length)} equations is over the limit of ${S(MAX_EQ)}.`);
  const equations: string[][] = [];
  const values: number[] = [];
  for (const [i, p] of parts.entries()) {
    const m = /^([a-z]{1,5})[\s,]+([a-z]{1,5})[\s,]+(\d+(?:\.\d{1,2})?)$/.exec(p);
    if (m === null) return err('equations', `Equation ${S(i + 1)} ("${p}") should be two names of 1–5 lowercase letters and a number with at most 2 decimals, like x y 2.5.`);
    const v = Number(m[3]);
    if (!(v > 0) || v > 10) return err('equations', `Equation ${S(i + 1)}: the value ${m[3] ?? ''} must be above 0 and at most 10.`);
    equations.push([m[1] ?? '', m[2] ?? '']);
    values.push(v);
  }
  return { ok: true, input: { equations, values } };
}

const header = solveNote(
  'returns true if some equation disagrees with what the earlier ones already imply, and false if they all fit together',
  'equations (pairs of names A, B) and values (A / B for each pair)',
  'A plain function is enough; the names are kept in Maps because they are strings.',
  'Checking that a table of exchange rates, unit conversions or gear ratios is consistent.',
);

const fmt = (x: unknown): string => (typeof x === 'number' ? S(Math.round(x * 10000) / 10000) : S(x));

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const i = typeof v['i'] === 'number' && v['i'] < input.values.length ? v['i'] : null;
  const hot = typeof v['a'] === 'string' && v['a'] !== '' ? v['a'] : null;
  const rows: Array<[string, string]> = [];
  if (v['parent'] instanceof Map) {
    const ratio = v['ratio'] instanceof Map ? (v['ratio'] as Map<string, number>) : new Map<string, number>();
    for (const [k, p] of v['parent'] as Map<string, string>) rows.push([k, p === k ? 'root' : `${p} × ${fmt(ratio.get(k))}`]);
  } else if (v['adj'] instanceof Map) {
    for (const [k, list] of v['adj'] as Map<string, unknown[]>) rows.push([k, list.map((e) => (Array.isArray(e) ? `${S(e[0])} (${fmt(e[1])})` : '')).join(', ') || 'none']);
  }
  return hashViz(input.values, rows, i, hot, null);
}

export const checkForContradictionsInEquations = problem<In, boolean>({
  id: 'check-for-contradictions-in-equations',
  title: 'Check for Contradictions in Equations',
  source: restCredit(537, 'Check for Contradictions in Equations', [
    tufPage('check-the-contradictions-in-equations', 'Check the Contradictions in Equations'),
    doocs(2307, 'Check for Contradictions in Equations'),
    leetcode('check-for-contradictions-in-equations', 2307, 'Check for Contradictions in Equations'),
  ]),
  family: 'graph',
  catalogueIds: ['t0537'],
  fields: [
    { name: 'equations', label: 'Equations', hint: `One per line: name, name, value (like x y 2.5, meaning x / y = 2.5). Names are 1–5 lowercase letters; values above 0 and at most 10, up to 2 decimals. Up to ${S(MAX_EQ)} lines.`, multiline: true },
  ],
  limits: `1–${S(MAX_EQ)} equations; names of 1–5 lowercase letters; values above 0, at most 10, with up to 2 decimals. Two ratios count as equal when they differ by less than 0.00001. (The original allows 100 equations; this size keeps every step visible.)`,
  parse(raw): Parsed<In> {
    return equationLines(raw['equations']);
  },
  oracle({ equations, values }) {
    const nbr = new Map<string, Array<[string, number]>>();
    equations.forEach(([a = '', b = ''], k) => {
      const v = values[k] ?? 1;
      nbr.set(a, [...(nbr.get(a) ?? []), [b, 1 / v]]);
      nbr.set(b, [...(nbr.get(b) ?? []), [a, v]]);
    });
    const val = new Map<string, number>();
    for (const start of nbr.keys()) {
      if (val.has(start)) continue;
      val.set(start, 1);
      const todo = [start];
      while (todo.length > 0) {
        const x = todo.shift() ?? '';
        for (const [y, f] of nbr.get(x) ?? []) {
          if (!val.has(y)) {
            val.set(y, (val.get(x) ?? 1) * f);
            todo.push(y);
          }
        }
      }
    }
    return equations.some(([a = '', b = ''], k) => Math.abs((val.get(a) ?? 1) / (val.get(b) ?? 1) - (values[k] ?? 1)) >= EPS);
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Search the graph of earlier equations before adding each one',
    idea: 'Treat names as nodes and each equation A / B = v as two edges: A to B with factor v and B to A with factor 1/v. Before adding an equation, search from A through the edges so far, multiplying factors; if B is reached, the product is the ratio the earlier equations force, and it must match the new value.',
    watch: ['adj', 'i', 'a', 'b', 'found', 'stack', 'seen', 'top', 'edge'],
    listing: `function solve({ equations, values }) {
  const adj = new Map();
  let i = 0;
  let a = '';
  let b = '';
  let found = -1;
  let stack = [];
  let seen = new Set();
  let top = [];
  let edge = [];
  for (i = 0; i < equations.length; i++) {
    [a, b] = equations[i];
    found = -1;
    stack = [[a, 1]];
    seen = new Set([a]);
    while (stack.length > 0) {
      top = stack.pop();
      if (top[0] === b) {
        found = top[1];
        break;
      }
      for (edge of adj.get(top[0]) ?? []) {
        if (!seen.has(edge[0])) {
          seen.add(edge[0]);
          stack.push([edge[0], top[1] * edge[1]]);
        }
      }
    }
    if (found !== -1 && Math.abs(found - values[i]) >= 1e-5) {
      return true;
    }
    if (!adj.has(a)) {
      adj.set(a, []);
    }
    if (!adj.has(b)) {
      adj.set(b, []);
    }
    adj.get(a).push([b, values[i]]);
    adj.get(b).push([a, 1 / values[i]]);
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Creates adj, each name\'s list of [neighbour, factor] edges.', 'The equations so far form a graph that can be searched for implied ratios.', 'A Map, because the nodes are names rather than numbers.', 'Numbering the names first would allow plain arrays.', 'Building a weighted graph from relations.'),
      N(3, 'Declares i, the equation being checked.', 'Declared before the loop so the trace can show it.', 'Starts at 0; the loop sets it.', 'let inside the for header would hide it from the trace.', 'Keeping loop variables visible for tracing.'),
      N(4, 'Declares a, the top name of the equation.', 'The equation says a / b = value.', 'Starts as an empty string.', 'Reading equations[i][0] each time works but is harder to read.', 'Keeping loop values visible for tracing.'),
      N(5, 'Declares b, the bottom name of the equation.', 'The search looks for b starting from a.', 'Starts as an empty string.', 'The same reason as a applies.', 'Keeping loop values visible for tracing.'),
      N(6, 'Declares found, the ratio a / b implied by earlier equations.', '-1 means "no earlier path from a to b"; real ratios are always positive.', 'Starts at -1, the not-found value.', 'null would also work as "not found".', 'A sentinel for a search result.'),
      N(7, 'Declares stack, the names waiting to be expanded.', 'A depth-first search walks the graph.', 'Each entry is [name, a / name].', 'A queue (breadth-first) finds the same ratio.', 'The stack of an iterative depth-first search.'),
      N(8, 'Declares seen, the names already reached.', 'Each name is expanded once, so cycles cannot loop forever.', 'A Set of names, checked in O(1).', 'A Map from name to ratio would also record the values.', 'Visited set of a graph search.'),
      N(9, 'Declares top, the name being expanded.', 'Its edges are followed next.', 'Holds [name, ratio from a].', 'Two separate variables would also work.', 'Keeping loop values visible for tracing.'),
      N(10, 'Declares edge, the edge being followed.', 'Each edge leads to a neighbour with a factor.', 'Holds [neighbour, factor].', 'for (const edge of …) would hide it from the trace.', 'Keeping loop values visible for tracing.'),
      N(11, 'Takes the equations one at a time, in order.', 'Each one is checked against all the earlier ones.', 'i runs from 0 to the last equation.', 'Adding all and checking at the end works too, but needs a different check.', 'Validating items as they arrive.'),
      N(12, 'Reads the two names of equation i.', 'a / b is the ratio being stated.', 'Array destructuring into the existing a and b.', 'Reading equations[i][0] and [1] separately is the same.', 'Unpacking a pair.'),
      N(13, 'Resets found: no implied ratio yet.', 'The new search has found nothing yet.', 'Sets found back to -1.', 'Forgetting this would reuse the last equation\'s ratio.', 'Resetting a search result.'),
      N(14, 'Starts the search at a with ratio 1.', 'a / a is 1, the starting product.', 'A one-entry stack [[a, 1]].', 'A recursive search would carry the ratio as an argument.', 'Seeding a weighted graph search.'),
      N(15, 'Marks a as seen.', 'The search must not come back to a.', 'A new Set holding a.', 'Clearing the old set would work too.', 'Starting a visited set.'),
      N(16, 'Keeps going while names are waiting.', 'An empty stack means everything reachable from a has been tried.', 'stack.length > 0 means work remains.', 'A recursive search ends when its calls return.', 'The main loop of an iterative depth-first search.'),
      N(17, 'Takes the most recently added name.', 'Any order finds the same ratio, since all paths agree up to this point.', 'stack.pop() returns the last entry.', 'shift() would make it breadth-first.', 'Popping in depth-first search.'),
      N(18, 'Checks whether this name is b.', 'Reaching b means the earlier equations imply a value for a / b.', 'Compares the name with b.', 'Checking when pushing would stop one step sooner.', 'Detecting the target of a search.'),
      N(19, 'Records the implied ratio a / b.', 'It is the product of the factors along the path.', 'top[1] holds a / b at this point.', 'Returning it from a helper function would be the same.', 'Saving a search result.'),
      N(20, 'Stops the search.', 'One path is enough; every other path agrees, or an earlier check would have failed.', 'break leaves the while loop.', 'Letting the search run on wastes work.', 'Early exit from a search.'),
      N(22, 'Follows each edge leaving this name.', 'Each neighbour may lead on to b.', 'adj.get(…) ?? [] gives an empty list for a name with no edges yet.', 'Creating every name\'s list up front would remove the ?? [].', 'Expanding a node in a graph search.'),
      N(23, 'Checks the neighbour has not been reached.', 'Visiting a name twice could loop forever around a cycle.', 'A Set lookup with seen.has.', 'Allowing repeats would need a depth limit.', 'Avoiding revisits.'),
      N(24, 'Marks the neighbour as reached.', 'It must be pushed once.', 'seen.add puts the name in the set.', 'Marking on pop can push a name twice.', 'Marking on push.'),
      N(25, 'Pushes the neighbour with its ratio from a.', 'a / neighbour = (a / this) × (this / neighbour), the edge factor.', 'Multiplies the ratio so far by the edge factor.', 'Adding logarithms instead of multiplying avoids tiny rounding but reads worse.', 'Carrying a product along a path.'),
      N(29, 'Checks an implied ratio exists and differs from the stated value.', 'The values are decimals, so a tiny difference from rounding must be tolerated.', 'An absolute difference of 0.00001 or more counts as different.', 'Comparing with === would call rounding noise a contradiction.', 'Comparing floating-point numbers safely.'),
      N(30, 'Returns true: a contradiction was found.', 'The new equation disagrees with the earlier ones.', 'The literal true ends the whole function.', 'Collecting every contradiction would answer a different question.', 'Failing fast on the first bad item.'),
      N(32, 'Checks whether a has no edge list yet.', 'A new name needs an empty list before edges can be pushed.', 'Map.has answers whether the key exists.', 'Using ?? when pushing avoids the check but needs a set afterwards.', 'Creating map entries on first use.'),
      N(33, 'Gives a an empty edge list.', 'Its first edge is pushed below.', 'adj.set(a, []) stores a new empty list.', 'A default-dict type in other languages does this for free.', 'Creating map entries on first use.'),
      N(35, 'Checks whether b has no edge list yet.', 'b also needs a list for its reverse edge.', 'Map.has answers whether the key exists.', 'The same choice as for a applies here.', 'Creating map entries on first use.'),
      N(36, 'Gives b an empty edge list.', 'Its reverse edge is pushed below.', 'adj.set(b, []) stores a new empty list.', 'The same choice as for a applies here.', 'Creating map entries on first use.'),
      N(38, 'Adds the edge a → b with factor value.', 'From a, moving to b multiplies the ratio by a / b.', 'push appends [b, values[i]].', 'Skipping equations already implied would keep the graph a forest.', 'Storing a weighted relation.'),
      N(39, 'Adds the edge b → a with factor 1 / value.', 'The relation works both ways: b / a is the reciprocal.', 'push appends [a, 1 / values[i]].', 'Leaving it out would make some implied ratios unreachable.', 'Storing the reverse of a relation.'),
      N(41, 'Returns false: every equation fits the earlier ones.', 'No check failed, so the whole set is consistent.', 'The literal false.', 'Returning the solved values would answer a bigger question.', 'Passing a full validation.'),
    ],
    complexity: { time: 'O(m · (n + m))', space: 'O(n + m)', reason: 'Each of the m equations may search the whole graph of n names and up to 2m edges built so far; the graph itself takes O(n + m) memory.' },
  },
  optimal: {
    name: 'Weighted union-find',
    idea: 'Keep the names in union-find trees where every name stores its ratio to its parent. Walking up to the root multiplies those ratios, giving name / root. If a and b share a root, a / b is fixed already and must match the value; otherwise join the two trees, choosing the new link\'s ratio so the equation holds.',
    watch: ['parent', 'ratio', 'size', 'i', 'a', 'b', 'name', 'ra', 'rb', 'wa', 'wb'],
    listing: `function solve({ equations, values }) {
  const parent = new Map();
  const ratio = new Map();
  const size = new Map();
  let i = 0;
  let a = '';
  let b = '';
  let ra = '';
  let rb = '';
  let wa = 1;
  let wb = 1;
  let name = '';
  for (i = 0; i < equations.length; i++) {
    [a, b] = equations[i];
    for (name of [a, b]) {
      if (!parent.has(name)) {
        parent.set(name, name);
        ratio.set(name, 1);
        size.set(name, 1);
      }
    }
    ra = a;
    wa = 1;
    while (parent.get(ra) !== ra) {
      wa *= ratio.get(ra);
      ra = parent.get(ra);
    }
    rb = b;
    wb = 1;
    while (parent.get(rb) !== rb) {
      wb *= ratio.get(rb);
      rb = parent.get(rb);
    }
    if (ra === rb) {
      if (Math.abs(wa / wb - values[i]) >= 1e-5) {
        return true;
      }
    } else if (size.get(ra) < size.get(rb)) {
      parent.set(ra, rb);
      ratio.set(ra, values[i] * wb / wa);
      size.set(rb, size.get(rb) + size.get(ra));
    } else {
      parent.set(rb, ra);
      ratio.set(rb, wa / (values[i] * wb));
      size.set(ra, size.get(ra) + size.get(rb));
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Creates parent, each name\'s parent in its tree.', 'Names linked by equations end up in one tree with one root.', 'A Map, because the names are strings.', 'Numbering the names first would allow plain arrays.', 'The parent table of union-find.'),
      N(3, 'Creates ratio, each name divided by its parent.', 'Multiplying ratios up a path gives name / root.', 'A Map from name to number; a root\'s ratio is 1.', 'Storing name / root directly would need updating whole trees on every join.', 'The weights of weighted union-find.'),
      N(4, 'Creates size, the number of names in each root\'s tree.', 'Hanging the smaller tree under the larger keeps the trees shallow.', 'A Map from root to count.', 'Path compression is the other common way to keep trees shallow.', 'Union by size in union-find.'),
      N(5, 'Declares i, the equation being processed.', 'Declared before the loop so the trace can show it.', 'Starts at 0; the loop sets it.', 'let inside the for header would hide it from the trace.', 'Keeping loop variables visible for tracing.'),
      N(6, 'Declares a, the top name of the equation.', 'The equation says a / b = value.', 'Starts as an empty string.', 'Reading equations[i][0] each time is harder to read.', 'Keeping loop values visible for tracing.'),
      N(7, 'Declares b, the bottom name of the equation.', 'Its root and ratio are found like a\'s.', 'Starts as an empty string.', 'The same reason as a applies.', 'Keeping loop values visible for tracing.'),
      N(8, 'Declares ra, the walk from a up to its root.', 'At the end of the walk it holds a\'s root.', 'Starts as an empty string.', 'A find function returning [root, ratio] would hide the walk.', 'Keeping loop values visible for tracing.'),
      N(9, 'Declares rb, the walk from b up to its root.', 'At the end of the walk it holds b\'s root.', 'Starts as an empty string.', 'The same choice as for ra applies.', 'Keeping loop values visible for tracing.'),
      N(10, 'Declares wa, the product a / ra.', 'It is built up step by step during the walk.', 'Starts at 1, the empty product.', 'Adding logarithms instead would turn products into sums.', 'Carrying a product along a path.'),
      N(11, 'Declares wb, the product b / rb.', 'It is built up step by step during the walk.', 'Starts at 1, the empty product.', 'The same choice as for wa applies.', 'Carrying a product along a path.'),
      N(12, 'Declares name, used to register new names.', 'Both names of an equation may be new.', 'Starts as an empty string.', 'Two copies of the registration lines would also work.', 'Keeping loop values visible for tracing.'),
      N(13, 'Takes the equations one at a time, in order.', 'Each one is checked against the earlier ones, then merged.', 'i runs from 0 to the last equation.', 'Processing in another order gives the same true/false answer.', 'Validating items as they arrive.'),
      N(14, 'Reads the two names of equation i.', 'a / b is the ratio being stated.', 'Array destructuring into the existing a and b.', 'Reading equations[i][0] and [1] separately is the same.', 'Unpacking a pair.'),
      N(15, 'Visits a, then b, to register them if new.', 'A name seen for the first time needs its own one-name tree.', 'for…of over a two-entry array.', 'Writing the three lines twice also works.', 'Creating union-find entries on first use.'),
      N(16, 'Checks whether this name is new.', 'Known names already sit in a tree.', 'Map.has answers whether the name is stored.', 'Creating every name up front needs an extra pass.', 'Creating entries on first use.'),
      N(17, 'Makes the name its own parent: a root.', 'Alone, it is the root of a one-name tree.', 'parent.set(name, name).', 'Using null for "no parent" needs extra checks in the walks.', 'Making a new union-find set.'),
      N(18, 'Sets its ratio to its parent (itself) to 1.', 'name / name is 1.', 'ratio.set(name, 1) stores the empty product.', 'Leaving it unset would break the product in the walks.', 'Making a new weighted set.'),
      N(19, 'Sets its tree size to 1.', 'The new tree holds just this name.', 'size.set(name, 1) stores the count.', 'Rank (tree height) instead of size works the same way.', 'Union by size in union-find.'),
      N(22, 'Starts the walk up from a.', 'a\'s root decides which tree it is in.', 'ra begins at a itself.', 'A recursive find would start the same way.', 'The find step of union-find.'),
      N(23, 'Starts the product a / ra at 1.', 'Nothing has been multiplied yet.', 'A plain assignment.', 'Forgetting it would carry over the last equation\'s product.', 'Starting a running product.'),
      N(24, 'Climbs while ra is not a root.', 'A root is its own parent.', 'Compares parent.get(ra) with ra.', 'Stopping one step early would miss the top link.', 'The find loop of union-find.'),
      N(25, 'Multiplies in ra\'s ratio to its parent.', 'a / parent = (a / ra) × (ra / parent).', 'wa *= ratio.get(ra) grows the product.', 'Path compression would also rewrite ra\'s parent to the root here.', 'Accumulating weights on the way up.'),
      N(26, 'Steps up to the parent.', 'The walk continues towards the root.', 'ra = parent.get(ra) moves one level up.', 'A recursive call would do the same.', 'Climbing a union-find tree.'),
      N(28, 'Starts the walk up from b.', 'b\'s root decides which tree it is in.', 'rb begins at b itself.', 'The same as the walk from a.', 'The find step of union-find.'),
      N(29, 'Starts the product b / rb at 1.', 'Nothing has been multiplied yet.', 'A plain assignment.', 'Forgetting it would carry over the last product.', 'Starting a running product.'),
      N(30, 'Climbs while rb is not a root.', 'A root is its own parent.', 'Compares parent.get(rb) with rb.', 'The same loop as for a.', 'The find loop of union-find.'),
      N(31, 'Multiplies in rb\'s ratio to its parent.', 'b / parent = (b / rb) × (rb / parent).', 'wb *= ratio.get(rb) grows the product.', 'The same choice as for a applies.', 'Accumulating weights on the way up.'),
      N(32, 'Steps up to the parent.', 'The walk continues towards the root.', 'rb = parent.get(rb) moves one level up.', 'A recursive call would do the same.', 'Climbing a union-find tree.'),
      N(34, 'Checks whether a and b already share a root.', 'Then earlier equations already fix a / b = (a / root) / (b / root).', 'Compares the two roots.', 'Comparing the names a and b themselves would miss indirect links.', 'Testing whether two items are connected.'),
      N(35, 'Checks the fixed ratio wa / wb against the stated value.', 'The values are decimals, so rounding noise below 0.00001 is tolerated.', 'Math.abs of the difference, compared with 1e-5 (equal means less than it).', 'Comparing with === would flag 0.3 × 0.1 against 0.03 as a contradiction.', 'Comparing floating-point numbers safely.'),
      N(36, 'Returns true: a contradiction was found.', 'This equation disagrees with what the earlier ones fix.', 'The literal true ends the function.', 'Collecting all contradictions answers a different question.', 'Failing fast on the first bad item.'),
      N(38, 'Otherwise, checks whether a\'s tree is the smaller one.', 'The smaller tree is hung under the larger to keep walks short.', 'Compares the two root sizes.', 'Always hanging ra under rb works but can build long chains.', 'Union by size in union-find.'),
      N(39, 'Hangs a\'s root under b\'s root.', 'The two trees become one.', 'parent.set(ra, rb).', 'Hanging rb under ra is the other branch.', 'The union step of union-find.'),
      N(40, 'Sets the new link\'s ratio ra / rb so that a / b equals the value.', 'a = wa · ra and b = wb · rb, so ra / rb = value × wb / wa.', 'One multiplication and one division.', 'Getting the fraction upside down is the classic slip here.', 'Weighting a new union.'),
      N(41, 'Adds a\'s tree size into b\'s root.', 'rb\'s tree now holds both groups.', 'size.set(rb, sum of the two sizes).', 'Rank only grows when equal trees join.', 'Union by size in union-find.'),
      N(43, 'Hangs b\'s root under a\'s root.', 'a\'s tree is at least as large.', 'parent.set(rb, ra).', 'The mirror of the branch above.', 'The union step of union-find.'),
      N(44, 'Sets the new link\'s ratio rb / ra so that a / b equals the value.', 'rb / ra is the reciprocal of value × wb / wa.', 'wa / (value × wb).', 'Getting the fraction upside down is the classic slip here.', 'Weighting a new union.'),
      N(45, 'Adds b\'s tree size into a\'s root.', 'ra\'s tree now holds both groups.', 'size.set(ra, sum of the two sizes).', 'Rank only grows when equal trees join.', 'Union by size in union-find.'),
      N(48, 'Returns false: every equation fits.', 'No equation contradicted the ones before it.', 'The literal false.', 'Returning the ratio table would answer a bigger question.', 'Passing a full validation.'),
    ],
    complexity: { time: 'O(m log n)', space: 'O(n)', reason: 'Union by size keeps every tree O(log n) tall, so each of the m equations walks two short paths; the three Maps hold one entry per name. Adding path compression makes it nearly O(m).' },
  },
  teaching: {
    statement: 'You get a list of equations, each saying that one named quantity divided by another equals a given number (A / B = v). Decide whether the list contradicts itself: some equation must disagree with a ratio the others already force. Ratios that differ by less than 0.00001 count as equal.',
    inputFormat: 'equations: one per line, "A B v" meaning A / B = v. Names are 1–5 lowercase letters; v is above 0 and at most 10, with up to 2 decimals.',
    outputFormat: 'true if there is a contradiction somewhere in the list, false if all the equations can hold at the same time.',
    intuition: 'Think of names as nodes and each equation as a road with an exchange rate. Following roads multiplies the rates. A contradiction is a loop whose product is not 1, or equally, a new equation whose two names are already linked by a different rate.',
    bruteForce: 'Before adding each equation, search the graph of earlier equations from A to B multiplying factors; compare the product with the stated value: O(m · (n + m)).',
    optimal: 'Weighted union-find: each name stores its ratio to its parent; finding the root gives name / root. Same root → compare; different roots → join with the right ratio. With union by size: O(m log n).',
    edgeCases: ['A single equation can never contradict itself (unless both names are the same and the value is not 1).', 'One-letter names are allowed.', 'Rounding: 0.3 × 0.1 is 0.030000000000000002 in floating point, so an exact comparison with 0.03 would wrongly say "contradiction".', 'Repeated equations with the same value are fine; with a different value they contradict.'],
    mistakes: ['Comparing floating-point ratios with === instead of a tolerance.', 'Storing the new link\'s ratio upside down when joining two trees.', 'Forgetting the reverse edge (B / A = 1 / v) in the graph version.', 'Checking only direct repeats of a pair instead of ratios implied through other names.'],
    hints: ['If a / b = 2 and b / c = 3, what must a / c be?', 'What does a loop of equations have to multiply to?', 'Union-find can tell you if two names are already linked; what extra number would each name need to store?'],
    interview: 'This is the consistency check from "Evaluate Division". Explain the graph view first (BFS/DFS per equation), then weighted union-find with the ratio formula for joining. Mention the floating-point tolerance explicitly; interviewers look for it.',
  },
  examples: [
    { name: 'Rounding is not a contradiction', raw: { equations: 'pa qb 0.3\nqb rc 0.1\npa rc 0.03' }, why: 'The first two force pa / rc = 0.03, which floating point computes as 0.030000000000000002; with the tolerance it matches: false.' },
    { name: 'A loop that disagrees', raw: { equations: 'p q 2\nq r 0.5\nr p 1.5' }, why: 'p / q = 2 and q / r = 0.5 force p / r = 1, so r / p must be 1, not 1.5: true.' },
    { name: 'One equation', raw: { equations: 'ab cd 4.25' }, why: 'The smallest list: a single equation has nothing to disagree with, so false.' },
    { name: 'Smaller group joins the larger', raw: { equations: 'u v 4\nw u 0.25\nw v 1\nx y 2\nx w 8\ny u 1' }, why: 'w joins the u–v group; later the smaller x–y group is hung under it, so both branches of the join run; y / u then comes out as 1, so everything fits: false.' },
  ],
  generate(rand) {
    const pool = ['a', 'b', 'c', 'd', 'e', 'ab', 'bc', 'xyz'];
    const k = randInt(rand, 2, pool.length);
    const names = pool.slice(0, k);
    const worth = names.map(() => [1, 2, 4, 5, 10][randInt(rand, 0, 4)] ?? 1);
    const m = randInt(rand, 1, MAX_EQ);
    const lines: string[] = [];
    const bad = rand() < 0.45 ? randInt(rand, 0, m - 1) : -1;
    for (let e = 0; e < m; e++) {
      const x = randInt(rand, 0, k - 1);
      const y = (x + randInt(rand, 1, k - 1)) % k;
      let v = (worth[x] ?? 1) / (worth[y] ?? 1);
      if (e === bad) v = randInt(rand, 1, 1000) / 100;
      lines.push(`${names[x] ?? 'a'} ${names[y] ?? 'b'} ${S(Math.round(v * 100) / 100)}`);
    }
    return { equations: lines.join('\n') };
  },
});
