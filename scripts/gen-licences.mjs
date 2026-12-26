// Writes apps/web/public/licences.txt: the licence of every piece of other people's software that
// the site can send to a visitor. Those licences ask for their text to travel with the software.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (...p) => readFileSync(join(root, ...p), 'utf8').replace(/\r\n/g, '\n').trim();
const packages = JSON.parse(read('package-lock.json')).packages;
// The package carries no text of its own: the standard text of the licence it names is used.
const standard = { 'Apache-2.0': 'Apache-2.0.txt', 'MPL-2.0': 'MPL-2.0.txt' };
const byHand = {
  '@yowasp/clang': `Licence stated by the package: ISC. It contains Clang and LLVM, which are under the Apache License 2.0 with LLVM Exceptions (https://llvm.org/LICENSE.txt); the Apache text is under "Apache-2.0" at the end of this file.\nSource: https://github.com/YoWASP/clang`,
};

/** Everything the site itself needs, following the lockfile. The server (apps/api) is not sent to visitors. */
const sent = new Set();
const follow = (path) => {
  const p = packages[path]?.link ? packages[packages[path].resolved] : packages[path];
  for (const name of Object.keys({ ...p?.dependencies, ...p?.optionalDependencies, ...p?.peerDependencies })) {
    let at = packages[path]?.link ? packages[path].resolved : path;
    while (packages[`${at === '' ? '' : `${at}/`}node_modules/${name}`] === undefined && at !== '') at = at.includes('/node_modules/') ? at.slice(0, at.lastIndexOf('/node_modules/')) : '';
    const found = `${at === '' ? '' : `${at}/`}node_modules/${name}`;
    if (packages[found] === undefined || sent.has(found)) continue;
    sent.add(found);
    follow(found);
  }
};
for (const own of Object.keys(packages)) if (!own.includes('node_modules/') && own !== 'apps/api') follow(own);

const texts = new Map();
const add = (text, name) => texts.set(text, [...(texts.get(text) ?? []), name]);
const missing = [];
const used = new Set(['Apache-2.0']);
for (const [path, p] of Object.entries(packages)) {
  // Installed, not only for building, and not one of Odyssey's own.
  if (!path.includes('node_modules/') || p.dev || p.link || !sent.has(path) || !existsSync(join(root, path))) continue;
  const name = path.replace(/^.*node_modules\//, '');
  const label = `${name} ${p.version}`;
  const files = readdirSync(join(root, path), { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && !f.parentPath.slice(join(root, path).length).includes('node_modules') && /(^|[\\/])licen[cs]es?$/i.test(`/${f.parentPath}`) || (f.isFile() && f.parentPath === join(root, path) && /^(licen[cs]e|copying|notice)/i.test(f.name)))
    .map((f) => join(f.parentPath, f.name).slice(join(root, path).length + 1))
    .sort();
  if (files.length > 0) add(files.map((f) => read(path, f)).join('\n\n'), label);
  else if (byHand[name]) add(byHand[name], label);
  else if (standard[p.license]) {
    used.add(p.license);
    add(`Licence: ${p.license}. The text is at the end of this file.${name === 'pyodide' ? '\nSource: https://github.com/pyodide/pyodide' : ''}`, label);
  } else missing.push(`${label} (${p.license})`);
}
if (missing.length > 0) {
  console.error(`gen-licences: no licence text for ${missing.join(', ')}`);
  process.exit(1);
}
const fonts = 'apps/web/src/app/fonts';
for (const f of readdirSync(join(root, fonts)).filter((f) => /LICEN[CS]E/i.test(f))) add(read(fonts, f), `${f.replace(/-LICEN[CS]E.*$/i, '')} (font)`);
add(
  'The Java compiler that runs in the browser. Its authors state the Apache License 2.0, and that it uses OpenJDK components under the GNU General Public License, version 2, with the Classpath Exception. Both texts are at the end of this file.\nThe files are unchanged from https://teavm.org/playground/4/\nSource: https://github.com/konsoletyper/teavm-javac, https://github.com/konsoletyper/teavm and https://github.com/openjdk/jdk',
  'TeaVM javac',
);

add(read('licences', 'Lobe-Icons-MIT.txt'), 'Lobe Icons (some company logos)');
add(read('licences', 'theSVG-MIT.txt'), 'theSVG (some company logos)');

const line = '='.repeat(78);
const out = [
  'Odyssey is (c) 2026 Parthiban Gunasekaran, all rights reserved. It is sent to you together with\nthe software below, which belongs to other people. Each keeps its own licence, printed here.',
  ...[...texts].map(([text, names]) => `${names.join('\n')}\n${'-'.repeat(78)}\n${text}`),
  ...[...used].sort().map((n) => `${n}: the full text\n${'-'.repeat(78)}\n${read('licences', standard[n])}`),
  `GPL-2.0 with the Classpath Exception: the full text\n${'-'.repeat(78)}\n${read('licences', 'GPL-2.0-with-Classpath-Exception.txt')}`,
].join(`\n\n${line}\n`);
writeFileSync(join(root, 'apps/web/public/licences.txt'), `${out}\n`);
console.log(`gen-licences: ${texts.size} entries, ${(out.length / 1024).toFixed(0)} KB`);
