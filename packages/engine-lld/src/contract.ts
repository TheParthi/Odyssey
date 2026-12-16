/**
 * L-1: what a learner's program must provide for one LLD problem.
 *
 * The scenarios call only `simulate(script)`. The class design behind it is the learner's own:
 * `classes` lists the reference's classes as a starting point, never as a requirement. Stating
 * the script format up front is the equivalent of a coding site's function signature.
 */
export interface LldContract {
  readonly id: string;
  /** One line per operation a script can contain. */
  readonly ops: ReadonlyArray<{
    readonly op: string;
    /** The other fields of the operation, e.g. "code: string, price: number (cents)". Empty when none. */
    readonly fields: string;
    /** What it asks the system to do and the output line it produces. */
    readonly does: string;
  }>;
  /** The shape of what simulate returns, e.g. "string[]: one line per operation". */
  readonly output: string;
  /** How a script is refused: "throw an Error whose message contains the stated text". */
  readonly refusal: string;
  /** The reference design's classes, as a hint the learner may ignore. */
  readonly classes: ReadonlyArray<string>;
  /** The JavaScript starter the editor opens with: the simulate signature and an empty body. */
  readonly starter: string;
}
