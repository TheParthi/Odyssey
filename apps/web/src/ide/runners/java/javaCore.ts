import type { CompilerMessage, RunOutcome, SourceFile } from '../types.js';

/**
 * The Java toolchain, with no worker and no page around it: compile a program with TeaVM's in-browser
 * javac, turn it into a WebAssembly (WASM GC) program, run it once per input. Used by `java.worker.ts`
 * in the browser and directly by `java.node.test.ts`, so the tests exercise the code the browser runs.
 *
 * The toolchain is teavm-javac (https://github.com/konsoletyper/teavm-javac), self-hosted under
 * public/toolchains/teavm-javac (see PROVENANCE.md there). It is two steps:
 *   1. javac (OpenJDK's, compiled to WebAssembly) turns the .java files into class files;
 *   2. TeaVM turns the class files plus its own class library into one WebAssembly program.
 * The program's `main(String[])` is exported; its System.out/System.err arrive one character at a
 * time through two imports. Nothing is simulated: what is printed is what the program wrote.
 *
 * This module touches no network: the caller hands it the toolchain's bytes and its JS runtime.
 */

/** The four self-hosted files, by name, with their exact sizes (from PROVENANCE.md) for progress. */
export const JAVA_TOOLCHAIN_FILES = [
  { name: 'compiler.wasm-runtime.js', bytes: 17549 },
  { name: 'compiler.wasm', bytes: 4858640 },
  { name: 'compile-classlib-teavm.bin', bytes: 211542 },
  { name: 'runtime-classlib-teavm.bin', bytes: 2440417 },
] as const;
export type JavaToolchainFileName = (typeof JAVA_TOOLCHAIN_FILES)[number]['name'];
export const JAVA_TOOLCHAIN_BYTES = JAVA_TOOLCHAIN_FILES.reduce((n, f) => n + f.bytes, 0);

/** Per stream, in characters. A runaway print loop should not take the tab's memory with it. */
export const OUTPUT_CAP_CHARS = 1 << 20;

/** The class Odyssey adds around the learner's main class (see `launcherSource`). */
export const LAUNCHER_CLASS = 'Odyssey$Launcher';
/** Written to stderr by the launcher before an uncaught exception's text; removed before the learner sees stderr. */
const UNCAUGHT = '\u0000ODYSSEY-UNCAUGHT ';

// ---- The parts of compiler.wasm-runtime.js and the compiler's exports this module uses ----

interface TeaVMImports {
  teavmConsole: { putcharStdout: (c: number) => void; putcharStderr: (c: number) => void };
}
export interface TeaVMLoadOptions {
  readonly installImports?: (imports: TeaVMImports) => void;
  readonly onExit?: (code: number) => void;
}
export interface TeaVMModule {
  readonly exports: Record<string, unknown>;
  readonly killedWithCode: number | null;
}
/** The ES module `compiler.wasm-runtime.js` (TeaVM's loader for WASM GC programs). */
export interface TeaVMRuntime {
  load(wasm: Uint8Array | string, options?: TeaVMLoadOptions): Promise<TeaVMModule>;
}
interface Diagnostic {
  readonly type: string; // "javac" | "teavm"
  readonly severity: string;
  readonly fileName: string | null;
  readonly lineNumber: number;
  readonly columnNumber?: number;
  readonly message: string;
}
interface TeaVMCompiler {
  setSdk(bytes: Int8Array): void;
  setTeaVMClasslib(bytes: Int8Array): void;
  onDiagnostic(listener: (d: Diagnostic) => void): { destroy(): void };
  clearSourceFiles(): void;
  clearOutputFiles(): void;
  addSourceFile(name: string, content: string): void;
  compile(): boolean;
  detectMainClasses(): string[];
  generateWebAssembly(options: { outputName: string; mainClass: string }): Promise<boolean>;
  getWebAssemblyOutputFile(name: string): Int8Array | null;
}

export interface JavaToolchainBytes {
  readonly compilerWasm: Uint8Array;
  readonly compileClasslib: Uint8Array;
  readonly runtimeClasslib: Uint8Array;
}

const asInt8 = (b: Uint8Array) => new Int8Array(b.buffer, b.byteOffset, b.byteLength);

export type CompileOutcome =
  | { readonly ok: true; readonly wasm: Uint8Array; readonly mainClass: string; readonly messages: CompilerMessage[]; readonly compileMs: number; readonly javacMs: number; readonly generateMs: number }
  | { readonly ok: false; readonly messages: CompilerMessage[]; readonly compileMs: number };

/** A class name, with its package's folders before it when it has a package. */
const SAFE_NAME = /^(?:[A-Za-z_$][A-Za-z0-9_$]*\/)*[A-Za-z_$][A-Za-z0-9_$]*\.java$/;

function fileProblem(file: string, message: string, line = 0): CompilerMessage {
  return { file, line, column: 0, severity: 'error', message };
}

/** javac's severities are Diagnostic.Kind names; TeaVM's are "error" / "warning". */
function severityOf(s: string): CompilerMessage['severity'] {
  const k = s.toLowerCase();
  if (k === 'error') return 'error';
  if (k === 'warning' || k === 'mandatory_warning') return 'warning';
  return 'note';
}

/** Maps one compiler diagnostic to the editor's shape. Exported for its test. */
export function toCompilerMessage(d: Diagnostic): CompilerMessage {
  const file = d.fileName === null || d.fileName === undefined ? '' : (d.fileName.split(/[\\/]/).pop() ?? '');
  const line = Number.isFinite(d.lineNumber) && d.lineNumber > 0 ? d.lineNumber : 0;
  const col = d.columnNumber !== undefined && Number.isFinite(d.columnNumber) && d.columnNumber > 0 ? d.columnNumber : 0;
  const message = d.type === 'teavm' ? `While generating WebAssembly (TeaVM): ${d.message}` : d.message;
  return { file, line, column: col, severity: severityOf(d.severity), message };
}

/** Checks the file list before the compiler sees it: names, and the default-package rule. Exported for its test. */
export function checkFiles(files: ReadonlyArray<SourceFile>): CompilerMessage[] {
  const problems: CompilerMessage[] = [];
  for (const f of files) {
    if (!SAFE_NAME.test(f.name) || f.name === `${LAUNCHER_CLASS}.java`) {
      problems.push(fileProblem(f.name, `"${f.name}" is not a usable Java file name here: use a class name followed by .java, with no folders.`));
      continue;
    }
    const lines = f.content.split('\n');
    const at = lines.findIndex((l) => /^\s*package\s+[\w.]+\s*;/.test(l));
    const folder = f.name.split('/').slice(0, -1).join('.');
    const named = at < 0 ? '' : (/^\s*package\s+([\w.]+)/.exec(lines[at] ?? '')?.[1] ?? '');
    if (folder !== '') {
      // A folder only means something with a package line; without one it is just a bad name.
      if (at < 0) problems.push(fileProblem(f.name, `"${f.name}" is not a usable Java file name here: use a class name followed by .java, with no folders.`));
      else if (named !== folder) problems.push(fileProblem(f.name, `This file is in the folder ${folder.replace(/\./g, '/')}, so it must start with: package ${folder};`, at + 1));
    } else if (at >= 0) {
      problems.push(fileProblem(f.name, 'Odyssey runs Java in the default package only: remove this package line (every file is in one folder).', at + 1));
    }
  }
  if (problems.length === 0 && files.length === 0) problems.push(fileProblem('', 'There is no .java file to compile.'));
  return problems;
}

/**
 * The class Odyssey compiles next to the learner's: it calls their `main` and, if an exception escapes,
 * writes its text (as `Throwable.toString()` gives it, like the JVM's "Exception in thread main" line)
 * where the core can find it. Without it the browser gets the exception with no class name.
 */
export function launcherSource(mainClass: string): string {
  return `final class ${LAUNCHER_CLASS} {
    public static void main(String[] args) {
        try {
            ${mainClass}.main(args);
        } catch (Throwable t) {
            System.out.flush();
            System.err.println("${UNCAUGHT.replace('\u0000', '\\u0000')}" + t);
        }
    }
}
`;
}

/**
 * One loaded compiler. Keeps the class libraries loaded between compiles (as TeaVM's own playground
 * worker does). If the compiler itself fails (a crash inside it, not a learner's error), the caller
 * should drop this instance and make a new one.
 */
export class JavaCompiler {
  private constructor(
    private readonly compiler: TeaVMCompiler,
    readonly loadMs: number,
  ) {}

  static async create(runtime: TeaVMRuntime, bytes: JavaToolchainBytes): Promise<JavaCompiler> {
    const t0 = performance.now();
    // A copy: the runtime may keep or transfer what it is given, and the caller keeps its bytes for a reload.
    const mod = await runtime.load(bytes.compilerWasm.slice());
    const create = mod.exports['createCompiler'];
    if (typeof create !== 'function') throw new Error('compiler.wasm does not export createCompiler.');
    const c = (create as () => TeaVMCompiler)();
    c.setSdk(asInt8(bytes.compileClasslib));
    c.setTeaVMClasslib(asInt8(bytes.runtimeClasslib));
    return new JavaCompiler(c, Math.round(performance.now() - t0));
  }

  /** Throws only when the compiler itself breaks; every learner-side failure is `ok: false`. */
  async compile(files: ReadonlyArray<SourceFile>): Promise<CompileOutcome> {
    const problems = checkFiles(files);
    if (problems.length > 0) return { ok: false, messages: problems, compileMs: 0 };

    const c = this.compiler;
    const messages: CompilerMessage[] = [];
    const reg = c.onDiagnostic((d) => messages.push(toCompilerMessage(d)));
    const t0 = performance.now();
    try {
      c.clearSourceFiles();
      c.clearOutputFiles();
      for (const f of files) c.addSourceFile(f.name, f.content);
      if (!c.compile()) {
        if (!messages.some((m) => m.severity === 'error')) messages.push(fileProblem('', 'javac stopped without saying why.'));
        return { ok: false, messages, compileMs: Math.round(performance.now() - t0) };
      }
      const mains = c.detectMainClasses().map((n) => n.replace(/\//g, '.'));
      let mainClass: string;
      if (mains.length === 0) {
        messages.push(fileProblem('', 'No class has `public static void main(String[] args)`, so there is nothing to run.'));
        return { ok: false, messages, compileMs: Math.round(performance.now() - t0) };
      } else if (mains.length === 1 || mains.includes('Main')) {
        mainClass = mains.length === 1 ? (mains[0] as string) : 'Main';
      } else {
        messages.push(fileProblem('', `More than one class has a main method (${mains.join(', ')}); name the one to run Main.`));
        return { ok: false, messages, compileMs: Math.round(performance.now() - t0) };
      }
      // Compile again with the launcher beside the learner's files (javac is fast: tens of ms).
      c.clearOutputFiles();
      c.addSourceFile(`${LAUNCHER_CLASS}.java`, launcherSource(mainClass));
      if (!c.compile()) {
        if (!messages.some((m) => m.severity === 'error')) messages.push(fileProblem('', 'javac stopped without saying why.'));
        return { ok: false, messages, compileMs: Math.round(performance.now() - t0) };
      }
      const javacMs = performance.now() - t0;
      const t1 = performance.now();
      const generated = await c.generateWebAssembly({ outputName: 'app', mainClass: LAUNCHER_CLASS });
      const generateMs = performance.now() - t1;
      const compileMs = Math.round(performance.now() - t0);
      const out = generated ? c.getWebAssemblyOutputFile('app.wasm') : null;
      if (!generated || out === null) {
        if (!messages.some((m) => m.severity === 'error')) messages.push(fileProblem('', 'TeaVM could not turn this program into WebAssembly and did not say why.'));
        return { ok: false, messages, compileMs };
      }
      const wasm = new Uint8Array(out.buffer, out.byteOffset, out.byteLength).slice();
      return { ok: true, wasm, mainClass, messages, compileMs, javacMs: Math.round(javacMs), generateMs: Math.round(generateMs) };
    } finally {
      reg.destroy();
    }
  }
}

/** Collects one stream's characters up to the cap; remembers how many were dropped. */
function capture(): { put: (c: number) => void; text: () => string; dropped: () => number } {
  const parts: string[] = [];
  let chunk: number[] = [];
  let kept = 0;
  let dropped = 0;
  return {
    put(c) {
      if (kept >= OUTPUT_CAP_CHARS) {
        dropped++;
        return;
      }
      chunk.push(c);
      kept++;
      if (chunk.length >= 4096) {
        parts.push(String.fromCharCode(...chunk));
        chunk = [];
      }
    },
    text() {
      if (chunk.length > 0) {
        parts.push(String.fromCharCode(...chunk));
        chunk = [];
      }
      return parts.join('');
    },
    dropped: () => dropped,
  };
}

function describeFault(err: unknown): string {
  if (err instanceof RangeError && /call stack/i.test(err.message)) {
    return `Runtime fault (${err.message}) — recursion went deeper than the browser allows (Java's StackOverflowError cannot be caught here).`;
  }
  if (typeof WebAssembly === 'object' && err instanceof WebAssembly.RuntimeError) {
    return `Runtime fault (WebAssembly trap: ${err.message}).`;
  }
  if (typeof WebAssembly === 'object' && (err instanceof WebAssembly.LinkError || err instanceof WebAssembly.CompileError)) {
    return `The compiled program could not be started: ${err.message}`;
  }
  if (err instanceof Error) return `Runtime fault: ${err.message}`;
  return `Runtime fault: ${String(err)}`;
}

/**
 * Runs a compiled program once, with `input` as args[0] (Odyssey's harnesses read their input from
 * there: TeaVM gives programs no standard input). Each run gets a fresh instance, so static fields
 * start over as they would in a new JVM. The call into `main` is synchronous: a program that never
 * ends never returns, which is why the page runs this in a worker it can terminate.
 */
export async function runJava(runtime: TeaVMRuntime, wasm: Uint8Array, input: string | null): Promise<RunOutcome> {
  const out = capture();
  const err = capture();
  let exitCode: number | null = null;
  let fault: string | null = null;
  let ms = 0;
  let mod: TeaVMModule;
  try {
    mod = await runtime.load(wasm.slice(), {
      installImports(imports) {
        imports.teavmConsole.putcharStdout = out.put;
        imports.teavmConsole.putcharStderr = err.put;
      },
      onExit(code) {
        exitCode ??= code;
      },
    });
  } catch (e) {
    return { stdout: '', stderr: '', exitCode: null, ms: 0, timedOut: false, fault: describeFault(e) };
  }
  const main = mod.exports['main'];
  const t0 = performance.now();
  try {
    if (typeof main !== 'function') throw new Error('the compiled program has no main export');
    (main as (args: string[]) => void)(input === null ? [] : [input]);
    if (mod.killedWithCode !== null) exitCode = mod.killedWithCode;
    exitCode ??= 0;
  } catch (e) {
    if (mod.killedWithCode !== null) exitCode = mod.killedWithCode; // System.exit(n): not a fault
    else fault = describeFault(e);
  }
  ms = Math.round((performance.now() - t0) * 100) / 100;

  let stderr = err.text();
  const at = stderr.indexOf(UNCAUGHT);
  if (at >= 0) {
    const line = stderr.slice(at + UNCAUGHT.length).split('\n')[0] ?? '';
    stderr = `${stderr.slice(0, at)}Exception in thread "main" ${line}\n${stderr.slice(at + UNCAUGHT.length + line.length + 1)}`;
    fault = `Uncaught exception: ${line}`;
    exitCode = 1; // what the JVM exits with
  }
  for (const [name, s] of [['stdout', out], ['stderr', err]] as const) {
    if (s.dropped() > 0) stderr += `\n[Odyssey: ${name} passed ${OUTPUT_CAP_CHARS} characters; the remaining ${s.dropped()} were dropped.]`;
  }
  return { stdout: out.text(), stderr, exitCode: fault !== null && at < 0 ? null : exitCode, ms, timedOut: false, fault };
}
