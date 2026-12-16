/**
 * L-3 / L-5 proof on the 47 references: the JavaScript reader, the run-time observation, the
 * diagram and the pattern-shape checks, run on code a learner could have written.
 *
 * - Observation must not change behaviour: the capture run's outputs equal the plain run's.
 * - Every pattern a problem's reference names, where Odyssey has a check for it, is found in
 *   that problem's JavaScript reference ("present", with evidence lines that exist in the file).
 * - Patterns with no check are counted, never reported as found.
 */

import { describe, expect, it } from 'vitest';
import { observeGraph } from '@odyssey/learner-js';
import { LLD_BANK } from '../index.js';
import { fromCode, type RunCall, type RunEdge } from '../../fromCode.js';
import { captureSource, readJs } from '../../js.js';
import { checkNamedPatterns, checkPattern, patternFor } from '../../patterns.js';
import { structuralReview } from '../../smells.js';

const files = import.meta.glob<string>('./*.js', { query: '?raw', import: 'default', eager: true });
const refFor = (id: string): string | undefined => Object.entries(files).find(([p]) => p.startsWith(`./l${id.slice(4)}-`) && !p.endsWith('.bad.js'))?.[1];

/** Runs every case once with instance capture and returns what the run observed. */
export function observe(source: string, classNames: ReadonlyArray<string>, scripts: ReadonlyArray<unknown>): { outputs: unknown[]; edges: RunEdge[]; calls: RunCall[]; complete: boolean } {
  const prog = new Function(`${captureSource(source, classNames)}\nreturn { simulate, __odysseyInstances };`)() as {
    simulate: (s: unknown) => unknown;
    __odysseyInstances: () => { made: unknown[]; calls: RunCall[] };
  };
  const outputs = scripts.map((s) => {
    try {
      return prog.simulate(structuredClone(s));
    } catch (e) {
      return `threw: ${e instanceof Error ? e.message : String(e)}`;
    }
  });
  const g = observeGraph(prog.__odysseyInstances().made, new Set(classNames));
  return { outputs, edges: [...g.edges], calls: prog.__odysseyInstances().calls, complete: g.complete };
}

const plain = (source: string, scripts: ReadonlyArray<unknown>): unknown[] => {
  const simulate = new Function(`${source}\nreturn simulate;`)() as (s: unknown) => unknown;
  return scripts.map((s) => {
    try {
      return simulate(structuredClone(s));
    } catch (e) {
      return `threw: ${e instanceof Error ? e.message : String(e)}`;
    }
  });
};

const tally = { named: 0, checked: 0, found: 0, findings: 0 };

describe('the 47 JavaScript references, read and observed', () => {
  for (const p of LLD_BANK) {
    const src = refFor(p.id);
    if (src === undefined) continue;
    describe(p.id, () => {
      const read = readJs(src);
      const classes = read.ok ? read.classes : [];
      const scripts = [...p.cases.map((c) => c.input), ...p.invalid.map((c) => c.input)] as unknown[];
      const run = observe(src, classes.map((c) => c.name), scripts);

      it('reads, and observing the run does not change any output', () => {
        expect(read.ok).toBe(true);
        expect(run.outputs).toEqual(plain(src, scripts));
      });

      it('draws a diagram whose code edges point at real lines', () => {
        const { diagram } = fromCode(classes, { observed: run.edges, runComplete: run.complete });
        const lines = src.split('\n').length;
        for (const e of diagram.edges) if (e.line !== null) expect(e.line).toBeGreaterThan(0), expect(e.line).toBeLessThanOrEqual(lines);
        expect(diagram.nodes.length).toBe(classes.length);
      });

      it('the structural review runs, and every finding names a real class and line', () => {
        const r = structuralReview(classes, { observed: run.edges, calls: run.calls });
        const lines = src.split('\n').length;
        tally.findings += r.findings.length;
        for (const f of r.findings) {
          expect(classes.map((c) => c.name)).toContain(f.className);
          if (f.line !== null) expect(f.line).toBeGreaterThan(0), expect(f.line).toBeLessThanOrEqual(lines);
        }
      });

      it('finds every named pattern it has a check for', () => {
        const results = checkNamedPatterns(p.patterns.map((x) => x.name), classes, { edges: run.edges, calls: run.calls, creatorMaps: read.ok ? read.creatorMaps : [] });
        const missed = results.filter((r) => r.checked && r.status === 'absent').map((r) => r.name);
        tally.named += results.length;
        tally.checked += results.filter((r) => r.checked).length;
        tally.found += results.filter((r) => r.checked && r.status === 'present').length;
        for (const r of results) if (r.checked) for (const e of r.evidence) expect(e.line).toBeGreaterThan(0);
        expect(missed, `${p.id}: ${missed.join(', ')} not found`).toEqual([]);
      });
    });
  }
  it('reports the tally', () => {
    console.log(`named patterns ${String(tally.named)}, with a check ${String(tally.checked)}, found ${String(tally.found)}; structural findings ${String(tally.findings)}`);
    expect(tally.found).toBe(tally.checked);
  });
});

describe('pattern checks on small known programs (positive and negative)', () => {
  const read = (s: string) => {
    const r = readJs(s);
    if (!r.ok) throw new Error(r.message);
    return r.classes;
  };
  const cases: ReadonlyArray<[Parameters<typeof checkPattern>[0], string, string]> = [
    [
      'strategy',
      `class Card { pay(a) { return a; } } class Cash { pay(a) { return a + 1; } }
       class Shop { constructor(p) { this.method = p; } checkout(a) { return this.method.pay(a); } }`,
      `class Shop { checkout(kind, a) { if (kind === 'card') return a; return a + 1; } }`,
    ],
    [
      'state',
      `class Idle { press(m) { m.state = new Busy(); return 'start'; } } class Busy { press(m) { m.state = new Idle(); return 'stop'; } }
       class Machine { constructor() { this.state = new Idle(); } press() { return this.state.press(this); } }`,
      `class Card { pay(a) { return a; } } class Cash { pay(a) { return a + 1; } }
       class Shop { constructor(p) { this.method = p; } checkout(a) { return this.method.pay(a); } }`,
    ],
    [
      'observer',
      `class Bus { constructor() { this.subs = []; } on(fn) { this.subs.push(fn); } emit(e) { for (const s of this.subs) s(e); } }`,
      `class Bus { constructor() { this.last = null; } on(fn) { this.last = fn; } emit(e) { this.last(e); } }`,
    ],
    [
      'chain',
      `class A { constructor(n) { this.next = n; } handle(r) { if (r < 10) return 'A'; return this.next.handle(r); } } class B { handle() { return 'B'; } }`,
      `class A { constructor(n) { this.next = n; } handle(r) { return this.next.handle(r); } } class B { handle() { return 'B'; } }`,
    ],
    [
      'decorator',
      `class Plain { cost() { return 2; } } class Milk { constructor(inner) { this.inner = inner; } cost() { return this.inner.cost() + 1; } }`,
      `class Plain { cost() { return 2; } } class Milk { constructor() { this.inner = new Plain(); } price() { return this.inner.cost() + 1; } }`,
    ],
    [
      'factory',
      `class Car {} class Bike {} class Maker { make(k) { if (k === 'car') return new Car(); return new Bike(); } }`,
      `class Car {} class Bike {} class Maker { make() { const c = new Car(); const b = new Bike(); return [c, b].length; } }`,
    ],
    ['singleton', `class Config { static get() { if (!Config.instance) Config.instance = new Config(); return Config.instance; } }`, `class Config { static get() { return new Config(); } }`],
    [
      'template',
      `class Game { play() { this.setup(); return this.turn(); } setup() {} turn() { throw new Error('abstract'); } }
       class Chess extends Game { turn() { return 'c'; } } class Go extends Game { turn() { return 'g'; } }`,
      `class Game { play() { return 1; } } class Chess extends Game { turn() { return 'c'; } } class Go extends Game { turn() { return 'g'; } }`,
    ],
  ];
  for (const [id, yes, no] of cases) {
    it(`${id}: present in the positive program, absent in the negative one`, () => {
      expect(checkPattern(id, read(yes)).status).toBe('present');
      expect(checkPattern(id, read(no)).status).toBe('absent');
    });
  }
  it('maps names without a check to "not checked", never to absent', () => {
    expect(patternFor('Facade')).toBeNull();
    expect(patternFor('State machine as a table')).toBeNull();
    // A text template and state kept as a value are domain ideas, not the code patterns.
    expect(patternFor('Template')).toBeNull();
    expect(patternFor('State (direction as state)')).toBeNull();
    expect(patternFor('Template method')).toBe('template');
    expect(checkNamedPatterns(['Facade'], [])[0]).toMatchObject({ checked: false });
  });
});
