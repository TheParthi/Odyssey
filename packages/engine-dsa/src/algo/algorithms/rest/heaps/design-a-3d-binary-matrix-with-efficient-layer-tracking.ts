import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intValue, leetcode, nums, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

/** ['activate', x, y, z], ['deactivate', x, y, z] or ['most']. */
type Op = ReadonlyArray<string | number>;

interface In {
  readonly n: number;
  readonly ops: Op[];
}

const header = solveNote(
  'builds one n × n × n matrix of switches, runs every operation in order and returns what each mostActiveLayer call answered',
  'n and ops',
  'solve plays the judge: it creates the object once and calls one method per operation line.',
  'Design questions, where a class must answer queries between updates.',
);

function parseOps(raw: string | undefined, n: number): Parsed<Op[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation: "activate x y z", "deactivate x y z" or "most", one per line.');
  if (lines.length > 12) return err('ops', `${S(lines.length)} operations is too many here; use at most 12.`);
  const out: Op[] = [];
  for (const [k, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const word = (parts[0] ?? '').toLowerCase();
    if (word === 'most') {
      if (parts.length !== 1) return err('ops', `Operation ${S(k + 1)} ("${line}"): "most" takes no numbers.`);
      out.push(['most']);
      continue;
    }
    if (word !== 'activate' && word !== 'deactivate') return err('ops', `Operation ${S(k + 1)} ("${line}") should start with activate, deactivate or most.`);
    if (parts.length !== 4 || !parts.slice(1).every((p) => /^\d+$/.test(p))) return err('ops', `Operation ${S(k + 1)} ("${line}") needs three whole numbers after the word: x y z.`);
    const [x, y, z] = parts.slice(1).map(Number) as [number, number, number];
    if (x >= n || y >= n || z >= n) return err('ops', `Operation ${S(k + 1)}: x, y and z must each be 0 to ${S(n - 1)}.`);
    out.push([word, x, y, z]);
  }
  return { ok: true, input: out };
}

function cubeViz(layers: number[][], n: number, current: [number, number] | null, label: string): Viz {
  const cols = Array.from({ length: n * n }, (_, k) => `${S(Math.floor(k / n))},${S(k % n)}`);
  return gridViz(
    layers.map((r) => r.map((x) => (x === 1 ? '1' : '0'))),
    {
      tones: layers.map((r) => r.map((x) => (x === 1 ? ('on' as const) : ('plain' as const)))),
      rowLabels: layers.map((_, x) => `layer ${S(x)}`),
      colLabels: cols,
      current,
      depsLabel: label,
    },
  );
}

/** A field of the matrix object m, as seen from solve (inside a method the same data is this.<name>). */
function field(v: Vars, name: string): unknown {
  const m = v['m'];
  return m !== null && typeof m === 'object' ? (m as Record<string, unknown>)[name] : undefined;
}

function brutePic(v: Vars, input: In): Viz {
  const raw = Array.isArray(v['this.cells']) ? v['this.cells'] : field(v, 'cells');
  const n = input.n;
  const layers: number[][] = Array.isArray(raw)
    ? (raw as unknown[][][]).map((plane) => plane.flatMap((row) => row.map((x) => (x === 1 ? 1 : 0))))
    : Array.from({ length: n }, () => new Array<number>(n * n).fill(0));
  const x = v['x'];
  const y = v['y'];
  const z = v['z'];
  const current: [number, number] | null = typeof x === 'number' && typeof y === 'number' && typeof z === 'number' && x < n && y < n && z < n ? [x, y * n + z] : null;
  return cubeViz(layers, n, current, 'cell being switched or counted');
}

function heapPic(v: Vars, input: In): Viz {
  const heap = nums(Array.isArray(v['this.heap']) ? v['this.heap'] : field(v, 'heap'));
  const count = nums(Array.isArray(v['this.count']) ? v['this.count'] : field(v, 'count'));
  const highlight: number[] = [];
  for (const key of ['i', 'p', 'j', 'c']) {
    const at = v[key];
    if (typeof at === 'number' && at < heap.length && !highlight.includes(at)) highlight.push(at);
  }
  const n = input.n;
  return {
    kind: 'heap',
    values: heap,
    highlight,
    pending: [`key = count × ${S(n)} + layer`, ...count.map((c, x) => `layer ${S(x)}: ${S(c)} on`)],
    output: nums(v['answers']),
  };
}

function oracleRun({ n, ops }: In): number[] {
  const on = new Set<string>();
  const answers: number[] = [];
  for (const op of ops) {
    if (op[0] === 'most') {
      let best = n - 1;
      let bestCount = -1;
      for (let x = n - 1; x >= 0; x--) {
        const c = [...on].filter((s) => s.startsWith(`${S(x)}:`)).length;
        if (c > bestCount) {
          bestCount = c;
          best = x;
        }
      }
      answers.push(best);
    } else {
      const key = `${S(op[1])}:${S(op[2])}:${S(op[3])}`;
      if (op[0] === 'activate') on.add(key);
      else on.delete(key);
    }
  }
  return answers;
}

const driver = `function solve({ n, ops }) {
  const m = new Matrix3D(n);
  const answers = [];
  for (const [op, x, y, z] of ops) {
    if (op === 'activate') {
      m.activateCell(x, y, z);
    } else if (op === 'deactivate') {
      m.deactivateCell(x, y, z);
    } else {
      answers.push(m.mostActiveLayer());
    }
  }
  return answers;
}`;

const driverNotes = [
  header,
  N(2, 'Creates the one matrix object that every operation will use.', 'The state must survive between calls, just as the judge keeps one object alive.', 'new Matrix3D(n) runs the constructor written below.', 'Plain arrays inside solve would work but would hide the design half of the task.', 'Driving a design class from a list of operation lines.'),
  N(3, 'Creates answers, the list of what each query returned.', 'Only mostActiveLayer returns something; the updates return nothing.', 'An empty array that grows with push.', 'Recording null for the updates would also work but adds noise to the output.', 'Collecting the outputs of a sequence of calls.'),
  N(4, 'Takes the next operation and its x, y, z coordinates.', 'Operations must be applied strictly in the order given.', 'Each line is destructured; a "most" line simply leaves x, y and z undefined.', 'An index loop over ops would behave the same.', 'Replaying a script of operations.'),
  N(5, 'Checks whether this line switches a cell on.', 'Each operation name is routed to its own method.', 'A string comparison on the first word of the line.', 'A lookup table of method names would avoid the chain of ifs.', 'Dispatching an operation by its name.'),
  N(6, 'Switches cell (x, y, z) on.', 'The layer x may now hold more active cells than before.', 'Calls activateCell on the shared object.', 'Ignoring repeats here instead of inside the class would leak the rule out of the design.', 'Forwarding an update to the data structure.'),
  N(7, 'Takes the branch for a deactivate line.', 'Switching off is the second kind of update.', 'Reached only when the first word was not activate.', 'A separate if would test both words every time.', 'Dispatching an operation by its name.'),
  N(8, 'Switches cell (x, y, z) off.', 'Layer x may now hold fewer active cells.', 'Calls deactivateCell on the shared object.', 'Deleting from a set of active cells is the same idea in another container.', 'Forwarding an update to the data structure.'),
  N(10, 'Asks for the most active layer and stores the answer.', 'This is the only operation whose result the caller wants to see.', 'The returned layer index is pushed onto answers.', 'Printing it at once would lose the list the tests compare.', 'Recording the answer of a query.'),
  N(13, 'Returns every query answer, in order.', 'The caller checks the whole sequence of answers.', 'answers has one number per "most" line.', 'Returning only the last answer would hide the earlier ones.', 'Finishing a replay of operations.'),
];

export const designA3dBinaryMatrixWithEfficientLayerTracking = problem<In, number[]>({
  id: 'design-a-3d-binary-matrix-with-efficient-layer-tracking',
  title: 'Design a 3D Binary Matrix with Efficient Layer Tracking',
  source: restCredit(526, 'Design a 3D Binary Matrix with Efficient Layer Tracking', [
    page('TakeUForward practice page: "Design a 3D Binary Matrix with Efficient Layer Tracking"', 'https://takeuforward.org/practice/dsa/design-a-3d-binary-matrix-with-efficient-layer-tracking'),
    doocs(3391, 'Design a 3D Binary Matrix with Efficient Layer Tracking'),
    leetcode('design-a-3d-binary-matrix-with-efficient-layer-tracking', 3391, 'Design a 3D Binary Matrix with Efficient Layer Tracking'),
  ]),
  family: 'heap',
  catalogueIds: ['t0526'],
  fields: [
    { name: 'n', label: 'Size n', hint: 'A whole number from 1 to 3: the matrix is n × n × n.' },
    { name: 'ops', label: 'Operations', hint: 'One per line: "activate x y z", "deactivate x y z" or "most". Coordinates 0 to n - 1. 1 to 12 lines.', multiline: true },
  ],
  limits: 'n from 1 to 3; 1–12 operations. (The original allows n up to 100, 10^5 updates and 10^4 queries; three keeps every switch on screen.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 3);
    if (!n.ok) return n;
    const o = parseOps(raw['ops'], n.input);
    if (!o.ok) return o;
    return { ok: true, input: { n: n.input, ops: o.input } };
  },
  oracle: oracleRun,
  format: (o) => `[${o.map(S).join(', ')}]`,
  pic: brutePic,
  brute: {
    name: 'Store every switch, count all layers per query',
    idea: 'Keep the full n × n × n grid of 0s and 1s. An update flips one entry in O(1); a query walks every layer from the top index down, counts its 1s and keeps the first strict maximum, so ties go to the larger layer. Each query costs O(n³).',
    watch: ['op', 'x', 'y', 'z', 'count', 'best', 'bestCount', 'answers', 'm', 'this.cells'],
    listing: `${driver}
class Matrix3D {
  constructor(n) {
    this.n = n;
    this.cells = Array.from({ length: n }, () => Array.from({ length: n }, () => new Array(n).fill(0)));
  }
  activateCell(x, y, z) {
    this.cells[x][y][z] = 1;
  }
  deactivateCell(x, y, z) {
    this.cells[x][y][z] = 0;
  }
  mostActiveLayer() {
    let best = this.n - 1;
    let bestCount = -1;
    let count = 0;
    for (let x = this.n - 1; x >= 0; x--) {
      count = 0;
      for (let y = 0; y < this.n; y++) {
        for (let z = 0; z < this.n; z++) {
          count += this.cells[x][y][z];
        }
      }
      if (count > bestCount) {
        best = x;
        bestCount = count;
      }
    }
    return best;
  }
}`,
    notes: [
      ...driverNotes,
      N(15, 'Declares the Matrix3D class.', 'The task asks for an object that remembers the switches between calls.', 'A class with a constructor, two update methods and one query.', 'A closure holding the grid would work, but a class matches the stated interface.', 'Design problems whose state lives across calls.'),
      N(16, 'Starts the constructor with the side length n.', 'The grid must exist before the first operation arrives.', 'Runs once, when solve calls new Matrix3D(n).', 'Building the grid lazily would add a check to every update.', 'Setting up an object\'s state.'),
      N(17, 'Remembers the side length n.', 'The query needs n to know how many layers, rows and columns to walk.', 'Stored as this.n on the object.', 'this.cells.length gives the same number less clearly.', 'Keeping a constructor argument for later calls.'),
      N(18, 'Builds an n × n × n grid filled with zeros.', 'Zero means switched off, which is how every cell starts.', 'Nested Array.from calls create separate rows, so no two rows share memory.', 'fill with one shared array would make every row the same object, a classic bug.', 'Allocating a 3-D table of flags.'),
      N(20, 'Starts activateCell for the cell (x, y, z).', 'Switching a cell on is the first kind of update.', 'The coordinates arrive from solve.', 'Returning the new count would help nobody; the interface returns nothing.', 'An update method on a design class.'),
      N(21, 'Writes a 1 into the cell.', 'The query below counts 1s, so the cell now counts for layer x.', 'A plain assignment; writing 1 over a 1 changes nothing, which is the rule for repeats.', 'Checking first is only needed when a counter must not double count.', 'Applying an idempotent update.'),
      N(23, 'Starts deactivateCell for the cell (x, y, z).', 'Switching a cell off is the second kind of update.', 'The coordinates arrive from solve.', 'One method with a value argument could cover both updates.', 'An update method on a design class.'),
      N(24, 'Writes a 0 into the cell.', 'The cell stops counting for its layer.', 'A plain assignment; clearing a 0 again is harmless.', 'A Set of active cells would delete the key instead.', 'Applying an idempotent update.'),
      N(26, 'Starts mostActiveLayer, the query.', 'It must name the layer x holding the most switched-on cells.', 'Takes no arguments and reads the whole grid.', 'Keeping counts up to date on each update avoids this full scan, as the optimal design does.', 'A query method on a design class.'),
      N(27, 'Starts the answer at the top layer, n - 1.', 'When no cell is on, every layer ties at zero and the largest index wins.', 'this.n - 1 is the largest layer index.', 'Starting at 0 would give the wrong answer for an empty matrix.', 'Choosing the default answer before a search.'),
      N(28, 'Starts the best count below any real count.', 'The first layer looked at must become the best so far, even with zero cells on.', '-1 is smaller than every possible count.', 'Starting at 0 would rely on the default answer to handle empty layers.', 'A running maximum with a sentinel.'),
      N(29, 'Declares the per-layer counter before the loop.', 'Declaring it once keeps it readable in every step of the trace.', 'It is reset to zero at the top of each layer.', 'Declaring it inside the loop works the same but hides it between passes.', 'Preparing a reusable counter.'),
      N(30, 'Walks the layers from the largest index down to 0.', 'Visiting larger layers first means a later layer must strictly beat them, so ties keep the larger index.', 'x falls from n - 1 to 0.', 'Walking upward would need >= in the comparison to favour larger layers.', 'Using the scan order to settle ties.'),
      N(31, 'Resets the counter for this layer.', 'Each layer is counted from scratch.', 'A plain assignment of 0.', 'A fresh variable per layer works too.', 'Starting a fresh tally.'),
      N(32, 'Walks every row y of layer x.', 'All n × n cells of the layer must be counted.', 'y runs from 0 to n - 1.', 'Flattening the layer into one array would need one loop instead of two.', 'Scanning a 2-D slice.'),
      N(33, 'Walks every column z of row y.', 'Each cell of the row is one switch.', 'z runs from 0 to n - 1.', 'Array sum helpers would hide the steps.', 'Scanning a 2-D slice.'),
      N(34, 'Adds this cell\'s 0 or 1 to the count.', 'A switched-on cell adds one, an off cell adds nothing.', 'The flag itself is the amount to add.', 'An if on the flag would do the same with a branch.', 'Counting flags by adding them.'),
      N(37, 'Checks whether this layer strictly beats the best so far.', 'Strictly greater keeps the larger index on ties, because larger layers were seen first.', 'Compares count with bestCount.', 'Using >= here would hand ties to the smaller index, breaking the rule.', 'Keeping a maximum with a tie rule.'),
      N(38, 'Records layer x as the answer so far.', 'It holds more active cells than every larger layer.', 'A plain assignment of the index.', 'Storing only the count would lose which layer had it.', 'Updating the argmax.'),
      N(39, 'Records that layer\'s count as the one to beat.', 'Later (smaller) layers must exceed it to take over.', 'A plain assignment of the count.', 'Recounting the best layer later would repeat the scan.', 'Updating a running maximum.'),
      N(42, 'Returns the most active layer.', 'Every layer has been counted, so best is final.', 'best is n - 1 when nothing is switched on.', 'Returning the count instead answers a different question.', 'Finishing an argmax search.'),
    ],
    complexity: { time: 'O(1) per update, O(n³) per query', space: 'O(n³)', reason: 'Updates write one entry; each query counts all n³ entries. The grid itself stores n³ flags.' },
  },
  optimal: {
    name: 'Per-layer counts plus a lazy max-heap',
    idea: 'Keep one counter per layer and a max-heap of keys count × n + layer, so a bigger count wins and ties go to the bigger layer. Each real change pushes a fresh key; a query throws away tops whose count is out of date and reads the first one that still matches.',
    watch: ['op', 'x', 'y', 'z', 'at', 'key', 'i', 'p', 'j', 'c', 'answers', 'm', 'this.count', 'this.heap'],
    pic: heapPic,
    listing: `${driver}
class Matrix3D {
  constructor(n) {
    this.n = n;
    this.on = new Array(n * n * n).fill(0);
    this.count = new Array(n).fill(0);
    this.heap = [];
    for (let x = 0; x < n; x++) {
      this.push(x);
    }
  }
  activateCell(x, y, z) {
    const at = (x * this.n + y) * this.n + z;
    if (this.on[at] === 1) return;
    this.on[at] = 1;
    this.count[x]++;
    this.push(this.count[x] * this.n + x);
  }
  deactivateCell(x, y, z) {
    const at = (x * this.n + y) * this.n + z;
    if (this.on[at] === 0) return;
    this.on[at] = 0;
    this.count[x]--;
    this.push(this.count[x] * this.n + x);
  }
  mostActiveLayer() {
    while (Math.floor(this.heap[0] / this.n) !== this.count[this.heap[0] % this.n]) {
      this.popTop();
    }
    return this.heap[0] % this.n;
  }
  push(key) {
    const h = this.heap;
    h.push(key);
    let i = h.length - 1;
    while (i > 0 && h[(i - 1) >> 1] < h[i]) {
      const p = (i - 1) >> 1;
      [h[i], h[p]] = [h[p], h[i]];
      i = p;
    }
  }
  popTop() {
    const h = this.heap;
    h[0] = h[h.length - 1];
    h.pop();
    let j = 0;
    while (2 * j + 1 < h.length) {
      let c = 2 * j + 1;
      if (c + 1 < h.length && h[c + 1] > h[c]) c++;
      if (h[j] >= h[c]) break;
      [h[j], h[c]] = [h[c], h[j]];
      j = c;
    }
  }
}`,
    notes: [
      ...driverNotes,
      N(15, 'Declares the Matrix3D class with counters and a heap.', 'The object must answer queries fast while updates keep arriving.', 'A constructor, two updates, one query and two private heap helpers.', 'An ordered set of (count, layer) pairs would also work but needs a library in JavaScript.', 'Design problems that mix updates with "best item" queries.'),
      N(16, 'Starts the constructor with the side length n.', 'Counters, switches and heap must exist before any operation.', 'Runs once, when solve calls new Matrix3D(n).', 'Creating the heap on the first query would add a check to every query.', 'Setting up an object\'s state.'),
      N(17, 'Remembers the side length n.', 'Keys are built as count × n + layer, so n is needed everywhere.', 'Stored as this.n.', 'Passing n into each method would clutter every call.', 'Keeping a constructor argument for later calls.'),
      N(18, 'Creates one flat array of n³ switches, all off.', 'An update must know whether its cell is already on, to avoid double counting.', 'Cell (x, y, z) lives at index (x·n + y)·n + z.', 'A Set of "x,y,z" strings would work with string building on every call.', 'Storing a 3-D grid in one array.'),
      N(19, 'Creates one counter per layer, all zero.', 'The query is about counts per layer, so they are kept up to date as cells change.', 'this.count[x] is the number of switched-on cells in layer x.', 'Recounting on each query is the brute force\'s O(n³) cost.', 'Maintaining an aggregate instead of recomputing it.'),
      N(20, 'Creates the empty max-heap of keys.', 'The heap hands out the largest key, which is the best layer, in O(1).', 'A plain array laid out as a binary heap: the parent of slot s is (s - 1) >> 1.', 'Scanning all n counters per query would cost O(n) each time.', 'Any "best item among changing scores" design.'),
      N(21, 'Visits every layer once while setting up.', 'Each layer needs a starting key so that an all-off matrix still has a correct answer.', 'x runs from 0 to n - 1.', 'Leaving the heap empty would need a special case returning n - 1.', 'Seeding a heap with every candidate.'),
      N(22, 'Pushes the key of layer x with count 0.', 'With count 0 the key is just x, so the largest layer wins all ties at zero.', 'Calls the push helper below.', 'Pushing pairs [count, x] would need a two-part comparison.', 'Encoding a pair as one sortable number.'),
      N(25, 'Starts activateCell for the cell (x, y, z).', 'Switching a cell on may raise layer x\'s count.', 'The coordinates arrive from solve.', 'One method with a target value could cover both updates.', 'An update method on a design class.'),
      N(26, 'Works out the flat index of the cell, at.', 'The switches are stored in one array, so the 3-D position is turned into one number.', 'Row-major order: layer first, then row, then column.', 'Indexing a 3-D nested array avoids the formula but costs more objects.', 'Flattening multi-dimensional coordinates.'),
      N(27, 'Stops if the cell is already on.', 'Activating twice must not count the cell twice.', 'Returns at once when the switch already reads 1.', 'Skipping this check would let repeated calls inflate the count.', 'Making an update idempotent.'),
      N(28, 'Switches the cell on.', 'Later updates of the same cell must see its new state.', 'Writes 1 into the flat array.', 'Toggling with 1 - value would break repeated calls.', 'Recording state for the idempotence check.'),
      N(29, 'Adds one to layer x\'s counter.', 'Layer x now holds one more active cell.', 'The counter changes in O(1).', 'Recounting the layer would cost O(n²).', 'Keeping an aggregate current.'),
      N(30, 'Pushes layer x\'s new key into the heap.', 'The heap must learn the new count; the old key stays behind and becomes stale.', 'Key = count × n + x, so higher counts outrank, and ties go to the bigger x.', 'Finding and fixing the old key in place needs an index map; lazy pushing avoids it.', 'Lazy updates in a priority queue.'),
      N(32, 'Starts deactivateCell for the cell (x, y, z).', 'Switching a cell off may lower layer x\'s count.', 'The coordinates arrive from solve.', 'A shared private helper could hold both update bodies.', 'An update method on a design class.'),
      N(33, 'Works out the flat index of the cell, at.', 'The same formula as in activateCell finds the same switch.', 'Row-major order: layer, row, column.', 'A string key would also identify the cell.', 'Flattening multi-dimensional coordinates.'),
      N(34, 'Stops if the cell is already off.', 'Switching off an off cell must not lower the count.', 'Returns at once when the switch reads 0.', 'Without it, the counter could even go negative.', 'Making an update idempotent.'),
      N(35, 'Switches the cell off.', 'A later activate of this cell must count again.', 'Writes 0 into the flat array.', 'Deleting from a Set is the same idea.', 'Recording state for the idempotence check.'),
      N(36, 'Takes one from layer x\'s counter.', 'Layer x now holds one fewer active cell.', 'The counter changes in O(1).', 'Recounting the layer would cost O(n²).', 'Keeping an aggregate current.'),
      N(37, 'Pushes layer x\'s new, smaller key.', 'The old larger key is now stale; this fresh one is the true score.', 'Same key formula as before.', 'A heap with decrease-key support would need positions tracked per layer.', 'Lazy updates in a priority queue.'),
      N(39, 'Starts mostActiveLayer, the query.', 'It must return the layer with the most active cells, larger index on ties.', 'Only looks at the top of the heap.', 'Scanning all counters is O(n) per query instead.', 'A query method on a design class.'),
      N(40, 'Keeps going while the top key is out of date.', 'A stale key carries an old count, so it cannot be trusted.', 'Decodes count = floor(key / n) and layer = key % n and compares with the live counter.', 'Removing stale keys at update time would need to find them inside the heap.', 'Lazy deletion in a priority queue.'),
      N(41, 'Throws the stale top away.', 'The next largest key may be valid.', 'Calls the popTop helper below.', 'Leaving it would return a layer whose count has changed.', 'Discarding outdated heap entries.'),
      N(43, 'Returns the layer encoded in the valid top key.', 'The top key has the highest live count and, among ties, the highest layer.', 'key % n recovers the layer index.', 'Returning the key itself would mix count and layer.', 'Decoding a packed key.'),
      N(45, 'Starts the push helper with one key.', 'Every update and the constructor add keys this way.', 'Adds the key at the end and lifts it to its place.', 'Sorting the whole array after each insert costs O(m log m).', 'The insert half of a binary heap.'),
      N(46, 'Names the heap array h for short.', 'The sift lines read the heap many times.', 'h refers to the same array as this.heap; nothing is copied.', 'Writing this.heap everywhere is longer but equivalent.', 'Aliasing a field inside a method.'),
      N(47, 'Appends the key in the last slot.', 'The heap keeps its complete-tree shape by growing at the end.', 'Array push adds one slot.', 'Inserting at the front would shift every element.', 'First step of a heap insert.'),
      N(48, 'Points i at the new key\'s slot.', 'Sift-up starts from where the key landed.', 'The last index of h.', 'A recursive sift-up would carry i as an argument.', 'Starting a sift-up.'),
      N(49, 'Lifts while the parent key is smaller.', 'A max-heap needs every parent at least as large as its children.', 'Stops at the root or once the parent is big enough.', 'Using <= would swap equal keys for no reason.', 'The loop of a max-heap sift-up.'),
      N(50, 'Finds the parent slot of i.', 'The key is compared with and swapped toward its parent.', 'A right shift of i - 1 halves it, rounding down.', 'Math.floor((i - 1) / 2) gives the same index.', 'Navigating an array-shaped heap.'),
      N(51, 'Swaps the key with its parent.', 'The larger key moves up toward the root.', 'Array destructuring swaps two slots at once.', 'A temporary variable does the same in three lines.', 'One step of sift-up.'),
      N(52, 'Moves i up to the parent slot.', 'The key now sits there and may need to rise further.', 'i takes the parent index p.', 'Recursing on p would do the same.', 'Advancing a sift-up.'),
      N(55, 'Starts the popTop helper.', 'Stale keys are removed from the top during queries.', 'Moves the last key to the root and sinks it.', 'Removing index 0 with shift would break the heap shape.', 'The remove half of a binary heap.'),
      N(56, 'Names the heap array h for short.', 'The sift-down lines read the heap many times.', 'h is the same array as this.heap.', 'Writing this.heap each time is equivalent.', 'Aliasing a field inside a method.'),
      N(57, 'Copies the last key into the root slot.', 'The root is being discarded and the hole must be filled.', 'h[0] takes the value of the last slot.', 'Shifting every key left would cost O(m).', 'First step of a heap pop.'),
      N(58, 'Removes the last slot, now a duplicate.', 'Its key already sits at the root.', 'Array pop drops the final element.', 'splice at 0 would renumber every slot.', 'Second step of a heap pop.'),
      N(59, 'Starts sift-down at the root.', 'The moved key may be smaller than its children.', 'j is the slot being repaired.', 'A recursive sift-down works the same.', 'Starting a sift-down.'),
      N(60, 'Keeps going while slot j has a left child.', 'A slot without children cannot break the order.', 'The left child of j is 2j + 1.', 'Testing only the right child misses heaps of even size.', 'The loop of a heap sift-down.'),
      N(61, 'Takes the left child as the larger child for now.', 'The key must swap with its larger child to keep the max-heap order.', 'c starts at 2j + 1.', 'Starting from the right child needs the same test mirrored.', 'Choosing a child in sift-down.'),
      N(62, 'Switches to the right child if it exists and is larger.', 'Swapping with the smaller child would put it above a larger sibling.', 'Checks the right child is inside the heap first.', 'Skipping the bounds check compares with undefined.', 'Picking the larger child in a max-heap.'),
      N(63, 'Stops if the key is at least as large as that child.', 'Then the heap order holds below this slot.', 'break leaves the sift-down loop.', 'Continuing would swap equal keys for nothing.', 'The stopping test of sift-down.'),
      N(64, 'Swaps the key with its larger child.', 'The larger key rises, restoring the parent rule here.', 'Array destructuring swaps two slots.', 'A temporary variable works the same way.', 'One step of sift-down.'),
      N(65, 'Moves j down to the child slot.', 'The key now sits there and may need to sink further.', 'j takes the child index c.', 'Recursing on c would do the same.', 'Advancing a sift-down.'),
    ],
    complexity: { time: 'O(log m) per update, amortised O(log m) per query', space: 'O(n³ + m)', reason: 'Each update pushes one key (m = number of keys ever pushed, at most n + number of updates); every key is popped at most once over all queries. The switches take n³ slots.' },
  },
  teaching: {
    statement: 'Build a cube of n × n × n switches, all off at the start. Support three operations: switch cell (x, y, z) on, switch it off, and ask which layer x currently holds the most switched-on cells. When several layers tie, answer the largest x; when nothing is on, that means n - 1. Switching on a cell that is already on (or off one that is already off) changes nothing.',
    inputFormat: 'n: the side length. ops: one operation per line — "activate x y z", "deactivate x y z" or "most" — with coordinates from 0 to n - 1.',
    outputFormat: 'A list holding the answer of every "most" operation, in the order they were asked.',
    intuition: 'The only thing the query cares about is a count per layer. Keep those counts current on every update, then the question becomes "which counter is largest?" — a heap answers that. Counts go both up and down, so instead of editing keys inside the heap, push a fresh key on each change and throw away stale ones when they reach the top.',
    bruteForce: 'Store the full grid and, for each query, count the switched-on cells of every layer from the top layer down, keeping the first strict maximum. O(1) per update, O(n³) per query.',
    optimal: 'Per-layer counters plus a max-heap of packed keys count × n + layer, with lazy deletion of stale keys. O(log m) per update and amortised O(log m) per query.',
    edgeCases: ['n = 1: a single layer, so every query answers 0.', 'No cell switched on: all layers tie at zero, so the answer is n - 1.', 'Activating an already active cell (or deactivating an inactive one) must not change any count.', 'Several layers with the same count: the larger index wins.'],
    mistakes: ['Counting a repeated activate twice, so a layer looks busier than it is.', 'Breaking ties toward the smaller layer index.', 'Trusting the heap top without checking it against the live counter, returning a layer whose count has since dropped.', 'Leaving the heap empty at the start, so an all-off matrix has no answer.'],
    hints: ['Does the query need to know which cells are on, or only how many per layer?', 'A count can go down. Instead of finding the old heap entry, what if you simply pushed a new one and ignored old ones later?', 'How can one number order by count first and by layer second?'],
    interview: 'Clarify the tie rule and the all-off answer first. State the O(n³) query baseline, then keep per-layer counts. Offer the lazy max-heap (or an ordered set of (count, layer)) and argue the amortised cost: every key is pushed once and popped at most once.',
  },
  examples: [
    { name: 'Ties go to the larger layer', raw: { n: '3', ops: 'activate 0 0 0\nactivate 0 1 1\nactivate 2 2 2\nmost\nactivate 2 0 1\nmost\ndeactivate 0 0 0\nmost' }, why: 'Layer 0 leads first; then layers 0 and 2 tie and 2 wins; then layer 2 leads alone.' },
    { name: 'Stale keys get thrown away', raw: { n: '2', ops: 'activate 1 0 0\nactivate 1 1 1\ndeactivate 1 0 0\ndeactivate 1 1 1\nactivate 0 1 0\nmost' }, why: 'Layer 1 rose and fell again, leaving outdated keys on top of the heap; the query pops them until layer 0\'s live key appears.' },
    { name: 'n = 1 with repeated updates', raw: { n: '1', ops: 'most\nactivate 0 0 0\nactivate 0 0 0\ndeactivate 0 0 0\ndeactivate 0 0 0\nmost' }, why: 'The smallest cube; repeating an update must leave the count unchanged.' },
    { name: 'Everything off again', raw: { n: '3', ops: 'activate 1 1 1\ndeactivate 1 1 1\nmost' }, why: 'All layers are back at zero, so the answer is the top layer, n - 1 = 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 3);
    const k = randInt(rand, 1, 7);
    const lines: string[] = [];
    for (let t = 0; t < k; t++) {
      const r = rand();
      if (r < 0.3) lines.push('most');
      else lines.push(`${r < 0.7 ? 'activate' : 'deactivate'} ${S(randInt(rand, 0, n - 1))} ${S(randInt(rand, 0, n - 1))} ${S(randInt(rand, 0, n - 1))}`);
    }
    return { n: S(n), ops: lines.join('\n') };
  },
});
