import { describe, expect, it } from 'vitest';
import { indexOf, tables } from './fillTable.js';
import { deriveStructure, type StructStep } from './structure.js';

const source = `int[] ways = new int[n + 1];
ways[0] = 1;
ways[1] = 1;
for (int i = 2; i <= n; i++)
  ways[i] = ways[i - 1] + ways[i - 2];
return ways[n];`;
const step = (line: number, values: string[], i?: number): StructStep => ({
  line,
  vars: [['n', '3'], ...(i === undefined ? [] : [['i', String(i)] as const])],
  viz: { kind: 'data', panels: [{ type: 'row', name: 'ways', values, marks: i === undefined ? {} : { i, 'i - 1': i - 1 }, changed: [], more: 0, chars: false }], hidden: 0 },
});
const steps = [step(2, ['0', '0', '0', '0']), step(3, ['1', '0', '0', '0']), step(4, ['1', '1', '0', '0']), step(5, ['1', '1', '0', '0'], 2), step(4, ['1', '1', '2', '0'], 2), step(5, ['1', '1', '2', '0'], 3), step(6, ['1', '1', '2', '3'], 3)];

describe('a row of answers filled in one at a time', () => {
  const run = deriveStructure(source, steps);
  const slots = (k: number) => run.frames[k]!.world.objs.filter((o) => /^ways:\d+$/.test(o.key)).map((o) => o.label);

  it('keeps a slot empty until the code writes it', () => {
    expect(slots(1)).toEqual(['1', '1', '', '']);
    expect(slots(3)).toEqual(['1', '1', '2', '']);
  });
  it('draws an arrow from each answer the line adds, and says the sum', () => {
    const f = run.frames[3]!;
    expect(f.world.links.map((l) => `${l.from}>${l.to}`)).toEqual(['ways:1>ways:2', 'ways:0>ways:2']);
    expect(f.caption.what).toBe('Slot 2 of ways gets 2.');
    expect(f.caption.why).toContain('1 + 1 = 2.');
    expect(run.frames[4]!.world.links).toEqual([]);
  });
  it('leaves a list that is given, not built, as it was', () => {
    const own = deriveStructure('function f(ways) {\n\n\nfor (let i = 2; i <= n; i++)\n ways[i] = ways[i - 1] + ways[i - 2];\n}', steps);
    expect(own.frames.every((f) => f.world.links.length === 0)).toBe(true);
  });
  it('shows what every slot starts with when that is already an answer', () => {
    const own = deriveStructure('const ways = new Array(n + 1).fill(1);\n\n\nfor (let i = 1; i <= n; i++)\n  ways[i] = ways[i - 1] + 1;', [step(1, ['1', '1', '1', '1']), step(5, ['1', '1', '1', '1'], 1), step(5, ['1', '2', '1', '1'], 2), step(5, ['1', '2', '3', '1'], 3)]);
    expect(own.frames[1]!.world.links).toHaveLength(1);
    for (const f of own.frames) expect(f.world.objs.filter((o) => /^ways:\d+$/.test(o.key)).every((o) => o.label !== '')).toBe(true);
  });
  it('leaves the arrays of a graph or of groups alone, where the next slot is not the next answer', () => {
    expect(tables('const dist = new Array(n);\nfor (const v of adj[u]) dist[v] = dist[u] + 1;')).toEqual([]);
    expect(tables('const parent = new Array(n);\nwhile (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; }')).toEqual([]);
    expect(tables('const dp = new Array(n);\nfor (let i = 1; i < n; i++) dp[i] = dp[i - 1] + 1;')).toEqual(['dp']);
  });
  it('works out an index only from what was recorded', () => {
    expect(indexOf('i - 1', new Map([['i', '4']]))).toBe(3);
    expect(indexOf('i - coins', new Map([['i', '4']]))).toBeNull();
    expect(indexOf('i * 2', new Map([['i', '4']]))).toBeNull();
  });
});
