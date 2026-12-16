import { ALGORITHM_BY_ID, foreignStacks, shownText, structurePictures, traceForeign, type AlgorithmDef, type ProgramRunner, type Viz } from '@odyssey/engine-dsa/algo';
import { loadPyodide } from 'pyodide';
import { beforeAll, describe, expect, it } from 'vitest';
import { PythonEngine, type PyodideLike } from './pythonCore.js';

/** The pictures of a learner's own Python run, from what real Pyodide recorded. */
const SLOW = 150_000;
const DIR_URL = new URL('../../../../../../node_modules/pyodide/', import.meta.url);
const nodeModule = (name: string) => import(/* @vite-ignore */ name) as Promise<Record<string, unknown>>;
let engine: PythonEngine;

const runner: ProgramRunner = {
  run: async (files, inputs) => {
    const c = engine.check(files);
    if (!c.ok) return { kind: 'compile-error', messages: c.messages, compileMs: 0 };
    return { kind: 'ran', messages: [], compileMs: 0, runs: inputs.map((i) => engine.run(c.entry, i)) };
  },
};

async function trace(id: string, source: string, raw: Record<string, string>) {
  const def = ALGORITHM_BY_ID.get(id) as unknown as AlgorithmDef<unknown, unknown>;
  const t = await traceForeign(def, 'python', source, runner, raw);
  if (t.kind !== 'ok') throw new Error(JSON.stringify(t).slice(0, 600));
  return { steps: t.steps, pictures: structurePictures(source, t.steps) };
}

const of = <K extends Viz['kind']>(pictures: ReadonlyArray<Viz | null>, kind: K) => pictures.flatMap((v) => (v?.kind === kind ? [v as Extract<Viz, { kind: K }>] : []));

describe('learner pictures through real Pyodide', () => {
  beforeAll(async () => {
    const url = (await nodeModule('node:url')) as unknown as { fileURLToPath(u: URL): string };
    const dir = url.fileURLToPath(DIR_URL).replace(/\\/g, '/');
    engine = await PythonEngine.create(async () => (await loadPyodide({ indexURL: dir, jsglobals: {}, stdout: () => undefined, stderr: () => undefined })) as unknown as PyodideLike);
  }, SLOW);

  it('draws a linked list through the split state, by node identity', async () => {
    const src = 'def solve(head):\n    prev, cur = None, head\n    while cur:\n        nxt = cur.next\n        cur.next = prev\n        prev = cur\n        cur = nxt\n    return prev\n';
    const lists = of((await trace('reverse-list', src, { values: '7, 7, 7' })).pictures, 'list');
    expect(lists[0]?.nodes.map((n) => [n.value, n.next])).toEqual([[7, 1], [7, 2], [7, null]]);
    expect(lists.some((v) => v.marks['prev'] === 0 && v.marks['cur'] === 1 && v.nodes[0]?.next === null)).toBe(true);
    expect(lists.at(-1)?.nodes.map((n) => n.next)).toEqual([null, 0, 1]);
  }, SLOW);

  it('draws a tree with the node variable, and the graph an adjacency list holds', async () => {
    const tree = 'def solve(root):\n    node = root.left\n    root.left = root.right\n    root.right = node\n    return [[root.val]]\n';
    const t = of((await trace('level-order', tree, { tree: '1, 2, 3' })).pictures, 'tree');
    expect(t.at(-1)?.nodes[0]).toMatchObject({ value: 1, left: 2, right: 1 });
    expect(t.at(-1)?.learner?.marks['node']).toBe(1);
    const graph = 'def solve(n, source, edges):\n    adj = [[] for _ in range(n)]\n    for u, v, w in edges:\n        adj[u].append((v, w))\n    dist = [float("inf")] * n\n    dist[source] = 0\n    return dist\n';
    const g = of((await trace('dijkstra', graph, { n: '2', source: '0', edges: '0 1 4' })).pictures, 'graph').at(-1);
    expect(g).toMatchObject({ directed: true, edges: [{ u: 0, v: 1, w: 4 }], learner: { from: 'adj', column: { values: ['0', '∞'] } } });
  }, SLOW);

  it('lists the live calls with the arguments they entered with', async () => {
    const src = 'def solve(nums):\n    out = []\n    def go(i, total):\n        if i == len(nums):\n            out.append(total)\n            return\n        go(i + 1, total + nums[i])\n        go(i + 1, total)\n    go(0, 0)\n    return sorted(out)\n';
    const { steps } = await trace('subsets', src, { nums: '5, 2' });
    const stacks = foreignStacks(steps.map((s) => ({ ...s, vars: s.vars.map(([k, v]) => [k, shownText(v)] as const) })));
    const deepest = stacks.reduce((a, s) => ((s?.depth ?? 0) > (a?.depth ?? 0) ? s : a));
    expect(deepest?.frames.map((f) => f.fn)).toEqual(['solve', 'go', 'go', 'go']);
    // Its own parameters only: `nums` and `out`, which the closure can also see, are not arguments.
    expect(deepest?.frames.at(-1)?.args).toEqual([['i', '2'], ['total', '7']]);
  }, SLOW);

  it('follows mutual recursion, a helper with no parameters and early returns', async () => {
    const src = 'def solve(nums):\n    def even(n):\n        if n == 0:\n            return True\n        return odd(n - 1)\n    def odd(n):\n        if n == 0:\n            return False\n        return even(n - 1)\n    def note():\n        local = 9\n        return local\n    note()\n    even(len(nums))\n    return []\n';
    const { steps } = await trace('subsets', src, { nums: '5, 2' });
    const stacks = foreignStacks(steps.map((s) => ({ ...s, vars: s.vars.map(([k, v]) => [k, shownText(v)] as const) })));
    const deepest = stacks.reduce((a, s) => ((s?.depth ?? 0) > (a?.depth ?? 0) ? s : a));
    expect(deepest?.frames.map((f) => [f.fn, f.args.map(([, v]) => v)])).toEqual([['solve', ['[5, 2]']], ['even', ['2']], ['odd', ['1']], ['even', ['0']]]);
    expect(stacks.find((s) => s?.frames.at(-1)?.fn === 'note')?.frames.at(-1)?.args).toEqual([]);
    expect(stacks.at(-1)?.depth).toBe(1);
  }, SLOW);

  it('draws a trie of nested dictionaries and of a class of the learner’s own', async () => {
    const nested = 'def solve(ops):\n    root = {}\n    out = []\n    for kind, word in ops:\n        node = root\n        ok = True\n        for ch in word:\n            if ch not in node:\n                if kind != "insert":\n                    ok = False\n                    break\n                node[ch] = {}\n            node = node[ch]\n        if kind == "insert":\n            node["#"] = True\n        else:\n            out.append(ok)\n    return out\n';
    const classed = 'class Node:\n    def __init__(self):\n        self.children = {}\n        self.end = False\n\ndef solve(ops):\n    root = Node()\n    for kind, word in ops:\n        node = root\n        for ch in word:\n            if ch not in node.children:\n                node.children[ch] = Node()\n            node = node.children[ch]\n        node.end = True\n    return []\n';
    for (const src of [nested, classed]) {
      const t = of((await trace('trie', src, { ops: 'insert to, insert tea' })).pictures, 'trie').at(-1)!;
      expect(t.nodes.map((n) => n.ch).sort()).toEqual(['', 'a', 'e', 'o', 't']);
      expect(t.nodes.filter((n) => n.end > 0)).toHaveLength(2);
    }
  }, SLOW);
});
