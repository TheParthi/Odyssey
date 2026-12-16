import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

const MAX_P = 4;
const MAX_S = 9;

interface In {
  readonly pattern: string;
  readonly s: string;
}

const header = solveNote(
  'returns true when s can be cut so that each pattern letter stands for one non-empty piece, different letters for different pieces',
  'pattern and s',
  'A plain function with recursive helpers that share the pattern and the string.',
  'Matching a template against text when the template\'s words have no separators: parsing, decoding, puzzle solving.',
);

/** The pattern (current letter lit) and s (the part already matched marked done). */
function patternPic(v: Vars, input: In): Viz {
  const hotP = typeof v['i'] === 'number' && v['i'] < input.pattern.length ? [v['i']] : [];
  let covered = 0;
  if (typeof v['j'] === 'number') covered = v['j'];
  else if (Array.isArray(v['pieces'])) covered = (v['pieces'] as string[]).join('').length;
  const done = Array.from({ length: Math.min(covered, input.s.length) }, (_, k) => k);
  return textViz(
    [
      { label: 'pattern', text: input.pattern, hot: hotP },
      { label: 's', text: input.s, done },
    ],
    'pattern (letter being matched lit) and s (matched part done)',
  );
}

/** Every way to place pattern.length - 1 cuts, chosen as a bitmask of cut positions; check a two-way mapping. */
function oracle({ pattern, s }: In): boolean {
  const m = pattern.length;
  const n = s.length;
  for (let mask = 0; mask < 1 << (n - 1); mask++) {
    let bits = 0;
    for (let x = mask; x > 0; x &= x - 1) bits++;
    if (bits !== m - 1) continue;
    const pieces: string[] = [];
    let from = 0;
    for (let k = 0; k < n - 1; k++) {
      if ((mask >> k) & 1) {
        pieces.push(s.slice(from, k + 1));
        from = k + 1;
      }
    }
    pieces.push(s.slice(from));
    const fwd: Record<string, string> = {};
    const back: Record<string, string> = {};
    let k = 0;
    for (; k < m; k++) {
      const c = pattern[k] ?? '';
      const w = pieces[k] ?? '';
      if ((fwd[c] !== undefined && fwd[c] !== w) || (back[w] !== undefined && back[w] !== c)) break;
      fwd[c] = w;
      back[w] = c;
    }
    if (k === m) return true;
  }
  return false;
}

export const wordPatternIi = problem<In, boolean>({
  id: 'word-pattern-ii',
  title: 'Word Pattern II',
  source: restCredit(390, 'Word Pattern II', [
    page('TakeUForward practice page: "Word Pattern II"', 'https://takeuforward.org/practice/dsa/word-pattern-ii'),
    doocs(291, 'Word Pattern II'),
    leetcode('word-pattern-ii', 291, 'Word Pattern II'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0390'],
  fields: [
    { name: 'pattern', label: 'Pattern', hint: `1 to ${String(MAX_P)} lowercase letters, such as xyx.` },
    { name: 's', label: 'Text s', hint: `1 to ${String(MAX_S)} lowercase letters, with no spaces.` },
  ],
  limits: `pattern: 1–${String(MAX_P)} lowercase letters; s: 1–${String(MAX_S)} lowercase letters. (The original allows 20 of each; these sizes keep every cut the search tries within the step budget.)`,
  parse(raw): Parsed<In> {
    const p = lower(raw['pattern'], 'pattern', MAX_P);
    if (!p.ok) return p;
    const s = lower(raw['s'], 's', MAX_S);
    if (!s.ok) return s;
    return { ok: true, input: { pattern: p.input, s: s.input } };
  },
  oracle,
  format: (o) => S(o),
  pic: patternPic,
  brute: {
    name: 'Try every cut, then check the mapping',
    idea: 'Cut s into exactly as many non-empty pieces as the pattern has letters, in every possible way. For each complete cut, check that equal letters got equal pieces and different letters got different pieces. Many cuts are built in full only to fail the check.',
    watch: ['start', 'end', 'pieces', 'found', 'c', 'w', 'toWord'],
    listing: `function solve({ pattern, s }) {
  const p = pattern.length;
  function fits(pieces) {
    const toWord = new Map();
    const toLetter = new Map();
    for (let i = 0; i < p; i++) {
      const c = pattern[i];
      const w = pieces[i];
      if (toWord.has(c) && toWord.get(c) !== w) {
        return false;
      }
      if (toLetter.has(w) && toLetter.get(w) !== c) {
        return false;
      }
      toWord.set(c, w);
      toLetter.set(w, c);
    }
    return true;
  }
  function cut(start, pieces) {
    if (pieces.length === p) {
      return start === s.length && fits(pieces);
    }
    for (let end = start + 1; end <= s.length; end++) {
      const found = cut(end, pieces.concat([s.slice(start, end)]));
      if (found) {
        return true;
      }
    }
    return false;
  }
  return cut(0, []);
}`,
    notes: [
      header,
      N(2, 'Names the pattern length, p.', 'A cut is complete when it has exactly p pieces.', 'pattern.length, the number of letters to match.', 'Writing pattern.length everywhere reads worse.', 'Naming a size used in several places.'),
      N(3, 'Declares fits(pieces): does this cut match the pattern both ways?', 'A cut is only an answer if letters and pieces pair up one to one.', 'Returns true or false after one pass over the letters.', 'Checking while cutting avoids building bad cuts; that is the optimal version.', 'Validating a candidate after generating it.'),
      N(4, 'Creates the map letter → piece.', 'The same letter must always stand for the same piece.', 'A Map, empty for each cut.', 'A plain object works too for letter keys.', 'Checking a function from one set to another.'),
      N(5, 'Creates the map piece → letter.', 'Two different letters may not stand for the same piece.', 'A second Map, the reverse direction.', 'Checking that the first map\'s values are distinct at the end also works.', 'Checking a one-to-one pairing (a bijection).'),
      N(6, 'Walks the pattern letters with their pieces.', 'Each letter is paired with the piece in the same position.', 'i runs from 0 to p - 1.', 'Zipping the two arrays first adds a copy.', 'Comparing two sequences side by side.'),
      N(7, 'Takes the pattern letter at position i.', 'It is the key of this pairing.', 'pattern[i] is one character.', 'Indexing inside the conditions repeats work.', 'Reading the current item.'),
      N(8, 'Takes the piece paired with it.', 'It is the value this letter claims.', 'pieces[i] is a substring of s.', 'Slicing s again here would repeat the cut.', 'Reading the current item.'),
      N(9, 'Checks whether this letter already stands for a different piece.', 'A letter must mean the same piece everywhere.', 'has and get on the letter map.', 'Comparing with get only fails when a piece could be undefined; has makes it explicit.', 'Detecting a conflict in a mapping.'),
      N(10, 'Rejects the cut.', 'The letter would stand for two pieces.', 'Returns false at once.', 'Finishing the loop cannot repair a conflict.', 'Early exit on a failed check.'),
      N(12, 'Checks whether this piece already belongs to a different letter.', 'Two letters may not share one piece.', 'has and get on the reverse map.', 'Without it, a pattern like xy would match "aa".', 'Enforcing the reverse direction of a bijection.'),
      N(13, 'Rejects the cut.', 'Two letters would mean the same piece.', 'Returns false at once.', 'Continuing would not change the verdict.', 'Early exit on a failed check.'),
      N(15, 'Records letter → piece.', 'Later positions with this letter are checked against it.', 'Map set; harmless if it was already there.', 'Setting only when new is equivalent.', 'Building a mapping while checking it.'),
      N(16, 'Records piece → letter.', 'Later positions with this piece are checked against it.', 'Map set on the reverse map.', 'A set of used pieces plus the first map does the same.', 'Building the reverse mapping.'),
      N(18, 'Accepts the cut.', 'Every letter met its piece consistently in both directions.', 'Returns true after the loop.', 'There is nothing else to check.', 'The success exit of a validation.'),
      N(20, 'Declares cut(start, pieces): try every way to cut s from start onward.', 'pieces holds the pieces chosen so far; start is where the next one begins.', 'Returns true when some completion passes fits.', 'Iterating over bitmasks of cut positions is another way to list all cuts.', 'Generating all splits of a string recursively.'),
      N(21, 'Checks whether the cut has one piece per pattern letter.', 'No more pieces are allowed; the cut is complete or wrong.', 'Compares pieces.length with p.', 'Cutting further would make too many pieces.', 'The base case of a split search.'),
      N(22, 'Accepts if the pieces used all of s and match the pattern.', 'Leftover letters mean the cut does not cover s; otherwise the mapping decides.', 'start === s.length first; fits runs only if that holds.', 'Rejecting leftover text earlier (by limiting end) is a pruning the optimal version uses.', 'Checking a complete candidate.'),
      N(24, 'Tries every end for the next piece.', 'The next piece can have any length from 1 to the rest of s.', 'end runs from start + 1 to s.length.', 'Capping end to leave a letter per remaining piece prunes many dead cuts.', 'Choosing the next split point.'),
      N(25, 'Adds the piece s[start..end) and cuts the rest.', 'Every completion with this piece is explored by this call.', 'concat makes a new array, so the caller\'s pieces are unchanged.', 'push and pop on one shared array would save copies.', 'The recursive step of a split search.'),
      N(26, 'Checks whether that led to a match.', 'One matching cut is enough.', 'found is the recursive result.', 'Trying further ends anyway would waste work.', 'Stopping a search on the first solution.'),
      N(27, 'Passes the success upward.', 'The answer is settled.', 'Returns true to every caller in turn.', 'A global flag works but reads worse.', 'Unwinding a successful search.'),
      N(30, 'Reports that no cut from here works.', 'Every length for the next piece failed.', 'Returns false to the caller.', 'Nothing else can be tried at this level.', 'The dead end of a backtracking branch.'),
      N(32, 'Starts cutting at the beginning with no pieces.', 'The whole of s still has to be cut.', 'cut(0, []) is the full answer.', 'An outer loop over first-piece lengths would repeat the inner loop.', 'Kicking off a recursive search.'),
    ],
    complexity: { time: 'O(2^n · m)', space: 'O(n + m)', reason: 'A string of length n can be cut into pieces in up to 2^(n - 1) ways, and each complete cut is checked in O(m) map steps (plus copying pieces); the recursion is at most m calls deep.' },
  },
  optimal: {
    name: 'Match letter by letter with two-way memory',
    idea: 'Walk the pattern and s together. A letter already mapped must find its piece right here in s, or the branch fails at once. A new letter tries each next piece that is not already taken by another letter, leaving at least one character for every letter still to come, and undoes the choice when the rest fails.',
    watch: ['i', 'j', 'c', 'w', 'end', 'found', 'map'],
    listing: `function solve({ pattern, s }) {
  const map = new Map();
  const used = new Set();
  function match(i, j) {
    if (i === pattern.length) {
      return j === s.length;
    }
    const c = pattern[i];
    if (map.has(c)) {
      const w = map.get(c);
      if (!s.startsWith(w, j)) {
        return false;
      }
      return match(i + 1, j + w.length);
    }
    for (let end = j + 1; end <= s.length - (pattern.length - i - 1); end++) {
      const w = s.slice(j, end);
      if (used.has(w)) {
        continue;
      }
      map.set(c, w);
      used.add(w);
      const found = match(i + 1, end);
      if (found) {
        return true;
      }
      map.delete(c);
      used.delete(w);
    }
    return false;
  }
  return match(0, 0);
}`,
    notes: [
      header,
      N(2, 'Creates the map letter → piece.', 'Once a letter has a piece, every later copy of the letter must match that piece.', 'A Map that grows and shrinks as the search goes deeper and backs out.', 'A plain object keyed by letter works the same.', 'Keeping the current assignment in a backtracking search.'),
      N(3, 'Creates the set of pieces already taken.', 'Two different letters may not share one piece.', 'A Set of strings, kept in step with the map.', 'Scanning the map\'s values each time costs O(m) per check.', 'Enforcing the reverse direction of a bijection.'),
      N(4, 'Declares match(i, j): can pattern[i..] match s[j..] given the current map?', 'i says which letter is next, j says where in s its piece must start.', 'Returns true or false, restoring the map on failure.', 'Passing copies of the map down avoids the undo but costs a copy per call.', 'Backtracking with a shared, undoable state.'),
      N(5, 'Checks whether every pattern letter has been matched.', 'Then the match is complete if s is also used up.', 'Compares i with pattern.length.', 'Checking j first would miss patterns that still have letters.', 'The base case of a two-pointer recursion.'),
      N(6, 'Succeeds only if s is used up exactly.', 'Leftover characters would belong to no letter.', 'j === s.length means nothing is left over.', 'Returning true without this would accept a prefix of s.', 'Requiring both inputs to be consumed.'),
      N(8, 'Takes the pattern letter to match now.', 'Its piece must start at position j.', 'pattern[i] is one character.', 'Indexing in every line would read worse.', 'Reading the current item.'),
      N(9, 'Checks whether this letter already has a piece.', 'A known letter has no choice: its piece must appear right here.', 'map.has(c) looks the letter up.', 'Trying new pieces for it would break the one-meaning rule.', 'Splitting forced moves from free choices.'),
      N(10, 'Reads the letter\'s piece.', 'It is what s must contain at position j.', 'map.get(c) gives the stored piece.', 'Storing piece positions instead would need a slice to compare anyway.', 'Looking up an existing assignment.'),
      N(11, 'Checks whether s continues with that piece at j.', 'If it does not, this whole branch is wrong.', 'startsWith(w, j) compares in place without slicing.', 's.slice(j, j + w.length) === w does the same with a copy.', 'Verifying a forced move.'),
      N(12, 'Fails this branch.', 'The known letter cannot be matched here.', 'Returns false so the caller tries another choice.', 'Searching further cannot fix a mismatch.', 'Pruning on a broken constraint.'),
      N(14, 'Moves past the piece to the next letter.', 'The letter matched; the rest must match too.', 'Recursion with i + 1 and j advanced by the piece length.', 'A loop over forced letters avoids some calls but is harder to read.', 'Following a forced move.'),
      N(16, 'Tries each length for the new letter\'s piece.', 'A new letter may take any piece, but must leave at least one character for each letter after it.', 'end runs from j + 1 up to s.length minus the letters still to come.', 'Letting end reach s.length is correct but tries hopeless pieces.', 'Bounding choices by what the rest still needs.'),
      N(17, 'Takes the candidate piece s[j..end).', 'It is the piece this new letter would stand for.', 'slice copies those characters.', 'Keeping just (j, end) and slicing on demand saves little here.', 'Reading a candidate substring.'),
      N(18, 'Checks whether another letter already owns this piece.', 'Two letters may not mean the same piece.', 'used.has(w) looks the piece up.', 'Looping over the map\'s values is slower.', 'Enforcing a one-to-one mapping.'),
      N(19, 'Skips this piece.', 'Using it would give two letters one meaning.', 'continue moves to the next length.', 'Nesting the rest in an else works the same.', 'Pruning an illegal choice.'),
      N(21, 'Assigns the piece to the letter.', 'Later copies of the letter must match it.', 'map.set(c, w) records the pairing.', 'Passing a new map down would avoid the undo but copy each time.', 'The "choose" step of backtracking.'),
      N(22, 'Marks the piece as taken.', 'Other letters must not claim it.', 'used.add(w) marks the piece as taken.', 'Forgetting this lets two letters share a piece.', 'Keeping the reverse map in step.'),
      N(23, 'Matches the rest of the pattern after this piece.', 'The choice is good only if the rest can follow.', 'Recursion with i + 1 and j = end.', 'An explicit stack would need the undo too.', 'The "explore" step of backtracking.'),
      N(24, 'Checks whether the rest matched.', 'One full match settles the answer.', 'found is the recursive result.', 'Trying more lengths would waste work.', 'Stopping a search on the first solution.'),
      N(25, 'Passes the success upward.', 'The answer is true.', 'Returns true to every caller in turn.', 'Undoing the map first is not needed, since the search ends.', 'Unwinding a successful search.'),
      N(27, 'Removes the letter\'s piece again.', 'The next length gives the letter a different piece.', 'map.delete(c) forgets the pairing.', 'Overwriting with the next piece would leave a stale entry when the loop ends.', 'The "unchoose" step of backtracking.'),
      N(28, 'Frees the piece again.', 'Another letter may take it in a different branch.', 'used.delete(w) releases the piece.', 'Leaving it marked would wrongly block later choices.', 'Keeping the reverse map in step on undo.'),
      N(30, 'Reports that no piece works for this letter here.', 'Every allowed length failed.', 'Returns false to the caller.', 'Nothing else can be tried at this level.', 'The dead end of a backtracking branch.'),
      N(32, 'Starts with the first letter at the start of s.', 'Nothing is mapped yet.', 'match(0, 0) is the whole answer.', 'An outer loop over the first piece repeats what match does.', 'Kicking off a recursive search.'),
    ],
    complexity: { time: 'O(2^n · m)', space: 'O(n + m)', reason: 'In the worst case the new letters still try many piece lengths, so the search is exponential in n; known letters are checked in place and taken pieces are skipped, which removes most branches. The map, the set and the recursion hold O(n + m) entries.' },
  },
  teaching: {
    statement: 'You get a pattern of letters and a string s with no spaces. Decide whether s can be cut into consecutive non-empty pieces, one per pattern letter, so that equal letters get equal pieces and different letters get different pieces.',
    inputFormat: 'pattern: lowercase letters. s: lowercase letters, no spaces.',
    outputFormat: 'true if such a cut of s exists, otherwise false.',
    intuition: 'Read the pattern left to right. The first time a letter appears, guess its piece (any length that leaves room for the rest). Every later appearance is forced: the piece must be right there in s. A guess that leads to a contradiction is undone and the next length is tried.',
    bruteForce: 'List every way to cut s into pattern.length pieces and check each cut for a one-to-one letter ↔ piece pairing: up to 2^(n - 1) cuts, each checked in O(m).',
    optimal: 'Backtrack letter by letter with a letter → piece map and a set of taken pieces. Known letters are checked in place, taken pieces skipped, and each piece leaves room for the remaining letters. Still exponential in the worst case, but it prunes almost everything.',
    edgeCases: ['One pattern letter: any non-empty s matches (the letter takes all of s).', 'pattern longer than s: impossible, every piece needs at least one character.', 'Two different letters wanting the same piece must be refused (the reverse check).', 'A repeated letter whose piece does not repeat in s fails at once.'],
    mistakes: ['Checking only letter → piece and forgetting that two letters may not share a piece.', 'Allowing empty pieces.', 'Accepting a match that leaves characters of s unused at the end.', 'Not undoing the map and the taken set after a failed choice.'],
    hints: ['When a letter appears the second time, how many choices do you have for its piece?', 'What must you remember so that two different letters never take the same piece?', 'How long can the current piece be, if every later letter needs at least one character?'],
    interview: 'Clarify that pieces are non-empty and the mapping is one-to-one. Present the backtracking with a map and a used set, explain the forced check for known letters and the length bound, and be honest that the worst case stays exponential.',
  },
  examples: [
    { name: 'Repeated outer letter', raw: { pattern: 'xyx', s: 'tomcattom' }, why: 'x = tom and y = cat works, but only after shorter guesses for x fail when x has to appear again at the end.' },
    { name: 'Two letters, one piece', raw: { pattern: 'ab', s: 'zz' }, why: 'The only cut is z | z, but a and b would both mean z, which is not allowed: false.' },
    { name: 'Single letters', raw: { pattern: 'k', s: 'w' }, why: 'The smallest case: one letter takes the one character, so true.' },
    { name: 'No consistent cut', raw: { pattern: 'xxy', s: 'abcabd' }, why: 'x would have to appear twice at the start, but no prefix of s repeats right after itself: false.' },
  ],
  generate(rand) {
    const pattern = randWord(rand, randInt(rand, 1, MAX_P), rand() < 0.5 ? 'ab' : 'abc');
    if (rand() < 0.5) {
      const pieces = new Map<string, string>();
      for (const c of pattern) if (!pieces.has(c)) pieces.set(c, randWord(rand, randInt(rand, 1, 2), 'xyz'));
      const s = [...pattern].map((c) => pieces.get(c) ?? 'x').join('');
      if (s.length <= MAX_S) return { pattern, s };
    }
    return { pattern, s: randWord(rand, randInt(rand, 1, MAX_S), rand() < 0.5 ? 'xy' : 'xyz') };
  },
});
