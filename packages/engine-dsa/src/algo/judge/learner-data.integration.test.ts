import { runTraced } from '@odyssey/learner-js';
import { describe, expect, it } from 'vitest';
import { ALGORITHM_BY_ID } from '../registry.js';
import type { AlgorithmDef, DataPanel, TraceStep } from '../types.js';
import { bitNames, codeOnly, dataPictures, problemShape, endsUsed, isFenwick, isParentArray, positionNames, treeLayout } from './learner-data.js';
import { traceLearnerAnyStyle, type ShownValue } from './trace-learner.js';

/** The learner's data panels: every one follows what that code held, and claims nothing it did not. */

type Def = AlgorithmDef<unknown, unknown>;

function run(id: string, source: string, raw?: Readonly<Record<string, string>>) {
  const def = ALGORITHM_BY_ID.get(id) as unknown as Def;
  const r = traceLearnerAnyStyle(def, source, raw ?? def.examples[0]!.raw, runTraced);
  if (!r.ok) throw new Error(JSON.stringify(r));
  return r;
}

const panels = (steps: ReadonlyArray<TraceStep>, name: string): DataPanel[] => steps.flatMap((s) => (s.viz.kind === 'data' ? s.viz.panels.filter((p) => p.name === name) : []));
const rows = (steps: ReadonlyArray<TraceStep>, name: string) => panels(steps, name).filter((p) => p.type === 'row');
const grids = (steps: ReadonlyArray<TraceStep>, name: string) => panels(steps, name).filter((p) => p.type === 'grid');

const p = (text: string): ShownValue => ({ kind: 'primitive', text });
const list = (...items: ShownValue[]): ShownValue => ({ kind: 'array', items, more: 0 });

describe('tables', () => {
  const LCS = `function solve({ a, b }) {
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[a.length][b.length];
}`;

  it('draws the DP table as recorded, marking the cell that changed and the cells the line names', () => {
    const r = run('lcs', LCS, { a: 'ab', b: 'ab' });
    expect(r.agrees).toBe(true);
    const all = grids(r.trace.steps, 'dp');
    expect(all.at(-1)!.rows).toEqual([['0', '0', '0'], ['0', '1', '1'], ['0', '1', '2']]);
    expect(all.some((g) => g.changed.join() === '1,1')).toBe(true);
    // Before the first write the line names the cell it writes and the three it reads.
    expect(all.some((g) => [...g.at].sort().join(' ') === '0,0 0,1 1,0 1,1')).toBe(true);
  });

  it('follows a wrong table: what the code wrote is what is drawn', () => {
    const r = run('lcs', LCS.replace('[j - 1] + 1', '[j - 1] + 5'), { a: 'ab', b: 'ab' });
    expect(r.agrees).toBe(false);
    expect(grids(r.trace.steps, 'dp').at(-1)!.rows[2]).toEqual(['0', '5', '10']);
  });

  it('keeps ragged rows ragged and leaves a table of objects to the variable table', () => {
    const [ragged, objects] = dataPictures('x', [{ vars: [['t', list(list(p('1')), list(p('2'), p('3')))]] }, { vars: [['t', list(list({ kind: 'object', className: null, entries: [], more: 0 }))]] }]);
    expect(ragged?.kind === 'data' && ragged.panels[0]?.type === 'grid' && ragged.panels[0].rows).toEqual([['1'], ['2', '3']]);
    expect(objects).toBeNull();
  });
});

describe('arrays and strings', () => {
  it('draws a string the code indexes, with the window bounds that index it', () => {
    const src = `function solve({ s }) {
  let left = 0;
  let best = 0;
  const last = new Map();
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if (last.has(ch) && last.get(ch) >= left) left = last.get(ch) + 1;
    last.set(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`;
    const r = run('longest-substring-no-repeat', src, { s: 'abca' });
    const end = rows(r.trace.steps, 's').at(-1)!;
    expect(end.values).toEqual(['a', 'b', 'c', 'a']);
    expect(end.chars).toBe(true);
    // `right` indexes s; `best` is a length that happens to fit and is not a position.
    expect(rows(r.trace.steps, 's').some((x) => x.marks['right'] === 2)).toBe(true);
    expect(rows(r.trace.steps, 's').every((x) => !('best' in x.marks))).toBe(true);
  });

  it('marks what changed in an array, and only the pointers that array is indexed with', () => {
    const src = `function solve({ nums }) {
  const seen = [0, 0, 0, 0];
  let total = 1;
  for (let i = 0; i < nums.length; i++) {
    seen[i % 4] = nums[i];
    total += 1;
  }
  return total;
}`;
    const r = run('kadane', src, { nums: '5, 7' });
    const seen = rows(r.trace.steps, 'seen');
    expect(seen.some((s) => s.changed.join() === '1' && s.values[1] === '7')).toBe(true);
    expect(seen.every((s) => !('total' in s.marks))).toBe(true);
    expect(rows(r.trace.steps, 'nums').some((x) => x.marks['i'] === 1)).toBe(true);
  });

  it('counts only subscripts of that variable, and the names its positions are computed from', () => {
    const code = codeOnly('const mid = (lo + hi) >> 1;\nif (nums[mid] < other[k]) lo = mid + 1; // nums[z]');
    expect([...positionNames(code, 'nums')].sort()).toEqual(['hi', 'lo', 'mid']);
    expect([...positionNames(code, 'other')]).toEqual(['k']);
  });

  it('marks no part of a sum or remainder as a position', () => {
    const code = codeOnly('a[(front + count) % cap] = x; v = a[front]; b[i + j] = 1; c[stack[top - 1]] = 0;');
    expect([...positionNames(code, 'a')]).toEqual(['front']);
    expect([...positionNames(code, 'b')]).toEqual([]);
    expect([...positionNames(code, 'stack')]).toEqual(['top']);
    // `v` starts one below `size`, which does not make `size` a position.
    expect([...positionNames('let v = size - 1; t[v]; let j = start; u[j];', 't')]).toEqual(['v']);
    expect([...positionNames('let j = start; u[j];', 'u')].sort()).toEqual(['j', 'start']);
  });

  it('draws nothing for numbers and unindexed strings', () => {
    const [a] = dataPictures('name = "hello"', [{ vars: [['n', p('5')], ['name', p('"hello"')]] }]);
    expect(a).toBeNull();
  });
});

describe('maps and sets', () => {
  const maps = (steps: ReadonlyArray<TraceStep>, name: string) => panels(steps, name).filter((x) => x.type === 'map');

  it('draws the map as it fills, marking the entry just written', () => {
    const src = `function solve({ nums, target }) {
  const seen = new Map();
  const used = new Set();
  for (let i = 0; i < nums.length; i++) {
    used.add(nums[i]);
    if (seen.has(target - nums[i])) return [seen.get(target - nums[i]), i];
    seen.set(nums[i], i);
  }
  return [];
}`;
    const r = run('two-sum', src, { nums: '6, 13, 3', target: '9' });
    expect(r.agrees).toBe(true);
    const seen = maps(r.trace.steps, 'seen');
    expect(seen.at(-1)).toMatchObject({ set: false, entries: [['6', '0'], ['13', '1']] });
    expect(seen.some((m) => m.changed.join() === '13')).toBe(true);
    expect(maps(r.trace.steps, 'used').at(-1)).toMatchObject({ set: true, entries: [['6', ''], ['13', ''], ['3', '']] });
  });

  it('draws a dictionary or object field that is looked up, and not a record', () => {
    const obj = (entries: Array<[string, ShownValue]>): ShownValue => ({ kind: 'object', className: null, entries, more: 0 });
    const [dict, record, field] = dataPictures('counts[ch] = 1\nname = op["type"]', [
      { vars: [['counts', obj([['a', p('1')]])]] },
      { vars: [['item', obj([['type', p('"pop"')]])]] },
      { vars: [['this', { kind: 'object', className: 'Store', entries: [['items', list(p('4'))]], more: 0 }]] },
    ]);
    expect(dict?.kind === 'data' && dict.panels[0]).toMatchObject({ type: 'map', name: 'counts' });
    expect(record).toBeNull();
    expect(field?.kind === 'data' && field.panels[0]).toMatchObject({ type: 'row', name: 'this.items', values: ['4'] });
  });

  it('draws a Python set without positions', () => {
    const [a] = dataPictures('seen = set()', [{ vars: [['seen', list(p('1'), p('2'))]] }]);
    expect(a?.kind === 'data' && a.panels[0]).toMatchObject({ type: 'map', set: true, entries: [['1', ''], ['2', '']] });
  });
});

describe('stacks and queues', () => {
  it('marks the top of a stack while the code pushes and pops it', () => {
    const src = `function solve({ nums }) {
  const ans = new Array(nums.length).fill(-1);
  const stack = [];
  for (let i = nums.length - 1; i >= 0; i--) {
    while (stack.length > 0 && stack[stack.length - 1] <= nums[i]) stack.pop();
    if (stack.length > 0) ans[i] = stack[stack.length - 1];
    stack.push(nums[i]);
  }
  return ans;
}`;
    const r = run('next-greater', src, { nums: '6, 8, 3' });
    const stacks = rows(r.trace.steps, 'stack');
    expect(stacks[0]).toMatchObject({ use: 'stack', values: [], marks: {} });
    expect(stacks.some((s) => s.values.join() === '8,6' && s.marks['top'] === 1)).toBe(true);
    expect(rows(r.trace.steps, 'ans')[0]).not.toHaveProperty('use');
  });

  it('knows which end each language takes from', () => {
    expect(endsUsed('q.push(1); q.shift();', 'q')).toEqual({ use: 'queue', out: 'start' });
    expect(endsUsed('q.append(1)\nq.popleft()', 'q')).toEqual({ use: 'queue', out: 'start' });
    expect(endsUsed('q.append(1)\nq.pop(0)', 'q')).toEqual({ use: 'queue', out: 'start' });
    expect(endsUsed('Deque<Integer> st = new ArrayDeque<>(); st.push(1); st.pop();', 'st')).toEqual({ use: 'stack', out: 'start' });
    expect(endsUsed('Deque<Integer> q = new ArrayDeque<>(); q.add(1); q.poll();', 'q')).toEqual({ use: 'queue', out: 'start' });
    expect(endsUsed('std::queue<int> q; q.push(1); q.pop();', 'q')).toEqual({ use: 'queue', out: 'start' });
    expect(endsUsed('std::stack<int> s; s.push(1); s.pop();', 's')).toEqual({ use: 'stack', out: 'end' });
    expect(endsUsed('d.push(1); d.pop(); d.shift();', 'd')?.use).toBe('deque');
    expect(endsUsed('out.push(1);', 'out')).toBeNull();
  });

  it('draws a queue of pairs as a queue, not as a table', () => {
    const [a] = dataPictures('q.push([1, 2]); q.shift();', [{ vars: [['q', list(list(p('0'), p('1')), list(p('2'), p('3')))]] }]);
    expect(a?.kind === 'data' && a.panels[0]).toMatchObject({ type: 'row', use: 'queue', values: ['[0, 1]', '[2, 3]'], marks: { front: 0, back: 1 } });
  });
});

describe('heaps, segment trees and Fenwick trees', () => {
  it('reads the layout from the index arithmetic on that array', () => {
    expect(treeLayout('const p = (i - 1) >> 1; if (a[p] > a[i]) {} const l = 2 * i + 1, r = l + 1; a[l]; a[r];', 'a')).toEqual({ root: 0, by: 'code' });
    expect(treeLayout('int p = (i - 1) / 2; swap(h[p], h[i]); int c = 2 * i + 1; h[c];', 'h')).toEqual({ root: 0, by: 'code' });
    expect(treeLayout('tree[node] = tree[2 * node] + tree[2 * node + 1];', 'tree')).toEqual({ root: 1, by: 'code' });
    expect(treeLayout('heapq.heappush(h, x)', 'h')).toEqual({ root: 0, by: 'library' });
    expect(treeLayout('PriorityQueue<int[]> pq = new PriorityQueue<>();', 'pq')).toEqual({ root: 0, by: 'library' });
    // Binary search halves a sum, and counting bits reads one "parent": neither is a tree.
    expect(treeLayout('const mid = (lo + hi) >> 1; nums[mid];', 'nums')).toBeNull();
    expect(treeLayout('ans[i] = ans[i >> 1] + (i & 1);', 'ans')).toBeNull();
    expect(treeLayout('a[i] = a[i - 1] + a[i + 1];', 'a')).toBeNull();
  });

  it('draws a learner heap as the tree it indexes, through pushes', () => {
    const src = `function solve({ ops }) {
  const heap = [];
  const out = [];
  for (const op of ops) {
    if (op.type === 'push') {
      heap.push(op.value);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p] <= heap[i]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    } else {
      const top = heap.shift();
      out.push(top);
    }
  }
  const l = 2 * 0 + 1;
  return heap[l] === undefined ? out : out;
}`;
    const def = ALGORITHM_BY_ID.get('min-heap') as unknown as Def;
    const r = traceLearnerAnyStyle(def, src, def.examples[0]!.raw, runTraced);
    if (!r.ok) throw new Error(JSON.stringify(r));
    const trees = panels(r.trace.steps, 'heap').filter((x) => x.type === 'tree');
    expect(trees.length).toBeGreaterThan(0);
    expect(trees.every((t) => t.root === 0 && t.by === 'code')).toBe(true);
  });

  it('marks a Fenwick array by the step the code takes through it', () => {
    expect(isFenwick('for (; i <= n; i += i & -i) tree[i] += v;', 'tree')).toBe(true);
    expect(isFenwick('for (; i > 0; i -= i & (-i)) s += bit[i];', 'bit')).toBe(true);
    expect(isFenwick('x = v & -v; out[0] = x;', 'out')).toBe(false);
  });
});

describe('bits', () => {
  it('takes the names bit operators work on, and nothing from logic, references or halving', () => {
    expect([...bitNames('for (const v of nums) x ^= v;')].sort()).toEqual(['v', 'x']);
    expect([...bitNames('const low = x & -x; if ((mask >> i) & 1) {}')].sort()).toEqual(['low', 'mask', 'x']);
    expect([...bitNames('const mid = (lo + hi) >> 1; if (a && b || c) {}')]).toEqual([]);
    expect([...bitNames('int solve(vector<int>& nums, int& total) { total += 1; }')]).toEqual([]);
  });

  it('writes those numbers in binary, negatives in two’s complement', () => {
    const src = 'function solve({ nums }) {\n  let x = 0;\n  for (const v of nums) x ^= v;\n  return x;\n}';
    const r = run('single-number', src, { nums: '5, 3, 5' });
    const bits = panels(r.trace.steps, 'bit patterns').filter((b) => b.type === 'bits');
    expect(bits.some((b) => b.width === 8 && b.rows.some((w) => w.label === 'x' && w.value === 6))).toBe(true);
    const [neg] = dataPictures('x ^= v', [{ vars: [['x', p('-1')]] }]);
    expect(neg?.kind === 'data' && neg.panels[0]).toMatchObject({ type: 'bits', width: 32 });
  });
});

describe('intervals', () => {
  const pair = (a: number, b: number) => list(p(String(a)), p(String(b)));

  it('draws bars only for an interval problem and pairs made of its endpoints', () => {
    const shape = problemShape({ intervals: [[1, 3], [2, 6]] });
    const step = (v: ShownValue) => dataPictures('x', [{ vars: [['merged', v]] }], shape)[0];
    const bars = step(list(pair(1, 6)));
    expect(bars?.kind === 'data' && bars.panels[0]).toMatchObject({ type: 'spans', spans: [[1, 6]], lo: 1, hi: 6 });
    // A count beside a time is not an interval, and neither is a backwards pair: both stay a table.
    for (const other of [list(pair(1, 9)), list(pair(6, 2))]) {
      const pic = step(other);
      expect(pic?.kind === 'data' && pic.panels[0]?.type).toBe('grid');
    }
    const elsewhere = dataPictures('x', [{ vars: [['pairs', list(pair(1, 3))]] }], problemShape({ edges: [[1, 3]] }))[0];
    expect(elsewhere?.kind === 'data' && elsewhere.panels[0]?.type).toBe('grid');
  });

  it('draws the merged list growing', () => {
    const def = ALGORITHM_BY_ID.get('merge-intervals') as unknown as Def;
    const r = traceLearnerAnyStyle(def, def.listing, def.examples[0]!.raw, runTraced);
    expect(r.ok && r.agrees).toBe(true);
    expect(r.ok && r.trace.steps.some((s) => s.viz.kind === 'data' && s.viz.panels.some((x) => x.type === 'spans'))).toBe(true);
  });
});

describe('union-find', () => {
  const UF = `function solve({ n, ops }) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => {
    while (parent[x] !== x) x = parent[x];
    return x;
  };
  const out = [];
  for (const [kind, a, b] of ops) {
    if (kind === 'union') parent[find(a)] = find(b);
    else out.push(find(a) === find(b));
  }
  return out;
}`;

  it('takes an array as parent links only when the code tests for a root and follows the link', () => {
    expect(isParentArray('while (parent[x] != x) x = parent[x];', 'parent')).toBe(true);
    expect(isParentArray('if (p[x] === x) return x; return find(p[x]);', 'p')).toBe(true);
    expect(isParentArray('if (self.p[x] != x): self.p[x] = self.find(self.p[x])', 'self.p')).toBe(true);
    // A cycle sort tests nums[i] against i, and a duplicate search follows nums: neither does both.
    expect(isParentArray('while (nums[i] !== i) swap(nums, i, nums[i]); x = nums[nums[i]];', 'nums')).toBe(false);
    expect(isParentArray('slow = nums[slow]; fast = nums[nums[fast]];', 'nums')).toBe(false);
  });

  it('draws the links the code made, one per union', () => {
    const def = ALGORITHM_BY_ID.get('dsu') as unknown as Def;
    const r = traceLearnerAnyStyle(def, UF, { n: '4', ops: 'union 0 1, union 2 1, same 0 2' }, runTraced);
    if (!r.ok) return expect(r).toEqual({});
    const forests = panels(r.trace.steps, 'parent').filter((x) => x.type === 'forest');
    expect(forests[0]?.parent).toEqual([0, 1, 2, 3]);
    expect(forests.at(-1)?.parent).toEqual([1, 1, 1, 3]);
  });

  it('keeps the edge graph beside the forest', () => {
    const def = ALGORITHM_BY_ID.get('graph-valid-tree') as unknown as Def;
    const r = traceLearnerAnyStyle(def, def.listing, def.examples[0]!.raw, runTraced);
    const both = r.ok && r.trace.steps.map((s) => s.viz).filter((v) => v.kind === 'data' && v.panels.some((x) => x.type === 'forest'));
    expect(both && both.length).toBeGreaterThan(0);
  });
});

describe('tries', () => {
  type Trie = Extract<TraceStep['viz'], { kind: 'trie' }>;
  const tries = (source: string) => {
    const def = ALGORITHM_BY_ID.get('trie') as unknown as Def;
    const r = traceLearnerAnyStyle(def, source, def.examples[0]!.raw, runTraced);
    if (!r.ok) throw new Error(JSON.stringify(r));
    return { r, pictures: r.trace.steps.flatMap((s) => (s.viz.kind === 'trie' ? [s.viz as Trie] : [])) };
  };
  /** Every marked word the picture holds. */
  const words = (t: Trie) => {
    const byId = new Map(t.nodes.map((n) => [n.id, n]));
    const spell = (id: number): string => (byId.get(id)!.parent === null ? '' : spell(byId.get(id)!.parent!) + byId.get(id)!.ch);
    return t.nodes.filter((n) => n.end > 0).map((n) => spell(n.id)).sort();
  };
  const inserted = () => {
    const def = ALGORITHM_BY_ID.get('trie') as unknown as Def;
    const parsed = def.parse(def.examples[0]!.raw);
    const ops = (parsed.ok ? (parsed.input as { ops: Array<[string, string]> }).ops : []).filter((o) => o[0] === 'insert');
    return [...new Set(ops.map((o) => o[1]))].sort();
  };

  it('draws the reference trie: one node per prefix, word ends marked, variables named', () => {
    const def = ALGORITHM_BY_ID.get('trie') as unknown as Def;
    const { r, pictures } = tries(def.listing);
    expect(r.agrees).toBe(true);
    expect(words(pictures.at(-1)!)).toEqual(inserted());
    expect(pictures.some((t) => Object.keys(t.learner!.marks).includes('node'))).toBe(true);
  });

  const body = (make: string, step: string, mark: string) => `function solve({ ops }) {
  const root = ${make};
  const out = [];
  for (const [kind, word] of ops) {
    let node = root;
    let ok = true;
    for (const ch of word) {
      ${step}
    }
    if (kind === 'insert') ${mark};
    else out.push(ok);
  }
  return out;
}`;

  it('draws nested plain objects and an array of 26 the same way', () => {
    const plain = body('{}', "if (!node[ch]) { if (kind !== 'insert') { ok = false; break; } node[ch] = {}; }\n      node = node[ch];", "node['#'] = true");
    expect(words(tries(plain).pictures.at(-1)!)).toEqual(inserted());
    const array = body(
      '{ children: new Array(26).fill(null), isEnd: false }',
      "const c = ch.charCodeAt(0) - 97;\n      if (node.children[c] === null) { if (kind !== 'insert') { ok = false; break; } node.children[c] = { children: new Array(26).fill(null), isEnd: false }; }\n      node = node.children[c];",
      'node.isEnd = true',
    );
    expect(words(tries(array).pictures.at(-1)!)).toEqual(inserted());
  });

  it('draws no trie from a record with letter keys and number values', () => {
    const src = 'function solve({ ops }) {\n  const weights = { a: { b: 2 } };\n  return [];\n}';
    expect(tries(src).pictures).toEqual([]);
  });
});
