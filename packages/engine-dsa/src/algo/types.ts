/**
 * The algorithm-trace contract for the problem bank (brief §5).
 *
 * The existing `dsa-ref@1` engine executes a learner's *operation sequence* against three
 * instrumented structures. The problem bank needs something it cannot do: run a whole
 * **algorithm** on a learner's **input** and keep every state it passed through. This module is
 * that, built beside the reference engine and on the same rules (ADR-0015):
 *
 * - **A step is emitted by the code that did the work**, at the moment it did it. There is no
 *   path from an animation to the screen except through `Tracer.emit`.
 * - **Every step is a complete snapshot**, deep-copied and frozen. Stepping backwards is a seek
 *   into an array, never a re-execution or an inverse operation, so it cannot disagree with
 *   stepping forwards.
 * - **Deterministic.** No clock, no randomness, no iteration over unordered keys. The same
 *   input produces the same trace, byte for byte; the test runs each one twice to show it.
 * - **Bounded.** Inputs are validated against stated limits before anything runs, and a trace
 *   that exceeds its step budget stops with a named reason instead of freezing the tab.
 *
 * The engine knows nothing about pixels. A `Viz` names *what* the structure is; how it is drawn
 * is the interface's business, and the interface draws one family differently from another.
 */

/** The picture a step needs. One variant per visualizer family (brief §7). */
export type Viz =
  | {
      readonly kind: 'array';
      readonly values: ReadonlyArray<number>;
      /** Named indices: `lo`, `hi`, `i`. Drawn as labelled pointers under the cells. */
      readonly marks: Readonly<Record<string, number>>;
      /** Cells the step touched. */
      readonly highlight: ReadonlyArray<number>;
      /** An inclusive index window — a subarray, a search range. */
      readonly range: readonly [number, number] | null;
      /** A second window, e.g. the best subarray so far. */
      readonly best: readonly [number, number] | null;
      /** Cells already in their final place. */
      readonly settled: ReadonlyArray<number>;
    }
  | {
      readonly kind: 'hash';
      readonly values: ReadonlyArray<number>;
      readonly marks: Readonly<Record<string, number>>;
      readonly highlight: ReadonlyArray<number>;
      /** The map, in insertion order. */
      readonly table: ReadonlyArray<{ readonly key: string; readonly value: string }>;
      /** The key the step looked up or wrote. */
      readonly hot: string | null;
      /** Whether that lookup found something. */
      readonly found: boolean | null;
      /** The table's caption when it is not a value → index map (e.g. the learner's variables). */
      readonly title?: string;
      /** What `values` is, when it is not the input array. */
      readonly caption?: string;
    }
  | {
      readonly kind: 'list';
      /** `value` is text only in a learner's own run; `next` is -1 when it points at something that is not a node. */
      readonly nodes: ReadonlyArray<{ readonly id: number; readonly value: number | string; readonly next: number | null }>;
      readonly head: number | null;
      /** Named references into the list: `prev`, `cur`, `next`. `null` is drawn as null. */
      readonly marks: Readonly<Record<string, number | null>>;
      /** Set for a picture of the learner's own run, which also writes out each chain or cycle. */
      readonly learner?: { readonly noHead: boolean; readonly cut: boolean };
    }
  | {
      readonly kind: 'tree';
      readonly nodes: ReadonlyArray<{
        readonly id: number;
        readonly value: number | string;
        readonly left: number | null;
        readonly right: number | null;
      }>;
      readonly root: number | null;
      readonly current: number | null;
      readonly visited: ReadonlyArray<number>;
      /** Node ids waiting, front first. */
      readonly queue: ReadonlyArray<number>;
      readonly output: ReadonlyArray<ReadonlyArray<number>>;
      /**
       * Set for a picture of the learner's own run: which variable holds which node, the collections
       * holding nodes (a queue, a stack). No visit order or output is claimed for such a picture.
       */
      readonly learner?: {
        readonly marks: Readonly<Record<string, number | null>>;
        readonly groups: ReadonlyArray<readonly [string, ReadonlyArray<number>]>;
        readonly cut: boolean;
      };
    }
  | {
      readonly kind: 'graph';
      readonly n: number;
      readonly edges: ReadonlyArray<{ readonly u: number; readonly v: number; readonly w: number }>;
      readonly directed: boolean;
      readonly current: number | null;
      readonly settled: ReadonlyArray<number>;
      /** What is waiting to be processed, in the order the algorithm will take it. */
      readonly frontier: ReadonlyArray<string>;
      readonly frontierLabel: string;
      /** Distance per node; `null` is "not reached". */
      readonly dist: ReadonlyArray<number | null>;
      /** The edge the step examined. */
      readonly edge: readonly [number, number] | null;
      /** Edges on the current shortest-path tree. */
      readonly treeEdges: ReadonlyArray<readonly [number, number]>;
      /**
       * Set for a picture of the learner's own run: the variable the edges were read from, which
       * variables hold which node, the learner's own distance array if any, and the real node count.
       */
      readonly learner?: {
        readonly from: string;
        readonly marks: Readonly<Record<string, number>>;
        readonly column: { readonly name: string; readonly values: ReadonlyArray<string> } | null;
        readonly total: number;
      };
    }
  | {
      readonly kind: 'grid';
      readonly rowLabels: ReadonlyArray<string>;
      readonly colLabels: ReadonlyArray<string>;
      /** Cell text. An empty string is a cell not yet computed. */
      readonly cells: ReadonlyArray<ReadonlyArray<string>>;
      /** Per-cell state for colouring, same shape as `cells`. */
      readonly tones: ReadonlyArray<ReadonlyArray<'plain' | 'off' | 'on' | 'done' | 'muted'>>;
      readonly current: readonly [number, number] | null;
      /** Cells the current one was computed from (or, for a search, cells waiting their turn). */
      readonly deps: ReadonlyArray<readonly [number, number]>;
      /** What `deps` means for this algorithm, for the legend. */
      readonly depsLabel: string;
    }
  | {
      readonly kind: 'stack';
      readonly tokens: ReadonlyArray<string>;
      /** Index of the token being processed, or null before/after. */
      readonly at: number | null;
      /** Bottom first. */
      readonly stack: ReadonlyArray<string>;
      /** One slot per token; empty string while unknown. */
      readonly output: ReadonlyArray<string>;
    }
  | {
      readonly kind: 'calls';
      /** The live call stack, outermost first. */
      readonly frames: ReadonlyArray<string>;
      /** Every call made so far, as a tree. */
      readonly tree: ReadonlyArray<{
        readonly id: number;
        readonly parent: number | null;
        /** Short: drawn inside the node. */
        readonly label: string;
        /** Drawn under the node: the state the call was made with. */
        readonly note: string;
        readonly state: 'active' | 'returned';
      }>;
      readonly current: number | null;
      readonly results: ReadonlyArray<string>;
    }
  | {
      readonly kind: 'bits';
      readonly width: number;
      readonly rows: ReadonlyArray<{ readonly label: string; readonly value: number }>;
      /** Index into `rows` of the row the step produced. */
      readonly hot: number | null;
    }
  | {
      readonly kind: 'heap';
      readonly values: ReadonlyArray<number>;
      /** Indices being compared or swapped. */
      readonly highlight: ReadonlyArray<number>;
      readonly pending: ReadonlyArray<string>;
      readonly output: ReadonlyArray<number>;
    }
  | {
      readonly kind: 'dsu';
      readonly parent: ReadonlyArray<number>;
      readonly size: ReadonlyArray<number>;
      readonly highlight: ReadonlyArray<number>;
      readonly edge: readonly [number, number] | null;
      readonly components: number;
      readonly answers: ReadonlyArray<string>;
    }
  | {
      readonly kind: 'trie';
      readonly nodes: ReadonlyArray<{
        readonly id: number;
        readonly ch: string;
        readonly parent: number | null;
        readonly end: number;
        readonly prefix: number;
      }>;
      readonly path: ReadonlyArray<number>;
      readonly word: string;
      readonly at: number | null;
      readonly answers: ReadonlyArray<string>;
      /** Set for a picture of the learner's own run: which variable holds which node. No counts are claimed. */
      readonly learner?: { readonly marks: Readonly<Record<string, number>>; readonly cut: boolean };
    }
  | {
      readonly kind: 'segtree';
      /** What each node holds about its range: `sum`, `maximum`. */
      readonly measure: string;
      readonly values: ReadonlyArray<number>;
      /** Heap-indexed: node 1 is the root. Index 0 unused. `null` where no node exists. */
      readonly tree: ReadonlyArray<number | null>;
      readonly ranges: ReadonlyArray<readonly [number, number] | null>;
      /** Nodes the step visited. */
      readonly visiting: ReadonlyArray<number>;
      /** Nodes the answer was read from: whole ranges in a range query, the found leaf in a descent. */
      readonly used: ReadonlyArray<number>;
      readonly query: readonly [number, number] | null;
      readonly answers: ReadonlyArray<string>;
    }
  | {
      readonly kind: 'sieve';
      readonly n: number;
      /** Index = number. 0 and 1 are `none`. */
      readonly marks: ReadonlyArray<'none' | 'unknown' | 'prime' | 'composite'>;
      readonly current: number | null;
      readonly hit: number | null;
    }
  | {
      readonly kind: 'text';
      readonly text: string;
      readonly i: number | null;
      readonly j: number | null;
      readonly table: ReadonlyArray<number | null>;
      readonly tableLabel: string;
    }
  | {
      /** The plain data of a learner's own run: one panel per variable that can be drawn. */
      readonly kind: 'data';
      readonly panels: ReadonlyArray<DataPanel>;
      /** Variables that could be drawn and were left to the variable table. */
      readonly hidden: number;
    }
  | {
      readonly kind: 'intervals';
      readonly items: ReadonlyArray<{ readonly id: number; readonly start: number; readonly end: number }>;
      /** Ids in the order the algorithm will consider them. */
      readonly order: ReadonlyArray<number>;
      readonly chosen: ReadonlyArray<number>;
      readonly rejected: ReadonlyArray<number>;
      readonly current: number | null;
      /** The time before which nothing new may start. */
      readonly boundary: number | null;
    };

/** One variable of a learner's run, as recorded. Text only: nothing is computed from it on screen. */
export type DataPanel =
  | {
      readonly type: 'row';
      readonly name: string;
      readonly values: ReadonlyArray<string>;
      /** Variables the code uses as positions in this one. */
      readonly marks: Readonly<Record<string, number>>;
      /** Positions that differ from the previous step that drew this variable. */
      readonly changed: ReadonlyArray<number>;
      /** Items not shown. */
      readonly more: number;
      /** A string, drawn one character per cell. */
      readonly chars: boolean;
      /** Set when the code only adds to and removes from the ends of it. */
      readonly use?: 'stack' | 'queue' | 'deque';
      /** Set when the code steps through it with `i & -i`: a Fenwick tree. */
      readonly fenwick?: boolean;
    }
  | {
      /** An array that is also a binary tree by position: a heap or a segment tree. */
      readonly type: 'tree';
      readonly name: string;
      readonly values: ReadonlyArray<string>;
      /** Where the root is: index 0 (children 2i+1, 2i+2) or index 1 (children 2i, 2i+1). */
      readonly root: 0 | 1;
      /** A heap kept by the language's own library, or a layout read from the code's index arithmetic. */
      readonly by: 'library' | 'code';
      readonly marks: Readonly<Record<string, number>>;
      readonly changed: ReadonlyArray<number>;
      readonly more: number;
    }
  | {
      readonly type: 'grid';
      readonly name: string;
      readonly rows: ReadonlyArray<ReadonlyArray<string>>;
      /** `row,column` keys. */
      readonly changed: ReadonlyArray<string>;
      /** Cells the line about to run names. */
      readonly at: ReadonlyArray<string>;
      readonly cut: boolean;
    }
  | {
      /** A map or a set: no positions, so none are drawn. */
      readonly type: 'map';
      readonly name: string;
      readonly set: boolean;
      /** A set's members are the keys; their values are empty. */
      readonly entries: ReadonlyArray<readonly [string, string]>;
      readonly changed: ReadonlyArray<string>;
      readonly more: number;
    }
  | {
      /** The integers the code applies bit operators to, written in binary. */
      readonly type: 'bits';
      readonly name: string;
      readonly width: number;
      readonly rows: ReadonlyArray<{ readonly label: string; readonly value: number }>;
      readonly changed: ReadonlyArray<string>;
    }
  | {
      /** A list of [start, end] pairs in a problem whose input is intervals, drawn to one scale. */
      readonly type: 'spans';
      readonly name: string;
      readonly spans: ReadonlyArray<readonly [number, number]>;
      readonly marks: Readonly<Record<string, number>>;
      readonly lo: number;
      readonly hi: number;
      readonly changed: ReadonlyArray<number>;
      readonly more: number;
    }
  | {
      /** A parent array of a union-find: every entry points at another position or at itself. */
      readonly type: 'forest';
      readonly name: string;
      readonly parent: ReadonlyArray<number>;
      readonly marks: Readonly<Record<string, number>>;
      readonly changed: ReadonlyArray<number>;
    }
  | {
      /** The graph picture, kept beside the other panels of the same step. */
      readonly type: 'picture';
      readonly name: string;
      readonly viz: Viz;
      readonly changed: ReadonlyArray<never>;
    };

export type VizKind = Viz['kind'];

/** One inspectable state. */
export interface TraceStep {
  readonly index: number;
  /** Short operation name: `compare`, `push`, `relax`. Stable — tests and filters key on it. */
  readonly op: string;
  /** 1-based line in the algorithm's listing that produced this step. */
  readonly line: number;
  /** What happened and why, in terms of this input's actual values. */
  readonly explain: string;
  readonly viz: Viz;
  /** Variables in scope after the step, name → printed value, in a fixed order. */
  readonly vars: ReadonlyArray<readonly [string, string]>;
  /** The live calls of a learner's own run, outermost first. Absent when the run made no nested call. */
  readonly stack?: CallStackView;
}

export interface CallStackView {
  readonly frames: ReadonlyArray<{ readonly fn: string; readonly args: ReadonlyArray<readonly [string, string]> }>;
  /** How many calls are live, including outer ones not listed. */
  readonly depth: number;
}

export interface Trace<O> {
  readonly algorithmId: string;
  readonly steps: ReadonlyArray<TraceStep>;
  /**
   * The answer, when `truncated` is false. When the step budget stopped the run it is `null` and
   * no answer is claimed. Test `truncated`, not `output === null`: for some problems `null` is
   * the correct answer (reversing an empty list).
   */
  readonly output: O | null;
  /** True when the step budget ran out before the algorithm finished. */
  readonly truncated: boolean;
}

/** One input box in the playground. */
export interface InputField {
  readonly name: string;
  readonly label: string;
  /** What to type, shown under the box. */
  readonly hint: string;
  readonly multiline?: boolean;
}

export interface FieldError {
  readonly field: string;
  readonly message: string;
}

export type Parsed<I> = { readonly ok: true; readonly input: I } | { readonly ok: false; readonly errors: ReadonlyArray<FieldError> };

/**
 * One meaningful line of the listing, explained (the global line-by-line standard).
 *
 * `what` / `why` / `how` are required on every line that does anything. `choice` is why this
 * way rather than another, with the alternatives and their cost; `when` is where the same move
 * pays off in real work. A line that is only syntax — a closing brace — has `syntax: true`
 * and nothing else, and the test checks that only such lines are left unexplained.
 */
export interface LineNote {
  readonly line: number;
  readonly what: string;
  readonly why: string;
  readonly how: string;
  readonly choice: string;
  readonly when: string;
}

export interface Complexity {
  readonly time: string;
  readonly space: string;
  /** Why, in terms of the loops and structures in the listing. */
  readonly reason: string;
}

export interface Example {
  readonly name: string;
  readonly raw: Readonly<Record<string, string>>;
  /** Why this case is worth running: the edge it exercises. */
  readonly why: string;
}

/**
 * Original teaching text. **None of it is copied from any source**: the problem bank's sources
 * have not been verified (see the catalogue), so a statement here is Odyssey's own version of
 * the problem the title names, and says so in the interface.
 */
export interface Teaching {
  readonly statement: string;
  readonly inputFormat: string;
  readonly outputFormat: string;
  readonly intuition: string;
  readonly bruteForce: string;
  readonly optimal: string;
  readonly edgeCases: ReadonlyArray<string>;
  readonly mistakes: ReadonlyArray<string>;
  readonly hints: ReadonlyArray<string>;
  readonly interview: string;
}

/**
 * Where a problem comes from, and links to it. Every link is a lead, not a verification:
 * `opened` stays `false` until a person has opened the page and compared it with Odyssey's own
 * statement, and the interface says so beside each link.
 */
export interface SourceLink {
  readonly label: string;
  readonly url: string;
  /** `list`: the sheet the problem is listed in. `same-problem`: a page believed to pose the same problem. `related`: close, but not the same (the difference is stated in `label`). */
  readonly relation: 'list' | 'same-problem' | 'related';
}

export interface SourceCredit {
  /** Who the problem is credited to, in words: the checklist row and its original publisher. */
  readonly credit: string;
  readonly links: ReadonlyArray<SourceLink>;
  /** Whether a person has opened the links and checked them. Always false so far. */
  readonly opened: false;
}

/**
 * A slower way to solve the same problem, shown before the main (optimal) one so the learner
 * sees where the cost goes. It is held to the main listing's rules: its listing is executed and
 * must agree with the oracle, its traced `run` must agree too, and every meaningful line is
 * explained and shown running.
 *
 * The `AlgorithmDef` itself is always the optimal approach; `approaches` holds the others, in
 * teaching order (brute first).
 */
export interface Approach<I = unknown, O = unknown> {
  readonly key: 'brute' | 'better';
  /** Short name, e.g. "Check every pair". */
  readonly name: string;
  /** One or two sentences: the idea and why it is slower than the next approach. */
  readonly idea: string;
  readonly listing: string;
  readonly syntaxLines: ReadonlyArray<number>;
  readonly notes: ReadonlyArray<LineNote>;
  readonly complexity: Complexity;
  readonly run: (input: I, t: import('./tracer.js').Tracer) => O;
}

export interface AlgorithmDef<I = unknown, O = unknown> {
  readonly id: string;
  readonly title: string;
  /** Credit and links to the original. Required for every algorithm added from batch 1 on. */
  readonly source?: SourceCredit;
  readonly family:
    | 'array'
    | 'search-sort'
    | 'hashing'
    | 'string'
    | 'recursion'
    | 'linked-list'
    | 'stack-queue'
    | 'two-pointer'
    | 'tree'
    | 'heap'
    | 'graph'
    | 'greedy'
    | 'dp'
    | 'bits'
    | 'trie'
    | 'dsu'
    | 'range-tree'
    | 'math';
  /** Catalogue ids this implements. Empty for a technique with no single catalogue problem. */
  readonly catalogueIds: ReadonlyArray<string>;
  readonly fields: ReadonlyArray<InputField>;
  /** Stated limits, shown beside the inputs and enforced by `parse`. */
  readonly limits: string;
  readonly parse: (raw: Readonly<Record<string, string>>) => Parsed<I>;
  /** The traced implementation. Emits a step at every state change it makes. */
  readonly run: (input: I, t: import('./tracer.js').Tracer) => O;
  /**
   * An independent answer by a different method — usually brute force. Used as the expected
   * output in the playground and in the tests. It shares no code with `run` or `listing`.
   */
  readonly oracle: (input: I) => O;
  readonly format: (output: O) => string;
  /**
   * The listing the learner reads: a JavaScript function `solve(input)`. It is **executed** —
   * by the tests on every example and on generated inputs, and by the playground — and must
   * agree with the oracle, so the code on the screen is code that runs and is right.
   */
  readonly listing: string;
  /** Lines of `listing` that are syntax only. Everything else needs a `LineNote`. */
  readonly syntaxLines: ReadonlyArray<number>;
  readonly notes: ReadonlyArray<LineNote>;
  readonly complexity: Complexity;
  readonly teaching: Teaching;
  readonly examples: ReadonlyArray<Example>;
  /** Seeded generator of valid raw inputs, for the property tests. */
  readonly generate: (rand: () => number) => Readonly<Record<string, string>>;
  /**
   * Slower approaches, brute first (then `better` if there is a real middle step). Required for
   * every problem built from batch 3 on; the main listing above is the optimal one. The name of
   * the main approach is `optimalName`.
   */
  readonly approaches?: ReadonlyArray<Approach<I, O>>;
  /** Short name of the main (optimal) approach, e.g. "One pass with a hash map". */
  readonly optimalName?: string;
}
