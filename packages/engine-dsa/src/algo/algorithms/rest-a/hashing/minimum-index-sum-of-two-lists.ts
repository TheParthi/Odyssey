import type { Parsed } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly list1: string[];
  readonly list2: string[];
}

const MAXN = 6;
const MAXL = 12;

const header = solveNote(
  'returns the strings both lists share whose two positions add up to the smallest total',
  'list1 and list2',
  'A plain function is enough: both lists are only read and a list of strings comes back.',
  'Agreeing on a choice from two ranked preference lists: a meeting place, a restaurant, a release date.',
);

function parseList(raw: string | undefined, field: string): Parsed<string[]> {
  const text = (raw ?? '').trim();
  if (text === '') return err(field, `Enter ${field}: 1 to ${S(MAXN)} names separated by commas.`);
  const items = text.split(',').map((x) => x.trim().replace(/\s+/g, ' '));
  if (items.length > MAXN) return err(field, `${S(items.length)} names is over the limit of ${S(MAXN)}.`);
  for (const it of items) {
    if (it === '') return err(field, 'An empty name was found: check for a doubled or trailing comma.');
    if (!/^[A-Za-z ]+$/.test(it)) return err(field, `"${it}" may contain only English letters and spaces.`);
    if (it.length > MAXL) return err(field, `"${it}" is longer than ${S(MAXL)} characters.`);
  }
  const dup = items.find((x, k) => items.indexOf(x) !== k);
  if (dup !== undefined) return err(field, `"${dup}" appears twice; every name in a list must be different.`);
  return { ok: true, input: items };
}

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);
type Tone = 'plain' | 'on' | 'done' | 'muted';

export const minimumIndexSumOfTwoLists = problem<In, string[]>({
  id: 'minimum-index-sum-of-two-lists',
  title: 'Minimum Index Sum of Two Lists',
  source: xCredit('x019', 'Minimum Index Sum of Two Lists', [
    page('TakeUForward article: "Minimum Index Sum of Two Lists"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-index-sum-of-two-lists'),
    doocs(599, 'Minimum Index Sum of Two Lists'),
    leetcode('minimum-index-sum-of-two-lists', 599, 'Minimum Index Sum of Two Lists'),
  ]),
  family: 'hashing',
  catalogueIds: ['x019'],
  fields: [
    { name: 'list1', label: 'First list (list1)', hint: `1 to ${S(MAXN)} different names separated by commas; each 1 to ${S(MAXL)} English letters or spaces. Upper and lower case differ.` },
    { name: 'list2', label: 'Second list (list2)', hint: 'Same rules; at least one name must also be in list1.' },
  ],
  limits: `Each list holds 1–${S(MAXN)} different names of 1–${S(MAXL)} letters or spaces, and the lists share at least one name. (The original allows 1,000 names of up to 30 characters; six short names keep every comparison visible.) The answer is shown in alphabetical order.`,
  parse(raw): Parsed<In> {
    const a = parseList(raw['list1'], 'list1');
    if (!a.ok) return a;
    const b = parseList(raw['list2'], 'list2');
    if (!b.ok) return b;
    if (!a.input.some((x) => b.input.includes(x))) return err('list2', 'The two lists share no name; at least one name must appear in both (case counts).');
    return { ok: true, input: { list1: a.input, list2: b.input } };
  },
  oracle({ list1, list2 }) {
    const common = list1.filter((x) => list2.includes(x));
    const sumOf = (x: string): number => list1.indexOf(x) + list2.indexOf(x);
    const least = Math.min(...common.map(sumOf));
    return common.filter((x) => sumOf(x) === least);
  },
  format: (o) => `[${[...o].sort().map((x) => `"${x}"`).join(', ')}]`,
  pic(v, input) {
    const { list1, list2 } = input;
    const width = Math.max(list1.length, list2.length);
    const res = Array.isArray(v['res']) ? (v['res'] as unknown[]).map((x) => S(x)) : [];
    const i = at(v['i']);
    const j = at(v['j']);
    const pos = v['pos'];
    const posHas = Array.isArray(pos) || (pos !== null && typeof pos === 'object');
    const partner = j !== null && j < list2.length ? list1.indexOf(list2[j] ?? '') : -1;
    const tone = (row: string[], k: number, hot: boolean): Tone => (k >= row.length ? 'plain' : hot ? 'on' : res.includes(row[k] ?? '') ? 'done' : 'plain');
    const cells = [list1, list2].map((row) => Array.from({ length: width }, (_, k): string => row[k] ?? ''));
    const tones = [
      Array.from({ length: width }, (_, k): Tone => tone(list1, k, (i !== null && k === i) || (posHas && j !== null && k === partner))),
      Array.from({ length: width }, (_, k): Tone => tone(list2, k, j !== null && k === j)),
    ];
    return gridViz(cells, { tones, rowLabels: ['list1', 'list2'], colLabels: Array.from({ length: width }, (_, k) => S(k)), depsLabel: 'names compared now (on) and in the answer (done)' });
  },
  brute: {
    name: 'Compare every pair of positions',
    idea: 'For every position i in list1 and j in list2, check whether the names are equal. A match with a smaller i + j replaces the answer; a match with the same i + j joins it. N·M string comparisons in all.',
    watch: ['best', 'res', 'i', 'j'],
    listing: `function solve({ list1, list2 }) {
  let best = Infinity;
  let res = [];
  for (let i = 0; i < list1.length; i++) {
    for (let j = 0; j < list2.length; j++) {
      if (list1[i] !== list2[j]) {
        continue;
      }
      if (i + j < best) {
        best = i + j;
        res = [list1[i]];
      } else if (i + j === best) {
        res.push(list1[i]);
      }
    }
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Starts best at infinity: no shared name found yet.', 'Any real index sum is smaller, so the first match always wins.', 'Infinity compares larger than every number.', 'Starting at list1.length + list2.length also works.', 'A running minimum with a sentinel.'),
      N(3, 'Starts an empty answer list res.', 'Several names can tie for the smallest sum.', 'res is replaced or extended as matches appear.', 'Collecting all matches first and filtering later needs more memory.', 'Keeping every item that ties for the best.'),
      N(4, 'Picks a position i in list1.', 'Every name of list1 may be shared.', 'i runs over all indices of list1.', 'A hash map would remove the need for this pair of loops.', 'The outer loop of an all-pairs search.'),
      N(5, 'Picks a position j in list2.', 'Each name of list1 must be compared with every name of list2.', 'j runs over all indices of list2.', 'A lookup table of list1 replaces this inner loop.', 'The inner loop of an all-pairs search.'),
      N(6, 'Checks whether the two names differ.', 'Only shared names can be answers.', 'Plain string inequality; case counts.', 'Lower-casing first would change which names count as equal.', 'Filtering pairs by a match.'),
      N(7, 'Skips this pair: the names are different.', 'A non-matching pair tells us nothing.', 'continue jumps to the next j.', 'Nesting the rest inside an if works the same.', 'Rejecting a pair early.'),
      N(9, 'Checks whether this match beats the best sum.', 'A smaller i + j means both lists like it more overall.', 'Compares the pair\'s index sum with best.', 'Comparing <= here would mix ties into the replace case.', 'Updating a running minimum.'),
      N(10, 'Records i + j as the new best sum.', 'It is the smallest sum of a shared name so far.', 'A plain assignment.', 'Math.min would lose the need to reset res.', 'Updating a running minimum.'),
      N(11, 'Restarts the answer with just this name.', 'Earlier names had larger sums, so they no longer qualify.', 'A new one-element list replaces res.', 'Emptying res then pushing does the same in two lines.', 'Resetting the set of winners when a new best appears.'),
      N(12, 'Handles a match whose sum ties the best.', 'Ties are all part of the answer.', 'Runs only when i + j equals best exactly.', 'Ignoring ties would return only one of several right names.', 'Keeping every item that ties for the best.'),
      N(13, 'Adds this tied name to the answer.', 'It shares the smallest sum seen so far.', 'push appends to res.', 'Storing the sum with it is not needed once best is known.', 'Keeping every item that ties for the best.'),
      N(17, 'Returns the names with the smallest index sum.', 'Every pair has been checked.', 'res holds one name, or several tied names.', 'Returning best alone would give the sum, not the names.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(N·M·L)', space: 'O(1)', reason: 'N·M pairs are compared, each string comparison up to L characters; only best and the answer list are kept.' },
  },
  optimal: {
    name: 'Remember list1\'s positions in a hash map',
    idea: 'Store each name of list1 with its index in a map. Walk list2 once; a name found in the map has index sum map[name] + j. Keep the smallest sum and every name that ties it, and stop once j alone exceeds the best sum.',
    watch: ['pos', 'i', 'best', 'res', 'j', 'sum'],
    listing: `function solve({ list1, list2 }) {
  const pos = new Map();
  for (let i = 0; i < list1.length; i++) {
    pos.set(list1[i], i);
  }
  let best = Infinity;
  let res = [];
  for (let j = 0; j < list2.length && j <= best; j++) {
    if (!pos.has(list2[j])) {
      continue;
    }
    const sum = pos.get(list2[j]) + j;
    if (sum < best) {
      best = sum;
      res = [list2[j]];
    } else if (sum === best) {
      res.push(list2[j]);
    }
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Makes an empty map pos from name to its index in list1.', 'Finding a name\'s list1 position must take O(1), not a scan.', 'A Map keyed by the whole string.', 'Mapping the shorter list saves memory: O(min(N, M)·L).', 'Index lookup by value.'),
      N(3, 'Visits each position i of list1.', 'Every name of list1 needs its index stored.', 'i runs over all indices of list1.', 'list1.forEach would need a callback.', 'Building a lookup table.'),
      N(4, 'Stores list1[i] → i in the map.', 'Later a shared name\'s list1 index is one lookup away.', 'Names in a list are distinct, so nothing is overwritten.', 'A plain object works too but Map has no prototype keys.', 'Building a lookup table.'),
      N(6, 'Starts best at infinity: no shared name yet.', 'The first shared name always becomes the best.', 'Infinity compares larger than every number.', 'Starting at N + M would also work.', 'A running minimum with a sentinel.'),
      N(7, 'Starts an empty answer list res.', 'Several names may tie for the smallest sum.', 'res is replaced or extended as matches appear.', 'Gathering all shared names first needs more memory.', 'Keeping every item that ties for the best.'),
      N(8, 'Walks list2 while j alone has not passed the best sum.', 'Once j > best, every later name has sum ≥ j > best and cannot win.', 'The stop test j <= best ends the scan early.', 'Scanning all of list2 is also correct, just slower.', 'Pruning a scan by a bound.'),
      N(9, 'Checks whether list2[j] is missing from list1.', 'Only shared names can be answers.', 'Map.has is an O(1) average lookup (plus hashing the string).', 'list1.includes would cost O(N) per name.', 'Membership tests with a hash map.'),
      N(10, 'Skips this name: list1 does not have it.', 'It cannot be in the answer.', 'continue jumps to the next j.', 'Nesting the rest inside an if works the same.', 'Rejecting an item early.'),
      N(12, 'Computes the index sum of the shared name.', 'The answer ranks shared names by this sum.', 'pos.get gives the list1 index; j is the list2 index.', 'Calling pos.get twice is avoided by storing sum.', 'Scoring a candidate.'),
      N(13, 'Checks whether this sum beats the best.', 'A smaller sum replaces the answer outright.', 'Strict comparison keeps ties for the next branch.', 'Using <= would wipe out earlier ties.', 'Updating a running minimum.'),
      N(14, 'Records sum as the new best.', 'It is the smallest shared sum so far.', 'A plain assignment; it also tightens the loop\'s stop test.', 'Math.min would hide when to reset res.', 'Updating a running minimum.'),
      N(15, 'Restarts the answer with this name alone.', 'Earlier names had larger sums.', 'A new one-element list replaces res.', 'Clearing then pushing is the two-line version.', 'Resetting the set of winners.'),
      N(16, 'Handles a shared name that ties the best sum.', 'Every tied name belongs in the answer.', 'Runs only when sum equals best.', 'Dropping ties would return an incomplete answer.', 'Keeping every item that ties for the best.'),
      N(17, 'Adds this tied name to the answer.', 'It shares the smallest sum.', 'push appends to res.', 'Nothing simpler keeps the tie.', 'Keeping every item that ties for the best.'),
      N(20, 'Returns the names with the smallest index sum.', 'No later name of list2 could do better.', 'res holds one or more names, in list2 order.', 'Returning the sum alone loses the names.', 'The end of a hash-map scan.'),
    ],
    complexity: { time: 'O((N + M)·L)', space: 'O(N·L)', reason: 'Each of the N names is hashed into the map and each of at most M names of list2 is looked up once, hashing L characters each time; the map holds N names (hash the shorter list to get O(min(N, M)·L)).' },
  },
  teaching: {
    statement: 'Two friends each rank their favourite places in a list, best first. Among the places both lists contain, find the ones whose two positions add up to the smallest total. If several places tie for that total, return all of them.',
    inputFormat: 'list1, list2: lists of different names (letters and spaces); at least one name is in both lists.',
    outputFormat: 'The names with the smallest index sum; this page lists them in alphabetical order.',
    intuition: 'Only shared names matter, and each needs its position in both lists. A map from name to list1 position lets one pass over list2 score every shared name. Ties must all be kept, so a strictly better sum resets the answer and an equal one extends it.',
    bruteForce: 'Compare every name of list1 with every name of list2, tracking the smallest index sum and all names that tie it: O(N·M·L) time, O(1) extra memory.',
    optimal: 'Map list1 names to their indices, then scan list2 once, looking each name up, and stop when j passes the best sum: O((N + M)·L) time, O(N·L) memory.',
    edgeCases: ['Lists of one name each (the shared name is the answer).', 'Several names tie for the smallest sum: all are returned.', 'Names differ only in case ("Cafe" vs "cafe"): they are different names.', 'One-letter names.', 'Names are distinct within each list, so each shared name has one sum.'],
    mistakes: ['Keeping only the first name with the smallest sum and dropping ties.', 'Using <= when updating best, which wipes out earlier tied names.', 'Searching list1 with indexOf for every name of list2, which is O(N·M) again.'],
    hints: ['How can you find a name\'s position in list1 without scanning list1?', 'What should happen to the answer when a smaller sum appears, and when an equal one does?', 'Once j is bigger than the best sum, can any later name win?'],
    interview: 'Ask whether names are unique and case-sensitive and whether the output order matters. Give the all-pairs baseline, then the hash map over the shorter list; mention the early stop when j exceeds the best sum.',
  },
  examples: [
    { name: 'Three names tie', raw: { list1: 'Kiosk, Bakery, Noodle Bar, Deli', list2: 'Deli, Noodle Bar, Bakery' }, why: 'Deli (3 + 0), Noodle Bar (2 + 1) and Bakery (1 + 2) all score 3, so the first match sets the answer and the other two join it.' },
    { name: 'A better sum replaces the answer', raw: { list1: 'Pier, Market, Zoo', list2: 'Museum, Zoo, Market, Park, Pier' }, why: 'Zoo scores 2 + 1 = 3, Market (1 + 2) ties it, and Pier (0 + 4) cannot win: the hash-map scan stops once j passes 3, while the all-pairs scan meets Pier first and is later beaten.' },
    { name: 'Case matters', raw: { list1: 'cafe, Library, Gym', list2: 'Cafe, Gym' }, why: '"cafe" and "Cafe" are different names, so only Gym (2 + 1) is shared; list2 also has a name list1 lacks.' },
    { name: 'One name each', raw: { list1: 'Q', list2: 'Q' }, why: 'The smallest input: one shared one-letter name with sum 0.' },
    { name: 'Smaller sum later', raw: { list1: 'Arcade, Rink, Pool', list2: 'Pool, Arcade' }, why: 'Pool scores 2 + 0 = 2 first, then Arcade scores 0 + 1 = 1 and replaces it.' },
  ],
  generate(rand) {
    const names = ['Pier', 'Park', 'Zoo', 'Deli', 'Gym', 'Rink', 'Pool', 'Cafe', 'cafe', 'Mall', 'Food Court', 'Bay'];
    const pick = (n: number): string[] => {
      const pool = [...names];
      const out: string[] = [];
      for (let k = 0; k < n; k++) out.push(pool.splice(randInt(rand, 0, pool.length - 1), 1)[0] ?? 'Bay');
      return out;
    };
    const list1 = pick(randInt(rand, 1, MAXN));
    let list2 = pick(randInt(rand, 1, MAXN));
    if (!list1.some((x) => list2.includes(x))) {
      const shared = list1[randInt(rand, 0, list1.length - 1)] ?? 'Bay';
      list2 = list2.slice(0, list2.length - 1);
      list2.splice(randInt(rand, 0, list2.length), 0, shared);
    }
    return { list1: list1.join(', '), list2: list2.join(', ') };
  },
});
