import { ALGORITHM_BY_ID, foreignStacks, languageHarness, shownText, splitOutput, structurePictures, traceForeign, type AlgorithmDef, type ProgramRunner, type Viz } from '@odyssey/engine-dsa/algo';
import { beforeAll, describe, expect, it } from 'vitest';
import { compileCpp, loadToolchain, runProgram } from './cppCore.js';

/** The pictures of a learner's own C++ run, from the real Clang. */
const SLOW = 150_000;

const runner: ProgramRunner = {
  run: async (files, inputs) => {
    const c = await compileCpp(files);
    if (!c.ok) return { kind: 'compile-error', messages: c.messages, compileMs: 0 };
    const module = await WebAssembly.compile(c.wasm as Uint8Array<ArrayBuffer>);
    return { kind: 'ran', messages: [], compileMs: 0, runs: inputs.map((i) => runProgram(module, i ?? '')) };
  },
};

beforeAll(async () => {
  await loadToolchain();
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

describe('learner pictures through the real Clang', () => {
  it('lists the live calls with the arguments they entered with', async () => {
    const src = 'void go(const vector<int>& nums, int i, int sum) {\n    if (i == (int)nums.size()) {\n        return;\n    }\n    go(nums, i + 1, sum + nums[i]);\n    go(nums, i + 1, sum);\n}\n\nvector<int> solve(vector<int>& nums) {\n    go(nums, 0, 0);\n    return {};\n}\n';
    const stacks = stacksOf((await trace('subsets', 'cpp', src, { nums: '5, 2' })).steps);
    const deepest = stacks.reduce((a, s) => ((s?.depth ?? 0) > (a?.depth ?? 0) ? s : a));
    expect(deepest?.frames.map((f) => f.fn)).toEqual(['solve', 'go', 'go', 'go']);
    expect(deepest?.frames.at(-1)?.args).toEqual(expect.arrayContaining([['i', '2'], ['sum', '7']]));
  }, SLOW);

  it('draws the graph the learner’s adjacency list holds', async () => {
    const src = 'vector<double> solve(int n, int source, vector<vector<int>>& edges) {\n    vector<vector<pair<int, int>>> adj(n);\n    for (auto& e : edges) {\n        adj[e[0]].push_back({e[1], e[2]});\n    }\n    return vector<double>(n, 0);\n}\n';
    const g = graphs((await trace('dijkstra', 'cpp', src, { n: '2', source: '0', edges: '0 1 4' })).pictures).at(-1);
    expect(g).toMatchObject({ directed: true, edges: [{ u: 0, v: 1, w: 4 }], learner: { from: 'adj' } });
  }, SLOW);
});

/** The same program without tracing: the answer and the printing must not differ. */
async function plain(id: string, source: string, raw: Record<string, string>) {
  const def = ALGORITHM_BY_ID.get(id) as unknown as AlgorithmDef<unknown, unknown>;
  const h = languageHarness(def, 'cpp');
  if (h.refused !== undefined) throw new Error(h.refused);
  const run = await runner.run(h.program(source), [h.input(raw)!], { timeoutMs: 10_000 });
  if (run.kind !== 'ran') throw new Error(JSON.stringify(run).slice(0, 800));
  return splitOutput(run.runs[0]!.stdout);
}

async function same(id: string, source: string, raw: Record<string, string>) {
  const t = await traceForeign(ALGORITHM_BY_ID.get(id) as unknown as AlgorithmDef<unknown, unknown>, 'cpp', source, runner, raw, { timeoutMs: 10_000 });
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

const LIST = { values: '1, 2, 3, 4' };
const REVERSE = `ListNode* solve(ListNode* head) {
    ListNode* prev = nullptr;
    ListNode* cur = head;
    while (cur) {
        ListNode* next = cur->next;
        cur->next = prev;
        prev = cur;
        cur = next;
    }
    return prev;
}
`;

describe('C++ linked lists and trees', () => {
  it('follows a reversal through the split state, with node identity', async () => {
    const r = await same('reverse-list', REVERSE, LIST);
    const viz = lists(r.pictures);
    expect(viz[0]?.nodes.map((n) => n.value)).toEqual([1, 2, 3, 4]);
    const split = viz.find((v) => v.marks['prev'] === 1 && v.marks['cur'] === 2);
    expect(split && links(split)).toEqual([null, 0, 3, null]);
    expect(links(viz.at(-1)!)).toEqual([null, 0, 1, 2]);
    expect(r.steps.some((s) => s.unread !== undefined)).toBe(false);
  }, SLOW);

  it('shows what a buggy reversal really did', async () => {
    const r = await same('reverse-list', `ListNode* solve(ListNode* head) {
    ListNode* prev = nullptr;
    ListNode* cur = head;
    while (cur) {
        cur->next = prev;
        prev = cur;
        cur = cur->next;
    }
    return prev;
}
`, LIST);
    // `cur = cur.next` now reads the link just overwritten, so only the first link is ever cut.
    expect(links(lists(r.pictures).at(-1)!)).toEqual([null, 2, 3, null]);
  }, SLOW);

  it('draws a dummy head held by value and drops a deleted node', async () => {
    const r = await same('reverse-list', `ListNode* solve(ListNode* head) {
    ListNode dummy(0);
    dummy.next = head;
    ListNode* gone = head->next;
    head->next = gone->next;
    delete gone;
    ListNode* fresh = new ListNode(8);
    fresh->next = dummy.next;
    printf("%d\\n", fresh->val);
    return fresh;
}
`, { values: '1, 2, 3' });
    const viz = lists(r.pictures);
    const withDummy = viz.find((v) => v.marks['dummy'] !== undefined)!;
    expect(withDummy.nodes.find((n) => n.id === withDummy.marks['dummy'])?.value).toBe(0);
    const after = viz.at(-1)!;
    // The call is over: its local dummy and the deleted 2 are not drawn any more.
    expect(after.nodes.map((n) => n.value).sort()).toEqual([1, 3, 8]);
  }, SLOW);

  it('never follows a dangling or unset pointer, and says so', async () => {
    const r = await same('reverse-list', `ListNode* solve(ListNode* head) {
    ListNode* unset;
    ListNode* gone = head->next;
    delete gone;
    unset = head;
    return unset->next == nullptr ? nullptr : head->val == 0 ? gone : nullptr;
}
`, { values: '1, 2' });
    expect(links(lists(r.pictures).at(-1)!)).toEqual([-1]);
    expect(r.steps.some((s) => s.unread === 'hidden')).toBe(true);
    expect(r.steps.flatMap((s) => s.vars).some(([k, v]) => k === 'gone' && JSON.stringify(v).includes('unreadable'))).toBe(true);
  }, SLOW);

  it('draws the learner’s own struct, and nodes held in a vector', async () => {
    const r = await same('subsets', `struct Cell { int data; Cell* next; };

vector<int> solve(vector<int>& nums) {
    vector<Cell> pool(nums.size());
    Cell* head = nullptr;
    for (int i = 0; i < (int)nums.size(); i++) {
        pool[i].data = nums[i];
        pool[i].next = head;
        head = &pool[i];
    }
    return {};
}
`, { nums: '5, 2' });
    const last = lists(r.pictures).at(-1)!;
    expect(last.nodes.map((n) => n.value).sort()).toEqual([2, 5]);
    expect(last.nodes.find((n) => n.id === last.marks['head'])?.value).toBe(2);
  }, SLOW);

  it('says when a structure links with smart pointers instead of drawing a guess', async () => {
    const r = await same('subsets', `#include <memory>
struct Cell { int val; unique_ptr<Cell> next; };

vector<int> solve(vector<int>& nums) {
    Cell* head = new Cell{1, nullptr};
    head->next = make_unique<Cell>();
    return {};
}
`, { nums: '1' });
    expect(lists(r.pictures)).toEqual([]);
    expect(r.steps.some((s) => s.unread === 'hidden')).toBe(true);
  }, SLOW);

  it('draws a tree with the queue’s members, and swapped children as the code left them', async () => {
    const r = await same('level-order', `vector<vector<int>> solve(TreeNode* root) {
    queue<TreeNode*> q;
    q.push(root);
    swap(root->left, root->right);
    return {};
}
`, { tree: '3, 9, 20' });
    const viz = trees(r.pictures);
    const value = (v: (typeof viz)[number], id: number | null | undefined) => v.nodes.find((n) => n.id === id)?.value;
    const last = viz.at(-1)!;
    const top = last.nodes.find((n) => n.value === 3)!;
    expect([value(last, top.left), value(last, top.right)]).toEqual([20, 9]);
    expect(viz.some((v) => v.learner!.groups.some(([k]) => k === 'q'))).toBe(true);
    // The queue itself shows its members in the variable table too, not just the word "value".
    expect(r.steps.some((st) => st.vars.some(([k, v]) => k === 'q' && v.kind === 'array' && v.items.length === 1))).toBe(true);
  }, SLOW);

  it('says what a plain struct holds, and leaves one it cannot read alone', async () => {
    const r = await same('subsets', `#include <memory>
struct Hold { string who; long long until; bool paid; };
struct Secret { unique_ptr<int> mine; vector<int> more; };
class Shut { int x = 1; public: int get() { return x; } };

vector<int> solve(vector<int>& nums) {
    map<string, Hold> holds;
    holds["A1"] = Hold{"Ana", 10, true};
    Secret secret;
    Shut shut;
    return {};
}
`, { nums: '1' });
    const said = r.steps.flatMap((s) => s.vars).map(([k, v]) => `${k} ${JSON.stringify(v)}`);
    expect(said.some((t) => t.startsWith('holds') && t.includes('{Ana, 10, true}'))).toBe(true);
    expect(said.some((t) => t.startsWith('shut') && t.includes('value'))).toBe(true);
  }, SLOW);

  it('says when it draws only the first nodes', async () => {
    const r = await same('reverse-list', `ListNode* solve(ListNode* head) {
    for (int i = 0; i < 60; i++) {
        ListNode* n = new ListNode(i);
        n->next = head;
        head = n;
    }
    return nullptr;
}
`, { values: '1' });
    const last = lists(r.pictures).at(-1)!;
    expect(last).toMatchObject({ learner: { cut: true } });
    expect(last.nodes).toHaveLength(40);
  }, SLOW);

  it('keeps the learner’s line numbers in a compile error', async () => {
    const src = 'ListNode* solve(ListNode* head) {\n    ListNode* cur = head;\n    int x = oops;\n    return cur;\n}\n';
    const t = await traceForeign(ALGORITHM_BY_ID.get('reverse-list') as unknown as AlgorithmDef<unknown, unknown>, 'cpp', src, runner, LIST);
    expect(t).toMatchObject({ kind: 'compile-error', line: 3 });
  }, SLOW);
});

describe('C++ call stacks', () => {
  it('follows mutual recursion, a helper with no parameters and early returns', async () => {
    const r = await same('subsets', `bool odd(int n);
bool even(int n) {
    if (n == 0) return true;
    return odd(n - 1);
}
bool odd(int n) {
    if (n == 0) return false;
    return even(n - 1);
}
static int seen = 0;
void note() {
    int local = 9;
    seen += local;
}

vector<int> solve(vector<int>& nums) {
    note();
    bool e = even((int)nums.size());
    return {};
}
`, { nums: '5, 2' });
    expect(names(r.stacks)).toEqual(['solve(nums=[5, 2])', 'even(n=2)', 'odd(n=1)', 'even(n=0)']);
    const note = r.stacks.find((s) => s?.frames.at(-1)?.fn === 'note' && s.depth === 2);
    expect(note?.frames.at(-1)?.args).toEqual([]);
    expect(r.stacks.at(-1)?.depth).toBe(1);
  }, SLOW);

  it('names lambdas and constructors, with a trailing return type', async () => {
    const r = await same('subsets', `struct Box {
    vector<int> p;
    int n;
    Box(int size) : p(size), n{size} {
        n = size;
    }
    auto get(int i) -> int {
        return p[i] + n;
    }
};

vector<int> solve(vector<int>& nums) {
    Box box(2);
    int got = box.get(1);
    function<int(int)> down = [&](int k) -> int {
        if (k == 0) return got;
        return down(k - 1);
    };
    auto pack = [&](int k) -> vector<int> {
        return {down(k)};
    };
    return pack(2);
}
`, { nums: '1' });
    expect(names(r.stacks)).toEqual(['solve(nums=[1])', 'pack(k=2)', 'down(k=2)', 'down(k=1)', 'down(k=0)']);
    expect(r.stacks.some((s) => s?.frames.at(-1)?.fn === 'Box')).toBe(true);
    expect(r.stacks.some((s) => s?.frames.at(-1)?.fn === 'get')).toBe(true);
    expect(r.stacks.at(-1)?.depth).toBe(1);
  }, SLOW);
});

describe('C++ tries', () => {
  const trie = (node: string, child: string) => `${node}

vector<bool> solve(vector<vector<string>>& ops) {
    Node* root = new Node();
    for (auto& op : ops) {
        Node* node = root;
        for (char ch : op[1]) {
            ${child}
        }
        node->end = true;
    }
    return {};
}
`;
  const cases = [
    trie('struct Node {\n    map<char, Node*> next;\n    bool end = false;\n};', 'if (!node->next.count(ch)) node->next[ch] = new Node();\n            node = node->next[ch];'),
    trie('struct Node {\n    Node* children[26] = {};\n    bool end = false;\n};', "if (!node->children[ch - 'a']) node->children[ch - 'a'] = new Node();\n            node = node->children[ch - 'a'];"),
  ];

  it('draws a map trie and an array trie, with letters and word ends, leaving the run unchanged', async () => {
    for (const src of cases) {
      const r = await same('trie', src, { ops: 'insert to, insert tea' });
      const t = r.pictures.flatMap((v) => (v?.kind === 'trie' ? [v] : [])).at(-1)!;
      expect(t.nodes.map((n) => n.ch).sort()).toEqual(['', 'a', 'e', 'o', 't']);
      expect(t.nodes.filter((n) => n.end > 0)).toHaveLength(2);
    }
  }, SLOW);
});
