import { describe, expect, it } from 'vitest';
import { readJs } from './js.js';
import { DEFAULT_THRESHOLDS, structuralReview } from './smells.js';

const classes = (src: string) => {
  const r = readJs(src);
  if (!r.ok) throw new Error(r.message);
  return r.classes;
};
const principles = (src: string, thresholds = {}) => structuralReview(classes(src), { thresholds }).findings.map((f) => `${f.principle}:${f.className}`);

describe('structuralReview: each finding appears for the code that shows it, and not otherwise', () => {
  it('type checks → open/closed, with the lines', () => {
    const bad = `class Area { of(s) { if (s.type === 'circle') return 3 * s.r * s.r; if (s.type === 'square') return s.a * s.a; return 0; } }`;
    const good = `class Circle { area() { return 3; } } class Square { area() { return 4; } } class Area { of(s) { return s.area(); } }`;
    const r = structuralReview(classes(bad));
    expect(r.findings.find((f) => f.principle === 'open-closed')?.observed).toMatch(/2 times.*line 1/);
    expect(principles(good)).not.toContain('open-closed:Area');
  });

  it('creating a collaborator that has alternatives → dependency inversion; handing it in does not', () => {
    const made = `class Fee { cost() { return 1; } } class Hourly extends Fee {} class Flat extends Fee {}
                  class Office { constructor() { this.fee = new Hourly(); } bill() { return this.fee.cost(); } }`;
    const handed = `class Fee { cost() { return 1; } } class Hourly extends Fee {} class Flat extends Fee {}
                    class Office { constructor(fee) { this.fee = fee; } bill() { return this.fee.cost(); } }`;
    expect(principles(made)).toContain('dependency-inversion:Office');
    expect(principles(handed)).not.toContain('dependency-inversion:Office');
  });

  it('size and coupling use the stated thresholds, which can be changed', () => {
    const methods = Array.from({ length: 4 }, (_, i) => `m${String(i)}() { return ${String(i)}; }`).join(' ');
    const src = `class Big { ${methods} }`;
    expect(principles(src)).not.toContain('size:Big');
    expect(principles(src, { methods: 3 })).toContain('size:Big');
    expect(DEFAULT_THRESHOLDS.methods).toBe(12);

    const hub = `class A {} class B {} class C {} class Hub { constructor() { this.a = new A(); this.b = new B(); this.c = new C(); } }`;
    expect(principles(hub)).not.toContain('coupling:Hub');
    expect(principles(hub, { fanOut: 2 })).toContain('coupling:Hub');
  });

  it('a throw-only override is reported as unsupported (Liskov), from review()', () => {
    const src = `class Bird { fly() { return 'up'; } } class Penguin extends Bird { fly() { throw new Error('cannot fly'); } }`;
    expect(principles(src)).toContain('liskov:Penguin');
    expect(principles(`class Bird { fly() { return 'up'; } } class Eagle extends Bird { fly() { return 'high'; } }`)).not.toContain('liskov:Eagle');
  });

  it('every finding states what was counted and ends with a question', () => {
    const src = `class Area { of(s) { if (s.type === 'a') return 1; if (s.kind === 'b') return 2; return 0; } }`;
    for (const f of structuralReview(classes(src)).findings) {
      expect(f.observed.length).toBeGreaterThan(20);
      expect(f.consider.trim().endsWith('?')).toBe(true);
    }
  });
});
