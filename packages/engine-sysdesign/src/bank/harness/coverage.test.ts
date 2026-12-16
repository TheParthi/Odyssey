/**
 * Which System Design problems have a Java, C++ and Python port (a `ref/` and a planted-bug
 * `bad/` folder under bank/{java,cpp,python}/sd-NNN/). It reports the counts; whether each port
 * passes its cases is proven by compiled.integration.test.ts.
 *
 * TODO(all ports): while porting is in progress this only requires the problems listed in
 * REQUIRED_PORTS. When all 150 are ported, set REQUIRE_ALL_PORTS to true: then every problem must
 * have both folders in every language.
 */

import { describe, expect, it } from 'vitest';
import { BANK } from '../index.js';

/** Flip to true once all 150 problems are ported to Java, C++ and Python. */
const REQUIRE_ALL_PORTS = true;
/** The problems that must already be ported in every language (the worked example and the first batch). */
const REQUIRED_PORTS: ReadonlyArray<string> = Array.from({ length: 150 }, (_, i) => `sd-${String(i + 1).padStart(3, '0')}`);

const java = import.meta.glob<string>('../java/sd-*/{ref,bad}/*.java', { query: '?raw', import: 'default', eager: true });
const cpp = import.meta.glob<string>('../cpp/sd-*/{ref,bad}/*.cpp', { query: '?raw', import: 'default', eager: true });
const py = import.meta.glob<string>('../python/sd-*/{ref,bad}/*.py', { query: '?raw', import: 'default', eager: true });

const LANGS = [['Java', java], ['C++', cpp], ['Python', py]] as const;
const has = (files: Record<string, string>, id: string, kind: 'ref' | 'bad'): boolean => Object.keys(files).some((p) => p.includes(`/${id}/${kind}/`));
const ported = (files: Record<string, string>, id: string): boolean => has(files, id, 'ref') && has(files, id, 'bad');

describe('language coverage of the 150 SD implementation problems', () => {
  it('has 150 problems', () => expect(BANK.length).toBe(150));

  it('reports how many problems are ported per language', () => {
    const counts = Object.fromEntries(LANGS.map(([name, files]) => [name, BANK.filter((p) => ported(files, p.id)).length]));
    console.info(`SD ports (ref + planted bug) of ${String(BANK.length)}: ${JSON.stringify(counts)}`);
    for (const [, n] of Object.entries(counts)) expect(n).toBeGreaterThanOrEqual(REQUIRED_PORTS.length);
  });

  it('every port folder names a problem in the bank and has both ref/ and bad/', () => {
    const ids = new Set(BANK.map((p) => p.id));
    const problems: string[] = [];
    for (const [name, files] of LANGS) {
      const folders = new Set(Object.keys(files).map((k) => /\/(sd-\d{3})\//.exec(k)?.[1] ?? k));
      for (const f of folders) {
        if (!ids.has(f)) problems.push(`${name} ${f}: not a problem in the bank`);
        else if (!ported(files, f)) problems.push(`${name} ${f}: needs both ref/ and bad/`);
      }
    }
    expect(problems).toEqual([]);
  });

  it(REQUIRE_ALL_PORTS ? 'every problem is ported to Java, C++ and Python' : `the required problems (${REQUIRED_PORTS.join(', ')}) are ported to Java, C++ and Python`, () => {
    const required = REQUIRE_ALL_PORTS ? BANK.map((p) => p.id) : REQUIRED_PORTS;
    const missing: string[] = [];
    for (const id of required) for (const [name, files] of LANGS) if (!ported(files, id)) missing.push(`${id} ${name}`);
    expect(missing).toEqual([]);
  });
});
