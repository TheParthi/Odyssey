import type { CompilerMessage, RunOutcome, SourceFile } from '../types.js';

/**
 * The Python runtime, with no worker and no page around it: CPython 3.14 compiled to WebAssembly
 * (Pyodide 314.0.8, MPL-2.0, from the pinned npm package). Used by `python.worker.ts` in the
 * browser and directly by `python.node.test.ts`, so the tests exercise the code the browser runs.
 *
 * It mirrors the C++ and Java cores: the learner's files are "compiled" (every file goes through
 * CPython's own `compile()`, so a SyntaxError becomes a compile-error result with file, line and
 * column), then the entry file is run once per input. Each run gets the input as standard input
 * (`sys.stdin`, so `input()` and `sys.stdin.read()` work) and as `sys.argv[1]`, fresh globals, a
 * fresh import of the learner's own modules, and the default recursion limit. What is printed is
 * what the program wrote: nothing is simulated.
 *
 * This module touches no network: the caller hands it a loaded Pyodide.
 */

/** The four files Pyodide needs, with their exact sizes in pyodide@314.0.8 (for download progress). */
export const PYTHON_TOOLCHAIN_FILES = [
  { name: 'pyodide.asm.mjs', bytes: 1250259 },
  { name: 'pyodide.asm.wasm', bytes: 9597892 },
  { name: 'python_stdlib.zip', bytes: 2545550 },
  { name: 'pyodide-lock.json', bytes: 119077 },
] as const;
export type PythonToolchainFileName = (typeof PYTHON_TOOLCHAIN_FILES)[number]['name'];
export const PYTHON_TOOLCHAIN_BYTES = PYTHON_TOOLCHAIN_FILES.reduce((n, f) => n + f.bytes, 0);
export const PYODIDE_VERSION = '314.0.8';

/** Per stream, in characters. A runaway print loop should not take the tab's memory with it. */
export const OUTPUT_CAP_CHARS = 1 << 20;
/** CPython's default; restored before every run. */
export const RECURSION_LIMIT = 1000;

/** Where the learner's files live in Pyodide's in-memory file system. */
const ROOT = '/odyssey';

/** The part of Pyodide's API this module uses. */
export interface PyodideLike {
  runPython(code: string, options?: { globals?: unknown }): unknown;
  readonly globals: { get(name: string): unknown };
  readonly FS: {
    mkdirTree(path: string): void;
    readdir(path: string): string[];
    unlink(path: string): void;
    writeFile(path: string, data: string): void;
  };
}

type PyCallable = ((...args: unknown[]) => unknown) & { destroy?: () => void };

/**
 * Defined once in its own namespace (not the interpreter's __main__), so a learner's program never
 * sees these names. Every result crosses back to JavaScript as a JSON string.
 */
const DRIVER = String.raw`
import builtins, io, json, os, random, sys, time, traceback

_ROOT = ${JSON.stringify(ROOT)}
_CAP = ${OUTPUT_CAP_CHARS}
_LIMIT = ${RECURSION_LIMIT}
_WAITING = '\x01WAITING\x01'
_BUILTINS = dict(builtins.__dict__)

class _Capture(io.TextIOBase):
    def __init__(self, name):
        self.name = name
        self.parts = []
        self.kept = 0
        self.dropped = 0
    def writable(self):
        return True
    def isatty(self):
        return False
    @property
    def encoding(self):
        return 'utf-8'
    def write(self, s):
        if not isinstance(s, str):
            raise TypeError(f'write() argument must be str, not {type(s).__name__}')
        n = len(s)
        room = _CAP - self.kept
        if n <= room:
            self.parts.append(s)
            self.kept += n
        else:
            if room > 0:
                self.parts.append(s[:room])
                self.kept += room
            self.dropped += n - max(room, 0)
        return n
    def text(self):
        return ''.join(self.parts)

class _Waiting(BaseException):
    pass

class _Typed(io.StringIO):
    # The lines typed so far. Asking for one more ends this run: it is repeated when the line comes.
    def _wait(self):
        sys.stdout.write(_WAITING)
        sys.stderr.write(_WAITING)
        raise _Waiting()
    def readline(self, size=-1):
        if self.tell() >= len(self.getvalue()):
            self._wait()
        return super().readline(size)
    def read(self, size=-1):
        if size is None or size < 0 or self.tell() >= len(self.getvalue()):
            self._wait()
        return super().read(size)
    def readlines(self, hint=-1):
        self._wait()

def _check(names_json):
    names = json.loads(names_json)
    messages = []
    stems = {n[:-3] for n in names}
    for name in names:
        stem = name[:-3]
        if stem in sys.stdlib_module_names or stem in sys.builtin_module_names:
            messages.append(dict(file=name, line=0, column=0, message=f'"{name}" has the name of the standard library module "{stem}", which it would hide; rename the file.'))
            continue
        path = _ROOT + '/' + name
        with open(path, encoding='utf-8') as f:
            source = f.read()
        try:
            compile(source, path, 'exec', dont_inherit=True)
        except SyntaxError as e:
            messages.append(dict(file=name, line=e.lineno or 0, column=e.offset or 0, message=f'{type(e).__name__}: {e.msg}'))
        except ValueError as e:
            messages.append(dict(file=name, line=0, column=0, message=f'ValueError: {e}'))
    return json.dumps(messages)

def _exception_name(t):
    m = getattr(t, '__module__', 'builtins')
    return t.__qualname__ if m in ('builtins', '__main__') else f'{m}.{t.__qualname__}'

def _forget_learner_modules():
    for k, m in list(sys.modules.items()):
        f = getattr(m, '__file__', None)
        if isinstance(f, str) and f.startswith(_ROOT + '/'):
            del sys.modules[k]

def _run(entry, stdin_text):
    path = _ROOT + '/' + entry
    out, err = _Capture('<stdout>'), _Capture('<stderr>')
    saved = (sys.stdin, sys.stdout, sys.stderr, list(sys.argv), list(sys.path))
    _forget_learner_modules()
    typed = stdin_text[:1] == '\x01'
    if typed:
        over = stdin_text[-1:] == '\x04'
        stdin_text = stdin_text[1:-1] if over else stdin_text[1:]
        random.seed(os.urandom(16))
    sys.stdin = io.StringIO(stdin_text) if not typed or over else _Typed(stdin_text)
    sys.stdout, sys.stderr = out, err
    sys.argv = [entry, stdin_text]
    sys.path.insert(0, _ROOT)
    sys.setrecursionlimit(_LIMIT)
    exit_code = 0
    fault = None
    g = {'__name__': '__main__', '__file__': path, '__builtins__': builtins, '__doc__': None, '__package__': None, '__spec__': None, '__loader__': None}
    t0 = time.perf_counter()
    try:
        with open(path, encoding='utf-8') as f:
            code = compile(f.read(), path, 'exec', dont_inherit=True)
        exec(code, g)
    except SystemExit as e:
        c = e.code
        if c is None:
            exit_code = 0
        elif isinstance(c, int):
            exit_code = int(c)
        else:
            err.write(str(c) + '\n')
            exit_code = 1
    except _Waiting:
        pass
    except BaseException as e:
        err.write(''.join(traceback.format_exception(type(e), e, e.__traceback__.tb_next)))
        exit_code = 1
        text = str(e)
        fault = f'Uncaught exception: {_exception_name(type(e))}' + (f': {text}' if text else '')
    finally:
        ms = round((time.perf_counter() - t0) * 1000, 2)
        sys.stdin, sys.stdout, sys.stderr = saved[0], saved[1], saved[2]
        sys.argv[:] = saved[3]
        sys.path[:] = saved[4]
        sys.setrecursionlimit(_LIMIT)
        builtins.__dict__.clear()
        builtins.__dict__.update(_BUILTINS)
        g.clear()
        _forget_learner_modules()
    stderr = err.text().replace('"' + _ROOT + '/', '"')
    for name, s in (('stdout', out), ('stderr', err)):
        if s.dropped:
            stderr += f'\n[Odyssey: {name} passed {_CAP} characters; the remaining {s.dropped} were dropped.]'
    return json.dumps(dict(stdout=out.text(), stderr=stderr, exitCode=exit_code, ms=ms, fault=fault))
`;

const SAFE_NAME = /^[A-Za-z_][A-Za-z0-9_]*\.py$/;

function fileProblem(file: string, message: string, line = 0): CompilerMessage {
  return { file, line, column: 0, severity: 'error', message };
}

/** Checks the file list before Python sees it: names and the entry file. Exported for its test. */
export function checkFiles(files: ReadonlyArray<SourceFile>): CompilerMessage[] {
  const problems: CompilerMessage[] = [];
  for (const f of files) {
    if (!SAFE_NAME.test(f.name)) {
      problems.push(fileProblem(f.name, `"${f.name}" is not a usable Python file name here: use a module name followed by .py (letters, digits, _), with no folders.`));
    }
  }
  if (files.length === 0) problems.push(fileProblem('', 'There is no .py file to run.'));
  else if (problems.length === 0 && entryOf(files) === null) {
    problems.push(fileProblem('', `There are ${files.length} files and none is main.py: name the file to run main.py.`));
  }
  return problems;
}

/** The file that is run: main.py, or the only file. */
export function entryOf(files: ReadonlyArray<SourceFile>): string | null {
  if (files.some((f) => f.name === 'main.py')) return 'main.py';
  return files.length === 1 ? (files[0] as SourceFile).name : null;
}

export type CheckOutcome =
  | { readonly ok: true; readonly entry: string; readonly messages: CompilerMessage[]; readonly compileMs: number }
  | { readonly ok: false; readonly messages: CompilerMessage[]; readonly compileMs: number };

interface DriverRun {
  stdout: string;
  stderr: string;
  exitCode: number;
  ms: number;
  fault: string | null;
}

function describeFault(err: unknown): string {
  if (err instanceof RangeError && /call stack/i.test(err.message)) {
    return `Runtime fault (${err.message}) — the program went deeper than the browser's stack allows.`;
  }
  if (err instanceof Error) return `Runtime fault: ${err.message}`;
  return `Runtime fault: ${String(err)}`;
}

/**
 * One loaded interpreter. A JavaScript-level failure inside a run (not a Python exception, which is
 * an ordinary result) marks it `broken`; the caller should then load a fresh one.
 */
export class PythonEngine {
  broken = false;
  private constructor(
    private readonly py: PyodideLike,
    private readonly checkFn: PyCallable,
    private readonly runFn: PyCallable,
    readonly loadMs: number,
  ) {}

  /** `load` returns a ready Pyodide (the worker's and the Node test's loaders differ only in where the files come from). */
  static async create(load: () => Promise<PyodideLike>): Promise<PythonEngine> {
    const t0 = performance.now();
    const py = await load();
    const makeDict = py.globals.get('dict') as PyCallable;
    const ns = makeDict() as { get(name: string): unknown };
    py.runPython(DRIVER, { globals: ns });
    const checkFn = ns.get('_check') as PyCallable;
    const runFn = ns.get('_run') as PyCallable;
    py.FS.mkdirTree(ROOT);
    return new PythonEngine(py, checkFn, runFn, Math.round(performance.now() - t0));
  }

  /** Writes the program's files (replacing any earlier program's) and compiles each one. */
  check(files: ReadonlyArray<SourceFile>): CheckOutcome {
    const problems = checkFiles(files);
    if (problems.length > 0) return { ok: false, messages: problems, compileMs: 0 };
    const t0 = performance.now();
    for (const name of this.py.FS.readdir(ROOT)) {
      if (name !== '.' && name !== '..') this.py.FS.unlink(`${ROOT}/${name}`);
    }
    for (const f of files) this.py.FS.writeFile(`${ROOT}/${f.name}`, f.content);
    const raw = this.checkFn(JSON.stringify(files.map((f) => f.name))) as string;
    const found = (JSON.parse(raw) as Array<Omit<CompilerMessage, 'severity'>>).map((m): CompilerMessage => ({ ...m, severity: 'error' }));
    const compileMs = Math.round(performance.now() - t0);
    if (found.length > 0) return { ok: false, messages: found, compileMs };
    return { ok: true, entry: entryOf(files) as string, messages: [], compileMs };
  }

  /** Runs the entry file of the last checked program once. Synchronous: a program that never ends never returns. */
  run(entry: string, input: string): RunOutcome {
    const t0 = performance.now();
    try {
      const r = JSON.parse(this.runFn(entry, input) as string) as DriverRun;
      return { stdout: r.stdout, stderr: r.stderr, exitCode: r.exitCode, ms: r.ms, timedOut: false, fault: r.fault };
    } catch (e) {
      this.broken = true;
      return { stdout: '', stderr: '', exitCode: null, ms: Math.round(performance.now() - t0), timedOut: false, fault: describeFault(e) };
    }
  }
}
