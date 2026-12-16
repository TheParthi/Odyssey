import { describe, expect, it } from 'vitest';
import { parseClangDiagnostics } from './diagnostics.js';

// Samples are Clang 22 / wasm-ld output as @yowasp/clang printed it (-fno-caret-diagnostics), plus
// the caret form for robustness.
describe('parseClangDiagnostics', () => {
  it('reads file, line, column, severity and the message verbatim', () => {
    const stderr = [
      "main.cpp:4:16: error: use of undeclared identifier 'y'",
      "main.cpp:3:7: warning: unused variable 'x' [-Wunused-variable]",
      '1 warning and 1 error generated.',
    ].join('\n');
    expect(parseClangDiagnostics(stderr)).toEqual([
      { file: 'main.cpp', line: 4, column: 16, severity: 'error', message: "use of undeclared identifier 'y'" },
      { file: 'main.cpp', line: 3, column: 7, severity: 'warning', message: "unused variable 'x' [-Wunused-variable]" },
    ]);
  });

  it('treats fatal errors as errors, keeps notes, and skips include context and caret lines', () => {
    const stderr = [
      'In file included from main.cpp:1:',
      "helper.h:2:10: fatal error: 'nope.h' file not found",
      '    2 | #include "nope.h"',
      '      |          ^~~~~~~~',
      "main.cpp:9:3: note: candidate function not viable: requires 2 arguments, but 1 was provided",
    ].join('\r\n');
    expect(parseClangDiagnostics(stderr)).toEqual([
      { file: 'helper.h', line: 2, column: 10, severity: 'error', message: "'nope.h' file not found" },
      { file: 'main.cpp', line: 9, column: 3, severity: 'note', message: 'candidate function not viable: requires 2 arguments, but 1 was provided' },
    ]);
  });

  it('accepts a location without a column and strips ./ and a leading /', () => {
    expect(parseClangDiagnostics('./a.cpp:12: error: something\n/b.cpp:1:1: error: other')).toEqual([
      { file: 'a.cpp', line: 12, column: 0, severity: 'error', message: 'something' },
      { file: 'b.cpp', line: 1, column: 1, severity: 'error', message: 'other' },
    ]);
  });

  it('turns exception errors into located errors (the -fno-exceptions case)', () => {
    const stderr = "main.cpp:2:9: error: cannot use 'throw' with exceptions disabled\nmain.cpp:2:3: error: cannot use 'try' with exceptions disabled\n2 errors generated.\n";
    const msgs = parseClangDiagnostics(stderr);
    expect(msgs).toHaveLength(2);
    expect(msgs[0]).toMatchObject({ file: 'main.cpp', line: 2, column: 9, severity: 'error' });
  });

  it('reports linker errors with no location, attaches "referenced by", and drops the redundant driver line', () => {
    const stderr = [
      'wasm-ld: error: /tmp/main-62bf3f.o: undefined symbol: f()',
      '>>> referenced by main.cpp',
      'clang++: error: linker command failed with exit code 1 (use -v to see invocation)',
    ].join('\n');
    expect(parseClangDiagnostics(stderr)).toEqual([
      { file: '', line: 0, column: 0, severity: 'error', message: 'wasm-ld: /tmp/main-62bf3f.o: undefined symbol: f() (referenced by main.cpp)' },
    ]);
  });

  it('keeps a driver error when it is the only explanation', () => {
    expect(parseClangDiagnostics("clang++: error: unknown argument: '-fwhatever'")).toEqual([
      { file: '', line: 0, column: 0, severity: 'error', message: "clang++: unknown argument: '-fwhatever'" },
    ]);
  });

  it('returns nothing for empty or non-diagnostic text', () => {
    expect(parseClangDiagnostics('')).toEqual([]);
    expect(parseClangDiagnostics('3 errors generated.\n')).toEqual([]);
  });
});
