import type { ProgramFault } from '@odyssey/contracts';
import type { StructureId } from './types.js';

/** One parsed operation: a verb and its numeric arguments. */
export interface Op {
  readonly verb: string;
  readonly args: ReadonlyArray<number>;
  /** Zero-based character offset of the verb in the source, for fault reporting. */
  readonly offset: number;
  readonly line: number;
}

export interface DsaProgram {
  readonly structure: StructureId;
  readonly source: string;
}

interface Signature {
  readonly arity: number;
  readonly usage: string;
  readonly summary: string;
}

/**
 * The operation vocabulary, per structure.
 *
 * Deliberately small and deliberately not SQL-shaped. A studio's input language is part of its
 * pedagogy (ADR-0006), and the thing a learner is composing here is a *sequence of operations*,
 * not a declarative statement.
 */
export const VOCABULARY: Readonly<Record<StructureId, Readonly<Record<string, Signature>>>> = {
  array: {
    append: { arity: 1, usage: 'append <value>', summary: 'Add to the end, growing capacity if the store is full' },
    insert: { arity: 2, usage: 'insert <index> <value>', summary: 'Insert at an index, shifting the tail right' },
    remove: { arity: 1, usage: 'remove <index>', summary: 'Remove at an index, shifting the tail left' },
    get: { arity: 1, usage: 'get <index>', summary: 'Read one slot' },
    set: { arity: 2, usage: 'set <index> <value>', summary: 'Overwrite one slot' },
    find: { arity: 1, usage: 'find <value>', summary: 'Walk from the front until the value turns up' },
    bsearch: { arity: 1, usage: 'bsearch <value>', summary: 'Binary search. Requires a sorted array' },
  },
  list: {
    push_front: { arity: 1, usage: 'push_front <value>', summary: 'Add a node at the head' },
    push_back: { arity: 1, usage: 'push_back <value>', summary: 'Add a node at the tail, which needs a walk' },
    find: { arity: 1, usage: 'find <value>', summary: 'Follow next pointers until the value turns up' },
    delete: { arity: 1, usage: 'delete <value>', summary: 'Unlink the node holding a value' },
  },
  tree: {
    insert: { arity: 1, usage: 'insert <value>', summary: 'Place a value by comparing down from the root' },
    search: { arity: 1, usage: 'search <value>', summary: 'Follow comparisons down to the value' },
    delete: { arity: 1, usage: 'delete <value>', summary: 'Remove a value, keeping the search-tree rule' },
    delete_naive: {
      arity: 1,
      usage: 'delete_naive <value>',
      summary: 'Remove a value the way that is usually written by mistake. Accepted; often wrong',
    },
  },
};

export interface ParseResult {
  readonly ops: ReadonlyArray<Op>;
  readonly fault?: ProgramFault;
}

/**
 * Parse an operation sequence, reporting the first fault with a real character offset.
 *
 * The offset is the learner's own text, not a guess: it is the index at which the offending
 * token starts. The interface echoes the line with a caret under it, the same affordance
 * `J1` step 7 required of SQL Studio.
 */
export function parseProgram(program: DsaProgram): ParseResult {
  const vocab = VOCABULARY[program.structure];
  const ops: Op[] = [];
  let cursor = 0;
  const lines = program.source.split('\n');

  for (let ln = 0; ln < lines.length; ln++) {
    const raw = lines[ln] ?? '';
    const lineStart = cursor;
    cursor += raw.length + 1;

    const withoutComment = raw.split('#')[0] ?? '';
    if (withoutComment.trim().length === 0) continue;

    const tokens: Array<{ text: string; at: number }> = [];
    const re = /\S+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(withoutComment)) !== null) {
      tokens.push({ text: m[0], at: lineStart + m.index });
    }

    const head = tokens[0];
    if (head === undefined) continue;
    const verb = head.text.toLowerCase();
    const sig = vocab[verb];
    if (sig === undefined) {
      const known = Object.keys(vocab).join(', ');
      return {
        ops,
        fault: {
          message: `"${head.text}" is not an operation on this structure.`,
          offset: head.at,
          remedy: `Try one of: ${known}.`,
        },
      };
    }

    const argTokens = tokens.slice(1);
    if (argTokens.length !== sig.arity) {
      return {
        ops,
        fault: {
          message: `${verb} takes ${String(sig.arity)} argument(s); ${String(argTokens.length)} given.`,
          offset: head.at,
          remedy: `Write it as ${sig.usage}.`,
        },
      };
    }

    const args: number[] = [];
    for (const t of argTokens) {
      if (!/^-?\d+$/.test(t.text)) {
        return {
          ops,
          fault: {
            message: `"${t.text}" is not a whole number.`,
            offset: t.at,
            remedy: `${sig.usage} expects whole numbers only.`,
          },
        };
      }
      args.push(Number.parseInt(t.text, 10));
    }
    ops.push({ verb, args, offset: head.at, line: ln + 1 });
  }

  if (ops.length === 0) {
    return {
      ops,
      fault: {
        message: 'There are no operations to run.',
        remedy: 'Write at least one operation, one per line.',
      },
    };
  }
  return { ops };
}
