import type { Parsed, Viz } from '../../../types.js';
import { err } from '../../../inputs.js';
import { textViz, wordList } from '../../basics/kit.js';
import { N, S, doocs, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly dictionary: string[];
  readonly sentence: string;
}

const MAX_ROOTS = 6;
const MAX_ROOT_LEN = 6;
const MAX_WORDS = 6;
const MAX_WORD_LEN = 10;

const header = solveNote(
  'replaces every word of the sentence that starts with a dictionary root by the shortest such root, and returns the new sentence',
  'dictionary (the roots) and sentence',
  'A plain function is enough; the root lookup is the only part that changes between approaches.',
  'Shortening words to their stems: search indexing, grouping words by a known prefix, auto-collapsing long identifiers.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The words of the sentence as rows; the current word is highlighted. */
function wordsPic(v: Vars, input: In): Viz {
  const words = Array.isArray(v['words']) ? (v['words'] as string[]) : input.sentence.split(' ');
  const i = num(v['i']);
  const len = num(v['len']);
  return textViz(
    words.map((w, k) => ({
      label: `word ${S(k)}`,
      text: w,
      hot: k === i ? Array.from({ length: len === null ? w.length : Math.min(len, w.length) }, (_, j): number => j) : [],
      done: i !== null && k < i ? Array.from({ length: w.length }, (_, j): number => j) : [],
    })),
    'sentence words, letter by letter',
  );
}

/** The trie drawn from its child maps and end flags. */
function triePic(v: Vars): Viz {
  const kids = Array.isArray(v['trie']) ? (v['trie'] as Array<Record<string, number>>) : [{}];
  const end = Array.isArray(v['end']) ? (v['end'] as boolean[]) : [false];
  const nodes: { id: number; ch: string; parent: number | null; end: number; prefix: number }[] = [{ id: 0, ch: '', parent: null, end: 0, prefix: 0 }];
  const parent: number[] = [-1];
  kids.forEach((links, id) => {
    for (const [ch, child] of Object.entries(links)) {
      parent[child] = id;
      nodes.push({ id: child, ch, parent: id, end: end[child] === true ? 1 : 0, prefix: 0 });
    }
  });
  nodes.sort((a, b) => a.id - b.id);
  for (const n of nodes) {
    if (n.end === 0) continue;
    let at: number | undefined = n.id;
    while (at !== undefined && at > 0) {
      const m = nodes[at];
      if (m !== undefined) nodes[at] = { ...m, prefix: m.prefix + 1 };
      at = parent[at];
    }
  }
  const path: number[] = [];
  let at = num(v['node']);
  while (at !== null && at >= 0 && path.length <= nodes.length) {
    path.unshift(at);
    at = at === 0 ? null : (parent[at] ?? null);
  }
  const words = Array.isArray(v['words']) ? (v['words'] as string[]) : [];
  const i = num(v['i']);
  const r = typeof v['r'] === 'string' ? v['r'] : null;
  const word = r ?? (i !== null ? (words[i] ?? '') : '');
  const k = r !== null ? null : num(v['k']);
  return { kind: 'trie', nodes, path, word, at: k !== null && k < word.length ? k : null, answers: words };
}

export const replaceWords = problem<In, string>({
  id: 'replace-words',
  title: 'Replace Words',
  source: xCredit('x049', 'Replace Words', [
    page('TakeUForward article: "Replace Words"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/replace-words'),
    doocs(648, 'Replace Words'),
    leetcode('replace-words', 648, 'Replace Words'),
  ]),
  family: 'trie',
  catalogueIds: ['x049'],
  fields: [
    { name: 'dictionary', label: 'Roots', hint: `Lowercase words separated by commas or spaces. 1 to ${S(MAX_ROOTS)} of them, each 1 to ${S(MAX_ROOT_LEN)} letters.` },
    { name: 'sentence', label: 'Sentence', hint: `Lowercase words separated by single spaces. 1 to ${S(MAX_WORDS)} words, each 1 to ${S(MAX_WORD_LEN)} letters.` },
  ],
  limits: `1–${S(MAX_ROOTS)} roots of 1–${S(MAX_ROOT_LEN)} lowercase letters; a sentence of 1–${S(MAX_WORDS)} words of 1–${S(MAX_WORD_LEN)} lowercase letters, single spaces between them. (The original allows 1000 roots of up to 100 letters and a sentence of up to 10⁶ characters; small inputs keep the trie readable.)`,
  parse(raw): Parsed<In> {
    const d = wordList(raw['dictionary'], 'dictionary', { min: 1, max: MAX_ROOTS, maxLen: MAX_ROOT_LEN });
    if (!d.ok) return d;
    const s = (raw['sentence'] ?? '').trim();
    if (s === '') return err('sentence', 'Enter a sentence: lowercase words separated by single spaces.');
    if (!/^[a-z]+( [a-z]+)*$/.test(s)) return err('sentence', 'Use only lowercase letters a–z, with exactly one space between words.');
    const words = s.split(' ');
    if (words.length > MAX_WORDS) return err('sentence', `${S(words.length)} words is over the limit of ${S(MAX_WORDS)}.`);
    const long = words.find((w) => w.length > MAX_WORD_LEN);
    if (long !== undefined) return err('sentence', `"${long}" is longer than ${S(MAX_WORD_LEN)} letters.`);
    return { ok: true, input: { dictionary: d.input, sentence: s } };
  },
  oracle({ dictionary, sentence }) {
    const roots = [...new Set(dictionary)].sort((a, b) => a.length - b.length);
    const re = new RegExp(`^(?:${roots.join('|')})`);
    return sentence
      .split(' ')
      .map((w) => re.exec(w)?.[0] ?? w)
      .join(' ');
  },
  format: (o) => o,
  pic: (v) => triePic(v),
  brute: {
    name: 'Compare every word with every root',
    idea: 'For each word, go through the whole dictionary and test whether the word starts with that root; keep the shortest root that matches. Simple, but each word is compared with every root, so the work is about (words × roots × root length).',
    watch: ['words', 'i', 'root', 'r'],
    pic: wordsPic,
    listing: `function solve({ dictionary, sentence }) {
  const words = sentence.split(' ');
  for (let i = 0; i < words.length; i++) {
    let root = words[i];
    for (const r of dictionary) {
      if (words[i].startsWith(r) && r.length < root.length) {
        root = r;
      }
    }
    words[i] = root;
  }
  return words.join(' ');
}`,
    notes: [
      header,
      N(2, 'Splits the sentence into its words.', 'Each word is replaced on its own; spaces only separate them.', 'split(\' \') works because words are separated by exactly one space.', 'Splitting on /\\s+/ would also cope with extra spaces, which the input never has.', 'Turning a sentence into a list of tokens.'),
      N(3, 'Goes through the words one by one.', 'Every word may have a root to be swapped in.', 'i runs over the word positions from 0.', 'map with a callback would hide the steps inside one line.', 'Processing each token of a sentence.'),
      N(4, 'Starts root as the whole word, the answer if no root matches.', 'A word with no matching root stays as it is.', 'The word itself is also the longest possible match, so any real root is shorter or equal.', 'Starting with null and a check at the end does the same with more code.', 'Using the default answer as the starting best.'),
      N(5, 'Tries every root in the dictionary.', 'Without any index, the only way to find matching roots is to check them all.', 'r takes each root in dictionary order.', 'A hash set of roots avoids this scan; that is the better version.', 'An exhaustive scan over candidates.'),
      N(6, 'Checks that the word starts with r and that r is shorter than the best so far.', 'Only roots at the start of the word count, and the shortest one wins.', 'startsWith compares the first r.length letters; && skips the length test on a mismatch.', 'Using includes would wrongly accept a root found in the middle of the word.', 'Filtering candidates and keeping the shortest.'),
      N(7, 'Remembers r as the shortest matching root so far.', 'It beats every earlier match on length.', 'root is overwritten with r.', 'Breaking out here would be wrong: a later root may be shorter.', 'Updating a running minimum.'),
      N(10, 'Puts the chosen root (or the word itself) back in place.', 'The word at position i is now settled.', 'words[i] takes root.', 'Pushing into a new array works the same way.', 'Writing a result back into its slot.'),
      N(12, 'Joins the words back into a sentence.', 'The answer is a sentence, single spaces between words.', 'join(\' \') puts one space between neighbours.', 'Building the string with + in the loop works but is clumsier.', 'Turning tokens back into text.'),
    ],
    complexity: { time: 'O(W · D · L)', space: 'O(S)', reason: 'Each of the W words is compared with all D roots, each comparison up to L letters long; the words array holds the sentence\'s S characters.' },
  },
  better: {
    name: 'Look up each prefix in a hash set of roots',
    idea: 'Put the roots in a hash set. For each word, try its prefixes from the shortest upward — one letter, two letters, … — and stop at the first one that is in the set. That first hit is automatically the shortest root. No scan of the dictionary per word, but each prefix is copied and hashed, so a word of length m costs O(m²).',
    watch: ['roots', 'words', 'i', 'len', 'prefix'],
    pic: wordsPic,
    listing: `function solve({ dictionary, sentence }) {
  const roots = new Set(dictionary);
  const words = sentence.split(' ');
  for (let i = 0; i < words.length; i++) {
    for (let len = 1; len <= words[i].length; len++) {
      const prefix = words[i].slice(0, len);
      if (roots.has(prefix)) {
        words[i] = prefix;
        break;
      }
    }
  }
  return words.join(' ');
}`,
    notes: [
      header,
      N(2, 'Puts every root into a hash set.', 'A set answers "is this string a root?" in about constant time per lookup.', 'new Set(dictionary) also drops repeated roots.', 'An array with includes would scan the whole dictionary each time.', 'Building a membership index.'),
      N(3, 'Splits the sentence into its words.', 'Each word is replaced on its own.', 'split(\' \') works because words are separated by exactly one space.', 'A regular expression split is only needed for irregular spacing.', 'Turning a sentence into a list of tokens.'),
      N(4, 'Goes through the words one by one.', 'Every word may have a root to be swapped in.', 'i runs over the word positions from 0.', 'map with a callback would hide the steps inside one line.', 'Processing each token of a sentence.'),
      N(5, 'Tries prefix lengths from 1 up to the whole word.', 'Shortest first means the first hit is the shortest root; no comparison of lengths is needed.', 'len grows by one up to words[i].length.', 'Trying longest first would need to keep going to find the shortest.', 'Searching candidates in order of preference.'),
      N(6, 'Cuts the first len letters of the word.', 'That prefix is the candidate root.', 'slice(0, len) makes a new string of length len.', 'Building the prefix one letter at a time avoids the copy; a trie goes further.', 'Generating prefixes of a string.'),
      N(7, 'Checks whether this prefix is a root.', 'A hit means the shortest matching root is found.', 'roots.has looks the string up in the set.', 'Checking the dictionary array directly would be the brute force again.', 'Membership test in a hash set.'),
      N(8, 'Replaces the word by the root.', 'This root is the shortest that matches.', 'words[i] takes prefix.', 'A separate output array would work the same way.', 'Writing a result back into its slot.'),
      N(9, 'Stops trying longer prefixes for this word.', 'Any longer root would lose to the one just found.', 'break leaves the inner loop only.', 'Without it, the loop would read the shortened word and stop anyway, but less clearly.', 'Stopping at the first acceptable candidate.'),
      N(13, 'Joins the words back into a sentence.', 'The answer is a sentence, single spaces between words.', 'join(\' \') puts one space between neighbours.', 'Building the string with + in the loop works but is clumsier.', 'Turning tokens back into text.'),
    ],
    complexity: { time: 'O(D·L + Σ m²)', space: 'O(D·L + S)', reason: 'Building the set hashes every root (D roots of up to L letters); each word of length m tries m prefixes, each copied and hashed in O(m). The set and the words take the rest.' },
  },
  optimal: {
    name: 'Trie of roots, walk each word once',
    idea: 'Store the roots in a trie, a tree with one letter per edge. To find a word\'s root, walk down the trie along the word\'s letters: the first node marked as a root end gives the shortest root; falling off the trie means no root matches. Each letter is looked at once.',
    watch: ['trie', 'end', 'words', 'r', 'ch', 'i', 'k', 'node', 'next'],
    listing: `function solve({ dictionary, sentence }) {
  const words = sentence.split(' ');
  const trie = [{}];
  const end = [false];
  for (const r of dictionary) {
    let node = 0;
    for (const ch of r) {
      if (trie[node][ch] === undefined) {
        trie[node][ch] = trie.length;
        trie.push({});
        end.push(false);
      }
      node = trie[node][ch];
    }
    end[node] = true;
  }
  for (let i = 0; i < words.length; i++) {
    let node = 0;
    for (let k = 0; k < words[i].length; k++) {
      const next = trie[node][words[i][k]];
      if (next === undefined) {
        break;
      }
      node = next;
      if (end[node]) {
        words[i] = words[i].slice(0, k + 1);
        break;
      }
    }
  }
  return words.join(' ');
}`,
    notes: [
      header,
      N(2, 'Splits the sentence into its words.', 'Each word is looked up in the trie on its own.', 'split(\' \') works because words are separated by exactly one space.', 'Walking the sentence character by character avoids the split but mixes two jobs.', 'Turning a sentence into a list of tokens.'),
      N(3, 'Creates the trie with only its root node, node 0.', 'Every root will be a path of letters starting here.', 'trie[n] maps a letter to the child node\'s number; node 0 has no children yet.', 'An array of 26 slots per node is the classic layout; a small map keeps the picture short.', 'Starting a trie stored as an array of nodes.'),
      N(4, 'Marks node 0 as not the end of any root.', 'Roots have at least one letter, so the empty prefix is never a root.', 'end[n] is true when the path to node n spells a whole root.', 'Storing the root string at the node also works and helps when returning it.', 'Flagging word ends in a trie.'),
      N(5, 'Inserts the roots one by one.', 'Every root must be in the trie before any word is looked up.', 'r takes each root in dictionary order.', 'Inserting in any order gives the same trie.', 'Building a trie from a word list.'),
      N(6, 'Starts this root\'s path at the trie root.', 'Every insertion begins from the top.', 'node is 0, the root of the trie.', 'Nothing else is the start of every path.', 'Beginning a trie walk.'),
      N(7, 'Goes through the letters of the root.', 'Each letter is one step down the trie.', 'for…of on a string yields its characters in order.', 'An index loop over r reads the same letters.', 'Walking a word letter by letter.'),
      N(8, 'Checks whether this node already has a child for the letter.', 'Roots that share a beginning share nodes; a new node is only needed for a new letter.', 'A missing key in the map reads as undefined.', 'Using in or hasOwnProperty works the same.', 'Creating trie nodes on demand.'),
      N(9, 'Links the letter to a new node number.', 'The new node will be the next free index in the array.', 'trie.length is that index, before the push.', 'Generating ids with a counter does the same.', 'Allocating a node in an array-backed tree.'),
      N(10, 'Adds the new node with no children.', 'Its own letters will be filled in by later steps or roots.', 'push appends an empty map.', 'Allocating all nodes up front would waste memory.', 'Growing an array-backed tree.'),
      N(11, 'Marks the new node as not a root end yet.', 'end must have one flag per node.', 'push appends false.', 'A Set of end-node ids would also work.', 'Keeping parallel arrays in step.'),
      N(13, 'Steps down to the child for this letter.', 'The next letter continues from there.', 'node takes trie[node][ch], which now surely exists.', 'Nothing simpler moves down the trie.', 'Advancing a trie walk.'),
      N(15, 'Marks the last node of the root as a root end.', 'A word passing through this node has this root as a prefix.', 'end[node] becomes true.', 'Counting ends instead would allow duplicates to be counted, which is not needed here.', 'Finishing a trie insertion.'),
      N(17, 'Goes through the words one by one.', 'Each word is replaced by its shortest root, if any.', 'i runs over the word positions from 0.', 'map with a callback would hide the steps inside one line.', 'Processing each token of a sentence.'),
      N(18, 'Starts the walk for this word at the trie root.', 'Matching always begins at the first letter.', 'node is 0, the root of the trie.', 'Nothing else is the start of every root.', 'Beginning a trie lookup.'),
      N(19, 'Reads the word letter by letter.', 'Each letter moves one level down the trie.', 'k is the index of the letter being matched.', 'for…of would hide k, which is needed to cut the root.', 'Walking a word letter by letter.'),
      N(20, 'Looks up the child for this letter.', 'It tells whether any root continues with this letter.', 'next is the child\'s number, or undefined if there is none.', 'Checking the dictionary again would be the brute force.', 'Following one trie edge.'),
      N(21, 'Checks whether the trie has no such child.', 'Then no root starts with the letters read so far.', 'undefined means the edge does not exist.', 'Checking before reading would need the same lookup twice.', 'Detecting a dead end in a trie walk.'),
      N(22, 'Gives up on this word, which keeps its original form.', 'No root can match once the path ends.', 'break leaves the letter loop; words[i] is unchanged.', 'Continuing would read undefined nodes.', 'Stopping a failed search early.'),
      N(24, 'Steps down to that child.', 'The letters read so far are a prefix of some root.', 'node takes next.', 'Nothing simpler moves down the trie.', 'Advancing a trie walk.'),
      N(25, 'Checks whether a root ends at this node.', 'The first root end met is the shortest root of the word.', 'end[node] is true exactly at root ends.', 'Waiting for the deepest end would give the longest root instead.', 'Stopping at the first word end in a trie.'),
      N(26, 'Replaces the word by its first k + 1 letters.', 'Those letters spell the shortest matching root.', 'slice(0, k + 1) keeps letters 0 to k.', 'Storing the root string at each end node avoids the slice.', 'Cutting a string at a found boundary.'),
      N(27, 'Stops reading this word.', 'The shortest root is found; longer ones do not matter.', 'break leaves the letter loop.', 'Without it the loop would keep reading the shortened word.', 'Stopping at the first acceptable match.'),
      N(31, 'Joins the words back into a sentence.', 'The answer is a sentence, single spaces between words.', 'join(\' \') puts one space between neighbours.', 'Building the string with + in the loop works but is clumsier.', 'Turning tokens back into text.'),
    ],
    complexity: { time: 'O(D + S)', space: 'O(D)', reason: 'Inserting the roots reads each of their D letters once; each sentence letter is read at most once while walking down. The trie has at most D nodes (×26 slots if each node is a 26-slot array).' },
  },
  teaching: {
    statement: 'You are given a list of roots and a sentence of lowercase words separated by single spaces. Every word that begins with one or more of the roots must be replaced by the shortest of those roots. Words that begin with no root stay as they are. Return the resulting sentence.',
    inputFormat: 'dictionary: the roots, lowercase words separated by commas or spaces. sentence: lowercase words separated by single spaces.',
    outputFormat: 'The sentence after the replacements, words separated by single spaces.',
    intuition: 'The question for each word is "which of its prefixes is a root, and which is the shortest?". Reading the word from its first letter down a trie of roots answers it directly: the first root end reached is the shortest root, and leaving the trie means there is none.',
    bruteForce: 'Compare each word with every root using startsWith and keep the shortest match: O(words × roots × root length).',
    optimal: 'Insert all roots into a trie, then walk each word down it and stop at the first root end: O(total root letters + sentence length). A hash set of roots tried shortest-prefix-first is a simpler middle step at O(m²) per word.',
    edgeCases: ['One root of one letter: every word starting with that letter becomes that letter.', 'A one-letter sentence: the word is replaced only if it is itself a root.', 'A root equal to the whole word: the word stays the same.', 'Two roots where one is a prefix of the other: the shorter one wins.', 'A word shorter than every root it begins like: no replacement.', 'A sentence of up to 10⁶ characters: quadratic work per word is too slow, so read each letter once.'],
    mistakes: ['Keeping the first matching root in dictionary order instead of the shortest.', 'Matching a root anywhere in the word (includes) instead of only at the start.', 'In the trie, continuing past the first root end and returning a longer root.', 'Forgetting to mark the end of each root, so a path that merely continues looks like a root.'],
    hints: ['If you try a word\'s prefixes from shortest to longest, which matching root do you find first?', 'What structure lets you check all prefixes of a word in a single left-to-right pass?'],
    interview: 'Clarify "shortest root wins" and that roots must sit at the start of a word. Give the startsWith baseline, then the hash-set-of-prefixes idea, then the trie with an end flag. State the trie cost as total root letters plus sentence length.',
  },
  examples: [
    { name: 'Shortest root wins', raw: { dictionary: 'sunf, sun, moon', sentence: 'sunflower moonlight star sunny' }, why: 'sunflower matches both sunf and sun; the shorter, sun, is used. star has no root and stays.' },
    { name: 'One-letter root and word', raw: { dictionary: 'q', sentence: 'q' }, why: 'The smallest case: the root is the whole word, so nothing visibly changes.' },
    { name: 'No root matches', raw: { dictionary: 'xyz', sentence: 'xy apple' }, why: 'xy is shorter than the only root it begins like, and apple falls off the trie at once: the sentence is unchanged.' },
    { name: 'Longer root inserted first', raw: { dictionary: 'abcd, ab', sentence: 'abcde abx' }, why: 'ab reuses the nodes made for abcd; both words become ab.' },
  ],
  generate(rand) {
    const letters = rand() < 0.6 ? 'abc' : 'abcdefghij';
    const pick = (len: number): string => Array.from({ length: len }, (): string => letters[randInt(rand, 0, letters.length - 1)] ?? 'a').join('');
    const roots = Array.from({ length: randInt(rand, 1, MAX_ROOTS) }, (): string => pick(randInt(rand, 1, rand() < 0.7 ? 3 : MAX_ROOT_LEN)));
    const words = Array.from({ length: randInt(rand, 1, MAX_WORDS) }, (): string => pick(randInt(rand, 1, rand() < 0.7 ? 5 : MAX_WORD_LEN)));
    return { dictionary: roots.join(', '), sentence: words.join(' ') };
  },
});
