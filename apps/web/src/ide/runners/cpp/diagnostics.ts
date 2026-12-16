import type { CompilerMessage } from '../types.js';

/**
 * Turns the text Clang and wasm-ld print on stderr into `CompilerMessage`s the editor can mark.
 *
 * The words are the compiler's own; only the location is pulled out. Lines that are context rather
 * than diagnostics ("In file included from …", "N errors generated.", lld's ">>> referenced by …")
 * are dropped, except that lld's "referenced by" line is appended to the error it explains.
 *
 * Shapes handled:
 *   main.cpp:3:5: error: use of undeclared identifier 'x'
 *   main.cpp:3: warning: …                      (no column)
 *   main.cpp:1:10: fatal error: 'foo.h' file not found
 *   wasm-ld: error: undefined symbol: f()       (no file or line)
 *   clang++: error: linker command failed …     (kept only when nothing better was said)
 */

const LOCATED = /^(.+?):(\d+):(?:(\d+):)? (fatal error|error|warning|note|remark): (.*)$/;
const TOOL = /^(wasm-ld|clang\+\+|clang|ld|lld|clang-\d+): (fatal error|error|warning|note): (.*)$/;
const REFERENCED_BY = /^>>> (referenced by .*)$/;

function severityOf(word: string): CompilerMessage['severity'] {
  if (word === 'warning') return 'warning';
  if (word === 'note' || word === 'remark') return 'note';
  return 'error';
}

function cleanFile(file: string): string {
  return file.replace(/^\.\//, '').replace(/^\/(?=[^/])/, '');
}

export function parseClangDiagnostics(stderr: string): CompilerMessage[] {
  const out: CompilerMessage[] = [];
  const driver: CompilerMessage[] = [];
  let lastLinker: { index: number } | null = null;

  for (const raw of stderr.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (line === '') continue;

    const loc = LOCATED.exec(line);
    if (loc !== null) {
      const [, file, ln, col, sev, msg] = loc;
      out.push({
        file: cleanFile(file ?? ''),
        line: Number(ln),
        column: col === undefined ? 0 : Number(col),
        severity: severityOf(sev ?? 'error'),
        message: msg ?? '',
      });
      lastLinker = null;
      continue;
    }

    const tool = TOOL.exec(line);
    if (tool !== null) {
      const [, name, sev, msg] = tool;
      const m: CompilerMessage = { file: '', line: 0, column: 0, severity: severityOf(sev ?? 'error'), message: `${name}: ${msg ?? ''}` };
      if (name === 'wasm-ld' || name === 'ld' || name === 'lld') {
        out.push(m);
        lastLinker = { index: out.length - 1 };
      } else {
        driver.push(m);
        lastLinker = null;
      }
      continue;
    }

    const ref = REFERENCED_BY.exec(line.trim());
    if (ref !== null && lastLinker !== null) {
      const prev = out[lastLinker.index];
      if (prev !== undefined && !prev.message.includes('(referenced by')) {
        out[lastLinker.index] = { ...prev, message: `${prev.message} (${ref[1] ?? ''})` };
      }
    }
    // Anything else is context (source excerpts, "In file included from", counts): dropped.
  }

  // The driver's own "linker command failed" adds nothing when the linker already spoke; it is
  // kept when it is the only explanation there is (a bad flag, say).
  const hasError = out.some((m) => m.severity === 'error');
  for (const d of driver) {
    if (!(hasError && /linker command failed|compilation failed/.test(d.message))) out.push(d);
  }
  return out;
}
