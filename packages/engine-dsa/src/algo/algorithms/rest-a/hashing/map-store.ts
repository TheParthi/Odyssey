import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, err, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly roll: number[];
  readonly marks: number[];
}

const MAX = 8;

const header = solveNote(
  'returns every roll number with its marks, as (roll, marks) pairs listed by roll number from smallest to largest',
  'roll and marks, two lists of the same length where marks[i] belongs to roll[i]',
  'A plain function: two parallel lists go in and one ordered table comes out, so nothing needs a class.',
  'Turning parallel columns (ids and scores, names and prices) into a lookup table kept in key order.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The roll numbers on top; below them the table built so far, as key → value rows. */
function picture(v: Vars, input: In): Viz {
  const i = num(v['i']);
  const raw = v['table'] ?? v['result'] ?? v['store'];
  let rows: Array<readonly [string, string]> = [];
  if (Array.isArray(raw)) {
    rows = raw.filter((r): r is unknown[] => Array.isArray(r)).map((r) => [S(r[0]), S(r[1])] as const);
  } else if (raw instanceof Map) {
    rows = [...(raw as Map<unknown, unknown>)].map(([k, x]) => [S(k), S(x)] as const);
  }
  const hot = i !== null && i < input.roll.length ? S(input.roll[i]) : null;
  return hashViz(input.roll, rows, i !== null && i < input.roll.length ? i : null, hot, null);
}

export const mapStore = problem<In, number[][]>({
  id: 'map-store',
  title: 'Map Store',
  source: restCredit(1259, 'Map Store', [tufPage('stl-data-structure-cpp-2', 'Map Store')]),
  family: 'hashing',
  catalogueIds: ['t1259'],
  fields: [
    { name: 'roll', label: 'Roll numbers', hint: `1 to ${S(MAX)} different whole numbers from 1 to 100, separated by commas.` },
    { name: 'marks', label: 'Marks', hint: 'One whole number from -100 to 100 per roll number, in the same order, separated by commas.' },
  ],
  limits: `1–${S(MAX)} students; roll numbers 1–100, marks -100 to 100, both lists the same length. (The original allows up to 100 students; ${S(MAX)} keep the table readable.) Odyssey's own rule, which the source does not state: roll numbers must all be different, so no student's marks are overwritten.`,
  parse(raw): Parsed<In> {
    const r = intList(raw['roll'], 'roll', { min: 1, max: MAX, lo: 1, hi: 100 });
    if (!r.ok) return r;
    const m = intList(raw['marks'], 'marks', { min: 1, max: MAX, lo: -100, hi: 100 });
    if (!m.ok) return m;
    if (m.input.length !== r.input.length) return err('marks', `There are ${S(r.input.length)} roll numbers but ${S(m.input.length)} marks; give exactly one mark per roll number.`);
    const seen = new Set<number>();
    for (const x of r.input) {
      if (seen.has(x)) return err('roll', `Roll number ${S(x)} appears twice; every student needs a different roll number.`);
      seen.add(x);
    }
    return { ok: true, input: { roll: r.input, marks: m.input } };
  },
  oracle({ roll, marks }) {
    const slot: Array<number | null> = Array.from({ length: 101 }, (): number | null => null);
    roll.forEach((r, k) => {
      slot[r] = marks[k] ?? 0;
    });
    const out: number[][] = [];
    for (let r = 1; r <= 100; r++) {
      const x = slot[r];
      if (x !== null && x !== undefined) out.push([r, x]);
    }
    return out;
  },
  format: (o) => o.map((p) => `${S(p[0])} ${S(p[1])}`).join('\n'),
  pic: picture,
  brute: {
    name: 'Keep a sorted list and insert each student in place',
    idea: 'Keep a plain list of (roll, marks) pairs that is always sorted by roll number. For each student, start at the end of the list and step left past every pair with a larger roll number, then insert the new pair there. Easy to follow, but each insert can shift the whole list, so n students cost about n²/2 moves.',
    watch: ['i', 'j', 'table'],
    listing: `function solve({ roll, marks }) {
  const table = [];
  for (let i = 0; i < roll.length; i++) {
    let j = table.length;
    while (j > 0 && table[j - 1][0] > roll[i]) {
      j--;
    }
    table.splice(j, 0, [roll[i], marks[i]]);
  }
  return table;
}`,
    notes: [
      header,
      N(2, 'Starts an empty table of (roll, marks) pairs.', 'No student has been stored yet, and an empty list is trivially in order.', 'An empty array; each pair will be put straight into its sorted place.', 'A sorted list stands in for a map here, so the cost of keeping order is visible.', 'Maintaining a small ordered collection by hand.'),
      N(3, 'Takes the students one by one, in the order they were given.', 'Every student must end up in the table exactly once.', 'i walks both lists together, because roll[i] and marks[i] describe the same student.', 'Zipping the lists first would also work; the shared index keeps them in step.', 'Walking two parallel arrays at the same time.'),
      N(4, 'Starts looking for the insert position at the end of the table.', 'Pairs are kept sorted, so the new one belongs just after the last smaller roll number.', 'j is the slot the new pair would take; table.length means "after everything".', 'Scanning from the front works too; scanning from the back stops early when input is nearly sorted.', 'The inner step of insertion sort.'),
      N(5, 'Checks whether the pair just left of slot j has a larger roll number.', 'A larger roll number must stay after the new student, so the slot moves one place left.', 'j > 0 guards the index; table[j - 1][0] is that pair\'s roll number.', 'Comparing marks instead of roll numbers would order the table by the wrong column.', 'Finding where a value fits in a sorted list.'),
      N(6, 'Moves the insert position one place to the left.', 'The pair at j - 1 is larger, so the new pair has to go before it.', 'A plain decrement of j; the loop test runs again with the new j.', 'Binary search could find the slot faster, but the insert still shifts the rest.', 'Stepping left during an insertion.'),
      N(8, 'Inserts the student\'s (roll, marks) pair at slot j.', 'This is the one place where the table stays sorted after adding the pair.', 'splice(j, 0, pair) shifts every later pair one place right and puts the new one at j.', 'Pushing then sorting the whole table each time would cost even more.', 'Ordered insertion into an array.'),
      N(10, 'Returns the finished table, sorted by roll number.', 'Every student is now stored, and the table is already in key order.', 'The same array that was built, holding one pair per student.', 'Sorting once at the very end would avoid the shifting; that is the next approach\'s idea.', 'Handing back an ordered map as a list of pairs.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n)', reason: 'Each of the n inserts may step past and shift every pair already stored; the table holds n pairs.' },
  },
  optimal: {
    name: 'Store in a hash map, sort the keys once',
    idea: 'Put each roll number into a hash map with its marks as the value: one constant-time write per student. The map does not keep keys in order, so at the end take its keys, sort them once, and read each key\'s marks back out. That is the job std::map does with a balanced tree.',
    watch: ['store', 'i', 'keys', 'result'],
    listing: `function solve({ roll, marks }) {
  const store = new Map();
  for (let i = 0; i < roll.length; i++) {
    store.set(roll[i], marks[i]);
  }
  const keys = [...store.keys()].sort((x, y) => x - y);
  const result = keys.map((k) => [k, store.get(k)]);
  return result;
}`,
    notes: [
      header,
      N(2, 'Creates an empty map from roll number to marks.', 'A map answers "what are the marks of roll r?" directly, which is what the store is for.', 'new Map() makes a hash table; keys may be numbers.', 'A plain object would turn the keys into strings; a Map keeps them as numbers.', 'Any key-to-value lookup table.'),
      N(3, 'Takes the students one by one.', 'Every student must be written into the map exactly once.', 'i walks both lists together, because roll[i] and marks[i] belong to the same student.', 'The order of writing does not matter, since the keys are sorted later.', 'Filling a map from parallel arrays.'),
      N(4, 'Stores this student\'s marks under their roll number.', 'The roll number is the key used to look the marks up later.', 'store.set(key, value) adds the entry in about constant time.', 'In C++ this is m[roll[i]] = marks[i]; the map keeps itself sorted as it goes.', 'Writing one entry into a hash map.'),
      N(6, 'Lists the roll numbers and sorts them from smallest to largest.', 'A hash map has no key order, but the answer must be listed by roll number.', 'The spread copies the keys into an array; sort with x - y compares them as numbers.', 'Calling sort() without the comparator would order 10 before 9, as text.', 'Printing a hash map in key order.'),
      N(7, 'Pairs each sorted roll number with its marks from the map.', 'The answer is the (roll, marks) pairs, in the order just fixed.', 'map turns each key k into [k, store.get(k)], a constant-time lookup per key.', 'Sorting the map\'s entries by key directly would do the same in one step.', 'Reading values back for a sorted list of keys.'),
      N(8, 'Returns the ordered (roll, marks) pairs.', 'Every student is in the list, by roll number from smallest to largest.', 'result holds one pair per student, built on the line above.', 'Returning the map itself would leave the order to the caller.', 'Handing back an ordered view of a map.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'n constant-time map writes, then one sort of the n keys; the map and the result hold n entries each.' },
  },
  teaching: {
    statement: 'A class has n students. The i-th student\'s roll number is roll[i] and the marks that student scored are marks[i]. Build a store that maps every roll number to its marks, and show its contents ordered by roll number, smallest first.',
    inputFormat: 'roll: 1 to 8 different whole numbers from 1 to 100. marks: the same number of whole numbers from -100 to 100, where marks[i] belongs to roll[i].',
    outputFormat: 'One line per student, by roll number from smallest to largest: the roll number, a space, then that student\'s marks.',
    intuition: 'The pairs are given in no particular order, but they must be read back by roll number. A map keyed by roll number stores each pair once and lets them be listed in key order; the only question is who keeps the order, the structure or a final sort.',
    bruteForce: 'Keep a list sorted by roll number and insert each new pair in its place, shifting larger ones to the right. Correct, but each insert can move every pair already stored, so it takes O(n^2) time.',
    optimal: 'Write every pair into a hash map in O(1) each, then sort the n keys once and read their marks back: O(n log n) time and O(n) space. An ordered map (std::map, Java\'s TreeMap) gives the same order with O(log n) per insert.',
    edgeCases: ['A single student: the map has one entry.', 'Negative marks such as -40 are stored as they are; only the roll number decides the order.', 'Roll numbers given in decreasing order, so every new one goes to the front.', 'Marks of 0 are a real score, not a missing one.'],
    mistakes: ['Sorting the roll list without moving the marks along with it, which pairs students with the wrong marks.', 'Sorting numbers as text, which puts roll 10 before roll 9.', 'Using marks as the key and roll numbers as the value, which breaks when two students score the same.'],
    hints: ['Which of the two values do you look things up by?', 'Does a hash map remember its keys in sorted order?', 'If the structure does not keep the order, when is the cheapest moment to sort?'],
    interview: 'Contrast std::map (a balanced tree: sorted keys, O(log n) per operation) with std::unordered_map (a hash table: O(1) on average, no order). Say which one the output order needs, and what happens to a repeated key: operator[] overwrites, insert keeps the first value.',
  },
  examples: [
    { name: 'Given out of order', raw: { roll: '7, 2, 9, 4', marks: '55, 81, 60, 73' }, why: 'The roll numbers arrive unsorted, so the brute force has to step left to place 2 and 4 before 7.' },
    { name: 'One student', raw: { roll: '42', marks: '-15' }, why: 'The smallest case with a negative mark: the table holds a single entry.' },
    { name: 'Decreasing roll numbers', raw: { roll: '50, 30, 10', marks: '0, -100, 100' }, why: 'Every new student belongs at the front, and the marks include 0 and both extremes.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? 1 : randInt(rand, 1, rand() < 0.7 ? 5 : MAX);
    const pool = Array.from({ length: 100 }, (_, k): number => k + 1);
    const roll: number[] = [];
    for (let k = 0; k < n; k++) {
      const at = randInt(rand, 0, pool.length - 1);
      roll.push(pool[at] ?? k + 1);
      pool.splice(at, 1);
    }
    const marks = roll.map((): number => randInt(rand, -100, 100));
    return { roll: roll.join(', '), marks: marks.join(', ') };
  },
});
