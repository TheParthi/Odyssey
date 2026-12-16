import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly str1: string;
  readonly str2: string;
}

const MAX_LEN = 30;
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

const header = solveNote(
  'returns true when str1 can be turned into str2 by repeatedly renaming one letter (every copy of it at once) to another letter',
  'str1 (the start) and str2 (the goal)',
  'A plain function fits: two strings go in and one yes/no answer comes out.',
  'Find-and-replace-all puzzles, cipher checks, relabelling colours or ids in bulk.',
);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.str1.length;
  const i = typeof v['i'] === 'number' && v['i'] < n ? v['i'] : null;
  const j = typeof v['j'] === 'number' && v['j'] < n ? v['j'] : null;
  const hot = [i, j].filter((x): x is number => x !== null);
  const to = v['to'] instanceof Map ? (v['to'] as Map<string, string>) : null;
  const rows = [
    { label: 'str1', text: input.str1, hot },
    { label: 'str2', text: input.str2, hot },
  ];
  if (to !== null) {
    const mapped = [...input.str1].map((ch) => to.get(ch) ?? ' ').join('');
    rows.push({ label: 'str1 renamed', text: mapped, hot });
  }
  return textViz(rows, to !== null ? 'each letter of str1 and the letter it has been told to become' : 'the positions being compared are lit');
}

export const stringTransformsIntoAnotherString = problem<In, boolean>({
  id: 'string-transforms-into-another-string',
  title: 'String Transforms Into Another String',
  source: restCredit(683, 'String Transforms Into Another String', [
    tufPage('string-transforms-into-another-string', 'String Transforms Into Another String'),
    doocs(1153, 'String Transforms Into Another String'),
    leetcode('string-transforms-into-another-string', 1153, 'String Transforms Into Another String'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0683'],
  fields: [
    { name: 'str1', label: 'Start string str1', hint: `Lowercase letters a–z, 1 to ${S(MAX_LEN)} of them.` },
    { name: 'str2', label: 'Goal string str2', hint: 'Lowercase letters a–z, exactly as many as str1.' },
  ],
  limits: `Both strings 1–${S(MAX_LEN)} lowercase letters and of equal length. (The original allows 10,000 letters; ${S(MAX_LEN)} is still enough to use all 26 letters.)`,
  parse(raw): Parsed<In> {
    const a = lower(raw['str1'], 'str1', MAX_LEN);
    if (!a.ok) return a;
    const b = lower(raw['str2'], 'str2', MAX_LEN);
    if (!b.ok) return b;
    if (a.input.length !== b.input.length) return err('str2', `str2 has ${S(b.input.length)} letters but str1 has ${S(a.input.length)}; they must be the same length.`);
    return { ok: true, input: { str1: a.input, str2: b.input } };
  },
  oracle({ str1, str2 }) {
    if (str1 === str2) return true;
    const target: Record<string, string> = {};
    for (let k = 0; k < str1.length; k++) {
      const from = str1.charAt(k);
      const goal = str2.charAt(k);
      const seen = target[from];
      if (seen !== undefined && seen !== goal) return false;
      target[from] = goal;
    }
    const letters = ALPHABET.split('').filter((ch) => str2.includes(ch));
    return letters.length !== 26;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Compare every pair of positions',
    idea: 'Two positions holding the same letter in str1 can never be separated by renaming, so they must hold the same letter in str2. Check that for every pair of positions, then count the distinct letters of str2 the slow way to see whether a spare letter is left.',
    watch: ['i', 'j', 'distinct'],
    listing: `function solve({ str1, str2 }) {
  if (str1 === str2) {
    return true;
  }
  for (let i = 0; i < str1.length; i++) {
    for (let j = i + 1; j < str1.length; j++) {
      if (str1[i] === str1[j] && str2[i] !== str2[j]) {
        return false;
      }
    }
  }
  let distinct = 0;
  for (let i = 0; i < str2.length; i++) {
    if (str2.indexOf(str2[i]) === i) {
      distinct++;
    }
  }
  return distinct < 26;
}`,
    notes: [
      header,
      N(2, 'Checks whether the two strings are already equal.', 'Zero renamings is allowed, so equal strings are always reachable, even when they use all 26 letters.', 'A single string comparison, letter by letter.', 'Skipping this check would wrongly answer false for two equal 26-letter strings.', 'Any transform question where doing nothing is a legal answer.'),
      N(3, 'Returns true because no renaming is needed.', 'The goal is already the start, so the answer is yes at once.', 'The function stops here and the loops never run.', 'Falling through would also need the later 26-letter test to be skipped.', 'An early exit for the trivial case.'),
      N(5, 'Picks the first position i of a pair.', 'Every position may share a letter with some later position.', 'i runs over every index of str1.', 'A map from letter to target avoids pairs entirely; that is the faster version.', 'The outer loop of an all-pairs consistency check.'),
      N(6, 'Picks the second position j, always after i.', 'Each unordered pair of positions only needs checking once.', 'j runs from i + 1 to the last index.', 'Starting j at 0 would check every pair twice.', 'Enumerating unordered pairs.'),
      N(7, 'Checks whether equal letters in str1 face different letters in str2.', 'A renaming changes every copy of a letter together, so two copies can never end up different.', 'Both conditions must hold; && stops at the first false one.', 'Checking only str2 letters would miss which ones were tied together in str1.', 'Proving that a function (one output per input) can exist.'),
      N(8, 'Returns false: one letter would need two different targets.', 'No order of renamings can split two copies of the same letter apart.', 'The function stops at the first broken pair.', 'Collecting every broken pair would only matter for an error report.', 'Failing fast on a contradiction.'),
      N(12, 'Starts the count of different letters used in str2.', 'If str2 uses all 26 letters, there is no free letter to park a value in while swapping.', 'distinct grows by one for each letter seen for the first time.', 'A Set would count them directly; this keeps the slow, plain way.', 'Counting distinct values without extra memory.'),
      N(13, 'Walks over every position of str2.', 'Each letter must be counted once, at its first appearance.', 'i runs from 0 to the last index.', 'A boolean array of 26 entries would make each check O(1).', 'Scanning for first appearances.'),
      N(14, 'Checks whether position i is the first place its letter appears.', 'Counting only first appearances counts each letter exactly once.', 'indexOf returns the earliest index of that letter; equal to i means first time.', 'lastIndexOf would work the same way from the other end.', 'Distinct counting by "is this the first copy?".'),
      N(15, 'Counts a letter seen for the first time.', 'This letter has not been counted before.', 'distinct grows by one.', 'Incrementing on every position would count copies, not letters.', 'Tallying distinct items.'),
      N(18, 'Returns true when str2 leaves at least one letter unused.', 'Renaming chains and cycles (like swapping a and b) need a spare letter to pass through; with all 26 in use there is none.', 'distinct < 26 is true exactly when some letter is free.', 'Checking str1 instead is wrong: it is the goal string whose letters must all stay occupied.', 'The final feasibility test of the renaming puzzle.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Every pair of the n positions is compared once, and indexOf scans up to n letters for each of the n positions.' },
  },
  optimal: {
    name: 'One map from letter to target, then count free letters',
    idea: 'Walk the strings once, remembering in a map which letter each str1 letter must become. A letter asked to become two different letters makes it impossible. If the map is consistent, the only other obstacle is a renaming cycle with no free letter to pass through, which happens exactly when str2 uses all 26 letters.',
    watch: ['i', 'a', 'b', 'to', 'used'],
    listing: `function solve({ str1, str2 }) {
  if (str1 === str2) {
    return true;
  }
  const to = new Map();
  for (let i = 0; i < str1.length; i++) {
    const a = str1[i];
    const b = str2[i];
    if (to.has(a) && to.get(a) !== b) {
      return false;
    }
    to.set(a, b);
  }
  const used = new Set(str2);
  return used.size < 26;
}`,
    notes: [
      header,
      N(2, 'Checks whether the two strings are already equal.', 'Zero renamings is allowed, so equal strings are reachable even when they use all 26 letters.', 'One string comparison.', 'Without it, two equal 26-letter strings would be wrongly refused below.', 'Any transform question where doing nothing is legal.'),
      N(3, 'Returns true because nothing needs renaming.', 'The start already is the goal.', 'The function stops before building any map.', 'Letting it fall through would need a special case in the final test.', 'An early exit for the trivial case.'),
      N(5, 'Creates the map from a str1 letter to the letter it must become.', 'Each letter of str1 can only be renamed to one letter in the end.', 'A Map keyed by letter, holding the target letter.', 'An array of 26 slots indexed by letter code works the same and is a little faster.', 'Checking that a relation is a function: one output per input.'),
      N(6, 'Walks over every position once.', 'Every position adds one requirement: this letter of str1 must become that letter of str2.', 'i runs from 0 to the last index.', 'Pairs of positions are never needed: the map remembers the earlier requirement.', 'A single pass with a lookup table.'),
      N(7, 'Reads the letter a of str1 at this position.', 'a is the letter that some renaming has to change.', 'Plain string indexing.', 'charAt(i) does the same thing.', 'Reading the current item of a scan.'),
      N(8, 'Reads the letter b that a must end up as here.', 'b is the requirement this position adds for a.', 'Plain string indexing into str2.', 'Reading both letters inside the condition would repeat the work.', 'Reading the matching item of a parallel scan.'),
      N(9, 'Checks whether a was already promised a different target.', 'All copies of a are renamed together, so a cannot become two letters.', 'has tells whether a was seen; get gives the earlier target to compare with b.', 'Checking get(a) !== undefined instead of has is equivalent here.', 'Detecting a conflicting second value for the same key.'),
      N(10, 'Returns false: a would need two different targets.', 'No sequence of whole-letter renamings can split copies of a apart.', 'The scan stops at the first conflict.', 'Counting conflicts would only matter for a report.', 'Failing fast on a contradiction.'),
      N(12, 'Records that a must become b.', 'Later copies of a are checked against this target.', 'set stores b under key a (rewriting the same value is harmless).', 'Skipping the write when a is already present saves nothing noticeable.', 'Building a lookup table during a scan.'),
      N(14, 'Collects the distinct letters used by str2.', 'If all 26 letters appear in str2, every letter is occupied at the end and no spare is free.', 'A Set built from the string keeps one copy of each letter.', 'A 26-slot boolean array does the same with less overhead.', 'Counting distinct values in one line.'),
      N(15, 'Returns true when str2 leaves at least one letter free.', 'A cycle such as a→b, b→a needs a temporary letter. If str2 uses all 26 letters, so does str1, and any first renaming would merge two letters that str2 needs kept apart.', 'used.size < 26 is true exactly when some letter is unused in str2.', 'Testing the letters of str1 instead is wrong: it is the goal that must leave a gap.', 'The final feasibility test of the renaming puzzle.'),
    ],
    complexity: { time: 'O(n)', space: 'O(C)', reason: 'One pass over the n positions with O(1) map work each; the map and set hold at most C = 26 letters.' },
  },
  teaching: {
    statement: 'You may repeatedly pick one lowercase letter of a string and rename every copy of it to some other lowercase letter. Given a start string str1 and a goal string str2 of the same length, decide whether some sequence of such renamings (possibly none) turns str1 into str2.',
    inputFormat: 'str1 and str2: two lowercase strings of equal length.',
    outputFormat: 'true if str1 can be turned into str2, otherwise false.',
    intuition: 'Renaming moves all copies of a letter together, so each letter of str1 must have exactly one target in str2. That is necessary. It is also enough, unless the targets form a cycle and there is no unused letter to swap through: with a free letter you can break any cycle (rename a to the free letter first). A free letter exists exactly when str2 uses fewer than 26 letters.',
    bruteForce: 'Compare every pair of positions: equal letters in str1 must face equal letters in str2. Then count str2\'s distinct letters with indexOf. O(n²) time, O(1) memory.',
    optimal: 'One pass with a map from letter to target, rejecting a second different target; then a Set of str2\'s letters must have fewer than 26 entries. O(n) time, O(26) memory.',
    edgeCases: [
      'Strings of length 1: always true (rename the one letter, or nothing).',
      'Equal strings that use all 26 letters: true, because no renaming is needed.',
      'Different strings where str2 uses all 26 letters: false, even if every letter has a single target.',
      'A pure swap like abab → baba: true, using a spare letter as a temporary.',
    ],
    mistakes: [
      'Forgetting the early "already equal" check, then refusing equal 26-letter strings.',
      'Checking the letter count of str1 instead of str2.',
      'Also demanding that each str2 letter comes from one str1 letter: merging two letters into one is allowed.',
    ],
    hints: [
      'Can two copies of the same letter in str1 ever end up as different letters?',
      'How would you swap every a with every b if you could only rename one letter at a time?',
      'When is there no letter left to use as a temporary?',
    ],
    interview: 'Ask whether doing nothing counts and whether only lowercase letters appear. Explain the two conditions separately: consistency (a map, one target per letter) and a free letter for breaking cycles (str2 uses fewer than 26 letters). Mention that merging is fine, so the reverse map is not needed.',
  },
  examples: [
    { name: 'Consistent renaming with spare letters', raw: { str1: 'river', str2: 'lapel' }, why: 'r→l, i→a, v→p, e→e: each letter has one target and plenty of letters are free, so the answer is true.' },
    { name: 'One letter asked for two targets', raw: { str1: 'kayak', str2: 'kayot' }, why: 'The a at index 1 must stay a, but the a at index 3 must become o: impossible, so false.' },
    { name: 'Every letter rotated, all 26 in use', raw: { str1: 'bcdefghijklmnopqrstuvwxyza', str2: 'abcdefghijklmnopqrstuvwxyz' }, why: 'Each letter has one target, but the targets form one big cycle and str2 uses all 26 letters, so no spare letter exists: false.' },
    { name: 'A swap that needs a temporary letter', raw: { str1: 'abab', str2: 'baba' }, why: 'a and b trade places; rename a to c, b to a, then c to b, so the answer is true.' },
    { name: 'Single equal letter', raw: { str1: 'q', str2: 'q' }, why: 'The smallest input; the strings are already equal, so true without any renaming.' },
  ],
  generate(rand) {
    const pick = rand();
    if (pick < 0.08) {
      const shift = randInt(rand, 0, 25);
      const s2 = ALPHABET;
      const s1 = [...ALPHABET].map((_, k) => ALPHABET.charAt((k + shift) % 26)).join('');
      return { str1: s1, str2: s2 };
    }
    const n = randInt(rand, 1, MAX_LEN);
    const str1 = randWord(rand, n, rand() < 0.5 ? 'abcd' : 'abcdefgh');
    if (pick < 0.55) {
      const target = new Map<string, string>();
      for (const ch of ALPHABET) target.set(ch, randWord(rand, 1, 'abcdefg'));
      const str2 = [...str1].map((ch) => target.get(ch) ?? ch).join('');
      return { str1, str2 };
    }
    return { str1, str2: randWord(rand, n, 'abcd') };
  },
});
