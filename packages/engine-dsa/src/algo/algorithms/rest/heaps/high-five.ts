import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  /** [student id, score] pairs in the order given. */
  readonly items: Array<[number, number]>;
}

type Out = Array<[number, number]>;

const MIN_ITEMS = 5;
const MAX_ITEMS = 15;
const PAIR = /^(\d{1,4})\s*[\s:]\s*(\d{1,3})$/;

/** The current student's heap of kept scores, or the brute force's sorted scores. */
function picture(v: Vars, input: In, line: number): Viz {
  const out = Array.isArray(v['out']) ? (v['out'] as unknown[]).flatMap((e) => (Array.isArray(e) && typeof e[1] === 'number' ? [e[1]] : [])) : [];
  if (Array.isArray(v['h'])) {
    const h = (v['h'] as unknown[]).filter((x): x is number => typeof x === 'number');
    const at = (name: string): number[] => {
      const x = v[name];
      return typeof x === 'number' && x < h.length ? [x] : [];
    };
    const highlight = line >= 16 && line <= 19 ? [...at('i'), ...at('p')] : line >= 23 && line <= 33 ? [...at('i'), ...at('c')] : [];
    const heaps = v['heaps'] !== null && typeof v['heaps'] === 'object' ? (v['heaps'] as Record<string, number[]>) : {};
    return {
      kind: 'heap',
      values: h,
      highlight,
      pending: Object.entries(heaps).map(([id, kept]) => `student ${id}: ${kept.join(', ')}`),
      output: out,
    };
  }
  if (Array.isArray(v['scores']) && (v['scores'] as unknown[]).length > 0) {
    const scores = (v['scores'] as unknown[]).filter((x): x is number => typeof x === 'number');
    const t = typeof v['t'] === 'number' ? v['t'] : -1;
    const top = t >= 0 ? Array.from({ length: Math.min(t, 5, scores.length) }, (_, k) => k) : [];
    return arrayViz(scores, { marks: t >= 0 && t < scores.length ? { t } : {}, highlight: t >= 0 && t < scores.length ? [t] : [], settled: top });
  }
  return arrayViz(input.items.map((e) => e[1]), { marks: {}, highlight: [] });
}

const header = solveNote(
  'returns, for every student, the whole-number average of their five best scores, ordered by student id',
  'items (a list of [id, score] pairs, each student appearing at least five times)',
  'A plain function; each student\'s heap is a plain array with its operations written out.',
  'Report cards that count only each pupil\'s best five results, or a leaderboard of best-five averages.',
);

export const highFive = problem<In, Out>({
  id: 'high-five',
  title: 'High Five',
  source: restCredit(516, 'High Five', [
    tufPage('high-five', 'High Five'),
    doocs(1086, 'High Five'),
    leetcode('high-five', 1086, 'High Five'),
  ]),
  family: 'heap',
  catalogueIds: ['t0516'],
  fields: [
    {
      name: 'items',
      label: 'Scores as "id score" pairs',
      hint: `Pairs separated by commas, id then score: 2 70, 1 88, 2 64, … Ids 1–1000, scores 0–100, ${S(MIN_ITEMS)}–${S(MAX_ITEMS)} pairs, every id at least five times.`,
    },
  ],
  limits: `${S(MIN_ITEMS)}–${S(MAX_ITEMS)} pairs; ids from 1 to 1000; scores from 0 to 100; every id appears at least five times. (The original allows up to 1000 pairs.)`,
  parse(raw): Parsed<In> {
    const text = (raw['items'] ?? '').trim();
    if (text === '') return err('items', 'Enter the scores as "id score" pairs separated by commas, e.g. "1 90, 1 85, 1 70, 1 60, 1 99".');
    const parts = text.replace(/[[\]]/g, ' ').split(',').map((s) => s.trim()).filter((s) => s.length > 0);
    const items: Array<[number, number]> = [];
    for (const part of parts) {
      const m = PAIR.exec(part);
      if (m === null) return err('items', `"${part}" is not an "id score" pair of whole numbers, like "3 85".`);
      const id = Number(m[1]);
      const score = Number(m[2]);
      if (id < 1 || id > 1000) return err('items', `Student id ${S(id)} is outside 1 to 1000.`);
      if (score > 100) return err('items', `Score ${S(score)} is outside 0 to 100.`);
      items.push([id, score]);
    }
    if (items.length < MIN_ITEMS || items.length > MAX_ITEMS) return err('items', `${S(items.length)} pairs given; enter ${S(MIN_ITEMS)} to ${S(MAX_ITEMS)}.`);
    const count = new Map<number, number>();
    for (const [id] of items) count.set(id, (count.get(id) ?? 0) + 1);
    for (const [id, n] of count) {
      if (n < 5) return err('items', `Student ${S(id)} has only ${S(n)} score(s); every student needs at least five.`);
    }
    return { ok: true, input: { items } };
  },
  oracle({ items }) {
    const bestFirst = [...items].sort((a, b) => b[1] - a[1]);
    const taken = new Map<number, { n: number; sum: number }>();
    for (const [id, score] of bestFirst) {
      const t = taken.get(id) ?? { n: 0, sum: 0 };
      if (t.n < 5) taken.set(id, { n: t.n + 1, sum: t.sum + score });
    }
    return [...taken.entries()].sort((a, b) => a[0] - b[0]).map(([id, t]): [number, number] => [id, Math.floor(t.sum / 5)]);
  },
  format: (o) => o.map(([id, avg]) => `[${S(id)}, ${S(avg)}]`).join(', '),
  pic: picture,
  brute: {
    name: 'Group, sort each student\'s scores, add the first five',
    idea: 'List the distinct ids in increasing order. For each id, pick out all of that student\'s scores from the whole list, sort them from high to low, and add the first five. Picking out each student\'s scores reads the whole list again, and the sorts add O(n log n).',
    watch: ['e', 'ids', 'id', 'scores', 't', 'sum', 'out'],
    listing: `function solve({ items }) {
  const ids = [];
  const out = [];
  let scores = [];
  let sum = 0;
  let t = 0;
  for (const e of items) {
    if (!ids.includes(e[0])) {
      ids.push(e[0]);
    }
  }
  ids.sort((a, b) => a - b);
  for (const id of ids) {
    scores = items.filter((e) => e[0] === id).map((e) => e[1]);
    scores.sort((a, b) => b - a);
    sum = 0;
    for (t = 0; t < 5; t++) {
      sum += scores[t];
    }
    out.push([id, Math.floor(sum / 5)]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts ids, the list of distinct student ids.', 'Each student gets exactly one line in the answer.', 'An empty array filled during the first pass.', 'A Set would remove repeats without the includes check.', 'Collecting distinct keys.'),
      N(3, 'Starts out, the [id, average] answer pairs.', 'The answer is one pair per student.', 'An empty array filled in id order.', 'An object keyed by id would need sorting at the end anyway.', 'Collecting a result one item at a time.'),
      N(4, 'Declares scores, one student\'s scores.', 'They are sorted to find the best five.', 'Replaced for every student.', 'A const inside the loop would vanish from the panel between students.', 'Holding a group of values.'),
      N(5, 'Declares sum, the total of the best five.', 'The average is that total divided by five.', 'Reset to 0 for every student.', 'reduce over a slice of five does the same in one line.', 'Naming an accumulator.'),
      N(6, 'Declares t, the position among the sorted scores.', 'Exactly the first five positions are added.', 'Moved by the small for loop.', 'A let in the for header would hide it from the panel.', 'Naming a loop counter up front.'),
      N(7, 'Takes each [id, score] pair in turn.', 'Every id that appears must be listed once.', 'e is the current pair; e[0] is the id.', 'Destructuring [id, score] here would be equally clear.', 'Scanning records to find keys.'),
      N(8, 'Checks whether this id is new.', 'An id is listed only the first time it is met.', 'includes searches the ids collected so far.', 'A Set or an object would check in O(1) instead of O(ids).', 'Detecting a first occurrence.'),
      N(9, 'Adds the new id.', 'This student needs a line in the answer.', 'push appends e[0].', 'Adding it every time would repeat students.', 'Recording a distinct key.'),
      N(12, 'Sorts the ids in increasing order.', 'The answer is ordered by student id.', 'A numeric comparator a - b.', 'The default sort orders ids as text, putting 1000 before 3.', 'Putting keys in output order.'),
      N(13, 'Takes each student in id order.', 'Every student gets an average.', 'id is the current student id.', 'Walking the pairs and grouping on the fly is the heap approach.', 'Processing groups one at a time.'),
      N(14, 'Picks out this student\'s scores from all pairs.', 'Only their own scores count toward their average.', 'filter keeps the pairs with this id; map keeps the scores.', 'Building all groups in one pass would avoid rereading the list.', 'Grouping by rescanning.'),
      N(15, 'Sorts the scores from high to low.', 'The best five are then the first five.', 'A comparator b - a puts larger scores first.', 'A heap of five keeps only the best five without sorting all.', 'Ranking a group.'),
      N(16, 'Clears the sum for this student.', 'The previous student\'s total must not leak in.', 'sum goes back to 0.', 'Forgetting it would add totals across students.', 'Resetting an accumulator per group.'),
      N(17, 'Visits the first five sorted scores.', 'Only the five best scores count.', 't runs from 0 to 4; every student has at least five scores.', 'slice(0, 5) and reduce would do the same quietly.', 'Taking the top five of a sorted list.'),
      N(18, 'Adds one of the best five scores.', 'Their total gives the average.', 'sum grows by scores[t].', 'Averaging as you go would add rounding errors.', 'Accumulating a sum.'),
      N(20, 'Records this student\'s id and whole-number average.', 'The average drops any fraction, as the problem asks.', 'Math.floor(sum / 5) rounds down; scores are never negative.', 'Math.round would give 77 instead of 76 for a total of 382.', 'Producing one result per group.'),
      N(22, 'Returns the [id, average] pairs in id order.', 'Every student has been handled.', 'out holds plain two-number arrays.', 'Returning an object would lose the required order.', 'Handing back grouped results.'),
    ],
    complexity: { time: 'O(n·m + n log n)', space: 'O(n)', reason: 'For each of the m students the whole list of n pairs is filtered again, and the sorts of all groups together cost O(n log n). The groups and the answer take O(n).' },
  },
  optimal: {
    name: 'One min-heap of five per student',
    idea: 'Read the pairs once. Each student keeps a min-heap of at most five scores, with the weakest kept score on top. A new score is pushed; if the heap then holds six, the top (the weakest) is removed. At the end every heap holds that student\'s five best scores. Each pair costs O(log 5), a constant.',
    watch: ['id', 'score', 'h', 'i', 'p', 'c', 'heaps', 'ids', 'out'],
    listing: `function solve({ items }) {
  const heaps = {};
  const out = [];
  let ids = [];
  let h = [];
  let i = 0;
  let p = 0;
  let c = 0;
  for (const [id, score] of items) {
    if (heaps[id] === undefined) {
      heaps[id] = [];
    }
    h = heaps[id];
    h.push(score);
    i = h.length - 1;
    while (i > 0 && h[(i - 1) >> 1] > h[i]) {
      p = (i - 1) >> 1;
      [h[i], h[p]] = [h[p], h[i]];
      i = p;
    }
    if (h.length > 5) {
      h[0] = h.pop();
      i = 0;
      while (2 * i + 1 < h.length) {
        c = 2 * i + 1;
        if (c + 1 < h.length && h[c + 1] < h[c]) {
          c++;
        }
        if (h[i] <= h[c]) {
          break;
        }
        [h[i], h[c]] = [h[c], h[i]];
        i = c;
      }
    }
  }
  ids = Object.keys(heaps).map(Number).sort((a, b) => a - b);
  for (const id of ids) {
    out.push([id, Math.floor(heaps[id].reduce((s, v) => s + v, 0) / 5)]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts heaps, one score heap per student id.', 'Each student\'s best five are tracked separately.', 'A plain object: heaps[id] is that student\'s array heap.', 'A Map works the same; an object keeps the panel simple.', 'Grouping by key into per-group structures.'),
      N(3, 'Starts out, the [id, average] answer pairs.', 'One pair per student is collected.', 'An empty array filled in id order.', 'Building it with map would hide each step.', 'Collecting a result one item at a time.'),
      N(4, 'Declares ids, the student ids in answer order.', 'The answer lists students by increasing id.', 'Starts empty and is filled once every pair has been read.', 'Declaring it here keeps it visible in the panel from the start.', 'Naming a result list up front.'),
      N(5, 'Declares h, the heap of the student being updated.', 'A short name keeps the heap lines readable.', 'Points at heaps[id]; changing h changes that heap.', 'Writing heaps[id] everywhere would make every line longer.', 'Aliasing the group being worked on.'),
      N(6, 'Declares i, the position of the entry being moved.', 'Both sift-up and sift-down move one entry along a path.', 'Declared once so the panel shows it throughout.', 'Separate names for the two sifts would add nothing.', 'Naming a cursor up front.'),
      N(7, 'Declares p, the parent position during sift-up.', 'A new score is compared with the one above it.', 'Set from i on each pass of sift-up.', 'Computing it inline each time would repeat the formula.', 'Naming the parent index of a heap.'),
      N(8, 'Declares c, the child position during sift-down.', 'The moved score is compared with its smaller child.', 'Set from i on each pass of sift-down.', 'Comparing both children separately would add lines.', 'Naming the child index of a heap.'),
      N(9, 'Takes each [id, score] pair once.', 'Each score is offered to its student\'s heap exactly once.', 'Destructuring splits the pair into id and score.', 'Grouping first and sorting each group is the brute force.', 'Streaming records into per-key heaps.'),
      N(10, 'Checks whether this student has no heap yet.', 'The first score of a student needs a fresh heap.', 'An object returns undefined for a missing key.', 'Checking with "in" works the same.', 'Creating a group on first sight.'),
      N(11, 'Creates an empty heap for the student.', 'Their scores are collected from now on.', 'Stores a new array under the id.', 'Creating heaps for all ids up front would need a first pass.', 'Lazily creating a per-key container.'),
      N(13, 'Points h at this student\'s heap.', 'The heap lines below then work on the right student.', 'h and heaps[id] are the same array.', 'Copying the array would leave heaps[id] unchanged.', 'Aliasing the group being worked on.'),
      N(14, 'Adds the score at the end of the heap.', 'The end is the only free slot that keeps the tree shape.', 'push appends the score.', 'Inserting into a sorted spot would cost O(k).', 'The first half of a heap insert.'),
      N(15, 'Starts sift-up at the new last position.', 'The new score may be smaller than its parents.', 'i is the last index.', 'Rebuilding the whole heap would cost more.', 'The start of a sift-up.'),
      N(16, 'Keeps going while the parent is larger than the new score.', 'In a min-heap no parent may be larger than its child.', 'Reads the parent at (i - 1) >> 1 and compares; nothing is changed.', 'Swapping equal scores would be harmless but useless.', 'The loop of a sift-up.'),
      N(17, 'Finds the parent position.', 'The score swaps with the one directly above it.', '(i - 1) >> 1 halves i - 1 and drops the fraction.', 'Math.floor((i - 1) / 2) gives the same number.', 'Parent index in an array heap.'),
      N(18, 'Swaps the score with its parent.', 'The smaller score moves up one level.', 'Array destructuring exchanges the two slots.', 'A temporary variable does the same in three lines.', 'The swap in a sift-up.'),
      N(19, 'Follows the score to its new position.', 'It may still be smaller than its new parent.', 'i takes the parent position p.', 'Forgetting this would compare the wrong pair next.', 'Moving the cursor of a sift.'),
      N(21, 'Checks whether the heap now holds six scores.', 'Only the best five may be kept.', 'Compares the heap length with 5.', 'Letting heaps grow and sorting at the end is the brute force.', 'Bounding a heap to a fixed size.'),
      N(22, 'Removes the weakest kept score from the top.', 'Of six scores, the smallest cannot be among the best five.', 'pop takes the last score, and it overwrites the top slot.', 'Shifting the array would break the heap layout.', 'Removing the top of an array heap.'),
      N(23, 'Starts sift-down at the top.', 'The moved score may be larger than its children.', 'i goes back to 0.', 'Rebuilding the heap would cost more.', 'The start of a sift-down.'),
      N(24, 'Keeps going while the score has a child.', 'A leaf cannot move further down.', 'The left child is at 2i + 1; it must exist.', 'Checking inside the loop and breaking would add lines.', 'The loop of a sift-down.'),
      N(25, 'Finds the left child position.', 'The score is compared with its smaller child.', '2 * i + 1 is the left child.', 'The right child is the next slot, checked below.', 'Child index in an array heap.'),
      N(26, 'Checks whether a right child exists and is smaller.', 'The smaller child is the one that may rise.', 'Two tests joined by &&; the first guards the second.', 'Picking the left child always would break the heap order.', 'Choosing a child in a sift-down.'),
      N(27, 'Switches to the right child.', 'It is the smaller of the two.', 'c moves from the left child to the right one.', 'A second variable for the right child adds nothing.', 'Choosing a child in a sift-down.'),
      N(29, 'Checks whether the score is no larger than that child.', 'Then the heap order holds and the sift stops.', 'Compares h[i] with h[c].', 'Using < would make one extra swap of equal scores.', 'The stopping test of a sift-down.'),
      N(30, 'Leaves the sift-down loop.', 'Nothing below needs to move.', 'break jumps past the loop.', 'A flag variable would do the same with more lines.', 'Leaving a loop on a condition.'),
      N(32, 'Swaps the score with its smaller child.', 'The smaller child moves up, the score moves down.', 'Array destructuring exchanges the two slots.', 'A temporary variable does the same in three lines.', 'The swap in a sift-down.'),
      N(33, 'Follows the score to its new position.', 'It may still be larger than its new children.', 'i takes the child position c.', 'Forgetting this would loop on the same slot.', 'Moving the cursor of a sift.'),
      N(37, 'Lists the student ids in increasing order.', 'The answer is ordered by id.', 'Object keys are text, so map(Number) turns them back into numbers before a numeric sort.', 'Relying on the object\'s own key order works for small whole numbers but is easy to break.', 'Putting keys in output order.'),
      N(38, 'Takes each student in id order.', 'Every student gets an average.', 'id is the current student id.', 'Walking the object directly could visit ids out of order.', 'Processing groups in a fixed order.'),
      N(39, 'Adds the student\'s id and whole-number average of the five kept scores.', 'The heap holds exactly the five best; the fraction is dropped.', 'reduce sums the heap, then Math.floor of the sum divided by 5.', 'Math.round would round 76.4 and 76.6 differently from the problem.', 'Producing one result per group.'),
      N(41, 'Returns the [id, average] pairs in id order.', 'Every student has been handled.', 'out holds plain two-number arrays.', 'Returning the heaps would leave the averaging to the caller.', 'Handing back grouped results.'),
    ],
    complexity: { time: 'O(n + m log m)', space: 'O(m)', reason: 'Each of the n pairs costs a push and maybe a pop on a heap of at most six scores, a constant amount of work; sorting the m ids costs O(m log m). Each student keeps at most six scores.' },
  },
  teaching: {
    statement: 'You get a list of [student id, score] pairs; every student appears at least five times. For each student, take their five highest scores, add them up and divide by 5, dropping any fraction. Return one [id, average] pair per student, ordered by id from smallest to largest.',
    inputFormat: 'items: "id score" pairs separated by commas, e.g. 2 70, 1 88. Ids from 1 to 1000, scores from 0 to 100.',
    outputFormat: 'The [id, average] pairs in increasing id order, written like [1, 89], [2, 76].',
    intuition: 'For each student you only care about the best five scores seen so far, and a new score only matters if it beats the weakest of those five. A min-heap of size five keeps that weakest score on top, ready to be thrown out.',
    bruteForce: 'Group the scores by student (rescanning the list for each one), sort each group high to low and add the first five: O(n·m + n log n).',
    optimal: 'One pass with a min-heap of at most five scores per student, then sort the ids: O(n + m log m) time, O(m) memory. Sorting all pairs by (id, score descending) is an O(n log n) alternative.',
    edgeCases: [
      'A student with exactly five scores: all of them count.',
      'The smallest valid input is five pairs of one student; a single pair (allowed by the item-count limit alone) breaks the "at least five" rule, so it is refused here.',
      'The total is not a multiple of 5: the fraction is dropped (382 gives 76, not 77).',
      'Ids such as 3 and 1000 must be ordered as numbers, not as text.',
      'Repeated equal scores each count separately.',
    ],
    mistakes: [
      'Rounding the average instead of dropping the fraction.',
      'Using a max-heap per student and keeping every score, which works but uses more memory than needed.',
      'Ordering the ids as text, which puts 1000 before 3.',
    ],
    hints: [
      'For one student, which of their scores can be thrown away as soon as you have seen six?',
      'What structure tells you the weakest of five kept scores immediately?',
    ],
    interview: 'Confirm "integer division" and the output order. Give the group-and-sort answer, then the size-five min-heap per student, and point out that a fixed heap size makes each update O(1).',
  },
  examples: [
    { name: 'Two students, six scores each', raw: { items: '2 70, 1 88, 2 64, 1 93, 2 81, 1 79, 1 100, 2 58, 1 85, 2 90, 1 60, 2 77' }, why: 'Each student drops one score; student 2\'s best five add to 382, which gives 76 once the fraction is dropped.' },
    { name: 'Exactly five, with a zero', raw: { items: '7 50, 7 0, 7 100, 7 33, 7 41' }, why: 'The smallest valid input: every score counts, including 0, and 224 / 5 = 44.8 becomes 44.' },
    { name: 'Ids ordered as numbers', raw: { items: '1000 10, 3 20, 42 30, 1000 15, 3 25, 42 35, 1000 20, 3 30, 42 40, 1000 25, 3 35, 42 45, 1000 30, 3 40, 42 50' }, why: 'Three students with five scores each; the answer lists 3, 42, 1000 in numeric order.' },
    { name: 'Later scores push out weaker ones', raw: { items: '5 50, 5 60, 5 70, 5 80, 5 90, 5 65, 5 20, 5 75' }, why: '65 evicts 50, 20 is evicted as soon as it arrives, and 75 evicts 60; the best five add to 380, so 76.' },
  ],
  generate(rand) {
    const g = randInt(rand, 1, 3);
    const per = g === 1 ? 8 : g === 2 ? 7 : 5;
    const wide = rand() < 0.5;
    const ids = new Set<number>();
    while (ids.size < g) ids.add(wide ? randInt(rand, 1, 1000) : randInt(rand, 1, 9));
    const items: string[] = [];
    for (const id of ids) {
      const n = randInt(rand, 5, per);
      for (let k = 0; k < n; k++) items.push(`${S(id)} ${S(randInt(rand, 0, 100))}`);
    }
    for (let k = items.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const tmp = items[k] ?? '';
      items[k] = items[j] ?? '';
      items[j] = tmp;
    }
    return { items: items.join(', ') };
  },
});
