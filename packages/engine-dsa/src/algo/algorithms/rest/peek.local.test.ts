// Builder C's local viewer: PEEK=<id> [EX=<example>] [AP=<approach>] npx vitest run <this file> --silent=false prints a trace. Without PEEK it does nothing.
import { it } from 'vitest';
import { traceAlgorithm, traceApproach } from '../../run.js';
import type { AlgorithmDef } from '../../types.js';
import { REST } from './all.js';

const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
const ID = env['PEEK'] ?? '';
it('peek', () => {
  const def = REST.find((d) => d.id === ID) as unknown as AlgorithmDef<unknown, unknown> | undefined;
  if (!def) return;
  const ex = def.examples[Number(env['EX'] ?? 0)];
  if (!ex) return;
  const r = env['AP'] ? traceApproach(def, Number(env['AP']), ex.raw) : traceAlgorithm(def, ex.raw);
  if (!r.ok) { console.log(r.errors); return; }
  for (const s of r.trace.steps) console.log(`${s.index} L${s.line} [${s.op}] ${s.explain}`);
});

it('short notes', () => {
  if (env['SHORT'] === undefined) return;
  for (const d of REST as unknown as ReadonlyArray<AlgorithmDef<unknown, unknown>>) {
    const sets = [['main', d.notes, d.listing] as const, ...(d.approaches ?? []).map((a) => [a.key, a.notes, a.listing] as const)];
    for (const [k, notes, listing] of sets) {
      const text = listing.split('\n');
      for (const n of notes) for (const p of ['what', 'why', 'how', 'choice', 'when'] as const) if (n[p].length <= 15) console.log(`SHORT ${d.id} ${k} L${String(n.line)} ${p}: "${n[p]}" | ${text[n.line - 1]?.trim() ?? ''}`);
    }
  }
});
