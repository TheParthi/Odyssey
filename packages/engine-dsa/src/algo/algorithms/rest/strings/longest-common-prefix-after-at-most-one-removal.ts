import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz, type TextRow } from '../../basics/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
  readonly t: string;
}

const MAX_LEN = 10;

const header = solveNote(
  'returns the longest common prefix of s and t that can be reached by deleting at most one character of s',
  's and t',
  'A plain function fits: two words go in and one length comes out.',
  'Forgiving prefix matching, such as autocomplete that tolerates one extra typed character.',
);

const range = (from: number, to: number): number[] => (to < from ? [] : Array.from({ length: to - from + 1 }, (_, k) => from + k));

function picture(v: Vars, input: In): Viz {
  const rows: TextRow[] = [];
  const r = v['r'];
  if (typeof r === 'string') {
    const p = typeof v['p'] === 'number' ? v['p'] : 0;
    const k = typeof v['k'] === 'number' ? v['k'] : -1;
    rows.push({ label: 's', text: input.s, off: k >= 0 ? [k] : [] });
    rows.push({ label: 'r', text: r, done: range(0, p - 1), hot: p < r.length ? [p] : [] });
    rows.push({ label: 't', text: input.t, done: range(0, p - 1), hot: p < input.t.length ? [p] : [] });
    return textViz(rows, 'r is s with one character removed (crossed out in s); the matched prefix is marked');
  }
  const i = typeof v['i'] === 'number' ? v['i'] : 0;
  const j = typeof v['j'] === 'number' ? v['j'] : 0;
  rows.push({ label: 's', text: input.s, done: range(0, i - 1), hot: i < input.s.length ? [i] : [] });
  rows.push({ label: 't', text: input.t, done: range(0, j - 1), hot: j < input.t.length ? [j] : [] });
  return textViz(rows, 'matched characters are marked; the pair being compared is lit');
}

export const longestCommonPrefixAfterAtMostOneRemoval = problem<In, number>({
  id: 'longest-common-prefix-after-at-most-one-removal',
  title: 'Longest Common Prefix After at Most One Removal',
  source: restCredit(816, 'Longest Common Prefix After at Most One Removal', [
    tufPage('longest-common-prefix-after-at-most-one-removal', 'Longest Common Prefix After at Most One Removal'),
    doocs(3460, 'Longest Common Prefix After at Most One Removal'),
    leetcode('longest-common-prefix-after-at-most-one-removal', 3460, 'Longest Common Prefix After at Most One Removal'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['t0816'],
  fields: [
    { name: 's', label: 'Word s (one letter may be removed)', hint: '1 to 10 lowercase letters a-z.' },
    { name: 't', label: 'Word t', hint: '1 to 10 lowercase letters a-z.' },
  ],
  limits: 's and t each have 1–10 lowercase letters. (The original allows up to 100,000 letters each.)',
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX_LEN);
    if (!s.ok) return s;
    const t = lower(raw['t'], 't', MAX_LEN);
    if (!t.ok) return t;
    return { ok: true, input: { s: s.input, t: t.input } };
  },
  oracle({ s, t }) {
    const options = [s, ...Array.from({ length: s.length }, (_, k) => s.substring(0, k) + s.substring(k + 1))];
    let best = 0;
    for (const r of options) {
      for (let len = Math.min(r.length, t.length); len > best; len--) {
        if (t.startsWith(r.substring(0, len))) {
          best = len;
          break;
        }
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try every removal, measure each prefix',
    idea: 'Try leaving s as it is and every way of deleting one of its characters. For each resulting word, count how many leading characters match t, and keep the largest count. That is n + 1 words, each compared from the start.',
    watch: ['k', 'r', 'p', 'best'],
    listing: `function solve({ s, t }) {
  let best = 0;
  for (let k = -1; k < s.length; k++) {
    const r = k < 0 ? s : s.slice(0, k) + s.slice(k + 1);
    let p = 0;
    while (p < r.length && p < t.length && r[p] === t[p]) {
      p++;
    }
    best = Math.max(best, p);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best prefix length, best, at 0.', 'An empty common prefix is always possible.', 'It only grows when a longer match is found.', 'Starting at -1 would need a special case for no match.', 'A running maximum.'),
      N(3, 'Picks which character k to delete, with -1 meaning none.', 'Deleting is optional, so the untouched s must be tried too.', 'k runs from -1 up to the last index of s.', 'Handling "no removal" before the loop would duplicate the compare code.', 'Trying every single-edit variant of a string.'),
      N(4, 'Builds r, the word s with character k removed (or s itself).', 'The prefix is measured on the edited word.', 'Two slices around k, glued together; k = -1 keeps s.', 'Skipping index k while comparing avoids the copy; the copy is clearer.', 'Making a candidate by deleting one element.'),
      N(5, 'Starts the matched length p at 0.', 'p counts how many leading letters of r and t agree.', 'It grows while letters match.', 'Comparing growing prefixes with startsWith would recheck each letter many times.', 'A cursor for comparing two sequences.'),
      N(6, 'Keeps going while both words have letters left and they match.', 'The common prefix ends at the first mismatch or at the end of either word.', 'Bounds are tested before reading r[p] and t[p].', 'A for loop with a break on mismatch reads the same.', 'Measuring the common prefix of two strings.'),
      N(7, 'Extends the matched prefix by one.', 'r[p] equals t[p], so the prefix is one longer.', 'p grows by one, to the next pair.', 'There is nothing simpler.', 'Advancing a compare cursor.'),
      N(9, 'Keeps the larger of best and this prefix length.', 'Only the best removal matters.', 'Math.max of the two.', 'An if (p > best) does the same.', 'Updating a running maximum.'),
      N(11, 'Returns the longest prefix found.', 'Every allowed edit of s has been tried.', 'best is the answer.', 'Returning the removed index too would say which edit wins.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n · (n + m))', space: 'O(n)', reason: 'n + 1 candidate words, each built in O(n) and compared with t in O(min(n, m)); one candidate is kept at a time.' },
  },
  optimal: {
    name: 'Two pointers, skip the first mismatch in s',
    idea: 'Walk i along s and j along t while letters match. At the first mismatch, delete s[i] (just move i on) and keep going. At a second mismatch stop. Deleting any earlier letter would break the prefix already matched, and deleting a later one cannot fix this mismatch, so skipping the first mismatched letter is always the best single removal.',
    watch: ['i', 'j', 'removed'],
    listing: `function solve({ s, t }) {
  let i = 0;
  let j = 0;
  let removed = false;
  while (i < s.length && j < t.length) {
    if (s[i] === t[j]) {
      i++;
      j++;
    } else if (!removed) {
      removed = true;
      i++;
    } else {
      break;
    }
  }
  return j;
}`,
    notes: [
      header,
      N(2, 'Puts the pointer i on the first letter of s.', 'i is the next letter of s still to be placed in the prefix.', 'It moves on after a match or after a deletion.', 'Building the edited s up front is what the brute force does.', 'One pointer per string in a merge-style scan.'),
      N(3, 'Puts the pointer j on the first letter of t.', 'j counts how many letters of t are matched, which is the answer.', 'It moves only after a match.', 'A separate length counter would always equal j.', 'One pointer per string in a merge-style scan.'),
      N(4, 'Notes that no letter has been deleted yet, removed = false.', 'Only one deletion is allowed.', 'It turns true at the first mismatch.', 'A counter of deletions would allow generalising to k removals.', 'Tracking a limited budget of edits.'),
      N(5, 'Keeps going while both words have letters left.', 'The prefix cannot grow past the end of either word.', 'Both bounds joined with &&.', 'A for loop over j with i moved by hand works too.', 'The main loop of a two-pointer scan.'),
      N(6, 'Checks whether the two current letters match.', 'A match extends the common prefix.', 'Compare s[i] with t[j].', 'Comparing slices would recheck earlier letters.', 'Comparing the heads of two sequences.'),
      N(7, 'Moves on to the next letter of s.', 'Its letter is now part of the prefix.', 'i grows by one, past the matched letter.', 'There is nothing simpler.', 'Advancing a pointer after a match.'),
      N(8, 'Moves on in t, lengthening the prefix.', 'One more letter of t is matched.', 'j grows by one, past the matched letter.', 'There is nothing simpler.', 'Advancing a pointer after a match.'),
      N(9, 'On a mismatch, checks whether the deletion is still unused.', 'Deleting s[i] is the only edit that can rescue this mismatch.', '!removed is true until the first deletion.', 'Trying each possible deletion is the brute force.', 'Spending a one-time allowance at the first failure.'),
      N(10, 'Uses up the one allowed deletion.', 'A second mismatch must now end the scan.', 'removed becomes true.', 'Counting deletions would allow more than one.', 'Recording that an allowance is spent.'),
      N(11, 'Deletes s[i] by stepping past it, keeping j in place.', 'The next letter of s is compared with the same letter of t.', 'Only i grows; t is untouched.', 'Copying s without that letter would cost O(n).', 'Skipping an element instead of removing it.'),
      N(13, 'Stops at a second mismatch.', 'No deletion is left, so the prefix cannot grow further.', 'break leaves the while loop.', 'Setting a flag and testing it in the loop condition reads longer.', 'Leaving a scan once no progress is possible.'),
      N(16, 'Returns how many letters of t were matched.', 'j is the length of the common prefix after the best removal.', 'j stopped at a second mismatch or at the end of a word.', 'Returning i would count the deleted letter too.', 'Reading the answer from a pointer position.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(1)', reason: 'Each step moves i, or both pointers, forward by one, so there are at most n + m steps; only two indices and a flag are kept.' },
  },
  teaching: {
    statement: 'You have two lowercase words s and t. You may delete at most one character from s (or none). Return the length of the longest common prefix of the resulting s and t, choosing the deletion that makes it as long as possible.',
    inputFormat: 's: a lowercase word (the one you may delete from). t: a lowercase word.',
    outputFormat: 'One whole number: the longest common prefix length achievable with at most one deletion in s.',
    intuition: 'Match letters from the front. Up to the first mismatch nothing should change. At the first mismatch the only useful deletion is the letter of s that broke the match; after that, a second mismatch ends the prefix.',
    bruteForce: 'Try no deletion and each of the n single deletions, measure each prefix against t, keep the longest: O(n · (n + m)).',
    optimal: 'Scan with two pointers, deleting the first mismatched letter of s by stepping past it, and stop at the second mismatch: O(n + m) time, O(1) memory.',
    edgeCases: ['Both words of length 1 and different → deleting the only letter gives an empty word: answer 0.', 's is already a prefix of t → no deletion is needed and the answer is s.length.', 'The deletion is the last letter of s → the scan ends because s ran out.', 'With 100,000 letters each, trying every deletion is too slow; one pass is needed.'],
    mistakes: ['Deleting from t as well as s; only s may be edited.', 'Moving j on the deletion step, which skips a letter of t.', 'Returning i instead of j, which counts the deleted letter.'],
    hints: ['Before the first mismatch, can a deletion ever help?', 'At the first mismatch, which single letter could you delete to have a chance of matching t[j]?'],
    interview: 'State the greedy argument: deleting before the mismatch breaks the matched prefix, deleting after it cannot fix it. Then the two-pointer scan is one pass. Mention that the generalisation to k deletions keeps a counter instead of a flag.',
  },
  examples: [
    { name: 'One extra letter in s', raw: { s: 'plant', t: 'pant' }, why: 'The mismatch at l is fixed by deleting it, and the rest matches: answer 4.' },
    { name: 'Second mismatch stops the scan', raw: { s: 'stoxne', t: 'stony' }, why: 'Deleting x fixes the first mismatch, then e against y is a second one: answer 4.' },
    { name: 'Single letters that differ', raw: { s: 'a', t: 'b' }, why: 'The smallest case: deleting the only letter leaves an empty word, so the answer is 0.' },
    { name: 's runs out first', raw: { s: 'ab', t: 'abc' }, why: 's is already a prefix of t; no deletion is used and the answer is 2.' },
  ],
  generate(rand) {
    const letters = rand() < 0.5 ? 'ab' : 'abc';
    const t = randWord(rand, randInt(rand, 1, MAX_LEN), letters);
    if (rand() < 0.5) {
      const at = randInt(rand, 0, t.length);
      const s = (t.substring(0, at) + randWord(rand, 1, letters) + t.substring(at)).substring(0, MAX_LEN);
      return { s, t };
    }
    return { s: randWord(rand, randInt(rand, 1, MAX_LEN), letters), t };
  },
});
