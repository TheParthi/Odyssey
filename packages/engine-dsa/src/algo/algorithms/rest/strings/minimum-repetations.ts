import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly a: string;
  readonly b: string;
}

const MAX_A = 6;
const MAX_B = 10;

const header = solveNote(
  'returns the fewest copies of a, written one after another, that contain b, or -1 if no number of copies does',
  'a and b',
  'A plain function fits: two strings go in and one count comes out.',
  'Tiling questions: how many repeats of a pattern before a wanted piece shows up in it.',
);

function letters(raw: string | undefined, field: string, max: number): Parsed<string> {
  const v = (raw ?? '').trim();
  if (v.length === 0) return err(field, `Enter ${field}: at least one lowercase letter.`);
  if (v.length > max) return err(field, `${S(v.length)} characters is over the limit of ${S(max)} for ${field}.`);
  if (!/^[a-z]+$/.test(v)) return err(field, `${field} may only hold lowercase letters a–z.`);
  return { ok: true, input: v };
}

/** Brute force: the repeated text, with the window being compared against b lit. */
function searchPic(v: Vars, input: In): Viz {
  const rep = typeof v['rep'] === 'string' ? v['rep'] : '';
  const hot: number[] = [];
  const done: number[] = [];
  if (typeof v['p'] === 'number') {
    const k = typeof v['k'] === 'number' ? v['k'] : 0;
    for (let x = 0; x < k && v['p'] + x < rep.length; x++) done.push(v['p'] + x);
    if (v['p'] + k < rep.length) hot.push(v['p'] + k);
  }
  return textViz(
    [
      { label: 'copies', text: rep, hot, done },
      { label: 'b', text: input.b },
    ],
    'matched so far (done) and the character being compared (lit)',
  );
}

/** Optimal: the q-copy text and b under it. */
function countPic(v: Vars, input: In): Viz {
  const rep = typeof v['rep'] === 'string' ? v['rep'] : '';
  const at = rep.indexOf(input.b);
  const hot = at < 0 ? [] : Array.from({ length: input.b.length }, (_, x) => at + x);
  return textViz(
    [
      { label: 'copies', text: rep, hot },
      { label: 'b', text: input.b },
    ],
    'where b sits inside the copies, once it fits',
  );
}

export const minimumRepetations = problem<In, number>({
  id: 'minimum-repetations',
  title: 'Minimum Repetations',
  source: restCredit(364, 'Minimum Repetations', [tufPage('minimum-repetations', 'Minimum Repetations')]),
  family: 'string',
  catalogueIds: ['t0364'],
  fields: [
    { name: 'a', label: 'Block a', hint: `Lowercase letters a–z, 1 to ${S(MAX_A)} of them. This is the piece that gets repeated.` },
    { name: 'b', label: 'Target b', hint: `Lowercase letters a–z, 1 to ${S(MAX_B)} of them. It must appear inside the repeats.` },
  ],
  limits: `a has 1–${S(MAX_A)} letters and b has 1–${S(MAX_B)}. (The original allows 100,000 characters each; these sizes keep every comparison readable.)`,
  parse(raw): Parsed<In> {
    const a = letters(raw['a'], 'a', MAX_A);
    if (!a.ok) return a;
    const b = letters(raw['b'], 'b', MAX_B);
    if (!b.ok) return b;
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  oracle({ a, b }) {
    for (let c = 1; c * a.length <= b.length + 2 * a.length; c++) {
      if (a.repeat(c).indexOf(b) !== -1) return c;
    }
    return -1;
  },
  format: (o) => S(o),
  pic: countPic,
  brute: {
    name: 'Add a copy, search by hand, repeat',
    idea: 'Keep gluing another copy of a onto the text and, after each copy, try every starting position and compare b letter by letter. Stop once the text is longer than b plus two copies of a, because by then any match would already have been found.',
    watch: ['rep', 'count', 'p', 'k'],
    pic: searchPic,
    listing: `function solve({ a, b }) {
  let rep = '';
  let count = 0;
  while (rep.length < b.length + 2 * a.length) {
    rep += a;
    count++;
    for (let p = 0; p + b.length <= rep.length; p++) {
      let k = 0;
      while (k < b.length && rep[p + k] === b[k]) {
        k++;
      }
      if (k === b.length) {
        return count;
      }
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Starts the repeated text rep as empty.', 'Copies of a are glued on one at a time and the text is searched after each.', 'An empty string literal that grows with +=.', 'Building a.repeat(count) fresh every round gives the same text with more copying.', 'Growing a candidate until it is big enough.'),
      N(3, 'Starts the copy counter at zero.', 'The answer is the number of copies used when b is first found.', 'count goes up by one with every copy added.', 'rep.length / a.length gives the same number, but a counter reads more plainly.', 'Counting rounds of a growing search.'),
      N(4, 'Keeps adding copies while the text is shorter than b plus two copies of a.', 'A match of b must start inside the first copy, so it fits in fewer than b.length + a.length letters; past that, more copies never help.', 'The bound is generous by one copy so the last useful round is always tried.', 'Looping forever until found would never stop when b can never appear.', 'Bounding a search that could otherwise run forever.'),
      N(5, 'Glues one more copy of a onto the text.', 'Each round tests one more repeat.', 'String += makes rep longer by a.length letters.', 'An array of copies joined later would avoid string growth but reads worse.', 'Extending a candidate step by step.'),
      N(6, 'Adds one to the number of copies used.', 'The count must match the text that is about to be searched.', 'The ++ operator.', 'Computing it at the end from rep.length works too.', 'Keeping a counter in step with the data it describes.'),
      N(7, 'Tries every place p where b could start inside the text.', 'b may begin at any position that leaves room for all of it.', 'p + b.length <= rep.length stops before b would run off the end.', 'Starting only inside the first copy would be faster; trying all is the plain search.', 'The outer loop of a naive substring search.'),
      N(8, 'Starts the matched-letter counter k at zero for this start.', 'Every start position is compared from the first letter of b.', 'k counts how many letters of b have matched so far.', 'Comparing a slice of rep with b in one line hides the letter-by-letter work.', 'Resetting a match length for a fresh comparison.'),
      N(9, 'Keeps comparing while letters of b still match the text.', 'The comparison stops at the first mismatch or when all of b has matched.', 'k < b.length is checked first, so b[k] is always a real letter.', 'A for loop with a break on mismatch does the same.', 'The inner loop of a naive substring search.'),
      N(10, 'Moves on to the next letter of b.', 'The letter at k matched, so the match is one letter longer.', 'k grows by one, moving to b[k + 1].', 'Nothing simpler moves the comparison forward.', 'Advancing through a pattern while it matches.'),
      N(12, 'Checks whether every letter of b matched.', 'A full match means b appears in the text starting at p.', 'k reached b.length only if no letter mismatched.', 'Checking a separate "found" flag would mean the same.', 'Deciding whether a pattern comparison succeeded.'),
      N(13, 'Returns the number of copies used.', 'Earlier rounds found no match, so this is the fewest copies.', 'Leaves both loops at once.', 'Recording the answer and breaking twice would be longer.', 'Returning the first success of an increasing search.'),
      N(17, 'Returns -1: no number of copies contains b.', 'The text grew past the useful length without a match, so more copies would not help.', 'Reached only when the outer loop ends on its length bound.', 'Returning 0 would wrongly suggest b is empty.', 'Reporting failure after an exhausted search.'),
    ],
    complexity: { time: 'O((n/m + 2) · (n + m) · n)', space: 'O(n + m)', reason: 'There are about n/m + 2 rounds; each tries up to n + 2m start positions and compares up to n letters at each. The text itself holds about n + 2m letters.' },
  },
  optimal: {
    name: 'Only two counts can work',
    idea: 'b needs at least q = ceil(|b| / |a|) copies just to be long enough. A match starts somewhere inside the first copy, so q + 1 copies always give it enough room. Check q, then q + 1; if neither contains b, nothing will.',
    watch: ['q', 'rep'],
    listing: `function solve({ a, b }) {
  const q = Math.ceil(b.length / a.length);
  const rep = a.repeat(q);
  if (rep.includes(b)) {
    return q;
  }
  if ((rep + a).includes(b)) {
    return q + 1;
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Works out q, the fewest copies long enough to hold b.', 'Fewer than q copies are shorter than b, so they cannot contain it.', 'Math.ceil rounds the division up, so a partial copy counts as a whole one.', 'A loop adding copies until long enough gives the same q more slowly.', 'Finding a lower bound before checking candidates.'),
      N(3, 'Builds the text of q copies of a.', 'It is the first candidate that is long enough.', 'String.prototype.repeat glues q copies together.', 'Appending in a loop builds the same text one copy at a time.', 'Building the smallest candidate to test.'),
      N(4, 'Checks whether b appears inside the q copies.', 'If it does, q is the answer, because fewer copies are too short.', 'includes searches for b anywhere in rep.', 'indexOf(b) !== -1 says the same.', 'Testing the smallest possible answer first.'),
      N(5, 'Returns q as the answer.', 'b fits in the shortest possible text, so no smaller count exists.', 'Ends the function with the lower bound itself.', 'Continuing to q + 1 would give a larger, wrong count.', 'Returning as soon as the best answer is confirmed.'),
      N(7, 'Checks whether b appears inside q + 1 copies.', 'A match may start late in the first copy and spill into one extra copy.', 'rep + a adds exactly one more copy.', 'Rebuilding a.repeat(q + 1) does the same with more copying.', 'Testing the only other count that can work.'),
      N(8, 'Returns q + 1 as the answer.', 'b needs that one extra copy to fit across the boundary.', 'Adds one to the lower bound.', 'There is no reason to try q + 2: any start beyond the first copy repeats a start inside it.', 'Returning the last candidate that can succeed.'),
      N(10, 'Returns -1: b never appears.', 'If q + 1 copies do not contain b, every start inside a copy has been tried, so more copies cannot help.', 'Reached only when both checks fail.', 'Searching more copies would only repeat the same start positions.', 'Reporting failure once all candidates are ruled out.'),
    ],
    complexity: { time: 'O(n · (n + m))', space: 'O(n + m)', reason: 'Two substring searches over a text of about n + m letters; the built-in search may compare up to n letters per start. A linear search such as KMP brings it to O(n + m). The text takes O(n + m) memory.' },
  },
  teaching: {
    statement: 'You have a block of letters a and a target b. Write a again and again, end to end. What is the fewest number of copies after which b appears as a contiguous piece of the text? If b can never appear, no matter how many copies you write, return -1.',
    inputFormat: 'a: a string of lowercase letters (the block). b: a string of lowercase letters (the target).',
    outputFormat: 'One whole number: the fewest copies of a that contain b, or -1 when no count works.',
    intuition: 'Any appearance of b must start somewhere inside a copy, and because the copies are identical, we may assume it starts inside the first one. So b ends by position |a| - 1 + |b|. That means q = ceil(|b|/|a|) copies are needed, and q + 1 are always enough if anything is.',
    bruteForce: 'Add copies one by one and search the text by hand after each, stopping at about |b| + 2|a| letters: roughly cubic in the sizes.',
    optimal: 'Compute q = ceil(|b|/|a|), then test q copies and q + 1 copies: two substring searches, O(n·(n + m)) with the built-in search, O(n + m) with KMP.',
    edgeCases: ['a and b of length 1 → 1 when they are the same letter, otherwise -1.', 'b shorter than a and found inside a → the answer is 1.', 'b uses a letter that a never has → -1.', 'b crosses a copy boundary → q + 1 copies are needed.', 'With 100,000 letters each, the copy-by-copy search is far too slow.'],
    mistakes: ['Stopping at q copies and missing the case where b needs one extra copy.', 'Searching forever because there is no upper bound on the copies.', 'Returning 0 instead of -1 when b never appears.'],
    hints: ['How many copies are needed just for the text to be as long as b?', 'If b appears at all, can you assume it starts inside the first copy?'],
    interview: 'Ask what to return when it is impossible. Argue the q / q + 1 bound out loud, since it is the whole trick; then mention that a KMP or rolling-hash search makes each check linear.',
  },
  examples: [
    { name: 'Fits in the shortest text', raw: { a: 'rose', b: 'osero' }, why: 'q = 2 and "roserose" already holds "osero" starting at index 1, so the answer is 2.' },
    { name: 'Needs one extra copy', raw: { a: 'xyz', b: 'zxyzx' }, why: 'q = 2 gives "xyzxyz", which is too tight; three copies "xyzxyzxyz" hold it: 3.' },
    { name: 'Never appears', raw: { a: 'abc', b: 'acb' }, why: 'The copies always read a, b, c in that order, so "acb" never shows up: -1.' },
    { name: 'Target inside one copy', raw: { a: 'planet', b: 'net' }, why: 'b is shorter than a and sits inside it, so one copy is enough.' },
    { name: 'One letter each', raw: { a: 'z', b: 'z' }, why: 'The smallest input: one copy is the target itself.' },
  ],
  generate(rand) {
    const alpha = rand() < 0.6 ? 'ab' : 'abcd';
    const pick = (): string => alpha[randInt(rand, 0, alpha.length - 1)] ?? 'a';
    const la = randInt(rand, 1, MAX_A);
    let a = '';
    for (let k = 0; k < la; k++) a += pick();
    const lb = randInt(rand, 1, MAX_B);
    let b = '';
    if (rand() < 0.6) {
      const text = a.repeat(Math.ceil((lb + la) / la) + 1);
      const at = randInt(rand, 0, la - 1);
      b = text.slice(at, at + lb);
    } else {
      for (let k = 0; k < lb; k++) b += pick();
    }
    return { a, b };
  },
});
