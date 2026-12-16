import type { Parsed } from '../../../types.js';
import { textViz, wordList, type TextRow } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly strs: string[];
}

const MAX_STRS = 4;
const MAX_TOTAL = 10;

const header = solveNote(
  'returns the alphabetically largest string that can be read around the loop after choosing each piece\'s direction and one cut',
  'strs, the pieces of the loop in their fixed order',
  'A plain function is enough: a list of words in, one string out.',
  'Choosing the best rotation of a circular sequence, with a free choice per piece.',
);

const rev = (s: string): string => [...s].reverse().join('');

export const splitConcatenatedStrings = problem<In, string>({
  id: 'split-concatenated-strings',
  title: 'Split Concatenated Strings',
  source: restCredit(692, 'Split Concatenated Strings', [
    tufPage('split-concatenated-strings', 'Split Concatenated Strings'),
    doocs(555, 'Split Concatenated Strings'),
    leetcode('split-concatenated-strings', 555, 'Split Concatenated Strings'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0692'],
  fields: [{ name: 'strs', label: 'Pieces', hint: `1 to ${S(MAX_STRS)} lowercase words separated by commas or spaces, ${S(MAX_TOTAL)} letters in all at most.` }],
  limits: `1 to ${S(MAX_STRS)} pieces, ${S(MAX_TOTAL)} letters in total at most. (The original allows up to 1000 letters in total; ten keeps every direction choice and cut of the brute force on screen.)`,
  parse(raw): Parsed<In> {
    const w = wordList(raw['strs'], 'strs', { min: 1, max: MAX_STRS, maxLen: MAX_TOTAL });
    if (!w.ok) return w;
    const total = w.input.reduce((a, s) => a + s.length, 0);
    if (total > MAX_TOTAL) return err('strs', `${S(total)} letters in total is over the limit of ${S(MAX_TOTAL)}.`);
    return { ok: true, input: { strs: w.input } };
  },
  oracle({ strs }) {
    const out: string[] = [];
    for (let m = 0; m < 2 ** strs.length; m++) {
      const loop = strs.map((s, k) => (Math.floor(m / 2 ** k) % 2 === 1 ? rev(s) : s)).join('');
      const twice = loop + loop;
      for (let c = 0; c < loop.length; c++) out.push(twice.substring(c, c + loop.length));
    }
    out.sort();
    return out[out.length - 1] ?? '';
  },
  format: (o) => o,
  pic(v, input) {
    const rows: TextRow[] = [];
    if (typeof v['loop'] === 'string') {
      const cut = typeof v['cut'] === 'number' && v['cut'] < v['loop'].length ? [v['cut']] : [];
      rows.push({ label: 'loop', text: v['loop'], hot: cut });
    } else if (typeof v['piece'] === 'string' && v['piece'] !== '') {
      const j = typeof v['j'] === 'number' && v['j'] < v['piece'].length ? [v['j']] : [];
      rows.push({ label: 'piece', text: v['piece'], hot: j });
      if (typeof v['rest'] === 'string' && v['rest'] !== '') rows.push({ label: 'rest', text: v['rest'] });
    } else {
      input.strs.forEach((s, k) => rows.push({ label: `strs[${S(k)}]`, text: s }));
    }
    if (typeof v['cand'] === 'string' && v['cand'] !== '') rows.push({ label: 'cand', text: v['cand'] });
    if (typeof v['best'] === 'string' && v['best'] !== '') rows.push({ label: 'best', text: v['best'], done: [...v['best']].map((_, k) => k) });
    return textViz(rows, 'letters, by position');
  },
  brute: {
    name: 'Every direction choice, every cut',
    idea: 'Each piece can be kept or reversed, so there are 2^k ways to build the loop. For each loop, cut it at every position and read the rotation; keep the alphabetically largest string over all of them.',
    watch: ['mask', 'k', 'loop', 'cut', 'cand', 'best'],
    listing: `function solve({ strs }) {
  let best = '';
  let mask = 0;
  let loop = '';
  let k = 0;
  let cut = 0;
  let cand = '';
  for (mask = 0; mask < (1 << strs.length); mask++) {
    loop = '';
    for (k = 0; k < strs.length; k++) {
      if ((mask >> k) & 1) {
        loop += strs[k].split('').reverse().join('');
      } else {
        loop += strs[k];
      }
    }
    for (cut = 0; cut < loop.length; cut++) {
      cand = loop.slice(cut) + loop.slice(0, cut);
      if (cand > best) {
        best = cand;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best as the empty string, smaller than any real answer.', 'Every candidate has at least one letter, so the first one replaces it.', 'The empty string sorts before every non-empty string.', 'Seeding with the first rotation would need that rotation built outside the loops.', 'A running maximum of strings.'),
      N(3, 'Declares mask, whose bits say which pieces are reversed.', 'Bit k set means piece k is read backwards in this loop.', 'Counting mask from 0 to 2^k − 1 visits every combination once.', 'A recursive choice per piece does the same with more calls.', 'Enumerating subsets with a bitmask.'),
      N(4, 'Declares loop, the joined string for the current direction choice.', 'The cut is made on this loop, so it is built once per mask.', 'It is reset and rebuilt for every mask.', 'Building it inside the cut loop would repeat the work.', 'Building a candidate before scoring its variants.'),
      N(5, 'Declares k, the index of the piece being added.', 'Declared before the loops so the trace can show it at every step.', 'The inner for loop sets it from 0.', 'Declaring it in the for header hides it between loops.', 'Loop counters shown in a trace.'),
      N(6, 'Declares cut, the position where the loop is opened.', 'Every position is a possible start of the final string.', 'The cut loop sets it from 0.', 'Declaring it inside the loop is fine in real code.', 'Loop counters shown in a trace.'),
      N(7, 'Declares cand, the string read from the current cut.', 'It is compared with best after every cut.', 'Overwritten for each cut.', 'Comparing the expression directly would hide the candidate.', 'Holding the candidate being judged.'),
      N(8, 'Goes through every combination of kept and reversed pieces.', 'The best answer may need any mix of directions, so all are tried.', '1 << strs.length is 2 to the power of the number of pieces.', 'Picking each piece\'s larger direction first is the shortcut the fast version uses.', 'Exhaustive search over on/off choices.'),
      N(9, 'Empties loop before building it for this mask.', 'Each mask builds a fresh loop from scratch.', 'Assigning the empty string clears the old one.', 'Using an array and join would also work.', 'Resetting an accumulator per outer pass.'),
      N(10, 'Adds the pieces one by one, in their fixed order.', 'The order of pieces never changes; only their direction does.', 'k runs over every piece index.', 'Mapping and joining does it in one line but hides each step.', 'Assembling a string from parts.'),
      N(11, 'Checks whether bit k of mask asks for piece k reversed.', 'The bits of mask encode one direction choice per piece.', 'Shifting right by k and masking with 1 reads bit k.', 'Dividing by 2^k and taking the remainder reads the same bit.', 'Reading one flag from a bitmask.'),
      N(12, 'Adds piece k backwards.', 'This mask chose the reversed direction for piece k.', 'split, reverse and join turn the piece around.', 'A manual loop from the last letter does the same.', 'Reversing a string in JavaScript.'),
      N(14, 'Adds piece k as written.', 'This mask chose the original direction for piece k.', 'Plain string concatenation.', 'Nothing simpler adds a piece unchanged.', 'Assembling a string from parts.'),
      N(17, 'Tries every position as the place to open the loop.', 'The answer starts wherever the cut is, so every start is a candidate.', 'cut runs from 0 to the last letter.', 'Doubling the loop and taking windows is the same idea.', 'Enumerating the rotations of a circular string.'),
      N(18, 'Reads the loop starting at cut and wrapping round.', 'After the cut, the string runs to the end and then from the start.', 'slice(cut) is the tail, slice(0, cut) the head; tail comes first.', 'Doubling the string and taking a window gives the same text.', 'Rotating a string.'),
      N(19, 'Checks whether this rotation beats the best so far.', 'The answer is the alphabetically largest string.', 'JavaScript compares strings letter by letter, as a dictionary does.', 'localeCompare also works but is slower and locale-dependent.', 'Keeping a lexicographic maximum.'),
      N(20, 'Records this rotation as the best.', 'It is the largest string seen so far.', 'A plain assignment over the old best.', 'Keeping mask and cut instead would let the string be rebuilt later.', 'Updating a running maximum.'),
      N(24, 'Returns the largest string found.', 'Every direction choice and every cut has been tried.', 'best holds the maximum rotation.', 'Returning the cut position would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^k · n²)', space: 'O(n)', reason: 'There are 2^k direction choices for k pieces; each loop of n letters has n cuts, and each cut builds and compares an n-letter string.' },
  },
  optimal: {
    name: 'Larger direction for every piece, then cut inside one',
    idea: 'Whatever the cut, every piece the cut does not touch is read whole, so it should face its larger direction. Turn each piece to the larger of itself and its reverse. Then, for each piece i, try both of its directions and every cut inside it: the answer is the cut piece\'s tail, the other pieces in loop order, then its head.',
    watch: ['i', 'j', 'piece', 'rest', 'cand', 'best', 'big'],
    listing: `function solve({ strs }) {
  const big = [];
  let i = 0;
  let j = 0;
  let rest = '';
  let piece = '';
  let cand = '';
  let best = '';
  for (i = 0; i < strs.length; i++) {
    piece = strs[i].split('').reverse().join('');
    big.push(piece > strs[i] ? piece : strs[i]);
  }
  for (i = 0; i < strs.length; i++) {
    rest = big.slice(i + 1).join('') + big.slice(0, i).join('');
    for (piece of [big[i], big[i].split('').reverse().join('')]) {
      for (j = 0; j < piece.length; j++) {
        cand = piece.slice(j) + rest + piece.slice(0, j);
        if (cand > best) {
          best = cand;
        }
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates big, each piece turned to its larger direction.', 'A piece that is not cut is read whole, so its larger direction always helps.', 'One entry per piece, filled in the first loop.', 'Changing strs in place would alter the caller\'s data.', 'Normalising parts before combining them.'),
      N(3, 'Declares i, the index of the current piece.', 'Declared before both loops so the trace shows it everywhere.', 'Each for loop sets it from 0.', 'Two separate loop variables would add a name without meaning.', 'Loop counters shown in a trace.'),
      N(4, 'Declares j, the cut position inside the chosen piece.', 'The cut can fall anywhere inside the piece being opened.', 'The innermost loop sets it from 0.', 'Declaring it inside the loop is tidier in real code.', 'Loop counters shown in a trace.'),
      N(5, 'Declares rest, the other pieces read in loop order.', 'After the cut piece\'s tail comes every other piece, starting with the next one.', 'Rebuilt once per cut piece.', 'Rebuilding it for every cut would repeat the same work.', 'Hoisting work out of an inner loop.'),
      N(6, 'Declares piece, the direction of the cut piece being tried.', 'The cut piece is not read whole, so both its directions must be tried.', 'It is set by the loops below.', 'Naming the two directions separately would double the inner loop.', 'Holding the current variant of a part.'),
      N(7, 'Declares cand, the string read from the current cut.', 'It is compared with best after every cut.', 'Overwritten for each cut.', 'Comparing the expression directly would hide it from the trace.', 'Holding the candidate being judged.'),
      N(8, 'Starts best as the empty string, below every real answer.', 'The first candidate always replaces it.', 'The empty string sorts before every non-empty string.', 'Seeding with big joined is also valid and slightly faster.', 'A running maximum of strings.'),
      N(9, 'Visits each piece to choose its better direction.', 'Every uncut piece will appear whole, facing the larger way.', 'i runs over every piece.', 'A map with a callback does the same in one line.', 'Normalising every element in a pass.'),
      N(10, 'Builds the reverse of piece i.', 'Both directions are compared to keep the larger one.', 'split, reverse and join turn the piece around.', 'A manual backwards loop gives the same string.', 'Reversing a string in JavaScript.'),
      N(11, 'Keeps the larger of the piece and its reverse.', 'A larger piece read whole can only make the final string larger.', 'The ternary picks the alphabetically larger one.', 'Keeping the smaller would throw away better answers.', 'Greedy choice per independent part.'),
      N(13, 'Picks each piece in turn as the one the cut falls inside.', 'The cut always falls inside some piece (or at its start), so this covers every cut.', 'i runs over every piece again.', 'Trying cuts on the joined loop would lose track of which piece is open.', 'Trying each part as the special one.'),
      N(14, 'Joins the other pieces in loop order after piece i.', 'Reading from the cut, the pieces after i come first, then those before i.', 'slice(i + 1) then slice(0, i), each joined.', 'Rotating the array first does the same with more copying.', 'Reading a circular list from a given point.'),
      N(15, 'Tries piece i in its larger direction and then its reverse.', 'Once cut, the larger direction is no longer always best, so both are tried.', 'The loop walks a two-item array of the two directions.', 'Only trying big[i] misses answers whose best tail comes from the other direction.', 'Trying both variants of the one special part.'),
      N(16, 'Tries every cut position inside this piece.', 'The best starting letter may be anywhere in the piece.', 'j runs from 0 to the piece\'s last letter.', 'Jumping straight to the largest letter misses ties that differ later.', 'Enumerating cut points within one part.'),
      N(17, 'Reads the loop from the cut: tail, other pieces, head.', 'That is exactly the string the cut produces with this direction.', 'slice(j) is the tail, slice(0, j) the head.', 'Building the whole loop and rotating it costs the same but is less direct.', 'Rotating a circular string at a cut.'),
      N(18, 'Checks whether this string beats the best so far.', 'The answer is the alphabetically largest string.', 'String comparison works letter by letter.', 'localeCompare also works but depends on the locale.', 'Keeping a lexicographic maximum.'),
      N(19, 'Records this string as the best.', 'It is the largest seen so far.', 'A plain assignment.', 'Keeping i, j and the direction would let it be rebuilt later.', 'Updating a running maximum.'),
      N(24, 'Returns the largest string found.', 'Every piece, both its directions and every cut in it have been tried.', 'best holds the answer.', 'Returning big joined would ignore the cut.', 'The end of a structured search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n is the total number of letters: there are about 2n cuts in all (each letter, two directions), and each builds and compares an n-letter string. The pieces and strings take O(n) memory.' },
  },
  teaching: {
    statement: 'You are given some lowercase words in a fixed order. Join them into a loop, choosing for each word whether to keep it or reverse it. Then cut the loop at any one point and read it all the way round from there. Return the alphabetically largest string you can get.',
    inputFormat: 'strs: one or more lowercase words, separated by commas or spaces. Their order is fixed.',
    outputFormat: 'One string: the alphabetically largest result of choosing directions and a cut.',
    intuition: 'Only one word is cut; every other word is read whole, so it should face whichever way is larger. For the cut word both directions are possible, because its tail starts the answer and its head ends it. So fix the other words greedily and search only inside one word at a time.',
    bruteForce: 'Try all 2^k direction choices, and for each loop every cut point: O(2^k · n²) for k words and n letters.',
    optimal: 'Turn every word to its larger direction, then for each word i, each of its two directions and each cut inside it, form tail + other words + head and keep the largest: O(n²).',
    edgeCases: ['A single one-letter word → the answer is that letter.', 'A single word → the answer is its best rotation in either direction.', 'A word that reads the same both ways (a palindrome) has only one direction.', 'Equal largest letters in several places: the cut that wins is decided by later letters.'],
    mistakes: ['Only trying the larger direction for the cut word too.', 'Putting the pieces before i first when building the rest, instead of those after i.', 'Only cutting at word boundaries.', 'Comparing strings by length instead of alphabetically.'],
    hints: ['How many words does the cut actually split? How should every other word face?', 'Why might the word that gets cut need its smaller direction?'],
    interview: 'Start from the 2^k brute force, then argue that uncut words are read whole so the larger direction is always right for them. That leaves one cut word, two directions and its cut points: O(n²) over the total length.',
  },
  examples: [
    { name: 'Both words turned round', raw: { strs: 'bad, eg' }, why: 'Both words face their larger way, "dab" and "ge"; opening the loop just before the "g" gives "gedab".' },
    { name: 'The cut word needs its smaller side', raw: { strs: 'zaz, b, za' }, why: 'Whole, "za" beats "az", but as the cut word it is used as "az": cutting after its "a" gives "z" + "zaz" + "b" + "a" = "zzazba".' },
    { name: 'One letter', raw: { strs: 'q' }, why: 'The smallest case: one word of one letter, so the answer is "q".' },
    { name: 'Palindrome and a plain word', raw: { strs: 'aba, cab' }, why: '"aba" reads the same both ways; "cab" faces its larger way as "cab", and the best cut starts at its "c".' },
  ],
  generate(rand) {
    const k = randInt(rand, 1, MAX_STRS);
    const words: string[] = [];
    let left = MAX_TOTAL;
    for (let w = 0; w < k && left > 0; w++) {
      const len = randInt(rand, 1, Math.min(4, left - (k - w - 1) > 0 ? left - (k - w - 1) : 1));
      let s = '';
      for (let c = 0; c < len; c++) s += 'abcz'[randInt(rand, 0, 3)];
      words.push(s);
      left -= len;
    }
    return { strs: words.join(', ') };
  },
});
