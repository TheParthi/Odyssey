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
    status: 'planned',
  },
  {
    id: 'programming',
    accent: 'programming',
    title: 'Programming',
    summary: 'Run a program and inspect the state it moved through, not just what it printed.',
    status: 'planned',
  },
  {
    id: 'system-design',
    accent: 'system-design',
    title: 'System Design',
    summary: 'Build a system under load and find where it stops being able to answer.',
    status: 'planned',
  },
  {
    id: 'lld',
    accent: 'lld',
    title: 'Low-Level Design',
    summary: 'Shape a design, then change a requirement and see what it costs you.',
    status: 'planned',
  },
  {
    id: 'engineering',
    accent: 'engineering',
    title: 'Engineering Practice',
    summary: 'Review, debug and reason about code someone else wrote.',
    status: 'planned',
  },
];

export const STUDIO_BY_ID = new Map(STUDIOS.map((s) => [s.id, s]));
