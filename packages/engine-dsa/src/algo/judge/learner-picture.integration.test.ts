import { runTraced } from '@odyssey/learner-js';
import { describe, expect, it } from 'vitest';
import { ALGORITHM_BY_ID } from '../registry.js';
import type { AlgorithmDef, TraceStep, Viz } from '../types.js';
import { foreignStacks } from './learner-picture.js';
import { traceLearnerAnyStyle } from './trace-learner.js';

/**
 * The pictures of a learner's own run: every one must follow what that code did, including when it
 * is wrong. Each case runs real JavaScript through the real recorder.
 */

type Def = AlgorithmDef<unknown, unknown>;

function trace(id: string, source: string, raw?: Readonly<Record<string, string>>): ReadonlyArray<TraceStep> {
  const def = ALGORITHM_BY_ID.get(id) as unknown as Def;
  const r = traceLearnerAnyStyle(def, source, raw ?? def.examples[0]?.raw ?? {}, runTraced);
  if (!r.ok) throw new Error(JSON.stringify(r));
  return r.trace.steps;
}

const pictures = <K extends Viz['kind']>(steps: ReadonlyArray<TraceStep>, kind: K) => steps.flatMap((s) => (s.viz.kind === kind ? [s.viz as Extract<Viz, { kind: K }>] : []));

const REVERSE = `function solve({ head }) {
  let prev = null;
  let cur = head;
  while (cur !== null) {
    const next = cur.next;
    cur.next = prev;
    prev = cur;
    cur = next;
  }
  return prev;
}`;

const links = (v: Extract<Viz, { kind: 'list' }>) => v.nodes.map((n) => n.next);

describe('linked lists', () => {
  const list = { values: '1, 2, 3, 4' };

  it('draws the nodes with the pointer variables, through the split state to the reversed list', () => {
    const viz = pictures(trace('reverse-list', REVERSE, list), 'list');
    expect(viz[0]?.nodes.map((n) => n.value)).toEqual([1, 2, 3, 4]);
    expect(links(viz[0]!)).toEqual([1, 2, 3, null]);
    // Half way: 2 → 1 → null on one side, 3 → 4 → null on the other.
    const split = viz.find((v) => v.marks['prev'] === 1 && v.marks['cur'] === 2);
    expect(split && links(split)).toEqual([null, 0, 3, null]);
    const end = viz.at(-1)!;
    expect(links(end)).toEqual([null, 0, 1, 2]);
    expect(end.marks).toMatchObject({ head: 0, prev: 3, cur: null });
  });

  it('follows a buggy version: losing the rest of the list shows the link it really made', () => {
    const buggy = `function solve({ head }) {
  let prev = null;
  let cur = head;
  while (cur !== null) {
    cur.next = prev;
    prev = cur;
    cur = cur.next;
  }
  return prev;
}`;
    const end = pictures(trace('reverse-list', buggy, list), 'list').at(-1)!;
    // `cur = cur.next` is already `prev`, so the loop ends after one pass: only the first link changed.
    expect(links(end)).toEqual([null, 2, 3, null]);
    expect(end.marks['prev']).toBe(0);
  });

  it('keeps a cycle as a cycle', () => {
    const src = `function solve({ head }) {
  let tail = head;
  while (tail.next !== null) tail = tail.next;
  tail.next = head;
  return null;
}`;
    expect(links(pictures(trace('reverse-list', src, list), 'list').at(-1)!)).toEqual([1, 2, 3, 0]);
  });

  it('tells equal values apart by identity, and says when it cuts a long structure', () => {
    const src = `function solve({ head }) {
  let chain = null;
  for (let i = 0; i < 60; i++) {
    chain = { val: 7, next: chain };
  }
  return head;
}`;
    const end = pictures(trace('reverse-list', src, list), 'list').at(-1)!;
    expect(new Set(end.nodes.map((n) => n.id)).size).toBe(40);
    expect(end.learner?.cut).toBe(true);
  });

  it('shows the plain view for code that holds no node', () => {
    const steps = trace('reverse-list', 'function solve() {\n  let total = 0;\n  return total;\n}', list);
    expect(steps.every((s) => s.viz.kind === 'hash')).toBe(true);
  });
});

describe('binary trees', () => {
  const tree = { tree: '3, 9, 20, null, null, 15, 7' };
  const BFS = `function solve({ root }) {
  const out = [];
  const queue = [root];
  while (queue.length > 0) {
    const node = queue.shift();
    out.push(node.val);
    if (node.left) queue.push(node.left);
    if (node.right) queue.push(node.right);
  }
  return [out];
}`;

  it('draws the tree with the current node labelled and the queued nodes marked', () => {
    const viz = pictures(trace('level-order', BFS, tree), 'tree');
    const v = viz.find((x) => x.learner?.marks['node'] === 1 && x.learner.groups.some(([k]) => k === 'queue'))!;
    expect(v.nodes.find((n) => n.id === 0)).toMatchObject({ value: 3, left: 1, right: 2 });
    expect(v.nodes[1]?.value).toBe(9);
    expect(v.learner?.groups).toEqual([['queue', [2]]]);
    expect(v.output).toEqual([]);
  });

  it('follows a version that changes the tree', () => {
    const src = `function solve({ root }) {
  const t = root.left;
  root.left = root.right;
  root.right = t;
  return [];
}`;
    const end = pictures(trace('level-order', src, tree), 'tree').at(-1)!;
    expect(end.nodes[0]).toMatchObject({ left: 2, right: 1 });
  });
});

describe('call stack', () => {
  const SUBSETS = `function solve({ nums }) {
  const out = [];
  function go(i, sum) {
    if (i === nums.length) {
      out.push(sum);
      return;
    }
    go(i + 1, sum + nums[i]);
    go(i + 1, sum);
  }
  go(0, 0);
  return out.sort((a, b) => a - b);
}`;

  it('lists the live frames with the arguments they were called with', () => {
    const steps = trace('subsets', SUBSETS, { nums: '5, 2' });
    const deepest = steps.reduce((a, s) => ((s.stack?.depth ?? 0) > (a.stack?.depth ?? 0) ? s : a));
    expect(deepest.stack?.frames.map((f) => f.fn)).toEqual(['solve', 'go', 'go', 'go']);
    expect(deepest.stack?.frames.at(-1)?.args).toEqual([['i', '2'], ['sum', '7']]);
    expect(steps[0]?.stack?.frames.map((f) => f.fn)).toEqual(['solve']);
    expect(steps.at(-1)?.stack?.depth).toBe(1);
  });

  it('keeps the answer and the line numbers of the code unchanged', () => {
    const def = ALGORITHM_BY_ID.get('subsets') as unknown as Def;
    const r = traceLearnerAnyStyle(def, SUBSETS, { nums: '5, 2' }, runTraced);
    expect(r.ok && r.agrees).toBe(true);
    expect(r.ok && r.trace.steps.every((s) => s.line >= 1 && s.line <= 13)).toBe(true);
  });

  it('pops frames that left by throwing', () => {
    const steps = trace(
      'subsets',
      `function solve({ nums }) {
  const boom = (x) => {
    throw new Error(String(x));
  };
  try {
    boom(1);
  } catch (e) {
    nums.length;
  }
  return [];
}`,
    );
    expect(steps.at(-1)?.stack?.depth).toBe(1);
  });

  it('has no panel for a run that never calls one function from another', () => {
    expect(trace('reverse-list', REVERSE).every((s) => s.stack === undefined)).toBe(true);
  });

  it('rebuilds the stack of a Python, Java or C++ trace from its call and return steps', () => {
    const s = (event: 'line' | 'call' | 'return', func: string, depth: number, vars: Array<[string, string]> = []) => ({ event, func, depth, vars });
    const stacks = foreignStacks([
      s('call', 'solve', 1),
      s('line', 'solve', 1, [['n', '2']]),
      s('call', 'go', 2),
      s('line', 'go', 2, [['i', '0']]),
      s('line', 'go', 2, [['i', '0'], ['x', '1']]),
      s('return', 'go', 2),
      s('line', 'solve', 1, [['n', '2']]),
    ]);
    expect(stacks[4]?.frames.map((f) => [f.fn, f.args])).toEqual([['solve', [['n', '2']]], ['go', [['i', '0']]]]);
    expect(stacks.at(-1)?.depth).toBe(1);
    expect(foreignStacks([s('call', 'solve', 1), s('line', 'solve', 1, [['n', '2']])])).toEqual([undefined, undefined]);
  });
});

describe('call stack coverage', () => {
  const def = ALGORITHM_BY_ID.get('subsets') as unknown as Def;
  const deepest = (steps: ReadonlyArray<TraceStep>) =>
    steps.reduce((a, s) => ((s.stack?.depth ?? 0) > (a.stack?.depth ?? 0) ? s : a)).stack?.frames.map((f) => `${f.fn}(${f.args.map(([, v]) => v).join(', ')})`);
  const run = (source: string) => {
    const r = traceLearnerAnyStyle(def, source, { nums: '5, 2' }, runTraced);
    if (!r.ok) throw new Error(JSON.stringify(r));
    return r;
  };

  it('frames a recursive arrow written without a body, and keeps the answer', () => {
    const r = run(`function solve({ nums }) {
  const total = (i) =>
    i === nums.length ? 0 : nums[i] + total(i + 1);
  return [total(0)].sort((a, b) => a - b);
}`);
    expect(deepest(r.trace.steps)?.map((f) => f.replace(/^solve\(.*\)$/, 'solve'))).toEqual(['solve', 'total(0)', 'total(1)', 'total(2)']);
    expect(r.trace.steps.at(-1)?.stack?.depth).toBe(4);
    expect(r.trace.steps.some((s) => s.line === 3)).toBe(true);
    expect(r.trace.output).toEqual([7]);
  });

  it('keeps a curried arrow, a comment holding an arrow and a braceless if intact', () => {
    const r = run(`function solve({ nums }) {
  const add = (a) => /* a => b */ (b) => a + b
  let f
  if (nums.length) f = (x) => ({ v: add(x)(1) })
  return [f(nums[0]).v]
}`);
    expect(r.trace.steps.at(-1)?.stack?.frames.map((x) => x.fn)).toEqual(['solve', 'f', 'add']);
    expect(r.trace.steps.some((s) => s.stack?.frames.some((f) => f.fn === 'f'))).toBe(true);
    expect(r.trace.output).toEqual([6]);
  });

  it('follows mutual recursion with early returns', () => {
    const r = run(`function solve({ nums }) {
  function even(n) {
    if (n === 0) return true;
    return odd(n - 1);
  }
  const odd = (n) => {
    if (n === 0) return false;
    return even(n - 1);
  };
  even(nums.length);
  return [];
}`);
    expect(deepest(r.trace.steps)?.slice(1)).toEqual(['even(2)', 'odd(1)', 'even(0)']);
    expect(r.trace.steps.at(-1)?.stack?.depth).toBe(1);
  });
});

describe('graphs', () => {
  const graph = { n: '3', source: '0', edges: '0 1 4\n1 2 1' };
  const DIJKSTRA = `function solve({ n, edges, source }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) {
    adj[u].push([v, w]);
    adj[v].push([u, w]);
  }
  const dist = new Array(n).fill(Infinity);
  const done = new Array(n).fill(false);
  dist[source] = 0;
  for (let round = 0; round < n; round++) {
    let u = -1;
    for (let i = 0; i < n; i++) {
      if (!done[i] && (u === -1 || dist[i] < dist[u])) u = i;
    }
    done[u] = true;
    for (const [v, w] of adj[u]) {
      if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
    }
  }
  return dist;
}`;

  it('draws the neighbour lists the code built, with node variables, distances and visited nodes', () => {
    const viz = pictures(trace('dijkstra', DIJKSTRA, graph), 'graph');
    const end = viz.at(-1)!;
    expect(end.directed).toBe(false);
    expect(end.edges).toEqual([{ u: 0, v: 1, w: 4 }, { u: 1, v: 2, w: 1 }]);
    expect(end.learner?.column).toEqual({ name: 'dist', values: ['0', '4', '5'] });
    expect(end.settled).toEqual([0, 1, 2]);
    const relaxing = viz.find((v) => v.learner?.marks['v'] === 2)!;
    expect(relaxing.learner?.marks['u']).toBe(1);
    // `round` and `n` are numbers in range at times, and are never drawn as nodes.
    expect(viz.every((v) => !('round' in v.learner!.marks) && !('n' in v.learner!.marks))).toBe(true);
  });

  it('follows a version that forgets the reverse edge: the graph is drawn one-way', () => {
    const buggy = DIJKSTRA.replace('    adj[v].push([u, w]);\n', '');
    const end = pictures(trace('dijkstra', buggy, graph), 'graph').at(-1)!;
    expect(end.directed).toBe(true);
    expect(end.learner?.column?.values).toEqual(['0', '4', '5']);
  });

  it('draws an edge list only with the learner’s own node count, and no direction', () => {
    const src = `function solve({ n, edges }) {
  let seen = edges.length;
  return new Array(n).fill(seen);
}`;
    const v = pictures(trace('dijkstra', src, graph), 'graph').at(-1)!;
    expect(v).toMatchObject({ n: 3, directed: false, learner: { from: 'edges' } });
    const without = trace('dijkstra', 'function solve({ edges }) {\n  return edges.length;\n}', graph);
    expect(without.every((s) => s.viz.kind !== 'graph')).toBe(true);
  });
});
