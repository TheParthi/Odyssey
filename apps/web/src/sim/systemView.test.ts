import { runTraced } from '@odyssey/learner-js';
import { describe, expect, it } from 'vitest';
import { sdBank } from '../../../../packages/engine-sysdesign/src/index.js';
import { mapSystem, type Block } from './systemMap.js';
import { closeView, focusOf, place, shown, systemView, worldAt } from './systemView.js';
import type { View } from './view.js';

const nodeModule = (name: string) => import(/* @vite-ignore */ name) as Promise<Record<string, (...a: never[]) => unknown>>;
const c = (name: string, availability: number): Block => ({ kind: 'component', name, availability });
const CHECKOUT: Block = { kind: 'series', name: 'checkout', parts: [c('load balancer', 0.9999), { kind: 'parallel', name: 'app tier', parts: [c('app-1', 0.99), c('app-2', 0.99)] }, c('database', 0.999)] };
const LEARNER = `function solve(b) {
  if (b.kind === 'component') return b.availability;
  const vals = b.parts.map(solve);
  if (b.kind === 'series') return vals.reduce((x, y) => x * y, 1);
  return 1 - vals.reduce((x, y) => x * (1 - y), 1);
}`;

/** The picture a run gets when it is not drawn as a system: only its lines matter here. */
const generic = (lines: ReadonlyArray<number>): View => ({
  frames: lines.map((line) => ({ line, vars: [], word: 'Step', stats: [], pointers: [], mark: null, caption: { what: `Line ${String(line)} ran.`, why: '', next: '' }, summary: '' })),
  legend: [],
  scene: () => ({ show: () => undefined, refreshTheme: () => undefined, destroy: () => undefined }),
});
/** A run that started: a source that does not compile is a mistake in the test itself. */
function traced(source: string, input: unknown) {
  const run = runTraced(source, 'solve', [structuredClone(input)]);
  if (run.kind === 'compile-error') throw new Error(`the test's source does not compile: ${run.message}`);
  return run;
}
function viewed(source: string, input: unknown) {
  const run = traced(source, input);
  return { run, view: systemView(input, source, run.steps, generic(run.steps.map((s) => s.line)), { finished: run.kind === 'ok', answer: run.kind === 'ok' ? run.value : undefined, stopped: run.kind === 'error' }) };
}

describe('the system picture of a run', () => {
  it('has one frame for every recorded step, on the step’s own line', () => {
    const { run, view } = viewed(LEARNER, CHECKOUT);
    expect(view).not.toBeNull();
    expect(view!.frames.map((f) => f.line)).toEqual(run.steps.map((s) => s.line));
  });

  it('says in plain words what each block is and what its call gave back', () => {
    const { view } = viewed(LEARNER, CHECKOUT);
    const said = view!.frames.map((f) => f.caption.what);
    expect(said[0]).toBe('Opening checkout: 3 parts in a row.');
    expect(said).toContain('Looking at app-1: one part, up 0.99 of the time (99%).');
    expect(said).toContain('app-1 gives back 0.99.');
    const tier = view!.frames.find((f) => f.caption.what.startsWith('app tier: '))!;
    expect(tier.caption.what).toBe('app tier: 2 parts side by side. Down only if both are down → 0.9999');
    expect(tier.caption.why).toBe('Down: 0.01 × 0.01 = 0.0001. Up: 1 − 0.0001 = 0.9999.');
    // A single part has no arithmetic, so its step says where the code goes next.
    expect(view!.frames.find((f) => f.caption.what === 'app-1 gives back 0.99.')!.caption.why).toBe('One part on its own: its number is the answer. Next the code goes to app-2.');
    expect(tier.word).toBe('Gave back');
    expect(said.at(-1)).toBe('Finished. checkout, the whole system, is up 0.9988 of the time (99.88%).');
    expect(view!.frames.at(-1)!.caption.why).toBe('That leaves about 631 minutes down in a year.');
    for (const f of view!.frames) expect(`${f.caption.what} ${f.caption.why} ${f.caption.next} ${f.summary}`).not.toMatch(/undefined|NaN|null/);
  });

  it('counts the blocks whose calls have come back, and names them for a screen reader', () => {
    const { view } = viewed(LEARNER, CHECKOUT);
    expect(view!.frames[0]!.stats).toEqual([['Done', '0 of 6']]);
    expect(view!.frames.at(-1)!.stats).toEqual([['Done', '6 of 6']]);
    expect(view!.frames[0]!.summary).toBe('The system checkout, 6 blocks. The code is on checkout. No block has a number yet.');
    expect(view!.frames.at(-1)!.summary).toContain('app tier 0.9999');
  });

  it('does not explain a number the rule does not give: wrong code gets its own number and no arithmetic', () => {
    const wrong = LEARNER.replace('return 1 - vals.reduce((x, y) => x * (1 - y), 1);', 'return vals.reduce((x, y) => x * y, 1);');
    const { view } = viewed(wrong, CHECKOUT);
    const tier = view!.frames.find((f) => f.caption.what.startsWith('app tier: '))!;
    expect(tier.caption.what).toBe('app tier: 2 parts side by side. Down only if both are down → 0.9801');
    // No arithmetic is offered for a number the rule does not give; only where the code goes next.
    expect(tier.caption.why).toBe('Next the code goes to database.');
    expect(tier.caption.why).not.toMatch(/[×=]/);
  });

  it('says where the code stopped', () => {
    const strict = LEARNER.replace("if (b.kind === 'component') return b.availability;", "if (b.kind === 'component') {\n    if (b.availability > 1) throw new Error('too big');\n    return b.availability;\n  }");
    const { run, view } = viewed(strict, { kind: 'series', name: 's', parts: [c('fine', 0.99), c('db', 99.9)] });
    expect(run.kind).toBe('error');
    expect(view!.frames.at(-1)!.caption.what).toBe('The code stopped here, on db.');
    expect(view!.legend.map(([role]) => role)).toContain('bad');
  });

  it('is not made for a run that does not walk the diagram, so the caller keeps its own picture', () => {
    const flat = 'function solve(b) { let n = 0; const todo = [b]; while (todo.length) { const x = todo.pop(); n++; if (x.parts) todo.push(...x.parts); } return n; }';
    expect(viewed(flat, CHECKOUT).view).toBeNull();
    expect(viewed('function solve(x) { return x.n + 1; }', { n: 1 }).view).toBeNull();
  });

  it('lights the block the sentence is about, on every step of the sd-001 reference, and the close camera of a narrow stage has it in view', async () => {
    const fs = await nodeModule('node:fs');
    const refs = JSON.parse(fs['readFileSync']!(new URL('../../public/sim-refs/sd.json', import.meta.url) as never, 'utf8' as never) as string) as Record<string, string>;
    const source = refs['sd-001'] ?? '';
    const p = sdBank.BANK.find((x) => x.id === 'sd-001')!;
    const wrong: string[] = [];
    let checked = 0;
    for (const [name, input] of [['sample', p.sample] as const, ...p.cases.map((k) => [k.name, k.input] as const)]) {
      const run = traced(`${source}\nconst say = String;`, input);
      const end = { finished: run.kind === 'ok', answer: run.kind === 'ok' ? run.value : undefined, stopped: run.kind === 'error' };
      const map = mapSystem(input, source, run.steps, end);
      const view = systemView(input, source, run.steps, generic(run.steps.map((s) => s.line)), end);
      if (map === null || view === null) {
        wrong.push(`${name}: not drawn as a system`);
        continue;
      }
      const focus = focusOf(map, end);
      const ids = new Set(map.nodes.map((n) => n.id));
      {
        const placed = place(map.root);
        map.steps.forEach((s, i) => {
          checked++;
          const at = `${name}, step ${String(i + 1)}`;
          const world = worldAt(placed, s, focus[i]!);
          const lit = world.objs.filter((o) => ids.has(o.key) && (o.role === 'changed' || o.role === 'bad')).map((o) => o.key);
          const f = focus[i]!;
          const said = view.frames[i]!.caption.what;
          if (f.id === null) {
            if (lit.length > 0) wrong.push(`${at}: a block is lit though the sentence names none ("${said}")`);
            return;
          }
          const block = map.nodes.find((n) => n.id === f.id)!.block.name;
          if (lit.length !== 1 || lit[0] !== f.id) wrong.push(`${at}: lit ${lit.join('+') || 'nothing'}, sentence is about ${f.id}`);
          // A name counts only as a whole word: the case inputs call their parts "a", "b" and "ok".
          const where = (name: string) => said.search(new RegExp(`(?<![\\w-])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`));
          if (where(block) < 0) wrong.push(`${at}: the sentence "${said}" does not name ${block}`);
          // The sentence names no other block of the system ahead of the lit one.
          const first = map.nodes.map((n) => ({ n, at: where(n.block.name) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at || b.n.block.name.length - a.n.block.name.length)[0];
          if (first !== undefined && first.n.id !== f.id && !block.includes(first.n.block.name)) wrong.push(`${at}: the sentence starts with ${first.n.block.name}, the lit block is ${block}`);
          // What "gave back" shows: the number is on stage, raised, on the same step.
          const chip = world.objs.find((o) => o.key === `${f.id}=`);
          if (f.kind === 'back' && (chip === undefined || chip.role !== 'derived' || chip.lift !== true)) wrong.push(`${at}: ${block} gave back, but its number is not set down`);
          if (f.kind === 'back' !== (view.frames[i]!.word === 'Gave back')) wrong.push(`${at}: the status word is ${view.frames[i]!.word}`);
          if (f.kind === 'enter' && s.values.has(f.id)) wrong.push(`${at}: ${block} is being opened but already has a number`);
          // On a phone the camera is close: the lit block, and its number when it has one, are inside the view.
          const cam = closeView(placed, f);
          const inside = (o: { x: number; y: number; w: number; h: number }) => o.x - o.w / 2 >= cam.x0 && o.x + o.w / 2 <= cam.x1 && o.y >= cam.y0 && o.y + o.h <= cam.y1;
          const litObj = world.objs.find((o) => o.key === f.id)!;
          if (!inside(litObj)) wrong.push(`${at}: the close camera does not show ${block}`);
          if (chip !== undefined && !inside(chip)) wrong.push(`${at}: the close camera does not show the number of ${block}`);
        });
      }
    }
    expect(wrong).toEqual([]);
    expect(checked).toBeGreaterThan(60);
  });

  it('puts every label a learner must read on a block as tall as a name', () => {
    const run = traced(LEARNER, CHECKOUT);
    const map = mapSystem(CHECKOUT, LEARNER, run.steps, { finished: true, answer: run.kind === 'ok' ? run.value : undefined })!;
    const placed = place(map.root);
    // No small print under the blocks: what a part is given, what a group is, and the two doors are all block labels.
    for (const o of placed.objs) {
      expect(o.sub).toBeUndefined();
      if (o.label !== '') expect(o.h).toBeGreaterThanOrEqual(0.6);
    }
    expect(placed.objs.filter((o) => o.label !== '').map((o) => o.label)).toEqual(expect.arrayContaining(['request', 'answer', 'checkout: in a row', 'app tier: side by side', 'up 0.9999', 'up 0.99', 'up 0.999', 'load balancer', 'database']));
    // The close camera shows less than a third of the whole stage's width on this system.
    const close = closeView(placed, { id: 'r.1.0', kind: 'enter' });
    expect((close.x1 - close.x0) / (placed.bounds.x1 - placed.bounds.x0)).toBeLessThan(0.45);
    // Before any block is reached, it looks where the whole system is named, never at a stage too small to read.
    expect(closeView(placed, { id: null, kind: 'ready' })).toEqual(closeView(placed, { id: 'r', kind: 'enter' }));
  });

  it('draws the real reference of sd-001 on its sample and on every case, with a sentence on every step', async () => {
    const fs = await nodeModule('node:fs');
    const refs = JSON.parse(fs['readFileSync']!(new URL('../../public/sim-refs/sd.json', import.meta.url) as never, 'utf8' as never) as string) as Record<string, string>;
    const source = refs['sd-001'] ?? '';
    const p = sdBank.BANK.find((x) => x.id === 'sd-001')!;
    const wrong: string[] = [];
    for (const [name, input] of [['sample', p.sample] as const, ...p.cases.map((k) => [k.name, k.input] as const)]) {
      const run = traced(`${source}\nconst say = String;`, input);
      const view = systemView(input, source, run.steps, generic(run.steps.map((s) => s.line)), { finished: run.kind === 'ok', answer: run.kind === 'ok' ? run.value : undefined, stopped: run.kind === 'error' });
      if (view === null) wrong.push(`${name}: not drawn as a system`);
      else if (view.frames.some((f) => f.caption.what === '' || /undefined|NaN/.test(`${f.caption.what} ${f.caption.why}`))) wrong.push(`${name}: a step with no sentence`);
      else if (run.kind === 'ok' && !view.frames.at(-1)!.caption.what.includes(shown(String(run.value)))) wrong.push(`${name}: the end does not show the answer`);
    }
    expect(wrong).toEqual([]);
  });
});
