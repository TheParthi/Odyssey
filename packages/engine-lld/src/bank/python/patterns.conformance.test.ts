/**
 * L-3 / L-5 proof on the Python references: the Python reader, the diagram and the pattern-shape
 * checks, run on the Python a learner could have written.
 *
 * Python has no run-time capture here, so every check works from static facts only.
 * - Every reference file is read without error.
 * - Diagram code edges point at real lines of the file the class came from.
 * - Every structural finding names a real class and a real line.
 * - Every pattern a problem's reference names, where Odyssey has a check for it, is found in
 *   that problem's Python reference ("present", with evidence lines that exist).
 * - Patterns with no check are counted, never reported as found.
 */

import { describe, expect, it } from 'vitest';
import { LLD_BANK } from '../index.js';
import { fromCode } from '../../fromCode.js';
import { readPy } from '../../python.js';
import { checkNamedPatterns } from '../../patterns.js';
import { structuralReview } from '../../smells.js';

const sources = import.meta.glob<string>('./*/ref/*.py', { query: '?raw', import: 'default', eager: true });

/** Problem id `lld-07` → the files under `./l07-*\/ref/`. */
const filesFor = (id: string): Array<{ name: string; content: string }> =>
  Object.entries(sources)
    .filter(([p]) => p.startsWith(`./l${id.slice(4)}-`))
    .map(([p, content]) => ({ name: p.slice(2), content }));

const lineCount = (files: ReadonlyArray<{ name: string; content: string }>, name: string | undefined): number => files.find((f) => f.name === name)?.content.split('\n').length ?? 0;

const tally = { problems: 0, named: 0, checked: 0, found: 0, findings: 0 };
const missedAll: string[] = [];

describe('the Python references, read statically', () => {
  for (const p of LLD_BANK) {
    const files = filesFor(p.id);
    if (files.length === 0) continue;
    tally.problems++;
    describe(p.id, () => {
      const read = readPy(files);
      const classes = read.ok ? read.classes : [];
      const fileOf = read.ok ? read.fileOf : {};

      it('reads every file', () => {
        expect(read.ok, read.ok ? '' : `${read.file ?? ''}:${String(read.line ?? 0)} ${read.message}`).toBe(true);
        expect(classes.length).toBeGreaterThan(0);
      });

      it('draws a diagram whose code edges point at real lines of the right file', () => {
        const { diagram } = fromCode(classes);
        for (const e of diagram.edges) {
          if (e.line === null) continue;
          expect(e.line).toBeGreaterThan(0);
          expect(e.line).toBeLessThanOrEqual(lineCount(files, fileOf[e.from]));
        }
        expect(diagram.nodes.length).toBe(new Set(classes.map((c) => c.name)).size);
      });

      it('the structural review runs, and every finding names a real class and line', () => {
        const r = structuralReview(classes);
        tally.findings += r.findings.length;
        for (const f of r.findings) {
          expect(classes.map((c) => c.name)).toContain(f.className);
          if (f.line !== null) expect(f.line).toBeGreaterThan(0), expect(f.line).toBeLessThanOrEqual(lineCount(files, fileOf[f.className]));
        }
      });

      it('finds every named pattern it has a check for', () => {
        const results = checkNamedPatterns(
          p.patterns.map((x) => x.name),
          classes,
          { creatorMaps: read.ok ? read.creatorMaps : [] },
        );
        const missed = results.filter((r) => r.checked && r.status === 'absent').map((r) => r.name);
        tally.named += results.length;
        tally.checked += results.filter((r) => r.checked).length;
        tally.found += results.filter((r) => r.checked && r.status === 'present').length;
        for (const m of missed) missedAll.push(`${p.id}: ${m}`);
        for (const r of results) if (r.checked) for (const e of r.evidence) expect(e.line).toBeGreaterThan(0);
        expect(missed, `${p.id}: ${missed.join(', ')} not found`).toEqual([]);
      });
    });
  }
  it('reports the tally', () => {
    console.log(
      `Python references ${String(tally.problems)}: named patterns ${String(tally.named)}, with a check ${String(tally.checked)}, found ${String(tally.found)}; structural findings ${String(tally.findings)}` +
        (missedAll.length > 0 ? `\nnot found:\n  ${missedAll.join('\n  ')}` : ''),
    );
    expect(tally.found).toBe(tally.checked);
  });
});
