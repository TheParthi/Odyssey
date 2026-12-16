import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

type Row = [number, number];

interface In {
  readonly root: number;
  readonly children: Row[];
}

const header = solveNote(
  'returns the ENTER/EXIT log of a left-then-right depth-first visit, ending with "DEPTH d", the most non-null visits active at once',
  'root (a node number or -1) and children (one [left, right] pair per node, -1 for none)',
  'A plain function; the traversal\'s bookkeeping lives in local variables so every change can be watched.',
  'Turning a recursive tree walk into an explicit-stack loop, as needed when a deep tree would overflow the call stack.',
);

const MAX_N = 8;

function parseChildren(raw: string | undefined): Parsed<Row[]> {
  const text = (raw ?? '').trim();
  if (text === '') return { ok: true, input: [] };
  const parts = text.split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (parts.length > MAX_N) return err('children', `${S(parts.length)} nodes is over the limit of ${S(MAX_N)} here, so every log line stays readable.`);
  const n = parts.length;
  const out: Row[] = [];
  for (const [k, p] of parts.entries()) {
    const xs = p.split(/[\s,]+/);
    if (xs.length !== 2 || !xs.every((x) => /^-?\d+$/.test(x))) return err('children', `Row ${S(k)} ("${p}") should be two whole numbers "left right" (use -1 for no child).`);
    const l = Number(xs[0]);
    const r = Number(xs[1]);
    for (const c of [l, r]) {
      if (c < -1 || c >= n) return err('children', `Row ${S(k)}: child ${S(c)} is not -1 or a node number from 0 to ${S(n - 1)}.`);
    }
    out.push([l, r]);
  }
  return { ok: true, input: out };
}

function checkTree(root: number, children: Row[]): string | null {
  const n = children.length;
  if (n === 0) return root === -1 ? null : 'With no nodes, root must be -1.';
  if (root === -1) return 'There are nodes, so root must be one of them, not -1.';
  const parent = new Array<number>(n).fill(-1);
  for (const [u, row] of children.entries()) {
    for (const c of row) {
      if (c === -1) continue;
      if (c === root) return `Node ${S(u)} lists the root ${S(root)} as a child; the root has no parent.`;
      if (parent[c] !== -1) return `Node ${S(c)} is listed as a child twice (by ${S(parent[c])} and ${S(u)}).`;
      parent[c] = u;
    }
  }
  const seen = new Set<number>([root]);
  const todo = [root];
  while (todo.length > 0) {
    const u = todo.pop() ?? -1;
    for (const c of children[u] ?? []) {
      if (c !== -1 && !seen.has(c)) {
        seen.add(c);
        todo.push(c);
      }
    }
  }
  if (seen.size !== n) return `Only ${S(seen.size)} of the ${S(n)} nodes can be reached from root ${S(root)}; every node must hang below the root.`;
  return null;
}

function picture(v: Vars, input: In): Viz {
  const logs = Array.isArray(v['logs']) ? (v['logs'] as string[]) : [];
  const entered = logs.filter((x) => x.startsWith('ENTER')).map((x): number => Number(x.split(' ')[1]));
  const frame = Array.isArray(v['frame']) ? (v['frame'] as number[]) : null;
  const cur = typeof v['u'] === 'number' && v['u'] >= 0 ? v['u'] : frame !== null ? (frame[0] ?? null) : null;
  const stack = Array.isArray(v['stack']) ? (v['stack'] as number[][]).map((f): number => f[0] ?? -1) : [];
  return {
    kind: 'tree',
    nodes: input.children.map(([l, r], id) => ({ id, value: id, left: l === -1 ? null : l, right: r === -1 ? null : r })),
    root: input.root === -1 ? null : input.root,
    current: cur,
    visited: entered,
    queue: stack,
    output: [entered],
  };
}

export const simulateRecursiveTreeTraversal = problem<In, string[]>({
  id: 'simulate-recursive-tree-traversal',
  title: 'Simulate Recursive Tree Traversal',
  source: restCredit(1473, 'Simulate Recursive Tree Traversal', [tufPage('simulate-recursive-tree-traversal', 'Simulate Recursive Tree Traversal')]),
  family: 'tree',
  catalogueIds: ['t1473'],
  fields: [
    { name: 'root', label: 'Root', hint: 'The root node\'s number, or -1 for an empty tree.' },
    { name: 'children', label: 'Children', hint: `One row "left right" per node (row 0 is node 0), separated by ; or new lines; -1 means no child. Up to ${S(MAX_N)} nodes; leave empty for no nodes.` },
  ],
  limits: `0–${S(MAX_N)} nodes forming one valid binary tree, so every log line can be followed. The original allows up to 200,000 nodes, where only an explicit stack is safe.`,
  parse(raw): Parsed<In> {
    const c = parseChildren(raw['children']);
    if (!c.ok) return c;
    const r = intValue(raw['root'], 'root', -1, Math.max(-1, c.input.length - 1));
    if (!r.ok) return r;
    const bad = checkTree(r.input, c.input);
    if (bad !== null) return err('children', bad);
    return { ok: true, input: { root: r.input, children: c.input } };
  },
  oracle({ root, children }) {
    const kids = (u: number): Row => children[u] ?? [-1, -1];
    const walk = (u: number, d: number): string[] => (u === -1 ? [] : [`ENTER ${S(u)} ${S(d)}`, ...walk(kids(u)[0], d + 1), ...walk(kids(u)[1], d + 1), `EXIT ${S(u)} ${S(d)}`]);
    const height = (u: number): number => (u === -1 ? 0 : 1 + Math.max(height(kids(u)[0]), height(kids(u)[1])));
    return [...walk(root, 0), `DEPTH ${S(height(root))}`];
  },
  format: (o) => o.join(' | '),
  pic: picture,
  brute: {
    name: 'Plain recursion',
    idea: 'Write visit(u, depth) exactly as described and let the language\'s call stack do the work, keeping a live count of active non-null calls and its peak. Simple, but a 200,000-node chain would overflow the real call stack.',
    watch: ['u', 'depth', 'state', 'logs'],
    listing: `function solve({ root, children }) {
  const logs = [];
  const state = { active: 0, deepest: 0 };
  visit(root, 0, children, logs, state);
  logs.push(\`DEPTH \${state.deepest}\`);
  return logs;
}
function visit(u, depth, children, logs, state) {
  if (u === -1) return;
  state.active++;
  state.deepest = Math.max(state.deepest, state.active);
  logs.push(\`ENTER \${u} \${depth}\`);
  visit(children[u][0], depth + 1, children, logs, state);
  visit(children[u][1], depth + 1, children, logs, state);
  logs.push(\`EXIT \${u} \${depth}\`);
  state.active--;
}`,
    notes: [
      header,
      N(2, 'Creates logs, the list of output lines.', 'Every ENTER and EXIT is appended here in the order it happens.', 'An empty array of strings.', 'Printing straight away would not give the caller one value to compare.', 'Collecting the output of a traversal.'),
      N(3, 'Creates state: active calls now, and the peak so far.', 'The answer needs the most non-null calls alive at one moment.', 'An object so every recursive call updates the same two counters.', 'Returning heights from each call would also work, as the check below does.', 'Sharing counters across a recursion.'),
      N(4, 'Starts the walk at the root with depth 0.', 'The root is at depth 0 by the statement.', 'Calls visit with the shared logs and counters.', 'Starting at depth 1 would make every logged depth one too big.', 'Kicking off a recursive traversal.'),
      N(5, 'Appends the final DEPTH line.', 'The peak is known only after the whole walk.', 'A template string with state.deepest.', 'Putting it first would break the required order.', 'Finishing a log with a summary line.'),
      N(6, 'Returns the full log.', 'The traversal is complete.', 'logs holds every line in order.', 'Joining into one string is left to the caller.', 'The end of a traversal.'),
      N(8, 'Enters visit for node u at depth depth.', 'This is the recursive routine the log must reproduce.', 'Receives the node, its depth and the shared data.', 'A closure inside solve would avoid passing the shared data.', 'Every recursive depth-first walk.'),
      N(9, 'Returns at once for a missing child.', 'Null nodes print nothing and do not count as active.', 'Checks u === -1 before any work.', 'Checking children before calling saves calls but changes nothing in the log.', 'The base case of a tree recursion.'),
      N(10, 'Counts this call as active.', 'A non-null call is now on the stack.', 'Adds one to state.active.', 'Using depth + 1 would give the same number here.', 'Tracking live recursion frames.'),
      N(11, 'Updates the peak of active calls.', 'DEPTH is the largest number of active calls at any moment.', 'Math.max of the old peak and the current count.', 'Computing the tree height separately gives the same value.', 'Recording a running maximum.'),
      N(12, 'Logs ENTER for this node and depth.', 'Entering is printed before either child is visited.', 'A template string "ENTER u depth".', 'Logging after the children would be a post-order log.', 'Pre-order work in a depth-first walk.'),
      N(13, 'Visits the left child one level deeper.', 'Left is always explored before right.', 'Calls visit on children[u][0] with depth + 1.', 'Visiting right first would change the order of the log.', 'The first recursive call of a tree walk.'),
      N(14, 'Visits the right child one level deeper.', 'The left subtree has been fully logged by now.', 'Calls visit on children[u][1] with depth + 1.', 'An explicit stack can replace this call, as the optimal version does.', 'The second recursive call of a tree walk.'),
      N(15, 'Logs EXIT for this node and depth.', 'Exiting is printed after both subtrees are done.', 'A template string "EXIT u depth".', 'Logging it earlier would put it before the children\'s lines.', 'Post-order work in a depth-first walk.'),
      N(16, 'Marks this call as no longer active.', 'The call is about to return, so it leaves the stack.', 'Subtracts one from state.active.', 'Forgetting this makes the peak grow forever.', 'Tracking live recursion frames.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is entered once and each of the up to n + 1 null children costs one call; the call stack holds h frames, where h is the tree height (n for a chain).' },
  },
  optimal: {
    name: 'Explicit stack of frames',
    idea: 'Keep your own stack of frames [node, depth, next]: next is 0 before the left child, 1 before the right child, 2 when both are done. The top frame logs ENTER the first time it is seen, pushes its next child, and logs EXIT and pops when next reaches 2.',
    watch: ['frame', 'child', 'stack', 'deepest', 'logs'],
    listing: `function solve({ root, children }) {
  const logs = [];
  const stack = [];
  let deepest = 0;
  let frame = null;
  let child = -1;
  if (root !== -1) stack.push([root, 0, 0]);
  while (stack.length > 0) {
    frame = stack[stack.length - 1];
    if (frame[2] === 0) {
      logs.push(\`ENTER \${frame[0]} \${frame[1]}\`);
      deepest = Math.max(deepest, stack.length);
    }
    if (frame[2] === 2) {
      logs.push(\`EXIT \${frame[0]} \${frame[1]}\`);
      stack.pop();
    } else {
      child = children[frame[0]][frame[2]];
      frame[2]++;
      if (child !== -1) stack.push([child, frame[1] + 1, 0]);
    }
  }
  logs.push(\`DEPTH \${deepest}\`);
  return logs;
}`,
    notes: [
      header,
      N(2, 'Creates logs, the list of output lines.', 'ENTER and EXIT lines are appended in the order they happen.', 'An empty array of strings.', 'Printing directly would not give the caller one value.', 'Collecting the output of a traversal.'),
      N(3, 'Creates the explicit stack of frames.', 'It replaces the call stack, so a very deep tree cannot overflow it.', 'An empty array used with push and pop.', 'A linked list of frames works too but is slower in JavaScript.', 'Turning recursion into iteration.'),
      N(4, 'Starts the peak stack size at 0.', 'An empty tree must report DEPTH 0.', 'A plain number that only ever grows.', 'Starting at 1 would be wrong for the empty tree.', 'A running maximum with a safe start.'),
      N(5, 'Declares frame, the frame on top of the stack.', 'Each pass works on the top frame only, just as only the newest call runs.', 'Starts as null; set at the top of every pass.', 'Popping and re-pushing the frame would also work, with more steps.', 'Simulating the current call.'),
      N(6, 'Declares child, the child about to be visited.', 'The frame\'s next field says which child comes next.', 'Starts at -1, meaning none.', 'Reading it inline in the push would hide the value from the trace.', 'Naming an intermediate value.'),
      N(7, 'Pushes the root frame [root, depth 0, next 0] unless the tree is empty.', 'The walk begins with the call visit(root, 0); a null root makes no frame.', 'A single-line if guarding a push.', 'Pushing -1 and skipping it later would add a useless step.', 'Seeding an explicit-stack traversal.'),
      N(8, 'Loops while some frame is still active.', 'An empty stack means the outer call has returned.', 'Checks stack.length > 0 before each pass.', 'A recursion would end the same way when its first call returns.', 'The main loop of an explicit-stack walk.'),
      N(9, 'Looks at the top frame without removing it.', 'The newest active call is the one that runs next.', 'Reads the last element of the stack.', 'Popping it would lose it before its children finish.', 'Peeking at a stack.'),
      N(10, 'Checks whether this frame has just been entered.', 'next = 0 means neither child has been started, so this is its first appearance.', 'Compares the frame\'s third field with 0.', 'A separate visited set would work but costs memory.', 'Detecting a call\'s entry in a simulation.'),
      N(11, 'Logs ENTER for the frame\'s node and depth.', 'Entering is printed before either child.', 'A template string with frame[0] and frame[1].', 'Logging at push time gives the same order here, but splits the rule across two places.', 'Pre-order work in a depth-first walk.'),
      N(12, 'Updates the peak stack size.', 'The stack holds exactly the active non-null calls, so its size is the live depth.', 'Math.max of the old peak and stack.length.', 'Checking after every push gives the same peak.', 'Recording a running maximum.'),
      N(14, 'Checks whether both children are done.', 'next = 2 means the call has finished its work.', 'Compares the frame\'s third field with 2.', 'Counting children seen in another array would duplicate the field.', 'Detecting a call\'s exit in a simulation.'),
      N(15, 'Logs EXIT for the frame\'s node and depth.', 'Exiting is printed after both subtrees.', 'A template string with frame[0] and frame[1].', 'Logging when the last child is pushed would be too early.', 'Post-order work in a depth-first walk.'),
      N(16, 'Pops the finished frame.', 'The call returns, and its parent becomes the top again.', 'stack.pop() removes the last frame.', 'Leaving it would loop forever on the same frame.', 'Returning from a simulated call.'),
      N(18, 'Reads the child this frame should visit next.', 'next is 0 for the left child and 1 for the right one.', 'children[node][next] picks the right slot.', 'Two branches for left and right would repeat the same code.', 'Choosing the next step of a simulated call.'),
      N(19, 'Advances the frame\'s next field.', 'When control comes back to this frame it must move to the following child.', 'Increments frame[2]; the frame inside the stack is the same array.', 'Advancing after the child returns needs a way to notice the return.', 'Saving a call\'s place in a simulation.'),
      N(20, 'Pushes a frame for the child unless it is missing.', 'A null child makes no call that counts, so nothing is pushed.', 'A single-line if; the new frame has depth + 1 and next 0.', 'Pushing nulls and skipping them would inflate the stack size and the peak.', 'Simulating a recursive call.'),
      N(23, 'Appends the final DEPTH line.', 'The peak is known only after the walk ends.', 'A template string with deepest.', 'Putting it first would break the required order.', 'Finishing a log with a summary line.'),
      N(24, 'Returns the full log.', 'Every frame has been entered and exited.', 'logs holds the lines in order.', 'Joining them is left to the caller.', 'The end of a traversal.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node\'s frame is pushed once and visited three times (enter, after left, after right); the stack holds at most h frames for a tree of height h, on the heap instead of the call stack.' },
  },
  teaching: {
    statement: 'A binary tree is given as one [left, right] pair per node (-1 means no child) and a root (-1 for an empty tree). A recursive visit(u, depth) does nothing for -1; otherwise it logs "ENTER u depth", visits the left child and then the right child at depth + 1, and logs "EXIT u depth". Starting from visit(root, 0), produce the same log without recursion, and end it with "DEPTH d", where d is the most non-null visit calls that were active at the same time.',
    inputFormat: 'root: a node number or -1. children: row k is "left right" for node k.',
    outputFormat: 'The log lines in order, ending with "DEPTH d" (shown here joined by " | ").',
    intuition: 'A recursive call only needs to remember where it is: before the left child, before the right child, or done. Store that as a small number in a frame on your own stack and you can pause and resume calls exactly as the language would.',
    bruteForce: 'Write the recursion directly with a live count of active calls: O(n) time, but the call stack grows to the tree height, which can be 200,000 for a chain.',
    optimal: 'An explicit stack of [node, depth, next] frames: O(n) time and O(h) memory on the heap, so no stack overflow.',
    edgeCases: ['Empty tree (root -1) → just "DEPTH 0".', 'A single node → ENTER, EXIT and DEPTH 1.', 'A chain where every node has only a right child → depth equals n, the case that breaks real recursion.', 'The root does not have to be node 0.'],
    mistakes: ['Counting null children as active calls, which inflates DEPTH.', 'Reporting the tree height in edges instead of the number of active calls (one less).', 'Popping a frame before its children are done, which logs EXIT too early.'],
    hints: ['What three moments in a call\'s life does the log care about?', 'What is the size of your stack when the deepest node is entered?'],
    interview: 'Describe a frame as the minimal state of a paused call. Mention that DEPTH equals the height counted in nodes, and that the explicit stack is required because 200,000 nested calls would overflow most call stacks.',
  },
  examples: [
    { name: 'Root is not node 0', raw: { root: '2', children: '-1 -1; 0 3; 1 4; -1 -1; -1 -1' }, why: 'Node 2 is the root; node 1 has two children, so the peak is 3 active calls.' },
    { name: 'Empty tree', raw: { root: '-1', children: '' }, why: 'Nothing is logged except DEPTH 0.' },
    { name: 'Single node', raw: { root: '0', children: '-1 -1' }, why: 'One call, so DEPTH is 1 although the tree has height 0 in edges.' },
    { name: 'Right-leaning chain', raw: { root: '0', children: '-1 1; -1 2; -1 3; -1 -1' }, why: 'Every node is active at once at the bottom: DEPTH equals n, the case that overflows real recursion for huge n.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, MAX_N);
    if (n === 0) return { root: '-1', children: '' };
    const label = Array.from({ length: n }, (_, k): number => k);
    for (let k = n - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const t = label[k] ?? 0;
      label[k] = label[j] ?? 0;
      label[j] = t;
    }
    const rows: Row[] = Array.from({ length: n }, (): Row => [-1, -1]);
    for (let k = 1; k < n; k++) {
      for (;;) {
        const p = label[randInt(rand, 0, k - 1)] ?? 0;
        const side = randInt(rand, 0, 1);
        const row = rows[p];
        if (row !== undefined && row[side] === -1) {
          row[side] = label[k] ?? 0;
          break;
        }
      }
    }
    return { root: S(label[0] ?? 0), children: rows.map(([l, r]) => `${S(l)} ${S(r)}`).join('; ') };
  },
});
