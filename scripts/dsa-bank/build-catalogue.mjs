// Regenerates `apps/web/src/content/dsa-bank/catalogue.generated.ts` from the two extracted
// checklists in `apps/web/src/content/dsa-bank/source/`, plus the rows the TakeUForward site check
// added (`x001`–`x073` in `sources/dsa-sources.jsonl`) and the rows moved from the SQL checklist.
//
//   node scripts/dsa-bank/build-catalogue.mjs          write the file
//   node scripts/dsa-bank/build-catalogue.mjs --check  exit 1 if the file is stale
//
// The parsing and merging live in `catalogue-source.ts`, which Node runs directly (type
// stripping, Node >= 22.18) and which `catalogue.test.ts` runs again under Vitest. The test
// fails if the committed file differs from what this script would write, so a hand edit to
// the generated file cannot pass `npm run check`.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildCatalogue, parseA2z, parseTuf, renderGenerated, withSqlChecklistMoves, withTufCheckRows } from '../../apps/web/src/content/dsa-bank/catalogue-source.ts';

const dir = new URL('../../apps/web/src/content/dsa-bank/', import.meta.url);
const read = (f) => readFileSync(new URL(`source/${f}`, dir), 'utf8');
const tuf = parseTuf(read('tuf.raw.txt'));
const a2z = parseA2z(read('a2z.raw.txt'));
const sources = readFileSync(new URL('sources/dsa-sources.jsonl', dir), 'utf8');
const text = renderGenerated(withSqlChecklistMoves(withTufCheckRows(buildCatalogue(tuf, a2z), sources)));
const target = fileURLToPath(new URL('catalogue.generated.ts', dir));

if (process.argv.includes('--check')) {
  const current = readFileSync(target, 'utf8');
  if (current !== text) {
    console.error('FAIL catalogue.generated.ts is stale — run node scripts/dsa-bank/build-catalogue.mjs');
    process.exit(1);
  }
  console.log('catalogue.generated.ts is current');
} else {
  writeFileSync(target, text);
  console.log(`wrote ${target}`);
}
