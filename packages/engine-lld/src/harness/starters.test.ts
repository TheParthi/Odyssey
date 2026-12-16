import { describe, expect, it } from 'vitest';
import { LLD_CONTRACTS } from '../bank/js/contracts.js';
import { lldStarter, parseFields } from './starters.js';

describe('parseFields', () => {
  it('splits at top-level commas only, and keeps optional marks and notes', () => {
    expect(parseFields('')).toEqual([]);
    expect(parseFields('car: number, bike: number, truck: number (free spaces of each type)').map((f) => f.name)).toEqual(['car', 'bike', 'truck']);
    const nested = parseFields('home: { name: string, players: string[] }, away: { name: string, players: string[] }, overs: number (1 to 50)');
    expect(nested.map((f) => f.name)).toEqual(['home', 'away', 'overs']);
    expect(parseFields('id: string, email?: string').map((f) => f.optional)).toEqual([false, true]);
  });
});

describe('the Java and C++ starters, for all 47 problems', () => {
  const contracts = Object.values(LLD_CONTRACTS);
  it('covers every contract', () => expect(contracts.length).toBe(47));
  for (const c of contracts) {
    it(`${c.id}: each starter names every operation and field, and fails every operation as TODO`, () => {
      for (const lang of ['java', 'cpp', 'python'] as const) {
        const s = lldStarter(c, lang);
        expect(s.name).toBe({ java: 'Simulation.java', cpp: 'simulation.cpp', python: 'simulation.py' }[lang]);
        for (const op of c.ops) {
          expect(s.content).toContain(`"${op.op}"`);
          expect(s.content).toContain(`TODO: ${op.op}`);
          for (const f of parseFields(op.fields)) expect(s.content).toContain(`${lang === 'python' ? '#' : '//'} ${f.name}: `);
        }
        // Nothing in a starter computes an answer: it returns no output lines of its own.
        expect(s.content).not.toMatch(/out\.add\(|out\.push_back\(|out\.append\(/);
      }
    });
  }
});
