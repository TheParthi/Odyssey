import { readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import type { Plugin } from 'vite';
import { MANIFEST_SUFFIX, MAX_FILE_BYTES, SPLIT_FILES, splitBytes } from '../src/ide/runners/cpp/toolchainParts.ts';

/**
 * Makes a production build fit a static host with a per-file limit (Cloudflare Pages: 25 MiB),
 * and writes the host's header rules. Runs after every `vite build`, including the one the browser
 * suite serves, so the tests exercise exactly what is shipped.
 *
 *  1. Splits the C++ toolchain's two large files into parts with a manifest (format and reasons in
 *     src/ide/runners/cpp/toolchainParts.ts) and removes the originals.
 *  2. Fails the build if any file left (source maps aside, which are never deployed) is 24 MiB or more, or if a file to be split is missing
 *     (a renamed upstream file must not silently ship unsplit).
 *  3. Writes `_headers` (Cloudflare Pages' header file) from deploy/headers.json, the same headers
 *     `vite preview` sends, plus cache rules.
 */

const MiB = 1024 * 1024;

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .map((n) => join(dir, n))
    .filter((p) => statSync(p).isFile());
}

/** Cloudflare Pages `_headers`: security headers on everything, long caching only where names carry a content hash. */
export function headersFile(headers: Readonly<Record<string, string>>): string {
  const block = (path: string, lines: Record<string, string>) => [path, ...Object.entries(lines).map(([k, v]) => `  ${k}: ${v}`)].join('\n');
  for (const [k, v] of Object.entries(headers)) if (`  ${k}: ${v}`.length > 2000) throw new Error(`_headers: the ${k} line is over Cloudflare's 2,000-character limit`);
  return [
    '# Written by apps/web/build/hostAssets.ts from deploy/headers.json. Do not edit by hand.',
    block('/*', headers),
    // Vite puts a content hash in every file name under /assets/, including the toolchain parts.
    block('/assets/*', { 'Cache-Control': 'public, max-age=31536000, immutable' }),
    // Fixed names: always ask whether they changed (Cloudflare's default, stated so it is not assumed).
    block('/', { 'Cache-Control': 'no-cache' }),
    block('/index.html', { 'Cache-Control': 'no-cache' }),
    block('/toolchains/*', { 'Cache-Control': 'public, max-age=0, must-revalidate' }),
    block('/sim-refs/*', { 'Cache-Control': 'public, max-age=0, must-revalidate' }),
    '',
  ].join('\n\n');
}

export async function prepareForHost(outDir: string, headers: Readonly<Record<string, string>>): Promise<{ split: string[]; largest: { file: string; bytes: number } }> {
  const split: string[] = [];
  const found = new Set<RegExp>();
  for (const path of filesUnder(outDir)) {
    const name = path.split(sep).pop() ?? '';
    const rule = SPLIT_FILES.find((r) => r.test(name));
    if (rule === undefined) continue;
    found.add(rule);
    const bytes = new Uint8Array(readFileSync(path));
    const { manifest, parts } = await splitBytes(name, bytes);
    for (const p of parts) writeFileSync(join(path, '..', p.name), p.bytes);
    writeFileSync(`${path}${MANIFEST_SUFFIX}`, JSON.stringify(manifest, null, 2));
    unlinkSync(path);
    split.push(`${relative(outDir, path)} (${String(bytes.length)} bytes → ${String(parts.length)} parts)`);
  }
  const missing = SPLIT_FILES.filter((r) => !found.has(r));
  if (missing.length > 0) throw new Error(`hostAssets: no file matches ${missing.map(String).join(', ')}; the C++ toolchain would not load from its parts`);

  let largest = { file: '', bytes: 0 };
  const over: string[] = [];
  for (const path of filesUnder(outDir)) {
    // Source maps are never deployed: `npm run build:live` makes none and refuses to finish if it finds one.
    if (path.endsWith('.map')) continue;
    const bytes = statSync(path).size;
    if (bytes > largest.bytes) largest = { file: relative(outDir, path), bytes };
    if (bytes >= MAX_FILE_BYTES) over.push(`${relative(outDir, path)} (${(bytes / MiB).toFixed(2)} MiB)`);
  }
  if (over.length > 0) throw new Error(`hostAssets: files at or over ${String(MAX_FILE_BYTES / MiB)} MiB cannot go to the host: ${over.join(', ')}`);

  writeFileSync(join(outDir, '_headers'), headersFile(headers));
  return { split, largest };
}

export function hostAssets(headers: Readonly<Record<string, string>>): Plugin {
  let outDir = '';
  return {
    name: 'odyssey-host-assets',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const { split, largest } = await prepareForHost(outDir, headers);
      this.info?.(`split ${split.join('; ')}; largest file ${largest.file} ${(largest.bytes / MiB).toFixed(2)} MiB`);
    },
  };
}
