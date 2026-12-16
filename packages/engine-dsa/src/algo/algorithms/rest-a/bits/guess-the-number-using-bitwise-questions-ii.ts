import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly secret: number;
}

/** Bits the simulated judge compares. The original uses 30; six keep every question readable. */
const WIDTH = 6;

const header = solveNote(
  'finds the hidden number by asking the judge only commonBits questions, even though every question changes the hidden number',
  'secret (used only to build the judge; solve never reads it afterwards)',
  'A plain function asks the questions; the Judge class stands in for the API the platform would give you.',
  'Interactive problems: learning a hidden value through a limited, state-changing query API.',
);

/** Notes for the Judge class, the same in both listings; `c` is the line of `class Judge {`. */
function judgeNotes(c: number): LineNote[] {
  return [
    N(c, 'Declares Judge, the stand-in for the hidden-number API.', 'In the real problem the number is hidden behind commonBits; here this class holds it.', 'The class is defined when the listing loads, before solve runs.', 'A closure over a variable would hide the number just as well.', 'Simulating an interactive judge whose state the caller cannot see.'),
    N(c + 1, 'Builds a judge around the hidden number.', 'The judge must remember the number between questions, and change it.', 'The constructor runs once, when solve says new Judge(secret).', 'A global variable would let solve peek at the number.', 'Setting up an object that keeps hidden state.'),
    N(c + 2, 'Stores the hidden number as this.n.', 'Every question compares against it and then changes it.', 'A plain field assignment on the new judge.', 'Keeping a list of past questions instead would make each answer slower.', 'Holding the hidden state of a simulated API.'),
    N(c + 4, 'Declares commonBits(num), the only question allowed.', 'This is the whole interface between the solver and the hidden number.', 'It returns a count and, as a side effect, changes this.n.', 'A pure function without the side effect is the easier version of the problem.', 'A query API with side effects.'),
    N(c + 5, `Counts the bit positions (of the lowest ${S(WIDTH)}) where n and num agree, same.`, 'That count is the answer the judge gives.', `n ^ num has a 1 exactly where they differ; ${S(WIDTH)} minus the number of 1s is where they agree.`, 'A loop over the bits counts the same thing, one position at a time.', 'Counting matching bits with XOR and a population count.'),
    N(c + 6, 'Changes the hidden number to n XOR num.', 'This is the twist of the problem: asking moves the target.', 'XOR with num flips exactly the bits that are 1 in num.', 'Without this line the problem is the easier first version.', 'A state change caused by a query.'),
    N(c + 7, 'Returns the count of agreeing bits.', 'The solver learns only this number from each question.', 'same was computed before n changed, so it describes the old n.', 'Returning the new n would give the answer away.', 'The reply of an interactive judge.'),
  ];
}

const JUDGE = `class Judge {
  constructor(secret) {
    this.n = secret;
  }
  commonBits(num) {
    const same = ${S(WIDTH)} - ((this.n ^ num).toString(2).split('1').length - 1);
    this.n = this.n ^ num;
    return same;
  }
}`;

function picture(v: Vars, input: In): Viz {
  const hidden = typeof v['this.n'] === 'number' ? v['this.n'] : typeof v['judge.n'] === 'number' ? v['judge.n'] : input.secret;
  const rows: Array<{ label: string; value: number }> = [{ label: 'hidden n now', value: hidden }];
  let asked: number | null = null;
  if (typeof v['num'] === 'number') asked = v['num'];
  else if (typeof v['c'] === 'number') asked = v['c'];
  else if (typeof v['i'] === 'number' && v['i'] < WIDTH) asked = 1 << v['i'];
  if (asked !== null) rows.push({ label: 'question num', value: asked });
  if (typeof v['ans'] === 'number') rows.push({ label: 'answer so far', value: v['ans'] });
  return { kind: 'bits', width: WIDTH, rows, hot: asked === null ? 0 : 1 };
}

export const guessTheNumberUsingBitwiseQuestionsII = problem<In, number>({
  id: 'guess-the-number-using-bitwise-questions-ii',
  title: 'Guess the Number Using Bitwise Questions II',
  source: restCredit(991, 'Guess the Number Using Bitwise Questions II', [
    tufPage('guess-the-number-using-bitwise-questions-ii', 'Guess the Number Using Bitwise Questions II'),
    doocs(3094, 'Guess the Number Using Bitwise Questions II'),
    leetcode('guess-the-number-using-bitwise-questions-ii', 3094, 'Guess the Number Using Bitwise Questions II'),
  ]),
  family: 'bits',
  catalogueIds: ['t0991'],
  fields: [{ name: 'secret', label: 'Hidden number', hint: `A whole number from 0 to ${S((1 << WIDTH) - 1)}. Your code cannot read it; it may only ask the judge.` }],
  limits: `Hidden number from 0 to ${S((1 << WIDTH) - 1)}, compared over its lowest ${S(WIDTH)} bits. (The original uses numbers below 2³⁰ and 30 bits; ${S(WIDTH)} bits keep every question and the brute-force search visible.)`,
  parse(raw): Parsed<In> {
    const s = intValue(raw['secret'], 'secret', 0, (1 << WIDTH) - 1);
    if (!s.ok) return s;
    return { ok: true, input: { secret: s.input } };
  },
  oracle({ secret }) {
    return secret;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try every candidate, then undo the question',
    idea: `Ask about each candidate c in turn. The judge says all ${S(WIDTH)} bits agree only when n equals c. Asking also XORs c into n, so ask the same question again at once to undo it. Correct, but it may need two questions for every possible value: 2 · 2^bits of them.`,
    watch: ['c', 'hits', 'judge.n', 'num', 'same', 'this.n'],
    listing: `function solve({ secret }) {
  const judge = new Judge(secret);
  for (let c = 0; c < ${S(1 << WIDTH)}; c++) {
    const hits = judge.commonBits(c);
    judge.commonBits(c);
    if (hits === ${S(WIDTH)}) {
      return c;
    }
  }
}
${JUDGE}`,
    notes: [
      header,
      N(2, 'Creates the judge that hides the number.', 'In the real problem the platform supplies commonBits; this object plays that part.', 'new runs the Judge constructor with the secret.', 'Reading secret directly would skip the whole point of the problem.', 'Setting up a simulated interactive API.'),
      N(3, 'Tries each candidate value c, from 0 upwards.', 'The hidden number is one of these values, so one of them must match.', `c runs over all ${S(1 << WIDTH)} values that fit in ${S(WIDTH)} bits.`, 'Trying values in random order finds it no faster on average.', 'Exhaustive search over a small range.'),
      N(4, 'Asks how many bits of n agree with c, hits.', `All ${S(WIDTH)} bits agree exactly when n equals c.`, 'The judge answers, then flips the bits of n where c has a 1.', 'Asking with 0 first would tell only how many 1-bits n has.', 'Testing a candidate through a query.'),
      N(5, 'Asks the same question again to undo the change.', 'XOR with c twice gives back the original n, so the next candidate is tested against the true number.', 'The answer is ignored; only the side effect matters.', 'Tracking the running XOR of all questions also works but is harder to follow.', 'Undoing a side effect by repeating a self-inverse operation.'),
      N(6, `Checks whether all ${S(WIDTH)} bits agreed.`, 'Full agreement means c is the hidden number.', `One comparison with ${S(WIDTH)}.`, 'Checking hits > best and keeping the best would find the same value with more work.', 'Recognising the candidate that matches.'),
      N(7, 'Returns the candidate that matched.', 'n has been restored, and c is the number the judge was hiding.', 'The loop stops at the first match; there is only one.', 'Continuing the search would only waste questions.', 'Ending an exhaustive search on success.'),
      ...judgeNotes(11),
    ],
    complexity: { time: 'O(2^b)', space: 'O(1)', reason: 'Up to 2^b candidates for b bits, two questions each; only the loop counter and one answer are kept.' },
  },
  optimal: {
    name: 'Two questions per bit',
    idea: 'Ask about the single bit 1 << i twice. The first question flips bit i of n and the second flips it back, so n ends unchanged. The two answers differ by exactly one: if the first is larger, bit i of n was 1 (it agreed with the question before the flip); otherwise it was 0.',
    watch: ['i', 'a', 'b', 'ans', 'judge.n', 'num', 'same', 'this.n'],
    listing: `function solve({ secret }) {
  const judge = new Judge(secret);
  let ans = 0;
  for (let i = 0; i < ${S(WIDTH)}; i++) {
    const a = judge.commonBits(1 << i);
    const b = judge.commonBits(1 << i);
    if (a > b) {
      ans = ans | (1 << i);
    }
  }
  return ans;
}
${JUDGE}`,
    notes: [
      header,
      N(2, 'Creates the judge that hides the number.', 'In the real problem the platform supplies commonBits; this object plays that part.', 'new runs the Judge constructor with the secret.', 'Reading secret directly would skip the whole point of the problem.', 'Setting up a simulated interactive API.'),
      N(3, 'Starts the answer with every bit 0.', 'Bits found to be 1 are switched on one at a time below.', 'ans is a plain number; bits are set with OR.', 'Collecting the bits in an array and joining them would need a conversion at the end.', 'Building a number bit by bit.'),
      N(4, 'Visits each bit position i, lowest first.', 'Every bit of n is learned on its own, so each needs its own pair of questions.', `i runs from 0 to ${S(WIDTH - 1)}.`, 'Highest bit first works just as well; the bits are independent.', 'Looping over the bit positions of a fixed-width number.'),
      N(5, 'Asks about the single bit i, answer a.', 'Only bit i of the question is 1, so it is the only bit of n that this question flips.', '1 << i is the number with just bit i set.', 'Asking with several bits at once would mix their effects in one count.', 'Probing one bit through a counting query.'),
      N(6, 'Asks the same question again, answer b.', 'Bit i is now flipped, so b counts the same other bits plus the opposite verdict on bit i; it also flips bit i back.', 'Two XORs with the same value cancel, so n is restored.', 'Asking with 0 for a baseline would leave bit i flipped.', 'Comparing a query before and after its own side effect.'),
      N(7, 'Checks whether the first answer was larger.', 'a counted bit i as agreeing exactly when bit i of n was 1, and b counts the opposite.', 'The two answers always differ by exactly 1.', 'Testing a - b === 1 says the same thing.', 'Reading one bit from the difference of two counts.'),
      N(8, 'Switches on bit i of the answer.', 'Bit i of the hidden number has been shown to be 1.', 'OR with 1 << i sets that bit and leaves the others alone.', 'Adding 1 << i also works here because the bit was still 0.', 'Setting a bit in a number being assembled.'),
      N(11, 'Returns the rebuilt number.', 'Every bit has been learned, and n is back to its starting value.', `ans now equals the hidden number in all ${S(WIDTH)} bits.`, 'Asking further questions would only change n again.', 'Reporting the value learned through queries.'),
      ...judgeNotes(13),
    ],
    complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Two questions for each of the b = log₂(range) bits (60 for the original 30 bits); only ans and the two answers are kept.' },
  },
  teaching: {
    statement: `A judge hides a number n. You may only ask commonBits(num): the judge tells you in how many bit positions n and num agree, and then — the catch — replaces n by n XOR num. Find the number that was hidden at the start. (Here numbers have ${S(WIDTH)} bits; the original has 30.)`,
    inputFormat: `secret: the hidden number, 0 to ${S((1 << WIDTH) - 1)}. It is used only to set up the simulated judge.`,
    outputFormat: 'The hidden number your code found.',
    intuition: 'Every question flips some bits of n, but XOR is its own undo: asking the same question twice leaves n as it was. Asking about one bit twice gives two counts that differ only in that bit, and which count is bigger tells you the bit.',
    bruteForce: 'Ask about every candidate c, repeating the question to undo its effect, until all bits agree: O(2^b) questions for b bits.',
    optimal: 'For each bit i, ask commonBits(1 << i) twice and compare: bit i was 1 exactly when the first answer is larger. 2b questions, O(log n) time, O(1) memory.',
    edgeCases: ['The hidden number is 0 → every first answer is smaller, so no bit is set.', `The hidden number has all ${S(WIDTH)} bits set → every first answer is larger.`, 'The brute force must undo each question, or later candidates are compared with a changed number.'],
    mistakes: ['Forgetting that each question changes n, and reading bits as in the first (static) version.', 'Asking about one bit only once and comparing with a baseline taken before earlier flips.', 'Asking commonBits(0) for a baseline and assuming it tells which bits are set (it gives only how many).'],
    hints: ['What happens to n if you ask the same question twice in a row?', 'If you ask about only bit i, which bit of n changes, and by how much can the count change?'],
    interview: 'Restate the side effect first. Note XOR is self-inverse, so a pair of identical questions is a no-op on n but two observations; then one pair per bit gives 2 · 30 questions in the original, well within any limit.',
  },
  examples: [
    { name: 'A mixed pattern', raw: { secret: '45' }, why: '45 is 101101 in binary: four of the six bit pairs show a larger first answer.' },
    { name: 'Hidden number 0', raw: { secret: '0' }, why: 'The stated edge case: every pair shows the second answer larger, so no bit is set.' },
    { name: 'All bits set', raw: { secret: '63' }, why: 'Every first answer is larger; the brute force tries all 64 candidates before matching.' },
    { name: 'A single bit', raw: { secret: '8' }, why: 'Only bit 3 is 1, so exactly one pair shows the first answer larger.' },
  ],
  generate(rand) {
    return { secret: S(rand() < 0.15 ? (rand() < 0.5 ? 0 : (1 << WIDTH) - 1) : randInt(rand, 0, (1 << WIDTH) - 1)) };
  },
});
