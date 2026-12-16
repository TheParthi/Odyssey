import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly presses: number;
}

const BUTTONS = ['all', 'even', 'odd', '3k+1'];

const header = solveNote(
  'counts how many different on/off patterns the bulbs can end in after exactly presses button presses',
  'n (the number of bulbs) and presses',
  'A plain function is enough; the state is a few small numbers or strings.',
  'Reachability puzzles where a few switches each flip a fixed group of lights.',
);

export const countDistinctBulbConfigurationsAfterExactPresses = problem<In, number>({
  id: 'count-distinct-bulb-configurations-after-exact-presses',
  title: 'Count Distinct Bulb Configurations After Exact Presses',
  source: restCredit(1334, 'Count Distinct Bulb Configurations After Exact Presses', [
    page('TakeUForward practice page: "Count Distinct Bulb Configurations After Exact Presses"', 'https://takeuforward.org/practice/dsa/count-distinct-bulb-configurations-after-exact-presses'),
  ]),
  family: 'bits',
  catalogueIds: ['t1334'],
  fields: [
    { name: 'n', label: 'Bulbs n', hint: 'A whole number from 1 to 1000: how many bulbs stand in the row.' },
    { name: 'presses', label: 'Presses', hint: 'A whole number from 0 to 6: exactly how many presses must be made.' },
  ],
  limits: 'n from 1 to 1000; presses from 0 to 6. (The original allows up to 1000 presses; the answer stops changing after 3 presses, and six keeps the press-by-press simulation short.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 1000);
    if (!n.ok) return n;
    const p = intValue(raw['presses'], 'presses', 0, 6);
    if (!p.ok) return p;
    return { ok: true, input: { n: n.input, presses: p.input } };
  },
  oracle({ n, presses }) {
    const w = Math.min(n, 6);
    const found = new Set<string>();
    for (let a = 0; a <= presses; a++) {
      for (let b = 0; a + b <= presses; b++) {
        for (let c = 0; a + b + c <= presses; c++) {
          const d = presses - a - b - c;
          const bulbs: string[] = [];
          for (let i = 1; i <= w; i++) {
            let on = true;
            if (a % 2 === 1) on = !on;
            if (i % 2 === 0 && b % 2 === 1) on = !on;
            if (i % 2 === 1 && c % 2 === 1) on = !on;
            if (i % 3 === 1 && d % 2 === 1) on = !on;
            bulbs.push(on ? 'on' : 'off');
          }
          found.add(bulbs.join(','));
        }
      }
    }
    return found.size;
  },
  format: (o) => S(o),
  pic(v, input): Viz {
    const width = Math.min(input.n, 6);
    if (Array.isArray(v['masks'])) {
      const rows = (v['masks'] as number[]).map((value, k) => ({ label: `button ${BUTTONS[k] ?? ''}`, value }));
      if (v['states'] instanceof Set) for (const s of v['states'] as Set<number>) rows.push({ label: 'reachable', value: s });
      return { kind: 'bits', width, rows, hot: null };
    }
    if (typeof v['state'] === 'string') {
      const cells = (v['state'] as string).split('').map(Number);
      return arrayViz(cells.length === 0 ? [0] : cells, { marks: {}, highlight: cells.length === 0 ? [] : [cells.length - 1] });
    }
    return arrayViz([input.n, input.presses], { marks: { n: 0, presses: 1 }, highlight: [] });
  },
  brute: {
    name: 'Simulate every press, keep the set of reachable patterns',
    idea: 'Write each button as a bit mask over the bulbs. Start from the all-on pattern and, press after press, apply all four masks to every pattern reached so far, keeping only distinct results. Only the first six bulbs matter, because the button groups repeat every six labels.',
    watch: ['width', 'masks', 'label', 'bit', 'states', 'p', 'next', 's', 'm'],
    listing: `function solve({ n, presses }) {
  const width = Math.min(n, 6);
  const masks = [0, 0, 0, 0];
  for (let label = 1; label <= width; label++) {
    const bit = 1 << (label - 1);
    masks[0] |= bit;
    if (label % 2 === 0) masks[1] |= bit;
    if (label % 2 === 1) masks[2] |= bit;
    if (label % 3 === 1) masks[3] |= bit;
  }
  let states = new Set([masks[0]]);
  for (let p = 0; p < presses; p++) {
    const next = new Set();
    for (const s of states) {
      for (const m of masks) {
        next.add(s ^ m);
      }
    }
    states = next;
  }
  return states.size;
}`,
    notes: [
      header,
      N(2, 'Keeps only the first min(n, 6) bulbs.', 'Every button group repeats with period 1, 2 or 3, so bulb 7 always matches bulb 1, bulb 8 matches bulb 2, and so on.', 'Math.min caps the width at six while letting smaller rows keep all bulbs.', 'Tracking all 1000 bulbs gives the same count with far bigger states.', 'Shrinking a periodic problem to one period.'),
      N(3, 'Starts the four button masks at zero.', 'Each mask will have a 1 for every bulb that its button flips.', 'Index 0 is "all", 1 is "even", 2 is "odd", 3 is "labels 1, 4, 7 ...".', 'Calling a flip function per bulb per press would cost far more steps.', 'Turning a rule into a bit mask once, up front.'),
      N(4, 'Visits each bulb label from 1 to width.', 'Each label decides which masks get its bit.', 'label starts at 1 because the rules talk about labels, not indexes.', 'Writing the masks out by hand would only work for one width.', 'Building masks from a rule per position.'),
      N(5, 'Works out the bit that stands for this bulb.', 'Bulb label is stored in bit label - 1 of a pattern.', 'Shifting 1 left by label - 1 places gives that bit.', 'An array of booleans per pattern works but cannot be compared as cheaply.', 'Mapping positions to bits.'),
      N(6, 'Adds the bulb to the "flip all" mask.', 'The first button flips every bulb, so every bit joins it.', 'OR-ing the bit in sets it without disturbing other bits.', 'Setting masks[0] = (1 << width) - 1 in one go gives the same mask.', 'Accumulating a mask bit by bit.'),
      N(7, 'Adds even labels to the second mask.', 'The second button flips the even-labelled bulbs only.', 'label % 2 === 0 picks labels 2, 4, 6.', 'Testing the bit pattern instead of the label would hide the rule.', 'Filtering positions into a mask.'),
      N(8, 'Adds odd labels to the third mask.', 'The third button flips the odd-labelled bulbs only.', 'label % 2 === 1 picks labels 1, 3, 5.', 'It is the complement of the even mask, so XOR with the all mask also works.', 'Filtering positions into a mask.'),
      N(9, 'Adds labels of the form 3k + 1 to the fourth mask.', 'The fourth button flips labels 1, 4, 7, 10 and so on.', 'label % 3 === 1 is exactly that family of labels.', 'Stepping label by 3 from 1 avoids the test but needs a second loop.', 'Filtering positions into a mask.'),
      N(11, 'Starts the reachable set with the all-on pattern.', 'Before any press every bulb is on, which is the all-ones mask.', 'masks[0] already has every bit set, so it doubles as "all on".', 'An array with duplicates would blow up four times per press.', 'Seeding a breadth-first search over states.'),
      N(12, 'Runs one round for each required press.', 'The count asks for patterns after exactly presses presses, so every round must press once.', 'p counts the presses made so far.', 'Stopping early when the set stops changing is wrong: the set alternates by parity.', 'Layer-by-layer search where the layer number matters.'),
      N(13, 'Starts an empty set for the patterns after this press.', 'Patterns from the previous round are replaced, because a press is not optional.', 'A Set drops repeated patterns automatically.', 'Adding to states itself would mix patterns with different press counts.', 'Building the next layer of a search.'),
      N(14, 'Takes each pattern reachable so far.', 'Any of them can be the one the next press is applied to.', 'for...of walks the Set in insertion order.', 'Sorting the patterns first is not needed for counting.', 'Expanding every state of a layer.'),
      N(15, 'Tries each of the four buttons on it.', 'The press can be any one of the four buttons.', 'for...of walks the four masks.', 'Skipping a button would miss patterns it reaches.', 'Expanding a state by every move.'),
      N(16, 'Records the pattern after pressing this button.', 'XOR with the mask flips exactly the bulbs that button controls.', 's ^ m toggles the bits set in m and keeps the rest.', 'Flipping bulb by bulb in an array costs width steps per press.', 'Applying a toggle with XOR.'),
      N(19, 'Moves on to the new layer of patterns.', 'Only patterns reached with exactly p + 1 presses matter from now on.', 'states now points at the set built in this round.', 'Merging the old set in would count patterns reached with fewer presses.', 'Advancing a breadth-first layer.'),
      N(21, 'Returns how many distinct patterns remain.', 'After all presses, the set holds every reachable final pattern once.', 'size counts the entries of the Set.', 'Returning the set itself would answer a different question.', 'Counting reachable states.'),
    ],
    complexity: { time: 'O(presses)', space: 'O(1)', reason: 'Each round handles at most 8 patterns times 4 buttons, a constant, and the width is capped at six bulbs.' },
  },
  better: {
    name: 'Only the parity of each button matters',
    idea: 'Pressing a button twice undoes it, and the order of presses does not matter. So a result depends only on which buttons were pressed an odd number of times: 16 choices. A choice that uses k buttons is possible when k <= presses and presses - k is even (spare presses go in pairs). Build each possible pattern and count the distinct ones.',
    watch: ['width', 'seen', 'pick', 'used', 'state', 'label', 'flips'],
    listing: `function solve({ n, presses }) {
  const width = Math.min(n, 6);
  const seen = new Set();
  for (let pick = 0; pick < 16; pick++) {
    const used = (pick & 1) + ((pick >> 1) & 1) + ((pick >> 2) & 1) + ((pick >> 3) & 1);
    if (used > presses || (presses - used) % 2 === 1) continue;
    let state = '';
    for (let label = 1; label <= width; label++) {
      const flips = (pick & 1) + (label % 2 === 0 ? (pick >> 1) & 1 : (pick >> 2) & 1) + (label % 3 === 1 ? (pick >> 3) & 1 : 0);
      state += flips % 2 === 0 ? '1' : '0';
    }
    seen.add(state);
  }
  return seen.size;
}`,
    notes: [
      header,
      N(2, 'Keeps only the first min(n, 6) bulbs.', 'The button groups repeat every six labels, so later bulbs copy earlier ones.', 'Math.min caps the width without touching rows shorter than six.', 'Building 1000-character patterns gives the same count, just slower.', 'Shrinking a periodic problem to one period.'),
      N(3, 'Starts an empty set of final patterns.', 'Different button choices can give the same pattern; the set keeps one copy.', 'Patterns are stored as strings of 1 (on) and 0 (off).', 'Counting choices instead of patterns would double count.', 'Deduplicating results with a Set.'),
      N(4, 'Tries each of the 16 parity choices.', 'Bit 0 of pick says "all" was pressed an odd number of times, bit 1 "even", bit 2 "odd", bit 3 "3k + 1".', 'pick runs over every 4-bit number.', 'Nested loops over four booleans do the same in four lines.', 'Enumerating subsets with a bit mask.'),
      N(5, 'Counts how many buttons this choice presses an odd number of times.', 'At least that many presses are needed to make the choice.', 'Each (pick >> b) & 1 is one bit; their sum is the popcount.', 'A loop over the four bits gives the same count in more steps.', 'Popcount of a small mask.'),
      N(6, 'Skips choices that cannot use exactly presses presses.', 'Extra presses must come in pairs on the same button, so presses - used must be even and not negative.', 'Two tests joined by ||: too many buttons, or an odd leftover.', 'Allowing an odd leftover would count patterns needing one more or one fewer press.', 'Parity feasibility checks.'),
      N(7, 'Starts the pattern for this choice as empty text.', 'One character per bulb will be appended.', 'A string is easy to put into a Set and compare.', 'A number mask works too but is harder to read on screen.', 'Building a canonical key for a state.'),
      N(8, 'Visits each bulb label from 1 to width.', 'Each bulb\'s final state depends only on its own label.', 'label starts at 1 to match the button rules.', 'Precomputing masks as in the brute force works as well.', 'Building a result position by position.'),
      N(9, 'Counts how many chosen buttons flip this bulb.', '"all" flips it, then exactly one of "even"/"odd", and "3k + 1" when label % 3 === 1.', 'Each term adds the chosen bit only when the bulb belongs to that button.', 'An if per button gives the same total in four lines.', 'Combining several conditions into one sum.'),
      N(10, 'Appends the bulb\'s final state.', 'An even number of flips leaves the bulb on; an odd number turns it off.', 'flips % 2 === 0 maps to "1" (on), otherwise "0" (off).', 'Starting from "on" and toggling per flip is the same rule in more steps.', 'Parity decides a toggled value.'),
      N(12, 'Stores the finished pattern.', 'This pattern is reachable with exactly presses presses.', 'Set.add ignores a pattern already present.', 'An array plus a later dedupe pass costs more.', 'Collecting distinct results.'),
      N(14, 'Returns the number of distinct patterns.', 'Every reachable pattern came from one of the allowed choices.', 'size counts the stored strings.', 'Returning 16 minus clashes needs the same set anyway.', 'Counting distinct outcomes.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Always 16 choices times at most six bulbs, whatever n and presses are.' },
  },
  optimal: {
    name: 'Read the answer from a small case table',
    idea: 'Working the parity idea out by hand gives fixed answers: 1 pattern with no presses; with one bulb, 2; with two bulbs, 3 after one press and 4 after more; with three or more bulbs, 4 after one press, 7 after two, and all 8 possible patterns after three or more.',
    watch: [],
    listing: `function solve({ n, presses }) {
  if (presses === 0) return 1;
  if (n === 1) return 2;
  if (n === 2) return presses === 1 ? 3 : 4;
  if (presses === 1) return 4;
  if (presses === 2) return 7;
  return 8;
}`,
    notes: [
      header,
      N(2, 'Answers 1 when no press is made.', 'Without a press the bulbs stay all on: one pattern.', 'An early return ends the function at once.', 'Letting later cases handle it would give wrong counts.', 'Handling the empty-move case first.'),
      N(3, 'Answers 2 for a single bulb.', 'One bulb can only be on or off, and with at least one press both are reachable.', 'One press of "all" turns it off; one press of "even" (which skips bulb 1) leaves it on.', 'Enumerating the 16 choices for one bulb gives the same 2.', 'Tiny inputs as special cases.'),
      N(4, 'Answers for two bulbs: 3 after one press, 4 after more.', 'Two bulbs have 4 patterns; one press reaches off-off, on-off and off-on, but not on-on again.', 'A conditional expression picks between the two counts.', 'Running the parity enumeration for two bulbs confirms both numbers.', 'Splitting a small case on one more value.'),
      N(5, 'Answers 4 for one press with three or more bulbs.', 'Each of the four buttons gives a different pattern, and no press leaves things unchanged.', 'The four buttons flip four different groups on the first six labels.', 'The parity method lists the same four patterns.', 'Counting single moves.'),
      N(6, 'Answers 7 for two presses with three or more bulbs.', 'Two presses reach all-on plus the six pairs of different buttons, which give six distinct patterns: 7 in total.', 'Same-button pairs cancel to all-on; the six different-button pairs give six other patterns (even + odd looks like one press of all).', 'Listing the parity choices with 0 or 2 buttons shows the 7.', 'Counting outcomes of two moves.'),
      N(7, 'Answers 8 in every remaining case.', 'Three or more presses reach every pattern the buttons can make, and those are only 8 because "all" = "even" + "odd".', 'Since the four masks satisfy one relation, they span 2^3 = 8 patterns.', 'Simulating up to 1000 presses would return the same 8.', 'Spotting when a reachable set stops growing.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'A few comparisons pick the answer; nothing is stored or looped over.' },
  },
  teaching: {
    statement: 'A row of n bulbs, labelled 1 to n, starts with every bulb on. Four buttons each flip a fixed group: every bulb; the even-labelled bulbs; the odd-labelled bulbs; the bulbs labelled 1, 4, 7, 10 and so on (3k + 1). You must make exactly presses presses, each on any button. How many different on/off patterns can the row end in?',
    inputFormat: 'n: the number of bulbs (1 to 1000). presses: the exact number of presses (0 to 6 here; the original goes to 1000).',
    outputFormat: 'One number: how many different final patterns are possible.',
    intuition: 'A press of the same button twice cancels out, and presses commute, so only the parity of each button matters: 16 choices. The groups repeat every six labels, so the first six bulbs decide the whole row. Spare presses can be burned in pairs, so a choice using k buttons works when k <= presses and presses - k is even.',
    bruteForce: 'Simulate press by press with the set of reachable patterns, applying all four buttons each time: O(presses) rounds of constant work once the row is cut to six bulbs.',
    optimal: 'Enumerate the 16 parity choices (or read the small table they produce): O(1) time and memory.',
    edgeCases: ['presses = 0 → the only pattern is all on, so 1.', 'n = 1 → at most 2 patterns, on or off.', 'n = 2 with one press → 3, because one press can never give back all on.', 'Large n behaves exactly like n = 6 (or n = 3 for the count).'],
    mistakes: ['Thinking presses may be fewer than the given number: exactly presses presses must be made.', 'Forgetting that "all" equals "even" plus "odd", and so expecting 16 patterns instead of at most 8.', 'Simulating 1000 bulbs or 1000 presses literally instead of using the period and the parity.'],
    hints: ['What happens when you press the same button twice?', 'Does the order of two presses change the result?', 'Which bulbs always look the same as bulb 1, whatever you press?'],
    interview: 'Say early that only parities matter and that the pattern repeats every six labels; then either enumerate the 16 parity choices or derive the case table. Interviewers like hearing why 8 is the ceiling (one linear relation between the four buttons).',
  },
  examples: [
    { name: 'No presses at all', raw: { n: '5', presses: '0' }, why: 'The smallest press count: nothing changes, so only the all-on pattern exists.' },
    { name: 'One bulb, three presses', raw: { n: '1', presses: '3' }, why: 'The smallest row: a single bulb can still end on or off.' },
    { name: 'Two bulbs, one press', raw: { n: '2', presses: '1' }, why: 'One press can never restore all on, so only 3 of the 4 patterns appear.' },
    { name: 'Seven bulbs, one press', raw: { n: '7', presses: '1' }, why: 'Each button gives its own pattern: 4.' },
    { name: 'Four bulbs, two presses', raw: { n: '4', presses: '2' }, why: 'Pairs of buttons give 6 new patterns plus all on: 7.' },
    { name: 'Long row, many presses', raw: { n: '1000', presses: '5' }, why: 'Every one of the 8 possible patterns is reachable; the row length beyond six does not matter.' },
  ],
  generate(rand) {
    const n = rand() < 0.6 ? randInt(rand, 1, 8) : randInt(rand, 1, 1000);
    return { n: S(n), presses: S(randInt(rand, 0, 6)) };
  },
});
