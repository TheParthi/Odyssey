export type RefKey = 'brute' | 'better' | 'optimal';
type Compiled = 'java' | 'cpp' | 'python';
export type RefSet = Partial<Record<Compiled, Partial<Record<RefKey, string>>>>;

const BUCKETS = 64;
// The same function as scripts/gen-sim-refs.mjs.
const bucketOf = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) % BUCKETS;
const loaded = new Map<number, Promise<Record<string, RefSet>>>();

/**
 * The verified Java, C++ and Python reference solutions of one problem, as written in
 * packages/engine-dsa/refs. They are served from this site (apps/web/public/sim-refs, built by
 * scripts/gen-sim-refs.mjs) and read only when a simulation asks for them.
 */
export function loadRefs(problemId: string): Promise<RefSet> {
  const b = bucketOf(problemId);
  let p = loaded.get(b);
  if (p === undefined) {
    p = fetch(`${import.meta.env.BASE_URL}sim-refs/${String(b)}.json`).then((r) => (r.ok ? (r.json() as Promise<Record<string, RefSet>>) : {}));
    p.catch(() => loaded.delete(b));
    loaded.set(b, p);
  }
  return p.then((all) => all[problemId] ?? {}, () => ({}));
}
