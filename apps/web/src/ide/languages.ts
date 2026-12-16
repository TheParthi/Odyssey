import type { Extension } from '@codemirror/state';

/**
 * The languages the editor knows, as plug-ins.
 *
 * A language is listed here before it can run, so the interface can name it honestly: an
 * unavailable language is shown with its reason and cannot be picked, never offered with a
 * pretend compiler. Adding Java or C++ later means filling in `load` (the editor grammar,
 * completions and live checks) and flipping `available` — once a real in-browser toolchain for
 * it exists (STUDIO-DEPTH-PLAN.md, "D2 — Java/C++ in the browser").
 */
export type LanguageId = 'javascript' | 'java' | 'cpp' | 'python';

export interface LanguagePlugin {
  readonly id: LanguageId;
  /** As the interface names it, including any qualifier (e.g. a subset). */
  readonly label: string;
  readonly fileExtension: string;
  /** The file a new program in this language starts with. */
  readonly defaultFile: string;
  readonly available: boolean;
  /** Why it cannot be picked yet; shown beside the language picker. */
  readonly unavailableReason?: string;
  /** Editor support, loaded only when the language is first used. */
  readonly load: () => Promise<Extension>;
}

const notYet = (id: LanguageId, label: string, fileExtension: string, defaultFile: string, reason: string): LanguagePlugin => ({
  id,
  label,
  fileExtension,
  defaultFile,
  available: false,
  unavailableReason: reason,
  load: () => Promise.reject(new Error(`${label} is not available yet: ${reason}`)),
});

export const LANGUAGES: ReadonlyArray<LanguagePlugin> = [
  {
    id: 'javascript',
    label: 'JavaScript',
    fileExtension: 'js',
    defaultFile: 'main.js',
    available: true,
    load: async () => (await import('./javascript.js')).javascriptSupport(),
  },
  {
    id: 'java',
    label: 'Java', // The TeaVM limits are stated in the editor's "?" notes, not in the name (owner, 2026-12-09).
    fileExtension: 'java',
    defaultFile: 'Main.java',
    available: true,
    load: async () => (await import('./java.js')).javaSupport(),
  },
  {
    id: 'cpp',
    label: 'C++',
    fileExtension: 'cpp',
    defaultFile: 'main.cpp',
    available: true,
    load: async () => (await import('./cpp.js')).cppSupport(),
  },
  {
    id: 'python',
    label: 'Python',
    fileExtension: 'py',
    defaultFile: 'main.py',
    available: true,
    load: async () => (await import('./python.js')).pythonSupport(),
  },
];

export function languageById(id: LanguageId): LanguagePlugin {
  const found = LANGUAGES.find((l) => l.id === id);
  if (found === undefined) throw new Error(`unknown language ${id}`);
  return found;
}
