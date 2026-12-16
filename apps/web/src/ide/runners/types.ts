/**
 * The contract every compiled-language runner in the IDE implements (C++ now; Java next).
 *
 * Language-neutral on purpose, so it lines up with the DSA engine's runner seam (B's P4 in
 * STUDIO-DEPTH-PLAN.md): a program is a set of source files; it is compiled once; then it is run
 * once per input, each run given its input as stdin text and returning what it printed. Judging
 * (what the right output is, and whether this one matches) is not the runner's business.
 *
 * Nothing here is simulated: a runner that cannot compile says so with the compiler's own words,
 * mapped to file, line and column so the editor can mark them.
 */

export interface SourceFile {
  /** e.g. "main.cpp", "Solution.java". Unique within a program. */
  readonly name: string;
  readonly content: string;
}

export interface CompilerMessage {
  readonly file: string;
  /** 1-based; 0 when the compiler gave no line (a link error, say). */
  readonly line: number;
  /** 1-based; 0 when not given. */
  readonly column: number;
  readonly severity: 'error' | 'warning' | 'note';
  readonly message: string;
}

export interface RunOutcome {
  readonly stdout: string;
  readonly stderr: string;
  /** null when the run was stopped (time limit) or trapped before exiting. */
  readonly exitCode: number | null;
  readonly ms: number;
  readonly timedOut: boolean;
  /** A trap or runtime fault, in words, when there was one. */
  readonly fault: string | null;
  /** The program asked for a line that is not typed yet (only for inputs made by `typedInput`). */
  readonly waiting?: true;
}

export type ProgramResult =
  | { readonly kind: 'compile-error'; readonly messages: ReadonlyArray<CompilerMessage>; readonly compileMs: number }
  | { readonly kind: 'ran'; readonly messages: ReadonlyArray<CompilerMessage>; readonly compileMs: number; readonly runs: ReadonlyArray<RunOutcome> }
  | { readonly kind: 'unavailable'; readonly reason: string };

/** Progress the page shows while a toolchain is downloading or compiling, so a 23 MB first use is never a silent wait. */
export type RunnerProgress =
  | { readonly phase: 'downloading'; readonly loadedBytes: number; readonly totalBytes: number | null; readonly fromCache: boolean }
  | { readonly phase: 'compiling' }
  | { readonly phase: 'running'; readonly done: number; readonly total: number };

export interface LanguageRunner {
  readonly language: 'cpp' | 'java' | 'python';
  /** What the learner is told before the first use: size, speed, and what does not work. */
  readonly limits: ReadonlyArray<string>;
  /**
   * Compile `files` and run the program once per entry of `inputs` (stdin text). `timeoutMs` applies
   * to each run. Rejects only for a bug in Odyssey; every learner-side failure is a result.
   */
  run(files: ReadonlyArray<SourceFile>, inputs: ReadonlyArray<string>, opts: { readonly timeoutMs: number; readonly onProgress?: (p: RunnerProgress) => void; /** The same files as the last run: use the program already compiled, when there is one. */ readonly again?: boolean }): Promise<ProgramResult>;
  /** Stop whatever is in flight (ends the worker). */
  cancel(): void;
}
