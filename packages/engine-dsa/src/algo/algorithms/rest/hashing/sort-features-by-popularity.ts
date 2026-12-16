import type { Parsed } from '../../../types.js';
import { hashViz, wordList } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly features: string[];
  readonly responses: string[];
}

const MAX_FEATURES = 6;
const MAX_RESPONSES = 5;
const MAX_WORDS = 6;
const MAX_LEN = 6;
const POOL = ['dark', 'sync', 'tabs', 'emoji', 'gps', 'voice', 'the', 'need', 'more', 'love'];

const header = solveNote(
  'returns the feature names ordered from most to least popular, ties kept in their original order',
  'features (distinct names) and responses (survey answers, words separated by single spaces)',
  'A plain function fits: two lists go in and one ordered list comes out; nothing is remembered between calls.',
  'Ranking items by how many separate records mention them: tags in reviews, skills in job ads, keywords in tickets.',
);

function parseResponses(raw: string | undefined): Parsed<string[]> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('responses', 'Enter at least one response: lowercase words separated by spaces, one response per line (or separated by ;).');
  if (lines.length > MAX_RESPONSES) return err('responses', `${S(lines.length)} responses is over the limit of ${S(MAX_RESPONSES)}.`);
  const out: string[] = [];
  for (const [k, line] of lines.entries()) {
    const words = line.split(/\s+/);
    const at = `Response ${S(k + 1)} ("${line}")`;
    if (words.length > MAX_WORDS) return err('responses', `${at} has ${S(words.length)} words; the limit is ${S(MAX_WORDS)}.`);
    for (const w of words) {
      if (!/^[a-z]+$/.test(w)) return err('responses', `${at}: "${w}" is not made of lowercase letters a–z only.`);
      if (w.length > MAX_LEN) return err('responses', `${at}: "${w}" is longer than ${S(MAX_LEN)} letters.`);
    }
    out.push(words.join(' '));
  }
  return { ok: true, input: out };
}

export const sortFeaturesByPopularity = problem<In, string[]>({
  id: 'sort-features-by-popularity',
  title: 'Sort Features by Popularity',
  source: restCredit(609, 'Sort Features by Popularity', [
    tufPage('sort-features-by-popularity', 'Sort Features by Popularity'),
    doocs(1772, 'Sort Features by Popularity'),
    leetcode('sort-features-by-popularity', 1772, 'Sort Features by Popularity'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0609'],
  fields: [
    { name: 'features', label: 'Features', hint: `Distinct lowercase names separated by spaces or commas. 1 to ${S(MAX_FEATURES)} names of 1 to ${S(MAX_LEN)} letters.` },
    {
      name: 'responses',
      label: 'Responses',
      hint: `One response per line (or separated by ;): lowercase words separated by spaces. 1 to ${S(MAX_RESPONSES)} responses of 1 to ${S(MAX_WORDS)} words, each word up to ${S(MAX_LEN)} letters.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_FEATURES)} distinct features of 1–${S(MAX_LEN)} letters; 1–${S(MAX_RESPONSES)} responses of 1–${S(MAX_WORDS)} words. (The original allows 10⁴ features of up to 10 letters and 100 responses of up to 1,000 characters.)`,
  parse(raw): Parsed<In> {
    const f = wordList(raw['features'], 'features', { min: 1, max: MAX_FEATURES, maxLen: MAX_LEN });
    if (!f.ok) return f;
    const dup = f.input.find((w, k) => f.input.indexOf(w) !== k);
    if (dup !== undefined) return err('features', `"${dup}" appears twice; feature names must be distinct.`);
    const r = parseResponses(raw['responses']);
    if (!r.ok) return r;
    return { ok: true, input: { features: f.input, responses: r.input } };
  },
  oracle({ features, responses }) {
    const scored = features.map((f, k) => ({ f, k, n: responses.filter((r) => ` ${r} `.includes(` ${f} `)).length }));
    const out: string[] = [];
    const left = [...scored];
    while (left.length > 0) {
      let pick = 0;
      for (let q = 1; q < left.length; q++) {
        const a = left[q];
        const b = left[pick];
        if (a !== undefined && b !== undefined && (a.n > b.n || (a.n === b.n && a.k < b.k))) pick = q;
      }
      const [chosen] = left.splice(pick, 1);
      if (chosen !== undefined) out.push(chosen.f);
    }
    return out;
  },
  format: (o) => o.join(', '),
  pic(v, input) {
    const pop = v['pop'] instanceof Map ? (v['pop'] as Map<string, number>) : null;
    const count = Array.isArray(v['count']) ? (v['count'] as number[]) : [];
    const values = input.features.map((f, k) => (pop !== null ? (pop.get(f) ?? 0) : (count[k] ?? 0)));
    const table = input.features.map((f, k) => [f, S(pop !== null ? (pop.get(f) ?? 0) : (count[k] ?? (k === v['i'] && typeof v['c'] === 'number' ? v['c'] : 0)))] as const);
    const hot = typeof v['w'] === 'string' ? v['w'] : typeof v['i'] === 'number' ? (input.features[v['i']] ?? null) : null;
    const i = typeof v['i'] === 'number' && v['i'] < input.features.length ? v['i'] : hot !== null && input.features.includes(hot) ? input.features.indexOf(hot) : null;
    return hashViz(values, table, i, hot, hot === null ? null : input.features.includes(hot));
  },
  brute: {
    name: 'Scan every response for every feature',
    idea: 'For each feature, walk through all the responses, split each into words and check whether the feature is one of them; that gives the feature\'s count. Then sort the feature positions by count, larger first, and by position on a tie. Each feature re-reads every response, so the work is features × total response length.',
    watch: ['i', 'c', 'r', 'count', 'order'],
    listing: `function solve({ features, responses }) {
  const count = [];
  for (let i = 0; i < features.length; i++) {
    let c = 0;
    for (const r of responses) {
      if (r.split(' ').includes(features[i])) {
        c++;
      }
    }
    count.push(c);
  }
  const order = features.map((f, i) => i);
  order.sort((a, b) => count[b] - count[a] || a - b);
  return order.map((i) => features[i]);
}`,
    notes: [
      header,
      N(2, 'Starts count, the popularity of each feature by position.', 'Sorting later needs one number per feature to compare.', 'count[i] will hold the number of responses that mention features[i].', 'A map keyed by name works too; positions are enough here because features are distinct.', 'Collecting one score per item before ranking.'),
      N(3, 'Picks feature number i.', 'Every feature needs its own count.', 'i runs over every position of features, in order.', 'Looping over responses first is the faster, map-based version.', 'The outer loop of a per-item scoring scan.'),
      N(4, 'Starts this feature\'s count c at zero.', 'No response has been checked for this feature yet.', 'A plain number that grows by one per matching response.', 'Counting with filter(...).length works but hides the steps.', 'Resetting a counter for each item.'),
      N(5, 'Takes the next response r.', 'Each response may or may not mention the feature.', 'for…of walks the responses in order.', 'Indexing with a counter would read the same responses.', 'Scanning every record for one item.'),
      N(6, 'Checks whether the feature is one of the response\'s words.', 'A response counts once, however many times it repeats the word, so a yes/no test is right.', 'split(\' \') makes the word list; includes looks for an exact whole-word match.', 'r.includes(feature) on the raw text would wrongly match "gps" inside "gpsx".', 'Whole-word membership tests in text.'),
      N(7, 'Adds one to this feature\'s count.', 'This response mentions the feature.', 'c grows by one; a repeat inside the same response cannot add again.', 'Counting every occurrence would break the "once per response" rule.', 'Counting matching records.'),
      N(10, 'Saves the finished count for feature i.', 'All responses have been checked for it.', 'push puts it at position i, since features are handled in order.', 'count[i] = c says the same thing.', 'Storing a computed score.'),
      N(12, 'Makes order, the positions 0, 1, 2 … of the features.', 'Sorting positions keeps the link to each count and to the original order for ties.', 'map turns each feature into its own index.', 'Sorting the names directly needs a name → count lookup.', 'Sorting indices instead of values.'),
      N(13, 'Sorts positions by count, larger first, then by position.', 'The problem ranks by popularity and breaks ties by original order.', 'count[b] - count[a] puts bigger counts first; when that is 0, a - b keeps the earlier position first.', 'A stable sort on count alone also keeps ties in order; the explicit tie-break makes it plain.', 'Custom comparators with a tie-break.'),
      N(14, 'Turns the sorted positions back into feature names.', 'The answer is the list of names, not positions.', 'map looks up features[i] for each position in order.', 'Building the list in a loop does the same.', 'Mapping sorted indices back to values.'),
    ],
    complexity: { time: 'O(F·L + F log F)', space: 'O(F + W)', reason: 'Each of the F features re-reads all responses, L characters in total, then F positions are sorted; the counts take O(F) and one split response O(W) words.' },
  },
  optimal: {
    name: 'One pass over responses with a hash map of counts',
    idea: 'Put every feature in a map with count 0. Read each response once: turn its words into a set so repeats collapse, and for each word that is a feature, add one to its count. Then sort the features by count, larger first, using each feature\'s original position to break ties.',
    watch: ['f', 'r', 'seen', 'w', 'pop', 'pos'],
    listing: `function solve({ features, responses }) {
  const pop = new Map();
  for (const f of features) {
    pop.set(f, 0);
  }
  for (const r of responses) {
    const seen = new Set(r.split(' '));
    for (const w of seen) {
      if (pop.has(w)) {
        pop.set(w, pop.get(w) + 1);
      }
    }
  }
  const pos = new Map(features.map((f, i) => [f, i]));
  return features.slice().sort((a, b) => pop.get(b) - pop.get(a) || pos.get(a) - pos.get(b));
}`,
    notes: [
      header,
      N(2, 'Starts pop, a map from feature name to its popularity.', 'Looking a word up must be O(1) so each response is read only once.', 'A Map keyed by the feature text.', 'An object {} works too, but a Map has no inherited keys to trip over.', 'Counting with a hash map.'),
      N(3, 'Takes the next feature f.', 'Every feature must appear in the map, even one that nobody mentions.', 'for…of walks features in order.', 'Adding features lazily would leave unmentioned ones without a count.', 'Seeding a counter map with every key.'),
      N(4, 'Sets f\'s count to 0.', 'A feature no response mentions still ranks, with popularity 0.', 'set stores the pair f → 0.', 'Using get(f) ?? 0 later would also work but spreads the default around.', 'Initialising counters.'),
      N(6, 'Takes the next response r.', 'Each response is read exactly once in this version.', 'for…of over the responses list.', 'Looping features first would re-read every response per feature (the brute force).', 'A single pass over the records.'),
      N(7, 'Makes seen, the set of distinct words in r.', 'A response counts once per feature, so a repeated word must not count twice.', 'split(\' \') gives the words; new Set drops repeats.', 'Checking "already counted in this response" with a flag per feature costs more code.', 'Deduplicating inside one record.'),
      N(8, 'Takes the next distinct word w of this response.', 'Each distinct word may be a feature.', 'for…of over the set visits each word once.', 'Looping over features and asking seen.has(feature) is the same idea from the other side.', 'Walking a record\'s distinct tokens.'),
      N(9, 'Checks whether w is one of the features.', 'Ordinary words like "the" are not features and must be ignored.', 'has is an O(1) lookup in the map.', 'get(w) !== undefined says the same.', 'Filtering tokens against a known vocabulary.'),
      N(10, 'Adds one to w\'s popularity.', 'This response mentions the feature, once.', 'get reads the old count and set stores it plus one.', 'Storing counts in an array indexed by position would need a name → position map first.', 'Incrementing a hash-map counter.'),
      N(14, 'Builds pos, each feature\'s original position.', 'Ties in popularity keep the order the features were given in.', 'map makes [name, index] pairs and new Map turns them into a lookup.', 'JavaScript\'s sort is stable, so ties would keep order anyway; the explicit rule does not rely on that.', 'Remembering original order for tie-breaks.'),
      N(15, 'Returns a sorted copy: most popular first, ties by position.', 'That is exactly the order the problem asks for.', 'The comparator subtracts counts (larger first) and falls back to positions with ||.', 'Sorting features in place would change the caller\'s list.', 'Sorting with a primary key and a tie-break key.'),
    ],
    complexity: { time: 'O(L + F log F)', space: 'O(F + W)', reason: 'Every response is split and scanned once, L characters in total, and the F features are sorted once; the maps hold F entries and one response\'s set at most W words.' },
  },
  teaching: {
    statement: 'A product team asked users which features they want. You get the list of feature names (all different) and the list of responses, each a short sentence of lowercase words. A feature\'s popularity is the number of responses that mention it as a whole word at least once; saying it twice in one response still counts once. Return the features sorted from most to least popular; features with the same popularity keep the order they had in the input.',
    inputFormat: 'features: distinct lowercase names. responses: lines of lowercase words separated by single spaces.',
    outputFormat: 'The feature names, most popular first, separated by commas.',
    intuition: 'Counting is a hash-map job: read each response once, collapse its repeated words with a set, and bump the counter of every word that is a feature. Ranking is then a sort with two keys: count, then original position.',
    bruteForce: 'For each feature, scan every response for it as a whole word, then sort by the counts: O(F·L) for the scans plus O(F log F) for the sort.',
    optimal: 'One pass over the responses with a set per response and a map of counts, then one two-key sort: O(L + F log F) time.',
    edgeCases: ['A single feature and a single response: the answer is that one feature.', 'A one-letter feature such as "x" must match the word "x" only, not every word containing the letter x.', 'A response repeating a feature ("dark dark mode") counts once.', 'Features nobody mentions get 0 and go last, in their input order.'],
    mistakes: ['Counting every occurrence instead of once per response.', 'Matching substrings ("tab" inside "tabs") instead of whole words.', 'Breaking ties alphabetically instead of by original position.'],
    hints: ['What changes if each response is first turned into a set of its words?', 'With counts in hand, which two keys decide the final order?'],
    interview: 'Confirm "once per response" and the tie rule. Point out the set per response and the map of counts, then the two-key comparator; mention that a stable sort on count alone would also keep ties in order.',
  },
  examples: [
    { name: 'Repeats count once', raw: { features: 'sync, dark, gps, tabs', responses: 'need dark dark mode\nsync and dark please\ngps sync\nmore tabs and sync' }, why: 'sync is in three responses, dark in two (one says it twice), gps and tabs in one each; the gps–tabs tie keeps input order.' },
    { name: 'Nobody mentions some features', raw: { features: 'voice, emoji, gps', responses: 'love the emoji\nemoji are fun' }, why: 'voice and gps get 0 and stay in their input order after emoji.' },
    { name: 'Smallest case, one letter', raw: { features: 'x', responses: 'x' }, why: 'One feature of one letter and one one-word response: the answer is just x.' },
    { name: 'Whole words only', raw: { features: 'tab, tabs', responses: 'tabs tabs\nmore tabs' }, why: '"tab" never appears as a whole word, so it gets 0 even though it is inside "tabs".' },
  ],
  generate(rand) {
    const nf = randInt(rand, 1, MAX_FEATURES);
    const pool = POOL.slice();
    const features: string[] = [];
    for (let k = 0; k < nf; k++) {
      const [w] = pool.splice(randInt(rand, 0, pool.length - 1), 1);
      if (w !== undefined) features.push(w);
    }
    const nr = randInt(rand, 1, MAX_RESPONSES);
    const responses: string[] = [];
    for (let k = 0; k < nr; k++) {
      const nw = randInt(rand, 1, MAX_WORDS);
      responses.push(Array.from({ length: nw }, () => POOL[randInt(rand, 0, POOL.length - 1)] ?? 'the').join(' '));
    }
    return { features: features.join(', '), responses: responses.join('\n') };
  },
});
