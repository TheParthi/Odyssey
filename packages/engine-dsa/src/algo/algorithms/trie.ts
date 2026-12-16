import { err, randInt } from '../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../types.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

type Kind = 'insert' | 'search' | 'prefix';

interface In {
  readonly ops: Array<[Kind, string]>;
}

const MAX_OPS = 12;

function parseOps(raw: string | undefined): Parsed<Array<[Kind, string]>> {
  const lines = (raw ?? '')
    .split(/[\n,]+/)
    .map((l) => l.trim().toLowerCase())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation, e.g. "insert river".');
  if (lines.length > MAX_OPS) return err('ops', `${String(lines.length)} operations is over the limit of ${String(MAX_OPS)}.`);
  const ops: Array<[Kind, string]> = [];
  for (const l of lines) {
    const m = /^(insert|search|prefix)\s+([a-z]{1,8})$/.exec(l);
    if (m === null) return err('ops', `"${l}" should be "insert", "search" or "prefix" followed by a word of 1–8 letters a–z.`);
    ops.push([m[1] as Kind, m[2] ?? '']);
  }
  return { ok: true, input: ops };
}

const listing = `function solve({ ops }) {
  const root = { next: new Map(), end: false };
  const out = [];
  for (const [kind, word] of ops) {
    let node = root, ok = true;
    for (const ch of word) {
      if (!node.next.has(ch)) {
        if (kind !== 'insert') { ok = false; break; }
        node.next.set(ch, { next: new Map(), end: false });
      }
      node = node.next.get(ch);
    }
    if (kind === 'insert') node.end = true;
    else if (kind === 'search') out.push(ok && node.end);
    else out.push(ok);
  }
  return out;
}`;

const bruteListing = `function solve({ ops }) {
  const words = [];
  const out = [];
  for (const [kind, word] of ops) {
    if (kind === 'insert') { words.push(word); continue; }
    let found = false;
    for (const w of words) {
      const hit = kind === 'search' ? w === word : w.startsWith(word);
      if (hit) { found = true; break; }
    }
    out.push(found);
  }
  return out;
}`;

const brute: Approach<In, boolean[]> = {
  key: 'brute',
  name: 'Keep a plain list of words and scan it for every question',
  idea: 'Store each inserted word in an ordinary list. A search compares the word with every stored word; a prefix check asks every stored word whether it starts with the letters. Simple and correct, but each question costs (number of words) × (word length).',
  listing: bruteListing,
  syntaxLines: [10, 12, 14],
  notes: [
    N(1, 'Declares solve, which replays the list of operations.', 'A data structure is tested by the operations it answers, in order.', 'Each operation is a pair: its kind and its word.', 'One function replaying the log; a class with three methods holds the same code.', 'Testing any data structure against a log of calls.'),
    N(2, 'Creates the list that stores every inserted word.', 'Without any clever structure, the words must still be kept somewhere.', 'A plain array; inserting appends at the end.', 'An array is the simplest store; a set would make search fast but not prefix checks.', 'A first version before choosing a better structure.'),
    N(3, 'Creates the list of true/false answers.', 'Each search and each prefix check produces one answer.', 'Inserts add nothing to this list.', 'Collecting the answers and returning them, rather than printing.', 'Replaying operations that answer questions.'),
    N(4, 'Takes the operations one at a time, in order.', 'An answer depends on the inserts made before it.', 'Destructures each operation into kind and word.', 'A single loop; the order of the log must be kept.', 'Replaying any log of operations.'),
    N(5, 'An insert just appends the word and moves on.', 'Storing costs nothing more than one push; all the work is in the questions.', 'continue skips the scan below for inserts.', 'Cheap inserts and expensive questions is the trade-off of this approach.', 'Write-light, read-rare workloads.'),
    N(6, 'Assumes no stored word matches yet.', 'The scan below may or may not find a match.', 'found turns true at the first matching word.', 'A flag rather than Array.some, so each comparison is visible in the trace.', 'Linear search with an early stop.'),
    N(7, 'Looks at every stored word in turn.', 'Without a structure there is no way to skip words that cannot match.', 'The loop runs once per stored word.', 'This scan is the cost the trie removes: it grows with the number of words.', 'Searching an unindexed collection.'),
    N(8, 'Tests one stored word against the question.', 'search wants the same word; prefix wants a word that starts with the letters.', 'startsWith compares the first letters of w with the query letters.', 'Two tests in one line keep the loop shared by both kinds of question.', 'Exact match versus prefix match.'),
    N(9, 'Stops at the first match and remembers it.', 'One matching word is enough to answer true.', 'Sets found and breaks out of the scan.', 'Stopping early saves the rest of the scan; the worst case is still every word.', 'Existence questions over a list.'),
    N(11, 'Records the answer for this question.', 'Answers are reported in the order the questions came.', 'found is false when no stored word matched.', 'Pushing a boolean keeps the output the same as the trie version.', 'Building the output of an operation log.'),
    N(13, 'Returns all the answers.', 'They are the observable behaviour that both versions must agree on.', 'One boolean per search or prefix operation.', 'Returning the array lets the tests compare it with the oracle.', 'End of an operation replay.'),
  ],
  complexity: { time: 'O(W × L) per question', space: 'O(total letters inserted)', reason: 'Each search or prefix check compares the query with all W stored words, each comparison costing up to L letters; inserts are O(1) appends.' },
  run({ ops }, t) {
    const words: string[] = [];
    const out: boolean[] = [];
    const pic = (hot: string | null = null, found: boolean | null = null, at = -1): Viz => ({
      kind: 'hash',
      values: [],
      marks: {},
      highlight: at >= 0 ? [at] : [],
      table: words.map((w, k) => ({ key: String(k), value: w })),
      hot,
      found,
    });
    t.emit('init', 2, 'An empty list will hold every inserted word.', pic());
    t.emit('init', 3, 'No answers yet; only searches and prefix checks add one.', pic());
    for (const [kind, w] of ops) {
      t.emit('op', 4, `Next operation: ${kind} "${w}".`, pic(), [['kind', kind], ['word', w]]);
      if (kind === 'insert') {
        words.push(w);
        t.emit('insert', 5, `Append "${w}" to the list (now ${String(words.length)} word${words.length === 1 ? '' : 's'}).`, pic(String(words.length - 1), true, words.length - 1), [['word', w]]);
        continue;
      }
      t.emit('check', 5, `"${kind}" is a question, not an insert, so the list must be scanned.`, pic());
      let found = false;
      t.emit('found', 6, 'No matching word found yet.', pic(), [['found', found]]);
      for (let k = 0; k < words.length; k++) {
        const s = words[k] ?? '';
        t.emit('scan', 7, `Look at stored word ${String(k)}: "${s}".`, pic(String(k), null, k), [['w', s]]);
        const hit = kind === 'search' ? s === w : s.startsWith(w);
        t.emit('test', 8, kind === 'search' ? `Is "${s}" the same word as "${w}"? ${hit ? 'Yes' : 'No'}.` : `Does "${s}" start with "${w}"? ${hit ? 'Yes' : 'No'}.`, pic(String(k), hit, k), [['hit', hit]]);
        if (hit) {
          found = true;
          t.emit('hit', 9, 'A match: the answer is true, stop scanning.', pic(String(k), true, k), [['found', found]]);
          break;
        }
      }
      out.push(found);
      t.emit('answer', 11, `${kind} "${w}": ${String(found)}${found ? '' : ' — no stored word matched'}.`, pic(), [['answer', found]]);
    }
    t.emit('done', 13, `Answers in order: [${out.join(', ')}].`, pic());
    return out;
  },
};

export const trie: AlgorithmDef<In, boolean[]> = {
  id: 'trie',
  title: 'Trie: insert, search, prefix',
  source: tufCredit(11, 'Trie Implementation and Operations', 478, [tufPage('trie-implementation-and-operations', 'Trie Implementation and Operations'), leetcode('implement-trie-prefix-tree', 208, 'Implement Trie (Prefix Tree)')]),
  family: 'trie',
  catalogueIds: ['t0011'],
  optimalName: 'Trie: one node per shared prefix',
  approaches: [brute],
  fields: [{ name: 'ops', label: 'Operations', hint: 'One per line: "insert word", "search word" or "prefix letters". Up to 12.', multiline: true }],
  limits: `1–${String(MAX_OPS)} operations; words of 1–8 letters a–z.`,
  parse(raw) {
    const ops = parseOps(raw['ops']);
    if (!ops.ok) return ops;
    return { ok: true, input: { ops: ops.input } };
  },
  run({ ops }, t) {
    const nodes: Array<{ id: number; ch: string; parent: number | null; end: boolean }> = [{ id: 0, ch: '', parent: null, end: false }];
    const child = new Map<string, number>();
    const out: boolean[] = [];
    let path: number[] = [0];
    let word = '';
    let at: number | null = null;
    const pic = (): Viz => {
      // Words at or below each node, in one pass: a child always has a larger id than its parent.
      const below: number[] = nodes.map((n) => (n.end ? 1 : 0));
      for (let id = nodes.length - 1; id > 0; id--) {
        const p = nodes[id]?.parent;
        if (p !== null && p !== undefined) below[p] = (below[p] ?? 0) + (below[id] ?? 0);
      }
      return {
        kind: 'trie',
        nodes: nodes.map((n) => ({ id: n.id, ch: n.ch, parent: n.parent, end: n.end ? 1 : 0, prefix: below[n.id] ?? 0 })),
        path,
        word,
        at,
        answers: out.map(String),
      };
    };
    t.emit('root', 2, 'The root stands for the empty prefix. Each node will have one child per next letter, and a flag for "a word ends here".', pic());
    t.emit('out', 3, 'No answers yet; inserts produce none.', pic());
    for (const [kind, w] of ops) {
      word = w;
      at = null;
      path = [0];
      t.emit('op', 4, `Next operation: ${kind} "${w}".`, pic(), [['kind', kind], ['word', w]]);
      let node = 0;
      let ok = true;
      t.emit('start', 5, 'Start at the root.', pic(), [['ok', ok]]);
      for (let k = 0; k < w.length; k++) {
        const ch = w[k] ?? '';
        at = k;
        t.emit('letter', 6, `Letter ${String(k + 1)}: "${ch}".`, pic(), [['ch', ch]]);
        let next = child.get(`${String(node)}:${ch}`);
        if (next === undefined) {
          t.emit('missing', 7, `No child "${ch}" under this node: the prefix "${w.slice(0, k + 1)}" is not in the trie yet.`, pic(), [['ch', ch]]);
          if (kind !== 'insert') {
            ok = false;
            t.emit('fail', 8, `A ${kind} cannot create nodes, so "${w}" ${kind === 'search' ? 'is not a stored word' : 'is not a prefix of any stored word'}. Stop.`, pic(), [['ok', ok]]);
            break;
          }
          next = nodes.length;
          nodes.push({ id: next, ch, parent: node, end: false });
          child.set(`${String(node)}:${ch}`, next);
          t.emit('create', 9, `Create the child "${ch}".`, pic(), [['ch', ch]]);
        }
        node = next;
        path = [...path, node];
        t.emit('descend', 11, `Go down to "${w.slice(0, k + 1)}".`, pic(), [['ch', ch]]);
      }
      at = null;
      const n = nodes[node];
      if (kind === 'insert') {
        if (n !== undefined) n.end = true;
        t.emit('mark', 13, `Mark the node for "${w}" as the end of a word.`, pic(), [['word', w]]);
      } else if (kind === 'search') {
        out.push(ok && n?.end === true);
        t.emit('answer', 14, !ok ? `search "${w}": false — the path broke off.` : n?.end === true ? `search "${w}": true — the path exists and a word ends here.` : `search "${w}": false — "${w}" is only a prefix of stored words; no word ends here.`, pic(), [['answer', out.at(-1)]]);
      } else {
        out.push(ok);
        t.emit('answer', 15, `prefix "${w}": ${String(ok)} — ${ok ? 'the whole path exists, so some stored word starts with it' : 'the path broke off'}.`, pic(), [['answer', ok]]);
      }
    }
    word = '';
    path = [];
    t.emit('done', 17, `Answers for the searches and prefix checks, in order: [${out.join(', ')}].`, pic());
    return out;
  },
  oracle({ ops }) {
    // A plain set of words: membership for search, a scan for prefixes.
    const words = new Set<string>();
    const out: boolean[] = [];
    for (const [kind, w] of ops) {
      if (kind === 'insert') words.add(w);
      else if (kind === 'search') out.push(words.has(w));
      else out.push([...words].some((x) => x.startsWith(w)));
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [10, 12, 16, 18],
  notes: [
    { line: 1, what: 'Declares the function and takes the operations.', why: 'A trie is a data structure, so it is tested by a sequence of operations.', how: 'Each op is `[kind, word]`.', choice: 'One function replaying operations, so the playground can call it; a class would hold the same code in methods.', when: 'Testing any data structure.' },
    { line: 2, what: 'Creates the root node.', why: 'The root is the empty prefix that every word starts from.', how: '`next` maps a letter to a child node; `end` marks a complete word.', choice: 'A `Map` per node rather than a 26-slot array: less memory for sparse tries, any alphabet; the array is a little faster for dense lowercase tries.', when: 'Autocomplete, spell-check, IP routing tables, word games.' },
    { line: 3, what: 'Creates the list of answers.', why: 'Searches and prefix checks each produce one true/false.', how: 'Inserts add nothing.', choice: 'Collecting answers to return, rather than printing.', when: 'Operation-replay tests.' },
    { line: 4, what: 'Applies the operations in order.', why: 'A search’s answer depends on the inserts before it.', how: 'Destructures each into kind and word.', choice: 'A single loop with one shared walk for all three kinds.', when: 'Replaying a log.' },
    { line: 5, what: 'Starts at the root, assuming the path will be found.', why: 'Every word is a path from the root, one letter per edge.', how: '`ok` becomes false if the path breaks off.', choice: 'One flag instead of returning early, so the three kinds share the code after the loop.', when: 'Walking a tree along a key.' },
    { line: 6, what: 'Follows the word one letter at a time.', why: 'Each letter is one step down the tree.', how: 'At most word-length steps — independent of how many words are stored.', choice: 'This is the trie’s advantage: cost depends on the word, not on the number of words.', when: 'Any per-character walk.' },
    { line: 7, what: 'Checks whether the next letter has a node.', why: 'If not, no stored word has this prefix.', how: 'One `Map.has` lookup.', choice: '`has` keeps "missing" separate from "present"; `get` returning undefined would work too.', when: 'Child lookup in any tree keyed by symbols.' },
    { line: 8, what: 'For search and prefix, gives up when the path breaks.', why: 'They must not change the trie; a missing node means the answer is false.', how: 'Sets `ok` to false and leaves the letter loop.', choice: 'Breaking out early saves walking the rest of the word.', when: 'Read-only lookups.' },
    { line: 9, what: 'For insert, creates the missing node.', why: 'The word’s path must exist after an insert.', how: 'A new node with no children and no end flag.', choice: 'Creating nodes only when needed; shared prefixes reuse existing nodes.', when: 'Insertion into any prefix tree.' },
    { line: 11, what: 'Moves down to the letter’s node.', why: 'The next letter is looked up from there.', how: 'After the loop, `node` is the node for the whole word (or where it broke off).', choice: 'One reference that walks, rather than recursion.', when: 'Descending a tree.' },
    { line: 13, what: 'For insert, marks the last node as a word end.', why: '"riv" being a prefix of "river" does not make it a word; this flag does.', how: 'Inserting the same word twice changes nothing.', choice: 'A boolean; a counter instead supports "how many times was this word inserted".', when: 'Distinguishing words from prefixes.' },
    { line: 14, what: 'For search, the answer is "path found and a word ends there".', why: 'Both are needed: a path alone is only a prefix.', how: 'Pushes a boolean.', choice: '`ok && node.end` — if the path broke, `node` is not the word’s node, so `ok` must be checked first.', when: 'Exact-match lookup in a trie.' },
    { line: 15, what: 'For prefix, the answer is "path found".', why: 'Any complete path means some inserted word continues it.', how: 'Pushes `ok` as the answer.', choice: 'No end check here — that is the only difference from search.', when: 'Autocomplete: "does anything start with this?".' },
    { line: 17, what: 'Returns the answers.', why: 'They are the trie’s observable behaviour.', how: 'One boolean per search or prefix operation.', choice: 'Returning booleans; a real autocomplete would return the matching words instead.', when: 'End of an operation replay.' },
  ],
  complexity: { time: 'O(L) per operation', space: 'O(total letters inserted)', reason: 'Each operation walks at most L nodes, one per letter of its word, with an O(1) map lookup each. Each inserted letter creates at most one node.' },
  teaching: {
    statement: 'Build a structure that stores words and answers two questions: is this exact word stored (search), and does any stored word start with these letters (prefix)? Process a list of insert, search and prefix operations and report the answers in order.',
    inputFormat: 'A list of operations, each "insert word", "search word" or "prefix letters".',
    outputFormat: 'true/false for each search and prefix operation, in order.',
    intuition: 'Store words as paths in a tree, one letter per step. Words with a common start share the start of their path, and finding a word costs as many steps as it has letters.',
    bruteForce: 'Keep a plain list of the inserted words and, for every search or prefix check, compare the query with each stored word. Correct, but every question costs (number of words) × (word length).',
    optimal: 'A trie: insert, search and prefix are all O(word length), however many words are stored.',
    edgeCases: ['Searching for a prefix of a stored word ("riv" when only "river" is stored) is false; the prefix check is true.', 'Inserting a word twice.', 'A search before any insert.'],
    mistakes: ['Forgetting the end flag, so every prefix counts as a word.', 'Letting search create nodes.', 'Reading `node.end` after the path broke off.'],
    hints: ['If two words start with the same letters, can they share storage?', 'How do you tell "riv" the word from "riv" the start of "river"?', 'What should a search do when the next letter has no node?'],
    interview: 'Draw the trie for three words with a shared prefix, give the node shape, and mention the array-versus-map trade-off and counting variants (count words with a prefix).',
  },
  examples: [
    { name: 'Word versus prefix', raw: { ops: 'insert river\nsearch river\nsearch riv\nprefix riv\ninsert riv\nsearch riv' }, why: '"riv" is only a prefix until it is inserted as a word itself.' },
    { name: 'Broken path', raw: { ops: 'search sun\ninsert moon\nsearch mood\nprefix mo\nprefix sun' }, why: 'A search before any insert is false; "mood" breaks off at its last letter; "mo" is a prefix of "moon".' },
    { name: 'Shared prefixes', raw: { ops: 'insert pin\ninsert pine\ninsert pit\nprefix pi\nsearch pi\nsearch pine' }, why: '"pin", "pine" and "pit" share the path p → i; "pi" is a prefix but not a word.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_OPS);
    const word = () => Array.from({ length: randInt(rand, 1, 4) }, () => 'abc'[randInt(rand, 0, 2)] ?? 'a').join('');
    const kinds: Kind[] = ['insert', 'insert', 'search', 'prefix'];
    return { ops: Array.from({ length: n }, () => `${kinds[randInt(rand, 0, 3)] ?? 'insert'} ${word()}`).join('\n') };
  },
};
