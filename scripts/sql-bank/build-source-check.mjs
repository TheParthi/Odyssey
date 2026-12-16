// Regenerates `apps/web/src/content/sql-bank/source-check.generated.ts` — the checklist's source
// references cross-checked against the committed LeetCode index extract.
//
//   node scripts/sql-bank/build-source-check.mjs                    write the generated file
//   node scripts/sql-bank/build-source-check.mjs --check            exit 1 if it is stale
//   node scripts/sql-bank/build-source-check.mjs --from <data.csv>  rebuild the extract first, from
//                                                                   a fresh download of the index
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SQL_CATALOGUE } from '../../apps/web/src/content/sql-bank/catalogue.generated.ts';
import { crossCheck, extractFor, parseIndex, renderExtract, renderGenerated } from '../../apps/web/src/content/sql-bank/source-check.ts';

const dir = new URL('../../apps/web/src/content/sql-bank/', import.meta.url);
const extractPath = fileURLToPath(new URL('source/leetcode-index.extract.csv', dir));
const from = process.argv.indexOf('--from');
if (from >= 0) {
  const full = parseIndex(readFileSync(process.argv[from + 1], 'utf8'));
  writeFileSync(extractPath, renderExtract(extractFor(SQL_CATALOGUE, full)));
  console.log(`wrote ${extractPath}`);
}
const text = renderGenerated(crossCheck(SQL_CATALOGUE, parseIndex(readFileSync(extractPath, 'utf8'))));
const target = fileURLToPath(new URL('source-check.generated.ts', dir));
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8') !== text) {
    console.error('FAIL source-check.generated.ts is stale — run node scripts/sql-bank/build-source-check.mjs');
    process.exit(1);
  }
  console.log('source-check.generated.ts is current');
} else {
  writeFileSync(target, text);
  console.log(`wrote ${target}`);
}
