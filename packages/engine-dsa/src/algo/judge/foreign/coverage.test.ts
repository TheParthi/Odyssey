import { expect, it } from 'vitest';
import { ALGORITHMS } from '../../registry.js';
import type { AlgorithmDef } from '../../types.js';
import { foreignSupport } from './judge-foreign.js';

/**
 * Per-language coverage (owner's target: every problem in Java, C++ and Python, 0 JS-only).
 * A ratchet: the problems still lacking a language are listed here by name. A problem that
 * gains support must be taken off the list (the test fails if the list is stale), and no new
 * problem may join it. The list only shrinks, to empty.
 */
const NO_CPP_JAVA_YET: string[] = [];

/** Python takes plain JSON where C++/Java have no type; these still lack Python too. */
const NO_PYTHON_YET: string[] = [];

it('every language covers every problem but the listed ones, and the lists are exact', () => {
  const lacking = (lang: 'cpp' | 'java' | 'python'): string[] =>
    ALGORITHMS.filter((a) => {
      const s = foreignSupport(a as unknown as AlgorithmDef<unknown, unknown>);
      return !s.ok || !s.languages.includes(lang);
    }).map((a) => a.id).sort();
  const n = ALGORITHMS.length;
  const cpp = lacking('cpp');
  const java = lacking('java');
  const python = lacking('python');
  console.log(`Java ${String(n - java.length)}/${String(n)}, C++ ${String(n - cpp.length)}/${String(n)}, Python ${String(n - python.length)}/${String(n)}; Python lacks: ${python.join(', ')}`);
  expect(cpp).toEqual([...NO_CPP_JAVA_YET].sort());
  expect(java).toEqual([...NO_CPP_JAVA_YET].sort());
  expect(python).toEqual([...NO_PYTHON_YET].sort());
}, 120_000);

/** Reference solutions: counted only where a real-judge pass is recorded for the file's exact content. */
it('reference solutions in Java, C++ and Python: verified counts', async () => {
  // Node built-ins, typed loosely: this package's tsconfig has no Node types.
  const nodeMod = (m: string): Promise<any> => import(/* @vite-ignore */ `node:${m}`); // eslint-disable-line @typescript-eslint/no-explicit-any
  const { createHash } = (await nodeMod('crypto')) as { createHash: (a: string) => { update: (s: string) => { digest: (e: string) => string } } };
  const { existsSync, readFileSync, readdirSync } = (await nodeMod('fs')) as { existsSync: (p: URL) => boolean; readFileSync: (p: URL, e: string) => string; readdirSync: (p: URL) => string[] };
  const root = new URL('../../../../refs/', import.meta.url);
  const verified = new Map<string, string>();
  const vdir = new URL('verified/', root);
  if (existsSync(vdir)) for (const f of readdirSync(vdir)) if (f.endsWith('.json')) for (const [k, v] of Object.entries(JSON.parse(readFileSync(new URL(f, vdir), 'utf8')) as Record<string, string>)) verified.set(k, v);
  const ext = { java: 'java', cpp: 'cpp', python: 'py' } as const;
  const ok = (lang: keyof typeof ext, ap: string, id: string): boolean => {
    const file = new URL(`${lang}/${ap}/${id}.${ext[lang]}`, root);
    if (!existsSync(file)) return false;
    return verified.get(`${lang}/${ap}/${id}`) === createHash('sha256').update(readFileSync(file, 'utf8')).digest('hex');
  };
  let optimal3 = 0;
  let all3 = 0;
  for (const a of ALGORITHMS) {
    const langs = ['java', 'cpp', 'python'] as const;
    const aps = ['optimal', ...((a as unknown as AlgorithmDef<unknown, unknown>).approaches ?? []).map((x) => x.key)];
    if (langs.every((l) => ok(l, 'optimal', a.id))) optimal3++;
    if (langs.every((l) => aps.every((ap) => ok(l, ap, a.id)))) all3++;
  }
  console.log(`references: optimal in all 3 languages ${String(optimal3)}/${String(ALGORITHMS.length)}; every approach in all 3 ${String(all3)}/${String(ALGORITHMS.length)}`);
  // Ratchet floors: raise as batches land; never lower.
  expect(optimal3).toBeGreaterThanOrEqual(1511); // every problem, all three languages (2026-12-09)
  expect(all3).toBeGreaterThanOrEqual(335);
}, 120_000);
