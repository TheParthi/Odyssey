import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 9;

const header = solveNote(
  'returns the shortest encoding of s using count[part] blocks, the alphabetically first one when several are equally short',
  's',
  'A plain function is enough: one string comes in and one string goes out.',
  'Compressing text by repeats, and any "best way to cut and bracket a string" interval problem.',
);

/** Shorter, or as short and alphabetically first (plain string order: digits and "[" come before letters). */
function beats(x: string, y: string): boolean {
  return x.length < y.length || (x.length === y.length && x < y);
}

function draw(v: Vars, input: In): Viz {
  const s = input.s;
  if (Array.isArray(v['dp'])) {
    const dp = v['dp'] as unknown[][];
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    const j = typeof v['j'] === 'number' ? v['j'] : -1;
    const cells = s.split('').map((_, r) => s.split('').map((__, c) => {
      const x = dp[r]?.[c];
      return typeof x === 'string' ? x : '';
    }));
    return gridViz(cells, {
      rowLabels: s.split('').map((ch, r) => `from ${S(r)} (${ch})`),
      colLabels: s.split('').map((ch, c) => `to ${S(c)} (${ch})`),
      current: i >= 0 && j >= 0 && i < s.length && j < s.length ? [i, j] : null,
      depsLabel: 'the piece s[i..j] being encoded',
    });
  }
  const t = typeof v['t'] === 'string' ? v['t'] : s;
  const rows = [[...t]];
  const labels = ['piece'];
  if (typeof v['best'] === 'string') {
    rows.push([...v['best']]);
    labels.push('best so far');
  }
  const width = Math.max(1, ...rows.map((r) => r.length));
  const cells = rows.map((r) => Array.from({ length: width }, (_, k) => r[k] ?? ''));
  const p = typeof v['p'] === 'number' ? v['p'] : 0;
  const r = typeof v['r'] === 'number' ? v['r'] : 0;
  const tones = cells.map((row, k) => row.map((_, c) => (k === 0 && c < p * r ? ('on' as const) : ('plain' as const))));
  return gridViz(cells, {
    tones,
    rowLabels: labels,
    colLabels: Array.from({ length: width }, (_, k) => S(k)),
    depsLabel: 'the repeated block being tried',
  });
}

export const encodeStringWithShortestLength = problem<In, string>({
  id: 'encode-string-with-shortest-length',
  title: 'Encode String With Shortest Length',
  source: restCredit(533, 'Encode String With Shortest Length', [
    tufPage('encode-string-with-shortest-length', 'Encode String With Shortest Length'),
    doocs(471, 'Encode String with Shortest Length'),
    leetcode('encode-string-with-shortest-length', 471, 'Encode String with Shortest Length'),
  ]),
  family: 'dp',
  catalogueIds: ['t0533'],
  fields: [{ name: 's', label: 'Text s', hint: `1 to ${S(MAX_LEN)} lowercase letters a–z, no spaces.` }],
  limits: `1–${S(MAX_LEN)} lowercase letters. (The original allows 150; nine keeps the plain recursion within the step budget.)`,
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').trim();
    if (s === '') return err('s', 'Enter the text to encode: 1 or more lowercase letters.');
    if (!/^[a-z]+$/.test(s)) return err('s', 'Use only lowercase letters a–z, with no spaces, digits or brackets.');
    if (s.length > MAX_LEN) return err('s', `${S(s.length)} letters is over the limit of ${S(MAX_LEN)}.`);
    return { ok: true, input: { s } };
  },
  oracle({ s }) {
    const memo = new Map<string, Set<string>>();
    const all = (t: string): Set<string> => {
      const known = memo.get(t);
      if (known !== undefined) return known;
      const out = new Set<string>([t]);
      for (let k = 1; k < t.length; k++) {
        const left = all(t.slice(0, k));
        const right = all(t.slice(k));
        for (const a of left) for (const b of right) out.add(a + b);
      }
      for (let p = 1; p < t.length; p++) {
        if (t.length % p !== 0 || t !== t.slice(0, p).repeat(t.length / p)) continue;
        for (const x of all(t.slice(0, p))) {
          const block = `${S(t.length / p)}[${x}]`;
          if (block.length < t.length) out.add(block);
        }
      }
      memo.set(t, out);
      return out;
    };
    let best = s;
    for (const e of all(s)) if (beats(e, best)) best = e;
    return best;
  },
  format: (o) => o,
  pic: draw,
  brute: {
    name: 'Choose the first piece, recurse on the rest',
    idea: 'An encoding starts either with the plain first letter or with a block r[unit] covering the first r · p letters. Try every such first piece (a block only if it is shorter than the letters it covers), encode the rest the same way, and keep the best result.',
    watch: ['t', 'p', 'r', 'block', 'c', 'best'],
    listing: `function solve({ s }) {
  function enc(t) {
    if (t.length === 0) {
      return '';
    }
    let best = t[0] + enc(t.slice(1));
    let block = '';
    let c = '';
    for (let p = 1; p * 2 <= t.length; p++) {
      for (let r = 2; r * p <= t.length; r++) {
        if (t.slice(0, r * p) !== t.slice(0, p).repeat(r)) {
          break;
        }
        block = r + '[' + enc(t.slice(0, p)) + ']';
        if (block.length < r * p) {
          c = block + enc(t.slice(r * p));
          if (c.length < best.length || (c.length === best.length && c < best)) {
            best = c;
          }
        }
      }
    }
    return best;
  }
  return enc(s);
}`,
    notes: [
      header,
      N(2, 'Declares enc(t): the best encoding of the text t.', 'The rest of the text after the first piece is the same question, only shorter.', 'One parameter: the text still to encode.', 'Passing start and end indices into s avoids copying but reads worse.', 'Recursion on a suffix.'),
      N(3, 'Checks whether nothing is left to encode.', 'An empty text encodes to the empty string.', 't.length equal to 0.', 'Stopping at one letter needs the same answer written twice.', 'The base case of a suffix recursion.'),
      N(4, 'Returns the empty string.', 'The caller adds its own first piece in front.', 'An empty string literal.', 'Returning null would need checks in every caller.', 'The neutral value of string joining.'),
      N(6, 'Starts best as "first letter written plainly + best encoding of the rest".', 'Writing the first letter as is always works, so it is a safe first candidate.', 'Concatenates t[0] with enc(t.slice(1)).', 'Starting best as t itself is also valid but is never better than this.', 'Seeding a search with an always-valid choice.'),
      N(7, 'Declares block, the bracketed piece being tried.', 'It is watched on every step, so it is declared before the loops.', 'Starts as the empty string.', 'A const inside the loop would hide it between passes.', 'A scratch variable for a candidate.'),
      N(8, 'Declares c, a full candidate: block plus the rest.', 'Each candidate is compared with best.', 'Starts as the empty string.', 'Building it inside the comparison would compute it twice.', 'A scratch variable for a candidate.'),
      N(9, 'Tries every unit length p that can repeat at least twice.', 'A block needs a unit that appears two or more times in a row.', 'p runs while 2 · p fits in t.', 'Trying p up to t.length allows one copy only, which never saves letters.', 'Enumerating periods of a prefix.'),
      N(10, 'Tries every repeat count r for this unit, 2 and up.', 'Each count covers a different prefix of t, r · p letters long.', 'r grows while r · p fits in t.', 'Only the longest run could be tried, but a shorter run can leave a better rest.', 'Enumerating run lengths.'),
      N(11, 'Checks whether the first r · p letters really are the unit repeated r times.', 'If the run breaks at r, every larger r breaks too.', 'Compares the prefix with unit.repeat(r).', 'Checking letter by letter is faster but longer to write.', 'Validating a periodic prefix.'),
      N(12, 'Stops trying larger counts for this unit.', 'The repeat already failed, so longer runs fail as well.', 'break leaves the r loop.', 'continue would test counts that cannot work.', 'Cutting a loop at the first failure.'),
      N(14, 'Builds the block r[encoding of the unit].', 'The unit itself may compress further, so it is encoded the best way.', 'r, a bracket, enc(unit) and a closing bracket, joined.', 'Writing the unit plainly would miss nested encodings.', 'Building a nested candidate.'),
      N(15, 'Checks that the block is shorter than the letters it covers.', 'The rules only allow encoding that saves space; "3[a]" for "aaa" is not allowed.', 'block.length must be below r · p.', 'Allowing equal length would turn ties like "aaaa" into "4[a]".', 'Enforcing "encode only when shorter".'),
      N(16, 'Builds the full candidate: the block plus the best encoding of the rest.', 'The letters after the block are encoded independently.', 'Concatenates block and enc(t.slice(r · p)).', 'Encoding the rest plainly would miss later repeats.', 'Combining a choice with a recursive answer.'),
      N(17, 'Checks whether the candidate beats best: shorter, or as short and alphabetically first.', 'Shortest is the goal; the alphabetical rule makes the answer unique.', 'Length first, then plain string order (digits and "[" sort before letters).', 'Comparing length only would let the order of the loops decide ties.', 'A two-key comparison.'),
      N(18, 'Keeps the candidate as the new best.', 'It is the best encoding of t found so far.', 'best takes the candidate c.', 'Collecting every candidate and sorting later uses more memory.', 'Updating a running best.'),
      N(23, 'Returns the best encoding of t.', 'Every first piece has been tried.', 'best holds the winner.', 'Returning its length only would lose the text.', 'Ending a recursive step with its best value.'),
      N(25, 'Encodes the whole text.', 'That is the question.', 'enc(s) runs the whole search.', 'Encoding from the end works the same way.', 'Kicking off the recursion.'),
    ],
    complexity: { time: 'O(exponential)', space: 'O(n)', reason: 'The same suffixes and units are encoded again and again, so the number of calls grows exponentially for repetitive text; the stack is at most n deep.' },
  },
  better: {
    name: 'Same recursion, remembering each text',
    idea: 'enc(t) only depends on the text t, and the same suffixes and units come up again and again. Store each finished answer in a map keyed by the text and return it at once on the next request.',
    watch: ['t', 'p', 'r', 'block', 'c', 'best', 'memo'],
    listing: `function solve({ s }) {
  const memo = new Map();
  function enc(t) {
    if (t.length === 0) {
      return '';
    }
    if (memo.has(t)) {
      return memo.get(t);
    }
    let best = t[0] + enc(t.slice(1));
    let block = '';
    let c = '';
    for (let p = 1; p * 2 <= t.length; p++) {
      for (let r = 2; r * p <= t.length; r++) {
        if (t.slice(0, r * p) !== t.slice(0, p).repeat(r)) {
          break;
        }
        block = r + '[' + enc(t.slice(0, p)) + ']';
        if (block.length < r * p) {
          c = block + enc(t.slice(r * p));
          if (c.length < best.length || (c.length === best.length && c < best)) {
            best = c;
          }
        }
      }
    }
    memo.set(t, best);
    return best;
  }
  return enc(s);
}`,
    notes: [
      header,
      N(2, 'Makes memo, a map from a text to its best encoding.', 'Each distinct text is then solved only once.', 'A Map keyed by the text itself.', 'Keying by (start, end) indices into s saves the string keys but needs s to be the only source of texts.', 'Top-down dynamic programming with a hash map.'),
      N(3, 'Declares enc(t): the best encoding of the text t.', 'The state is the same as in the plain recursion; only the caching is new.', 'One parameter: the text to encode.', 'Changing the state would change what each map entry means.', 'Any recursion whose calls repeat with the same arguments.'),
      N(4, 'Checks whether nothing is left to encode.', 'An empty text encodes to the empty string.', 't.length equal to 0.', 'Storing "" in the map would also work.', 'The base case of a suffix recursion.'),
      N(5, 'Returns the empty string.', 'The caller adds its own first piece in front.', 'An empty string literal.', 'Returning null would need checks in every caller.', 'The neutral value of string joining.'),
      N(7, 'Checks whether this text was already encoded.', 'Suffixes and units repeat across different branches.', 'memo.has(t) asks the map.', 'Using memo.get and testing for undefined is the same.', 'The cache lookup of memoised recursion.'),
      N(8, 'Returns the stored encoding.', 'The whole search for this text was done earlier.', 'memo.get(t) reads the map.', 'Recomputing gives the same text, slower.', 'A cache hit in memoised recursion.'),
      N(10, 'Starts best as the plain first letter + the best encoding of the rest.', 'Writing the first letter as is always works.', 'Concatenates t[0] with enc(t.slice(1)).', 'Starting best as t itself is valid but never better.', 'Seeding a search with an always-valid choice.'),
      N(11, 'Declares block, the bracketed piece being tried.', 'It is watched on every step, so it is declared before the loops.', 'Starts as the empty string.', 'A const inside the loop would hide it between passes.', 'A scratch variable for a candidate.'),
      N(12, 'Declares c, a full candidate.', 'Each candidate is compared with best.', 'Starts as the empty string.', 'Building it inside the comparison would compute it twice.', 'A scratch variable for a candidate.'),
      N(13, 'Tries every unit length p that can repeat at least twice.', 'A block needs a unit seen two or more times in a row.', 'p runs while 2 · p fits in t.', 'Longer units cannot repeat inside t.', 'Enumerating periods of a prefix.'),
      N(14, 'Tries every repeat count r, 2 and up.', 'Each count covers a different prefix, r · p letters long.', 'r grows while r · p fits in t.', 'Only the longest run could miss a better rest.', 'Enumerating run lengths.'),
      N(15, 'Checks whether the first r · p letters are the unit repeated r times.', 'Once the run breaks, larger counts break too.', 'Compares the prefix with unit.repeat(r).', 'A letter-by-letter check is faster but longer.', 'Validating a periodic prefix.'),
      N(16, 'Stops trying larger counts for this unit.', 'They cannot match either.', 'break leaves the r loop.', 'continue would test counts that cannot work.', 'Cutting a loop at the first failure.'),
      N(18, 'Builds the block r[encoding of the unit].', 'The unit may compress further; its encoding may already be stored.', 'r, brackets and enc(unit), joined.', 'Writing the unit plainly would miss nested encodings.', 'Building a nested candidate.'),
      N(19, 'Checks that the block is shorter than the letters it covers.', 'Encoding is only allowed when it saves space.', 'block.length below r · p.', 'Allowing equal length would turn "aaaa" into "4[a]".', 'Enforcing "encode only when shorter".'),
      N(20, 'Builds the candidate: the block plus the best encoding of the rest.', 'The letters after the block are encoded independently.', 'Concatenates block and enc(t.slice(r · p)).', 'Encoding the rest plainly would miss later repeats.', 'Combining a choice with a recursive answer.'),
      N(21, 'Checks whether the candidate is shorter, or as short and alphabetically first.', 'Shortest is the goal; the alphabetical rule makes the answer unique.', 'Length first, then plain string order.', 'Length alone would let loop order decide ties.', 'A two-key comparison.'),
      N(22, 'Keeps the candidate as the new best.', 'It is the best encoding of t so far.', 'best takes the candidate c.', 'Sorting all candidates later uses more memory.', 'Updating a running best.'),
      N(27, 'Stores the answer for this text.', 'Every later request for t returns at once.', 'memo.set(t, best).', 'Storing before the loops finish would save a half-finished answer.', 'Filling the cache.'),
      N(28, 'Returns the best encoding of t.', 'The caller builds on it.', 'best holds the winner.', 'Returning memo.get(t) is the same value.', 'Ending a memoised call.'),
      N(30, 'Encodes the whole text.', 'That is the question.', 'enc(s) fills the map as it goes.', 'A bottom-up table fills every piece; that is the next approach.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n⁴ log n)', space: 'O(n³)', reason: 'Every text asked for is a piece of s, so there are O(n²) states; each tries O(n log n) (unit, count) pairs with O(n) string work per pair. The map holds O(n²) texts of up to n letters.' },
  },
  optimal: {
    name: 'Bottom-up over pieces, shortest first',
    idea: 'dp[i][j] = best encoding of s[i..j]. Fill pieces by length: a piece is best written as itself, as the best left part + best right part for some cut, or as count[best unit] if it is a unit repeated. Shorter pieces are always ready when a longer one needs them.',
    watch: ['len', 'i', 'j', 'k', 'p', 't', 'c', 'best', 'dp'],
    listing: `function solve({ s }) {
  const n = s.length;
  const dp = s.split('').map(() => new Array(n).fill(''));
  let j = 0;
  let t = '';
  let best = '';
  let c = '';
  for (let len = 1; len <= n; len++) {
    for (let i = 0; i + len <= n; i++) {
      j = i + len - 1;
      t = s.slice(i, j + 1);
      best = t;
      for (let k = i; k < j; k++) {
        c = dp[i][k] + dp[k + 1][j];
        if (c.length < best.length || (c.length === best.length && c < best)) {
          best = c;
        }
      }
      for (let p = 1; p * 2 <= len; p++) {
        if (len % p === 0 && t === t.slice(0, p).repeat(len / p)) {
          c = len / p + '[' + dp[i][i + p - 1] + ']';
          if (c.length < len && (c.length < best.length || (c.length === best.length && c < best))) {
            best = c;
          }
        }
      }
      dp[i][j] = best;
    }
  }
  return dp[0][n - 1];
}`,
    notes: [
      header,
      N(2, 'Reads n, the length of s.', 'The table is n by n.', 'The length of the text.', 's.length everywhere works but reads worse.', 'Naming a size used many times.'),
      N(3, 'Makes dp, an n × n table of strings; dp[i][j] will hold the best encoding of s[i..j].', 'Every piece of s is solved once and reused by longer pieces.', 'One fresh row of n empty strings per letter.', 'A map keyed by the piece text is the top-down version.', 'Interval dynamic programming.'),
      N(4, 'Declares j, the right end of the current piece.', 'It is watched on every step, so it is declared before the loops.', 'Starts at 0; set from i and len.', 'A const inside the loop would hide it between passes.', 'Declaring a loop variable early.'),
      N(5, 'Declares t, the text of the current piece.', 'Its letters are compared with repeated units.', 'Starts as the empty string.', 'Slicing again in every check repeats the work.', 'A scratch variable for the current state.'),
      N(6, 'Declares best, the best encoding found for the current piece.', 'Every candidate is compared with it.', 'Starts as the empty string; reset per piece.', 'Writing straight into dp[i][j] works too but hides the running best.', 'A running best per state.'),
      N(7, 'Declares c, the candidate being compared.', 'Both cut candidates and block candidates go through it.', 'Starts as the empty string.', 'Two separate names would make the steps longer to read.', 'A scratch variable for a candidate.'),
      N(8, 'Takes the piece lengths from 1 up to n.', 'A piece only uses shorter pieces, so short ones must be done first.', 'len runs from 1 to n.', 'Going by start index from right to left also gives a valid order.', 'The length-order of interval dynamic programming.'),
      N(9, 'Takes every start i where a piece of this length fits.', 'Each start gives a different piece.', 'i runs while i + len stays within n.', 'Looping over the end instead is the same.', 'Enumerating intervals of one length.'),
      N(10, 'Sets j, the last index of the piece.', 'The piece is s[i..j], inclusive.', 'j = i + len - 1.', 'Half-open ends (j exclusive) work with every index shifted.', 'Converting a length to an end index.'),
      N(11, 'Reads the piece\'s letters into t.', 'They are the "write it as is" candidate and are checked for repeats.', 's.slice(i, j + 1).', 'Comparing indices letter by letter avoids the copy.', 'Taking a substring for a state.'),
      N(12, 'Starts best as the piece written plainly.', 'Writing letters as they are is always allowed.', 'best takes the plain text t.', 'Starting at Infinity-like markers needs a string stand-in.', 'Seeding a state with an always-valid answer.'),
      N(13, 'Tries every cut point k inside the piece.', 'The best encoding may be the best left part followed by the best right part.', 'k runs from i to j - 1; left is s[i..k], right is s[k + 1..j].', 'Cutting only after the first token is the recursion\'s view; any cut gives the same best.', 'Splitting an interval in two.'),
      N(14, 'Joins the best encodings of the two parts.', 'Both are shorter pieces, already in the table.', 'dp[i][k] + dp[k + 1][j].', 'Re-encoding the parts here would repeat earlier work.', 'Combining two subproblem answers.'),
      N(15, 'Checks whether the joined text is shorter, or as short and alphabetically first.', 'Shortest wins; the alphabetical rule makes the answer unique.', 'Length first, then plain string order (digits and "[" before letters).', 'Length alone would let the cut order decide ties.', 'A two-key comparison.'),
      N(16, 'Keeps the joined text as the new best.', 'It is the best way found to write this piece so far.', 'best takes the candidate c.', 'Storing all candidates and sorting later uses more memory.', 'Updating a running best.'),
      N(19, 'Tries every unit length p that could repeat at least twice.', 'The piece may be one unit repeated, written as a block.', 'p runs while 2 · p fits in len.', 'Only the shortest period is usually enough, but trying all is simpler to trust.', 'Enumerating possible periods.'),
      N(20, 'Checks whether p divides the length and the piece is that unit repeated.', 'Only then can the whole piece be written count[unit].', 'len % p === 0, then t compared with the unit repeated len / p times.', 'A prefix-function test finds the shortest period in O(len).', 'Testing whether a string is periodic.'),
      N(21, 'Builds the block count[best encoding of the unit].', 'The unit is a shorter piece whose best encoding is already in the table.', 'len / p, brackets, and dp[i][i + p - 1].', 'Writing the unit plainly would miss nested encodings.', 'Building a nested candidate from the table.'),
      N(22, 'Checks the block is shorter than the piece and beats best.', 'Encoding is only allowed when it saves space; then the usual two-key comparison.', 'c.length < len first, then length and alphabetical order against best.', 'Dropping the first test would turn "aaaa" into "4[a]".', 'Enforcing "encode only when shorter" plus the tie rule.'),
      N(23, 'Keeps the block as the new best.', 'It is the best way found to write this piece.', 'best takes the candidate c.', 'Returning early is wrong: another period might still tie and sort first.', 'Updating a running best.'),
      N(27, 'Stores the best encoding of s[i..j].', 'Longer pieces will read it.', 'dp[i][j] takes best.', 'Storing only lengths would make printing the answer harder.', 'Filling one table cell.'),
      N(30, 'Returns the best encoding of the whole text.', 'The whole text is the piece from 0 to n - 1.', 'Reads the cell dp[0][n - 1].', 'Returning its length would answer a different question.', 'Reading the answer from the table.'),
    ],
    complexity: { time: 'O(n⁴)', space: 'O(n³)', reason: 'There are O(n²) pieces; each tries O(n) cuts and O(n) periods, and every candidate builds or compares a string of up to n letters. The table holds n² strings of up to n letters.' },
  },
  teaching: {
    statement: 'Shorten a lowercase text by writing a repeated part as count[part]: for example "xyzxyz" may be written "2[xyz]", and the part inside the brackets may itself contain such blocks. A block may only be used when it is shorter than the letters it replaces. Return the shortest possible encoding. When several are equally short, return the one that comes first in plain character order (digits and "[" come before letters), so the answer is always the same.',
    inputFormat: 's: one string of lowercase letters a–z.',
    outputFormat: 'One string: the shortest encoding of s, alphabetically first among the shortest; s itself if nothing shorter exists.',
    intuition: 'Any encoding of a piece is either the piece itself, two encodings stuck together, or one block count[unit] covering the whole piece. So the best encoding of a piece comes from the best encodings of shorter pieces: an interval dynamic program.',
    bruteForce: 'Recursively choose the first token — a plain letter or a shorter-than-raw block count[unit] — encode the rest the same way, and keep the best. The same suffixes and units are re-encoded many times, so the work explodes on repetitive text.',
    optimal: 'Fill dp[i][j] for pieces of growing length: start from the plain text, try every cut dp[i][k] + dp[k + 1][j], and every period p that repeats the whole piece as len/p[dp of the unit]. Compare by length, then alphabetically. O(n⁴) with string work, O(n³) memory.',
    edgeCases: ['One letter → it is its own encoding.', 'Short repeats like "aaaa" stay as they are: "4[a]" is not shorter.', 'Ties such as "abababa" (3[ab]a or a3[ba]) are settled by the alphabetical rule.', 'No repeats at all → s itself.'],
    mistakes: ['Encoding blocks that are not shorter, such as "aaa" → "3[a]".', 'Writing the unit plainly inside the brackets instead of its own best encoding.', 'Trying only the shortest period of a prefix and only the longest run, which can miss a better split.', 'Leaving ties to the loop order, so different correct programs print different answers.'],
    hints: ['If the best encoding of a piece is not a single block, where can it be cut into two parts?', 'How can you tell quickly whether a piece is some unit repeated several times?'],
    interview: 'State the three forms an encoding of a piece can take, then the interval DP by length. Mention the repeat test (t + t).indexOf(t, 1) to find the shortest period, and agree a tie rule with the interviewer, since the original accepts any shortest answer.',
  },
  examples: [
    { name: 'Two pairs repeated', raw: { s: 'abababab' }, why: 'The whole text is "ab" four times: 4[ab] (5 letters instead of 8).' },
    { name: 'Equally short, alphabetical wins', raw: { s: 'abababa' }, why: '3[ab]a and a3[ba] are both 6 long; "3" sorts before "a", so 3[ab]a is returned.' },
    { name: 'Repeat with a tail', raw: { s: 'aabcaabcd' }, why: 'A four-letter unit twice, then one more letter: 2[aabc]d.' },
    { name: 'Too short to pay off', raw: { s: 'aaaa' }, why: '4[a] is not shorter than aaaa, so the text stays as it is.' },
    { name: 'Single letter', raw: { s: 'q' }, why: 'The smallest input: nothing to encode.' },
  ],
  generate(rand) {
    const cap = rand() < 0.15 ? MAX_LEN : 6;
    if (rand() < 0.5) {
      const unit = Array.from({ length: randInt(rand, 1, 3) }, () => 'abc'[randInt(rand, 0, 2)] ?? 'a').join('');
      const times = randInt(rand, 1, Math.max(1, Math.floor(cap / unit.length)));
      const body = unit.repeat(times);
      const tail = Array.from({ length: randInt(rand, 0, Math.max(0, cap - body.length)) }, () => 'ab'[randInt(rand, 0, 1)] ?? 'a').join('');
      return { s: (body + tail).slice(0, cap) };
    }
    const letters = rand() < 0.5 ? 'ab' : 'abcz';
    const n = randInt(rand, 1, cap);
    return { s: Array.from({ length: n }, () => letters[randInt(rand, 0, letters.length - 1)] ?? 'a').join('') };
  },
});
