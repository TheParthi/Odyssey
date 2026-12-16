/**
 * Every LLD problem in every language: JavaScript, Java, C++ and Python each have a reference and
 * a planted bug for all 47 problems. This test fails, naming what is missing, until they do.
 * (Whether each one passes its scenarios is proven by the conformance and integration tests.)
 */

import { describe, expect, it } from 'vitest';
import { LLD_BANK } from './index.js';

const js = import.meta.glob<string>('./js/l*.js', { query: '?raw', import: 'default', eager: true });
const java = import.meta.glob<string>('./java/*/{ref,bad}/*.java', { query: '?raw', import: 'default', eager: true });
const cpp = import.meta.glob<string>('./cpp/*/{ref,bad}/*.cpp', { query: '?raw', import: 'default', eager: true });
const py = import.meta.glob<string>('./python/*/{ref,bad}/*.py', { query: '?raw', import: 'default', eager: true });

const has = (files: Record<string, string>, nn: string, kind: 'ref' | 'bad'): boolean => Object.keys(files).some((p) => p.includes(`/l${nn}-`) && p.includes(`/${kind}/`));

describe('language coverage of the 47 LLD problems', () => {
  it('has 47 problems', () => expect(LLD_BANK.length).toBe(47));
  it('every problem has a reference and a planted bug in JavaScript, Java, C++ and Python', () => {
    const missing: string[] = [];
    for (const p of LLD_BANK) {
      const nn = p.id.slice(4);
      if (!Object.keys(js).some((k) => k.startsWith(`./js/l${nn}-`) && !k.endsWith('.bad.js'))) missing.push(`${p.id} JavaScript reference`);
      if (!Object.keys(js).some((k) => k.startsWith(`./js/l${nn}-`) && k.endsWith('.bad.js'))) missing.push(`${p.id} JavaScript planted bug`);
      for (const [name, files] of [['Java', java], ['C++', cpp], ['Python', py]] as const) {
        if (!has(files, nn, 'ref')) missing.push(`${p.id} ${name} reference`);
        if (!has(files, nn, 'bad')) missing.push(`${p.id} ${name} planted bug`);
      }
    }
    expect(missing).toEqual([]);
  });
});
