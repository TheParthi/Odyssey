import { ALGORITHMS, ALGORITHM_FOR_PROBLEM } from '@odyssey/engine-dsa/algo';
import { describe, expect, it } from 'vitest';
// The browser spec, read as text: the claim "verified in a browser" must point at a real test.
import bankSpec from '../../../../../../e2e/dsa-bank.spec.ts?raw';
import { CATALOGUE } from '../../../content/dsa-bank/catalogue.generated.js';
import { BROWSER_VERIFIED, statusOf } from './status.js';

const byId = new Map(CATALOGUE.map((e) => [e.id, e]));

describe('problem status (brief §9)', () => {
  // An algorithm is driven by the spec either in its own `problem: <id>` block or as a row of the
  // DRIVEN table, which is checked against the registry's catalogue mapping too.
  const ownBlocks = [...bankSpec.matchAll(/test\.describe\('problem: ([a-z0-9-]+)'/g)].map((m) => m[1] ?? '');
  const tableRows = [...bankSpec.matchAll(/\['(t\d{4}|a\d{3})', '([a-z0-9-]+)'\]/g)].map((m) => [m[1] ?? '', m[2] ?? ''] as const);

  it('the spec drives exactly the algorithms the interface calls browser-verified', () => {
    expect(new Set([...ownBlocks, ...tableRows.map(([, a]) => a)])).toEqual(new Set(BROWSER_VERIFIED));
  });

  it('each row of the spec’s table opens the problem that algorithm implements', () => {
    expect(tableRows.length).toBeGreaterThan(0);
    for (const [catalogueId, algorithmId] of tableRows) {
      expect(ALGORITHM_FOR_PROBLEM.get(catalogueId), catalogueId).toBe(algorithmId);
    }
  });

  it('every algorithm maps to catalogue records that exist', () => {
    for (const [catalogueId, algorithmId] of ALGORITHM_FOR_PROBLEM) {
      expect(byId.has(catalogueId), catalogueId).toBe(true);
      expect(ALGORITHMS.some((a) => a.id === algorithmId), algorithmId).toBe(true);
    }
  });

  it('nothing is ever marked source-verified or released', () => {
    for (const e of CATALOGUE) {
      const s = statusOf(e);
      expect(s.find((x) => x.id === 'source-verified')?.holds).toBe(false);
      expect(s.find((x) => x.id === 'released')?.holds).toBe(false);
    }
  });

  it('a catalogued-only problem claims nothing past "Catalogued"', () => {
    const plain = CATALOGUE.find((e) => !ALGORITHM_FOR_PROBLEM.has(e.id));
    expect(plain).toBeDefined();
    if (plain === undefined) return;
    const holding = statusOf(plain).filter((s) => s.holds).map((s) => s.id);
    expect(holding).toEqual(['catalogued']);
  });

  it('a built but not browser-tested problem does not claim browser verification', () => {
    const entry = [...ALGORITHM_FOR_PROBLEM].find(([, a]) => !BROWSER_VERIFIED.has(a));
    if (entry === undefined) return; // every built algorithm is browser-tested
    const e = byId.get(entry[0]);
    expect(e).toBeDefined();
    if (e === undefined) return;
    const s = statusOf(e);
    expect(s.find((x) => x.id === 'algorithm')?.holds).toBe(true);
    expect(s.find((x) => x.id === 'visualization-verified')?.holds).toBe(false);
    expect(s.find((x) => x.id === 'playground-verified')?.holds).toBe(false);
  });

  it('the states come in the order the brief lists them', () => {
    const first = CATALOGUE[0];
    expect(first).toBeDefined();
    if (first === undefined) return;
    expect(statusOf(first).map((s) => s.id)).toEqual([
      'catalogued',
      'source-verified',
      'statement',
      'explanation',
      'algorithm',
      'tests',
      'trace',
      'visualization-verified',
      'playground-verified',
      'review-pending',
      'released',
    ]);
  });
});
