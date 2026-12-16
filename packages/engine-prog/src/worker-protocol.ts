import type { TestCase } from './harness.js';

/** The message shapes crossing the Programming Studio's worker boundary. */
export type ProgRequest =
  | {
      readonly id: number;
      readonly kind: 'run';
      readonly source: string;
      readonly stdin: ReadonlyArray<string>;
    }
  | {
      readonly id: number;
      readonly kind: 'test';
      readonly source: string;
      readonly cases: ReadonlyArray<TestCase>;
    };

/** `payload` is a JSON-encoded `RunResult` or `TestOutcome`. */
export type ProgReply =
  | { readonly id: number; readonly kind: 'run'; readonly payload: string }
  | { readonly id: number; readonly kind: 'test'; readonly payload: string };
