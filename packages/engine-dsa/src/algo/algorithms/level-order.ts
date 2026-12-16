import { levelTree, randInt, writeLevelTree, type TreeNode } from '../inputs.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { leetcode, tufCredit, tufPage } from './sources.js';
import { N, levelArray, worldOf } from './tree/kit.js';

interface In {
  readonly root: TreeNode | null;
}

const listing = `function solve({ root }) {
  const levels = [];
  if (root === null) return levels;
  const queue = [root];
  while (queue.length > 0) {
    const size = queue.length;
    const level = [];
    for (let k = 0; k < size; k++) {
      const node = queue.shift();
      level.push(node.val);
      if (node.left !== null) queue.push(node.left);
      if (node.right !== null) queue.push(node.right);
    }
    levels.push(level);
  }
  return levels;
}`;

const S = String;

const brute: Approach<In, number[][]> = {
  key: 'brute',
  name: 'Height first, then one depth-first walk per level',
  idea: 'Find the height h of the tree, then for each depth d from 0 to h − 1 walk down from the root and keep only the nodes exactly d steps below it. Every level costs a fresh walk from the top, so the work is O(n·h): up to O(n²) for a tree that is one long chain.',
  listing: `function solve({ root }) {
  function height(node) {
    if (node === null) return 0;
    return 1 + Math.max(height(node.left), height(node.right));
  }
  function collect(node, depth, level) {
    if (node === null) return;
    if (depth === 0) {
      level.push(node.val);
      return;
    }
    collect(node.left, depth - 1, level);
    collect(node.right, depth - 1, level);
  }
  const levels = [];
  const h = height(root);
  for (let d = 0; d < h; d++) {
    const level = [];
    collect(root, d, level);
    levels.push(level);
  }
  return levels;
}`,
  syntaxLines: [5, 11, 14, 21, 23],
  notes: [
    N(1, 'Declares solve, which lists the tree level by level without a queue.', 'The playground and the tests call solve with the root of the parsed tree.', 'root is a node { val, left, right }, or null for an empty tree.', 'Taking the root node keeps the same input as the queue version.', 'Every tree function starts from its root node.'),
    N(2, 'Defines height, the number of levels under a node.', 'The levels must be known in advance so each can be collected in turn.', 'height calls itself on both children and keeps the larger answer.', 'A queue could count levels too, but then it would already be the optimal method.', 'Any bottom-up tree measure: height, size, sums.'),
    N(3, 'An empty subtree has height 0.', 'This base case stops the recursion below every leaf.', 'A leaf then gets 1 + max(0, 0) = 1.', 'Returning 0 for null avoids a special case for leaves.', 'The base case of a bottom-up tree measure.'),
    N(4, 'The height is this node plus its taller subtree.', 'The deepest level hangs under whichever side goes further down.', 'Both subtrees are measured, Math.max picks the larger, and 1 counts this node.', 'Counting nodes (not edges) makes the height equal to the number of levels.', 'Combining the answers of two subtrees.'),
    N(6, 'Defines collect, which gathers the nodes exactly depth steps below node.', 'One call with depth d from the root produces level d, left to right.', 'Each step down lowers depth by one; depth 0 means "this node is on the level".', 'Recursion keeps left before right, which gives left-to-right order within a level.', 'Selecting nodes at a fixed distance in a tree.'),
    N(7, 'Stops at an empty subtree.', 'A missing child has no nodes on any level.', 'Returning at once ends this branch of the walk.', 'Checking here instead of before each call keeps the two calls below simple.', 'The base case of a recursive walk.'),
    N(8, 'Checks whether this node sits on the wanted level.', 'Only nodes exactly d steps from the root belong to level d.', 'depth has been lowered by one per step, so 0 means the target level is reached.', 'Counting down avoids passing both the target and the current depth.', 'Stopping a walk at a fixed depth.'),
    N(9, 'Adds the node’s value to the level.', 'This node is on the level being collected.', 'push appends, and left subtrees are walked first, so values come out left to right.', 'Appending to a shared list avoids joining lists from every call.', 'Collecting the nodes a walk selects.'),
    N(10, 'Stops going deeper below this node.', 'Its children are on the next level, not this one.', 'Returning skips the two calls below.', 'Walking further would only waste calls that find nothing at this depth.', 'Cutting a walk short once the target is reached.'),
    N(12, 'Looks for level nodes in the left subtree.', 'Left comes first so the level reads left to right.', 'The child is one step further down, so depth goes down by one.', 'The same call as on the right; only the child differs.', 'Walking into a child with one less step to go.'),
    N(13, 'Looks for level nodes in the right subtree.', 'The rest of this level, further right, is under the right child.', 'Again depth goes down by one.', 'Right after left keeps the order within the level.', 'Walking into the second child.'),
    N(15, 'Creates the list of levels to return.', 'The answer groups values by depth, so it is a list of lists.', 'Each finished level is appended as its own array.', 'Building per-level lists, as the queue version does.', 'Any output grouped by distance from a start.'),
    N(16, 'Measures how many levels the tree has.', 'The loop below needs to know how many levels to collect.', 'An empty tree gives 0, so no level is collected and [] is returned.', 'Measuring first is the extra pass the queue version never needs.', 'Sizing a loop from a tree measure.'),
    N(17, 'Goes through the depths from the top level down.', 'Levels must appear top to bottom in the answer.', 'd runs from 0 (the root alone) to h − 1 (the deepest level).', 'Each pass starts again from the root, which is where the O(n·h) cost comes from.', 'Processing levels one at a time.'),
    N(18, 'Starts an empty list for level d.', 'collect fills it with the nodes of this level.', 'A fresh array each pass, so earlier levels are not touched.', 'Passing the list into collect avoids returning and joining lists.', 'Grouping output per pass.'),
    N(19, 'Collects level d by walking down from the root.', 'Every node at depth d is reached by a walk exactly d steps long.', 'collect fills level in left-to-right order.', 'A fresh walk per level is simple but repeats the upper levels each time.', 'Calling a recursive helper with a target depth.'),
    N(20, 'Adds the finished level to the answer.', 'Level d is complete once its walk returns.', 'The level list is appended as one element.', 'Pushing once per level, after the walk.', 'Closing a group.'),
    N(22, 'Returns the levels, top to bottom.', 'All h levels have been collected.', 'An empty tree gives [].', 'The same answer shape as the queue version.', 'The end of a level-by-level listing.'),
  ],
  complexity: { time: 'O(n·h)', space: 'O(h)', reason: 'Measuring the height is O(n). Collecting level d walks every node above it again, so the h levels together cost O(n·h): O(n log n) when balanced, O(n²) for a chain. The recursion is at most h calls deep.' },
  run({ root }, t) {
    const w = worldOf(levelArray(root));
    const levels: number[][] = [];
    const visited: number[] = [];
    const frames: number[] = [];
    let level: number[] = [];
    const pic = (current: number | null): Viz => w.viz({ current, visited, waiting: [...frames].reverse(), output: [...levels, ...(level.length > 0 ? [level] : [])] });
    t.emit('define', 2, 'height(node) is defined: the number of levels under node.', pic(null));
    t.emit('define', 6, 'collect(node, depth, level) is defined: it gathers the nodes depth steps below node.', pic(null));
    t.emit('start', 15, 'levels starts empty. The waiting row will show the call stack, innermost first.', pic(null), [['levels', []]]);
    const height = (id: number | null): number => {
      if (id === null) {
        t.emit('base', 3, 'height(null) = 0: an empty subtree has no levels.', pic(frames[frames.length - 1] ?? null));
        return 0;
      }
      frames.push(id);
      const hl = height(w.left(id));
      const hr = height(w.right(id));
      frames.pop();
      const hh = 1 + Math.max(hl, hr);
      t.emit('height', 4, `height(${w.label(id)}) = 1 + max(${S(hl)}, ${S(hr)}) = ${S(hh)}.`, pic(id), [['height', hh]]);
      return hh;
    };
    const h = height(w.root);
    t.emit('h', 16, h === 0 ? 'The tree is empty: h = 0, so there are no levels to collect.' : `h = ${S(h)}: the tree has ${S(h)} level(s).`, pic(null), [['h', h]]);
    const collect = (id: number | null, depth: number) => {
      if (id === null) {
        t.emit('base', 7, 'collect(null): an empty subtree has nothing on any level.', pic(frames[frames.length - 1] ?? null));
        return;
      }
      frames.push(id);
      t.emit('test', 7, `collect(${w.label(id)}, ${S(depth)}): a real node, so keep looking.`, pic(id), [['depth', depth]]);
      t.emit('test', 8, depth === 0 ? `depth is 0: ${w.label(id)} is on this level.` : `depth is ${S(depth)}: this level is further down, below ${w.label(id)}.`, pic(id), [['depth', depth]]);
      if (depth === 0) {
        level.push(w.val(id));
        if (!visited.includes(id)) visited.push(id);
        t.emit('record', 9, `Add ${S(w.val(id))} to this level: [${level.join(', ')}].`, pic(id), [['level', [...level]]]);
        t.emit('stop', 10, `Stop below ${w.label(id)}: its children belong to the next level.`, pic(id));
        frames.pop();
        return;
      }
      t.emit('recurse', 12, `Look in the left subtree of ${w.label(id)} with depth ${S(depth - 1)}.`, pic(id), [['depth', depth - 1]]);
      collect(w.left(id), depth - 1);
      t.emit('recurse', 13, `Look in the right subtree of ${w.label(id)} with depth ${S(depth - 1)}.`, pic(id), [['depth', depth - 1]]);
      collect(w.right(id), depth - 1);
      frames.pop();
    };
    for (let d = 0; ; d++) {
      t.emit('check', 17, d < h ? `d = ${S(d)}: collect level ${S(d)} of ${S(h)}.` : `d = ${S(d)} reaches h = ${S(h)}: every level is collected.`, pic(null), [['d', d], ['h', h]]);
      if (d >= h) break;
      level = [];
      t.emit('level', 18, `Start level ${S(d)}, empty for now.`, pic(null), [['level', []]]);
      t.emit('call', 19, `Walk down from the root, ${w.label(w.root)}, looking ${S(d)} step(s) below it.`, pic(w.root), [['d', d]]);
      collect(w.root, d);
      levels.push(level);
      const done = level;
      level = [];
      t.emit('level-done', 20, `Level ${S(d)} is complete: [${done.join(', ')}].`, pic(null), [['levels', levels.length]]);
    }
    t.emit('done', 22, `Return ${S(levels.length)} level(s), top to bottom.`, pic(null), [['answer', levels]]);
    return levels;
  },
};

export const levelOrder: AlgorithmDef<In, number[][]> = {
  id: 'level-order',
  title: 'Level order traversal',
  source: tufCredit(5, 'Level Order Traversal', 315, [tufPage('level-order-traversal', 'Level Order Traversal'), leetcode('binary-tree-level-order-traversal', 102, 'Binary Tree Level Order Traversal')]),
  family: 'tree',
  catalogueIds: ['t0005'],
  optimalName: 'Breadth-first search with a queue',
  approaches: [brute],
  fields: [{ name: 'tree', label: 'Tree, level by level', hint: 'Values row by row, null for a missing child: 5, -3, 12, null, null, 8, 1. Up to 15 nodes.' }],
  limits: '0–15 nodes, each value from -99 to 99.',
  parse(raw) {
    const root = levelTree(raw['tree'], 'tree', { maxNodes: 15, lo: -99, hi: 99 });
    if (!root.ok) return root;
    return { ok: true, input: { root: root.input } };
  },
  run({ root }, t) {
    // Number the nodes in level order so the picture can name them; the walk itself is traced below.
    const ids = new Map<TreeNode, number>();
    const nodes: Array<{ id: number; value: number; left: number | null; right: number | null }> = [];
    if (root !== null) {
      const q: TreeNode[] = [root];
      while (q.length > 0) {
        const n = q.shift();
        if (n === undefined) break;
        ids.set(n, ids.size);
        if (n.left !== null) q.push(n.left);
        if (n.right !== null) q.push(n.right);
      }
      for (const [n, id] of ids) nodes[id] = { id, value: n.val, left: n.left === null ? null : (ids.get(n.left) ?? null), right: n.right === null ? null : (ids.get(n.right) ?? null) };
    }
    const levels: number[][] = [];
    const queue: TreeNode[] = [];
    const visited: number[] = [];
    let current: number | null = null;
    let level: number[] = [];
    const pic = (): Viz => ({
      kind: 'tree',
      nodes,
      root: root === null ? null : (ids.get(root) ?? null),
      current,
      visited: [...visited],
      queue: queue.map((n) => ids.get(n) ?? -1),
      output: [...levels, ...(level.length > 0 ? [level] : [])],
    });
    const q = () => queue.map((n) => n.val);
    t.emit('start', 2, 'No levels yet. Each finished level will be added as one list.', pic());
    if (root === null) {
      t.emit('empty', 3, 'The tree is empty, so there are no levels: return [].', pic(), [['root', null]]);
      return levels;
    }
    t.emit('check', 3, `The tree has a root, ${String(root.val)}, so there is at least one level.`, pic());
    queue.push(root);
    t.emit('enqueue', 4, `The queue starts with the root alone: [${q().join(", ")}]. It always holds nodes waiting to be visited, oldest first.`, pic(), [['queue', q()]]);
    while (queue.length > 0) {
      t.emit('check', 5, `The queue holds ${String(queue.length)} node(s), so there is another level to read.`, pic(), [['queue', q()]]);
      const size = queue.length;
      t.emit('size', 6, `Right now the queue holds exactly one level: ${String(size)} node(s). Children added during this level go behind them.`, pic(), [['size', size], ['queue', q()]]);
      level = [];
      t.emit('level', 7, `Start level ${String(levels.length)}, empty for now.`, pic(), [['size', size]]);
      for (let k = 0; k < size; k++) {
        t.emit('iterate', 8, `Node ${String(k + 1)} of ${String(size)} in this level.`, pic(), [['k', k], ['size', size]]);
        const node = queue.shift();
        if (node === undefined) break;
        current = ids.get(node) ?? null;
        t.emit('dequeue', 9, `Take ${String(node.val)} from the front of the queue.`, pic(), [['node', node.val], ['queue', q()]]);
        level.push(node.val);
        visited.push(current ?? -1);
        t.emit('record', 10, `Add ${String(node.val)} to this level: [${level.join(', ')}].`, pic(), [['level', [...level]]]);
        if (node.left !== null) {
          queue.push(node.left);
          t.emit('enqueue', 11, `${String(node.val)} has a left child, ${String(node.left.val)}: it joins the back of the queue for the next level.`, pic(), [['queue', q()]]);
        }
        if (node.right !== null) {
          queue.push(node.right);
          t.emit('enqueue', 12, `${String(node.val)} has a right child, ${String(node.right.val)}: it joins the back of the queue.`, pic(), [['queue', q()]]);
        }
      }
      levels.push(level);
      const done = level;
      level = [];
      current = null;
      t.emit('level-done', 14, `Level ${String(levels.length - 1)} is complete: [${done.join(', ')}].`, pic(), [['levels', levels.length]]);
    }
    t.emit('check', 5, 'The queue is empty: there is no deeper level.', pic());
    t.emit('done', 16, `Return ${String(levels.length)} level(s), top to bottom.`, pic());
    return levels;
  },
  oracle({ root }) {
    // Depth-first instead of breadth-first: visit left before right and file each value under its depth.
    const out: number[][] = [];
    const walk = (n: TreeNode | null, d: number) => {
      if (n === null) return;
      (out[d] ??= []).push(n.val);
      walk(n.left, d + 1);
      walk(n.right, d + 1);
    };
    walk(root, 0);
    return out;
  },
  format: (o) => `[${o.map((l) => `[${l.join(', ')}]`).join(', ')}]`,
  listing,
  syntaxLines: [13, 15, 17],
  notes: [
    { line: 1, what: 'Declares the function and takes the root of the tree.', why: 'A tree is reached through its root node; every other node hangs off it.', how: '`root` is a node `{ val, left, right }`, or `null` for an empty tree.', choice: 'Taking a node rather than an array encoding, so the code walks real child links.', when: 'Every tree function starts from a node.' },
    { line: 2, what: 'Creates the list of levels to return.', why: 'The answer groups values by depth, so it is a list of lists.', how: 'Each finished level is appended as its own array.', choice: 'Building lists per level rather than one flat list, because the problem asks for the grouping.', when: 'Any output that is grouped by distance from a start.' },
    { line: 3, what: 'Returns at once for an empty tree.', why: 'There is nothing to put in the queue, and `[]` is the right answer.', how: 'Ends the function before the queue is created.', choice: 'An early return keeps the main loop free of null checks on the root.', when: 'Guarding the empty case at the top of a traversal.' },
    { line: 4, what: 'Starts the queue with the root.', why: 'Breadth-first order is "oldest discovered first", which is exactly what a queue gives.', how: 'The queue will always hold nodes discovered but not yet visited.', choice: 'A queue rather than recursion: recursion naturally goes deep first; a queue goes wide first.', when: 'Any breadth-first search — shortest paths in unweighted graphs, nearest-first exploration.' },
    { line: 5, what: 'Repeats while any node is waiting.', why: 'Each pass of this loop reads one whole level.', how: 'Stops when the last level added no children.', choice: 'One outer loop per level (rather than one per node) is what lets the answer be grouped.', when: 'Level-by-level processing.' },
    { line: 6, what: 'Counts the nodes in the queue right now.', why: 'At this moment the queue holds exactly one level; anything added during the loop belongs to the next.', how: 'The count is taken once, before any children are added.', choice: 'Snapshotting the size instead of storing (node, depth) pairs — same answer, less to carry.', when: 'Any BFS where you need to know where one level ends.' },
    { line: 7, what: 'Starts an empty list for this level.', why: 'Values from this level are collected together.', how: 'A fresh array each level, appended to `levels` at the end.', choice: 'A new array per level rather than reusing one, so earlier levels are not overwritten.', when: 'Grouping output per pass.' },
    { line: 8, what: 'Visits exactly `size` nodes.', why: 'Those are the nodes of the current level and no more.', how: 'Children queued during these passes wait for the next level.', choice: 'Counting to `size` instead of looping until the queue is empty, which would merge levels.', when: 'Processing one BFS layer at a time.' },
    { line: 9, what: 'Takes the oldest node from the front of the queue.', why: 'Front-first is what makes the order left to right within a level.', how: '`shift` removes and returns the first element.', choice: '`shift` is O(n) on a JavaScript array; for large trees keep a head index instead (`queue[head++]`). At this size the clearer form is fine.', when: 'Dequeuing in any BFS.' },
    { line: 10, what: 'Records the node’s value in this level.', why: 'Visiting a node is reading its value into the answer.', how: 'Appended in the order nodes leave the queue.', choice: 'Recording on dequeue rather than on enqueue — either works here, dequeue matches "visit".', when: 'The "visit" action of a traversal.' },
    { line: 11, what: 'Queues the left child, if there is one.', why: 'It belongs to the next level and must be visited after everything already waiting.', how: 'Added at the back; checked for null so no empty slot is queued.', choice: 'Left before right is what makes each level read left to right.', when: 'Expanding a node’s neighbours in BFS.' },
    { line: 12, what: 'Queues the right child, if there is one.', why: 'Same reason as the left child — next level, after it.', how: 'Added at the back, behind the left child.', choice: 'Skipping nulls here rather than queuing them and skipping later keeps the queue honest about real nodes.', when: 'Expanding the second neighbour.' },
    { line: 14, what: 'Adds the finished level to the answer.', why: 'All `size` nodes of this level have been read.', how: 'The level list is appended as one element.', choice: 'Pushing once per level, after the inner loop, rather than inside it.', when: 'Closing a group.' },
    { line: 16, what: 'Returns the levels, top to bottom.', why: 'The queue is empty, so every node has been visited exactly once.', how: 'Level 0 is the root alone.', choice: 'Top to bottom is the natural BFS order; reverse it for the bottom-up variant.', when: 'The end of a level-order traversal.' },
  ],
  complexity: { time: 'O(n)', space: 'O(w)', reason: 'Each of the n nodes enters and leaves the queue once. The queue holds at most one level plus its children, so its size is bounded by w, the widest level (up to about n/2).' },
  teaching: {
    statement: 'Given the root of a binary tree, list its values level by level: first the root, then all nodes one step below it from left to right, then the next level, and so on.',
    inputFormat: 'The root of a binary tree, possibly empty. Here the tree is typed level by level, with null for a missing child.',
    outputFormat: 'A list of levels, each a list of values from left to right.',
    intuition: 'Visit nodes in the order they were discovered. A queue does exactly that, and counting the queue at the start of each level tells you where the level ends.',
    bruteForce: 'Measure the height h, then for each depth d walk down from the root and keep the nodes exactly d steps below it. Each level repeats the walk through the levels above it, so it costs O(n·h), up to O(n²) for a chain.',
    optimal: 'Breadth-first search with a queue; take the queue’s size at the start of each level and visit exactly that many nodes. O(n) time.',
    edgeCases: ['An empty tree gives [].', 'A single node gives [[value]].', 'A tree that leans one way gives one value per level.'],
    mistakes: ['Reading `queue.length` inside the inner loop condition, which changes as children are added and merges levels.', 'Queuing null children and then crashing on `node.val`.', 'Using a stack instead of a queue, which gives a depth-first order.'],
    hints: ['Which data structure gives you "first discovered, first visited"?', 'At the moment a level starts, what exactly is in the queue?', 'How many nodes should you take before starting the next level?'],
    interview: 'Say "BFS with a queue, size snapshot per level", then name the variants it unlocks: zigzag, right side view, bottom-up, level averages.',
  },
  examples: [
    { name: 'Three levels', raw: { tree: '5, -3, 12, null, null, 8, 1' }, why: 'The left child is a leaf; the right child has two children.' },
    { name: 'Single node', raw: { tree: '1' }, why: 'One level, one value.' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'The early return on line 3.' },
    { name: 'Leaning left', raw: { tree: '1, 2, null, 3, null, 4' }, why: 'One node per level; the queue never holds more than one.' },
  ],
  generate(rand) {
    // A random binary search tree from distinct values, written level by level.
    const n = randInt(rand, 0, 12);
    let root: TreeNode | null = null;
    const used = new Set<number>();
    for (let k = 0; k < n; k++) {
      const v = randInt(rand, -40, 40);
      if (used.has(v)) continue;
      used.add(v);
      const node: TreeNode = { val: v, left: null, right: null };
      if (root === null) {
        root = node;
        continue;
      }
      let cur: TreeNode = root;
      for (;;) {
        const side = v < cur.val ? 'left' : 'right';
        const next: TreeNode | null = cur[side];
        if (next === null) {
          cur[side] = node;
          break;
        }
        cur = next;
      }
    }
    return { tree: writeLevelTree(root) };
  },
};
