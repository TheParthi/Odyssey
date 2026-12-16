import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly current: number;
}

const header = solveNote(
  'returns the name of the state that follows current in the cycle Red, Green, Yellow, Red',
  'current, the numeric code of the present state (0 = Red, 1 = Yellow, 2 = Green)',
  'In the original the state is an enum; JavaScript has no enum, so its numeric code is passed instead.',
  'Stepping any cyclic state machine, such as a traffic light, a turn order or a repeating schedule.',
);

const LABELS: ReadonlyArray<string> = ['Red', 'Yellow', 'Green'];
const ORDER: ReadonlyArray<number> = [0, 2, 1];

/** The cycle in time order; the current state is lit and, once known, the next state is marked done. */
function cyclePic(current: number, next: unknown): Viz {
  const nx = typeof next === 'number' ? next : -1;
  return gridViz([ORDER.map((c) => LABELS[c] ?? ''), ORDER.map((c) => S(c))], {
    rowLabels: ['state', 'code'],
    colLabels: ['1st', '2nd', '3rd'],
    tones: [ORDER.map((c) => (c === nx ? ('done' as const) : c === current ? ('on' as const) : ('plain' as const))), ORDER.map((c) => (c === current ? ('on' as const) : ('muted' as const)))],
    current: [0, ORDER.indexOf(current)],
    depsLabel: 'after the 3rd state the cycle starts again at the 1st',
  });
}

export const nextTrafficLight = problem<In, string>({
  id: 'next-traffic-light',
  title: 'Next Traffic Light',
  source: restCredit(1452, 'Next Traffic Light', [tufPage('next-traffic-light', 'Next Traffic Light')]),
  family: 'math',
  catalogueIds: ['t1452'],
  fields: [{ name: 'current', label: 'Current state code', hint: '0 for Red, 1 for Yellow, 2 for Green.' }],
  limits: 'current is 0, 1 or 2, as in the original.',
  parse(raw): Parsed<In> {
    const c = intValue(raw['current'], 'current', 0, 2);
    if (!c.ok) return c;
    return { ok: true, input: { current: c.input } };
  },
  oracle({ current }) {
    const after = new Map<string, string>([['Red', 'Green'], ['Green', 'Yellow'], ['Yellow', 'Red']]);
    return after.get(LABELS[current] ?? '') ?? '';
  },
  format: (o) => o,
  pic(v: Vars, input) {
    return cyclePic(input.current, v['next']);
  },
  brute: {
    name: 'Find the state in the cycle, step to the next slot',
    idea: 'Write the cycle down in time order as codes: Red (0), Green (2), Yellow (1). Search that list for the current code, then take the entry one slot later, wrapping from the last slot back to the first. It mirrors how a person reads the cycle, with a small search each time.',
    watch: ['names', 'cycle', 'pos', 'next'],
    listing: `function solve({ current }) {
  const names = ['Red', 'Yellow', 'Green'];
  const cycle = [0, 2, 1];
  let pos = 0;
  while (cycle[pos] !== current) {
    pos++;
  }
  const next = cycle[(pos + 1) % 3];
  return names[next];
}`,
    notes: [
      header,
      N(2, 'Lists the names in enum code order.', 'The answer has to be printed as a name, found by its code.', 'Position 0 is Red, 1 is Yellow, 2 is Green, matching the codes.', 'A map from code to name would work but an array is simpler.', 'A lookup table from enum codes to text.'),
      N(3, 'Writes the cycle down in time order, as codes.', 'The lights change Red, then Green, then Yellow, which is not the code order.', 'cycle[0] = 0 (Red), cycle[1] = 2 (Green), cycle[2] = 1 (Yellow).', 'Storing names here instead of codes would mean comparing strings.', 'Describing a fixed cycle as a list of its states.'),
      N(4, 'Starts the search at the first slot of the cycle.', 'The current state could be in any of the three slots.', 'pos is a let variable that the loop moves forward.', 'cycle.indexOf(current) does the same search in one call.', 'Starting a linear search at the front.'),
      N(5, 'Keeps looking while slot pos does not hold the current state.', 'The loop stops at the slot that holds current.', 'Every code 0, 1, 2 is in the cycle, so the loop always ends within three slots.', 'A for loop with a break expresses the same search.', 'Searching a short list for a known value.'),
      N(6, 'Moves to the next slot.', 'This slot did not hold the current state.', 'pos++ adds one to the slot index.', 'Nothing simpler advances the search.', 'Advancing a search index.'),
      N(8, 'Takes the code in the slot after pos, wrapping round.', 'The next state is one step later in time, and after the last slot comes the first.', '(pos + 1) % 3 turns 3 back into 0, so Yellow is followed by Red.', 'An if that resets 3 to 0 does the same as the remainder.', 'Stepping forward through a cycle with wrap-around.'),
      N(9, 'Returns the name of that next state.', 'The answer is printed as the colour name.', 'names[next] turns the code back into text.', 'Returning the code would need the caller to translate it.', 'Converting an enum code to its name for output.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'The search looks at no more than three slots and the tables have a fixed size of three, whatever the input.' },
  },
  optimal: {
    name: 'One step back in code order, modulo 3',
    idea: 'Compare the codes: Red 0 goes to Green 2, Green 2 goes to Yellow 1, Yellow 1 goes to Red 0. Each step lowers the code by one, wrapping 0 round to 2. Lowering by one modulo 3 is the same as adding 2 modulo 3, which needs no search at all.',
    watch: ['names', 'next'],
    listing: `function solve({ current }) {
  const names = ['Red', 'Yellow', 'Green'];
  const next = (current + 2) % 3;
  return names[next];
}`,
    notes: [
      header,
      N(2, 'Lists the names in enum code order.', 'The final code has to be printed as a colour name.', 'Position equals code: 0 Red, 1 Yellow, 2 Green.', 'A switch returning names would also work, with more lines.', 'A lookup table from enum codes to text.'),
      N(3, 'Computes the next code as current + 2, modulo 3.', 'In this cycle each step lowers the code by one with wrap-around, and adding 2 modulo 3 is the same as subtracting 1.', 'Adding 2 instead of subtracting 1 keeps the value non-negative, since % in JavaScript keeps the sign.', 'A three-entry table [2, 0, 1] indexed by current is an equally good choice.', 'Stepping a cycle whose order is a fixed shift of the codes.'),
      N(4, 'Returns the name of the next state.', 'The answer is the colour name, not its code.', 'names[next] reads the text for the computed code.', 'In C++ the code would be cast back to the enum with static_cast.', 'Converting an enum code to its name for output.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One addition, one remainder and one array read, the same work for every state.' },
  },
  teaching: {
    statement: 'A traffic light has three states numbered Red = 0, Yellow = 1, Green = 2. It changes in a fixed cycle: Red, then Green, then Yellow, then Red again. Given the number of the current state, return the name of the state that comes next. In the original the state is an enum value and the next enum value is returned.',
    inputFormat: 'current: the code of the present state, 0 (Red), 1 (Yellow) or 2 (Green).',
    outputFormat: 'The name of the next state: Red, Yellow or Green.',
    intuition: 'The cycle order (Red, Green, Yellow) is not the numbering order (Red, Yellow, Green), so "add one" is wrong. Looking at the codes, each step goes 0 → 2 → 1 → 0: down by one with wrap-around, which is + 2 modulo 3.',
    bruteForce: 'Store the cycle as a list in time order, find the current state in it, and return the entry after it, wrapping at the end. Constant time, but it searches.',
    optimal: 'Compute (current + 2) % 3 and print the name of that code. Constant time with no search.',
    edgeCases: ['current is 0 (Red): the next state is Green, code 2.', 'current is 1 (Yellow): the cycle wraps back to Red, code 0.', 'current is 2 (Green): the next state is Yellow, code 1.'],
    mistakes: ['Assuming the next state is code + 1, which gives Red → Yellow instead of Red → Green.', 'Writing (current - 1) % 3, which gives -1 for Red in JavaScript, C++ and Java.', 'Returning the code instead of the name, or a name with the wrong capitals.'],
    hints: ['Write the three codes in the order the lights actually change. What happens to the code at each step?', 'How do you subtract one with wrap-around without ever going negative?'],
    interview: 'State the cycle first, because it differs from the enum order. A table next[] = {2, 0, 1} is the clearest answer; the modulo formula is shorter but deserves a one-line justification. Mention that a negative remainder is a common bug.',
  },
  examples: [
    { name: 'Red turns Green', raw: { current: '0' }, why: 'Red is followed by Green: the search finds code 0 in the first slot and the formula gives (0 + 2) % 3 = 2.' },
    { name: 'Green turns Yellow', raw: { current: '2' }, why: 'Green is followed by Yellow: code 2 is in the second slot and (2 + 2) % 3 = 1.' },
    { name: 'Yellow wraps to Red', raw: { current: '1' }, why: 'Yellow is the last slot, so the cycle wraps round to Red: (1 + 2) % 3 = 0.' },
  ],
  generate(rand) {
    return { current: S(randInt(rand, 0, 2)) };
  },
});
