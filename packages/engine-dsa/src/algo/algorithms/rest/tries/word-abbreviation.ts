import type { Parsed, Viz } from '../../../types.js';
import { hashViz, randWord, wordList } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly words: string[];
}

const header = solveNote(
  'returns, for every word in order, its shortest abbreviation that no other word in the list shares',
  'words',
  'A plain function plus one small helper, shorten, that builds the abbreviation for a given prefix length.',
  'Shortening names in a crowded table or menu while keeping every entry distinguishable.',
);

const shortenNotes = (fn: number) => [
  N(fn, 'Starts shorten: the abbreviation of w that keeps its first p letters.', 'Both approaches build abbreviations the same way, so the rule lives in one helper.', 'Takes the word and the prefix length p (at least 1).', 'Inlining it would repeat the rule in several places.', 'A helper that turns a choice (p) into a string.'),
  N(fn + 1, 'Builds prefix + count of skipped letters + last letter.', 'This is the abbreviation format: "intent" with p = 2 is "in3t".', 'slice keeps p letters; w.length - p - 1 letters are skipped; w[w.length - 1] is the last letter.', 'A template string would read the same.', 'Composing a string from parts.'),
  N(fn + 2, 'Returns the abbreviation only if it is shorter than the word.', 'An abbreviation that saves nothing is replaced by the word itself.', 'Compares the two lengths.', 'Using <= would keep useless abbreviations like "a1b" for "aab".', 'Falling back when a transformation does not help.'),
];

interface TNode {
  id: number;
  ch: string;
  parent: number | null;
  end: number;
  prefix: number;
}

/** The optimal listing's grouped trie (ids shifted by one under a drawing-only root 0). */
function groupedTrie(words: ReadonlyArray<string>, upto: number): TNode[] {
  const nodes: TNode[] = [{ id: 0, ch: '', parent: null, end: 0, prefix: 0 }];
  const kids: Array<Record<string, number>> = [];
  const roots = new Map<string, number>();
  words.forEach((w, wi) => {
    const key = S(w.length) + (w[w.length - 1] ?? '');
    let node = roots.get(key);
    if (node === undefined) {
      node = kids.length;
      roots.set(key, node);
      kids.push({});
      nodes.push({ id: node + 1, ch: `len ${S(w.length)}, ends ${w[w.length - 1] ?? ''}`, parent: 0, end: 0, prefix: 0 });
    }
    for (const ch of w) {
      const here: Record<string, number> = kids[node] ?? {};
      let next: number | undefined = here[ch];
      if (next === undefined) {
        next = kids.length;
        here[ch] = next;
        kids.push({});
        nodes.push({ id: next + 1, ch, parent: node + 1, end: 0, prefix: 0 });
      }
      node = next;
      const t = nodes.find((x) => x.id === next + 1);
      if (t !== undefined && wi < upto) t.prefix++;
    }
    const t = nodes.find((x) => x.id === (node ?? 0) + 1);
    if (t !== undefined && wi < upto) t.end++;
  });
  return nodes;
}

function triePic(input: In, v: Readonly<Record<string, unknown>>, line: number): Viz {
  const second = line >= 27;
  const idx = !second && typeof v['w'] === 'string' ? input.words.indexOf(v['w']) : input.words.length;
  const all = groupedTrie(input.words, idx);
  const count = typeof v['kids.length'] === 'number' ? v['kids.length'] : 0;
  const nodes = all.filter((x) => x.id <= count);
  const at = typeof v['node'] === 'number' && v['node'] + 1 <= count ? v['node'] + 1 : null;
  const path: number[] = [];
  for (let x: number | null = at; x !== null; x = nodes.find((y) => y.id === x)?.parent ?? null) path.unshift(x);
  const out = Array.isArray(v['out']) ? (v['out'] as string[]) : [];
  return { kind: 'trie', nodes, path, word: typeof v['w'] === 'string' ? v['w'] : '', at, answers: out.map((a, i) => `${input.words[i] ?? ''} → ${a}`) };
}

function tablePic(input: In, v: Readonly<Record<string, unknown>>): Viz {
  const abbr = Array.isArray(v['abbr']) ? (v['abbr'] as string[]) : [];
  const table = input.words.map((w, i): [string, string] => [w, abbr[i] ?? '']);
  const i = typeof v['i'] === 'number' && v['i'] < input.words.length ? v['i'] : null;
  const hot = typeof v['k'] === 'number' ? (input.words[v['k']] ?? null) : typeof v['j'] === 'number' ? (input.words[v['j']] ?? null) : null;
  return hashViz(input.words.map((w) => w.length), table, i, hot);
}

export const wordAbbreviation = problem<In, string[]>({
  id: 'word-abbreviation',
  title: 'Word Abbreviation',
  source: restCredit(380, 'Word Abbreviation', [
    page('TakeUForward practice page: "Word Abbreviation"', 'https://takeuforward.org/practice/dsa/word-abbreviation'),
    doocs(527, 'Word Abbreviation'),
    leetcode('word-abbreviation', 527, 'Word Abbreviation'),
  ]),
  family: 'trie',
  catalogueIds: ['t0380'],
  fields: [
    { name: 'words', label: 'Words', hint: '1 to 6 different lowercase words, each 2 to 8 letters, separated by spaces or commas.' },
  ],
  limits: '1–6 different lowercase words of 2–8 letters. (The original allows 400 words of up to 400 letters; this size keeps every step readable.)',
  parse(raw): Parsed<In> {
    const w = wordList(raw['words'], 'words', { min: 1, max: 6, maxLen: 8 });
    if (!w.ok) return w;
    const short = w.input.find((x) => x.length < 2);
    if (short !== undefined) return err('words', `"${short}" has fewer than 2 letters; every word needs at least 2.`);
    if (new Set(w.input).size !== w.input.length) return err('words', 'A word is listed twice; every word must be different.');
    return { ok: true, input: { words: w.input } };
  },
  oracle({ words }) {
    return words.map((w) => {
      let need = 1;
      for (const o of words) {
        if (o === w || o.length !== w.length || o[o.length - 1] !== w[w.length - 1]) continue;
        let c = 0;
        while (c < w.length && o[c] === w[c]) c++;
        need = Math.max(need, c + 1);
      }
      const a = `${w.slice(0, need)}${S(w.length - need - 1)}${w[w.length - 1] ?? ''}`;
      return a.length < w.length ? a : w;
    });
  },
  format: (o) => o.join(', '),
  pic: (v, input, line) => triePic(input, v, line),
  brute: {
    name: 'Grow clashing prefixes until they differ',
    idea: 'Start every word with a one-letter prefix. For each word, look for later words with exactly the same abbreviation; if there are any, give all of them one more prefix letter and look again. Repeat until the word\'s abbreviation is unique.',
    watch: ['i', 'j', 'k', 'same', 'pre', 'abbr', 's'],
    pic: (v, input) => tablePic(input, v),
    listing: `function solve({ words }) {
  const pre = words.map(() => 1);
  const abbr = words.map((w) => shorten(w, 1));
  for (let i = 0; i < words.length; i++) {
    while (true) {
      const same = [];
      for (let j = i + 1; j < words.length; j++) {
        if (abbr[j] === abbr[i]) {
          same.push(j);
        }
      }
      if (same.length === 0) {
        break;
      }
      same.push(i);
      for (const k of same) {
        pre[k]++;
        abbr[k] = shorten(words[k], pre[k]);
      }
    }
  }
  return abbr;
}
function shorten(w, p) {
  const s = w.slice(0, p) + (w.length - p - 1) + w[w.length - 1];
  return s.length < w.length ? s : w;
}`,
    notes: [
      header,
      N(2, 'Gives every word a prefix length of 1.', 'The shortest abbreviation keeps only the first letter.', 'map builds an array of 1s, one per word.', 'new Array(n).fill(1) is the same.', 'Starting every item at its cheapest option.'),
      N(3, 'Builds every word\'s first abbreviation.', 'Clashes are found by comparing these strings.', 'map calls shorten with prefix length 1 for each word.', 'Computing abbreviations only when compared would repeat work.', 'Caching a derived value per item.'),
      N(4, 'Picks word i to make unique.', 'Each word is settled against the words after it, in order.', 'i runs over every index.', 'Comparing against earlier words too would not change the result here.', 'Settling items one at a time.'),
      N(5, 'Repeats until word i has no clash left.', 'One extra letter may not be enough; the loop keeps adding letters.', 'while (true) runs until the break below.', 'A counter-limited loop would need a bound proved separately.', 'Repeat-until-stable loops.'),
      N(6, 'Starts an empty list of clashing words.', 'All words that share word i\'s abbreviation must grow together.', 'A fresh array on every round.', 'A Set would work too; indices are already unique.', 'Collecting a conflict group.'),
      N(7, 'Picks a later word j to compare with word i.', 'Earlier words have already been made unique.', 'j runs from i + 1 to the end.', 'Starting at 0 is also safe but repeats settled checks.', 'Scanning for conflicts.'),
      N(8, 'Checks whether word j has the same abbreviation as word i.', 'Equal abbreviations cannot tell the two words apart.', 'Compares the two strings exactly.', 'Comparing words by length and last letter would be the trie version\'s grouping.', 'Detecting a collision.'),
      N(9, 'Adds word j to the clash group.', 'It will get one more prefix letter together with word i.', 'Pushes the index j.', 'Growing j immediately would change abbreviations mid-scan.', 'Collecting a conflict group.'),
      N(12, 'Checks whether word i clashed with nobody.', 'Then its abbreviation is already unique among the later words.', 'An empty clash list means no match was found.', 'Testing a boolean flag would hold the same fact.', 'The exit test of a repeat-until-stable loop.'),
      N(13, 'Stops working on word i.', 'Its abbreviation is final.', 'break leaves the while loop; the for loop moves to the next i.', 'return would end the whole solve too early.', 'Leaving a loop once a goal is met.'),
      N(15, 'Adds word i itself to the clash group.', 'Word i must grow too, or it would stay equal to the others.', 'Pushes the index i.', 'Growing word i separately would be the same work in another line.', 'Including the pivot in its own conflict group.'),
      N(16, 'Takes each word k in the clash group.', 'Every clashing word gets one more prefix letter.', 'A for…of loop over the indices collected.', 'Growing only one of them could leave the others equal.', 'Updating a whole conflict group.'),
      N(17, 'Adds one letter to word k\'s prefix.', 'A longer prefix shows more of the word, so clashing words eventually differ.', 'pre[k] grows by one.', 'Jumping straight to the longest common prefix + 1 is the trie version\'s shortcut.', 'Incremental refinement.'),
      N(18, 'Rebuilds word k\'s abbreviation with the longer prefix.', 'The next round compares the new strings.', 'Calls shorten with the new prefix length.', 'Patching the old string by hand is error-prone.', 'Recomputing a cached value after a change.'),
      N(22, 'Returns every word\'s abbreviation.', 'Every word has been made unique against all later ones.', 'abbr is in input order, as asked.', 'Returning a map from word to abbreviation would lose the order.', 'The end of the refinement.'),
      ...shortenNotes(24),
    ],
    complexity: { time: 'O(n²·m²)', space: 'O(n·m)', reason: 'A word can grow up to m times, and each round compares against up to n other abbreviations of length up to m. The abbreviations stored take O(n·m).' },
  },
  optimal: {
    name: 'Group by length and last letter, one trie per group',
    idea: 'Two abbreviations can only be equal when the words have the same length and the same last letter, so group the words that way. In each group build a trie that counts how many words pass through every node. A word needs exactly as many prefix letters as it takes to reach a node only it passes through.',
    watch: ['w', 'key', 'ch', 'node', 'k', 'out', 'kids.length', 's'],
    listing: `function solve({ words }) {
  const kids = [];
  const count = [];
  const roots = new Map();
  const out = [];
  let node = 0;
  let key = '';
  let k = 0;
  for (const w of words) {
    key = w.length + w[w.length - 1];
    if (!roots.has(key)) {
      roots.set(key, kids.length);
      kids.push({});
      count.push(0);
    }
    node = roots.get(key);
    for (const ch of w) {
      if (kids[node][ch] === undefined) {
        kids[node][ch] = kids.length;
        kids.push({});
        count.push(0);
      }
      node = kids[node][ch];
      count[node]++;
    }
  }
  for (const w of words) {
    node = roots.get(w.length + w[w.length - 1]);
    k = 0;
    while (k === 0 || count[node] > 1) {
      node = kids[node][w[k]];
      k++;
    }
    out.push(shorten(w, k));
  }
  return out;
}
function shorten(w, p) {
  const s = w.slice(0, p) + (w.length - p - 1) + w[w.length - 1];
  return s.length < w.length ? s : w;
}`,
    notes: [
      header,
      N(2, 'Creates the node list shared by all the group tries.', 'kids[x] maps a letter to the child node below x.', 'An array of plain objects; a node is its index.', 'A separate trie object per group would work too, at the cost of more structure.', 'Several tries stored in one flat array.'),
      N(3, 'Creates the pass-through counters.', 'count[x] is how many words of the group pass through node x.', 'An array kept the same length as kids.', 'Storing the list of words per node would cost more memory.', 'Counting prefixes in a trie.'),
      N(4, 'Creates the map from group key to that group\'s root node.', 'Each group (length + last letter) gets its own trie.', 'A Map from a key string such as "6t" to a node number.', 'A plain object keyed the same way would also work.', 'Bucketing items before building a structure per bucket.'),
      N(5, 'Creates the list of answers.', 'Abbreviations are pushed in input order.', 'An empty array that grows with push.', 'Declaring it up front keeps it visible on every step.', 'Collecting results in order.'),
      N(6, 'Declares node, the trie position being walked.', 'Both passes move this one cursor.', 'Starts at 0; it is set again before every use.', 'Declaring it once keeps it visible on every step.', 'A cursor into a tree.'),
      N(7, 'Declares key, the current word\'s group.', 'The group decides which trie the word goes into.', 'Starts empty; set for every word.', 'Recomputing the key inline everywhere would repeat code.', 'Naming a derived value.'),
      N(8, 'Declares k, the prefix length found for a word.', 'The second pass measures how many letters each word needs.', 'Starts at 0; reset for every word.', 'Declaring it before the loops keeps it visible on every step.', 'A counter reused across iterations.'),
      N(9, 'Takes the next word to insert.', 'All words must be in their tries before any prefix length is measured.', 'A for…of loop over the words.', 'Measuring while inserting would miss words that come later.', 'Building a structure in a first pass.'),
      N(10, 'Builds the group key from the length and the last letter.', 'Only words that agree on both can ever share an abbreviation.', 'A number plus a string gives a string such as "6t".', 'Adding the first letter to the key is harmless but unnecessary: the trie splits on it anyway.', 'Grouping by what the output exposes.'),
      N(11, 'Checks whether this group has no trie yet.', 'The first word of a group must create its root.', 'roots.has looks the key up.', 'get followed by an undefined check reads the same.', 'Create-on-first-use.'),
      N(12, 'Records the new root\'s node number for this group.', 'Later words of the group start from this node.', 'kids.length is the index the next push will use.', 'Pushing first and using length - 1 is equivalent.', 'Allocating a node by index.'),
      N(13, 'Creates the root node with no children.', 'Letters of the group\'s words will hang below it.', 'Pushes an empty object.', 'A Map per node works too.', 'Growing a flat trie.'),
      N(14, 'Gives the root a counter of 0.', 'The root is passed by every word of the group, but it is never used as an answer.', 'Pushes 0 onto count.', 'Counting the root would not change any answer.', 'Keeping parallel arrays in step.'),
      N(16, 'Starts at this group\'s root.', 'Every word is spelled from its own group\'s root.', 'Looks the root up in the map.', 'One shared root for all words would mix groups that never clash.', 'Starting a trie walk.'),
      N(17, 'Takes the next letter of the word.', 'The trie has one level per letter position.', 'A for…of loop over the characters of w.', 'An index loop over w works the same.', 'Spelling a word into a trie.'),
      N(18, 'Checks whether this node has no child for the letter yet.', 'Missing children are created; existing ones are shared.', 'undefined means the letter is new below this node.', 'The in operator would read the same.', 'Insert-if-missing in a trie.'),
      N(19, 'Links the letter to a new node number.', 'The new node takes the next free index.', 'kids.length is the index the next push will use.', 'Pushing first and using length - 1 is equivalent.', 'Allocating a node by index.'),
      N(20, 'Creates the new node with no children.', 'Later letters hang below it.', 'Pushes an empty object.', 'A Map per node works too.', 'Growing a flat trie.'),
      N(21, 'Starts the new node\'s counter at 0.', 'The next line counts this word through it.', 'Pushes 0 onto count.', 'Pushing 1 directly would hide the counting step.', 'Keeping parallel arrays in step.'),
      N(23, 'Steps down to the child for this letter.', 'The next letter is placed below this one.', 'Reads the child number from kids[node].', 'Nothing else moves the cursor.', 'Walking one level down a trie.'),
      N(24, 'Counts this word as passing through the node.', 'A count of 1 later means only this word has this prefix in its group.', 'count[node] grows by one.', 'Counting only at word ends would not reveal shared prefixes.', 'Prefix counting in a trie.'),
      N(27, 'Takes each word again, now to measure its prefix.', 'Every group trie is complete, so counts are final.', 'A second for…of loop in input order.', 'Walking the tries instead would lose the input order.', 'A query pass after a build pass.'),
      N(28, 'Starts at the root of the word\'s group.', 'The prefix is measured inside the word\'s own group only.', 'Rebuilds the key and looks the root up.', 'Saving each word\'s key in the first pass would avoid recomputing it.', 'Starting a trie walk.'),
      N(29, 'Resets the prefix length to 0.', 'No letters have been taken yet for this word.', 'k is set back to 0 for each word.', 'Starting at 1 would skip the first letter\'s node.', 'Resetting a counter per item.'),
      N(30, 'Keeps taking letters while other words share this prefix.', 'At least one letter is always kept; after that, a count of 1 means the prefix is unique.', 'k === 0 forces the first step (the root count is 0); count[node] > 1 means another word passes here.', 'Comparing each pair\'s common prefix is the slower way to the same number.', 'Walking until a prefix becomes unique.'),
      N(31, 'Steps down along the word\'s next letter.', 'One more prefix letter is shown in the abbreviation.', 'Reads the child for w[k].', 'The child always exists, because the word was inserted.', 'Walking one level down a trie.'),
      N(32, 'Counts one more prefix letter.', 'k ends as the number of letters the word needs.', 'k grows by one after each step down.', 'Measuring depth from the path afterwards would need the path kept.', 'Counting steps of a walk.'),
      N(34, 'Builds and records the word\'s abbreviation.', 'With k letters no other word of the group shares the abbreviation.', 'Calls shorten with prefix length k and pushes the result.', 'Storing k and building strings later would need another loop.', 'Producing results in input order.'),
      N(36, 'Returns every word\'s abbreviation, in input order.', 'Each word has its shortest unique form.', 'out has one entry per word.', 'A map from word to abbreviation would lose the order.', 'The end of a query pass.'),
      ...shortenNotes(38),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'Each letter of each word is inserted once and walked at most once more, so the work is linear in L, the total number of letters. The tries hold at most L nodes.' },
  },
  teaching: {
    statement: 'Given a list of different words, give each word an abbreviation: its first few letters, then the number of letters skipped, then its last letter (for example "intent" with two letters kept becomes "in3t"). Start with one kept letter. Whenever several words end up with the same abbreviation, all of them keep one more letter, again and again, until every abbreviation is different. If an abbreviation is not shorter than its word, use the word itself. Return the results in the input order.',
    inputFormat: 'words: a list of different lowercase words, each at least 2 letters long.',
    outputFormat: 'A list of strings, one per input word in the same order: its final abbreviation, or the word itself when abbreviating saves nothing.',
    intuition: 'Two abbreviations can only match when the words have the same length and last letter, and the same kept letters. Inside such a group, a word must keep one letter more than its longest common prefix with any other word of the group. A trie with pass-through counts finds that number directly.',
    bruteForce: 'Start every word at one kept letter, and for each word repeatedly find the later words with the same abbreviation and give the whole clash group one more letter, until no clash is left: up to O(n²·m²).',
    optimal: 'Group words by length and last letter, build a counting trie per group, and for each word walk down until the count drops to 1: O(L) time and space for L letters in total.',
    edgeCases: ['A single word is never in a clash: it keeps one letter (if that saves space).', 'Two-letter and three-letter words never get shorter ("ab" would become "a0b"), so they stay as they are.', 'Words that differ only in the last letter fall in different groups and keep one letter.', 'Words sharing a long prefix may end up as the full word, because the abbreviation would not be shorter.'],
    mistakes: ['Growing only one of two clashing words, which can leave the other still clashing.', 'Grouping by length only, so words with different last letters are wrongly made longer.', 'Keeping an abbreviation that is as long as the word instead of returning the word.'],
    hints: ['When can two abbreviations be equal at all? Look at what the abbreviation keeps.', 'Within one group, how many letters does a word need, in terms of common prefixes?', 'How can a trie tell you how many words share a given prefix?'],
    interview: 'Pin down the format and the "use the word if not shorter" rule. Show the clash-and-grow simulation, then observe the grouping key (length, last letter) and the longest-common-prefix rule; the counting trie per group (or sorting each group and comparing neighbours) gives the linear solution.',
  },
  examples: [
    { name: 'One crowded group', raw: { words: 'planet, plaint, rocket, racket, socket, ox' }, why: 'Five six-letter words end in t: rocket and racket need two letters, socket one, and planet and plaint would need four, which saves nothing, so they stay whole. "ox" cannot be shortened.' },
    { name: 'A single word', raw: { words: 'banana' }, why: 'With nobody to clash with, one kept letter is enough: b4a.' },
    { name: 'Long shared prefix', raw: { words: 'abcdefgh, abcdxfgh, abcdefgz' }, why: 'The first two share "abcd" and need five letters; the third ends differently, so it is alone in its group.' },
    { name: 'Words too short to shorten', raw: { words: 'ab, cd, xyz' }, why: 'Two- and three-letter words never get shorter, so every word is returned unchanged.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    const letters = rand() < 0.5 ? 'ab' : 'abc';
    const len = randInt(rand, 2, 8);
    const set = new Set<string>();
    for (let t = 0; t < 40 && set.size < n; t++) set.add(randWord(rand, rand() < 0.7 ? len : randInt(rand, 2, 8), letters));
    return { words: [...set].join(', ') };
  },
});