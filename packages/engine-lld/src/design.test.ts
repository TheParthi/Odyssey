import { describe, expect, it } from 'vitest';
import { findCycles, review, toCode, type DesignModel, type DesignType } from './design.js';

/**
 * The design model's tests.
 *
 * They check that each finding is produced by the structural fact it claims, and — just as
 * importantly — that a clean model produces **no** findings. A checker that always has
 * something to say is a horoscope.
 */

const type = (over: Partial<DesignType> & { id: string; name: string }): DesignType => ({
  kind: 'class',
  methods: [],
  fields: [],
  parents: [],
  ...over,
});

const m = (name: string, concern: string, over: Partial<{ unsupported: boolean }> = {}) => ({
  name,
  concern,
  visibility: 'public' as const,
  ...over,
});

const findingsFor = (model: DesignModel, principle: string) =>
  review(model).findings.filter((f) => f.principle === principle);

describe('a clean model produces no findings at all', () => {
  const clean: DesignModel = {
    types: [
      type({
        id: 'repo',
        name: 'OrderRepository',
        kind: 'interface',
        methods: [m('save', 'persistence'), m('find', 'persistence')],
      }),
      type({
        id: 'svc',
        name: 'OrderService',
        methods: [m('place', 'orders'), m('cancel', 'orders')],
        fields: [{ name: 'repository', type: 'repo' }],
      }),
    ],
  };

  it('says nothing about a design with one concern each and an interface dependency', () => {
    expect(review(clean).findings).toEqual([]);
  });

  it('still reports the metrics, so the learner can check the counts themselves', () => {
    const svc = review(clean).metrics.find((x) => x.typeId === 'svc');
    expect(svc).toEqual({
      typeId: 'svc',
      name: 'OrderService',
      methods: 2,
      concerns: 1,
      dependsOn: 1,
      dependsOnConcrete: 0,
    });
  });
});

describe('single responsibility is counted, not judged', () => {
  it('names the concerns it found when a class has more than one', () => {
    const model: DesignModel = {
      types: [
        type({
          id: 'o',
          name: 'Order',
          methods: [m('total', 'pricing'), m('save', 'persistence'), m('email', 'notification')],
        }),
      ],
    };
    const [f] = findingsFor(model, 'single-responsibility');
    expect(f?.observed).toContain('3 different concerns');
    expect(f?.observed).toContain('pricing, persistence, notification');
    expect(f?.consider).toContain('two reasons to change');
  });

  it('says nothing when every method serves the same concern', () => {
    const model: DesignModel = {
      types: [
        type({ id: 'o', name: 'Order', methods: [m('total', 'pricing'), m('tax', 'pricing')] }),
      ],
    };
    expect(findingsFor(model, 'single-responsibility')).toEqual([]);
  });

  it('does not apply it to an interface, which declares a role rather than does work', () => {
    const model: DesignModel = {
      types: [
        type({
          id: 'i',
          name: 'Thing',
          kind: 'interface',
          methods: [m('a', 'one'), m('b', 'two')],
        }),
      ],
    };
    expect(findingsFor(model, 'single-responsibility')).toEqual([]);
  });
});

describe('dependency inversion is about what the field points at', () => {
  const concrete: DesignModel = {
    types: [
      type({ id: 'db', name: 'PostgresOrders', methods: [m('save', 'persistence')] }),
      type({
        id: 'svc',
        name: 'OrderService',
        methods: [m('place', 'orders')],
        fields: [{ name: 'store', type: 'db' }],
      }),
    ],
  };

  it('names the concrete class, and why it matters', () => {
    const [f] = findingsFor(concrete, 'dependency-inversion');
    expect(f?.observed).toContain('PostgresOrders');
    expect(f?.consider).toContain('test double');
  });

  it('is silent once the dependency points at an interface', () => {
    const fixed: DesignModel = {
      types: [
        { ...(concrete.types[0] as DesignType), kind: 'interface', name: 'Orders' },
        concrete.types[1] as DesignType,
      ],
    };
    expect(findingsFor(fixed, 'dependency-inversion')).toEqual([]);
  });

  it('counts concrete dependencies in the metrics', () => {
    const svc = review(concrete).metrics.find((x) => x.typeId === 'svc');
    expect(svc?.dependsOnConcrete).toBe(1);
  });
});

describe('Liskov is detected from an unsupported method, not from a name', () => {
  it('reports a subtype that cannot honour what it inherits', () => {
    const model: DesignModel = {
      types: [
        type({ id: 'bird', name: 'Bird', methods: [m('fly', 'movement')] }),
        type({
          id: 'pen',
          name: 'Penguin',
          parents: ['bird'],
          methods: [m('fly', 'movement', { unsupported: true })],
        }),
      ],
    };
    const [f] = findingsFor(model, 'liskov');
    expect(f?.typeId).toBe('pen');
    expect(f?.observed).toContain('declares fly unsupported');
    expect(f?.consider).toContain('merely share some of its data');
  });

  it('says nothing when the subtype supports everything', () => {
    const model: DesignModel = {
      types: [
        type({ id: 'bird', name: 'Bird', methods: [m('move', 'movement')] }),
        type({ id: 'pen', name: 'Penguin', parents: ['bird'], methods: [m('move', 'movement')] }),
      ],
    };
    expect(findingsFor(model, 'liskov')).toEqual([]);
  });
});

describe('interface segregation is about size and partial implementors', () => {
  it('reports a wide interface and counts who cannot implement all of it', () => {
    const model: DesignModel = {
      types: [
        type({
          id: 'w',
          name: 'Worker',
          kind: 'interface',
          methods: [m('a', 'x'), m('b', 'x'), m('c', 'x'), m('d', 'x'), m('e', 'x')],
        }),
        type({
          id: 'r',
          name: 'Robot',
          parents: ['w'],
          methods: [m('a', 'x'), m('e', 'x', { unsupported: true })],
        }),
      ],
    };
    const [f] = findingsFor(model, 'interface-segregation');
    expect(f?.observed).toContain('declares 5 methods');
    expect(f?.observed).toContain('1 implementor(s) leave some unsupported');
  });

  it('leaves a small interface alone', () => {
    const model: DesignModel = {
      types: [
        type({ id: 'w', name: 'Saveable', kind: 'interface', methods: [m('save', 'persistence')] }),
      ],
    };
    expect(findingsFor(model, 'interface-segregation')).toEqual([]);
  });
});

describe('cycles are a fact, not an opinion', () => {
  it('finds a two-type cycle and reports it once', () => {
    const model: DesignModel = {
      types: [
        type({ id: 'a', name: 'A', fields: [{ name: 'b', type: 'b' }] }),
        type({ id: 'b', name: 'B', fields: [{ name: 'a', type: 'a' }] }),
      ],
    };
    expect(findCycles(model)).toHaveLength(1);
    const [f] = findingsFor(model, 'structure');
    expect(f?.observed).toContain('dependency cycle');
    expect(f?.consider).toContain('Which direction');
  });

  it('finds a three-type cycle', () => {
    const model: DesignModel = {
      types: [
        type({ id: 'a', name: 'A', fields: [{ name: 'b', type: 'b' }] }),
        type({ id: 'b', name: 'B', fields: [{ name: 'c', type: 'c' }] }),
        type({ id: 'c', name: 'C', fields: [{ name: 'a', type: 'a' }] }),
      ],
    };
    expect(findCycles(model)).toHaveLength(1);
    expect(findCycles(model)[0]).toHaveLength(3);
  });

  it('finds none in an acyclic design', () => {
    const model: DesignModel = {
      types: [
        type({ id: 'a', name: 'A', fields: [{ name: 'b', type: 'b' }] }),
        type({ id: 'b', name: 'B' }),
      ],
    };
    expect(findCycles(model)).toEqual([]);
  });
});

describe('the code is generated from the diagram, so they cannot disagree', () => {
  it('renders types, parents, fields and visibility', () => {
    const model: DesignModel = {
      types: [
        type({ id: 'i', name: 'Store', kind: 'interface', methods: [m('save', 'persistence')] }),
        type({
          id: 'svc',
          name: 'Service',
          parents: ['i'],
          fields: [{ name: 'store', type: 'i' }],
          methods: [
            m('run', 'work'),
            { name: 'helper', concern: 'work', visibility: 'private' as const },
          ],
        }),
      ],
    };
    const code = toCode(model);
    expect(code).toContain('interface Store {');
    expect(code).toContain('class Service extends Store {');
    expect(code).toContain('  store: Store');
    expect(code).toContain('  + run()');
    expect(code).toContain('  - helper()');
  });

  it('marks a method the model says is unsupported', () => {
    const model: DesignModel = {
      types: [type({ id: 'p', name: 'Penguin', methods: [m('fly', 'm', { unsupported: true })] })],
    };
    expect(toCode(model)).toContain('// unsupported by this type');
  });
});
