import type { Parsed, Viz } from '../../../types.js';
import { randWord } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

type Op = 'insert' | 'countWordsEqualTo' | 'countWordsStartingWith' | 'erase';

interface In {
  readonly ops: Array<[Op, string]>;
}

const OPS: ReadonlyArray<Op> = ['insert', 'countWordsEqualTo', 'countWordsStartingWith', 'erase'];
const MAX_OPS = 10;

const header = solveNote(
  'runs the operations in order on one trie and returns each result, null for the operations that return nothing',
  'ops, a list of [operation, word] pairs',
  'A design problem: the listing drives the class the way a caller would, one call per operation.',
  'Autocomplete and spell-check stores that must count words and prefixes and also forget words.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const str = (x: unknown): string | null => (typeof x === 'string' ? x : null);
const answers = (x: unknown): string[] => (Array.isArray(x) ? x.map((a) => (a === null ? 'null' : S(a))) : []);

/** The trie drawn from its three parallel arrays (child links, pass counts, end counts). */
function triePic(v: Vars): Viz {
  const kids = (v['this.kids'] ?? v['trie.kids']) as Array<Record<string, number>> | undefined;
  const pass = ((v['this.pass'] ?? v['trie.pass']) as number[] | undefined) ?? [0];
  const end = ((v['this.end'] ?? v['trie.end']) as number[] | undefined) ?? [0];
  const nodes: { id: number; ch: string; parent: number | null; end: number; prefix: number }[] = [{ id: 0, ch: '', parent: null, end: 0, prefix: 0 }];
  const parent: number[] = [-1];
  if (Array.isArray(kids)) {
    kids.forEach((links, id) => {
      for (const [ch, child] of Object.entries(links)) {
        parent[child] = id;
        nodes.push({ id: child, ch, parent: id, end: end[child] ?? 0, prefix: pass[child] ?? 0 });
      }
    });
  }
  nodes.sort((a, b) => a.id - b.id);
  const path: number[] = [];
  let at = num(v['node']);
  while (at !== null && at >= 0 && path.length <= nodes.length) {
    path.unshift(at);
    at = at === 0 ? null : (parent[at] ?? null);
  }
  const word = str(v['word']) ?? str(v['prefix']) ?? str(v['w']) ?? '';
  const i = num(v['i']);
  return { kind: 'trie', nodes, path, word, at: i !== null && i < word.length ? i : null, answers: answers(v['out']) };
}

/** The plain list of stored words (brute force). */
function listPic(v: Vars): Viz {
  const words = Array.isArray(v['words']) ? (v['words'] as string[]) : [];
  const t = num(v['t']);
  const hot = t !== null && t < words.length ? S(t) : null;
  return { kind: 'hash', values: [], marks: {}, highlight: [], table: words.map((x, k) => ({ key: S(k), value: x })), hot, found: null };
}

export const implementTrieIIPrefixTree = problem<In, Array<number | null>>({
  id: 'implement-trie-ii-prefix-tree',
  title: 'Implement Trie II (Prefix Tree)',
  source: restCredit(458, 'Implement Trie II (Prefix Tree)', [
    tufPage('implement-trie-ii-prefix-tree', 'Implement Trie II (Prefix Tree)'),
    doocs(1804, 'Implement Trie II (Prefix Tree)'),
    leetcode('implement-trie-ii-prefix-tree', 1804, 'Implement Trie II (Prefix Tree)'),
  ]),
  family: 'trie',
  catalogueIds: ['t0458'],
  fields: [
    {
      name: 'ops',
      label: 'Operations',
      hint: 'One per line: an operation name and a word, e.g. "insert tea". Names: insert, countWordsEqualTo, countWordsStartingWith, erase. Up to 10 lines; words of 1–5 letters a–z.',
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_OPS)} operations; words and prefixes of 1–5 letters a–z; erase only words currently stored. (The original allows 30,000 calls on words of up to 2,000 letters; Odyssey keeps it small so every node can be drawn.)`,
  parse(raw): Parsed<In> {
    const lines = (raw['ops'] ?? '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('ops', 'Enter at least one operation, such as "insert tea".');
    if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
    const stored = new Map<string, number>();
    const ops: Array<[Op, string]> = [];
    for (const line of lines) {
      const parts = line.split(/\s+/);
      const name = parts[0] ?? '';
      const word = parts[1] ?? '';
      if (!OPS.includes(name as Op)) return err('ops', `"${name}" is not an operation; use insert, countWordsEqualTo, countWordsStartingWith or erase.`);
      if (parts.length !== 2 || !/^[a-z]{1,5}$/.test(word)) return err('ops', `"${line}" needs exactly one word of 1–5 lowercase letters after the operation name.`);
      if (name === 'insert') stored.set(word, (stored.get(word) ?? 0) + 1);
      if (name === 'erase') {
        const have = stored.get(word) ?? 0;
        if (have === 0) return err('ops', `"${line}": "${word}" is not stored at that point, and erase may only remove a stored word.`);
        stored.set(word, have - 1);
      }
      ops.push([name as Op, word]);
    }
    return { ok: true, input: { ops } };
  },
  oracle({ ops }) {
    const bag = new Map<string, number>();
    return ops.map(([op, w]) => {
      if (op === 'insert') bag.set(w, (bag.get(w) ?? 0) + 1);
      else if (op === 'erase') bag.set(w, (bag.get(w) ?? 0) - 1);
      else if (op === 'countWordsEqualTo') return bag.get(w) ?? 0;
      else return [...bag].reduce((sum, [x, c]) => sum + (x.startsWith(w) ? c : 0), 0);
      return null;
    });
  },
  format: (o) => JSON.stringify(o),
  pic: triePic,
  brute: {
    name: 'A plain list of words, scanned for every count',
    idea: 'Store every inserted word in a list, duplicates included. A count scans the whole list comparing each word (exact match or starts-with); erase finds one copy and cuts it out. Simple, but every count costs one pass over all stored words.',
    watch: ['k', 'op', 'w', 'words', 't', 'cnt', 'out'],
    pic: listPic,
    listing: `function solve({ ops }) {
  const words = [];
  const out = [];
  let k = 0;
  let op = '';
  let w = '';
  let cnt = 0;
  let t = 0;
  for (k = 0; k < ops.length; k++) {
    op = ops[k][0];
    w = ops[k][1];
    if (op === 'insert') {
      words.push(w);
      out.push(null);
    } else if (op === 'erase') {
      words.splice(words.indexOf(w), 1);
      out.push(null);
    } else {
      cnt = 0;
      for (t = 0; t < words.length; t++) {
        if (op === 'countWordsEqualTo' && words[t] === w) {
          cnt++;
        } else if (op === 'countWordsStartingWith' && words[t].startsWith(w)) {
          cnt++;
        }
      }
      out.push(cnt);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the store as an empty list of words.', 'Every inserted word, repeats included, is kept as it is.', 'A plain array; insert appends, erase removes one copy.', 'A map from word to count would make exact counts fast, but prefixes would still need a scan.', 'The simplest possible store for a bag of strings.'),
      N(3, 'Starts the list of results.', 'Every operation adds one entry, null for insert and erase.', 'A plain array returned at the end.', 'Printing results as they come would lose the one-answer format.', 'Collecting one result per call in a design problem.'),
      N(4, 'Declares the operation index k before the loop.', 'k is watched on every step, so it is declared once up front.', 'let k = 0, reused by the for loop.', 'A for-header declaration hides it from the trace between passes.', 'Loop counters shown in a trace.'),
      N(5, 'Declares op, the name of the current operation.', 'The name decides which branch runs.', "let op = '' until the first operation is read.", 'Destructuring inside the loop would recreate it each pass.', 'Dispatching on a command name.'),
      N(6, 'Declares w, the word or prefix of the current operation.', 'Every operation takes exactly one string argument.', "let w = '' until the first operation is read.", 'Reading ops[k][1] everywhere would be harder to follow.', 'Naming a command argument.'),
      N(7, 'Declares cnt, the running count for a query.', 'Both count operations tally matching words.', 'let cnt = 0; reset per query.', 'filter(...).length would count in one line but hide the scan.', 'Counting matches in a scan.'),
      N(8, 'Declares the scan index t before the loop.', 't is watched, so it is declared once up front.', 'let t = 0, reused by the scan loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(9, 'Runs the operations one by one, in order.', 'Each call sees the store as earlier calls left it.', 'k runs over every operation.', 'Nothing else keeps the calls in order.', 'Replaying a sequence of calls on one object.'),
      N(10, 'Reads the operation name.', 'It picks the branch below.', 'The first entry of the pair, op = ops[k][0].', 'Destructuring [op, w] = ops[k] would read both at once.', 'Reading a command.'),
      N(11, 'Reads the word or prefix.', 'Every operation needs it.', 'The second entry of the pair, w = ops[k][1].', 'Nothing simpler reads it.', 'Reading a command argument.'),
      N(12, 'Checks for an insert.', 'Inserting just adds the word to the list.', "Compares op with 'insert'.", 'A switch would also dispatch, but the listing rules allow only if/else.', 'Dispatching on a command name.'),
      N(13, 'Adds the word to the list.', 'A repeated word is stored again, so counts see every copy.', 'words.push(w) appends it.', 'Keeping the list sorted would allow binary search, at a cost per insert.', 'Appending to a bag.'),
      N(14, 'Records null as the result of insert.', 'insert returns nothing, and the output keeps one entry per call.', 'out.push(null) adds a placeholder.', 'Skipping it would make results line up wrongly with the calls.', 'Void results in a design problem.'),
      N(15, 'Checks for an erase.', 'Erasing removes exactly one stored copy.', "Taken when op is 'erase'.", 'Nothing simpler tests it.', 'Dispatching on a command name.'),
      N(16, 'Removes one copy of the word from the list.', 'The word is guaranteed to be stored, and only one copy goes.', 'indexOf finds the first copy; splice cuts out one item there.', 'filter would remove every copy, which is wrong.', 'Removing one item from a bag.'),
      N(17, 'Records null as the result of erase.', 'erase returns nothing.', 'out.push(null) keeps the results in step.', 'Skipping it would misalign the results.', 'Void results in a design problem.'),
      N(19, 'Starts the count for this query at zero.', 'The previous query’s count must not carry over.', 'cnt goes back to 0.', 'Nothing simpler resets it.', 'Per-query resets.'),
      N(20, 'Scans every stored word.', 'Without an index, every word has to be looked at for every count.', 't runs over the whole list.', 'A trie avoids this scan entirely; that is the optimal approach.', 'Linear search over a collection.'),
      N(21, 'Checks an exact-count query against this word.', 'countWordsEqualTo counts copies equal to w.', 'Both the operation and the word must match.', 'Two nested ifs would do the same in more lines.', 'Equality filters.'),
      N(22, 'Counts this copy.', 'It equals w exactly.', 'cnt grows by one.', 'Nothing simpler records it.', 'Tallying matches.'),
      N(23, 'Checks a prefix-count query against this word.', 'countWordsStartingWith counts words that begin with w.', 'startsWith compares the first letters.', "slice(0, w.length) === w is the same test.", 'Prefix filters over a list of words.'),
      N(24, 'Counts this word as starting with the prefix.', 'Its first letters are exactly w.', 'cnt grows by one.', 'Nothing simpler records it.', 'Tallying matches.'),
      N(27, 'Records the count as this query’s result.', 'Both count operations return a number.', 'out.push(cnt) appends the number.', 'Returning early would stop the remaining operations.', 'Collecting query results.'),
      N(30, 'Returns every result in call order.', 'The caller expects one entry per operation.', 'out holds numbers and nulls.', 'Returning only the numbers would lose which call produced them.', 'The end of a replayed call sequence.'),
    ],
    complexity: { time: 'O(q·W·L)', space: 'O(W·L)', reason: 'Each of q count calls scans up to W stored words, comparing up to L letters each; erase also scans to find a copy. The list holds every word: O(W·L) letters.' },
  },
  optimal: {
    name: 'Trie with a pass count and an end count on every node',
    idea: 'Store the words in a trie whose nodes live in three parallel arrays: child links, how many stored words pass through the node, and how many end there. Insert walks the word adding 1 to each pass count and to the last node’s end count; erase walks it subtracting 1. Both counts are then answered by walking the query once: the end count or the pass count of the node reached.',
    watch: ['k', 'op', 'w', 'out', 'word', 'prefix', 'node', 'i', 'this.kids', 'this.pass', 'this.end', 'trie.kids', 'trie.pass', 'trie.end'],
    listing: `function solve({ ops }) {
  const trie = new Trie();
  const out = [];
  let k = 0;
  let op = '';
  let w = '';
  for (k = 0; k < ops.length; k++) {
    op = ops[k][0];
    w = ops[k][1];
    if (op === 'insert') {
      trie.insert(w);
      out.push(null);
    } else if (op === 'erase') {
      trie.erase(w);
      out.push(null);
    } else if (op === 'countWordsEqualTo') {
      out.push(trie.countWordsEqualTo(w));
    } else {
      out.push(trie.countWordsStartingWith(w));
    }
  }
  return out;
}
class Trie {
  constructor() {
    this.kids = [{}];
    this.pass = [0];
    this.end = [0];
  }
  insert(word) {
    let node = 0;
    let i = 0;
    for (i = 0; i < word.length; i++) {
      if (this.kids[node][word[i]] === undefined) {
        this.kids[node][word[i]] = this.kids.length;
        this.kids.push({});
        this.pass.push(0);
        this.end.push(0);
      }
      node = this.kids[node][word[i]];
      this.pass[node]++;
    }
    this.end[node]++;
  }
  find(word) {
    let node = 0;
    let i = 0;
    for (i = 0; i < word.length; i++) {
      if (this.kids[node][word[i]] === undefined) {
        return -1;
      }
      node = this.kids[node][word[i]];
    }
    return node;
  }
  countWordsEqualTo(word) {
    let node = this.find(word);
    if (node === -1) {
      return 0;
    }
    return this.end[node];
  }
  countWordsStartingWith(prefix) {
    let node = this.find(prefix);
    if (node === -1) {
      return 0;
    }
    return this.pass[node];
  }
  erase(word) {
    let node = 0;
    let i = 0;
    for (i = 0; i < word.length; i++) {
      node = this.kids[node][word[i]];
      this.pass[node]--;
    }
    this.end[node]--;
  }
}`,
    notes: [
      header,
      N(2, 'Creates one empty trie for the whole run.', 'Every operation works on the same store, as with a real object.', 'new Trie() runs the constructor below.', 'A fresh trie per operation would forget every insert.', 'Driving a design-problem class.'),
      N(3, 'Starts the list of results.', 'Each call adds one entry, null for insert and erase.', 'A plain array returned at the end.', 'Printing as it goes would lose the one-answer format.', 'Collecting one result per call.'),
      N(4, 'Declares the operation index k before the loop.', 'k is watched on every step.', 'let k = 0, reused by the for loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(5, 'Declares op, the current operation name.', 'It decides which method is called.', "let op = '' until the first operation is read.", 'Destructuring in the loop would recreate it each pass.', 'Dispatching on a command name.'),
      N(6, 'Declares w, the current word or prefix.', 'Every method takes one string.', "let w = '' until the first operation is read.", 'Reading ops[k][1] in every call would be harder to follow.', 'Naming a command argument.'),
      N(7, 'Runs the operations one by one, in order.', 'Each call sees the trie as the earlier calls left it.', 'k runs over every operation.', 'Nothing else keeps the calls in order.', 'Replaying a sequence of calls.'),
      N(8, 'Reads the operation name.', 'It picks the method to call.', 'op = ops[k][0], the first entry of the pair.', 'Destructuring would read both entries at once.', 'Reading a command.'),
      N(9, 'Reads the word or prefix.', 'It is passed to the method.', 'w = ops[k][1], the second entry of the pair.', 'Nothing simpler reads it.', 'Reading a command argument.'),
      N(10, 'Checks for an insert.', 'insert adds one copy of the word.', "Compares op with 'insert'.", 'A switch is not allowed by the listing rules; if/else does the same.', 'Dispatching on a command name.'),
      N(11, 'Inserts the word into the trie.', 'It must be counted by later queries.', 'trie.insert(w) walks and extends the trie.', 'Storing it in a list would make every count a full scan.', 'Calling a method on the design object.'),
      N(12, 'Records null as insert’s result.', 'insert returns nothing, but the results stay one per call.', 'out.push(null) adds a placeholder.', 'Skipping it would misalign the results.', 'Void results in a design problem.'),
      N(13, 'Checks for an erase.', 'erase removes one copy of a stored word.', "Taken when op is 'erase'.", 'Nothing simpler tests it.', 'Dispatching on a command name.'),
      N(14, 'Erases one copy of the word.', 'Later counts must no longer see it.', 'trie.erase(w) walks the word lowering the counts.', 'Deleting nodes would also work but needs care with shared prefixes.', 'Calling a method on the design object.'),
      N(15, 'Records null as erase’s result.', 'erase returns nothing.', 'out.push(null) keeps the results in step.', 'Skipping it would misalign the results.', 'Void results in a design problem.'),
      N(16, 'Checks for an exact-word count.', 'This query asks how many copies of w are stored.', "Taken when op is 'countWordsEqualTo'.", 'Nothing simpler tests it.', 'Dispatching on a command name.'),
      N(17, 'Records how many copies of w are stored.', 'The method’s number is this call’s result.', 'The count is pushed straight onto out.', 'Storing it in a variable first would add a line for nothing.', 'Collecting query results.'),
      N(19, 'Records how many stored words start with w.', 'The only operation left is the prefix count.', 'The count is pushed straight onto out.', 'Testing the name again would be redundant: parse allows only four names.', 'Collecting query results.'),
      N(22, 'Returns every result in call order.', 'The caller expects one entry per operation.', 'out holds numbers and nulls.', 'Returning only the numbers would lose which call produced them.', 'The end of a replayed call sequence.'),
      N(24, 'Declares the Trie class.', 'The problem asks for an object with four methods sharing one store.', 'A class body of methods only; the data is set in the constructor.', 'Plain functions over shared arrays would work but read less like the design asked for.', 'Design problems built around one data structure.'),
      N(25, 'Defines the constructor that sets up an empty trie.', 'Every trie starts with just a root node.', 'It runs once, when new Trie() is called.', 'Fields declared in the class body are not allowed by the listing rules.', 'Initialising an object’s state.'),
      N(26, 'Creates the child links, with one empty root.', 'kids[n] maps a letter to the child node of n; node 0 is the root.', 'An array of plain objects; a new node is a new {}.', 'Node objects with pointers work too; flat arrays are easy to draw and copy.', 'Array-based tries.'),
      N(27, 'Creates the pass counts, with 0 for the root.', 'pass[n] is how many stored words go through node n, which answers prefix counts.', 'An array parallel to kids.', 'Counting by walking the subtree would be much slower.', 'Augmenting a trie with counts.'),
      N(28, 'Creates the end counts, with 0 for the root.', 'end[n] is how many stored words end exactly at node n.', 'An array parallel to kids.', 'A boolean is not enough: the same word may be stored twice.', 'Multiset tries that count repeats.'),
      N(30, 'Defines insert, which adds one copy of a word.', 'Inserting updates the counts along the word’s path.', 'It walks the word letter by letter from the root.', 'Recursion would also walk the path, with more overhead.', 'Trie insertion, one node per letter.'),
      N(31, 'Starts at the root.', 'Every word begins at the root.', "node = 0, the root's number.", 'Nothing simpler names the root.', 'Trie walks from the root downward.'),
      N(32, 'Declares the letter index i before the loop.', 'i is watched on every step.', 'let i = 0, reused by the for loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(33, 'Visits every letter of the word.', 'Each letter is one step down the trie.', 'i runs from 0 to the last letter.', 'Nothing smaller covers every letter.', 'Walking a string.'),
      N(34, 'Checks whether the next node is missing.', 'A missing child means this prefix was never stored, so it must be created.', 'Looks up the letter in the current node’s links.', 'The in operator would test the same thing.', 'Creating trie nodes on demand.'),
      N(35, 'Links the letter to a new node number.', 'The new node will be the next array slot.', 'kids.length is the index the push below creates.', 'A global counter would also work; the length is always right.', 'Allocating ids in an array-based trie.'),
      N(36, 'Adds the new node’s empty links.', 'It has no children yet.', 'kids.push({}) adds an empty link table.', 'Nothing simpler creates it.', 'Growing an array-based trie.'),
      N(37, 'Adds the new node’s pass count.', 'No word passes through it yet.', 'pass.push(0) keeps the arrays the same length.', 'Nothing simpler creates it.', 'Growing parallel arrays together.'),
      N(38, 'Adds the new node’s end count.', 'No word ends at it yet.', 'end.push(0) keeps the arrays the same length.', 'Nothing simpler creates it.', 'Growing parallel arrays together.'),
      N(40, 'Moves down to the child for this letter.', 'The next letter continues from here.', 'node takes the child’s number.', 'Nothing simpler moves down.', 'Trie walks from the root downward.'),
      N(41, 'Counts this word as passing through the node.', 'Every prefix of the word gains one word.', 'pass[node] grows by one.', 'Counting at query time would need a subtree walk.', 'Maintaining prefix counts.'),
      N(43, 'Counts one more copy ending at the last node.', 'The whole word now has one more stored copy.', 'end[node] grows by one.', 'Nothing simpler records it.', 'Maintaining word counts.'),
      N(45, 'Defines find, which walks a string down the trie.', 'Both count methods need the node a string leads to.', 'It returns the node number, or -1 if the path breaks off.', 'Duplicating the walk in both methods would repeat code.', 'Shared lookup helpers.'),
      N(46, 'Starts at the root.', 'Every walk begins at the root.', "node = 0, the root's number.", 'Nothing simpler names the root.', 'Trie walks from the root downward.'),
      N(47, 'Declares the letter index i.', 'i is watched on every step.', 'let i = 0, reused by the for loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(48, 'Visits every letter of the string.', 'Each letter is one step down.', 'i runs over the string.', 'Nothing smaller covers it.', 'Walking a string.'),
      N(49, 'Checks whether the path breaks off here.', 'No stored word ever had this prefix.', 'A missing link means no child for this letter.', 'Nothing simpler tests it.', 'Failed trie lookups.'),
      N(50, 'Reports that the string leads nowhere.', 'No node exists for it, so both counts are 0.', 'Returns -1 as a "not found" marker.', 'Returning null would also work.', 'Early exit from a lookup.'),
      N(52, 'Moves down to the child for this letter.', 'The walk continues.', 'node takes the child’s number.', 'Nothing simpler moves down.', 'Trie walks from the root downward.'),
      N(54, 'Returns the node the whole string leads to.', 'Its counts answer both queries.', 'node is a plain number.', 'Returning the counts directly would need two versions of find.', 'Returning a lookup result.'),
      N(56, 'Defines countWordsEqualTo.', 'It answers how many copies of a word are stored.', 'It finds the word’s node and reads its end count.', 'A separate map of word counts would duplicate the data.', 'Exact-match queries on a trie.'),
      N(57, 'Finds the node the word leads to.', 'Its end count is the answer.', 'Calls find; -1 means no such path.', 'Walking inline would duplicate find.', 'Reusing a helper.'),
      N(58, 'Checks whether the word’s path is missing.', 'Then no copy can be stored.', 'Compares node with the marker -1.', 'Nothing simpler tests it.', 'Handling a failed lookup.'),
      N(59, 'Returns 0 for a word with no path.', 'No stored word has this spelling.', 'A literal 0, no lookup needed.', 'Nothing simpler answers it.', 'Answering a failed lookup.'),
      N(61, 'Returns how many copies end at the node.', 'end counts exactly the words spelled this way.', 'Reads end[node]; 0 if the path is only a prefix.', 'pass would also count longer words, which is wrong here.', 'Exact counts in a multiset trie.'),
      N(63, 'Defines countWordsStartingWith.', 'It answers how many stored words begin with a prefix.', 'It finds the prefix’s node and reads its pass count.', 'Walking the subtree would count the same words, slower.', 'Prefix queries on a trie.'),
      N(64, 'Finds the node the prefix leads to.', 'Its pass count is the answer.', 'Calls find; -1 means no such path.', 'Walking inline would duplicate find.', 'Reusing a helper.'),
      N(65, 'Checks whether the prefix’s path is missing.', 'Then no stored word starts with it.', 'Compares node with the marker -1.', 'Nothing simpler tests it.', 'Handling a failed lookup.'),
      N(66, 'Returns 0 for a prefix with no path.', 'No stored word starts this way.', 'A literal 0, no lookup needed.', 'Nothing simpler answers it.', 'Answering a failed lookup.'),
      N(68, 'Returns how many stored words pass through the node.', 'Every word with this prefix passes through exactly this node.', 'Reads pass[node].', 'Summing end counts below the node gives the same number, slower.', 'Prefix counts in a trie.'),
      N(70, 'Defines erase, which removes one copy of a word.', 'The word is guaranteed to be stored, so its path exists.', 'It walks the word lowering the counts it raised on insert.', 'Removing nodes would also be possible but is not needed: zero counts behave like absence.', 'Deletion by counting down.'),
      N(71, 'Starts at the root.', 'The walk retraces the insert path.', "node = 0, the root's number.", 'Nothing simpler names the root.', 'Trie walks from the root downward.'),
      N(72, 'Declares the letter index i.', 'i is watched on every step.', 'let i = 0, reused by the for loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(73, 'Visits every letter of the word.', 'Every node on the path lost one passing word.', 'i runs over the word.', 'Nothing smaller covers it.', 'Walking a string.'),
      N(74, 'Moves down to the child for this letter.', 'The word is stored, so the child exists.', 'node takes the child’s number; no existence check is needed.', 'Checking anyway would guard against a broken promise.', 'Trie walks on a known path.'),
      N(75, 'Removes this word from the node’s pass count.', 'One fewer stored word now has this prefix.', 'pass[node] shrinks by one.', 'Nothing simpler records it.', 'Maintaining prefix counts.'),
      N(77, 'Removes one copy from the last node’s end count.', 'One fewer copy of the whole word is stored.', 'end[node] shrinks by one.', 'Nothing simpler records it.', 'Maintaining word counts.'),
    ],
    complexity: { time: 'O(L) per call', space: 'O(T)', reason: 'Every method walks the word or prefix once, one node per letter (L letters), whatever the number of stored words. The trie keeps one node per distinct prefix ever inserted: T nodes at most the total length of the inserted words.' },
  },
  teaching: {
    statement: 'Build a word store with four calls: insert(word) adds one copy of a word (copies are counted separately); countWordsEqualTo(word) says how many copies of exactly that word are stored; countWordsStartingWith(prefix) says how many stored words begin with the prefix; erase(word) removes one copy of a word that is stored. Run a list of such calls in order and report what each returns.',
    inputFormat: 'ops: one call per line — the call name and one lowercase word, e.g. "countWordsStartingWith te".',
    outputFormat: 'A list with one entry per call: the number returned by a count call, or null for insert and erase.',
    intuition: 'Words sharing a prefix share a path in a trie. If every node remembers how many stored words pass through it and how many end there, a prefix count is the pass count of one node and an exact count is the end count of one node.',
    bruteForce: 'Keep a plain list of words and scan all of them for each count: O(W·L) per count call.',
    optimal: 'A trie with pass and end counts on every node: each call walks one path, O(L) per call, however many words are stored.',
    edgeCases: ['A one-letter word or prefix is a single step from the root.', 'A prefix whose path does not exist → both counts are 0.', 'A word erased down to zero copies leaves its nodes in place with zero counts, which behave like absence.', 'A string that is only a prefix of stored words has an exact count of 0.'],
    mistakes: ['Using a true/false end marker, which loses count when the same word is inserted twice.', 'Answering countWordsStartingWith with the end count instead of the pass count.', 'Erasing every copy instead of one.'],
    hints: ['What single number on a node would answer "how many stored words start with this prefix"?', 'How can erase undo exactly what insert did, without deleting any node?'],
    interview: 'Say up front that copies are counted separately and erase removes one copy. Store pass and end counts per node; mention that zero-count nodes can be pruned if memory matters, and that the root’s pass count would give the total number of words.',
  },
  examples: [
    { name: 'Repeated word, then erase', raw: { ops: 'insert cat\ninsert cat\ninsert car\ncountWordsEqualTo cat\ncountWordsStartingWith ca\nerase cat\ncountWordsEqualTo cat\ncountWordsStartingWith ca' }, why: 'Two copies of "cat" are counted separately, and erase removes only one of them.' },
    { name: 'Missing paths and bare prefixes', raw: { ops: 'insert dog\ncountWordsStartingWith do\ncountWordsEqualTo do\ncountWordsStartingWith x\ncountWordsEqualTo zzz' }, why: '"do" is a prefix of a stored word but not a stored word itself; "x" and "zzz" lead nowhere at all.' },
    { name: 'One letter, erased to zero', raw: { ops: 'insert a\nerase a\ncountWordsStartingWith a\ncountWordsEqualTo a' }, why: 'The smallest words: after the erase the node is still there but both counts are 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_OPS);
    const letters = rand() < 0.5 ? 'ab' : 'abc';
    const stored: string[] = [];
    const lines: string[] = [];
    for (let k = 0; k < n; k++) {
      const r = rand();
      if (r < 0.4 || (stored.length === 0 && r < 0.7)) {
        const w = randWord(rand, randInt(rand, 1, 4), letters);
        stored.push(w);
        lines.push(`insert ${w}`);
      } else if (r < 0.55 && stored.length > 0) {
        const at = randInt(rand, 0, stored.length - 1);
        lines.push(`erase ${stored[at] ?? 'a'}`);
        stored.splice(at, 1);
      } else if (r < 0.8) {
        lines.push(`countWordsEqualTo ${randWord(rand, randInt(rand, 1, 4), letters)}`);
      } else {
        lines.push(`countWordsStartingWith ${randWord(rand, randInt(rand, 1, 3), letters)}`);
      }
    }
    return { ops: lines.join('\n') };
  },
});
