import type { LanguageId } from './languages.js';

/**
 * Format the learner's code with a real formatter, loaded only when Format is first pressed:
 *
 * - JavaScript: Prettier 3 (MIT, https://prettier.io), its standalone build with the Babel
 *   parser. Decided by d-user-b1 for the owner, 2026-12-08.
 * - C++ and Java: clang-format compiled to WebAssembly (@wasm-fmt/clang-format, MIT,
 *   https://github.com/wasm-fmt/clang-format), about 1.1 MB compressed on first use.
 *
 * A formatter never runs or judges code; if it cannot parse the code it says so and the code is
 * left exactly as it was.
 */
export type FormatResult = { readonly ok: true; readonly code: string } | { readonly ok: false; readonly message: string };

/** clang-format's style for learners: LLVM, with 4-space indentation as most C++/Java teaching uses. */
const CLANG_STYLE = '{BasedOnStyle: LLVM, IndentWidth: 4, ColumnLimit: 100}';

let clangReady: Promise<typeof import('@wasm-fmt/clang-format/vite')> | null = null;

async function clang() {
  clangReady ??= import('@wasm-fmt/clang-format/vite').then(async (m) => {
    await m.default();
    return m;
  });
  return clangReady;
}

export async function formatCode(language: LanguageId, fileName: string, source: string): Promise<FormatResult> {
  try {
    if (language === 'javascript') {
      const [prettier, babel, estree] = await Promise.all([import('prettier/standalone'), import('prettier/plugins/babel'), import('prettier/plugins/estree')]);
      const code = await prettier.format(source, { parser: 'babel', plugins: [babel, estree], printWidth: 100, singleQuote: true });
      return { ok: true, code };
    }
    const m = await clang();
    return { ok: true, code: m.format(source, fileName, CLANG_STYLE) };
  } catch (e) {
    return { ok: false, message: `The formatter could not read this code, so nothing was changed: ${e instanceof Error ? e.message.split('\n')[0] ?? '' : String(e)}` };
  }
}

/** Which formatter a language uses, in words, for the button's description. */
export function formatterName(language: LanguageId): string {
  return language === 'javascript' ? 'Prettier' : 'clang-format';
}
