// Regenerates `apps/web/src/content/sql-bank/catalogue.generated.ts` from the transcribed
// checklist in `apps/web/src/content/sql-bank/source/`.
//
//   node scripts/sql-bank/build-catalogue.mjs          write the file
//   node scripts/sql-bank/build-catalogue.mjs --check  exit 1 if the file is stale
//
// The parsing lives in `catalogue-source.ts`, which Node runs directly (type stripping) and
// which `catalogue.test.ts` runs again under Vitest, so a hand edit to the generated file
// cannot pass `npm run check`.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseChecklist, renderGenerated } from '../../apps/web/src/content/sql-bank/catalogue-source.ts';

const dir = new URL('../../apps/web/src/content/sql-bank/', import.meta.url);
const parsed = parseChecklist(readFileSync(new URL('source/combined-sql-checklist.transcribed.txt', dir), 'utf8'));
if (parsed.unparsed.length > 0) {
  console.error('FAIL unparsed lines:\n' + parsed.unparsed.join('\n'));
  process.exit(1);
}
const text = renderGenerated(parsed.entries);
const target = fileURLToPath(new URL('catalogue.generated.ts', dir));
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8') !== text) {
    console.error('FAIL catalogue.generated.ts is stale — run node scripts/sql-bank/build-catalogue.mjs');
    process.exit(1);
  }
  console.log('catalogue.generated.ts is current');
} else {
  writeFileSync(target, text);
  console.log(`wrote ${target} (${String(parsed.entries.length)} entries)`);
}
