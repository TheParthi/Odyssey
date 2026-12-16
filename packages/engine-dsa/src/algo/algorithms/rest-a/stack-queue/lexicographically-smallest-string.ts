import type { Parsed } from '../../../types.js';
import { randInt } from '../../../inputs.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, problem, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the smallest string, in dictionary order, that keeps exactly one copy of every letter of s in the order they occur',
  's',
  'A plain function is enough: the letters and a little bookkeeping are all the state there is.',
  'Deduplicating a sequence while keeping order, when the choice of which copy to keep matters.',
);

const MAX = 10;

export const lexicographicallySmallestString = problem<In, string>({
  id: 'lexicographically-smallest-string',
  title: 'Lexicographically Smallest String',
  source: restCredit(1043, 'Lexicographically Smallest String', [tufPage('lexicographically-smallest-string', 'Lexicographically Smallest String')]),
  family: 'stack-queue',
  catalogueIds: ['t1043'],
  fields: [{ name: 's', label: 'Text s', hint: `Lowercase letters a–z, 1 to ${String(MAX)} of them.` }],
  limits: `1–${String(MAX)} lowercase letters. (The original allows up to 100,000; ${String(MAX)} keeps every push and pop readable.)`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const letters = new Set(s).size;
    let best: string | null = null;
    for (let mask = 1; mask < 1 << s.length; mask++) {
      const pick = [...s].filter((_, k) => (mask & (1 << k)) !== 0).join('');
      if (pick.length !== letters || new Set(pick).size !== letters) continue;
      if (best === null || pick < best) best = pick;
    }
    return best ?? '';
  },
  format: (o) => o,
  pic(v, input) {
    const stack = Array.isArray(v['stack']) ? (v['stack'] as string[]) : [];
    const last = v['last'] !== null && typeof v['last'] === 'object' ? (v['last'] as Record<string, number>) : {};
    const at = typeof v['i'] === 'number' && v['i'] < input.s.length && Array.isArray(v['stack']) ? v['i'] : null;
    const output = [...input.s].map((ch, k) => (last[ch] === k ? 'last' : ''));
    return { kind: 'stack', tokens: [...input.s], at, stack, output };
  },
  brute: {
    name: 'Pick the smallest letter that still leaves room for the rest',
    idea: 'Build the answer one letter at a time. Try the letters still needed in alphabetical order; take the first one whose next copy leaves every other needed letter somewhere after it. Easy to trust, but every pick rescans the text for every candidate.',
    watch: ['need', 'start', 'out', 'c', 'at', 'rest'],
    pic(v, input) {
      const start = typeof v['start'] === 'number' ? v['start'] : 0;
      const at = typeof v['at'] === 'number' && v['at'] >= 0 ? [v['at']] : [];
      const off = Array.from({ length: Math.min(start, input.s.length) }, (_, k) => k);
      const out = typeof v['out'] === 'string' ? v['out'] : '';
      return textViz([
        { label: 's', text: input.s, hot: at, off },
        { label: 'answer', text: out, done: Array.from({ length: out.length }, (_, k) => k) },
      ]);
    },
    listing: `function solve({ s }) {
  let need = [...new Set(s)].sort();
  let start = 0;
  let out = '';
  while (need.length > 0) {
    for (const c of need) {
      const at = s.indexOf(c, start);
      const rest = s.slice(at);
      if (need.every((x) => rest.includes(x))) {
        out += c;
        need = need.filter((x) => x !== c);
        start = at + 1;
        break;
      }
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Lists the distinct letters still to place, in alphabetical order.', 'Each letter must appear exactly once, so these are the letters the answer is made of.', 'A Set drops the repeats, spreading it gives an array, sort puts it in a to z order.', 'Counting letters in a 26-slot array would also work but hides which ones are left.', 'Any greedy that tries candidates from smallest to largest.'),
      N(3, 'Starts reading s from position 0.', 'Letters before start have been passed over or used and can no longer be chosen.', 'start only ever moves right, just past the letter most recently taken.', 'Slicing s itself after every pick would copy the text each time.', 'Remembering how much of the input is already consumed.'),
      N(4, 'Starts the answer as an empty string.', 'The answer grows one chosen letter at a time, left to right.', 'Strings are added to with += below.', 'Collecting letters in an array and joining at the end is equivalent.', 'Building an output front to back in a greedy.'),
      N(5, 'Keeps picking while some letter is still missing from the answer.', 'Every pass places exactly one more letter, so the loop runs once per distinct letter.', 'need shrinks by one letter on every pass.', 'A for loop over the count of distinct letters says the same thing.', 'The outer loop of a pick-one-at-a-time greedy.'),
      N(6, 'Tries each still-needed letter c, smallest first.', 'The first letter that can safely go next is the smallest possible next letter.', 'need is kept sorted, so the order of trying is a, b, c and so on.', 'Trying every letter and keeping the best is the same with more work.', 'Greedy choice: test candidates in order of preference.'),
      N(7, 'Finds the next copy of c at or after start.', 'Taking the earliest copy keeps the most letters available afterwards.', 'indexOf with a starting position searches only the unread part of s.', 'Taking a later copy of c could only throw away more of the text.', 'Locating the earliest usable occurrence.'),
      N(8, 'Takes the text from that copy of c to the end, as rest.', 'Every letter placed later must come from this part of s.', 'slice copies from position at to the end.', 'Checking positions with lastIndexOf would avoid the copy; the copy is easier to read.', 'Looking at what remains after a tentative choice.'),
      N(9, 'Checks that every needed letter still appears in rest.', 'If some letter is missing, choosing c here would make the answer impossible to finish.', 'every runs the test for each needed letter and is false at the first one missing.', 'A count of remaining copies per letter answers the same in O(1) per letter.', 'Feasibility check before committing to a greedy choice.'),
      N(10, 'Appends c to the answer.', 'c is the smallest letter that can go next and still allow a complete answer.', 'String += makes a new, one longer string.', 'Pushing to an array and joining later avoids repeated string building.', 'Committing a greedy choice.'),
      N(11, 'Removes c from the letters still needed.', 'Each letter is used exactly once, so c is never tried again.', 'filter builds a new array without c; the order stays sorted.', 'A Set with delete would also work but loses the sorted order.', 'Marking a choice as used.'),
      N(12, 'Moves start to just after the copy of c that was used.', 'Later letters must come after c in s to keep the original order.', 'at + 1 is the first position not yet passed.', 'Keeping start where it was would allow letters out of order.', 'Advancing the read position after a pick.'),
      N(13, 'Stops trying candidates for this position.', 'The smallest feasible letter is chosen; larger ones are worse.', 'break leaves the for loop and the while loop starts the next pick.', 'A found flag plus a loop condition does the same in more lines.', 'Leaving a search at the first success.'),
      N(17, 'Returns the finished answer.', 'Every distinct letter has been placed once, in the best order.', 'out now holds as many letters as s has distinct letters.', 'Returning an array of letters would need a join by the caller.', 'The end of a greedy construction.'),
    ],
    complexity: { time: 'O(n·k²)', space: 'O(n)', reason: 'There are k picks (k distinct letters, at most 26); each tries up to k candidates and each try scans and copies up to n characters.' },
  },
  optimal: {
    name: 'Monotonic stack with last positions',
    idea: 'Walk through s once, keeping the answer so far on a stack. Before pushing a new letter, pop any larger letter on top that occurs again later: it can be taken from a later copy, so dropping it now makes the string smaller. Letters already on the stack are skipped.',
    watch: ['last', 'i', 'c', 'stack', 'seen'],
    listing: `function solve({ s }) {
  const last = {};
  for (let i = 0; i < s.length; i++) {
    last[s[i]] = i;
  }
  const stack = [];
  const seen = new Set();
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (seen.has(c)) {
      continue;
    }
    while (stack.length > 0 && stack[stack.length - 1] > c && last[stack[stack.length - 1]] > i) {
      seen.delete(stack.pop());
    }
    stack.push(c);
    seen.add(c);
  }
  return stack.join('');
}`,
    notes: [
      header,
      N(2, 'Creates last, the position of each letter\'s final copy.', 'A letter may only be dropped if another copy of it comes later; last answers that at once.', 'A plain object keyed by letter, filled in the next loop.', 'A 26-slot array indexed by char code is the same with less hashing.', 'Precomputing "does this occur again?" for a one-pass scan.'),
      N(3, 'Walks over every position of s once.', 'Each letter\'s last position is needed before the main scan starts.', 'i runs from 0 to the end; later copies overwrite earlier ones.', 'lastIndexOf for each letter would rescan s many times.', 'A preprocessing pass before the real scan.'),
      N(4, 'Records i as the latest position of the letter s[i].', 'After the loop, the stored value is the last copy\'s position.', 'Each assignment overwrites any earlier position of the same letter.', 'Storing every position in a list is more than this problem needs.', 'Building a last-occurrence table.'),
      N(6, 'Creates the stack that holds the answer so far, bottom first.', 'The answer is built left to right, and fixing it means removing from the right end.', 'An array used with push and pop only.', 'A string would need slicing to remove its last letter.', 'Monotonic stack problems: next greater, remove digits, smallest subsequence.'),
      N(7, 'Creates seen, the set of letters currently on the stack.', 'A letter already on the stack is placed; another copy must not be added.', 'Set has and delete are O(1).', 'Searching the stack with includes would cost O(26) per letter.', 'Membership tracking beside a stack.'),
      N(8, 'Scans the letters of s from left to right.', 'Each letter is considered once, in its original order.', 'i is the position of the current letter.', 'Iterating with for...of would lose the position needed for last.', 'The single pass of a monotonic stack.'),
      N(9, 'Reads the current letter c.', 'c is the letter about to be placed or skipped.', 'Plain indexing into the string.', 'Using s[i] everywhere would repeat it in each test.', 'Naming the current element of a scan.'),
      N(10, 'Checks whether c is already on the stack.', 'The stack already holds the best place for c; a second copy is not allowed.', 'A Set lookup by letter.', 'Without this check the answer could contain c twice.', 'Skipping duplicates in a dedup-with-order problem.'),
      N(11, 'Skips this copy of c.', 'c is already placed earlier in the answer, and that earlier place is never worse.', 'continue jumps to the next position of the scan.', 'Wrapping the rest of the loop in an else is the same.', 'Ignoring an element that changes nothing.'),
      N(13, 'Pops while the top letter is larger than c and occurs again later.', 'Putting c before that letter gives a smaller string, and the letter can still be taken later.', 'Three tests: the stack is not empty, the top is bigger than c, and last of the top lies after i.', 'Popping without the last check could lose a letter for good.', 'The pop rule of a monotonic stack with a "can come back" condition.'),
      N(14, 'Pops the top letter and marks it as no longer placed.', 'It will be added again from a later copy, so seen must forget it.', 'pop returns the letter, which delete removes from the set.', 'Two lines, pop then delete, would say the same.', 'Undoing a placement in a greedy stack.'),
      N(16, 'Pushes c onto the stack.', 'Nothing larger that could come later is left above where c goes.', 'push adds c at the top (the right end of the answer).', 'Inserting into the middle would break the left-to-right order.', 'Adding the current element after the pops.'),
      N(17, 'Marks c as placed.', 'Later copies of c must now be skipped.', 'add puts c in the set.', 'Keeping a boolean per letter is the array version.', 'Keeping a membership set in step with a stack.'),
      N(19, 'Joins the stack into the answer string.', 'Bottom to top, the stack is the smallest arrangement found.', 'join with an empty separator glues the letters together.', 'Popping into a reversed string is longer and slower.', 'Turning a stack of characters back into text.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each letter is pushed and popped at most once per copy, so the work is linear; the stack, set and table hold at most 26 letters each.' },
  },
  teaching: {
    statement: 'You are given a string of lowercase letters. Delete letters so that every letter that appears in it is left exactly once, without changing the order of the letters you keep. Among all ways to do this, return the one that comes first in dictionary order.',
    inputFormat: 's: lowercase letters a–z.',
    outputFormat: 'One string: each distinct letter of s once, smallest possible in dictionary order.',
    intuition: 'Build the answer left to right. When a smaller letter arrives and the letter before it in the answer will appear again later, it is always better to drop that letter now and take it later. A stack handles "the letter before it" and the last-position table handles "will appear again".',
    bruteForce: 'Choose letters one by one: try the needed letters from a to z and take the first one whose next copy still has every other needed letter after it. O(n·k²) for k distinct letters.',
    optimal: 'One left-to-right pass with a stack, a set of placed letters and each letter\'s last position: pop larger letters that come again, skip letters already placed. O(n) time, O(26) extra memory.',
    edgeCases: ['A single letter → it is the answer.', 'Every letter appears once → nothing can be removed and the answer is s itself.', 'Many copies of a few letters, such as "ababab" → "ab".', 'With 100,000 letters, the rescanning greedy is too slow; the single pass is needed.'],
    mistakes: ['Popping a larger letter that never appears again, which loses it.', 'Forgetting to skip letters that are already on the stack, giving duplicates.', 'Forgetting to remove a popped letter from the "placed" set, so its later copy is wrongly skipped.'],
    hints: ['If a bigger letter sits just before a smaller one in your answer, and the bigger letter appears again later, what should you do?', 'How can you tell in O(1) whether a letter appears again after position i?'],
    interview: 'State the two rules: keep one copy of each letter, keep the order. Start with the greedy "smallest feasible next letter", then show the stack version and argue each letter is pushed and popped at most once per copy.',
  },
  examples: [
    { name: 'A larger letter gives way', raw: { s: 'dbad' }, why: 'd is popped when b arrives because another d comes later, giving "bad".' },
    { name: 'Smallest letter cannot go first', raw: { s: 'bcab' }, why: 'a is the smallest letter but c appears only before it, so the answer must start "bc": "bca". Also shows a skipped repeat.' },
    { name: 'One letter', raw: { s: 'z' }, why: 'The smallest input: the single letter is the answer.' },
    { name: 'Only repeats', raw: { s: 'ababab' }, why: 'Two letters copied many times; the answer keeps one of each: "ab".' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    return { s: randWord(rand, n, rand() < 0.5 ? 'abc' : 'abcdef') };
  },
});
