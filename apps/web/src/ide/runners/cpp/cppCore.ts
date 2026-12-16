import { ConsoleStdout, File, OpenFile, WASI } from '@bjorn3/browser_wasi_shim';
import type { CompilerMessage, RunOutcome, SourceFile } from '../types.js';
import { WAITING, readTyped } from '../typed.js';
import { BITS_STDCPP_H } from './bits-stdcpp.js';
import { parseClangDiagnostics } from './diagnostics.js';

/**
 * The C++ toolchain, with no worker and no page around it: load Clang, compile a program, run it
 * once on one stdin. Used by `cpp.worker.ts` in the browser and directly by `cpp.node.test.ts`, so
 * the tests exercise the same code the learner's browser runs.
 *
 * Clang/LLD come from @yowasp/clang (LLVM compiled to WebAssembly). The learner's program is
 * compiled to a wasm32-wasip1 executable and run with @bjorn3/browser_wasi_shim, with stdin, stdout
 * and stderr as in-memory streams. Nothing is simulated: what is printed is what the program wrote.
 */

/** The flags every program is compiled with. Kept in one place so the limits text can quote them. */
export const CXX_FLAGS: ReadonlyArray<string> = [
  '-std=c++20',
  '-O2',
  // Exceptions do not link in this toolchain (no wasm exception-handling runtime); with this flag a
  // `try`/`throw` is a compile error with Clang's own message instead of a link failure.
  '-fno-exceptions',
  '-Wall',
  '-fno-caret-diagnostics',
  // libc++'s cheap checks: an out-of-range `v[i]` on a vector/string/span stops the program with a
  // trap instead of silently reading someone else's memory.
  '-D_LIBCPP_HARDENING_MODE=_LIBCPP_HARDENING_MODE_FAST',
  // 8 MiB of stack (the wasm default is 64 KiB, which a recursive DFS exhausts quickly), placed first
  // so overflowing it traps instead of overwriting globals.
  '-Wl,-z,stack-size=8388608',
  '-Wl,--stack-first',
];

const INCLUDE_DIR = 'odyssey-include';
const OUTPUT = 'program.wasm';
/** Per stream. A runaway print loop should not take the tab's memory with it. */
export const OUTPUT_CAP_BYTES = 1 << 20;

type Tree = { [name: string]: Tree | string | Uint8Array };
type ClangCommand = (args?: string[] | null, files?: Tree, options?: Record<string, unknown>) => Promise<Tree> | Tree | undefined;
interface YowaspModule {
  readonly commands: { readonly 'clang++': ClangCommand };
  readonly Exit: new (...a: never[]) => Error & { code: number };
}

export interface DownloadStatus {
  readonly loadedBytes: number;
  readonly totalBytes: number | null;
}

let toolchain: Promise<YowaspModule> | null = null;

/**
 * Loads the compiler and its resources (the first time: about 104 MB of wasm and headers, served
 * compressed). Resolves once Clang can run. Safe to call repeatedly; the work is done once.
 */
export function loadToolchain(onDownload?: (s: DownloadStatus) => void): Promise<YowaspModule> {
  if (toolchain === null) {
    toolchain = (async () => {
      const mod = (await import('@yowasp/clang')) as unknown as YowaspModule;
      // `args === null` makes YoWASP fetch its resources and return without running anything.
      await mod.commands['clang++'](null, {}, {
        fetchProgress: (e: { totalLength: number; doneLength: number }) =>
          onDownload?.({ loadedBytes: e.doneLength, totalBytes: Number.isFinite(e.totalLength) ? e.totalLength : null }),
      });
      return mod;
    })();
    toolchain.catch(() => {
      toolchain = null;
    });
  }
  return toolchain;
}

export type CompileOutcome =
  | { readonly ok: true; readonly wasm: Uint8Array; readonly messages: CompilerMessage[]; readonly compileMs: number; readonly stderr: string }
  | { readonly ok: false; readonly messages: CompilerMessage[]; readonly compileMs: number; readonly stderr: string };

const SOURCE_EXT = /\.(cpp|cc|cxx|c\+\+)$/i;
const HEADER_EXT = /\.(h|hh|hpp|hxx|inl|ipp)$/i;
const SAFE_NAME = /^[A-Za-z0-9_][A-Za-z0-9_.+-]*$/;

/** A learner-side problem with the file list itself, phrased as a compiler message. */
function fileProblem(file: string, message: string): CompilerMessage {
  return { file, line: 0, column: 0, severity: 'error', message };
}

export async function compileCpp(files: ReadonlyArray<SourceFile>): Promise<CompileOutcome> {
  const problems: CompilerMessage[] = [];
  const tree: Tree = { [INCLUDE_DIR]: { bits: { 'stdc++.h': BITS_STDCPP_H } } };
  const sources: string[] = [];
  for (const f of files) {
    if (!SAFE_NAME.test(f.name) || f.name === INCLUDE_DIR || f.name === OUTPUT) {
      problems.push(fileProblem(f.name, `"${f.name}" is not a usable file name here: use letters, digits, '_', '-', '.' and no folders.`));
      continue;
    }
    if (!SOURCE_EXT.test(f.name) && !HEADER_EXT.test(f.name)) {
      problems.push(fileProblem(f.name, `"${f.name}" is neither a C++ source (.cpp, .cc, .cxx) nor a header (.h, .hpp).`));
      continue;
    }
    tree[f.name] = f.content;
    if (SOURCE_EXT.test(f.name)) sources.push(f.name);
  }
  if (problems.length === 0 && sources.length === 0) problems.push(fileProblem('', 'There is no .cpp file to compile.'));
  if (problems.length > 0) return { ok: false, messages: problems, compileMs: 0, stderr: '' };

  const yowasp = await loadToolchain();
  let stderr = '';
  const dec = new TextDecoder();
  const sink = (bytes: Uint8Array | null) => {
    stderr += bytes === null ? dec.decode() : dec.decode(bytes, { stream: true });
  };
  const args = [...CXX_FLAGS, '-isystem', INCLUDE_DIR, ...sources, '-o', OUTPUT];
  const t0 = performance.now();
  let out: Tree | undefined;
  let failed = false;
  try {
    out = (await yowasp.commands['clang++'](args, tree, { stdout: sink, stderr: sink, decodeASCII: false })) ?? undefined;
  } catch (err) {
    if (!(err instanceof yowasp.Exit)) throw err; // a toolchain failure, not the learner's
    failed = true;
  }
  const compileMs = Math.round(performance.now() - t0);
  const messages = parseClangDiagnostics(stderr);
  const wasm = out?.[OUTPUT];
  if (failed || !(wasm instanceof Uint8Array)) {
    if (!messages.some((m) => m.severity === 'error')) {
      messages.push(fileProblem('', stderr.trim() === '' ? 'The compiler stopped without saying why.' : stderr.trim()));
    }
    return { ok: false, messages, compileMs, stderr };
  }
  return { ok: true, wasm, messages, compileMs, stderr };
}

/** Words for the traps a learner's program can hit, after the engine's own text. */
function describeFault(err: unknown): string {
  if (err instanceof WebAssembly.RuntimeError) {
    const m = err.message;
    const hint = /unreachable/i.test(m)
      ? 'the program stopped itself: abort(), a failed assert, an out-of-range index caught by the library, or a throw that cannot happen without exceptions'
      : /out of bounds/i.test(m)
        ? 'it read or wrote memory outside what it owns (a bad pointer, or the 8 MiB stack overflowing from deep recursion)'
        : /divide by zero|division by zero/i.test(m)
          ? 'an integer division or remainder by zero'
          : /integer overflow/i.test(m)
            ? 'an integer division overflowed (INT_MIN / -1)'
            : /call stack|stack overflow/i.test(m)
              ? 'recursion went deeper than the browser allows'
              : null;
    return `Runtime fault (WebAssembly trap: ${m})${hint === null ? '' : ` — ${hint}.`}`;
  }
  if (err instanceof RangeError && /call stack/i.test(err.message)) {
    return `Runtime fault (${err.message}) — recursion went deeper than the browser allows.`;
  }
  if (err instanceof WebAssembly.LinkError || err instanceof WebAssembly.CompileError) {
    return `The compiled program could not be started: ${err.message}`;
  }
  if (err instanceof Error) return `Runtime fault: ${err.name}: ${err.message}`;
  return `Runtime fault: ${String(err)}`;
}

/** Collects a stream's bytes up to the cap; remembers if more were dropped. */
function capture(): { write: (b: Uint8Array) => void; text: () => string; dropped: () => number } {
  const chunks: Uint8Array[] = [];
  let kept = 0;
  let dropped = 0;
  return {
    write(b) {
      const room = OUTPUT_CAP_BYTES - kept;
      if (room <= 0) {
        dropped += b.length;
        return;
      }
      const part = b.length <= room ? b.slice() : b.slice(0, room);
      chunks.push(part);
      kept += part.length;
      dropped += b.length - part.length;
    },
    text() {
      const all = new Uint8Array(kept);
      let at = 0;
      for (const c of chunks) {
        all.set(c, at);
        at += c.length;
      }
      return new TextDecoder().decode(all);
    },
    dropped: () => dropped,
  };
}

class Waiting extends Error {}

/** The lines typed so far. Asking for more ends this run: it is repeated when the next line comes. */
class TypedFile extends OpenFile {
  constructor(
    file: File,
    private readonly over: boolean,
  ) {
    super(file);
  }
  override fd_read(size: number) {
    const r = super.fd_read(size);
    if (r.data.length === 0 && size > 0 && !this.over) throw new Waiting();
    return r;
  }
}

/**
 * Runs a compiled program once with `stdin` as its standard input. Synchronous inside: a program
 * that never ends never returns, which is why the page runs this in a worker it can terminate.
 */
export function runProgram(module: WebAssembly.Module, stdin: string): RunOutcome {
  const typed = readTyped(stdin);
  const out = capture();
  const err = capture();
  const wasi = new WASI(['program'], [], [
    typed === null ? new OpenFile(new File(new TextEncoder().encode(stdin))) : new TypedFile(new File(new TextEncoder().encode(typed.text)), typed.over),
    new ConsoleStdout((b) => out.write(b)),
    new ConsoleStdout((b) => err.write(b)),
  ]);
  let exitCode: number | null = null;
  let fault: string | null = null;
  const t0 = performance.now();
  try {
    const instance = new WebAssembly.Instance(module, { wasi_snapshot_preview1: wasi.wasiImport });
    exitCode = wasi.start(instance as unknown as Parameters<WASI['start']>[0]);
  } catch (e) {
    if (e instanceof Waiting) for (const s of [out, err]) s.write(new TextEncoder().encode(WAITING));
    else fault = describeFault(e);
  }
  const ms = Math.round((performance.now() - t0) * 100) / 100;
  let stderr = err.text();
  for (const [name, s] of [['stdout', out], ['stderr', err]] as const) {
    if (s.dropped() > 0) stderr += `\n[Odyssey: ${name} passed ${OUTPUT_CAP_BYTES} bytes; the remaining ${s.dropped()} bytes were dropped.]`;
  }
  return { stdout: out.text(), stderr, exitCode, ms, timedOut: false, fault };
}
