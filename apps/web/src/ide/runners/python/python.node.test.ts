import { beforeAll, describe, expect, it } from 'vitest';
import { loadPyodide } from 'pyodide';
import type { SourceFile } from '../types.js';
import { PYTHON_TOOLCHAIN_BYTES, PYTHON_TOOLCHAIN_FILES, PythonEngine, checkFiles, type PyodideLike } from './pythonCore.js';

/**
 * The real CPython (Pyodide 314.0.8) in Node, from the pinned npm package, through the same
 * PythonEngine the worker uses. Only where the files come from differs: here Pyodide reads them from
 * node_modules; in the browser the worker hands it the bytes from Cache Storage. `jsglobals: {}` is
 * passed as the worker passes it.
 */
const SLOW = 120_000;
const DIR_URL = new URL('../../../../../../node_modules/pyodide/', import.meta.url);
const nodeModule = (name: string) => import(/* @vite-ignore */ name) as Promise<Record<string, unknown>>;

let engine: PythonEngine;

function program(files: ReadonlyArray<SourceFile> | string, inputs: ReadonlyArray<string> = ['']) {
  const list = typeof files === 'string' ? [{ name: 'main.py', content: files }] : files;
  const c = engine.check(list);
  const runs = c.ok ? inputs.map((i) => engine.run(c.entry, i)) : [];
  return { check: c, runs };
}

describe('Python runner core (real Pyodide in Node)', () => {
  beforeAll(async () => {
    const url = (await nodeModule('node:url')) as unknown as { fileURLToPath(u: URL): string };
    const dir = url.fileURLToPath(DIR_URL).replace(/\\/g, '/');
    engine = await PythonEngine.create(async () => (await loadPyodide({ indexURL: dir, jsglobals: {}, stdout: () => undefined, stderr: () => undefined })) as unknown as PyodideLike);
  }, SLOW);

  it('knows the exact sizes of the files it ships', async () => {
    const fs = (await nodeModule('node:fs')) as unknown as { statSync(u: URL): { size: number } };
    for (const f of PYTHON_TOOLCHAIN_FILES) expect(fs.statSync(new URL(f.name, DIR_URL)).size).toBe(f.bytes);
    expect(PYTHON_TOOLCHAIN_BYTES).toBe(13512778);
  });

  it('gives each input as stdin and as sys.argv[1], with fresh globals each run', () => {
    const { check, runs } = program(
      "import sys\ntry:\n    counter += 1\nexcept NameError:\n    counter = 1\na, b = map(int, input().split())\nprint(a + b, sys.argv[1].strip() == f'{a} {b}', 'run', counter)\n",
      ['2 3\n', '-7 100', '1000000000000 1\n'],
    );
    expect(check.ok).toBe(true);
    expect(runs.map((r) => r.stdout)).toEqual(['5 True run 1\n', '93 True run 1\n', '1000000000001 True run 1\n']);
    for (const r of runs) expect(r).toMatchObject({ exitCode: 0, fault: null, timedOut: false, stderr: '' });
  });

  it('reads all of stdin with sys.stdin.read()', () => {
    const { runs } = program('import sys\nprint(sum(int(x) for x in sys.stdin.read().split()))', ['1 2\n3\n4']);
    expect(runs[0]?.stdout).toBe('10\n');
  });

  it('imports the learner\'s other files, freshly each run', () => {
    const files = [
      { name: 'main.py', content: 'import util\nfrom shapes import Point\nutil.calls.append(1)\nprint(util.twice(21), Point(1, 2), len(util.calls))\n' },
      { name: 'util.py', content: 'calls = []\ndef twice(x):\n    return 2 * x\n' },
      { name: 'shapes.py', content: 'from dataclasses import dataclass\n@dataclass\nclass Point:\n    x: int\n    y: int\n' },
    ];
    const { check, runs } = program(files, ['', '']);
    expect(check.ok).toBe(true);
    expect(runs.map((r) => r.stdout)).toEqual(['42 Point(x=1, y=2) 1\n', '42 Point(x=1, y=2) 1\n']);
  });

  it('maps a SyntaxError in any file to file, line and column, before anything runs', () => {
    const { check } = program([
      { name: 'main.py', content: 'import helper\nprint("ran")\n' },
      { name: 'helper.py', content: 'def f(x):\n    return x +\n' },
    ]);
    expect(check.ok).toBe(false);
    expect(check.messages).toEqual([{ file: 'helper.py', line: 2, column: 15, severity: 'error', message: 'SyntaxError: invalid syntax' }]);
    const indent = program('if True:\nprint(1)\n').check;
    expect(indent.messages[0]).toMatchObject({ file: 'main.py', line: 2, severity: 'error', message: expect.stringMatching(/^IndentationError: expected an indented block/) });
  });

  it('reports an uncaught exception as a fault with exit code 1 and a traceback naming the learner\'s files', () => {
    const { runs } = program([
      { name: 'main.py', content: 'import helper\nprint("before")\nhelper.boom({})\n' },
      { name: 'helper.py', content: 'def boom(d):\n    return d["missing"]\n' },
    ]);
    const r = runs[0];
    expect(r).toMatchObject({ stdout: 'before\n', exitCode: 1, fault: "Uncaught exception: KeyError: 'missing'", timedOut: false });
    expect(r?.stderr).toMatch(/^Traceback \(most recent call last\):\n {2}File "main.py", line 3, in <module>/);
    expect(r?.stderr).toMatch(/File "helper.py", line 2, in boom/);
    expect(r?.stderr).toMatch(/KeyError: 'missing'\n$/);
    expect(r?.stderr).not.toMatch(/odyssey|<exec>|_run/);
  });

  it('uses SystemExit\'s code as the exit code, without a fault', () => {
    expect(program('import sys\nprint("x")\nsys.exit(3)').runs[0]).toMatchObject({ stdout: 'x\n', exitCode: 3, fault: null });
    expect(program('raise SystemExit').runs[0]).toMatchObject({ exitCode: 0, fault: null });
    expect(program('import sys\nsys.exit("bad input")').runs[0]).toMatchObject({ exitCode: 1, stderr: 'bad input\n', fault: null });
  });

  it('keeps the recursion limit at 1000 and reports RecursionError as an exception', () => {
    const r = program('def f(n):\n    return 0 if n == 0 else 1 + f(n - 1)\nprint(f(900))\nprint(f(5000))').runs[0];
    expect(r?.stdout).toBe('900\n');
    expect(r?.fault).toMatch(/^Uncaught exception: RecursionError: maximum recursion depth exceeded/);
    const raised = program('import sys\nsys.setrecursionlimit(100000)\ndef f(n):\n    return 0 if n == 0 else 1 + f(n - 1)\nprint(f(50000))', ['', '']);
    expect(raised.runs[0]?.stdout).toBe('50000\n');
    expect(program('import sys\nprint(sys.getrecursionlimit())').runs[0]?.stdout).toBe('1000\n');
  });

  it('undoes changes to builtins between runs', () => {
    expect(program('import builtins\nbuiltins.len = lambda x: 99\nprint(len([1]))').runs[0]?.stdout).toBe('99\n');
    expect(program('print(len([1]))').runs[0]?.stdout).toBe('1\n');
  });

  it('has no packages beyond the standard library and no route to the network', () => {
    const np = program('import numpy').runs[0];
    expect(np?.fault).toMatch(/^Uncaught exception: ModuleNotFoundError: No module named 'numpy'/);
    const js = program('import js\nprint(hasattr(js, "fetch"))').runs[0];
    expect(js?.stdout).toBe('False\n');
  });

  it('caps runaway output', () => {
    const r = program('import sys\nsys.stdout.write("x" * 1_100_000)').runs[0];
    expect(r?.stdout).toHaveLength(1 << 20);
    expect(r?.stderr).toMatch(/stdout passed 1048576 characters; the remaining 51424 were dropped/);
  });

  it('checks file names and the entry file', () => {
    expect(checkFiles([{ name: 'a.py', content: '' }, { name: 'b.py', content: '' }])[0]?.message).toMatch(/main\.py/);
    expect(checkFiles([{ name: 'my-file.py', content: '' }])[0]?.message).toMatch(/not a usable Python file name/);
    expect(checkFiles([{ name: 'solution.py', content: '' }])).toEqual([]);
    expect(program([{ name: 'main.py', content: 'import random' }, { name: 'random.py', content: '' }]).check.messages[0]?.message).toMatch(/standard library module "random"/);
    expect(program([{ name: 'solution.py', content: 'print("only file")' }]).runs[0]?.stdout).toBe('only file\n');
  });

  it('runs a typical small program in milliseconds once loaded', () => {
    expect(engine.loadMs).toBeGreaterThan(0);
    const r = program('print(sorted([3, 1, 2]))').runs[0];
    expect(r?.stdout).toBe('[1, 2, 3]\n');
    expect(r?.ms).toBeLessThan(200);
  });
});
