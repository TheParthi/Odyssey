/**
 * The one Node global this repository's test configuration reads.
 *
 * `playwright.config.ts` checks `process.env.CI` to decide whether reusing an already-running
 * preview server is safe. @types/node is not a dependency and adding it to typecheck two lines
 * would be a poor trade, so the surface actually used is declared here instead.
 */
declare const process: { readonly env: Readonly<Record<string, string | undefined>> };

/**
 * The one Node module a spec imports: `acceptance.spec.ts` reads an exported file back from
 * disk to check its contents. Only `readFile` is used, so only `readFile` is declared.
 */
declare module 'node:fs/promises' {
  export function readFile(path: string, encoding: 'utf8'): Promise<string>;
}
