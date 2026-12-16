import type { LineNote, Parsed, Viz } from '../../../types.js';
import { hashViz, randWord, wordList } from '../../basics/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly dictionary: string[];
  readonly queries: string[];
}

const MAX_DICT = 6;
const MAX_Q = 6;
const MAX_LEN = 8;

const header = solveNote(
  'builds one ValidWordAbbr from the dictionary, asks isUnique for every query word and returns the answers',
  'dictionary and queries, two lists of lowercase words',
  'solve stands in for the judge: it builds the object once and makes one method call per query.',
  'Design questions where a fixed collection is indexed once and then queried many times.',
);

/** Abbreviation used by the drawings and the oracle (written independently of the listings). */
const short = (w: string): string => (w.length < 3 ? w : `${w.charAt(0)}${S(w.length - 2)}${w.charAt(w.length - 1)}`);

function abbrPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const lens = input.dictionary.map((w) => w.length);
  const word = typeof v['word'] === 'string' ? v['word'] : null;
  if (v['this.groups'] instanceof Map) {
    const groups = v['this.groups'] as Map<string, Set<string>>;
    const table = [...groups].map(([k, set]) => [k, [...set].join(', ')] as const);
    const hot = typeof v['key'] === 'string' ? v['key'] : word === null ? null : short(word);
    return hashViz(lens, table, null, hot, hot === null ? null : groups.has(hot));
  }
  const table = input.dictionary.map((d) => [d, short(d)] as const);
  const d = typeof v['d'] === 'string' ? v['d'] : null;
  return hashViz(lens, table, null, d, d === null || word === null ? null : short(d) === short(word));
}

function driverNotes(store: string): LineNote[] {
  return [
    header,
    N(2, 'Creates the checker object from the dictionary.', `The constructor runs once and ${store}, so every query reuses that work.`, 'new calls the constructor with the dictionary list.', 'Rebuilding it for every query would repeat the same work each time.', 'Design problems: build once, query many times.'),
    N(3, 'Starts the empty list out for the answers.', 'The judge compares one true/false per query.', 'Each pass of the loop pushes one answer.', 'Printing answers one by one would leave nothing to compare.', 'Collecting the answers of a sequence of calls.'),
    N(4, 'Takes the next query word.', 'Queries are answered in the order given.', 'for…of walks the queries list.', 'An index loop works the same but reads worse.', 'Replaying a script of method calls.'),
    N(5, 'Asks whether the word\'s abbreviation is unique and keeps the answer.', 'This is the question the judge grades.', 'isUnique returns true or false, which push appends to out.', 'Keeping only a count of trues would drop which queries passed.', 'Running one query against prepared state.'),
    N(7, 'Returns the answers, one per query.', 'Every query has been asked.', 'out holds a boolean for each query word, in order.', 'Returning the checker itself would not show the answers.', 'The end of a replayed sequence of calls.'),
  ];
}

function abbrNotes(first: number): LineNote[] {
  return [
    N(first, 'Defines abbr(w), the abbreviation rule.', 'Both the dictionary and the queries must be shortened the same way.', 'It takes a word and returns its abbreviation as a string.', 'Writing the rule twice inline would risk two different versions.', 'A small helper shared by build and query.'),
    N(first + 1, 'Checks whether the word has at most two letters.', 'A word of one or two letters has no middle to count, so it is its own abbreviation.', 'Compares the length with 2.', 'Producing "a0b" for a two-letter word would also be consistent, but the rule says the word stays as it is.', 'Handling the short-input edge case of a rule.'),
    N(first + 2, 'Returns the short word unchanged.', 'There is nothing between the first and last letters to replace.', 'The word itself is the abbreviation.', 'Returning "" would make every short word collide.', 'The base case of a formatting rule.'),
    N(first + 4, 'Builds first letter + count of middle letters + last letter.', 'This is the abbreviation the problem defines, such as "rope" → "r2e".', 'String + number + string concatenates; the parentheses compute the count first.', 'A template string `${w[0]}${w.length - 2}${w.at(-1)}` does the same.', 'Turning a word into a grouping key.'),
  ];
}

const DRIVER = `function solve({ dictionary, queries }) {
  const checker = new ValidWordAbbr(dictionary);
  const out = [];
  for (const word of queries) {
    out.push(checker.isUnique(word));
  }
  return out;
}`;

const ABBR = `  abbr(w) {
    if (w.length <= 2) {
      return w;
    }
    return w[0] + (w.length - 2) + w[w.length - 1];
  }`;

export const uniqueWordAbbreviation = problem<In, boolean[]>({
  id: 'unique-word-abbreviation',
  title: 'Unique Word Abbreviation',
  source: restCredit(452, 'Unique Word Abbreviation', [
    tufPage('unique-word-abbreviation', 'Unique Word Abbreviation'),
    doocs(288, 'Unique Word Abbreviation'),
    leetcode('unique-word-abbreviation', 288, 'Unique Word Abbreviation'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0452'],
  fields: [
    { name: 'dictionary', label: 'Dictionary', hint: `Lowercase words separated by spaces or commas. 1 to ${S(MAX_DICT)} words, each 1 to ${S(MAX_LEN)} letters.` },
    { name: 'queries', label: 'Query words', hint: `Words to check, separated by spaces or commas. 1 to ${S(MAX_Q)} words, each 1 to ${S(MAX_LEN)} letters.` },
  ],
  limits: `1–${S(MAX_DICT)} dictionary words and 1–${S(MAX_Q)} queries, each 1–${S(MAX_LEN)} lowercase letters. (The original allows 3·10⁴ dictionary words of up to 20 letters and 5,000 queries.)`,
  parse(raw): Parsed<In> {
    const d = wordList(raw['dictionary'], 'dictionary', { min: 1, max: MAX_DICT, maxLen: MAX_LEN });
    if (!d.ok) return d;
    const q = wordList(raw['queries'], 'queries', { min: 1, max: MAX_Q, maxLen: MAX_LEN });
    if (!q.ok) return q;
    return { ok: true, input: { dictionary: d.input, queries: q.input } };
  },
  oracle({ dictionary, queries }) {
    return queries.map((q) => dictionary.filter((d) => short(d) === short(q)).every((d) => d === q));
  },
  format: (o) => o.map((b) => (b ? 'true' : 'false')).join(', '),
  pic: abbrPic,
  brute: {
    name: 'Scan the whole dictionary on every query',
    idea: 'Keep the dictionary as it is. For a query, abbreviate it, then abbreviate every dictionary word and look for one with the same abbreviation that is a different word. Each query costs time proportional to the whole dictionary.',
    watch: ['word', 'out', 'w', 'target', 'd', 'a'],
    listing: `${DRIVER}
class ValidWordAbbr {
  constructor(dictionary) {
    this.dict = dictionary;
  }
${ABBR}
  isUnique(word) {
    const target = this.abbr(word);
    for (const d of this.dict) {
      const a = this.abbr(d);
      if (a === target && d !== word) {
        return false;
      }
    }
    return true;
  }
}`,
    notes: [
      ...driverNotes('only keeps the dictionary'),
      N(9, 'Declares the ValidWordAbbr class.', 'The problem asks for an object built from a dictionary and then queried.', 'The class body holds only methods; the state is set in the constructor.', 'A closure over the list would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(10, 'Runs once, with the dictionary.', 'This version does no preparation at all.', 'It receives the list of dictionary words.', 'Grouping the words here (the optimal version) makes each query cheap.', 'Setting up an object\'s state once.'),
      N(11, 'Keeps the dictionary list as this.dict.', 'Every query will scan it.', 'Stores a reference to the list; nothing is copied.', 'Copying the list would protect against outside changes at O(n) cost.', 'Storing raw data for later scans.'),
      ...abbrNotes(13),
      N(19, 'Defines isUnique(word).', 'This is the question the judge asks for each query.', 'It returns true when no other dictionary word shares the abbreviation.', 'Returning the clashing words would answer a different question.', 'The query side of a build-then-query design.'),
      N(20, 'Abbreviates the query word into target.', 'Every dictionary word is compared with this one key.', 'Calls the shared abbr rule once, before the loop.', 'Calling abbr(word) inside the loop would redo it for every dictionary word.', 'Computing a loop-invariant value once.'),
      N(21, 'Takes the next dictionary word d.', 'Any of them may clash with the query.', 'for…of walks the stored list.', 'Stopping early is only possible on a clash.', 'Scanning a collection for a conflict.'),
      N(22, 'Abbreviates the dictionary word into a.', 'Its abbreviation decides whether it clashes.', 'Calls the same abbr rule as for the query.', 'Caching each word\'s abbreviation would avoid recomputing it on every query.', 'Computing a key for each item of a scan.'),
      N(23, 'Checks for a different word with the same abbreviation.', 'Only a different word spoils uniqueness; the query itself in the dictionary is fine.', 'Both tests must hold; && stops at the first false one.', 'Dropping d !== word would wrongly reject a word that is in the dictionary.', 'A conflict test with an exception for the item itself.'),
      N(24, 'Answers false: the abbreviation is taken.', 'Another word already uses it.', 'Returns at once; the rest of the dictionary is skipped.', 'Counting all clashes would cost the full scan every time.', 'Early exit once a conflict is found.'),
      N(27, 'Answers true: no other word shares it.', 'The scan found no clash.', 'Also the answer when only the word itself matched.', 'Returning false for an unseen abbreviation would invert the rule.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n·L) per query', space: 'O(1) extra', reason: 'Each query abbreviates all n dictionary words (O(L) each for the string); nothing beyond the dictionary is stored.' },
  },
  optimal: {
    name: 'Group the dictionary by abbreviation once',
    idea: 'In the constructor, map each abbreviation to the set of distinct dictionary words that have it. A query looks up its own abbreviation: unique if nobody has it, or if the only word having it is the query word itself.',
    watch: ['word', 'out', 'w', 'key', 'this.groups', 'group'],
    listing: `${DRIVER}
class ValidWordAbbr {
  constructor(dictionary) {
    this.groups = new Map();
    for (const w of dictionary) {
      const key = this.abbr(w);
      if (!this.groups.has(key)) {
        this.groups.set(key, new Set());
      }
      this.groups.get(key).add(w);
    }
  }
${ABBR}
  isUnique(word) {
    const group = this.groups.get(this.abbr(word));
    if (group === undefined) {
      return true;
    }
    return group.size === 1 && group.has(word);
  }
}`,
    notes: [
      ...driverNotes('groups the dictionary by abbreviation'),
      N(9, 'Declares the ValidWordAbbr class.', 'The problem asks for an object built from a dictionary and then queried.', 'The class body holds only methods; the map is set in the constructor.', 'A closure over the map would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(10, 'Runs once, with the dictionary.', 'All the preparation happens here so queries are cheap.', 'It receives the list of dictionary words.', 'Grouping lazily on the first query only moves the same cost.', 'Indexing a fixed collection up front.'),
      N(11, 'Starts this.groups, a map from abbreviation to a set of words.', 'A query only needs the words sharing its abbreviation.', 'A Map whose values are Sets of distinct words.', 'Storing only a count per abbreviation fails: "rope" listed twice would look like two different words.', 'Grouping items by a computed key.'),
      N(12, 'Takes the next dictionary word w.', 'Every word must land in its abbreviation\'s group.', 'for…of walks the dictionary once.', 'Sorting the words first would not help the grouping.', 'Building an index in one pass.'),
      N(13, 'Computes the word\'s abbreviation as key.', 'The key decides which group the word joins.', 'Calls the shared abbr rule.', 'Using the first and last letter only would merge words of different lengths.', 'Computing a grouping key.'),
      N(14, 'Checks whether this abbreviation has no group yet.', 'The first word with a key must create its set.', 'Map.has is an O(1) average lookup.', 'Using get and testing for undefined does the same.', 'Creating a bucket on first use.'),
      N(15, 'Creates an empty set for this abbreviation.', 'Later words with the same key join it.', 'set stores a new Set under the key.', 'An array would keep duplicate copies of the same word.', 'Initialising a bucket in a grouping map.'),
      N(17, 'Adds the word to its abbreviation\'s set.', 'The set lists which distinct words use this abbreviation.', 'Set.add ignores a word that is already there.', 'Pushing to an array would count a repeated word twice.', 'Filling a bucket in a grouping map.'),
      ...abbrNotes(20),
      N(26, 'Defines isUnique(word).', 'This is the question the judge asks for each query.', 'It returns true when no other dictionary word shares the abbreviation.', 'Returning the clashing words would answer a different question.', 'The query side of a build-then-query design.'),
      N(27, 'Looks up the group of words sharing the query\'s abbreviation.', 'Only those words can spoil uniqueness.', 'Abbreviates the query, then one Map.get; undefined means no group.', 'Scanning the dictionary instead is the brute force.', 'An O(1) average lookup by computed key.'),
      N(28, 'Checks whether no dictionary word has this abbreviation.', 'Then nothing can clash with the query.', 'get returned undefined for an unknown key.', 'Testing has() first would cost a second lookup.', 'Handling a missing key in a lookup.'),
      N(29, 'Answers true: the abbreviation is free.', 'No dictionary word uses it.', 'Returns at once.', 'Returning false here is the classic misreading of the rule.', 'The easy case of a uniqueness test.'),
      N(31, 'Answers true only if the group is exactly the query word.', 'Any other word in the group shares the abbreviation and spoils it.', 'size === 1 and has(word) together mean the set is {word}.', 'Checking only has(word) would miss another word in the same group.', 'Testing that a bucket holds only the item itself.'),
    ],
    complexity: { time: 'O(n·L) build, O(L) per query', space: 'O(n·L)', reason: 'The constructor abbreviates and stores each of the n words once; a query abbreviates one word of length L and does one map lookup.' },
  },
  teaching: {
    statement: 'A word is shortened to its first letter, the number of letters in between, and its last letter: "rope" becomes "r2e". Words of one or two letters stay as they are. Given a dictionary, build an object whose isUnique(word) says true when no dictionary word other than word itself has the same short form, and false otherwise. Here the output lists the answers for the query words in order.',
    inputFormat: 'dictionary: lowercase words. queries: lowercase words to test, which need not be in the dictionary.',
    outputFormat: 'One true or false per query word, in order, separated by commas.',
    intuition: 'Only dictionary words with the same short form matter. Group the dictionary by short form once; then a query only has to look at its own group: empty, or containing just the query word, means unique.',
    bruteForce: 'Abbreviate every dictionary word on every query and look for a different word with the same short form: O(n·L) per query.',
    optimal: 'Group the distinct dictionary words by short form in a hash map once (O(n·L)), then answer each query with one lookup (O(L)).',
    edgeCases: ['A one- or two-letter word is its own short form, so "an" only clashes with "an".', 'A query that is itself in the dictionary is still unique if no other word shares its short form.', 'The same word listed twice in the dictionary is one word, not a clash.', 'A one-word dictionary: every query either is that word, has another short form, or clashes.'],
    mistakes: ['Storing a count per short form, so a repeated dictionary word looks like a clash.', 'Answering false when the only word with the short form is the query word itself.', 'Abbreviating two-letter words as "a0b" and comparing against a different rule.'],
    hints: ['Which dictionary words could possibly make a query not unique?', 'What does the group of a query\'s short form need to look like for the answer to be true?'],
    interview: 'Confirm the rule for short words and whether a query found in the dictionary counts as unique. Build the map in the constructor since queries are many; storing distinct words (or a single owner word, or a "shared" marker) per short form avoids the duplicate trap.',
  },
  examples: [
    { name: 'Clashes and a free short form', raw: { dictionary: 'rope ripe tank', queries: 'rope ripe rate tusk tank milk' }, why: 'rope and ripe share "r2e", so neither is unique; tusk clashes with tank; tank is the only "t2k"; milk\'s "m2k" is free.' },
    { name: 'Short words stay whole', raw: { dictionary: 'a an it', queries: 'a at an' }, why: 'One- and two-letter words are their own short form, so nothing clashes here.' },
    { name: 'A repeated dictionary word', raw: { dictionary: 'moon moon', queries: 'moon noon mown' }, why: 'The two moons are one word, so moon is unique; mown shares "m2n" with moon and is not.' },
  ],
  generate(rand) {
    const letters = rand() < 0.5 ? 'ab' : 'abcd';
    const mk = (): string => randWord(rand, randInt(rand, 1, rand() < 0.7 ? 4 : MAX_LEN), letters);
    const dict = Array.from({ length: randInt(rand, 1, MAX_DICT) }, mk);
    const queries = Array.from({ length: randInt(rand, 1, MAX_Q) }, () => (rand() < 0.4 ? (dict[randInt(rand, 0, dict.length - 1)] ?? 'a') : mk()));
    return { dictionary: dict.join(' '), queries: queries.join(' ') };
  },
});
