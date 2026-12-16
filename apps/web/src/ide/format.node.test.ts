import { format as clangFormat } from '@wasm-fmt/clang-format';
import { describe, expect, it } from 'vitest';

/**
 * The formatters really format. The app loads the same packages (Prettier's standalone build, and
 * clang-format's WebAssembly through its Vite entry) lazily in the browser; here the same code runs
 * in Node, so the result is checked, not assumed.
 */
const STYLE = '{BasedOnStyle: LLVM, IndentWidth: 4, ColumnLimit: 100}';

describe('formatters', () => {
  it('Prettier formats JavaScript and refuses code it cannot parse', async () => {
    const [prettier, babel, estree] = await Promise.all([import('prettier/standalone'), import('prettier/plugins/babel'), import('prettier/plugins/estree')]);
    const out = await prettier.format('function solve(a){return a.map(x=>x*2)}', { parser: 'babel', plugins: [babel, estree], printWidth: 100, singleQuote: true });
    expect(out).toBe('function solve(a) {\n  return a.map((x) => x * 2);\n}\n');
    await expect(prettier.format('function solve( {', { parser: 'babel', plugins: [babel, estree] })).rejects.toThrow();
  });

  it('clang-format formats C++ and Java', () => {
    expect(clangFormat('int solve(vector<int>&a){int s=0;for(int x:a)s+=x;return s;}', 'solution.cpp', STYLE)).toBe(
      'int solve(vector<int> &a) {\n    int s = 0;\n    for (int x : a)\n        s += x;\n    return s;\n}',
    );
    expect(clangFormat('class Solution{int solve(int[] a){return a.length;}}', 'Solution.java', STYLE)).toBe('class Solution {\n    int solve(int[] a) { return a.length; }\n}');
  });
});
