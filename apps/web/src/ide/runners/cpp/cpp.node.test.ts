import { beforeAll, describe, expect, it } from 'vitest';
import type { RunOutcome, SourceFile } from '../types.js';
import { compileCpp, loadToolchain, runProgram } from './cppCore.js';

/**
 * The real compiler, in Node, through the same functions the worker calls. Slow on purpose: each
 * compile is a full Clang + wasm-ld run (seconds), and loading the toolchain compiles ~74 MB of
 * WebAssembly first. Every budget stays under the repository's 150 s ceiling.
 */

const SLOW = 150_000;

async function compileAndRun(files: ReadonlyArray<SourceFile> | string, inputs: ReadonlyArray<string> = ['']) {
  const list = typeof files === 'string' ? [{ name: 'main.cpp', content: files }] : files;
  const c = await compileCpp(list);
  if (!c.ok) return { compile: c, runs: [] as RunOutcome[] };
  const module = await WebAssembly.compile(c.wasm as Uint8Array<ArrayBuffer>);
  return { compile: c, runs: inputs.map((i) => runProgram(module, i)) };
}

describe('C++ runner core (real Clang in Node)', () => {
  beforeAll(async () => {
    await loadToolchain();
  }, SLOW);

  it('reads two ints from stdin and prints their sum, once per input', async () => {
    const { compile, runs } = await compileAndRun(
      '#include <iostream>\nint main() { long long a, b; std::cin >> a >> b; std::cout << a + b << "\\n"; return 0; }\n',
      ['2 3\n', '-7 100\n', '1000000000000 1\n'],
    );
    expect(compile.ok).toBe(true);
    expect(runs.map((r) => r.stdout)).toEqual(['5\n', '93\n', '1000000000001\n']);
    for (const r of runs) {
      expect(r.exitCode).toBe(0);
      expect(r.fault).toBeNull();
      expect(r.timedOut).toBe(false);
    }
  }, SLOW);

  it('compiles and runs a vector / map / sort program', async () => {
    const src = `#include <algorithm>
#include <iostream>
#include <map>
#include <string>
#include <vector>
int main() {
  int n; std::cin >> n;
  std::vector<int> v(n);
  for (auto& x : v) std::cin >> x;
  std::sort(v.begin(), v.end());
  std::map<int, int> count;
  for (int x : v) count[x]++;
  for (int x : v) std::cout << x << ' ';
  std::cout << '\\n';
  for (auto [k, c] : count) std::cout << k << ':' << c << ' ';
  std::cout << '\\n';
}
`;
    const { compile, runs } = await compileAndRun(src, ['6\n5 3 5 1 3 5\n']);
    expect(compile.ok).toBe(true);
    expect(runs[0]?.stdout).toBe('1 3 3 5 5 5 \n1:1 3:2 5:3 \n');
    expect(runs[0]?.exitCode).toBe(0);
  }, SLOW);

  it('maps a compile error to the right file, line and column', async () => {
    const { compile } = await compileAndRun('#include <iostream>\nint main() {\n  int x = 1;\n  std::cout << y;\n}\n');
    expect(compile.ok).toBe(false);
    const err = compile.messages.find((m) => m.severity === 'error');
    expect(err).toMatchObject({ file: 'main.cpp', line: 4, column: 16 });
    expect(err?.message).toMatch(/undeclared identifier 'y'/);
  }, SLOW);

  it('refuses try/throw with Clang\'s own message (exceptions are off)', async () => {
    const { compile } = await compileAndRun('int main() {\n  try { throw 1; } catch (int) { return 1; }\n}\n');
    expect(compile.ok).toBe(false);
    const err = compile.messages.find((m) => m.severity === 'error');
    expect(err?.file).toBe('main.cpp');
    expect(err?.line).toBe(2);
    expect(err?.message).toMatch(/exceptions/i);
  }, SLOW);

  it('reports abort() and an out-of-range vector index as faults, keeping what was flushed', async () => {
    const { compile, runs } = await compileAndRun(
      `#include <cstdio>
#include <cstdlib>
#include <vector>
int main() {
  int which; if (std::scanf("%d", &which) != 1) return 2;
  std::printf("before\\n"); std::fflush(stdout);
  std::vector<int> v(3, 7);
  if (which == 0) std::abort();
  volatile int i = 1000000;
  return v[i];
}
`,
      ['0', '1'],
    );
    expect(compile.ok).toBe(true);
    for (const r of runs) {
      expect(r.exitCode).toBeNull();
      expect(r.stdout).toBe('before\n');
      expect(r.fault).toMatch(/WebAssembly trap/);
    }
  }, SLOW);

  it('provides bits/stdc++.h', async () => {
    const { compile, runs } = await compileAndRun(
      '#include <bits/stdc++.h>\nusing namespace std;\nint main() { vector<int> v{3,1,2}; sort(v.begin(), v.end()); unordered_map<string,int> m{{"a",1}}; cout << v[0] << v[2] << m["a"] << gcd(12, 18) << endl; }\n',
    );
    expect(compile.messages.filter((m) => m.severity === 'error')).toEqual([]);
    expect(runs[0]?.stdout).toBe('1316\n');
  }, SLOW);

  it('passes a non-zero exit code through and compiles several files together', async () => {
    const { compile, runs } = await compileAndRun([
      { name: 'main.cpp', content: '#include "add.h"\n#include <cstdio>\nint main() { std::printf("%d\\n", add(2, 2)); return 3; }\n' },
      { name: 'add.h', content: 'int add(int a, int b);\n' },
      { name: 'add.cpp', content: '#include "add.h"\nint add(int a, int b) { return a + b; }\n' },
    ]);
    expect(compile.ok).toBe(true);
    expect(runs[0]).toMatchObject({ stdout: '4\n', exitCode: 3, fault: null });
  }, SLOW);
});
