import type { Parsed } from '../../../types.js';
import { textViz, type TextRow } from '../../basics/kit.js';
import { N, S, doocs, err, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';
import { word as wordField } from '../../../inputs.js';

interface In {
  readonly word: string;
  readonly numFriends: number;
}

const header = solveNote(
  'returns the largest string, in dictionary order, among all pieces of all ways to cut word into numFriends non-empty parts',
  'word and numFriends',
  'A plain function is enough; the work is string comparisons and index moves.',
  'Finding the "biggest" piece of text under a length cap, e.g. the strongest suffix of a log line.',
);

const strNote = (line: number, what: string): ReturnType<typeof N> =>
  N(line, what, 'With one friend the only split is the whole word, so the whole word is the answer.', 'An early return before any other work.', 'The general rule would cap the length at n and pick the largest suffix, which is wrong when the word itself is larger.', 'Peeling off a special case that breaks the general formula.');

const span = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k);

export const findTheLexicographicallyLargestStringFromTheBoxIi = problem<In, string>({
  id: 'find-the-lexicographically-largest-string-from-the-box-ii',
  title: 'Find the Lexicographically Largest String From the Box II',
  source: restCredit(956, 'Find the Lexicographically Largest String From the Box II', [
    page('TakeUForward practice page: "Find the Lexicographically Largest String From the Box II"', 'https://takeuforward.org/practice/dsa/find-the-lexicographically-largest-string-from-the-box-ii'),
    doocs(3406, 'Find the Lexicographically Largest String From the Box II'),
    leetcode('find-the-lexicographically-largest-string-from-the-box-ii', 3406, 'Find the Lexicographically Largest String From the Box II'),
  ]),
  family: 'string',
  catalogueIds: ['t0956'],
  fields: [
    { name: 'word', label: 'Word', hint: '1 to 8 lowercase letters a–z.' },
    { name: 'numFriends', label: 'Friends', hint: 'A whole number from 1 to the length of the word: how many pieces each split makes.' },
  ],
  limits: 'word: 1 to 8 lowercase letters (the original allows 200 000); numFriends from 1 to the word\'s length.',
  parse(raw): Parsed<In> {
    const w = wordField(raw['word'], 'word', { min: 1, max: 8, alphabet: /^[a-z]+$/, describe: 'lowercase letters a–z' });
    if (!w.ok) return w;
    const f = intValue(raw['numFriends'], 'numFriends', 1, 8);
    if (!f.ok) return f;
    if (f.input > w.input.length) return err('numFriends', `numFriends must be at most the word's length, ${S(w.input.length)}.`);
    return { ok: true, input: { word: w.input, numFriends: f.input } };
  },
  oracle({ word, numFriends }) {
    const n = word.length;
    const pieces: string[] = [];
    for (let mask = 0; mask < 1 << (n - 1); mask++) {
      const cuts = [0, ...span(1, n).filter((c) => ((mask >> (c - 1)) & 1) === 1), n];
      if (cuts.length - 1 !== numFriends) continue;
      for (let p = 0; p + 1 < cuts.length; p++) pieces.push(word.slice(cuts[p], cuts[p + 1]));
    }
    return pieces.reduce((a, b) => (b > a ? b : a), '');
  },
  format: (o) => o,
  pic(v, input) {
    const rows: TextRow[] = [];
    if (typeof v['start'] === 'number') {
      const start = v['start'];
      const end = typeof v['end'] === 'number' ? v['end'] : input.word.length;
      rows.push({ label: 'word', text: input.word, hot: span(start, Math.min(end, input.word.length)), done: span(0, start) });
    } else if (typeof v['i'] === 'number') {
      const i = v['i'];
      const len = typeof v['len'] === 'number' ? v['len'] : 1;
      rows.push({ label: 'word', text: input.word, hot: span(i, Math.min(i + len, input.word.length)) });
    } else {
      rows.push({ label: 'word', text: input.word });
    }
    rows.push({ label: 'best', text: typeof v['best'] === 'string' ? v['best'] : '' });
    return textViz(rows, 'pieces being compared');
  },
  brute: {
    name: 'Cut every possible way',
    idea: 'Do exactly what the story says: generate every way to cut the word into numFriends non-empty pieces, and compare every piece with the best so far. The number of splits grows like a binomial coefficient, so this only works for short words.',
    watch: ['n', 'best', 'start', 'left', 'last', 'end', 'piece'],
    listing: `function solve({ word, numFriends }) {
  const n = word.length;
  let best = '';
  function cut(start, left) {
    if (left === 1) {
      const last = word.slice(start);
      if (last > best) {
        best = last;
      }
      return;
    }
    for (let end = start + 1; end <= n - left + 1; end++) {
      const piece = word.slice(start, end);
      if (piece > best) {
        best = piece;
      }
      cut(end, left - 1);
    }
  }
  cut(0, numFriends);
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the word length n.', 'It bounds where each cut may go.', 'word.length, read once.', 'Repeating word.length is possible but noisier.', 'Naming a size used in loop bounds.'),
      N(3, 'Starts best as the empty string.', 'Every real piece is larger than the empty string, so the first piece replaces it.', 'An empty string sorts before any non-empty one.', 'Starting with the first letter would need a special case.', 'A running maximum over strings.'),
      N(4, 'Declares cut(start, left): split word[start..] into left pieces.', 'Recursion matches choosing one cut after another.', 'start is where the next piece begins; left is how many pieces remain.', 'Enumerating cut positions as bitmasks also works.', 'Generating compositions of a length.'),
      N(5, 'Checks whether only one piece remains.', 'The last piece has no choice: it is the rest of the word.', 'left === 1 ends this split.', 'Letting the loop handle it would allow a last piece that stops early.', 'The base case of a split generator.'),
      N(6, 'Takes the rest of the word as the last piece.', 'It goes into the box like every other piece.', 'word.slice(start) runs to the end.', 'Passing end = n through the loop would do the same less clearly.', 'Closing off a partition.'),
      N(7, 'Checks whether the last piece beats the best.', 'Only the largest piece matters.', 'JavaScript compares strings in dictionary order with >.', 'localeCompare would also work but can use locale rules.', 'Comparing strings lexicographically.'),
      N(8, 'Records the last piece as the new best.', 'It is the largest piece seen so far.', 'A plain assignment.', 'Collecting all pieces and sorting at the end uses more memory.', 'Updating a running maximum.'),
      N(10, 'Returns from this finished split.', 'Every piece of this split has been compared.', 'An empty return.', 'Falling through would run the loop with an impossible range anyway.', 'Ending a recursive branch.'),
      N(12, 'Tries every end for the current piece.', 'Each end gives a different split.', 'end stops at n - left + 1 so the remaining left - 1 pieces get at least one letter each.', 'Letting end run to n and rejecting impossible splits later wastes steps.', 'Choosing the next cut position.'),
      N(13, 'Cuts out the current piece word[start..end).', 'This piece goes into the box.', 'word.slice(start, end) excludes end.', 'Building the piece letter by letter is slower to read.', 'Extracting a substring.'),
      N(14, 'Checks whether this piece beats the best.', 'Only the largest piece is reported.', 'Dictionary comparison with >.', 'A comparison by length first would answer a different question.', 'Comparing strings lexicographically.'),
      N(15, 'Records this piece as the new best.', 'It is larger than anything seen.', 'A plain assignment.', 'Keeping a list of ties would not change the answer.', 'Updating a running maximum.'),
      N(17, 'Splits the rest after this piece into left - 1 pieces.', 'Every way to finish the split must be explored.', 'A recursive call starting at end.', 'Memoising by (start, left) would repeat pieces anyway, so it saves little here.', 'Depth-first enumeration of splits.'),
      N(20, 'Starts splitting at position 0 into numFriends pieces.', 'The whole word must be split.', 'One call explores every split.', 'Iterating over bitmasks of cut positions is an alternative.', 'Launching a recursive enumeration.'),
      N(21, 'Returns the largest piece found.', 'Every piece of every split has been compared.', 'best already holds the largest piece seen.', 'Returning all ties would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(C(n - 1, f - 1) · n²)', space: 'O(n)', reason: 'There are C(n - 1, f - 1) ways to choose f - 1 cuts; each split creates and compares up to n letters per piece, and the recursion is at most f deep.' },
  },
  better: {
    name: 'Longest allowed piece from every start',
    idea: 'With numFriends ≥ 2 a piece can be at most n - numFriends + 1 long, and from any start the longest allowed piece beats its own prefixes. So compare only word.slice(i, i + len) for each start i.',
    watch: ['len', 'best', 'i', 'cand'],
    listing: `function solve({ word, numFriends }) {
  if (numFriends === 1) {
    return word;
  }
  const len = word.length - numFriends + 1;
  let best = '';
  for (let i = 0; i < word.length; i++) {
    const cand = word.slice(i, i + len);
    if (cand > best) {
      best = cand;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Checks for a single friend.', 'With one friend the only split is the whole word.', 'A direct comparison with 1.', 'Without it, len would equal n and the loop would still work, but the special case makes the rule visible.', 'Peeling off a special case first.'),
      strNote(3, 'Returns the whole word for one friend.'),
      N(5, 'Works out the longest piece any split allows.', 'The other numFriends - 1 pieces need at least one letter each.', 'n - (numFriends - 1) letters are left for one piece.', 'Trying every length up to n would include impossible pieces.', 'Bounding a piece length by the other pieces\' minimum.'),
      N(6, 'Starts best as the empty string.', 'Any piece beats it.', 'The empty string sorts first.', 'Starting with word[0] needs no special case either, but this is simpler.', 'A running maximum over strings.'),
      N(7, 'Tries every start i.', 'The best piece starts somewhere; every start can be reached by some split.', 'i runs from 0 to n - 1.', 'Skipping starts whose letter is not the largest letter is a valid speed-up.', 'Scanning candidate starts.'),
      N(8, 'Takes the longest allowed piece from i.', 'A string is smaller than any longer string it is a prefix of, so the longest piece from i wins.', 'slice stops at the word end if i + len passes it.', 'Comparing every length from i would repeat work for nothing.', 'Capping a substring length.'),
      N(9, 'Checks whether this candidate beats the best.', 'Only the largest one is reported.', 'Dictionary comparison with >.', 'Comparing letter by letter by hand gives the same result.', 'Comparing strings lexicographically.'),
      N(10, 'Records the candidate as the new best.', 'It is the largest so far.', 'A plain assignment.', 'Storing the start index instead would avoid copying strings.', 'Updating a running maximum.'),
      N(13, 'Returns the best candidate.', 'Every start has been compared.', 'best holds the answer.', 'Returning the index would answer a different question.', 'The end of a scan.'),
    ],
    complexity: { time: 'O(n · L)', space: 'O(L)', reason: 'n candidates of length up to L = n - numFriends + 1 are built and compared; one candidate and the best are held at a time.' },
  },
  optimal: {
    name: 'Largest suffix by two pointers, then cap',
    idea: 'The answer is the largest suffix of word cut to length n - numFriends + 1. Find the largest suffix in O(n) with two candidate starts i and j and a matched length k: on a mismatch the losing start, and everything up to its mismatch, can be skipped.',
    watch: ['n', 'i', 'j', 'k'],
    listing: `function solve({ word, numFriends }) {
  if (numFriends === 1) {
    return word;
  }
  const n = word.length;
  let i = 0;
  let j = 1;
  let k = 0;
  while (j + k < n) {
    if (word[i + k] === word[j + k]) {
      k++;
    } else if (word[i + k] < word[j + k]) {
      i = i + k + 1;
      k = 0;
      if (i >= j) {
        j = i + 1;
      }
    } else {
      j = j + k + 1;
      k = 0;
    }
  }
  return word.slice(i, i + n - numFriends + 1);
}`,
    notes: [
      header,
      N(2, 'Checks for a single friend.', 'With one friend the box holds only the whole word.', 'A direct comparison with 1.', 'The general rule below would return the largest suffix, which can be smaller than the word.', 'Peeling off a special case first.'),
      strNote(3, 'Returns the whole word for one friend.'),
      N(5, 'Stores the word length n.', 'It bounds the comparisons and the final cap.', 'word.length, read once.', 'Repeating word.length is possible but noisier.', 'Naming a size used in several places.'),
      N(6, 'Puts candidate i at start 0.', 'i is the best suffix start known so far.', 'The scan begins at the left end.', 'Any start works, but 0 makes the invariant simple.', 'Two-candidate maximum-suffix search.'),
      N(7, 'Puts challenger j at start 1.', 'j is the next start to compare against i.', 'j is always greater than i.', 'Starting j at 0 would compare i with itself.', 'Two-candidate maximum-suffix search.'),
      N(8, 'Sets the matched length k to 0.', 'k counts how many letters of the two suffixes agree so far.', 'Comparisons are at i + k and j + k.', 'Comparing whole suffixes each time would be O(n²).', 'Extending a match letter by letter.'),
      N(9, 'Keeps going while the challenger still has a letter to compare.', 'Once j + k reaches n, the challenger\'s suffix is a prefix of i\'s and loses.', 'Each pass grows k or moves i or j forward.', 'Looping on j < n alone would read past the end.', 'Bounding a two-pointer scan.'),
      N(10, 'Checks whether the two suffixes agree at offset k.', 'Equal letters do not decide anything yet.', 'Compares word[i + k] with word[j + k].', 'Comparing slices would hide the cost.', 'Matching two suffixes in step.'),
      N(11, 'Extends the match by one letter.', 'The next letter may break the tie.', 'k grows by one; i and j stay put.', 'Restarting k would lose the work already done.', 'Growing a match length.'),
      N(12, 'Branch: the challenger\'s letter is larger, so i loses.', 'Every start from i to i + k is beaten by the matching start after j.', 'word[i + k] < word[j + k].', 'Moving i just one step would make the scan quadratic.', 'Skipping a losing block in a suffix search.'),
      N(13, 'Jumps i past the beaten block.', 'Starts i..i + k all lose to the matching starts j..j + k.', 'i becomes i + k + 1.', 'Setting i = j alone could miss that i + k + 1 is further on.', 'Skipping ahead after a mismatch.'),
      N(14, 'Resets the match length after moving i.', 'A new pair of suffixes is being compared.', 'k returns to 0 for the new pair.', 'Keeping k would compare the wrong letters.', 'Restarting a match.'),
      N(15, 'Checks whether i has caught up with j.', 'The challenger must start after the candidate.', 'i can jump past j when k was large.', 'Always setting j = i + 1 could throw away a useful challenger.', 'Keeping two pointers in order.'),
      N(16, 'Moves j just after i.', 'The next start to test is right after the new candidate.', 'j becomes i + 1.', 'Leaving j behind i would compare a suffix with a longer one in the wrong order.', 'Re-seating a challenger pointer.'),
      N(19, 'Jumps j past its beaten block.', 'Starts j..j + k all lose to the matching starts from i.', 'j becomes j + k + 1.', 'Moving j by one step would be quadratic in bad cases.', 'Skipping a losing block in a suffix search.'),
      N(20, 'Resets the match length after moving j.', 'A new challenger is compared from its first letter.', 'k returns to 0 for the new pair.', 'Keeping k would compare the wrong letters.', 'Restarting a match.'),
      N(23, 'Returns the largest suffix cut to n - numFriends + 1 letters.', 'No piece can be longer, and every other capped piece is no larger than this one.', 'slice stops at the word end if the suffix is shorter.', 'Returning the whole suffix would ignore that other friends need letters.', 'Capping a maximum suffix.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each mismatch moves i or j forward by k + 1 after k matches, so i + j + k grows by at least one per pass and stays below 3n; only three indices are kept (the returned piece aside).' },
    pic(v, input) {
      const n = input.word.length;
      const i = typeof v['i'] === 'number' ? v['i'] : null;
      const j = typeof v['j'] === 'number' ? v['j'] : null;
      const k = typeof v['k'] === 'number' ? v['k'] : 0;
      const rows: TextRow[] = [{ label: 'word', text: input.word }];
      if (i !== null) rows.push({ label: 'from i', text: input.word.slice(i), hot: k < n - i ? [k] : [], done: span(0, Math.min(k, n - i)) });
      if (j !== null && j < n) rows.push({ label: 'from j', text: input.word.slice(j), hot: k < n - j ? [k] : [], done: span(0, Math.min(k, n - j)) });
      return textViz(rows, 'the two suffixes being compared, aligned at their starts');
    },
  },
  teaching: {
    statement: 'A word is shared out among numFriends friends over many rounds. In every round the word is cut into exactly numFriends non-empty pieces, each round using a cut pattern not used before, until every pattern has been used; every piece of every round goes into a box. Return the largest string in the box in dictionary order.',
    inputFormat: 'word: lowercase letters. numFriends: a whole number from 1 to the word\'s length.',
    outputFormat: 'The largest piece, as a string.',
    intuition: 'Every substring that is short enough can be a piece: with numFriends ≥ 2, any piece of length at most n - numFriends + 1 fits in some split. Among pieces starting at the same place, the longest wins, and the best overall is the start of the largest suffix, cut to that length.',
    bruteForce: 'Generate every split (C(n - 1, f - 1) of them) and compare every piece: exponential in the worst case. A middle step compares the longest allowed piece from each start: O(n · L).',
    optimal: 'Handle numFriends = 1 (answer: the word). Otherwise find the start of the largest suffix with the two-pointer skip method in O(n) and return it capped at n - numFriends + 1 letters. O(n) time, O(1) extra memory.',
    edgeCases: ['numFriends = 1: the box holds only the whole word.', 'numFriends = n: every piece is one letter, so the answer is the largest letter.', 'All letters the same: the answer is that letter repeated n - numFriends + 1 times.', 'The largest suffix may be shorter than the cap (it starts near the end), so the answer can be shorter than n - numFriends + 1.'],
    mistakes: ['Forgetting the numFriends = 1 case: for "abz" the largest suffix is "z", yet with one friend the only piece in the box is "abz".', 'Capping at n - numFriends instead of n - numFriends + 1.', 'Moving i or j by only one step on a mismatch, which makes the scan quadratic on inputs like "aaaa…ab".'],
    hints: ['How long can a single piece be if the other friends each need at least one letter?', 'From a fixed start, is a longer piece ever smaller than its own prefix?', 'Can you find the lexicographically largest suffix without comparing every pair of suffixes?'],
    interview: 'Reduce the story first: the box is every substring of length ≤ n - f + 1 (when f ≥ 2). Then the problem becomes "largest suffix, capped", which is LeetCode 1163\'s two-pointer O(n) trick. Call out the f = 1 special case before coding.',
  },
  examples: [
    { name: 'Two friends', raw: { word: 'dbca', numFriends: '2' }, why: 'Pieces can be up to 3 letters; the largest suffix starts at d, so the answer is "dbc".' },
    { name: 'One friend keeps the word', raw: { word: 'abz', numFriends: '1' }, why: 'Only the whole word is in the box, even though the suffix "z" alone would be larger.' },
    { name: 'Repeated letters force skipping', raw: { word: 'abab', numFriends: '2' }, why: 'The first challenger wins at once, so i catches up with j and j is re-seated; the last challenger matches one letter before the scan ends. Answer "bab".' },
    { name: 'Every piece is one letter', raw: { word: 'cab', numFriends: '3' }, why: 'With as many friends as letters the answer is the largest letter, "c"; the challenger loses at once.' },
    { name: 'Single letter', raw: { word: 'q', numFriends: '1' }, why: 'The smallest input: the word itself.' },
    { name: 'Equal letters', raw: { word: 'aaab', numFriends: '3' }, why: 'Matches grow over the run of a letters until b wins; the answer is "b", shorter than the cap of 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const letters = rand() < 0.5 ? 'ab' : 'abcdz';
    let w = '';
    for (let t = 0; t < n; t++) w += letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
    return { word: w, numFriends: S(randInt(rand, 1, n)) };
  },
});
