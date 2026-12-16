// `?raw` imports (Vite and Vitest) return a file's text. Declared here because this package does
// not load vite/client types. Used so the studio can show — and the tests can check — the exact
// source that runs.
declare module '*?raw' {
  const text: string;
  export default text;
}
