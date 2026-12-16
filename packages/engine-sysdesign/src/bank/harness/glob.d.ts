// Vite / Vitest `import.meta.glob`, declared here because this package does not load vite/client
// types. Used by the coverage test to find every Java, C++ and Python port.
interface ImportMeta {
  glob<T = unknown>(pattern: string, options: { query?: string; import?: string; eager: true }): Record<string, T>;
}
