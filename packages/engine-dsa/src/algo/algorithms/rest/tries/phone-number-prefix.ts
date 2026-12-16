import type { Parsed, Viz } from '../../../types.js';
import { randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly numbers: string[];
}

const header = solveNote(
  'returns true when no phone number in the list is the beginning of another number in the list, and false otherwise',
  'numbers',
  'A plain function is enough; the trie version keeps its nodes in two local arrays.',
  'A phone exchange must never hold one number that is the start of another, or dialling the short one would cut the long one off.',
);

interface TNode {
  id: number;
  ch: string;
  parent: number | null;
  end: number;
  prefix: number;
}

/** The trie the optimal listing builds (same node numbering), counting only the first `upto` numbers. */
function trieOf(numbers: ReadonlyArray<string>, upto: number): TNode[] {
  const nodes: TNode[] = [{ id: 0, ch: '', parent: null, end: 0, prefix: 0 }];
  const kids: Array<Record<string, number>> = [{}];
  numbers.forEach((w, wi) => {
    let node = 0;
    for (const ch of w) {
      const here = kids[node] ?? {};
      let next = here[ch];
      if (next === undefined) {
        next = nodes.length;
        here[ch] = next;
        kids.push({});
        nodes.push({ id: next, ch, parent: node, end: 0, prefix: 0 });
      }
      node = next;
      const t = nodes[node];
      if (t !== undefined && wi < upto) t.prefix++;
    }
    const t = nodes[node];
    if (t !== undefined && wi < upto) t.end++;
  });
  return nodes;
}

function pathTo(nodes: ReadonlyArray<TNode>, at: number): number[] {
  const out: number[] = [];
  let x: number | null = at;
  while (x !== null) {
    out.unshift(x);
    x = nodes[x]?.parent ?? null;
  }
  return out;
}

function triePic(input: In, v: Readonly<Record<string, unknown>>): Viz {
  const idx = typeof v['num'] === 'string' ? input.numbers.indexOf(v['num']) : 0;
  const all = trieOf(input.numbers, idx);
  const count = typeof v['kids.length'] === 'number' ? v['kids.length'] : 1;
  const nodes = all.filter((x) => x.id < count);
  const at = typeof v['node'] === 'number' && v['node'] < count ? v['node'] : null;
  return {
    kind: 'trie',
    nodes,
    path: at === null ? [] : pathTo(nodes, at),
    word: typeof v['num'] === 'string' ? v['num'] : '',
    at,
    answers: input.numbers.slice(0, Math.max(0, idx)),
  };
}

function rowsPic(list: ReadonlyArray<string>, a: number | null, b: number | null): Viz {
  return textViz(
    list.map((s, k) => ({ label: `#${S(k)}`, text: s, hot: k === a || k === b ? Array.from({ length: s.length }, (_, x) => x) : [] })),
    'the two numbers being compared are lit',
  );
}

function parseNumbers(raw: string | undefined): Parsed<string[]> {
  const parts = (raw ?? '').split(/[\s,]+/).filter((p) => p.length > 0);
  if (parts.length < 2) return err('numbers', 'Enter at least 2 phone numbers, separated by commas or spaces.');
  if (parts.length > 8) return err('numbers', `${S(parts.length)} numbers is over the limit of 8.`);
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return err('numbers', `"${p}" is not made of digits 0–9 only.`);
    if (p.length > 6) return err('numbers', `"${p}" is longer than 6 digits.`);
  }
  if (new Set(parts).size !== parts.length) return err('numbers', 'A number is listed twice. Every number must be different here (the original does not say what a repeat means).');
  return { ok: true, input: parts };
}

export const phoneNumberPrefix = problem<In, boolean>({
  id: 'phone-number-prefix',
  title: 'Phone Number Prefix',
  source: restCredit(698, 'Phone Number Prefix', [
    page('TakeUForward practice page: "Phone Number Prefix"', 'https://takeuforward.org/practice/dsa/phone-number-prefix'),
    doocs(3491, 'Phone Number Prefix'),
    leetcode('phone-number-prefix', 3491, 'Phone Number Prefix'),
  ]),
  family: 'trie',
  catalogueIds: ['t0698'],
  fields: [
    { name: 'numbers', label: 'Phone numbers', hint: '2 to 8 different numbers, each 1 to 6 digits, separated by commas or spaces.' },
  ],
  limits: '2–8 different numbers of 1–6 digits each. (The original allows 50 numbers of up to 50 digits; this size keeps every step readable. Repeated numbers are refused because the original leaves their meaning open.)',
  parse(raw): Parsed<In> {
    const n = parseNumbers(raw['numbers']);
    if (!n.ok) return n;
    return { ok: true, input: { numbers: n.input } };
  },
  oracle({ numbers }) {
    return !numbers.some((a) => numbers.some((b) => a !== b && b.length >= a.length && b.slice(0, a.length) === a));
  },
  format: (o) => S(o),
  pic: (v, input) => triePic(input, v),
  brute: {
    name: 'Compare every ordered pair',
    idea: 'For every pair of different numbers (a, b), check whether b starts with a. One hit is enough to answer false; if no pair hits, the list is safe. With n numbers that is n(n - 1) checks.',
    watch: ['i', 'j'],
    pic: (v, input) => rowsPic(input.numbers, typeof v['i'] === 'number' ? v['i'] : null, typeof v['j'] === 'number' ? v['j'] : null),
    listing: `function solve({ numbers }) {
  for (let i = 0; i < numbers.length; i++) {
    for (let j = 0; j < numbers.length; j++) {
      if (i !== j && numbers[j].startsWith(numbers[i])) {
        return false;
      }
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Picks the number that might be a prefix, numbers[i].', 'Any number in the list could be the beginning of another one.', 'i runs over every index.', 'Sorting first lets a later version check fewer pairs.', 'The outer loop of an all-pairs check.'),
      N(3, 'Picks the number that might start with it, numbers[j].', 'Prefix is not symmetric: "12" starts "123" but not the other way round, so both orders are needed.', 'j runs over every index, including those before i.', 'Starting j at i + 1 would miss half the ordered pairs.', 'Checking an asymmetric relation over ordered pairs.'),
      N(4, 'Checks that j is a different number and starts with numbers[i].', 'A number trivially starts with itself, so that case must be skipped.', 'i !== j first; startsWith compares the first characters of numbers[j] with numbers[i].', 'Comparing slices by hand does the same in more code.', 'Testing one candidate pair.'),
      N(5, 'Answers false: a prefix pair exists.', 'One bad pair is enough; nothing else can change the answer.', 'Returns immediately, skipping the rest of the pairs.', 'Counting all bad pairs would answer a different question.', 'Early exit on the first counter-example.'),
      N(9, 'Answers true: no number starts another.', 'Every ordered pair has been checked without a hit.', 'Reached only when the loops finish.', 'A flag variable would do the same with an extra line.', 'The "no counter-example found" ending.'),
    ],
    complexity: { time: 'O(n²·m)', space: 'O(1)', reason: 'There are n(n - 1) ordered pairs, and each startsWith compares up to m digits; nothing beyond two indices is stored.' },
  },
  better: {
    name: 'Sort as text, compare neighbours',
    idea: 'Sort the numbers as text. If a is the start of b, every number sorted between them also starts with a, so the number right after a starts with a. Checking each neighbouring pair is therefore enough.',
    watch: ['sorted', 'i'],
    pic: (v, input) => {
      const list = Array.isArray(v['sorted']) ? (v['sorted'] as string[]) : input.numbers;
      const i = typeof v['i'] === 'number' ? v['i'] : null;
      return rowsPic(list, i, i === null ? null : i + 1);
    },
    listing: `function solve({ numbers }) {
  const sorted = numbers.slice().sort();
  for (let i = 0; i + 1 < sorted.length; i++) {
    if (sorted[i + 1].startsWith(sorted[i])) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Makes a copy of the numbers sorted as text.', 'In text order a prefix sits directly before the numbers that start with it.', 'slice copies; sort with no comparator compares strings character by character.', 'Sorting by numeric value would break this: 9 sorts before 10 by value, but "10" starts with "1", not "9".', 'Grouping strings that share a beginning.'),
      N(3, 'Walks over each pair of neighbours, sorted[i] and sorted[i + 1].', 'Only neighbours need checking after the text sort.', 'i stops one before the end so i + 1 is always valid.', 'Checking all pairs would undo the benefit of sorting.', 'Comparing adjacent items of a sorted list.'),
      N(4, 'Checks whether the next number starts with this one.', 'The shorter of a prefix pair always sorts first, so only this direction is needed.', 'startsWith compares the first characters.', 'Also checking the reverse direction would never find anything new.', 'A neighbour test after sorting.'),
      N(5, 'Answers false: a prefix pair exists.', 'One bad pair settles the question.', 'Returns at once.', 'Counting every bad pair is not asked for.', 'Early exit on the first counter-example.'),
      N(8, 'Answers true: no neighbours clash, so no pair clashes.', 'If any pair clashed, some neighbouring pair would clash too.', 'Reached only when the loop finishes.', 'A flag would do the same with more lines.', 'The "no counter-example found" ending.'),
    ],
    complexity: { time: 'O(n·m log n)', space: 'O(n)', reason: 'Sorting n strings takes O(n log n) comparisons of up to m digits each; the neighbour scan is O(n·m). The sorted copy takes O(n) references.' },
  },
  optimal: {
    name: 'Insert into a digit trie, watch for word ends',
    idea: 'Insert the numbers one by one into a trie of digits. If the walk passes a node where an earlier number ended, that earlier number is a prefix of this one. If the walk ends on a node that already has children, this number is a prefix of an earlier one.',
    watch: ['num', 'd', 'node', 'kids.length'],
    listing: `function solve({ numbers }) {
  const kids = [{}];
  const end = [false];
  let node = 0;
  for (const num of numbers) {
    node = 0;
    for (const d of num) {
      if (end[node]) {
        return false;
      }
      if (kids[node][d] === undefined) {
        kids[node][d] = kids.length;
        kids.push({});
        end.push(false);
      }
      node = kids[node][d];
    }
    if (Object.keys(kids[node]).length > 0) {
      return false;
    }
    end[node] = true;
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Creates the trie with only its root, node 0.', 'kids[x] maps a digit to the number of the child node below x.', 'An array of plain objects; a node is its index.', 'An array of ten slots per node also works, wasting room for unused digits.', 'A trie stored in flat arrays.'),
      N(3, 'Marks the root as not ending any number.', 'end[x] tells whether a whole number was spelled ending at node x.', 'A boolean array kept the same length as kids.', 'A Set of end nodes would also work.', 'A flag per trie node.'),
      N(4, 'Declares node, the current trie position.', 'One pointer walks down the trie for each number.', 'Starts at 0, the root.', 'Declaring it once keeps it visible on every step.', 'A cursor into a tree.'),
      N(5, 'Takes the next number to insert.', 'Each number is checked against all numbers inserted before it.', 'A for…of loop over the list.', 'Inserting all first and checking afterwards needs a second pass.', 'Checking while building.'),
      N(6, 'Goes back to the root for this number.', 'Every number is spelled from the root downward.', 'node is reset to 0.', 'Forgetting this would hang the number under the previous one.', 'Starting a fresh path in a trie.'),
      N(7, 'Takes the next digit of the number.', 'The trie has one level per digit position.', 'A for…of loop over the characters of num.', 'An index loop works the same.', 'Spelling a key into a trie.'),
      N(8, 'Checks whether an earlier number ended at this node.', 'Then that number is the beginning of this one, which still has digits left.', 'end[node] is true only where a whole earlier number stopped.', 'The root is never an end, so the first digit always passes.', 'Detecting a stored key on the path.'),
      N(9, 'Answers false: an earlier number is a prefix of this one.', 'One clash settles the question.', 'Returns at once.', 'Finishing the insert would be wasted work.', 'Early exit on a clash.'),
      N(11, 'Checks whether this node has no child for the digit yet.', 'Missing children are created; existing ones are shared with earlier numbers.', 'undefined means the digit is new below this node.', 'The in operator would read the same.', 'Insert-if-missing in a trie.'),
      N(12, 'Links the digit to a new node number.', 'The new node will sit at the next free index.', 'kids.length is the index the next push will use.', 'Pushing first and using length - 1 is equivalent.', 'Allocating a node by index.'),
      N(13, 'Creates the new node with no children.', 'Later digits hang below it.', 'Pushes an empty object onto kids.', 'A Map per node works too.', 'Growing a flat trie.'),
      N(14, 'Marks the new node as not ending a number, for now.', 'end must stay the same length as kids.', 'Pushes false onto end.', 'Only a number\'s last digit sets it to true.', 'Keeping parallel arrays in step.'),
      N(16, 'Steps down to the child for this digit.', 'The next digit is placed below this one.', 'Reads the child number from kids[node].', 'Nothing else moves the cursor.', 'Walking one level down a trie.'),
      N(18, 'Checks whether this number\'s last node already has children.', 'Children mean an earlier, longer number continues past here, so this number is its prefix.', 'Object.keys lists the digits below the node; more than zero means some.', 'Counting children in a separate array would avoid building the key list.', 'Detecting that a new key is a prefix of a stored one.'),
      N(19, 'Answers false: this number is a prefix of an earlier one.', 'One clash settles the question.', 'Returns at once.', 'Marking the end first would change nothing.', 'Early exit on a clash.'),
      N(21, 'Marks the last node as the end of a number.', 'Later numbers passing through here will detect the clash at line 8.', 'Sets end[node] to true.', 'Storing the number itself would allow reporting which pair clashed.', 'Ending an insertion.'),
      N(23, 'Answers true: every number went in without a clash.', 'Each pair was checked when its second member was inserted.', 'Reached only when the outer loop finishes.', 'A flag would do the same with more lines.', 'The "no clash found" ending.'),
    ],
    complexity: { time: 'O(n·m)', space: 'O(n·m)', reason: 'Each of the n numbers walks at most m digits, doing constant work per digit (the children check at the end is at most ten keys). The trie holds at most n·m nodes.' },
  },
  teaching: {
    statement: 'You are given a list of different phone numbers, written as strings of digits. Decide whether the list is safe: it is safe when no number is the beginning (prefix) of another number in the list. Return true for a safe list and false as soon as one number is the start of another.',
    inputFormat: 'numbers: a list of at least two different strings of digits 0–9.',
    outputFormat: 'true if no number in the list is a prefix of a different number, otherwise false.',
    intuition: 'Numbers that share a beginning share a path in a trie of digits. A clash shows up in one of two ways while inserting: the walk passes the end of an earlier number, or the walk ends where an earlier number carries on.',
    bruteForce: 'Check every ordered pair (a, b) with startsWith: O(n²·m) time. Sorting as text first lets you check only neighbours, O(n·m log n).',
    optimal: 'Insert each number into a digit trie, returning false when the walk passes a word end or finishes on a node with children: O(n·m) time and space.',
    edgeCases: ['Single-digit numbers: "4" clashes with every number that starts with 4.', 'The shorter number may come before or after the longer one in the list; both orders must be caught.', 'Numbers of equal length can never clash, because they are different.', 'Numbers sorted by value (9 before 10) are not in prefix order; sort them as text.'],
    mistakes: ['Checking only one direction of each pair (a starts b, but not b starts a).', 'In the trie version, checking only for passed word ends, which misses a short number inserted after a long one.', 'Sorting numerically instead of as text in the sorting version.'],
    hints: ['Is prefix a symmetric relation? Which pairs do you need to check?', 'After sorting as strings, where does a prefix sit relative to the numbers it starts?', 'When inserting into a trie, what two things can you notice that mean a clash?'],
    interview: 'Ask what a repeated number means (here repeats are refused). Show the pair check, then either the text sort (simple, O(n·m log n)) or the trie (O(n·m)); mention both clash cases in the trie explicitly.',
  },
  examples: [
    { name: 'Short number listed first', raw: { numbers: '317, 52, 3170, 8' }, why: '"317" is inserted before "3170", so the trie walk for 3170 passes the end of 317.' },
    { name: 'Long number listed first', raw: { numbers: '6041, 77, 60' }, why: '"60" ends on a node that "6041" already continues below, so the children check catches it.' },
    { name: 'A safe list', raw: { numbers: '12, 21, 3, 45, 130' }, why: '"12" and "130" share only the digit 1, and "3" starts nothing: the answer is true.' },
    { name: 'Two single digits', raw: { numbers: '9, 0' }, why: 'The smallest list: two one-digit numbers that differ cannot clash.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 8);
    const digits = rand() < 0.5 ? '01' : '0123';
    const set = new Set<string>();
    for (let k = 0; k < 40 && set.size < n; k++) {
      const list = [...set];
      const base = list[randInt(rand, 0, Math.max(0, list.length - 1))];
      if (base !== undefined && rand() < 0.25 && base.length < 6) set.add(base + randWord(rand, randInt(rand, 1, 6 - base.length), digits));
      else set.add(randWord(rand, randInt(rand, 1, 6), digits));
    }
    if (set.size < 2) set.add(set.has('5') ? '6' : '5');
    const out = [...set];
    for (let t = out.length - 1; t > 0; t--) {
      const u = randInt(rand, 0, t);
      const a = out[t] ?? '';
      out[t] = out[u] ?? '';
      out[u] = a;
    }
    return { numbers: out.join(', ') };
  },
});