import { err } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { adjacency, edgeText, graphInput, graphViz, type Edge, type GraphIn } from '../../graph/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Say, type Vars } from '../kit.js';

/** For node v (0 to n − 1), the values of the copy's neighbours, in the copy's own order. */
type Out = number[][];

const MAX_N = 8;
const MAX_EDGES = 12;
const base = graphInput({ maxN: MAX_N, maxEdges: MAX_EDGES, directed: false, minN: 0 });

const header = solveNote(
  'builds a deep copy of a connected graph from node 0 and describes the copy as neighbour lists',
  'n (node count) and edges (pairs), from which the original node objects are built first',
  'A small Node class makes the graph out of real objects, so the copy has real objects to copy.',
  'Copying any object graph with cycles: undo snapshots, saved game worlds, duplicating a diagram.',
);

const numAt = (v: Vars, key: string): number | null => (typeof v[key] === 'number' ? v[key] : null);

function picture(v: Vars, input: GraphIn): Viz {
  const node = numAt(v, 'node.val');
  const nb = numAt(v, 'nb.val');
  const cur = numAt(v, 'cur.val');
  const next = numAt(v, 'next.val');
  const current = cur ?? node;
  const edge: Edge | null = cur !== null && next !== null && cur !== next ? [cur, next] : node !== null && nb !== null && node !== nb ? [node, nb] : null;
  const out = Array.isArray(v['out']) ? (v['out'] as unknown[]) : [];
  const settled = out.flatMap((x, i) => (Array.isArray(x) ? [i] : []));
  const made = numAt(v, 'copies.size') ?? numAt(v, 'copies.length') ?? 0;
  return graphViz(input.n, input.edges, { current, edge, settled, frontier: [`copies made: ${S(made)}`], frontierLabel: 'Copy' });
}

const returnsCopy: Say<GraphIn> = (_v, _input, r) => {
  const val = r !== null && typeof r === 'object' && 'val' in r ? (r as { val: unknown }).val : null;
  return `Returns the copy of node ${S(val)}, so the caller can link to it.`;
};

export const cloneGraph = problem<GraphIn, Out>({
  id: 'clone-graph',
  title: 'Clone Graph',
  source: restCredit(47, 'Clone Graph', [
    tufPage('clone-graph', 'Clone Graph'),
    doocs(133, 'Clone Graph'),
    leetcode('clone-graph', 133, 'Clone Graph'),
  ]),
  family: 'graph',
  catalogueIds: ['t0047'],
  fields: base.fields,
  limits: `0–${S(MAX_N)} nodes numbered 0 to n − 1, 0–${S(MAX_EDGES)} undirected edges, no self-loops or repeats, and every node reachable from node 0 (0 nodes = an empty graph). (The original allows 100 nodes numbered from 1; Odyssey numbers from 0 like its other graph problems.)`,
  parse(raw): Parsed<GraphIn> {
    const g = base.parse(raw);
    if (!g.ok) return g;
    const { n, edges } = g.input;
    if (n === 0) return g;
    const adj = adjacency(n, edges);
    const seen = new Set<number>([0]);
    const stack = [0];
    while (stack.length > 0) {
      const u = stack.pop() ?? 0;
      for (const w of adj[u] ?? []) {
        if (!seen.has(w)) {
          seen.add(w);
          stack.push(w);
        }
      }
    }
    for (let u = 0; u < n; u++) if (!seen.has(u)) return err('edges', `Node ${S(u)} cannot be reached from node 0. The graph must be connected, so add an edge that links it in.`);
    return g;
  },
  oracle({ n, edges }) {
    return adjacency(n, edges);
  },
  format: (o) => (o.length === 0 ? '(empty graph)' : o.map((l, v) => `${S(v)}: [${l.join(', ')}]`).join('; ')),
  pic: picture,
  brute: {
    name: 'List the nodes, copy them, then find each neighbour\'s copy by searching',
    idea: 'First collect every original node in a list (a breadth-first walk from node 0). Make one copy per original, in the same list order. Then, for each neighbour link of each original, search the list for the neighbour\'s position and link the copy at the same position. Correct, but each search scans the list, so the work grows like nodes × links.',
    watch: ['v', 'a', 'b', 'i', 'j', 'cur.val', 'next.val', 'originals.length', 'copies.length', 'out'],
    listing: `function solve({ n, edges }) {
  class Node {
    constructor(val) {
      this.val = val;
      this.neighbors = [];
    }
  }
  const nodes = [];
  const originals = [];
  const copies = [];
  const out = [];
  let v = 0;
  let a = 0;
  let b = 0;
  let i = 0;
  let j = 0;
  let cur = null;
  let next = null;
  for (v = 0; v < n; v++) {
    nodes.push(new Node(v));
  }
  for ([a, b] of edges) {
    nodes[a].neighbors.push(nodes[b]);
    nodes[b].neighbors.push(nodes[a]);
  }
  if (n === 0) {
    return out;
  }
  originals.push(nodes[0]);
  for (i = 0; i < originals.length; i++) {
    cur = originals[i];
    for (next of cur.neighbors) {
      if (!originals.includes(next)) {
        originals.push(next);
      }
    }
  }
  for (cur of originals) {
    copies.push(new Node(cur.val));
  }
  for (i = 0; i < originals.length; i++) {
    cur = originals[i];
    for (next of cur.neighbors) {
      j = 0;
      while (originals[j] !== next) {
        j++;
      }
      copies[i].neighbors.push(copies[j]);
    }
  }
  for (cur of copies) {
    out[cur.val] = cur.neighbors.map((x) => x.val);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Declares Node, the shape of one graph node.', 'The problem is about copying linked objects, so the graph is made of real objects that point at each other.', 'A class whose constructor sets a value and an empty neighbour list.', 'Plain object literals { val, neighbors } work the same; a class names the shape.', 'Modelling a graph as objects with references.'),
      N(3, 'Starts building one node with value val.', 'Every original node and every copy is made through this constructor.', 'new Node(val) runs it with this pointing at the fresh object.', 'A factory function returning an object literal would do the same.', 'Constructing an object.'),
      N(4, 'Stores the node\'s value.', 'Values are unique, so they name nodes in the answer.', 'this.val becomes val.', 'Using the array position instead of a stored value would tie the node to one list.', 'Setting a field in a constructor.'),
      N(5, 'Gives the node an empty neighbour list.', 'Links are added after all nodes exist, since a link needs both ends.', 'this.neighbors becomes a new empty array.', 'Sharing one array between nodes would mix their neighbours.', 'Setting a field in a constructor.'),
      N(8, 'Creates the list of original nodes, by value.', 'The input arrives as numbers; the original object graph is built from it first.', 'nodes[v] will be the original node with value v.', 'Building the graph inside the copy routine would blur original and copy.', 'Turning an edge list into an object graph.'),
      N(9, 'Creates the list of originals in the order they are discovered.', 'Each original\'s position in this list is also its copy\'s position in copies.', 'Filled by a breadth-first walk from node 0.', 'Using nodes directly would assume every node is reachable, which a real graph pointer does not tell you.', 'Recording a traversal order.'),
      N(10, 'Creates the list of copies, aligned with originals.', 'copies[i] is the copy of originals[i].', 'Filled once every original is known.', 'A Map from original to copy removes the need to search; that is the optimal approach.', 'Parallel arrays as a simple mapping.'),
      N(11, 'Creates the answer: for each value, the copy\'s neighbour values.', 'The test needs plain numbers, not objects that link back to each other.', 'out[v] will be a list of numbers.', 'Returning the copied root object would contain cycles that cannot be printed.', 'Turning an object graph back into plain data.'),
      N(12, 'Declares v, the value of the node being created.', 'Declaring loop variables up front keeps them readable on every trace step.', 'Starts at 0; the first loop runs it to n - 1.', 'A let in the for header is the usual style and works the same.', 'Declaring loop variables before a traced loop.'),
      N(13, 'Declares a, one end of the edge being linked.', 'Declared up front so the trace shows it on every step.', 'Starts at 0; the edge loop sets it.', 'const [a, b] in the loop header is the usual style.', 'Declaring loop variables before a traced loop.'),
      N(14, 'Declares b, the other end of the edge being linked.', 'Declared up front so the trace shows it on every step.', 'Starts at 0; the edge loop sets it.', 'const [a, b] in the loop header is the usual style.', 'Declaring loop variables before a traced loop.'),
      N(15, 'Declares i, a position in the originals list.', 'Declared up front so the trace shows it on every step.', 'Starts at 0; the walk and the linking loop move it.', 'A let in each for header is the usual style.', 'Declaring loop variables before a traced loop.'),
      N(16, 'Declares j, the position found by the search.', 'Declared up front so the trace shows it on every step.', 'Starts at 0; each search resets it.', 'indexOf would hide the search this approach is about.', 'Declaring loop variables before a traced loop.'),
      N(17, 'Declares cur, the node being worked on.', 'Declared up front so the trace can show cur.val on every step.', 'Starts as null; the loops set it.', 'A const in each loop is the usual style.', 'Declaring loop variables before a traced loop.'),
      N(18, 'Declares next, the neighbour being looked at.', 'Declared up front so the trace can show next.val on every step.', 'Starts as null; the neighbour loops set it.', 'A const in each loop is the usual style.', 'Declaring loop variables before a traced loop.'),
      N(19, 'Counts through the node values 0 to n - 1.', 'Every value needs its original node object.', 'v runs from 0 up to n - 1.', 'Array.from with a callback would build them in one line.', 'Allocating one object per id.'),
      N(20, 'Creates the original node with value v.', 'Edges can only be linked once both end nodes exist.', 'nodes.push adds a new Node at position v.', 'Creating nodes lazily while reading edges would need existence checks.', 'Allocating one object per id.'),
      N(22, 'Takes the next edge and names its ends a and b.', 'Each undirected edge becomes a link in both directions.', 'Destructuring assigns the pair to a and b.', 'Indexing e[0] and e[1] reads the same values.', 'Reading an edge list.'),
      N(23, 'Links node a to node b.', 'An undirected edge means b is a neighbour of a.', 'Pushes the node object, not the number, so it is a real reference.', 'Storing numbers would make the "graph" plain data with nothing to deep-copy.', 'Building adjacency with references.'),
      N(24, 'Links node b back to node a.', 'The edge goes both ways, so this creates a cycle of references.', 'Pushes nodes[a] onto b\'s list.', 'Leaving it out would make the graph directed.', 'Building adjacency with references.'),
      N(26, 'Checks for an empty graph.', 'With no nodes there is no node 0 to start from.', 'Compares n with 0.', 'Letting the walk run would read nodes[0], which does not exist.', 'Handling the empty input first.'),
      N(27, 'Returns an empty answer for the empty graph.', 'A copy of nothing is nothing.', 'out is still empty.', 'Returning null would need a different output type.', 'Early return for an edge case.'),
      N(29, 'Puts node 0 first in the list of originals.', 'The copy is asked for starting from node 0, the node we are given.', 'originals now holds one node.', 'Starting from another node finds the same nodes in a connected graph, in a different order.', 'Seeding a breadth-first walk.'),
      N(30, 'Visits the originals in discovery order.', 'The list grows as new nodes are found, so this loop is a breadth-first walk.', 'i moves through originals while its length keeps growing.', 'A separate queue would also work; the list doubles as one.', 'A breadth-first walk over a growing list.'),
      N(31, 'Takes the original at position i.', 'Its neighbours may be nodes not seen yet.', 'cur becomes originals[i].', 'Shifting from the front would lose the positions needed later.', 'Reading the next node of a walk.'),
      N(32, 'Looks at each neighbour of that node.', 'Any neighbour may be new.', 'next walks cur.neighbors in order.', 'An index loop works the same.', 'Expanding a node in a walk.'),
      N(33, 'Checks whether the neighbour has not been listed yet.', 'Each original must appear exactly once, or it would get two copies.', 'includes scans the whole list: O(n) per check.', 'A Set of seen nodes would make this O(1).', 'De-duplicating with a linear search.'),
      N(34, 'Adds the new neighbour to the list.', 'It will be visited later in the walk and copied.', 'push appends it, giving it the next position.', 'Visiting it immediately (depth-first) also works, in a different order.', 'Growing the frontier of a walk.'),
      N(38, 'Goes through the originals in list order.', 'Each original needs exactly one copy at the same position.', 'cur walks originals.', 'Copying while walking works too but mixes two jobs.', 'Allocating the copies.'),
      N(39, 'Makes a fresh copy of the node, with no links yet.', 'Links can only be made once every copy exists.', 'new Node(cur.val) has the same value and an empty neighbour list.', 'Copying cur.neighbors directly would point the copy at originals: a shallow copy.', 'Allocating the copies before linking them.'),
      N(41, 'Goes through the originals again, by position.', 'Each original\'s links must be repeated between the matching copies.', 'i runs over every position.', 'for...of would lose the position needed for copies[i].', 'A second pass over aligned lists.'),
      N(42, 'Takes the original at position i.', 'Its copy is copies[i].', 'cur becomes originals[i].', 'Searching for cur here would repeat work; the position is known.', 'Reading aligned entries.'),
      N(43, 'Looks at each neighbour link of that original.', 'The copy needs the same links in the same order.', 'next walks cur.neighbors in order.', 'Sorting neighbours would change the order the answer is compared in.', 'Repeating a structure link by link.'),
      N(44, 'Starts the search for the neighbour at position 0.', 'The neighbour\'s position tells which copy to link to.', 'j is reset to 0.', 'indexOf does the same scan in one call.', 'Starting a linear search.'),
      N(45, 'Checks whether position j holds a different node than the neighbour.', 'The search continues until the neighbour itself is found.', 'Compares object references with !==, not values.', 'Comparing values works here because values are unique.', 'A linear search by reference.'),
      N(46, 'Moves the search to the next position.', 'This position held a different node.', 'j goes up by one.', 'Binary search is impossible: the list is not sorted by anything searchable.', 'Advancing a linear search.'),
      N(48, 'Links copy i to copy j.', 'The copy of an edge must join the two copies, never an original.', 'Pushes copies[j], a new object, onto copies[i].neighbors.', 'Pushing next would leave the copy pointing into the original graph.', 'Rebuilding links between copies.'),
      N(51, 'Goes through the finished copies.', 'Each copy is described by its own neighbour list.', 'cur walks copies.', 'Describing the originals would not prove anything about the copy.', 'Reading back the result.'),
      N(52, 'Writes the copy\'s neighbour values under its own value.', 'Plain numbers can be printed and compared; objects with cycles cannot.', 'map turns each neighbour copy into its value.', 'JSON.stringify of the copy would fail on the cycles.', 'Turning an object graph into plain data.'),
      N(54, 'Returns the neighbour lists of the copy.', 'They show the copy has the same shape as the original.', 'out[v] lists the neighbours of the copy of node v.', 'Returning the root copy is what the original asks; numbers make it checkable here.', 'Returning plain data from an object graph.'),
    ],
    complexity: { time: 'O(V · (V + E))', space: 'O(V + E)', reason: 'Every neighbour link (2E of them) is matched by scanning the list of V originals, and every discovery check scans it too; the copy itself holds V nodes and 2E links.' },
  },
  optimal: {
    name: 'Depth-first copy with a map from original to copy',
    idea: 'Copy node 0, then copy each of its neighbours recursively and link them in. A map records every node already copied: when the walk meets one again (the graph has cycles), it links to the existing copy instead of copying again. Every node is copied once and every link is made once.',
    watch: ['v', 'a', 'b', 'node.val', 'nb.val', 'copies.size', 'cur.val', 'next.val', 'queue.length', 'seen', 'out'],
    say: { 27: returnsCopy, 34: returnsCopy },
    listing: `function solve({ n, edges }) {
  class Node {
    constructor(val) {
      this.val = val;
      this.neighbors = [];
    }
  }
  const nodes = [];
  const copies = new Map();
  const out = [];
  const queue = [];
  const seen = new Set();
  let v = 0;
  let a = 0;
  let b = 0;
  let cur = null;
  let next = null;
  for (v = 0; v < n; v++) {
    nodes.push(new Node(v));
  }
  for ([a, b] of edges) {
    nodes[a].neighbors.push(nodes[b]);
    nodes[b].neighbors.push(nodes[a]);
  }
  function clone(node) {
    if (copies.has(node.val)) {
      return copies.get(node.val);
    }
    const copy = new Node(node.val);
    copies.set(node.val, copy);
    for (const nb of node.neighbors) {
      copy.neighbors.push(clone(nb));
    }
    return copy;
  }
  if (n === 0) {
    return out;
  }
  const root = clone(nodes[0]);
  queue.push(root);
  seen.add(root.val);
  while (queue.length > 0) {
    cur = queue.shift();
    out[cur.val] = cur.neighbors.map((x) => x.val);
    for (next of cur.neighbors) {
      if (!seen.has(next.val)) {
        seen.add(next.val);
        queue.push(next);
      }
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Declares Node, the shape of one graph node.', 'The problem is about copying linked objects, so the graph is made of real objects that point at each other.', 'A class whose constructor sets a value and an empty neighbour list.', 'Plain object literals { val, neighbors } work the same; a class names the shape.', 'Modelling a graph as objects with references.'),
      N(3, 'Starts building one node with value val.', 'Every original node and every copy is made through this constructor.', 'new Node(val) runs it with this pointing at the fresh object.', 'A factory function returning an object literal would do the same.', 'Constructing an object.'),
      N(4, 'Stores the node\'s value.', 'Values are unique, so they name nodes in the answer and in the map.', 'this.val becomes val.', 'Using the array position instead of a stored value would tie the node to one list.', 'Setting a field in a constructor.'),
      N(5, 'Gives the node an empty neighbour list.', 'Links are added after the node exists, since a link needs both ends.', 'this.neighbors becomes a new empty array.', 'Sharing one array between nodes would mix their neighbours.', 'Setting a field in a constructor.'),
      N(8, 'Creates the list of original nodes, by value.', 'The input arrives as numbers; the original object graph is built from it first.', 'nodes[v] will be the original node with value v.', 'Building the graph inside the copy routine would blur original and copy.', 'Turning an edge list into an object graph.'),
      N(9, 'Creates the map from a node\'s value to its copy.', 'It answers "has this node been copied already?" in O(1) and hands back the copy.', 'Keyed by value, which is unique; keying by the original object works the same way.', 'Searching a list of copies each time is the slower brute approach.', 'Memoising visited nodes while copying a graph with cycles.'),
      N(10, 'Creates the answer: for each value, the copy\'s neighbour values.', 'The test needs plain numbers, not objects that link back to each other.', 'out[v] will be a list of numbers.', 'Returning the copied root object would contain cycles that cannot be printed.', 'Turning an object graph back into plain data.'),
      N(11, 'Creates the queue used to read the copy back.', 'Declared early so the trace can show its length on every step.', 'Starts empty; the copy of node 0 is put in once it exists.', 'Declaring it just before the walk is the usual style.', 'Preparing a breadth-first walk.'),
      N(12, 'Creates the set of copied nodes already queued for reading back.', 'The copy has cycles, so the read-back walk must not queue a node twice.', 'A Set of node values; starts empty.', 'Checking out[v] for undefined would also work.', 'Tracking visited nodes in a walk.'),
      N(13, 'Declares v, the value of the node being created.', 'Declaring loop variables up front keeps them readable on every trace step.', 'Starts at 0; the first loop runs it to n - 1.', 'A let in the for header is the usual style and works the same.', 'Declaring loop variables before a traced loop.'),
      N(14, 'Declares a, one end of the edge being linked.', 'Declared up front so the trace shows it on every step.', 'Starts at 0; the edge loop sets it.', 'const [a, b] in the loop header is the usual style.', 'Declaring loop variables before a traced loop.'),
      N(15, 'Declares b, the other end of the edge being linked.', 'Declared up front so the trace shows it on every step.', 'Starts at 0; the edge loop sets it.', 'const [a, b] in the loop header is the usual style.', 'Declaring loop variables before a traced loop.'),
      N(16, 'Declares cur, the copied node being described.', 'Declared up front so the trace can show cur.val on every step.', 'Starts as null; the final walk sets it.', 'A const in the loop is the usual style.', 'Declaring loop variables before a traced loop.'),
      N(17, 'Declares next, a neighbour of cur in the copy.', 'Declared up front so the trace can show next.val on every step.', 'Starts as null; the final walk sets it.', 'A const in the loop is the usual style.', 'Declaring loop variables before a traced loop.'),
      N(18, 'Counts through the node values 0 to n - 1.', 'Every value needs its original node object.', 'v runs from 0 up to n - 1.', 'Array.from with a callback would build them in one line.', 'Allocating one object per id.'),
      N(19, 'Creates the original node with value v.', 'Edges can only be linked once both end nodes exist.', 'nodes.push adds a new Node at position v.', 'Creating nodes lazily while reading edges would need existence checks.', 'Allocating one object per id.'),
      N(21, 'Takes the next edge and names its ends a and b.', 'Each undirected edge becomes a link in both directions.', 'Destructuring assigns the pair to a and b.', 'Indexing e[0] and e[1] reads the same values.', 'Reading an edge list.'),
      N(22, 'Links node a to node b.', 'An undirected edge means b is a neighbour of a.', 'Pushes the node object, not the number, so it is a real reference.', 'Storing numbers would make the "graph" plain data with nothing to deep-copy.', 'Building adjacency with references.'),
      N(23, 'Links node b back to node a.', 'The edge goes both ways, so this creates a cycle of references.', 'Pushes nodes[a] onto b\'s list.', 'Leaving it out would make the graph directed.', 'Building adjacency with references.'),
      N(25, 'Declares clone, which returns the copy of an original node, making it if needed.', 'Copying a node means copying its neighbours too, which is the same task again: recursion fits.', 'Takes an original node and returns its copy, fully linked once the call finishes.', 'A breadth-first version with a queue does the same without deep recursion.', 'Deep-copying a graph by depth-first search.'),
      N(26, 'Checks whether this node already has a copy.', 'The graph has cycles; without this check the copying would loop forever.', 'copies.has looks the value up in the map.', 'Checking a visited flag on the original would change the input.', 'Stopping at already-visited nodes.'),
      N(27, 'Returns the existing copy.', 'The link must point at the one copy of that node, not a second copy.', 'copies.get returns the stored copy.', 'Making a fresh copy here would duplicate nodes and break cycles in the copy.', 'Reusing a memoised result.'),
      N(29, 'Makes the copy of this node, with no links yet.', 'The copy has the same value but is a separate object.', 'new Node(node.val) creates it.', 'Copying node.neighbors directly would point into the original: a shallow copy.', 'Allocating a copy.'),
      N(30, 'Records the copy in the map before copying the neighbours.', 'A neighbour may lead straight back here; it must find this copy instead of starting another.', 'copies.set(node.val, copy).', 'Recording after the loop would recurse forever on the first cycle.', 'Marking a node visited on entry.'),
      N(31, 'Goes through the original\'s neighbours in order.', 'The copy needs the same links in the same order.', 'nb walks node.neighbors.', 'Sorting neighbours would change the order the answer is compared in.', 'Expanding a node in a depth-first walk.'),
      N(32, 'Links the copy to the neighbour\'s copy.', 'clone(nb) returns that copy, making it first if it does not exist yet.', 'Pushes the returned copy onto copy.neighbors.', 'Pushing nb itself would leave the copy pointing into the original graph.', 'Linking results of recursive calls.'),
      N(34, 'Returns the finished copy.', 'Every neighbour link of this node has been copied.', 'The copy now has the same number of neighbours as the original.', 'Returning nothing would leave the caller with no copy to link.', 'Returning the result of a recursive build.'),
      N(36, 'Checks for an empty graph.', 'With no nodes there is no node 0 to start from.', 'Compares n with 0.', 'Calling clone with nodes[0] would pass undefined.', 'Handling the empty input first.'),
      N(37, 'Returns an empty answer for the empty graph.', 'A copy of nothing is nothing.', 'out is still empty.', 'Returning null would need a different output type.', 'Early return for an edge case.'),
      N(39, 'Copies the whole graph, starting from node 0.', 'The graph is connected, so every node is reached from node 0.', 'clone returns the copy of node 0, linked to everything.', 'Starting from another node copies the same graph.', 'Kicking off a depth-first copy.'),
      N(40, 'Puts the copy of node 0 in the queue.', 'The copy is read back node by node to describe it with plain numbers.', 'queue holds copy objects, never originals.', 'Walking the originals would not prove the copy is right.', 'Seeding a breadth-first walk.'),
      N(41, 'Marks node 0 as already queued.', 'The copy has cycles too, so the walk must not queue a node twice.', 'seen.add records the root copy\'s value, 0.', 'Marking it when it is taken from the queue would allow it to be queued again first.', 'Marking a node visited on discovery.'),
      N(42, 'Walks while copied nodes are waiting.', 'Every copy must be described once.', 'Stops when the queue is empty.', 'Recursion would describe them in a different order; the answer is keyed by value anyway.', 'The loop of a breadth-first walk.'),
      N(43, 'Takes the next copied node.', 'Its neighbour list is described now.', 'shift removes the front of the queue.', 'A moving index avoids shifting, at the cost of one more variable.', 'Reading the next node of a walk.'),
      N(44, 'Writes this copy\'s neighbour values under its own value.', 'Plain numbers can be printed and compared; objects with cycles cannot.', 'map turns each neighbour copy into its value.', 'JSON.stringify of the copy would fail on the cycles.', 'Turning an object graph into plain data.'),
      N(45, 'Looks at each neighbour of this copy.', 'Unseen ones must be described later.', 'next walks cur.neighbors.', 'An index loop works the same.', 'Expanding a node in a walk.'),
      N(46, 'Checks whether this neighbour has not been queued yet.', 'Each copy is described exactly once.', 'seen.has looks up its value.', 'Queueing it anyway would loop around the cycles.', 'Skipping visited nodes.'),
      N(47, 'Marks the neighbour as queued.', 'Marking on queueing, not on visiting, stops it being queued twice.', 'seen.add records its value.', 'Marking when it is taken from the queue allows duplicates in the queue.', 'Marking a node visited on discovery.'),
      N(48, 'Queues the neighbour to be described later.', 'It is part of the copy and needs its own line in the answer.', 'push adds it at the back.', 'Describing it immediately would turn the walk depth-first.', 'Growing the frontier of a walk.'),
      N(52, 'Returns the neighbour lists of the copy.', 'They show the copy has the same shape as the original.', 'out[v] lists the neighbours of the copy of node v.', 'Returning the root copy is what the original asks; numbers make it checkable here.', 'Returning plain data from an object graph.'),
    ],
    complexity: { time: 'O(V + E)', space: 'O(V + E)', reason: 'Each node is copied once and each of the 2E neighbour links is followed once, with O(1) map lookups; the copy, the map and the recursion stack together hold O(V + E).' },
  },
  teaching: {
    statement: 'You are given node 0 of a connected undirected graph whose nodes are objects, each holding a value and a list of neighbour nodes. Build a deep copy: new node objects with the same values, linked to each other exactly as the originals are, and never pointing at an original. Odyssey prints the copy as, for each value, the list of its neighbours\' values.',
    inputFormat: 'n: the number of nodes (0 to 8), numbered 0 to n − 1. edges: undirected pairs such as 0-1, 1-2; every node must be reachable from node 0.',
    outputFormat: 'For each node value v of the copy: "v: [neighbour values]" in the copy\'s neighbour order, separated by semicolons; "(empty graph)" when n is 0.',
    intuition: 'A copy of a node needs copies of its neighbours, so copying is naturally recursive. But the graph has cycles: following links will come back to nodes already copied. Remember each copy in a map, and when a node comes up again, link to its existing copy instead of copying it again.',
    bruteForce: 'Collect all originals in a list, make one copy per entry, then for every link search the list for the neighbour\'s position: O(V · (V + E)) time.',
    optimal: 'Depth-first copy with a map from original (or its unique value) to copy, recorded before recursing into neighbours: O(V + E) time and memory.',
    edgeCases: ['An empty graph (n = 0) → the copy is empty too.', 'A single node with no edges → one copy with no neighbours.', 'A cycle (triangle) → without the map, copying would never stop.', 'A long path → deep recursion; an explicit stack or queue avoids it for large graphs.'],
    mistakes: ['Recording the copy in the map after copying the neighbours, which recurses forever on a cycle.', 'Pushing the original neighbour into the copy\'s list: a shallow copy that still points into the original.', 'Creating a second copy when a node is met again instead of reusing the stored one.'],
    hints: ['What do you need to know about a node when you meet it for the second time?', 'At what moment must a node\'s copy become findable: before or after its neighbours are copied?'],
    interview: 'Ask whether values are unique (then a value-keyed map is fine; otherwise key by the node object). Present the DFS with a map, mention BFS as the iterative equivalent, and point out the bug of registering the copy too late.',
  },
  examples: [
    { name: 'Square with a diagonal', raw: { n: '4', edges: '0-1, 1-2, 2-3, 3-0, 0-2' }, why: 'Several cycles: the walk keeps meeting nodes already copied and must reuse their copies.' },
    { name: 'Empty graph', raw: { n: '0', edges: '' }, why: 'No nodes at all: the copy is empty.' },
    { name: 'Single node', raw: { n: '1', edges: '' }, why: 'One node and no links: the copy is a lone node.' },
    { name: 'Path of five', raw: { n: '5', edges: '3-4, 2-3, 1-2, 0-1' }, why: 'No cycles, but the recursion goes deep along the path; edges typed in reverse change the neighbour order.' },
  ],
  generate(rand) {
    const n = rand() < 0.05 ? 0 : randInt(rand, 1, MAX_N);
    const pairs: Edge[] = [];
    const has = new Set<string>();
    for (let v = 1; v < n; v++) {
      const u = randInt(rand, 0, v - 1);
      pairs.push(rand() < 0.5 ? [u, v] : [v, u]);
      has.add(`${S(u)}-${S(v)}`);
    }
    const extra = randInt(rand, 0, 4);
    for (let t = 0; t < extra && n > 2 && pairs.length < MAX_EDGES; t++) {
      const u = randInt(rand, 0, n - 2);
      const v = randInt(rand, u + 1, n - 1);
      if (!has.has(`${S(u)}-${S(v)}`)) {
        has.add(`${S(u)}-${S(v)}`);
        pairs.push([u, v]);
      }
    }
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const x = pairs[i] as Edge;
      pairs[i] = pairs[j] as Edge;
      pairs[j] = x;
    }
    return { n: S(n), edges: edgeText(pairs) };
  },
});
