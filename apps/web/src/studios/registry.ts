import type { StudioDescriptor } from '@odyssey/contracts';

/** The accent identity a studio carries. Maps to a `[data-studio]` block in tokens.css. */
export type StudioAccent =
  | 'sql'
  | 'dsa'
  | 'programming'
  | 'system-design'
  | 'lld'
  | 'engineering';

export interface Studio extends StudioDescriptor {
  readonly accent: StudioAccent;
}

/**
 * ADR-0006: the platform owns this list and nothing else about a studio. A studio's layout,
 * pedagogy and interaction model are its own, because a query plan and a network packet trace
 * are not the same kind of object and should not be forced into one shell.
 *
 * What IS shared is the interface: background, surfaces, typography, spacing, borders and
 * every component. A studio changes one token, `--c-accent`. It does not become a different
 * website.
 */
export const STUDIOS: ReadonlyArray<Studio> = [
  {
    id: 'sql',
    accent: 'sql',
    title: 'SQL',
    summary: 'Write a query, then see what the database engine actually did with it.',
    status: 'available',
  },
  {
    id: 'dsa',
    accent: 'dsa',
    title: 'Data Structures',
    summary: 'Watch a structure change as the algorithm touches it, step by step.',
    /**
     * Flipped from `planned` on 2026-12-06, and deliberately last:
     * `09-dsa-transition-readiness.md` §5 required the provenance semantics to be settled
     * before any code existed, so the order was ADR-0015, then the engine and its tests, then
     * the curriculum and its re-measured figures, then the workspace, then this line.
     */
    status: 'available',
  },
  {
    id: 'programming',
    accent: 'programming',
    title: 'Programming',
    summary: 'Run a program and inspect the state it moved through, not just what it printed.',
    /** Flipped 2026-12-06, after the Ody interpreter and its 41 tests existed. */
    status: 'available',
  },
  {
    id: 'system-design',
    accent: 'system-design',
    title: 'System Design',
    summary: 'Build a system under load and find where it stops being able to answer.',
    /** Flipped 2026-12-06. Every figure it shows is `modelled`, and it says so. */
    status: 'available',
  },
  {
    id: 'lld',
    accent: 'lld',
    title: 'Low-Level Design',
    summary: 'Shape a design, then change a requirement and see what it costs you.',
    /** Flipped 2026-12-06. Reports structural facts, never a score. */
    status: 'available',
  },
  {
    id: 'engineering',
    accent: 'engineering',
    title: 'Git and Tools',
    summary: 'Learn Git by typing commands and watching what they do. Then debugging, testing and web basics.',
    /** Flipped 2026-12-06. M09 tranches 1 and 2 only; tranche 3 stays research-required. */
    status: 'available',
  },
];

export const STUDIO_BY_ID = new Map(STUDIOS.map((s) => [s.id, s]));
