import { ALGORITHM_BY_ID, foreignStacks, languageHarness, shownText, splitOutput, structurePictures, traceForeign, type AlgorithmDef, type ProgramRunner, type Viz } from '@odyssey/engine-dsa/algo';
import { beforeAll, describe, expect, it } from 'vitest';
import type { RunOutcome } from '../types.js';
import { JavaCompiler, runJava, type TeaVMRuntime } from './javaCore.js';

/** The pictures of a learner's own Java run, from the real TeaVM javac (see java.node.test.ts for the V8 flag). */
const SLOW = 150_000;
const DIR_URL = new URL('../../../../public/toolchains/teavm-javac/', import.meta.url);
const nodeModule = (name: string) => import(/* @vite-ignore */ name) as Promise<Record<string, (...a: never[]) => unknown>>;
let runtime: TeaVMRuntime;
let compiler: JavaCompiler;

const runner: ProgramRunner = {
  run: async (files, inputs) => {
    const c = await compiler.compile(files);
    if (!c.ok) return { kind: 'compile-error', messages: c.messages, compileMs: 0 };
    const runs: RunOutcome[] = [];
    for (const i of inputs) runs.push(await runJava(runtime, c.wasm, i));
    return { kind: 'ran', messages: [], compileMs: 0, runs };
  },
};

beforeAll(async () => {
  const v8 = (await nodeModule('node:v8')) as unknown as { setFlagsFromString(f: string): void };
  v8.setFlagsFromString('--no-liftoff');
  const fs = (await nodeModule('node:fs')) as unknown as { readFileSync(u: URL): Uint8Array };
  runtime = (await import(/* @vite-ignore */ new URL('compiler.wasm-runtime.js', DIR_URL).href)) as TeaVMRuntime;
  const read = (n: string) => new Uint8Array(fs.readFileSync(new URL(n, DIR_URL)));
  compiler = await JavaCompiler.create(runtime, { compilerWasm: read('compiler.wasm'), compileClasslib: read('compile-classlib-teavm.bin'), runtimeClasslib: read('runtime-classlib-teavm.bin') });
}, SLOW);

async function trace(id: string, lang: 'java' | 'cpp', source: string, raw: Record<string, string>) {
  const def = ALGORITHM_BY_ID.get(id) as unknown as AlgorithmDef<unknown, unknown>;
  const t = await traceForeign(def, lang, source, runner, raw, { timeoutMs: 10_000 });
  if (t.kind !== 'ok') throw new Error(JSON.stringify(t).slice(0, 800));
  return { steps: t.steps, pictures: structurePictures(source, t.steps) };
}

const stacksOf = (steps: Awaited<ReturnType<typeof trace>>['steps']) =>
  foreignStacks(steps.map((s) => ({ event: s.event, func: s.func, depth: s.depth, ...(s.params === undefined ? {} : { params: s.params }), vars: s.vars.map(([k, v]) => [k, shownText(v)] as const) })));
const graphs = (pictures: ReadonlyArray<Viz | null>) => pictures.flatMap((v) => (v?.kind === 'graph' ? [v] : []));

describe('learner pictures through the real TeaVM javac', () => {
  it('lists the live calls with the arguments they entered with', async () => {
    const src = 'class Solution {\n    private void go(int[] nums, int i, int sum) {\n        if (i == nums.length) {\n            return;\n        }\n        go(nums, i + 1, sum + nums[i]);\n        go(nums, i + 1, sum);\n    }\n\n    public int[] solve(int[] nums) {\n        go(nums, 0, 0);\n        return new int[0];\n    }\n}\n';
    const stacks = stacksOf((await trace('subsets', 'java', src, { nums: '5, 2' })).steps);
    const deepest = stacks.reduce((a, s) => ((s?.depth ?? 0) > (a?.depth ?? 0) ? s : a));
    expect(deepest?.frames.map((f) => f.fn)).toEqual(['solve', 'go', 'go', 'go']);
    expect(deepest?.frames.at(-1)?.args).toEqual(expect.arrayContaining([['i', '2'], ['sum', '7']]));
  }, SLOW);

  it('draws the graph the learner’s adjacency list holds', async () => {
    const src = 'import java.util.*;\n\nclass Solution {\n    public double[] solve(int n, int source, int[][] edges) {\n        List<List<int[]>> adj = new ArrayList<>();\n        for (int i = 0; i < n; i++) {\n            adj.add(new ArrayList<>());\n        }\n        for (int[] e : edges) {\n            adj.get(e[0]).add(new int[] { e[1], e[2] });\n        }\n        return new double[n];\n    }\n}\n';
    const g = graphs((await trace('dijkstra', 'java', src, { n: '2', source: '0', edges: '0 1 4' })).pictures).at(-1);
    expect(g).toMatchObject({ directed: true, edges: [{ u: 0, v: 1, w: 4 }], learner: { from: 'adj' } });
  }, SLOW);
});

/** The same program without tracing: the answer and the printing must not differ. */
async function plain(id: string, source: string, raw: Record<string, string>) {
  const def = ALGORITHM_BY_ID.get(id) as unknown as AlgorithmDef<unknown, unknown>;
  const h = languageHarness(def, 'java');
  if (h.refused !== undefined) throw new Error(h.refused);
  const run = await runner.run(h.program(source), [h.input(raw)!], { timeoutMs: 10_000 });
  if (run.kind !== 'ran') throw new Error(JSON.stringify(run).slice(0, 800));
  return splitOutput(run.runs[0]!.stdout);
}

async function same(id: string, source: string, raw: Record<string, string>) {
  const t = await traceForeign(ALGORITHM_BY_ID.get(id) as unknown as AlgorithmDef<unknown, unknown>, 'java', source, runner, raw, { timeoutMs: 10_000 });
  if (t.kind !== 'ok') throw new Error(JSON.stringify(t).slice(0, 800));
  const untraced = await plain(id, source, raw);
  expect({ answer: t.answer, printed: t.printed }).toEqual({ answer: untraced.answer, printed: untraced.printed });
  return { steps: t.steps, pictures: structurePictures(source, t.steps), stacks: stacksOf(t.steps) };
}

const lists = (p: ReadonlyArray<Viz | null>) => p.flatMap((v) => (v?.kind === 'list' ? [v] : []));
const trees = (p: ReadonlyArray<Viz | null>) => p.flatMap((v) => (v?.kind === 'tree' ? [v] : []));
const links = (v: Extract<Viz, { kind: 'list' }>) => v.nodes.map((n) => n.next);
const names = (s: ReadonlyArray<ReturnType<typeof stacksOf>[number]>) => {
  const deepest = s.reduce((a, x) => ((x?.depth ?? 0) > (a?.depth ?? 0) ? x : a), s[0]);
  return deepest?.frames.map((f) => `${f.fn}(${f.args.map(([k, v]) => `${k}=${v}`).join(', ')})`);
};

const J = (body: string) => `import java.util.*;\n\nclass Solution {\n${body}\n}\n`;
const LIST = { values: '1, 2, 3, 4' };
const REVERSE = J(`    public ListNode solve(ListNode head) {
        ListNode prev = null, cur = head;
        while (cur != null) {
            ListNode next = cur.next;
            cur.next = prev;
            prev = cur;
            cur = next;
        }
        return prev;
    }`);

describe('Java linked lists and trees', () => {
  it('follows a reversal through the split state, with node identity', async () => {
    const r = await same('reverse-list', REVERSE, LIST);
    const viz = lists(r.pictures);
    expect(viz[0]?.nodes.map((n) => n.value)).toEqual([1, 2, 3, 4]);
    const split = viz.find((v) => v.marks['prev'] === 1 && v.marks['cur'] === 2);
    expect(split && links(split)).toEqual([null, 0, 3, null]);
    expect(links(viz.at(-1)!)).toEqual([null, 0, 1, 2]);
  }, SLOW);

  it('shows what a buggy reversal really did', async () => {
    const r = await same('reverse-list', J(`    public ListNode solve(ListNode head) {
        ListNode prev = null, cur = head;
        while (cur != null) {
            cur.next = prev;
            prev = cur;
            cur = cur.next;
        }
        return prev;
    }`), LIST);
    // `cur = cur.next` now reads the link just overwritten, so only the first link is ever cut.
    expect(links(lists(r.pictures).at(-1)!)).toEqual([null, 2, 3, null]);
  }, SLOW);

  it('keeps equal values apart, draws a cycle, and draws a node the code made', async () => {
    const r = await same('reverse-list', J(`    public ListNode solve(ListNode head) {
        ListNode extra = new ListNode();
        extra.val = 7;
        extra.next = head;
        head.next.next = extra;
        System.out.println("tied " + extra.val);
        extra.next = null;
        head.next.next = null;
        return head;
    }`), { values: '7, 7, 7' });
    expect(lists(r.pictures).some((v) => JSON.stringify(links(v)) === JSON.stringify([1, 3, null, 0]))).toBe(true);
  }, SLOW);

  it('draws a class of the learner’s own that links to itself', async () => {
    const src = `import java.util.*;

class Solution {
    private static class Link<T> implements Comparable<Link<T>> {
        int val; Link<T> next;
        static int made = 0;
        Link(int val) { this.val = val; }
        public int compareTo(Link<T> o) { return val - o.val; }
    }

    static class Branch { char key = 'k'; Branch left, right; }

    public int[] solve(int[] nums) {
        Link<String> head = null;
        for (int x : nums) {
            Link<String> n = new Link<>(x);
            n.next = head;
            head = n;
        }
        Branch top = new Branch();
        top.left = new Branch();
        return new int[0];
    }
}
`;
    const r = await same('subsets', src, { nums: '5, 2' });
    const last = lists(r.pictures).at(-1)!;
    expect(last.nodes.map((n) => [n.value, n.next])).toEqual([[5, null], [2, 0]]);
    expect(last.marks['head']).toBe(1);
  }, SLOW);

  it('draws a tree with the queue’s members, and swapped children as the code left them', async () => {
    const r = await same('level-order', J(`    public int[][] solve(TreeNode root) {
        Deque<TreeNode> q = new ArrayDeque<>();
        q.add(root);
        TreeNode t = root.left;
        root.left = root.right;
        root.right = t;
        return new int[0][];
    }`), { tree: '3, 9, 20' });
    const viz = trees(r.pictures);
    const value = (v: (typeof viz)[number], id: number | null | undefined) => v.nodes.find((n) => n.id === id)?.value;
    const last = viz.at(-1)!;
    const top = last.nodes.find((n) => n.value === 3)!;
    expect([value(last, top.left), value(last, top.right)]).toEqual([20, 9]);
    expect(viz.some((v) => v.learner!.groups.some(([k]) => k === 'q'))).toBe(true);
  }, SLOW);

  it('says when it draws only the first nodes', async () => {
    const r = await same('reverse-list', J(`    public ListNode solve(ListNode head) {
        for (int i = 0; i < 60; i++) {
            ListNode n = new ListNode(i);
            n.next = head;
            head = n;
        }
        return null;
    }`), { values: '1' });
    const last = lists(r.pictures).at(-1)!;
    expect(last).toMatchObject({ learner: { cut: true } });
    expect(last.nodes).toHaveLength(40);
  }, SLOW);

  it('keeps the learner’s line numbers in a compile error', async () => {
    const src = J(`    static class Node { int val; Node next; }

    public int[] solve(int[] nums) {
        int x = oops;
        return nums;
    }`);
    const t = await traceForeign(ALGORITHM_BY_ID.get('subsets') as unknown as AlgorithmDef<unknown, unknown>, 'java', src, runner, { nums: '1' });
    expect(t).toMatchObject({ kind: 'compile-error', line: 7 });
  }, SLOW);
});

describe('Java call stacks', () => {
  it('follows mutual recursion, a helper with no parameters and early returns', async () => {
    const r = await same('subsets', J(`    private int seen;

    private boolean even(int n) {
        if (n == 0) return true;
        return odd(n - 1);
    }

    private boolean odd(int n) {
        if (n == 0) return false;
        return even(n - 1);
    }

    private void note() {
        int local = 9;
        seen += local;
    }

    public int[] solve(int[] nums) {
        note();
        boolean e = even(nums.length);
        return new int[0];
    }`), { nums: '5, 2' });
    expect(names(r.stacks)).toEqual(['solve(nums=[5, 2])', 'even(n=2)', 'odd(n=1)', 'even(n=0)']);
    const note = r.stacks.find((s) => s?.frames.at(-1)?.fn === 'note' && s.depth === 2);
    expect(note?.frames.at(-1)?.args).toEqual([]);
    expect(r.stacks.at(-1)?.depth).toBe(1);
  }, SLOW);

  it('names a recursive lambda’s holder and survives an exception caught by the caller', async () => {
    const r = await same('subsets', J(`    int deep(int k) {
        if (k == 0) throw new RuntimeException("x");
        return deep(k - 1);
    }

    public int[] solve(int[] nums) {
        try { deep(2); } catch (RuntimeException ex) { System.out.println("caught"); }
        java.util.function.IntUnaryOperator twice = x -> {
            return x * 2;
        };
        int y = twice.applyAsInt(4);
        return new int[] { y };
    }`), { nums: '1' });
    expect(names(r.stacks)).toEqual(['solve(nums=[1])', 'deep(k=2)', 'deep(k=1)', 'deep(k=0)']);
    expect(r.stacks.some((s) => s?.frames.at(-1)?.fn === 'twice' && s.depth === 2)).toBe(true);
    expect(r.stacks.at(-1)?.depth).toBe(1);
  }, SLOW);
});

describe('Java records', () => {
  it('says what a record holds, and never runs the toString of another class', async () => {
    const r = await same('subsets', `import java.util.*;

class Solution {
    record Road(String to, long minutes) {}
    static class Loud { public String toString() { throw new RuntimeException("ran"); } }

    public int[] solve(int[] nums) {
        List<Road> roads = new ArrayList<>();
        roads.add(new Road("Main", 5));
        Loud loud = new Loud();
        Map<String, Long> time = new HashMap<>();
        time.put("Ring", 8L);
        for (Map.Entry<String, Long> entry : time.entrySet()) {
            long far = entry.getValue();
        }
        return new int[0];
    }
}
`, { nums: '1' });
    const said = JSON.stringify(r.steps.flatMap((s) => s.vars));
    expect(said).toContain('Road[to=Main, minutes=5]');
    expect(said).toContain('"text":"Loud"');
    expect(said).toContain('["entry",{"kind":"array","items":[{"kind":"primitive","text":"\\"Ring\\""},{"kind":"primitive","text":"8"}]');
  }, SLOW);
});

describe('Java tries', () => {
  const trie = (fields: string, step: string) => `import java.util.*;

class Solution {
    static class Node {
        ${fields}
        boolean end;
    }

    public boolean[] solve(String[][] ops) {
        Node root = new Node();
        for (String[] op : ops) {
            Node node = root;
            for (char ch : op[1].toCharArray()) {
                ${step}
            }
            node.end = true;
        }
        return new boolean[0];
    }
}
`;

  it('draws a map trie and an array trie with their word ends, leaving the run unchanged', async () => {
    const map = trie('Map<Character, Node> next = new HashMap<>();', 'if (!node.next.containsKey(ch)) node.next.put(ch, new Node());\n                node = node.next.get(ch);');
    const array = trie('Node[] children = new Node[26];', "if (node.children[ch - 'a'] == null) node.children[ch - 'a'] = new Node();\n                node = node.children[ch - 'a'];");
    for (const src of [map, array]) {
      const r = await same('trie', src, { ops: 'insert to, insert tea' });
      const t = r.pictures.flatMap((v) => (v?.kind === 'trie' ? [v] : [])).at(-1)!;
      expect(t.nodes.map((n) => n.ch).sort()).toEqual(['', 'a', 'e', 'o', 't']);
      expect(t.nodes.filter((n) => n.end > 0)).toHaveLength(2);
    }
  }, SLOW);
});
