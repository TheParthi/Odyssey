import { describe, expect, it } from 'vitest';
import { review } from './design.js';
import { cohesionGroups, fromCode, type CodeClass } from './fromCode.js';

// Hand-written extractor output for this JavaScript (line numbers are the source's):
//
//  1 class Payment { pay(amount) { throw new Error('abstract'); } }
//  2 class Card extends Payment { pay(amount) { return amount; } }
//  3 class Cash extends Payment { pay(amount) { throw new Error('no cash'); } refund() { throw new Error('x'); } }
//  4 class Shop {
//  5   constructor() {
//  6     this.ledger = new Ledger();
//  7     this.items = new Map();
//  8     this.method = null;
//  9   }
// 10   add(item) { this.items.set(item.id, item); }
// 11   total() { let s = 0; for (const i of this.items.values()) s += i.price; return s; }
// 12   checkout() { this.ledger.record(this.method.pay(this.total())); }
// 13   banner() { return new Logger().line('hi'); }
// 14 }
// 15 class Ledger { record(x) { this.rows.push(x); } }
const code: CodeClass[] = [
  { name: 'Payment', line: 1, parent: null, methods: [{ name: 'pay', line: 1, kind: 'method', fieldsUsed: [], throwsOnly: true }], fields: [], creates: ['Error'] },
  { name: 'Card', line: 2, parent: 'Payment', methods: [{ name: 'pay', line: 2, kind: 'method', fieldsUsed: [] }], fields: [], creates: [] },
  {
    name: 'Cash',
    line: 3,
    parent: 'Payment',
    methods: [
      { name: 'pay', line: 3, kind: 'method', fieldsUsed: [], throwsOnly: true },
      { name: 'refund', line: 3, kind: 'method', fieldsUsed: [], throwsOnly: true },
    ],
    fields: [],
    creates: ['Error'],
  },
  {
    name: 'Shop',
    line: 4,
    parent: null,
    methods: [
      { name: 'constructor', line: 5, kind: 'constructor', fieldsUsed: ['items', 'ledger', 'method'] },
      { name: 'add', line: 10, kind: 'method', fieldsUsed: ['items'] },
      { name: 'total', line: 11, kind: 'method', fieldsUsed: ['items'] },
      { name: 'checkout', line: 12, kind: 'method', fieldsUsed: ['ledger', 'method'] },
      { name: 'banner', line: 13, kind: 'method', fieldsUsed: [] },
    ],
    fields: [
      { name: 'ledger', line: 6, newOf: 'Ledger' },
      { name: 'items', line: 7, newOf: 'Map' },
      { name: 'method', line: 8, newOf: null },
    ],
    creates: ['Ledger', 'Map', 'Logger'],
  },
  { name: 'Ledger', line: 15, parent: null, methods: [{ name: 'record', line: 15, kind: 'method', fieldsUsed: ['rows'] }], fields: [], creates: [] },
];

describe('cohesionGroups (LCOM4, constructor left out)', () => {
  it('joins methods through shared fields, transitively, and pools field-free methods', () => {
    const g = cohesionGroups([
      { name: 'a', line: 1, kind: 'method', fieldsUsed: ['x'] },
      { name: 'b', line: 2, kind: 'method', fieldsUsed: ['x', 'y'] },
      { name: 'c', line: 3, kind: 'method', fieldsUsed: ['y'] },
      { name: 'd', line: 4, kind: 'method', fieldsUsed: ['z'] },
      { name: 'e', line: 5, kind: 'method', fieldsUsed: [] },
      { name: 'constructor', line: 6, kind: 'constructor', fieldsUsed: ['x', 'y', 'z'] },
    ]);
    expect(g.get('a')).toBe('fields x, y');
    expect(g.get('c')).toBe('fields x, y');
    expect(g.get('d')).toBe('fields z');
    expect(g.get('e')).toBe('uses no fields');
    expect(g.has('constructor')).toBe(false);
  });
});

describe('fromCode: the diagram shows only what the code or a run shows', () => {
  const { diagram, model, provenance } = fromCode(code);
  const edge = (from: string, to: string, kind: string) => diagram.edges.find((e) => e.from === from && e.to === to && e.kind === kind);

  it('draws only the learner\'s classes and lists other names as external', () => {
    expect(diagram.nodes.map((n) => n.name)).toEqual(['Payment', 'Card', 'Cash', 'Shop', 'Ledger']);
    expect(diagram.external.map((e) => `${e.usedBy}:${e.name}`).sort()).toEqual(['Cash:Error', 'Payment:Error', 'Shop:Logger', 'Shop:Map']);
    expect(provenance).toBe('derived');
  });

  it('ties every code edge to its line', () => {
    expect(edge('Card', 'Payment', 'extends')?.line).toBe(2);
    expect(edge('Shop', 'Ledger', 'has')).toMatchObject({ line: 6, field: 'ledger', seenAtRun: false });
    // Ledger is held through a field, so it is not drawn a second time as "creates".
    expect(edge('Shop', 'Ledger', 'creates')).toBeUndefined();
    // Nothing links Shop to Payment in the code: no edge is guessed from the field name "method".
    expect(diagram.edges.some((e) => e.from === 'Shop' && (e.to === 'Payment' || e.to === 'Card'))).toBe(false);
  });

  it('marks a throw-only base method abstract and a throw-only override unsupported', () => {
    expect(diagram.nodes.find((n) => n.name === 'Payment')?.kind).toBe('abstract');
    const cash = model.types.find((t) => t.id === 'Cash');
    expect(cash?.methods.find((m) => m.name === 'pay')?.unsupported).toBe(true);
    // refund is new in Cash, not an override: an abstract slot, so Cash itself reads abstract.
    expect(cash?.methods.find((m) => m.name === 'refund')?.unsupported).toBeUndefined();
    expect(cash?.kind).toBe('abstract');
    expect(diagram.nodes.find((n) => n.name === 'Card')?.kind).toBe('class');
  });

  it('feeds review(): cohesion groups, concrete dependency and the Liskov fact come from the code', () => {
    const r = review(model);
    const shop = r.metrics.find((m) => m.typeId === 'Shop');
    // add+total share items; checkout uses ledger+method; banner uses none: 3 groups.
    expect(shop).toMatchObject({ methods: 4, concerns: 3, dependsOn: 1, dependsOnConcrete: 1 });
    expect(r.findings.some((f) => f.principle === 'liskov' && f.typeId === 'Cash')).toBe(true);
    expect(r.findings.some((f) => f.principle === 'dependency-inversion' && f.typeId === 'Shop')).toBe(true);
  });

  it('lets the learner relabel groups without changing what is counted', () => {
    const relabelled = fromCode(code, { concerns: { 'Shop.add': 'cart', 'Shop.total': 'cart', 'Shop.checkout': 'cart', 'Shop.banner': 'cart' } });
    expect(review(relabelled.model).metrics.find((m) => m.typeId === 'Shop')?.concerns).toBe(1);
  });
});

describe('fromCode: run-time edges', () => {
  it('adds an observed reference with no line, marks a confirmed code edge, and types the field', () => {
    const { diagram, model, notes } = fromCode(code, {
      observed: [
        { from: 'Shop', to: 'Card', field: 'method', many: false },
        { from: 'Shop', to: 'Ledger', field: 'ledger', many: false },
        { from: 'Shop', to: 'Nope', field: 'x', many: false },
      ],
      runComplete: false,
    });
    expect(diagram.edges.find((e) => e.from === 'Shop' && e.to === 'Card')).toMatchObject({ kind: 'has', line: null, field: 'method', seenAtRun: true });
    expect(diagram.edges.find((e) => e.from === 'Shop' && e.to === 'Ledger' && e.kind === 'has')).toMatchObject({ line: 6, seenAtRun: true });
    expect(diagram.edges.some((e) => e.to === 'Nope')).toBe(false);
    expect(model.types.find((t) => t.id === 'Shop')?.fields.find((f) => f.name === 'method')?.type).toBe('Card');
    expect(notes.some((n) => n.includes('some run edges may be missing'))).toBe(true);
  });

  it('does not type a field that held two different classes during the run', () => {
    const { model } = fromCode(code, {
      observed: [
        { from: 'Shop', to: 'Card', field: 'method', many: false },
        { from: 'Shop', to: 'Cash', field: 'method', many: false },
      ],
    });
    expect(model.types.find((t) => t.id === 'Shop')?.fields.find((f) => f.name === 'method')?.type).toBeNull();
  });
});

describe('fromCode: language facts and odd input', () => {
  it('uses declared types and interfaces when a language has them (Java-shaped input)', () => {
    const { diagram, model } = fromCode([
      { name: 'Shape', line: 1, parent: null, isInterface: true, methods: [{ name: 'area', line: 1, kind: 'method', isAbstract: true }], fields: [] },
      { name: 'Square', line: 2, parent: null, interfaces: ['Shape', 'Comparable'], methods: [{ name: 'area', line: 3, kind: 'method' }], fields: [] },
      { name: 'Canvas', line: 5, parent: null, methods: [], fields: [{ name: 'shape', line: 6, declaredType: 'Shape' }] },
    ]);
    expect(diagram.edges.find((e) => e.kind === 'implements')).toMatchObject({ from: 'Square', to: 'Shape', line: 2 });
    expect(diagram.external).toEqual([{ name: 'Comparable', usedBy: 'Square', line: 2 }]);
    expect(review(model).metrics.find((m) => m.typeId === 'Canvas')).toMatchObject({ dependsOn: 1, dependsOnConcrete: 0 });
  });

  it('reports a duplicate class and draws the first; says when methods cannot be grouped', () => {
    const { diagram, notes, model } = fromCode([
      { name: 'A', line: 1, parent: null, methods: [{ name: 'x', line: 1, kind: 'method' }], fields: [] },
      { name: 'A', line: 9, parent: null, methods: [], fields: [] },
    ]);
    expect(diagram.nodes).toHaveLength(1);
    expect(diagram.duplicates).toEqual([{ name: 'A', line: 9 }]);
    expect(model.types[0]?.methods[0]?.concern).toBe('not grouped');
    expect(notes.some((n) => n.includes('not grouped'))).toBe(true);
  });

  it('survives an inheritance loop in broken code', () => {
    const { diagram } = fromCode([
      { name: 'P', line: 1, parent: 'Q', methods: [{ name: 'm', line: 1, kind: 'method', throwsOnly: true }], fields: [] },
      { name: 'Q', line: 2, parent: 'P', methods: [{ name: 'm', line: 2, kind: 'method', throwsOnly: true }], fields: [] },
    ]);
    expect(diagram.edges.filter((e) => e.kind === 'extends')).toHaveLength(2);
  });
});
