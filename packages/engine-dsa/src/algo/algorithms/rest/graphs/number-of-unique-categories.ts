import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

/** The hidden categories, given here as a plain list: categories[i] is element i's category label. */
interface In {
  readonly categories: number[];
}

const MAX_N = 10;

const header = solveNote(
  'returns how many different categories the elements fall into, asking only "are a and b in the same category?"',
  'categories (element i\'s hidden label, read only through same(a, b))',
  'A plain function; the one-line helper same stands in for the original\'s category handler, so the listing never reads a label directly.',
  'Grouping records when all you have is a pairwise "same group?" test: duplicate detection, clustering.',
);

const num = (v: unknown): number => (typeof v === 'number' ? v : -1);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const marks: Record<string, number> = {};
  const n = input.categories.length;
  const put = (name: string, x: number): void => {
    if (x >= 0 && x < n) marks[name] = x;
  };
  put('i', num(v['i']));
  if (Array.isArray(v['reps'])) {
    const reps = v['reps'] as number[];
    const k = num(v['k']);
    if (k >= 0 && k < reps.length) put('rep', reps[k] ?? -1);
    return arrayViz(input.categories, { marks, highlight: Object.values(marks), settled: [...reps] });
  }
  put('j', num(v['j']));
  put('x', num(v['x']));
  if (Array.isArray(v['parent'])) {
    const parent = v['parent'] as number[];
    return arrayViz(parent, { marks, highlight: Object.values(marks), settled: parent.flatMap((p, q) => (p === q ? [q] : [])) });
  }
  return arrayViz(input.categories, { marks, highlight: Object.values(marks) });
}

export const numberOfUniqueCategories = problem<In, number>({
  id: 'number-of-unique-categories',
  title: 'Number of Unique Categories',
  source: restCredit(771, 'Number Of Unique Categories', [
    tufPage('number-of-unique-categories', 'Number Of Unique Categories'),
    doocs(2782, 'Number of Unique Categories'),
    leetcode('number-of-unique-categories', 2782, 'Number of Unique Categories'),
  ]),
  family: 'dsu',
  catalogueIds: ['t0771'],
  fields: [
    { name: 'categories', label: 'Hidden categories', hint: 'Element i\'s category label, in order: whole numbers from 0 to 9, 1 to 10 of them. The solution may only compare two elements, never read a label.' },
  ],
  limits: '1–10 elements, labels 0 to 9. (The original allows 100 elements and hides the labels behind an interface whose only question is haveSameCategory(a, b); here the labels are typed as a plain list and the listing reads them only through same(a, b).)',
  parse(raw): Parsed<In> {
    const a = intList(raw['categories'], 'categories', { min: 1, max: MAX_N, lo: 0, hi: 9 });
    if (!a.ok) return a;
    return { ok: true, input: { categories: a.input } };
  },
  oracle({ categories }) {
    return new Set(categories).size;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Ask about every pair and merge with union-find',
    idea: 'Ask the "same category?" question for every pair of elements, and whenever the answer is yes, merge their groups in a union-find forest. At the end each category is one tree, so count the roots. That costs n(n − 1)/2 questions no matter how few categories there are.',
    watch: ['parent', 'i', 'j', 'x', 'count'],
    listing: `function solve({ categories }) {
  const same = (a, b) => categories[a] === categories[b];
  const n = categories.length;
  const parent = Array.from({ length: n }, (_, k) => k);
  let i = 0, j = 0, count = 0;
  function find(x) {
    while (parent[x] !== x) {
      x = parent[x];
    }
    return x;
  }
  for (i = 0; i < n; i++) {
    for (j = i + 1; j < n; j++) {
      if (same(i, j)) {
        parent[find(j)] = find(i);
      }
    }
  }
  for (i = 0; i < n; i++) {
    if (parent[i] === i) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Defines same(a, b), the only question the solution may ask.', 'In the original the labels are hidden; this helper plays the role of haveSameCategory.', 'An arrow function comparing the two labels; nothing else in the listing reads categories.', 'Reading categories[i] directly would let a Set solve it at once, which the original forbids.', 'Working against an interface that answers yes/no questions only.'),
      N(3, 'Reads the number of elements n.', 'The loops and the parent array need it.', 'The length of the list.', 'The original passes n as its own argument; here it comes from the list.', 'Setting up a pairwise scan.'),
      N(4, 'Makes every element its own root: parent[k] = k.', 'Before any question, each element is alone in its group.', 'Array.from fills 0 to n − 1.', 'A list of groups (arrays) works too but merging lists costs more.', 'Initialising a union-find forest.'),
      N(5, 'Declares the loop variables and the root counter.', 'Declaring them early lets the trace show them on every step.', 'One let statement setting i, j and count to 0.', 'for (let i …) would hide i between the loops.', 'Keeping loop variables visible for tracing.'),
      N(6, 'Defines find(x): the root of x\'s group.', 'Two elements are in the same group exactly when they have the same root.', 'A small helper that follows parent links upward.', 'Path compression (pointing nodes straight at the root) would speed it up for large n.', 'The find half of union-find.'),
      N(7, 'Keeps climbing while x is not its own parent.', 'Only a root points at itself.', 'Compares parent[x] with x.', 'Recursion does the same climb; a loop avoids deep call stacks.', 'Walking up a union-find tree.'),
      N(8, 'Moves x up to its parent.', 'Each step gets one level closer to the root.', 'Reassigns the parameter x.', 'Also setting parent[x] to its grandparent would halve the path.', 'Walking up a union-find tree.'),
      N(10, 'Returns the root that x\'s group reports to.', 'The climb stopped at a node that is its own parent.', 'x now holds the root.', 'Returning the depth too would allow union by rank.', 'The answer of find.'),
      N(12, 'Picks the first element i of a pair.', 'Every pair must be asked about in this version.', 'i runs from 0 to n − 1.', 'Skipping i that already joined a group is a step toward the optimal idea.', 'The outer loop of an all-pairs scan.'),
      N(13, 'Picks the second element j, after i.', 'Each unordered pair is asked about once.', 'j starts at i + 1.', 'Starting at 0 would ask every question twice.', 'Enumerating unordered pairs.'),
      N(14, 'Asks whether i and j share a category.', 'Only a yes answer joins two groups.', 'Calls same(i, j) — the one allowed question.', 'Skipping the question when find(i) === find(j) would save questions.', 'Querying a pairwise oracle.'),
      N(15, 'Hangs j\'s tree under i\'s root.', 'i and j are now known to be in one category, so their groups merge.', 'Both roots are found; j\'s root gets i\'s root as parent (a no-op if they are equal).', 'Union by size would keep the trees shallow.', 'The union half of union-find.'),
      N(19, 'Scans every element once more.', 'Each category is now one tree with one root.', 'i runs from 0 to n − 1.', 'Counting successful merges and subtracting from n gives the same number.', 'Counting groups in a union-find forest.'),
      N(20, 'Checks whether element i is a root.', 'Exactly one element per category is a root.', 'Compares parent[i] with i.', 'Collecting find(i) values in a Set gives the same count.', 'Spotting group representatives.'),
      N(21, 'Counts this root as one category.', 'Each root stands for exactly one category.', 'count grows by one.', 'Recording i would list a representative of each category.', 'Counting groups.'),
      N(24, 'Returns the number of categories.', 'Every element is in exactly one tree, one per category.', 'count holds the number of roots.', 'Returning the roots would answer "which elements represent them".', 'The end of a union-find count.'),
    ],
    complexity: { time: 'O(n² · h)', space: 'O(n)', reason: 'All n(n − 1)/2 pairs are asked about, and each merge climbs trees of height h (at most n; near-constant with path compression and union by size). The parent array holds n numbers.' },
  },
  optimal: {
    name: 'Compare each element with one representative per category',
    idea: 'Keep one representative element for every category found so far. Each new element is compared only with those representatives; if none matches, it starts a new category and becomes its representative. That asks at most n × c questions, where c is the number of categories.',
    watch: ['reps', 'i', 'k', 'found'],
    listing: `function solve({ categories }) {
  const same = (a, b) => categories[a] === categories[b];
  const reps = [];
  let i = 0, k = 0, found = false;
  for (i = 0; i < categories.length; i++) {
    found = false;
    for (k = 0; k < reps.length; k++) {
      if (same(i, reps[k])) {
        found = true;
        break;
      }
    }
    if (!found) {
      reps.push(i);
    }
  }
  return reps.length;
}`,
    notes: [
      header,
      N(2, 'Defines same(a, b), the only question the solution may ask.', 'It stands in for the original\'s haveSameCategory, so the labels stay hidden from the logic.', 'An arrow function comparing two labels; nothing else reads categories.', 'Reading labels into a Set would be the obvious answer if they were not hidden.', 'Working against an interface that answers yes/no questions only.'),
      N(3, 'Starts an empty list of representatives, reps.', 'Each category found so far will keep exactly one element here.', 'A plain array of element indexes.', 'A full union-find is not needed: one member per category is enough to test against.', 'Keeping one sample per group.'),
      N(4, 'Declares the loop variables and the match flag.', 'Declaring them early lets the trace show them on every step.', 'One let statement: i and k start at 0, found at false.', 'for (let …) would hide them between loops.', 'Keeping loop variables visible for tracing.'),
      N(5, 'Takes each element i in turn.', 'Every element must be placed in a category.', 'i runs from 0 to n − 1.', 'Any order works; index order keeps the trace predictable.', 'A single pass that assigns items to groups.'),
      N(6, 'Assumes element i matches no known category yet.', 'The inner loop sets it to true on the first match.', 'Resets the flag for this element.', 'Using the loop index after the loop (k < reps.length) also works but reads less clearly.', 'A "found" flag around a search loop.'),
      N(7, 'Walks the representatives found so far.', 'If i belongs to an existing category, it must match that category\'s representative.', 'k runs over the indexes of reps.', 'Comparing with every earlier element (not just representatives) asks many more questions.', 'Searching a small list of group samples.'),
      N(8, 'Asks whether i shares the category of representative reps[k].', 'A yes answer settles which category i is in.', 'Calls same(i, reps[k]) — the one allowed question.', 'Asking in a different order changes nothing but the question count per element.', 'Querying a pairwise oracle.'),
      N(9, 'Records that i joined an existing category.', 'Then it must not start a new one.', 'Sets found to true.', 'Storing k too would tell you which category.', 'Marking a successful search.'),
      N(10, 'Stops comparing i with the rest.', 'Categories never overlap, so no other representative can match.', 'break leaves the inner loop.', 'Continuing would waste questions.', 'Stopping a search at the first hit.'),
      N(13, 'Checks whether no representative matched.', 'Then element i belongs to a category nobody has seen yet.', 'Tests the negated flag.', 'Testing k === reps.length after the loop is the flagless version.', 'Acting on a failed search.'),
      N(14, 'Makes i the representative of a new category.', 'Later elements of this category will match it.', 'push appends i to reps.', 'Storing the label would break the rule that labels are hidden.', 'Opening a new group.'),
      N(17, 'Returns how many representatives there are.', 'There is exactly one per category.', 'reps.length is the count.', 'Returning reps would list one element of each category.', 'The end of a grouping pass.'),
    ],
    complexity: { time: 'O(n · c)', space: 'O(c)', reason: 'Each of the n elements is compared with at most c representatives (c = number of categories, at most n). Only the c representatives are stored.' },
  },
  teaching: {
    statement: 'There are n elements numbered 0 to n − 1, each in some category. You cannot see the categories; the only thing you may do is ask whether two elements a and b are in the same category. Return how many different categories there are. (Here the hidden labels are typed as a plain list so the problem can run; the solution reads them only through same(a, b).)',
    inputFormat: 'categories: the hidden label of each element, in order — whole numbers from 0 to 9, 1 to 10 of them.',
    outputFormat: 'One whole number from 1 to n: how many different categories the elements belong to.',
    intuition: '"Same category" splits the elements into groups, and you want the number of groups. You do not need to compare every pair: one sample element per known group is enough, because a new element either matches exactly one sample or opens a new group.',
    bruteForce: 'Ask about all n(n − 1)/2 pairs, merging groups with union-find on every yes, then count the roots: O(n²) questions.',
    optimal: 'Keep one representative per category and compare each element only with those: at most n × c questions and O(c) memory. When there are few categories that is close to linear.',
    edgeCases: ['A single element → 1 category.', 'Every element in the same category → 1.', 'Every element in a different category → n, and every pair gets asked about.'],
    mistakes: ['Peeking at the labels: the original gives you only the yes/no question.', 'Counting a new category for every "no" answer instead of only when no representative matches.', 'Forgetting to stop at the first match, which wastes questions.'],
    hints: ['If two elements are known to be in one category, do you need to compare a third element with both?', 'How many elements per category must you remember to test a new one?'],
    interview: 'Clarify the interface first: only pairwise yes/no questions. The union-find over all pairs is the standard answer (n ≤ 100 makes it fine); point out that comparing against one representative per category asks fewer questions.',
  },
  examples: [
    { name: 'Three categories, mixed order', raw: { categories: '7, 2, 7, 5, 2, 7' }, why: 'Elements 0, 2, 5 share one category, 1 and 4 another, and 3 is alone: 3 categories. Late elements match early representatives.' },
    { name: 'A single element', raw: { categories: '4' }, why: 'The smallest case: one element, one category, and no question is asked.' },
    { name: 'All the same', raw: { categories: '1, 1, 1, 1' }, why: 'Every element matches the first representative: 1 category.' },
    { name: 'All different', raw: { categories: '0, 3, 6, 9, 1' }, why: 'No question ever says yes, so every element opens its own category: 5.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const k = randInt(rand, 1, 10);
    return { categories: Array.from({ length: n }, () => S(randInt(rand, 0, k - 1))).join(', ') };
  },
});
