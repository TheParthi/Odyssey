import type { SourceFile } from '../../../../ide/runners/types.js';

/**
 * The learner's JavaScript files, joined into the one program that runs.
 *
 * JavaScript here has no modules, so several class files become one source: every other file in
 * tab order, then the entry file last (so `simulate` can use any class). `locate` maps a line of
 * the joined program back to the file and line the learner wrote, which is how an error, a diagram
 * edge or a review finding points at the learner's own text.
 */
export const JS_ENTRY_FILE = 'simulation.js';

export interface Joined {
  readonly source: string;
  /** Joined-program line (1-based) → the learner's file and line; null for a line Odyssey added. */
  readonly locate: (line: number) => { readonly file: string; readonly line: number } | null;
}

export function joinFiles(files: ReadonlyArray<SourceFile>, entry: string = JS_ENTRY_FILE): Joined {
  const ordered = [...files.filter((f) => f.name !== entry), ...files.filter((f) => f.name === entry)];
  const parts: string[] = [];
  const spans: Array<{ file: string; first: number; count: number }> = [];
  let next = 1;
  for (const f of ordered) {
    const text = f.content.endsWith('\n') ? f.content : `${f.content}\n`;
    const count = text.split('\n').length - 1;
    spans.push({ file: f.name, first: next, count });
    parts.push(text);
    next += count;
  }
  const source = parts.join('');
  return {
    source,
    locate(line) {
      for (const s of spans) if (line >= s.first && line < s.first + s.count) return { file: s.file, line: line - s.first + 1 };
      return null;
    },
  };
}

/** "Shape.js:12", or "line 12" when the line is not in any file. */
export function where(joined: Joined, line: number | null | undefined): string {
  if (line === null || line === undefined || line <= 0) return 'no line';
  const at = joined.locate(line);
  return at === null ? `line ${String(line)}` : `${at.file}:${String(at.line)}`;
}
