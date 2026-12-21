/**
 * The C++ toolchain's two biggest files, served in parts (Phase 6, Stage 6).
 *
 * Cloudflare Pages refuses any file over 25 MiB, and two of @yowasp/clang's files are larger:
 * `llvm.core.wasm` (74,467,624 bytes) and `llvm-resources.tar` (29,634,560 bytes). A production build
 * cuts each into parts (`apps/web/build/hostAssets.ts`) and writes a small manifest beside it:
 *
 *   assets/llvm.core-<hash>.wasm.parts.json   { version, file, size, sha256, parts: [{ name, size, sha256 }] }
 *   assets/llvm.core-<hash>.part0.wasm, .part1.wasm, …
 *
 * The C++ worker's `toolchainFetch` reads the manifest, fetches the parts in order, checks each
 * part's length and SHA-256, and hands the compiler ONE response whose body is the parts end to
 * end, typed as the original. To @yowasp/clang it is the same file it always fetched: it still
 * compiles `llvm.core.wasm` with `WebAssembly.compileStreaming` and reads the tar whole.
 *
 * Both sides use this module, so the build and the browser cannot disagree about the format.
 * Only Web Crypto is used, which Node and every supported browser have.
 */

/** Cloudflare Pages' limit for one file. */
export const HOST_FILE_LIMIT = 25 * 1024 * 1024;
/** Every file a build leaves must be under this, a 1 MiB margin below the host's limit. */
export const MAX_FILE_BYTES = 24 * 1024 * 1024;
/** Size of each part. */
export const PART_BYTES = 20 * 1024 * 1024;
export const MANIFEST_SUFFIX = '.parts.json';

/** The files served in parts, by their built (hashed) names. Always split, whatever their size, so the browser can rely on it. */
export const SPLIT_FILES: ReadonlyArray<RegExp> = [/^llvm\.core-[A-Za-z0-9_-]+\.wasm$/, /^llvm-resources-[A-Za-z0-9_-]+\.tar$/];

export interface PartEntry {
  readonly name: string;
  readonly size: number;
  readonly sha256: string;
}

export interface PartsManifest {
  readonly version: 1;
  /** The original file name, e.g. "llvm.core-Ut625A44.wasm". */
  readonly file: string;
  readonly size: number;
  /** SHA-256 of the whole file, hex. Checked by the build when it writes the parts. */
  readonly sha256: string;
  readonly parts: ReadonlyArray<PartEntry>;
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** "llvm.core-X.wasm", 1 → "llvm.core-X.part1.wasm". The extension is kept so the host serves the right type. */
export function partName(file: string, index: number): string {
  const dot = file.lastIndexOf('.');
  return `${file.slice(0, dot)}.part${String(index)}${file.slice(dot)}`;
}

export async function splitBytes(file: string, bytes: Uint8Array, partBytes = PART_BYTES): Promise<{ manifest: PartsManifest; parts: Array<{ name: string; bytes: Uint8Array }> }> {
  const parts: Array<{ name: string; bytes: Uint8Array }> = [];
  for (let at = 0, i = 0; at < bytes.length || i === 0; at += partBytes, i++) parts.push({ name: partName(file, i), bytes: bytes.subarray(at, Math.min(at + partBytes, bytes.length)) });
  const entries: PartEntry[] = [];
  for (const p of parts) entries.push({ name: p.name, size: p.bytes.length, sha256: await sha256Hex(p.bytes) });
  return { manifest: { version: 1, file, size: bytes.length, sha256: await sha256Hex(bytes), parts: entries }, parts };
}

const HEX64 = /^[0-9a-f]{64}$/;

/** Checks a manifest read from the network. Throws with a plain reason; never returns one it would not trust. */
export function parseManifest(text: string, file: string): PartsManifest {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    // A host that answers unknown paths with the page itself (a single-page-app fallback) lands here.
    throw new Error(`The parts list for ${file} is not there (the server sent something that is not one).`);
  }
  const m = raw as Partial<PartsManifest> | null;
  const bad = (why: string): never => {
    throw new Error(`The parts list for ${file} is not usable: ${why}.`);
  };
  if (m === null || typeof m !== 'object' || m.version !== 1) return bad('unknown format');
  if (m.file !== file) return bad(`it describes ${String(m.file)}`);
  if (typeof m.size !== 'number' || !Number.isSafeInteger(m.size) || m.size < 0) return bad('no size');
  if (typeof m.sha256 !== 'string' || !HEX64.test(m.sha256)) return bad('no checksum');
  if (!Array.isArray(m.parts) || m.parts.length === 0) return bad('no parts');
  let total = 0;
  m.parts.forEach((p: Partial<PartEntry>, i) => {
    if (p.name !== partName(file, i)) bad(`part ${String(i)} is misnamed`);
    if (typeof p.size !== 'number' || !Number.isSafeInteger(p.size) || p.size < 0 || p.size > HOST_FILE_LIMIT) bad(`part ${String(i)} has a bad size`);
    if (typeof p.sha256 !== 'string' || !HEX64.test(p.sha256)) bad(`part ${String(i)} has no checksum`);
    total += p.size ?? 0;
  });
  if (total !== m.size) bad('the parts do not add up to the file');
  return m as PartsManifest;
}

const TYPE: Readonly<Record<string, string>> = { '.wasm': 'application/wasm', '.tar': 'application/x-tar' };

/**
 * Fetches `url`'s parts and returns one response with the whole file as its body. Each part is
 * checked (length and SHA-256) before any of its bytes are passed on; a part that fails stops the
 * body with an error, so the compiler never sees, and Cache Storage never keeps, a damaged file.
 */
export async function fetchJoined(url: string, realFetch: typeof fetch): Promise<Response> {
  const file = decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '');
  const listed = await realFetch(`${url}${MANIFEST_SUFFIX}`);
  if (!listed.ok) throw new Error(`Could not download the parts list for ${file}: HTTP ${String(listed.status)}.`);
  const manifest = parseManifest(await listed.text(), file);
  let next = 0;
  const body = new ReadableStream<Uint8Array>({
    async pull(ctrl) {
      const part = manifest.parts[next];
      if (part === undefined) {
        ctrl.close();
        return;
      }
      next++;
      const res = await realFetch(new URL(part.name, url).href);
      if (!res.ok) throw new Error(`Could not download ${part.name}: HTTP ${String(res.status)}.`);
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.length !== part.size) throw new Error(`${part.name} is ${String(bytes.length)} bytes, not ${String(part.size)}.`);
      if ((await sha256Hex(bytes)) !== part.sha256) throw new Error(`${part.name} does not match its checksum.`);
      ctrl.enqueue(bytes);
    },
  });
  const ext = file.slice(file.lastIndexOf('.'));
  return new Response(body, { status: 200, headers: { 'content-type': TYPE[ext] ?? 'application/octet-stream', 'content-length': String(manifest.size) } });
}
