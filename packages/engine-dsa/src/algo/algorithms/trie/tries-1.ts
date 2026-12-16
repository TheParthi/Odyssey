import { err, intList, randInt, word as wordField } from '../../inputs.js';
import { arrayViz } from '../../viz.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { N, credit } from '../maths/kit.js';

/** Tries, A2Z sheet positions 479–483 (478, the basic trie, lives in ../trie.ts). */

interface TNode {
  id: number;
  ch: string;
  parent: number | null;
  end: number;
  prefix: number;
}

/** The trie as the picture draws it: nodes with a letter (or bit), a word-end count and a pass count. */
class TrieBoard {
  readonly nodes: TNode[] = [{ id: 0, ch: '', parent: null, end: 0, prefix: 0 }];
  private readonly kids = new Map<string, number>();
  path: number[] = [0];
  word = '';
  at: number | null = null;
  answers: string[] = [];

  child(node: number, ch: string): number | undefined {
    return this.kids.get(`${String(node)}:${ch}`);
  }

  add(node: number, ch: string): number {
    const id = this.nodes.length;
    this.nodes.push({ id, ch, parent: node, end: 0, prefix: 0 });
    this.kids.set(`${String(node)}:${ch}`, id);
    return id;
  }

  get(id: number): TNode {
    return this.nodes[id] ?? { id, ch: '', parent: null, end: 0, prefix: 0 };
  }

  pic(): Viz {
    return {
      kind: 'trie',
      nodes: this.nodes.map((n) => ({ ...n })),
      path: [...this.path],
      word: this.word,
      at: this.at,
      answers: [...this.answers],
    };
  }
}

/** A list of stored strings drawn as a table (row number → text). */
function listPic(items: ReadonlyArray<string>, hot: number | null = null, found: boolean | null = null): Viz {
  return {
    kind: 'hash',
    values: [],
    marks: {},
    highlight: hot === null ? [] : [hot],
    table: items.map((w, k) => ({ key: String(k), value: w === '' ? '(empty)' : w })),
    hot: hot === null ? null : String(hot),
    found,
  };
}

const plural = (n: number, one: string): string => `${String(n)} ${one}${n === 1 ? '' : 's'}`;

/* ------------------------------------------------------------------------------------------ */
/* 479 — Trie with counts: insert, countWordsEqualTo, countWordsStartingWith, erase            */
/* ------------------------------------------------------------------------------------------ */

type CKind = 'insert' | 'count' | 'starts' | 'erase';

interface CountsIn {
  readonly ops: Array<[CKind, string]>;
}

const C_MAX_OPS = 12;

function parseCountOps(raw: string | undefined): Parsed<Array<[CKind, string]>> {
  const lines = (raw ?? '')
    .split(/[\n,]+/)
    .map((l) => l.trim().toLowerCase())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation, e.g. "insert kite".');
  if (lines.length > C_MAX_OPS) return err('ops', `${String(lines.length)} operations is over the limit of ${String(C_MAX_OPS)}.`);
  const ops: Array<[CKind, string]> = [];
  for (const l of lines) {
    const m = /^(insert|count|starts|erase)\s+([a-z]{1,5})$/.exec(l);
    if (m === null) return err('ops', `"${l}" should be "insert", "count", "starts" or "erase" followed by a word of 1–5 letters a–z.`);
    ops.push([m[1] as CKind, m[2] ?? '']);
  }
  return { ok: true, input: ops };
}

const countsListing = `function solve({ ops }) {
  const root = { next: new Map(), pass: 0, end: 0 };
  const out = [];
  for (const [kind, word] of ops) {
    let node = root;
    for (const ch of word) {
      if (!node.next.has(ch)) {
        if (kind !== 'insert') { node = null; break; }
        node.next.set(ch, { next: new Map(), pass: 0, end: 0 });
      }
      node = node.next.get(ch);
      if (kind === 'insert') node.pass++;
    }
    if (kind === 'insert') node.end++;
    else if (kind === 'count') out.push(node ? node.end : 0);
    else if (kind === 'starts') out.push(node ? node.pass : 0);
    else if (node && node.end > 0) {
      node = root;
      for (const ch of word) {
        node = node.next.get(ch);
        node.pass--;
      }
      node.end--;
    }
  }
  return out;
}`;

const countsBruteListing = `function solve({ ops }) {
  const words = [];
  const out = [];
  for (const [kind, word] of ops) {
    if (kind === 'insert') { words.push(word); continue; }
    if (kind === 'erase') {
      const at = words.indexOf(word);
      if (at !== -1) words.splice(at, 1);
      continue;
    }
    let count = 0;
    for (const w of words) {
      if (kind === 'count' ? w === word : w.startsWith(word)) count++;
    }
    out.push(count);
  }
  return out;
}`;

const countsBrute: Approach<CountsIn, number[]> = {
  key: 'brute',
  name: 'Keep every inserted word in a list and count by scanning',
  idea: 'Store each inserted word (duplicates too) in a plain list. A count scans the list for equal words or for words starting with the letters; an erase finds one copy and removes it. Every question costs (number of words) × (word length).',
  listing: countsBruteListing,
  syntaxLines: [10, 14, 16, 18],
  notes: [
    N(1, 'Declares solve, which replays the list of operations.', 'A data structure is tested by the answers it gives to a sequence of calls.', 'Each operation is a pair: its kind and its word.', 'One function replaying the log; a class with four methods would hold the same code.', 'Testing any data structure against a log of calls.'),
    N(2, 'Creates the list holding every inserted word.', 'Counts must include duplicates, so every copy is kept.', 'A plain array; inserting the same word twice stores it twice.', 'A list is the simplest multiset; a word → count map would make equal-counts fast but not prefixes.', 'A first version before choosing a better structure.'),
    N(3, 'Creates the list of numeric answers.', 'Each count question produces one number.', 'Inserts and erases add nothing to it.', 'Collecting answers to return, rather than printing them.', 'Replaying operations that answer questions.'),
    N(4, 'Takes the operations one at a time, in order.', 'Every count depends on the inserts and erases before it.', 'Destructures each operation into kind and word.', 'A single loop; the order of the log must be kept.', 'Replaying any log of operations.'),
    N(5, 'An insert appends the word and moves on.', 'Storing is cheap here; the questions pay instead.', 'continue skips everything below for inserts.', 'Cheap updates and expensive questions is the trade-off of a plain list.', 'Write-heavy, read-rare workloads.'),
    N(6, 'Recognises an erase operation.', 'Erase removes one copy of a word, if there is one.', 'The block below finds and removes that copy.', 'Handled before the counting code, which erases do not need.', 'Deleting from an unindexed collection.'),
    N(7, 'Finds the first stored copy of the word.', 'Only one copy is removed, so the first one found will do.', 'indexOf scans the list and gives -1 when the word is absent.', 'Any copy is as good as another; the first is the cheapest to find.', 'Locating an item to delete.'),
    N(8, 'Removes that copy if it exists.', 'Erasing a word that was never stored must change nothing.', 'splice cuts one element out at that index.', 'Checking -1 first: splice(-1, 1) would wrongly remove the last word.', 'Safe deletion from an array.'),
    N(9, 'Skips the counting part for erases.', 'An erase gives no answer, so nothing is pushed.', 'continue moves on to the next operation.', 'An early continue keeps the counting code unindented.', 'Operations that only change state.'),
    N(11, 'Starts a fresh tally for this question.', 'Both count kinds answer "how many stored words match".', 'count rises by one for each matching word.', 'A running total; filter(...).length would build a throwaway array.', 'Counting matches in a list.'),
    N(12, 'Looks at every stored word in turn.', 'Any of them could match, and nothing tells us which to skip.', 'The loop runs once per stored copy.', 'This full scan is what the trie avoids: its cost grows with the number of words.', 'Searching an unindexed collection.'),
    N(13, 'Counts the word if it matches the question.', 'count asks for equal words; starts asks for words beginning with the letters.', 'startsWith compares the first letters of w with the query.', 'One combined test keeps both question kinds in one loop.', 'Exact match versus prefix match.'),
    N(15, 'Records this question’s answer.', 'Answers are reported in the order the questions came.', 'Pushes the tally, which may be 0.', 'Numbers in the output, as the problem asks for counts.', 'Building the output of an operation log.'),
    N(17, 'Returns all the answers.', 'They are what the tests compare with the trie version.', 'One number per count or starts operation.', 'Returning the array keeps solve free of printing.', 'End of an operation replay.'),
  ],
  complexity: { time: 'O(W × L) per operation', space: 'O(total letters stored)', reason: 'Each count scans all W stored words, comparing up to L letters each; each erase scans for the word and shifts the list; inserts are O(1) appends.' },
  run({ ops }, t) {
    const words: string[] = [];
    const out: number[] = [];
    t.emit('init', 2, 'An empty list will hold every inserted copy of every word.', listPic(words));
    t.emit('init', 3, 'No answers yet; only count and starts operations add one.', listPic(words));
    for (const [kind, w] of ops) {
      t.emit('op', 4, `Next operation: ${kind} "${w}".`, listPic(words), [['kind', kind], ['word', w]]);
      if (kind === 'insert') {
        words.push(w);
        t.emit('insert', 5, `Append "${w}"; the list now holds ${plural(words.length, 'word')}.`, listPic(words, words.length - 1, true), [['word', w]]);
        continue;
      }
      t.emit('check', 5, `"${kind}" is not an insert, so look further.`, listPic(words));
      if (kind === 'erase') {
        t.emit('erase', 6, `Erase one copy of "${w}", if any is stored.`, listPic(words));
        const at = words.indexOf(w);
        t.emit('find', 7, at === -1 ? `"${w}" is not in the list: indexOf gives -1.` : `The first copy of "${w}" is at row ${String(at)}.`, listPic(words, at === -1 ? null : at, at !== -1), [['at', at]]);
        if (at !== -1) words.splice(at, 1);
        t.emit('remove', 8, at === -1 ? 'Nothing to remove; the list stays as it was.' : `Removed it; ${plural(words.length, 'word')} remain.`, listPic(words), [['at', at]]);
        t.emit('next', 9, 'An erase gives no answer; go to the next operation.', listPic(words));
        continue;
      }
      t.emit('notErase', 6, `"${kind}" is a question, not an erase, so count matches.`, listPic(words));
      let count = 0;
      t.emit('count0', 11, 'Start the tally at 0.', listPic(words), [['count', count]]);
      for (let k = 0; k < words.length; k++) {
        const s = words[k] ?? '';
        t.emit('scan', 12, `Look at row ${String(k)}: "${s}".`, listPic(words, k), [['w', s]]);
        const hit = kind === 'count' ? s === w : s.startsWith(w);
        if (hit) count++;
        t.emit('test', 13, kind === 'count' ? `"${s}" ${hit ? 'equals' : 'is not'} "${w}"; tally ${String(count)}.` : `"${s}" ${hit ? 'starts' : 'does not start'} with "${w}"; tally ${String(count)}.`, listPic(words, k, hit), [['count', count]]);
      }
      out.push(count);
      t.emit('answer', 15, `${kind} "${w}" → ${String(count)}.`, listPic(words), [['answer', count]]);
    }
    t.emit('done', 17, `Answers in order: [${out.join(', ')}].`, listPic(words));
    return out;
  },
};

export const trieCounts: AlgorithmDef<CountsIn, number[]> = {
  id: 'trie-counts',
  title: 'Trie with counts: count equal words, count by prefix, erase',
  source: credit(44, 'Trie Implementation and Advanced Operations', 479, 'trie-implementation-and-advanced-operations'),
  family: 'trie',
  catalogueIds: ['t0044'],
  optimalName: 'Trie with a pass count and an end count on every node',
  approaches: [countsBrute],
  fields: [{ name: 'ops', label: 'Operations', hint: 'One per line: "insert w", "count w", "starts p" or "erase w". Up to 12.', multiline: true }],
  limits: `1–${String(C_MAX_OPS)} operations; words of 1–5 letters a–z. (The original allows 30,000 calls on words of up to 2,000 letters; Odyssey keeps it small so every step can be drawn.)`,
  parse(raw) {
    const ops = parseCountOps(raw['ops']);
    return ops.ok ? { ok: true, input: { ops: ops.input } } : ops;
  },
  run({ ops }, t) {
    const b = new TrieBoard();
    const out: number[] = [];
    t.emit('root', 2, 'The root is the empty prefix. Every node will count the words passing through it (pass) and the words ending at it (end).', b.pic());
    t.emit('out', 3, 'No answers yet; count and starts each add one number.', b.pic());
    for (const [kind, w] of ops) {
      b.word = w;
      b.at = null;
      b.path = [0];
      t.emit('op', 4, `Next operation: ${kind} "${w}".`, b.pic(), [['kind', kind], ['word', w]]);
      let node: number | null = 0;
      t.emit('start', 5, 'Start the walk at the root.', b.pic());
      for (let k = 0; k < w.length && node !== null; k++) {
        const ch = w[k] ?? '';
        b.at = k;
        t.emit('letter', 6, `Letter ${String(k + 1)} of "${w}": "${ch}".`, b.pic(), [['ch', ch]]);
        let next: number | undefined = b.child(node, ch);
        if (next === undefined) {
          t.emit('missing', 7, `There is no child "${ch}" here: no stored word starts with "${w.slice(0, k + 1)}".`, b.pic(), [['ch', ch]]);
          if (kind !== 'insert') {
            node = null;
            t.emit('fail', 8, `A ${kind} never creates nodes, so the walk stops and the node is null.`, b.pic(), [['node', 'null']]);
            break;
          }
          next = b.add(node, ch);
          t.emit('create', 9, `Create the child "${ch}" with pass 0 and end 0.`, b.pic(), [['ch', ch]]);
        }
        node = next;
        b.path = [...b.path, node];
        t.emit('descend', 11, `Move down to the node for "${w.slice(0, k + 1)}".`, b.pic(), [['ch', ch]]);
        if (kind === 'insert') {
          b.get(node).prefix++;
          t.emit('pass', 12, `One more word passes through "${w.slice(0, k + 1)}": pass = ${String(b.get(node).prefix)}.`, b.pic(), [['pass', b.get(node).prefix]]);
        }
      }
      b.at = null;
      if (kind === 'insert') {
        const n = b.get(node ?? 0);
        n.end++;
        t.emit('end', 14, `"${w}" ends here once more: end = ${String(n.end)}.`, b.pic(), [['end', n.end]]);
      } else if (kind === 'count') {
        const v = node === null ? 0 : b.get(node).end;
        out.push(v);
        b.answers = out.map(String);
        t.emit('count', 15, node === null ? `count "${w}" → 0: the path broke off.` : `count "${w}" → ${String(v)}: the end count of its node.`, b.pic(), [['answer', v]]);
      } else if (kind === 'starts') {
        t.emit('notCount', 15, `"${kind}" is not a count of equal words; check the next case.`, b.pic());
        const v = node === null ? 0 : b.get(node).prefix;
        out.push(v);
        b.answers = out.map(String);
        t.emit('starts', 16, node === null ? `starts "${w}" → 0: the path broke off.` : `starts "${w}" → ${String(v)}: the pass count of its node.`, b.pic(), [['answer', v]]);
      } else {
        const here = node === null ? 0 : b.get(node).end;
        t.emit('eraseCheck', 17, node === null ? `erase "${w}": the path broke off, so there is nothing to erase.` : here > 0 ? `erase "${w}": its node has end = ${String(here)}, so one copy can be removed.` : `erase "${w}": the path exists but no word ends there (end = 0), so nothing changes.`, b.pic(), [['end', here]]);
        if (node !== null && here > 0) {
          let cur = 0;
          b.path = [0];
          t.emit('again', 18, 'Walk the word again from the root, undoing its pass counts.', b.pic());
          for (let k = 0; k < w.length; k++) {
            t.emit('again-letter', 19, `Letter ${String(k + 1)} of "${w}": "${w[k] ?? ''}".`, b.pic(), [['ch', w[k] ?? '']]);
            cur = b.child(cur, w[k] ?? '') ?? 0;
            b.path = [...b.path, cur];
            b.at = k;
            t.emit('down', 20, `Down to "${w.slice(0, k + 1)}".`, b.pic());
            b.get(cur).prefix--;
            t.emit('unpass', 21, `One word fewer passes through "${w.slice(0, k + 1)}": pass = ${String(b.get(cur).prefix)}.`, b.pic(), [['pass', b.get(cur).prefix]]);
          }
          b.at = null;
          b.get(cur).end--;
          t.emit('unend', 23, `One copy of "${w}" is gone: end = ${String(b.get(cur).end)}.`, b.pic(), [['end', b.get(cur).end]]);
        }
      }
    }
    b.word = '';
    b.path = [];
    t.emit('done', 26, `Answers in order: [${out.join(', ')}].`, b.pic());
    return out;
  },
  oracle({ ops }) {
    // A word → copies map: count reads it, starts sums over matching keys, erase decrements.
    const copies = new Map<string, number>();
    const out: number[] = [];
    for (const [kind, w] of ops) {
      const have = copies.get(w) ?? 0;
      if (kind === 'insert') copies.set(w, have + 1);
      else if (kind === 'erase') copies.set(w, Math.max(0, have - 1));
      else if (kind === 'count') out.push(have);
      else {
        let s = 0;
        copies.forEach((c, key) => {
          if (key.slice(0, w.length) === w) s += c;
        });
        out.push(s);
      }
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  listing: countsListing,
  syntaxLines: [10, 13, 22, 24, 25, 27],
  notes: [
    N(1, 'Declares solve, which replays the list of operations.', 'A trie is a data structure, so it is tested by a sequence of calls and their answers.', 'Each operation is a pair [kind, word].', 'One function replaying the log; the original is a class with four methods sharing these walks.', 'Testing any data structure against a log of calls.'),
    N(2, 'Creates the root node with two counters.', 'pass counts words going through a node; end counts words finishing at it.', 'next maps a letter to a child node.', 'Two counters instead of a true/false flag, so duplicates and prefixes can be counted in O(1).', 'Counting words and prefixes in autocomplete or word games.'),
    N(3, 'Creates the list of numeric answers.', 'count and starts operations each produce one number.', 'Inserts and erases add nothing here.', 'Collecting answers to return, rather than printing them.', 'Replaying operations that answer questions.'),
    N(4, 'Applies the operations in order.', 'Each answer depends on the inserts and erases made before it.', 'Destructures each operation into kind and word.', 'One loop with one shared walk for all four kinds.', 'Replaying any log of operations.'),
    N(5, 'Starts every walk at the root.', 'Every word is a path from the root, one letter per edge.', 'node becomes null if the path breaks off.', 'null as "not found" lets the code after the walk tell the cases apart.', 'Walking a tree along a key.'),
    N(6, 'Follows the word one letter at a time.', 'Each letter is one step down the trie.', 'At most word-length steps, however many words are stored.', 'This is the trie’s strength: cost depends on the word, not the number of words.', 'Any per-character walk.'),
    N(7, 'Checks whether the next letter has a node.', 'If not, no stored word has this prefix.', 'One Map.has lookup per letter.', 'has keeps "missing" separate from "present"; testing get for undefined works too.', 'Child lookup in any tree keyed by symbols.'),
    N(8, 'For anything but insert, gives up when the path breaks.', 'Only insert may create nodes; a missing node means zero matches.', 'Sets node to null and leaves the letter loop.', 'Stopping early saves walking the rest of the word.', 'Read-only lookups and guarded deletes.'),
    N(9, 'For insert, creates the missing node with zero counts.', 'The word’s path must exist after it is inserted.', 'A fresh node: no children, pass 0, end 0.', 'Creating nodes only when needed lets shared prefixes reuse existing ones.', 'Insertion into any prefix tree.'),
    N(11, 'Moves down to the letter’s node.', 'The next letter is looked up from there.', 'After the loop, node is the word’s own node, or null.', 'One reference that walks, rather than recursion.', 'Descending a tree one level.'),
    N(12, 'For insert, counts one more word through this node.', 'pass at a node answers "how many words start with this prefix".', 'Incremented on every node of the path, below the root.', 'Updating while walking down; a later count needs no scan of the subtree.', 'Prefix counting with a trie.'),
    N(14, 'For insert, counts one more copy ending here.', 'end at the word’s node answers "how many times was this word inserted".', 'A counter, not a flag, so duplicates are counted.', 'A flag would lose the second copy of the same word.', 'Multisets of strings.'),
    N(15, 'count answers with the end counter of the word’s node.', 'That counter is exactly the number of copies of the word.', 'If the path broke off (node is null) the answer is 0.', 'Reading a stored counter is O(1) once the walk is done.', 'Exact-match counting.'),
    N(16, 'starts answers with the pass counter of the prefix’s node.', 'Every word with this prefix went through that node exactly once.', 'If the path broke off the answer is 0.', 'Precomputed pass counts avoid visiting the subtree below.', 'Autocomplete: "how many words start like this?".'),
    N(17, 'erase only acts if at least one copy is stored.', 'Erasing an absent word must not push any counter below the truth.', 'Checks node is not null and its end count is above 0.', 'Guarding first means the second walk can trust every node exists.', 'Safe deletion from a counted structure.'),
    N(18, 'Restarts at the root for the undo walk.', 'Every pass counter on the path must drop by one.', 'node is reused; the first walk only checked existence.', 'Two walks keep the check separate from the change, so a failed erase changes nothing.', 'Deleting from a prefix tree.'),
    N(19, 'Walks the word’s letters again.', 'The same path as the insert that added this copy.', 'Each letter’s node is known to exist after the check.', 'A plain loop; nodes with pass 0 are left in place rather than deleted.', 'Undoing a path update.'),
    N(20, 'Steps down to the next letter’s node.', 'Its pass counter is the next one to undo.', 'No has check is needed: the path was verified.', 'Skipping the check is safe only because of the guard above.', 'Descending a known path.'),
    N(21, 'One word fewer passes through this node.', 'Prefix counts must stop including the erased copy.', 'Decrements pass on every node of the path.', 'Leaving empty nodes keeps erase simple; pruning them saves memory.', 'Keeping prefix counters correct after deletes.'),
    N(23, 'One copy fewer ends at the word’s node.', 'count of this word must drop by one.', 'After the loop, node is the word’s own node.', 'Decrementing rather than clearing removes exactly one copy.', 'Removing one item from a multiset.'),
    N(26, 'Returns all the answers.', 'They are the trie’s observable behaviour.', 'One number per count or starts operation.', 'Returning numbers lets the tests compare them with the oracle.', 'End of an operation replay.'),
  ],
  complexity: { time: 'O(L) per operation', space: 'O(total letters inserted)', reason: 'Each operation walks at most L nodes (two walks for an erase), with an O(1) map lookup each; each inserted letter creates at most one node.' },
  teaching: {
    statement: 'Build a word store that supports four operations: insert a word (duplicates allowed), count how many copies of a word are stored, count how many stored words start with given letters, and erase one copy of a word. Replay a list of operations and report the answer of every count.',
    inputFormat: 'A list of operations, one per line: "insert w", "count w" (copies equal to w), "starts p" (words starting with p) or "erase w".',
    outputFormat: 'The numbers produced by the count and starts operations, in order.',
    intuition: 'In a trie every word with a given prefix passes through that prefix’s node. Keep two counters on each node — how many words pass through, how many end here — and every question becomes one walk and one read.',
    bruteForce: 'Keep every inserted word in a list and scan the whole list for each count or erase. Correct, but each operation costs (number of words) × (word length).',
    optimal: 'A trie whose nodes carry pass and end counters: insert adds one to both along the path, erase subtracts, and the two count questions read one counter after an O(L) walk.',
    edgeCases: ['Erasing a word that was never inserted (or whose copies are all gone) must change nothing.', 'The same word inserted twice is counted twice, and one erase leaves one copy.', 'A prefix that breaks off part way gives 0 for both counts.'],
    mistakes: ['Using a true/false end flag, which loses duplicate copies.', 'Decrementing counters for an erase of a word that is not stored, driving them wrong or negative.', 'Counting words with a prefix by visiting the subtree instead of reading the pass counter.'],
    hints: ['What single number at a prefix’s node would answer "how many words start like this"?', 'How can one node remember that the same word was inserted three times?', 'Before an erase changes anything, what should it check?'],
    interview: 'Describe the node (children, pass, end), walk through insert and erase with a duplicate word, explain why erase checks first, and mention that empty nodes can be pruned to save memory.',
  },
  examples: [
    { name: 'Duplicates and prefixes', raw: { ops: 'insert sea\ninsert sea\ninsert seal\ncount sea\nstarts se\ncount se' }, why: '"sea" is stored twice; all three words start with "se"; "se" itself was never inserted.' },
    { name: 'Erase one copy', raw: { ops: 'insert kite\ninsert kite\ninsert kin\nerase kite\ncount kite\nstarts ki\nerase kit\nstarts ki' }, why: 'One erase removes one copy of "kite"; erasing "kit" (only a prefix) changes nothing.' },
    { name: 'Broken paths', raw: { ops: 'count fog\ninsert fig\nstarts fo\nerase fox\nstarts f' }, why: 'A count before any insert is 0; "fo" and "fox" break off after "f", so the erase does nothing.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, C_MAX_OPS);
    const w = () => Array.from({ length: randInt(rand, 1, 3) }, () => 'ab'[randInt(rand, 0, 1)] ?? 'a').join('');
    const kinds: CKind[] = ['insert', 'insert', 'count', 'starts', 'erase'];
    return { ops: Array.from({ length: n }, () => `${kinds[randInt(rand, 0, 4)] ?? 'insert'} ${w()}`).join('\n') };
  },
};

/* ------------------------------------------------------------------------------------------ */
/* 480 — Longest word whose every prefix is also in the list                                   */
/* ------------------------------------------------------------------------------------------ */

interface WordsIn {
  readonly words: string[];
}

const LW_MAX = 8;

function parseWords(raw: string | undefined): Parsed<string[]> {
  const parts = (raw ?? '')
    .split(/[\s,]+/)
    .map((p) => p.trim().toLowerCase())
    .filter((p) => p.length > 0);
  if (parts.length === 0) return err('words', 'Enter at least one word, e.g. "r, ro, rod".');
  if (parts.length > LW_MAX) return err('words', `${String(parts.length)} words is over the limit of ${String(LW_MAX)}.`);
  const bad = parts.find((p) => !/^[a-z]{1,5}$/.test(p));
  if (bad !== undefined) return err('words', `"${bad}" should be 1–5 letters a–z.`);
  return { ok: true, input: parts };
}

const longestListing = `function solve({ words }) {
  const root = { next: new Map(), end: false };
  for (const w of words) {
    let node = root;
    for (const ch of w) {
      if (!node.next.has(ch)) node.next.set(ch, { next: new Map(), end: false });
      node = node.next.get(ch);
    }
    node.end = true;
  }
  let best = '';
  for (const w of words) {
    let node = root, ok = true;
    for (const ch of w) {
      node = node.next.get(ch);
      if (!node.end) { ok = false; break; }
    }
    if (!ok) continue;
    if (w.length > best.length || (w.length === best.length && w < best)) best = w;
  }
  return best === '' ? 'None' : best;
}`;

const longestBruteListing = `function solve({ words }) {
  let best = '';
  for (const w of words) {
    let ok = true;
    for (let len = 1; len < w.length && ok; len++) {
      ok = words.includes(w.slice(0, len));
    }
    if (!ok) continue;
    if (w.length > best.length || (w.length === best.length && w < best)) best = w;
  }
  return best === '' ? 'None' : best;
}`;

const longestBrute: Approach<WordsIn, string> = {
  key: 'brute',
  name: 'Look up every prefix of every word in the list',
  idea: 'For each word, cut off its prefixes one length at a time and search the whole list for each one. A word qualifies when every prefix is found; keep the longest, smallest on ties. Each lookup scans the list, so the cost is about (total letters) × (number of words) × (word length).',
  listing: longestBruteListing,
  syntaxLines: [7, 10, 12],
  notes: [
    N(1, 'Declares solve, which takes the list of words.', 'The playground and the tests call solve with the parsed words.', 'The words are only read, never changed.', 'A plain function; nothing needs to be stored between calls.', 'Any question about a list of strings.'),
    N(2, 'Starts with no answer found.', 'The empty string is shorter than any real word, so the first qualifying word replaces it.', 'best stays empty if nothing qualifies.', 'An empty string as "nothing yet" avoids a separate flag.', 'Keeping a running best.'),
    N(3, 'Tries every word as a candidate.', 'Any word in the list might be the answer.', 'One pass over the list, in the given order.', 'Sorting first could stop early, but a plain pass keeps the idea clear.', 'Checking each candidate against a rule.'),
    N(4, 'Assumes the word qualifies until a prefix is missing.', 'One missing prefix is enough to reject it.', 'ok turns false at the first missing prefix.', 'A flag lets the loop stop early through its own condition.', 'All-of checks with an early stop.'),
    N(5, 'Takes each proper prefix, shortest first.', 'The word itself is in the list, so only shorter prefixes need checking.', 'len runs from 1 up to the word length minus 1, while ok holds.', 'Shortest first finds a missing one-letter start quickly.', 'Enumerating the prefixes of a string.'),
    N(6, 'Searches the whole list for this prefix.', 'The prefix must itself be one of the words.', 'includes scans every word, so each lookup costs a full pass.', 'A Set would make lookups O(1); a trie answers all prefixes in one walk.', 'Membership tests in an unindexed list.'),
    N(8, 'Skips words with a missing prefix.', 'They cannot be the answer.', 'continue moves on to the next word.', 'An early continue keeps the comparison below simple.', 'Filtering candidates.'),
    N(9, 'Keeps the word if it beats the best so far.', 'Longer wins; on equal length the alphabetically smaller wins.', 'String < compares letter by letter in alphabet order.', 'Encoding both rules in one test makes the input order irrelevant.', 'Best-so-far with a tie-break.'),
    N(11, 'Returns the answer, or "None" if no word qualified.', 'The problem asks for the text "None" when there is no such word.', 'best is still empty only if no word passed.', 'Converting at the end keeps the loop free of special cases.', 'Reporting "not found" as text.'),
  ],
  complexity: { time: 'O(n² × L²)', space: 'O(L)', reason: 'Each of the n words has up to L prefixes; each prefix is compared against all n words at up to L letters each. Only one prefix string is held at a time.' },
  run({ words }, t) {
    let best = '';
    t.emit('best', 2, 'No qualifying word yet; best is empty.', listPic(words), [['best', '""']]);
    for (let i = 0; i < words.length; i++) {
      const w = words[i] ?? '';
      t.emit('word', 3, `Candidate: "${w}".`, listPic(words, i), [['w', w]]);
      let ok = true;
      t.emit('ok', 4, 'Assume every prefix is present until one is missing.', listPic(words, i), [['ok', ok]]);
      for (let len = 1; len < w.length && ok; len++) {
        const pre = w.slice(0, len);
        t.emit('len', 5, `Prefix of length ${String(len)}: "${pre}".`, listPic(words, i), [['len', len]]);
        const at = words.indexOf(pre);
        ok = at !== -1;
        t.emit('look', 6, ok ? `"${pre}" is in the list (row ${String(at)}).` : `"${pre}" is not in the list, so "${w}" fails.`, listPic(words, ok ? at : null, ok), [['ok', ok]]);
      }
      if (!ok) {
        t.emit('skip', 8, `"${w}" is missing a prefix; skip it.`, listPic(words, i, false));
        continue;
      }
      t.emit('pass', 8, `Every prefix of "${w}" is present.`, listPic(words, i, true));
      const better = w.length > best.length || (w.length === best.length && w < best);
      if (better) best = w;
      t.emit('compare', 9, better ? `"${w}" beats the best so far; best = "${w}".` : `"${w}" does not beat "${best}" (longer wins, then alphabetical).`, listPic(words, i), [['best', best]]);
    }
    const ans = best === '' ? 'None' : best;
    t.emit('done', 11, best === '' ? 'No word has all its prefixes in the list: answer "None".' : `The answer is "${ans}".`, listPic(words), [['answer', ans]]);
    return ans;
  },
};

export const longestWordAllPrefixes: AlgorithmDef<WordsIn, string> = {
  id: 'longest-word-all-prefixes',
  title: 'Longest word with all prefixes',
  source: credit(191, 'Longest Word with All Prefixes', 480, 'longest-word-with-all-prefixes'),
  family: 'trie',
  catalogueIds: ['t0191'],
  optimalName: 'Insert every word into a trie, then walk each word checking end marks',
  approaches: [longestBrute],
  fields: [{ name: 'words', label: 'Words', hint: 'Lowercase words, commas or spaces between. Up to 8, each 1–5 letters.' }],
  limits: `1–${String(LW_MAX)} words of 1–5 letters a–z. (The original allows up to 100,000 letters in total; Odyssey keeps it small so every step can be drawn.)`,
  parse(raw) {
    const words = parseWords(raw['words']);
    return words.ok ? { ok: true, input: { words: words.input } } : words;
  },
  run({ words }, t) {
    const b = new TrieBoard();
    t.emit('root', 2, 'The root is the empty prefix; each node will be marked when a word ends there.', b.pic());
    for (const w of words) {
      b.word = w;
      b.at = null;
      b.path = [0];
      t.emit('insert', 3, `Insert "${w}" into the trie.`, b.pic(), [['w', w]]);
      let node = 0;
      t.emit('start', 4, 'Start at the root.', b.pic());
      for (let k = 0; k < w.length; k++) {
        const ch = w[k] ?? '';
        b.at = k;
        t.emit('letter', 5, `Next letter of "${w}": "${ch}".`, b.pic(), [['ch', ch]]);
        let next = b.child(node, ch);
        const made = next === undefined;
        if (next === undefined) next = b.add(node, ch);
        t.emit('child', 6, made ? `No child "${ch}" yet: create it.` : `The child "${ch}" already exists: reuse it.`, b.pic(), [['ch', ch]]);
        node = next;
        b.get(node).prefix++;
        b.path = [...b.path, node];
        t.emit('down', 7, `Move down to "${w.slice(0, k + 1)}".`, b.pic());
      }
      b.at = null;
      b.get(node).end = 1;
      t.emit('end', 9, `Mark "${w}" as a complete word.`, b.pic(), [['w', w]]);
    }
    let best = '';
    t.emit('best', 11, 'All words are in the trie. No qualifying word yet; best is empty.', b.pic(), [['best', '""']]);
    for (const w of words) {
      b.word = w;
      b.at = null;
      b.path = [0];
      t.emit('check', 12, `Check "${w}": is every prefix a word?`, b.pic(), [['w', w]]);
      let node = 0;
      let ok = true;
      t.emit('start2', 13, 'Start at the root, assuming the word qualifies.', b.pic(), [['ok', ok]]);
      for (let k = 0; k < w.length; k++) {
        const ch = w[k] ?? '';
        b.at = k;
        t.emit('letter2', 14, `Next letter of "${w}": "${ch}".`, b.pic(), [['ch', ch]]);
        node = b.child(node, ch) ?? 0;
        b.path = [...b.path, node];
        t.emit('down2', 15, `Down to "${w.slice(0, k + 1)}" (it exists: every word was inserted).`, b.pic());
        if (b.get(node).end === 0) {
          ok = false;
          t.emit('gap', 16, `"${w.slice(0, k + 1)}" is not a word in the list, so "${w}" fails.`, b.pic(), [['ok', ok]]);
          break;
        }
        t.emit('mark', 16, `"${w.slice(0, k + 1)}" is a word: keep going.`, b.pic(), [['ok', ok]]);
      }
      b.at = null;
      if (!ok) {
        t.emit('skip', 18, `Skip "${w}": it cannot be the answer.`, b.pic());
        continue;
      }
      t.emit('pass', 18, `Every prefix of "${w}" is a word.`, b.pic());
      const better = w.length > best.length || (w.length === best.length && w < best);
      if (better) best = w;
      t.emit('compare', 19, better ? `"${w}" beats the best so far; best = "${w}".` : `"${w}" does not beat "${best}" (longer wins, then alphabetical).`, b.pic(), [['best', best]]);
    }
    const ans = best === '' ? 'None' : best;
    b.answers = [ans];
    b.word = '';
    b.path = [];
    t.emit('done', 21, best === '' ? 'No word has all its prefixes in the list: answer "None".' : `The answer is "${ans}".`, b.pic(), [['answer', ans]]);
    return ans;
  },
  oracle({ words }) {
    // Sort by length (longest first), then alphabetically; the first word whose prefixes are all in a set wins.
    const have = new Set(words);
    const order = [...new Set(words)].sort((a, c) => c.length - a.length || (a < c ? -1 : a > c ? 1 : 0));
    for (const w of order) {
      let all = true;
      for (let k = 1; k < w.length; k++) if (!have.has(w.slice(0, k))) all = false;
      if (all) return w;
    }
    return 'None';
  },
  format: (o) => o,
  listing: longestListing,
  syntaxLines: [8, 10, 17, 20, 22],
  notes: [
    N(1, 'Declares solve, which takes the list of words.', 'The playground and the tests call solve with the parsed words.', 'The words are only read; the trie is built from them.', 'A plain function; the trie lives only for this call.', 'Any question about the prefixes of many strings.'),
    N(2, 'Creates the root of the trie.', 'The root is the empty prefix that every word starts from.', 'next maps a letter to a child; end marks a complete word.', 'A Map per node handles any alphabet; a 26-slot array is a little faster for lowercase only.', 'Prefix questions over a set of words.'),
    N(3, 'Inserts every word, one at a time.', 'The prefix checks later need all words in place first.', 'A word’s position in the list does not matter.', 'Two passes (build, then check) because a prefix may appear later in the list.', 'Building an index before querying it.'),
    N(4, 'Starts each insert at the root.', 'Every word is a path from the root, one letter per edge.', 'node walks down as letters are read.', 'One walking reference instead of recursion.', 'Walking a tree along a key.'),
    N(5, 'Reads the word one letter at a time.', 'Each letter is one step down the trie.', 'At most word-length steps.', 'Iterating the string directly with for...of.', 'Any per-character walk.'),
    N(6, 'Creates the letter’s node if it is missing.', 'Words sharing a start share the nodes of that start.', 'A new node has no children and is not a word end.', 'Creating only on demand keeps the trie as small as the words allow.', 'Insertion into any prefix tree.'),
    N(7, 'Moves down to the letter’s node.', 'The next letter continues from there.', 'After the loop, node is the word’s last node.', 'One reference that walks, rather than recursion.', 'Descending a tree one level.'),
    N(9, 'Marks the end of the word.', 'Later checks ask whether each prefix is itself a word.', 'end becomes true on the word’s last node.', 'A flag is enough: how many copies exist does not matter here.', 'Telling words apart from mere prefixes.'),
    N(11, 'Starts with no answer found.', 'Any qualifying word is longer than the empty string.', 'best stays empty if nothing qualifies.', 'An empty string as "nothing yet" avoids a separate flag.', 'Keeping a running best.'),
    N(12, 'Checks every word as a candidate.', 'Any word in the list might be the answer.', 'One walk per word.', 'Checking all words keeps the tie rule simple; a DFS over end-marked nodes also works.', 'Testing each candidate against a rule.'),
    N(13, 'Starts at the root, assuming the word qualifies.', 'One missing prefix is enough to reject it.', 'ok turns false at the first prefix that is not a word.', 'A flag lets the code after the loop tell the two outcomes apart.', 'All-of checks with an early stop.'),
    N(14, 'Reads the word one letter at a time.', 'Each step down is one longer prefix of the word.', 'Each prefix is checked in O(1) on arrival.', 'Walking once checks all prefixes together, instead of one lookup each.', 'Checking every prefix of a string.'),
    N(15, 'Moves to the next letter’s node.', 'That node stands for the next prefix of the word.', 'The node always exists, because the word itself was inserted.', 'No has() check is needed here, unlike a general search.', 'Descending a known path.'),
    N(16, 'Rejects the word if this prefix is not a word.', 'Every prefix, the word itself included, must be in the list.', 'The end mark tells whether some word stops at this node.', 'Stopping at the first gap saves the rest of the walk.', 'Validating a chain of prefixes.'),
    N(18, 'Skips words that failed the check.', 'They cannot be the answer.', 'continue moves on to the next candidate.', 'An early continue keeps the comparison below simple.', 'Filtering candidates.'),
    N(19, 'Keeps the word if it beats the best so far.', 'Longer wins; on equal length the alphabetically smaller wins.', 'String < compares letter by letter in alphabet order.', 'Both rules in one test make the input order irrelevant.', 'Best-so-far with a tie-break.'),
    N(21, 'Returns the answer, or "None" if no word qualified.', 'The problem asks for the text "None" when there is no such word.', 'best is still empty only if no word passed.', 'Converting at the end keeps the loop free of special cases.', 'Reporting "not found" as text.'),
  ],
  complexity: { time: 'O(total letters)', space: 'O(total letters)', reason: 'Building the trie touches each letter once, and checking walks each word once more with an O(1) end test per letter; the trie has at most one node per letter.' },
  teaching: {
    statement: 'Given a list of lowercase words, find the longest word such that every prefix of it (every start of it, including one letter) is also a word in the list. If several qualify with the same length, return the alphabetically smallest. If none qualifies, return "None".',
    inputFormat: 'A list of lowercase words, separated by commas or spaces.',
    outputFormat: 'The qualifying word, or the text None.',
    intuition: 'Put every word into a trie and mark where words end. A word qualifies exactly when every node on its path is marked — so one walk per word checks all of its prefixes at once.',
    bruteForce: 'For each word, take every prefix and search the whole list for it. Correct, but each prefix lookup scans the list again.',
    optimal: 'Build a trie of all the words, then walk each word and stop at the first unmarked node; keep the longest passing word, smallest alphabetically on ties.',
    edgeCases: ['No one-letter word in the list means no word can qualify: answer "None".', 'Two qualifying words of the same length: the alphabetically smaller one wins.', 'A word missing only one middle prefix (such as "rop" for "rope") does not qualify.'],
    mistakes: ['Checking the prefixes while inserting, before later words (which may be the missing prefixes) are in the trie.', 'Forgetting the tie rule and returning whichever longest word came first.', 'Returning an empty string instead of "None".'],
    hints: ['Which nodes on a word’s path must be word ends for it to qualify?', 'Must all words be inserted before checking any of them?', 'How do you compare two words of the same length alphabetically?'],
    interview: 'Explain the two passes (build then check), why one walk checks every prefix, the tie rule, and mention the DFS alternative that only descends through end-marked nodes.',
  },
  examples: [
    { name: 'Tie on length', raw: { words: 'tomb, t, to, tom, ta, tam, tame' }, why: '"tomb" and "tame" both have every prefix present; they tie on length, so the alphabetically smaller "tame" wins.' },
    { name: 'No one-letter word', raw: { words: 'be, bee, bed' }, why: '"b" is missing, so no word qualifies: the answer is "None".' },
    { name: 'Missing middle prefix', raw: { words: 'rope, r, ro, rod, ro' }, why: '"rope" lacks "rop", so the shorter "rod" wins; "ro" appears twice.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, LW_MAX);
    const w = () => Array.from({ length: randInt(rand, 1, 4) }, () => 'ab'[randInt(rand, 0, 1)] ?? 'a').join('');
    return { words: Array.from({ length: n }, w).join(', ') };
  },
};

/* ------------------------------------------------------------------------------------------ */
/* 481 — Number of distinct substrings (the empty substring counts, as on TUF)                 */
/* ------------------------------------------------------------------------------------------ */

interface TextIn {
  readonly s: string;
}

const DS_MAX = 9;

const distinctListing = `function solve({ s }) {
  const root = new Map();
  let count = 1;
  for (let i = 0; i < s.length; i++) {
    let node = root;
    for (let j = i; j < s.length; j++) {
      if (!node.has(s[j])) {
        node.set(s[j], new Map());
        count++;
      }
      node = node.get(s[j]);
    }
  }
  return count;
}`;

const distinctBruteListing = `function solve({ s }) {
  const seen = new Set(['']);
  for (let i = 0; i < s.length; i++) {
    for (let j = i + 1; j <= s.length; j++) {
      seen.add(s.slice(i, j));
    }
  }
  return seen.size;
}`;

const distinctBrute: Approach<TextIn, number> = {
  key: 'brute',
  name: 'Cut out every substring and keep a set of them',
  idea: 'Every substring is s.slice(i, j) for some start i and end j. Cut out all of them and drop them into a set, which keeps one copy of each; the set’s size (with the empty string included) is the answer. There are about n²/2 substrings, each up to n letters long to build and hash, so time and memory grow like n³.',
  listing: distinctBruteListing,
  syntaxLines: [6, 7, 9],
  notes: [
    N(1, 'Declares solve, which takes the string.', 'The playground and the tests call solve with the parsed text.', 'The string is only read.', 'A plain function; nothing outlives the call.', 'Counting questions over one string.'),
    N(2, 'Creates a set that already holds the empty substring.', 'The problem counts the empty substring as one of the distinct substrings.', 'A Set keeps exactly one copy of each value added.', 'Seeding it with "" is simpler than adding 1 at the end and easy to explain.', 'De-duplicating values while collecting them.'),
    N(3, 'Picks where a substring starts.', 'Every substring begins at some index.', 'i runs over every index of s.', 'Fixing the start first lets the inner loop extend the end.', 'Enumerating all substrings.'),
    N(4, 'Picks where it ends (one past its last letter).', 'Each end gives a different substring from that start.', 'j runs from i + 1 up to the string’s length.', 'slice’s end is exclusive, so j may equal s.length.', 'Enumerating ranges with exclusive ends.'),
    N(5, 'Cuts out the substring and adds it to the set.', 'Repeated substrings are kept only once.', 'slice copies up to n letters; the set hashes them.', 'Building each text costs O(n): this is what makes the method O(n³).', 'Collecting distinct pieces of a string.'),
    N(8, 'Returns how many distinct substrings were seen.', 'The set’s size counts each distinct value once.', 'The empty string added at the start is included.', 'Reading size is O(1); no second pass is needed.', 'Counting distinct values.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(n³)', reason: 'About n²/2 substrings are cut out, each costing up to n letters to copy and hash, and the set may store them all.' },
  run({ s }, t) {
    const seen: string[] = [''];
    const has = new Set<string>(['']);
    t.emit('init', 2, 'The set starts with the empty substring, which the problem counts.', listPic(seen, 0, true), [['size', 1]]);
    for (let i = 0; i < s.length; i++) {
      t.emit('i', 3, `Substrings starting at index ${String(i)} ("${s[i] ?? ''}…").`, listPic(seen), [['i', i]]);
      for (let j = i + 1; j <= s.length; j++) {
        const sub = s.slice(i, j);
        t.emit('j', 4, `End just after index ${String(j - 1)}: the substring is "${sub}".`, listPic(seen), [['i', i], ['j', j]]);
        const fresh = !has.has(sub);
        if (fresh) {
          has.add(sub);
          seen.push(sub);
        }
        const at = seen.indexOf(sub);
        t.emit('add', 5, fresh ? `"${sub}" is new: the set grows to ${String(seen.length)}.` : `"${sub}" is already in the set; the size stays ${String(seen.length)}.`, listPic(seen, at, !fresh), [['size', seen.length]]);
      }
    }
    t.emit('done', 8, `The set holds ${plural(seen.length, 'distinct substring')}, the empty one included.`, listPic(seen), [['answer', seen.length]]);
    return seen.length;
  },
};

export const distinctSubstrings: AlgorithmDef<TextIn, number> = {
  id: 'distinct-substrings',
  title: 'Number of distinct substrings',
  source: credit(145, 'Number of distinct substrings in a string', 481, 'number-of-distinct-substrings-in-a-string'),
  family: 'trie',
  catalogueIds: ['t0145'],
  optimalName: 'Insert every suffix into a trie and count the new nodes',
  approaches: [distinctBrute],
  fields: [{ name: 's', label: 'Text', hint: `Lowercase letters a–z, 1–${String(DS_MAX)} of them.` }],
  limits: `1–${String(DS_MAX)} lowercase letters. (The original allows up to 1,000; Odyssey keeps it short because the trie has up to n(n+1)/2 nodes to draw.)`,
  parse(raw) {
    const s = wordField(raw['s'], 's', { min: 1, max: DS_MAX, alphabet: /^[a-z]+$/, describe: 'lowercase letters a–z' });
    return s.ok ? { ok: true, input: { s: s.input } } : s;
  },
  run({ s }, t) {
    const b = new TrieBoard();
    let count = 1;
    b.word = s;
    t.emit('root', 2, 'An empty trie. Its root stands for the empty substring.', b.pic());
    t.emit('count', 3, 'count = 1: the empty substring is counted (the root).', b.pic(), [['count', count]]);
    for (let i = 0; i < s.length; i++) {
      b.word = s.slice(i);
      b.at = null;
      b.path = [0];
      t.emit('suffix', 4, `Insert the suffix starting at index ${String(i)}: "${s.slice(i)}".`, b.pic(), [['i', i]]);
      let node = 0;
      t.emit('start', 5, 'Start at the root for this suffix.', b.pic());
      for (let j = i; j < s.length; j++) {
        const ch = s[j] ?? '';
        b.at = j - i;
        t.emit('letter', 6, `Letter "${ch}" at index ${String(j)}: the substring "${s.slice(i, j + 1)}".`, b.pic(), [['j', j]]);
        let next = b.child(node, ch);
        if (next === undefined) {
          t.emit('new', 7, `No child "${ch}" here: "${s.slice(i, j + 1)}" has not been seen before.`, b.pic(), [['ch', ch]]);
          next = b.add(node, ch);
          b.get(next).end = 1;
          t.emit('create', 8, `Create the node for "${s.slice(i, j + 1)}".`, b.pic(), [['ch', ch]]);
          count++;
          t.emit('inc', 9, `A new distinct substring: count = ${String(count)}.`, b.pic(), [['count', count]]);
        } else {
          t.emit('seen', 7, `The child "${ch}" exists: "${s.slice(i, j + 1)}" was already counted.`, b.pic(), [['ch', ch]]);
        }
        node = next;
        b.get(node).prefix++;
        b.path = [...b.path, node];
        t.emit('down', 11, `Move down to "${s.slice(i, j + 1)}".`, b.pic());
      }
    }
    b.at = null;
    b.path = [];
    b.answers = [String(count)];
    t.emit('done', 14, `Every node is one distinct substring, the root being the empty one: ${String(count)} in all.`, b.pic(), [['answer', count]]);
    return count;
  },
  oracle({ s }) {
    // Sort the suffixes; each suffix adds its length minus what it shares with the previous one. Plus 1 for "".
    const suf = Array.from({ length: s.length }, (_, i) => s.slice(i)).sort();
    let total = 1;
    for (let k = 0; k < suf.length; k++) {
      const a = suf[k] ?? '';
      const p = k === 0 ? '' : suf[k - 1] ?? '';
      let lcp = 0;
      while (lcp < a.length && lcp < p.length && a[lcp] === p[lcp]) lcp++;
      total += a.length - lcp;
    }
    return total;
  },
  format: (o) => String(o),
  listing: distinctListing,
  syntaxLines: [10, 12, 13, 15],
  notes: [
    N(1, 'Declares solve, which takes the string.', 'The playground and the tests call solve with the parsed text.', 'The string is only read; a trie is built from it.', 'A plain function; the trie lives only for this call.', 'Counting questions over one string.'),
    N(2, 'Creates the root of the trie.', 'Every substring is a prefix of some suffix, so a trie of suffixes holds them all.', 'Each node is a Map from a letter to a child node.', 'A bare Map per node: no end flag is needed, since every node counts.', 'Indexing all substrings of a string.'),
    N(3, 'Starts the count at 1.', 'The problem counts the empty substring, which the root stands for.', 'Each new node created below adds one more.', 'Starting at 1 is clearer than adding 1 at the end.', 'Counting with an agreed base case.'),
    N(4, 'Takes each suffix in turn, by its start index.', 'Every substring starts somewhere, so it is a prefix of the suffix from there.', 'i runs over every index of s.', 'Suffixes are the classic way to reach all substrings without listing them.', 'Suffix tries and suffix structures.'),
    N(5, 'Starts this suffix’s walk at the root.', 'Its prefixes are walked from the empty substring upwards.', 'node moves down one letter at a time.', 'One walking reference instead of recursion.', 'Walking a tree along a key.'),
    N(6, 'Extends the substring by one letter.', 'Each step down is the next longer substring starting at i.', 'j runs from i to the end of s.', 'Extending in place costs O(1) per substring, not O(n) like slicing.', 'Enumerating substrings by start then length.'),
    N(7, 'Checks whether this substring has a node yet.', 'A missing node means this substring has never been seen.', 'One Map.has lookup.', 'The trie de-duplicates for free: equal substrings land on the same node.', 'Detecting first occurrences.'),
    N(8, 'Creates the node for the new substring.', 'Later suffixes that repeat it will find this node.', 'A fresh empty Map for its children.', 'Creating only on demand keeps one node per distinct substring.', 'Insertion into any prefix tree.'),
    N(9, 'Counts the new distinct substring.', 'Each new node is exactly one substring not seen before.', 'count rises by one per node created.', 'Counting at creation avoids a separate pass over the trie.', 'Counting distinct items as they are added.'),
    N(11, 'Moves down to the node for this substring.', 'The next letter extends the substring from there.', 'Works the same whether the node was just made or already existed.', 'One reference that walks, rather than recursion.', 'Descending a tree one level.'),
    N(14, 'Returns the number of distinct substrings.', 'It equals the number of nodes, the root included.', 'count has grown once per created node.', 'Returning a number, as the problem asks.', 'End of a counting pass.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'There are n suffixes with up to n letters each, and every letter costs one O(1) lookup; the trie can have up to n(n+1)/2 nodes. (A suffix automaton or suffix array does better; the trie is the step before them.)' },
  teaching: {
    statement: 'Given a string of lowercase letters, count how many different substrings it has. A substring is a run of consecutive letters; equal runs at different places count once. The empty substring counts too.',
    inputFormat: 'One lowercase string.',
    outputFormat: 'One number: the count of distinct substrings, the empty one included.',
    intuition: 'Every substring is the start of some suffix. Put all suffixes into a trie: equal substrings land on the same node, so the number of nodes (the root being the empty substring) is the answer.',
    bruteForce: 'Cut out every substring with slice and put it in a set; the set’s size plus the empty substring is the answer. That builds about n²/2 strings of up to n letters, so O(n³).',
    optimal: 'Insert each suffix into a trie and count the nodes created; start the count at 1 for the empty substring. O(n²) time.',
    edgeCases: ['A one-letter string has 2 distinct substrings: the letter and the empty one.', 'All letters equal ("zzzz"): only one substring of each length, so n + 1 in total.', 'All letters different: every one of the n(n+1)/2 substrings is distinct, plus the empty one.'],
    mistakes: ['Forgetting the empty substring, which this problem counts (answer off by one).', 'Counting every substring occurrence instead of distinct ones.', 'Building a new string for every substring, which costs O(n³).'],
    hints: ['Every substring is the start of which suffix?', 'If two substrings are equal, where would they end up in a trie of suffixes?', 'Which node stands for the empty substring?'],
    interview: 'State the suffix-trie idea, why node count equals distinct substrings, the empty-substring convention, the O(n²) cost, and mention that suffix arrays or automata reach O(n log n) or O(n).',
  },
  examples: [
    { name: 'A palindrome', raw: { s: 'kayak' }, why: 'Letters and short runs repeat ("k", "a", "ak"…), so only 13 of the 15 non-empty substrings are distinct: 14 with the empty one.' },
    { name: 'One letter', raw: { s: 'q' }, why: 'The smallest case: "q" and the empty substring.' },
    { name: 'All the same letter', raw: { s: 'zzzz' }, why: 'Only one substring per length (z, zz, zzz, zzzz), plus the empty one: 5.' },
    { name: 'All different', raw: { s: 'wxyz' }, why: 'All 10 non-empty substrings are distinct: 11.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, DS_MAX);
    const alpha = rand() < 0.5 ? 'ab' : 'abc';
    return { s: Array.from({ length: n }, () => alpha[randInt(rand, 0, alpha.length - 1)] ?? 'a').join('') };
  },
};

/* ------------------------------------------------------------------------------------------ */
/* Bit tries (482, 483): numbers 0–63, stored as 6-bit paths, highest bit first                */
/* ------------------------------------------------------------------------------------------ */

const BITS = 6;
const bin = (x: number): string => x.toString(2).padStart(BITS, '0');

/** Traces the insert loop of a bit trie; `L` gives the listing lines of loop, bit, create-if-missing, step down. */
function insertBits(b: TrieBoard, x: number, t: Tracer, L: { loop: number; bit: number; make: number; down: number }): void {
  b.word = bin(x);
  b.path = [0];
  let node = 0;
  for (let k = 0; k < BITS; k++) {
    const bb = BITS - 1 - k;
    b.at = k;
    t.emit('bit-loop', L.loop, `Bit ${String(bb)} (worth ${String(1 << bb)}) of ${String(x)} = ${bin(x)}.`, b.pic(), [['b', bb]]);
    const bit = (x >> bb) & 1;
    t.emit('bit', L.bit, `That bit of ${String(x)} is ${String(bit)}.`, b.pic(), [['bit', bit]]);
    let next = b.child(node, String(bit));
    const made = next === undefined;
    if (next === undefined) next = b.add(node, String(bit));
    t.emit('child', L.make, made ? `No child ${String(bit)} here yet: create it.` : `Child ${String(bit)} already exists: share it.`, b.pic(), [['bit', bit]]);
    node = next;
    b.get(node).prefix++;
    b.path = [...b.path, node];
    t.emit('down', L.down, `Move down to the node for the bits ${bin(x).slice(0, k + 1)}.`, b.pic());
  }
  b.get(node).end++;
  b.at = null;
}

/** Traces the greedy query loop; returns the best XOR of x with any stored number. */
function queryBits(b: TrieBoard, x: number, t: Tracer, L: { loop: number; want: number; take: number; other: number }): number {
  b.word = bin(x);
  b.path = [0];
  let node = 0;
  let xor = 0;
  for (let k = 0; k < BITS; k++) {
    const bb = BITS - 1 - k;
    b.at = k;
    t.emit('q-loop', L.loop, `Bit ${String(bb)} (worth ${String(1 << bb)}); XOR so far ${String(xor)}.`, b.pic(), [['b', bb], ['xor', xor]]);
    const want = 1 - ((x >> bb) & 1);
    t.emit('want', L.want, `${String(x)} has ${String(1 - want)} here, so a ${String(want)} would make this XOR bit 1.`, b.pic(), [['want', want]]);
    const opp = b.child(node, String(want));
    if (opp !== undefined) {
      xor |= 1 << bb;
      node = opp;
      b.path = [...b.path, node];
      t.emit('take', L.take, `Child ${String(want)} exists: take it and gain ${String(1 << bb)}; XOR = ${String(xor)}.`, b.pic(), [['xor', xor]]);
    } else {
      node = b.child(node, String(1 - want)) ?? 0;
      b.path = [...b.path, node];
      t.emit('other', L.other, `No child ${String(want)}: follow ${String(1 - want)}, this XOR bit stays 0.`, b.pic(), [['xor', xor]]);
    }
  }
  b.at = null;
  return xor;
}

/* ------------------------------------------------------------------------------------------ */
/* 482 — Maximum XOR of two numbers in an array                                                */
/* ------------------------------------------------------------------------------------------ */

interface NumsIn {
  readonly nums: number[];
}

const MX_MAX = 8;

const maxXorListing = `function solve({ nums }) {
  const BITS = 6;
  const root = [null, null];
  for (const x of nums) {
    let node = root;
    for (let b = BITS - 1; b >= 0; b--) {
      const bit = (x >> b) & 1;
      if (!node[bit]) node[bit] = [null, null];
      node = node[bit];
    }
  }
  let best = 0;
  for (const x of nums) {
    let node = root, xor = 0;
    for (let b = BITS - 1; b >= 0; b--) {
      const want = 1 - ((x >> b) & 1);
      if (node[want]) { xor |= 1 << b; node = node[want]; }
      else node = node[1 - want];
    }
    best = Math.max(best, xor);
  }
  return best;
}`;

const maxXorBruteListing = `function solve({ nums }) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      best = Math.max(best, nums[i] ^ nums[j]);
    }
  }
  return best;
}`;

const maxXorBrute: Approach<NumsIn, number> = {
  key: 'brute',
  name: 'Try every pair',
  idea: 'XOR every pair of numbers and keep the largest result. With one number the only pair is the number with itself, which gives 0. About n²/2 XORs.',
  listing: maxXorBruteListing,
  syntaxLines: [6, 7, 9],
  notes: [
    N(1, 'Declares solve, which takes the list of numbers.', 'The playground and the tests call solve with the parsed numbers.', 'The numbers are only read.', 'A plain function; nothing is stored between calls.', 'Pair questions over a list of numbers.'),
    N(2, 'Starts the best XOR at 0.', 'x XOR x is 0, so 0 is always reachable, even with one number.', 'best only ever grows.', 'Starting at 0 handles the one-number case with no special code.', 'Running maximum with a known floor.'),
    N(3, 'Picks the first number of a pair.', 'Every pair must be tried.', 'i runs over every index.', 'The trie approach avoids this pair loop altogether.', 'Enumerating pairs.'),
    N(4, 'Picks the second number, after the first.', 'Each unordered pair is tried once; XOR does not care about order.', 'j starts at i + 1.', 'Skipping j ≤ i halves the work without missing a pair.', 'Enumerating unordered pairs.'),
    N(5, 'XORs the pair and keeps the larger result.', 'The answer is the largest XOR over all pairs.', 'The ^ operator XORs bit by bit: a bit is 1 where the two differ.', 'Math.max keeps the running best in one line.', 'Maximising a pairwise score.'),
    N(8, 'Returns the largest XOR found.', 'Every pair has been tried.', 'It is 0 if all numbers are equal or there is only one.', 'Returning a number, as the problem asks.', 'End of an all-pairs search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'n(n−1)/2 pairs, each XORed once in O(1); only the running best is stored.' },
  run({ nums }, t) {
    let best = 0;
    t.emit('best', 2, 'best = 0: a number XOR itself is 0, so 0 is always possible.', arrayViz(nums), [['best', best]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('i', 3, `First number: ${String(nums[i])} at index ${String(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i]]);
      for (let j = i + 1; j < nums.length; j++) {
        t.emit('j', 4, `Pair it with ${String(nums[j])} at index ${String(j)}.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j] }), [['j', j]]);
        const x = (nums[i] ?? 0) ^ (nums[j] ?? 0);
        const up = x > best;
        best = Math.max(best, x);
        t.emit('xor', 5, `${String(nums[i])} XOR ${String(nums[j])} = ${String(x)}${up ? ' — a new best' : `; best stays ${String(best)}`}.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j] }), [['best', best]]);
      }
    }
    t.emit('done', 8, `Every pair tried: the largest XOR is ${String(best)}.`, arrayViz(nums), [['answer', best]]);
    return best;
  },
};

export const maxXorPair: AlgorithmDef<NumsIn, number> = {
  id: 'max-xor-pair',
  title: 'Maximum XOR of two numbers',
  source: credit(207, 'Maximum XOR of two numbers in an array', 482, 'maximum-xor-of-two-numbers-in-an-array'),
  family: 'trie',
  catalogueIds: ['t0207'],
  optimalName: 'Bit trie: for each number, greedily follow the opposite bit',
  approaches: [maxXorBrute],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers 0–63, commas between. Up to ${String(MX_MAX)}.` }],
  limits: `1–${String(MX_MAX)} numbers, each 0–63, so every number is ${String(BITS)} bits. (The original allows 100,000 numbers up to 2³¹ − 1, i.e. 31 bits; the method is the same with BITS = 31.)`,
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: MX_MAX, lo: 0, hi: 63 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums }, t) {
    const b = new TrieBoard();
    t.emit('bits', 2, `Every number fits in ${String(BITS)} bits (0–63), read from the highest bit down.`, b.pic(), [['BITS', BITS]]);
    t.emit('root', 3, 'The root of the bit trie: each node has a 0 child and a 1 child, both empty.', b.pic());
    for (const x of nums) {
      b.word = bin(x);
      b.path = [0];
      t.emit('insert', 4, `Insert ${String(x)} = ${bin(x)} as a path of bits.`, b.pic(), [['x', x]]);
      t.emit('start', 5, 'Start at the root for this number.', b.pic());
      insertBits(b, x, t, { loop: 6, bit: 7, make: 8, down: 9 });
    }
    let best = 0;
    b.word = '';
    b.path = [];
    t.emit('best', 12, 'All numbers are stored. best = 0 (a number XOR itself).', b.pic(), [['best', best]]);
    for (const x of nums) {
      b.word = bin(x);
      b.path = [0];
      t.emit('query', 13, `Find the stored number that XORs best with ${String(x)} = ${bin(x)}.`, b.pic(), [['x', x]]);
      t.emit('qstart', 14, 'Start at the root with XOR 0.', b.pic(), [['xor', 0]]);
      const xor = queryBits(b, x, t, { loop: 15, want: 16, take: 17, other: 18 });
      const up = xor > best;
      best = Math.max(best, xor);
      b.answers = [String(best)];
      t.emit('best2', 20, `The best partner of ${String(x)} gives ${String(xor)}${up ? ' — a new best' : `; best stays ${String(best)}`}.`, b.pic(), [['best', best]]);
    }
    b.word = '';
    b.path = [];
    t.emit('done', 22, `The maximum XOR of two numbers is ${String(best)}.`, b.pic(), [['answer', best]]);
    return best;
  },
  oracle({ nums }) {
    // Decide the answer bit by bit: keep a candidate if two prefixes XOR to it (prefix-set method).
    let ans = 0;
    let mask = 0;
    for (let bb = BITS - 1; bb >= 0; bb--) {
      mask |= 1 << bb;
      const pre = new Set(nums.map((v) => v & mask));
      const cand = ans | (1 << bb);
      if ([...pre].some((p) => pre.has(p ^ cand))) ans = cand;
    }
    return ans;
  },
  format: (o) => String(o),
  listing: maxXorListing,
  syntaxLines: [10, 11, 19, 21, 23],
  notes: [
    N(1, 'Declares solve, which takes the list of numbers.', 'The playground and the tests call solve with the parsed numbers.', 'The numbers are only read; a bit trie is built from them.', 'A plain function; the trie lives only for this call.', 'Maximising XOR over pairs.'),
    N(2, 'Fixes how many bits each number has.', 'Every number must be the same length of path, highest bit first.', 'Odyssey’s numbers are 0–63, so 6 bits; the original needs 31.', 'A constant makes the bit width easy to change.', 'Bit tries over fixed-width integers.'),
    N(3, 'Creates the root of the bit trie.', 'Each node has at most two children: one for bit 0 and one for bit 1.', 'A node is a two-slot array [child0, child1].', 'An array of two is the lightest node for a binary alphabet.', 'Binary tries for XOR and IP prefixes.'),
    N(4, 'Inserts every number first.', 'Each query must be able to pair with any number.', 'One path of BITS steps per number.', 'Inserting all first is simplest; inserting as you go also works and skips self-pairs.', 'Building an index before querying it.'),
    N(5, 'Starts each insert at the root.', 'Every number is a path from the root, highest bit first.', 'node walks down one bit at a time.', 'One walking reference instead of recursion.', 'Walking a tree along a key.'),
    N(6, 'Visits the bits from highest to lowest.', 'Higher bits matter more: winning bit 5 beats all lower bits together.', 'b counts down from BITS − 1 to 0.', 'Highest first is what lets the query be greedy.', 'Most-significant-bit-first processing.'),
    N(7, 'Reads bit b of x.', 'It decides which child to follow.', 'Shift right by b, then keep the last bit with & 1.', 'Shifting is the standard way to read one bit.', 'Extracting a bit from an integer.'),
    N(8, 'Creates the child for this bit if it is missing.', 'The path for x must exist after it is inserted.', 'A new node is [null, null].', 'Numbers sharing high bits share the top of their paths.', 'Insertion into any prefix tree.'),
    N(9, 'Moves down to that child.', 'The next lower bit continues from there.', 'After the loop, node is x’s leaf.', 'One reference that walks, rather than recursion.', 'Descending a tree one level.'),
    N(12, 'Starts the best XOR at 0.', 'x XOR x is 0, so 0 is always possible, even with one number.', 'best only grows.', 'Starting at 0 covers the one-number case.', 'Running maximum with a known floor.'),
    N(13, 'Finds the best partner for every number.', 'The best pair contains some x, and its partner is found when x is queried.', 'One walk of BITS steps per number.', 'Querying each number keeps the cost at n × BITS.', 'Pair maximisation via an index.'),
    N(14, 'Starts at the root with an XOR of 0.', 'The partner is built bit by bit from the top.', 'xor collects the bits of x XOR partner.', 'Building the XOR while walking avoids finding the partner first.', 'Greedy construction of a number.'),
    N(15, 'Visits the bits from highest to lowest.', 'A 1 in a higher bit is worth more than all lower bits together.', 'b counts down from BITS − 1 to 0.', 'This ordering is what makes the greedy choice safe.', 'Most-significant-bit-first greedy.'),
    N(16, 'Works out the bit that would make this XOR bit 1.', 'XOR gives 1 where the bits differ, so the opposite bit is wanted.', '1 − (bit of x) flips 0 to 1 and 1 to 0.', 'Computing it once keeps the next two lines short.', 'Choosing the complementary bit.'),
    N(17, 'If some stored number has that bit here, goes that way.', 'Gaining this bit beats any combination of lower bits.', 'Sets bit b in xor and moves to that child.', 'Greedy: commit to the higher bit as soon as it is possible.', 'Greedy descent in a bit trie.'),
    N(18, 'Otherwise follows the only child there is.', 'This XOR bit must be 0, but the walk continues for lower bits.', 'The same-bit child always exists, because every path has full length.', 'No null check needed: some number passed through this node.', 'Fallback branch in a binary trie.'),
    N(20, 'Keeps the larger of best and this number’s best XOR.', 'The answer is the best over all numbers.', 'Math.max compares the two.', 'One running value instead of storing every result.', 'Running maximum.'),
    N(22, 'Returns the maximum XOR.', 'Every number has been paired with its best partner.', 'It is 0 if all numbers are equal.', 'Returning a number, as the problem asks.', 'End of a maximisation pass.'),
  ],
  complexity: { time: 'O(n × B)', space: 'O(n × B)', reason: 'Each of the n numbers is inserted and then queried with one walk of B bits (B = 6 here, 31 in the original); the trie has at most n × B nodes.' },
  teaching: {
    statement: 'Given a list of non-negative whole numbers, find the largest value of a XOR b where a and b are taken from the list (a number may be paired with itself, which gives 0).',
    inputFormat: 'A list of whole numbers from 0 to 63.',
    outputFormat: 'One number: the largest XOR of two of them.',
    intuition: 'XOR is largest when the highest bits differ. Store every number as a path of bits in a trie; for each number, walk down choosing the opposite bit whenever it exists — each such choice wins a bit worth more than everything below it.',
    bruteForce: 'XOR every pair and keep the largest: n(n−1)/2 XORs, O(n²).',
    optimal: 'Insert all numbers into a binary trie (highest bit first), then for each number walk greedily towards the opposite bit and build the XOR on the way. O(n × B).',
    edgeCases: ['One number only: the answer is 0 (it can only pair with itself).', 'All numbers equal: every XOR is 0.', 'A 0 and a 63 in the list: they differ in every bit, so the answer is 63.'],
    mistakes: ['Walking from the lowest bit, which makes the greedy choice wrong.', 'Giving numbers paths of different lengths (no fixed bit width).', 'Forgetting that the same-bit child always exists, and adding needless null checks (or crashing when one is missing in a variable-width trie).'],
    hints: ['Which bit of the result matters most?', 'For a given x, which bit would you like the partner to have in each position?', 'How can a tree of bits tell you whether any stored number has a given bit at a given position, after a given prefix?'],
    interview: 'Explain why the greedy choice is safe (2^b > sum of all lower bits), the fixed width B, the O(n × B) cost, and mention the prefix-set alternative with the same bound.',
  },
  examples: [
    { name: 'Four numbers', raw: { nums: '5, 26, 41, 12' }, why: '26 = 011010 and 41 = 101001 differ in the top two bits and more: 26 XOR 41 = 51, the largest.' },
    { name: 'One number', raw: { nums: '37' }, why: 'The only pair is 37 with itself: 0.' },
    { name: 'All equal', raw: { nums: '9, 9, 9' }, why: 'Every query finds only the same bits, so every XOR bit stays 0.' },
    { name: 'Opposite extremes', raw: { nums: '0, 63, 17' }, why: '0 = 000000 and 63 = 111111 differ in every bit: 63.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MX_MAX);
    const hi = rand() < 0.3 ? 7 : 63;
    return { nums: Array.from({ length: n }, () => String(randInt(rand, 0, hi))).join(', ') };
  },
};

/* ------------------------------------------------------------------------------------------ */
/* 483 — Maximum XOR with an element not above a limit (offline queries)                       */
/* ------------------------------------------------------------------------------------------ */

interface QueriesIn {
  readonly nums: number[];
  readonly queries: Array<[number, number]>;
}

const MQ_NUMS = 8;
const MQ_QUERIES = 5;

function parsePairs(raw: string | undefined): Parsed<Array<[number, number]>> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('queries', 'Enter at least one query "x m", e.g. "21 20".');
  if (lines.length > MQ_QUERIES) return err('queries', `${String(lines.length)} queries is over the limit of ${String(MQ_QUERIES)}.`);
  const out: Array<[number, number]> = [];
  for (const l of lines) {
    const m = /^(\d+)[\s,]+(\d+)$/.exec(l);
    if (m === null) return err('queries', `"${l}" should be two whole numbers: x and the limit m.`);
    const x = Number(m[1]);
    const lim = Number(m[2]);
    if (x > 63 || lim > 63) return err('queries', `"${l}": both numbers must be from 0 to 63.`);
    out.push([x, lim]);
  }
  return { ok: true, input: out };
}

const fmtList = (o: ReadonlyArray<number>): string => `[${o.join(', ')}]`;

const maxXorQListing = `function solve({ nums, queries }) {
  const BITS = 6;
  const sorted = [...nums].sort((a, b) => a - b);
  const order = queries.map((_, q) => q).sort((p, q) => queries[p][1] - queries[q][1]);
  const root = [null, null];
  const ans = new Array(queries.length).fill(-1);
  let k = 0;
  for (const q of order) {
    const [x, m] = queries[q];
    while (k < sorted.length && sorted[k] <= m) {
      let cur = root;
      for (let b = BITS - 1; b >= 0; b--) {
        const bit = (sorted[k] >> b) & 1;
        if (!cur[bit]) cur[bit] = [null, null];
        cur = cur[bit];
      }
      k++;
    }
    if (k === 0) continue;
    let node = root, xor = 0;
    for (let b = BITS - 1; b >= 0; b--) {
      const want = 1 - ((x >> b) & 1);
      if (node[want]) { xor |= 1 << b; node = node[want]; }
      else node = node[1 - want];
    }
    ans[q] = xor;
  }
  return ans;
}`;

const maxXorQBruteListing = `function solve({ nums, queries }) {
  const ans = [];
  for (const [x, m] of queries) {
    let best = -1;
    for (const v of nums) {
      if (v <= m) best = Math.max(best, x ^ v);
    }
    ans.push(best);
  }
  return ans;
}`;

const maxXorQBrute: Approach<QueriesIn, number[]> = {
  key: 'brute',
  name: 'Scan every number for every query',
  idea: 'Answer each query on its own: look at every number, skip those above the limit, and keep the largest XOR with x. If nothing passes the limit the answer stays -1. Costs (numbers) × (queries).',
  listing: maxXorQBruteListing,
  syntaxLines: [7, 9, 11],
  notes: [
    N(1, 'Declares solve, which takes the numbers and the queries.', 'The playground and the tests call solve with both parsed lists.', 'Each query is a pair [x, m].', 'A plain function; queries are answered one by one.', 'Answering independent queries over a list.'),
    N(2, 'Creates the list of answers.', 'Each query gets exactly one answer, in the order asked.', 'Pushing keeps the answers in query order.', 'Since queries are taken in order here, a push is enough.', 'Collecting per-query results.'),
    N(3, 'Takes each query in the order given.', 'Every query must be answered.', 'Destructures it into x and the limit m.', 'No reordering is needed when each query scans everything.', 'Online query answering.'),
    N(4, 'Starts the best at -1.', '-1 is the required answer when no number is within the limit.', 'Any real XOR is 0 or more, so it replaces -1.', 'Using -1 as the starting best gives "none found" for free.', 'Running maximum with a sentinel.'),
    N(5, 'Looks at every number.', 'Any of them might be the best partner within the limit.', 'One pass over nums per query.', 'This full scan per query is what the offline trie avoids.', 'Linear search per query.'),
    N(6, 'Uses the number only if it is within the limit.', 'Only numbers not above m are allowed.', 'If allowed, keeps the larger of best and x XOR v.', 'One combined line keeps the filter next to the score.', 'Constrained maximisation.'),
    N(8, 'Records this query’s answer.', 'Answers must be reported in the order of the queries.', 'Still -1 if no number passed the limit.', 'Pushing is enough because queries are answered in order.', 'Building per-query output.'),
    N(10, 'Returns the answers.', 'Every query has been answered.', 'One number per query, in the order given.', 'Returning the array lets the tests compare it with the oracle.', 'End of query processing.'),
  ],
  complexity: { time: 'O(n × q)', space: 'O(q)', reason: 'Each of the q queries scans all n numbers with an O(1) XOR; only the answers are stored.' },
  run({ nums, queries }, t) {
    const ans: number[] = [];
    t.emit('ans', 2, 'No answers yet; there will be one per query.', arrayViz(nums), [['ans', '[]']]);
    for (const [x, m] of queries) {
      t.emit('query', 3, `Query: x = ${String(x)}, limit m = ${String(m)}.`, arrayViz(nums), [['x', x], ['m', m]]);
      let best = -1;
      t.emit('best', 4, 'best = -1 until some number within the limit is found.', arrayViz(nums), [['best', best]]);
      for (let i = 0; i < nums.length; i++) {
        const v = nums[i] ?? 0;
        t.emit('v', 5, `Look at ${String(v)} (index ${String(i)}).`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['v', v]]);
        const ok = v <= m;
        if (ok) best = Math.max(best, x ^ v);
        t.emit('test', 6, ok ? `${String(v)} ≤ ${String(m)}: ${String(x)} XOR ${String(v)} = ${String(x ^ v)}; best = ${String(best)}.` : `${String(v)} > ${String(m)}: not allowed, skip it.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['best', best]]);
      }
      ans.push(best);
      t.emit('push', 8, `Answer for (${String(x)}, ${String(m)}): ${String(best)}.`, arrayViz(nums), [['answer', best]]);
    }
    t.emit('done', 10, `All answers: ${fmtList(ans)}.`, arrayViz(nums), [['ans', fmtList(ans)]]);
    return ans;
  },
};

export const maxXorQueries: AlgorithmDef<QueriesIn, number[]> = {
  id: 'max-xor-queries',
  title: 'Maximum XOR with an element not above a limit',
  source: credit(115, 'Maximum Xor with an element from an array', 483, 'maximum-xor-with-an-element-from-an-array'),
  family: 'trie',
  catalogueIds: ['t0115'],
  optimalName: 'Offline: sort queries by limit, grow a bit trie, query greedily',
  approaches: [maxXorQBrute],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `Whole numbers 0–63, commas between. Up to ${String(MQ_NUMS)}.` },
    { name: 'queries', label: 'Queries', hint: `One per line: "x m" (XOR with x, using only numbers ≤ m). Up to ${String(MQ_QUERIES)}, values 0–63.`, multiline: true },
  ],
  limits: `1–${String(MQ_NUMS)} numbers and 1–${String(MQ_QUERIES)} queries, all values 0–63 (${String(BITS)} bits). (The original allows 100,000 of each with values up to 10⁹, i.e. 30 bits; the method is the same.)`,
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: MQ_NUMS, lo: 0, hi: 63 });
    if (!nums.ok) return nums;
    const queries = parsePairs(raw['queries']);
    if (!queries.ok) return queries;
    return { ok: true, input: { nums: nums.input, queries: queries.input } };
  },
  run({ nums, queries }, t) {
    const b = new TrieBoard();
    t.emit('bits', 2, `Every value fits in ${String(BITS)} bits (0–63), read from the highest bit down.`, b.pic(), [['BITS', BITS]]);
    const sorted = [...nums].sort((p, q) => p - q);
    t.emit('sort', 3, `Numbers sorted ascending: ${fmtList(sorted)}.`, b.pic(), [['sorted', fmtList(sorted)]]);
    const order = queries.map((_, q) => q).sort((p, q) => (queries[p]?.[1] ?? 0) - (queries[q]?.[1] ?? 0));
    t.emit('order', 4, `Queries taken by increasing limit: indices ${fmtList(order)}.`, b.pic(), [['order', fmtList(order)]]);
    t.emit('root', 5, 'An empty bit trie; numbers join it only once a limit allows them.', b.pic());
    const ans: number[] = queries.map(() => -1);
    b.answers = ans.map(String);
    t.emit('ans', 6, 'Every answer starts at -1 ("no number within the limit").', b.pic(), [['ans', fmtList(ans)]]);
    let k = 0;
    t.emit('k', 7, 'k = 0: no sorted number has been inserted yet.', b.pic(), [['k', k]]);
    for (const q of order) {
      const [x, m] = queries[q] ?? [0, 0];
      b.word = '';
      b.path = [];
      t.emit('q', 8, `Next query by limit: query ${String(q)}.`, b.pic(), [['q', q]]);
      t.emit('xm', 9, `x = ${String(x)}, limit m = ${String(m)}.`, b.pic(), [['x', x], ['m', m]]);
      while (k < sorted.length && (sorted[k] ?? 0) <= m) {
        const v = sorted[k] ?? 0;
        t.emit('while', 10, `${String(v)} ≤ ${String(m)}: it is allowed from now on, so insert it.`, b.pic(), [['k', k]]);
        b.word = bin(v);
        b.path = [0];
        t.emit('cur', 11, `Start at the root to insert ${String(v)} = ${bin(v)}.`, b.pic());
        insertBits(b, v, t, { loop: 12, bit: 13, make: 14, down: 15 });
        k++;
        t.emit('k++', 17, `${plural(k, 'number')} now in the trie.`, b.pic(), [['k', k]]);
      }
      t.emit('stop', 10, k < sorted.length ? `${String(sorted[k])} > ${String(m)}: stop inserting; larger numbers wait for larger limits.` : 'Every number is already in the trie.', b.pic(), [['k', k]]);
      if (k === 0) {
        t.emit('none', 19, `No number is ≤ ${String(m)}: the answer stays -1.`, b.pic(), [['answer', -1]]);
        continue;
      }
      t.emit('some', 19, `${plural(k, 'allowed number')} in the trie: find the best partner for ${String(x)}.`, b.pic());
      b.word = bin(x);
      b.path = [0];
      t.emit('qstart', 20, `Start at the root with XOR 0; x = ${bin(x)}.`, b.pic(), [['xor', 0]]);
      const xor = queryBits(b, x, t, { loop: 21, want: 22, take: 23, other: 24 });
      ans[q] = xor;
      b.answers = ans.map(String);
      t.emit('set', 26, `Answer for query ${String(q)} (x = ${String(x)}, m = ${String(m)}): ${String(xor)}.`, b.pic(), [['answer', xor]]);
    }
    b.word = '';
    b.path = [];
    t.emit('done', 28, `All answers, in the original query order: ${fmtList(ans)}.`, b.pic(), [['ans', fmtList(ans)]]);
    return ans;
  },
  oracle({ nums, queries }) {
    // Per query: keep the allowed numbers, then take the largest XOR (or -1 when none is allowed).
    return queries.map(([x, m]) => nums.filter((v) => v <= m).reduce((acc, v) => Math.max(acc, x ^ v), -1));
  },
  format: fmtList,
  listing: maxXorQListing,
  syntaxLines: [16, 18, 25, 27, 29],
  notes: [
    N(1, 'Declares solve, which takes the numbers and the queries.', 'The playground and the tests call solve with both parsed lists.', 'Each query is a pair [x, m]: XOR with x, using only numbers ≤ m.', 'A plain function; the trie lives only for this call.', 'Offline query answering.'),
    N(2, 'Fixes how many bits each value has.', 'Every number must be the same length of path, highest bit first.', 'Odyssey’s values are 0–63, so 6 bits; the original needs 30.', 'A constant makes the bit width easy to change.', 'Bit tries over fixed-width integers.'),
    N(3, 'Sorts a copy of the numbers ascending.', 'Numbers can then join the trie in the order limits allow them.', 'A numeric comparator; the default sort would compare as text.', 'Copying first leaves the caller’s array untouched.', 'Preparing data for a sweep.'),
    N(4, 'Orders the query indices by increasing limit.', 'Then the set of allowed numbers only ever grows, so the trie never needs deletions.', 'Sorts indices, not queries, so each answer can go back to its original slot.', 'Sorting indices keeps the original order recoverable.', 'Offline processing of queries.'),
    N(5, 'Creates the root of the bit trie.', 'Each node has a 0 child and a 1 child.', 'A node is a two-slot array [child0, child1].', 'An array of two is the lightest node for a binary alphabet.', 'Binary tries for XOR problems.'),
    N(6, 'Fills every answer with -1.', '-1 is the answer when no number is within the limit.', 'Queries with an allowed number overwrite their slot later.', 'Pre-filling means the "none" case needs no extra code.', 'Default answers for offline queries.'),
    N(7, 'Counts how many sorted numbers are in the trie.', 'sorted[k] is the next number waiting to be allowed.', 'k only moves forward across all queries.', 'One pointer shared by all queries keeps the inserts to n in total.', 'Two-pointer sweeps.'),
    N(8, 'Takes the queries from smallest limit to largest.', 'Each one only adds numbers to what the previous allowed.', 'q is the query’s original index.', 'This order is the whole trick of the offline method.', 'Sweeping queries in sorted order.'),
    N(9, 'Reads this query’s x and limit.', 'x is the value to XOR with; m is the largest number allowed.', 'Destructures the pair at the original index q.', 'Reading by index keeps the answer slot known.', 'Unpacking a query.'),
    N(10, 'Inserts every waiting number that is within this limit.', 'Exactly the numbers ≤ m must be in the trie when the query is answered.', 'Stops at the first number above m; the rest are larger still.', 'Sorted numbers make the "≤ m" set a prefix of the array.', 'Growing a structure as a threshold rises.'),
    N(11, 'Starts the insert at the root.', 'Each number is a path of bits from the root.', 'cur walks down one bit at a time.', 'Named cur so it does not clash with the query’s node below.', 'Walking a tree along a key.'),
    N(12, 'Visits the bits from highest to lowest.', 'The query walks the same way, so paths must be built highest bit first.', 'b counts down from BITS − 1 to 0.', 'Highest first is what lets the query be greedy.', 'Most-significant-bit-first processing.'),
    N(13, 'Reads bit b of the number being inserted.', 'It decides which child to follow or create.', 'Shift right by b, then keep the last bit with & 1.', 'Shifting is the standard way to read one bit.', 'Extracting a bit from an integer.'),
    N(14, 'Creates the child for this bit if it is missing.', 'The number’s path must exist after the insert.', 'A new node is [null, null].', 'Numbers sharing high bits share the top of their paths.', 'Insertion into any prefix tree.'),
    N(15, 'Moves down to that child.', 'The next lower bit continues from there.', 'After the loop the whole path exists.', 'One reference that walks, rather than recursion.', 'Descending a tree one level.'),
    N(17, 'Moves the pointer past the inserted number.', 'It is now allowed for this and every later query.', 'k never moves back, so each number is inserted once.', 'This is why the total insert work is n × BITS.', 'Two-pointer sweeps.'),
    N(19, 'Skips the query if the trie is empty.', 'No number is within the limit, so its answer stays -1.', 'k is 0 only when even the smallest number is above m.', 'Checking k avoids walking an empty trie.', 'Handling the "none allowed" case.'),
    N(20, 'Starts the query at the root with an XOR of 0.', 'The best partner is built bit by bit from the top.', 'xor collects the bits of x XOR partner.', 'Building the XOR while walking avoids finding the partner first.', 'Greedy construction of a number.'),
    N(21, 'Visits the bits from highest to lowest.', 'A 1 in a higher bit is worth more than all lower bits together.', 'b counts down from BITS − 1 to 0.', 'This ordering is what makes the greedy choice safe.', 'Most-significant-bit-first greedy.'),
    N(22, 'Works out the bit that would make this XOR bit 1.', 'XOR gives 1 where the bits differ, so the opposite bit is wanted.', '1 − (bit of x) flips 0 to 1 and 1 to 0.', 'Computing it once keeps the next two lines short.', 'Choosing the complementary bit.'),
    N(23, 'If an allowed number has that bit here, goes that way.', 'Gaining this bit beats any combination of lower bits.', 'Sets bit b in xor and moves to that child.', 'Greedy: commit to the higher bit as soon as it is possible.', 'Greedy descent in a bit trie.'),
    N(24, 'Otherwise follows the only child there is.', 'This XOR bit must be 0, but the walk continues for lower bits.', 'The same-bit child exists, because every stored path has full length.', 'No null check needed: some number passed through this node.', 'Fallback branch in a binary trie.'),
    N(26, 'Stores the answer in the query’s original slot.', 'Answers must come out in the order the queries were given.', 'q is the original index, not the position in the sorted order.', 'Writing by index undoes the reordering for free.', 'Offline answers back in input order.'),
    N(28, 'Returns all the answers.', 'Every query has been answered (or left at -1).', 'In the original query order.', 'Returning the array lets the tests compare it with the oracle.', 'End of offline query processing.'),
  ],
  complexity: { time: 'O(n log n + q log q + (n + q) × B)', space: 'O(n × B + q)', reason: 'Sorting numbers and queries, then each number is inserted once and each query walks once, B bits each (B = 6 here, 30 in the original); the trie has at most n × B nodes.' },
  teaching: {
    statement: 'Given a list of non-negative numbers and a list of queries (x, m), answer each query with the largest value of x XOR v over the numbers v that are at most m. If no number is at most m, the answer is -1. Report the answers in the order the queries were given.',
    inputFormat: 'A list of numbers 0–63, and queries one per line as "x m".',
    outputFormat: 'One answer per query, in the original order: the largest x XOR v with v ≤ m, or -1.',
    intuition: 'If queries come in order of increasing limit, the allowed numbers only ever grow. So sort both, insert numbers into a bit trie as each limit allows them, and answer each query with the usual greedy opposite-bit walk.',
    bruteForce: 'For each query, scan every number, skip those above m and keep the best XOR: O(n × q).',
    optimal: 'Sort the numbers and the query indices by limit; sweep the queries, inserting every number ≤ m into a bit trie before answering with a greedy walk, and write each answer back to its original slot.',
    edgeCases: ['A limit smaller than every number: the answer is -1.', 'A number equal to the limit is allowed (≤, not <).', 'Several queries with the same limit share the same trie state.'],
    mistakes: ['Answering in sorted order but returning the answers in that order instead of the original one.', 'Using < instead of ≤ for the limit.', 'Walking an empty trie when no number is allowed instead of returning -1.'],
    hints: ['If the limits were increasing, how would the set of allowed numbers change from one query to the next?', 'What structure answers "best XOR partner for x" quickly?', 'How can you put the answers back in the original order after reordering the queries?'],
    interview: 'Explain the offline idea (sort queries by limit so the trie only grows), the greedy XOR walk, writing answers back by index, and the cost; mention that an online version stores the minimum value in each trie node instead.',
  },
  examples: [
    { name: 'Four queries', raw: { nums: '7, 18, 30, 2, 45', queries: '21 20\n40 1\n12 63\n33 7' }, why: 'The query with limit 1 allows nothing (-1); each larger limit lets more numbers into the trie before it is answered.' },
    { name: 'Limit below everything', raw: { nums: '10, 20', queries: '5 3' }, why: 'Both numbers are above 3, so the trie stays empty and the answer is -1.' },
    { name: 'Equal to the limit', raw: { nums: '16', queries: '16 16\n1 15' }, why: '16 ≤ 16 is allowed (16 XOR 16 = 0, every bit takes the same-bit branch); with limit 15 nothing is allowed.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MQ_NUMS);
    const qn = randInt(rand, 1, MQ_QUERIES);
    const nums = Array.from({ length: n }, () => String(randInt(rand, 0, 63))).join(', ');
    const queries = Array.from({ length: qn }, () => `${String(randInt(rand, 0, 63))} ${String(randInt(rand, 0, 63))}`).join('\n');
    return { nums, queries };
  },
};
