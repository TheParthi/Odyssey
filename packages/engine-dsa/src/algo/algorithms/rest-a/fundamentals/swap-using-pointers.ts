import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly A: number;
  readonly B: number;
}

const header = solveNote(
  'swaps the two numbers stored at addresses pA and pB inside a small model of memory and returns them',
  'A and B (their starting values)',
  'JavaScript has no raw pointers, so memory is an array and a pointer is an index into it.',
  'Any routine that must change the caller\'s variables rather than copies: swaps inside sorting or partitioning.',
);

function cellText(x: unknown): string {
  return typeof x === 'number' ? S(x) : '';
}

/** Memory cells 0 and 1 (the variables A and B) plus the pointers and helpers. */
function memoryPic(v: Readonly<Record<string, unknown>>, helpers: ReadonlyArray<string>): Viz {
  const mem = Array.isArray(v['memory']) ? (v['memory'] as unknown[]) : [];
  const rows: string[][] = [
    [cellText(mem[0]), 'A lives here'],
    [cellText(mem[1]), 'B lives here'],
    ...helpers.map((h) => [cellText(v[h]), h === 'pA' || h === 'pB' || h === 'x' || h === 'y' ? 'an address' : 'a copied value']),
  ];
  const labels = ['memory[0]', 'memory[1]', ...helpers];
  return gridViz(rows, {
    rowLabels: labels,
    colLabels: ['holds', 'meaning'],
    tones: rows.map((r) => [r[0] === '' ? ('muted' as const) : ('on' as const), 'plain' as const]),
    depsLabel: 'the two memory cells are the variables; a pointer holds the index of a cell',
  });
}

export const swapUsingPointers = problem<In, number[]>({
  id: 'swap-using-pointers',
  title: 'Swap Using Pointers',
  source: restCredit(1217, 'Swap Using Pointers', [
    tufPage('functions-call-cpp-1', 'Swap Using Pointers'),
    page('GeeksforGeeks Practice (the same exercise)', 'https://www.geeksforgeeks.org/problems/magic-in-cpp--120640/1'),
  ]),
  family: 'math',
  catalogueIds: ['t1217'],
  fields: [
    { name: 'A', label: 'A', hint: 'A whole number from -100 to 100.' },
    { name: 'B', label: 'B', hint: 'A whole number from -100 to 100.' },
  ],
  limits: 'A and B are whole numbers from -100 to 100, the same range as the original (a C++ exercise where swapValues receives int pointers).',
  parse(raw): Parsed<In> {
    const a = intValue(raw['A'], 'A', -100, 100);
    if (!a.ok) return a;
    const b = intValue(raw['B'], 'B', -100, 100);
    if (!b.ok) return b;
    return { ok: true, input: { A: a.input, B: b.input } };
  },
  oracle({ A, B }) {
    const out: number[] = [];
    out.push(B, A);
    return out;
  },
  format: (o) => `${S(o[0])}\n${S(o[1])}`,
  pic(v) {
    return memoryPic(v, ['pA', 'pB', 'x', 'y', 'temp']);
  },
  brute: {
    name: 'Copy both values out through the pointers, write them back crossed',
    idea: 'Read the value at each address into its own local copy, then write the copy of B to the address of A and the copy of A to the address of B. It works but keeps two copies where one is enough, and it is written inline rather than as a reusable function.',
    watch: ['memory', 'pA', 'pB', 'valueA', 'valueB'],
    pic(v) {
      return memoryPic(v, ['pA', 'pB', 'valueA', 'valueB']);
    },
    listing: `function solve({ A, B }) {
  const memory = [A, B];
  const pA = 0;
  const pB = 1;
  const valueA = memory[pA];
  const valueB = memory[pB];
  memory[pA] = valueB;
  memory[pB] = valueA;
  return [memory[pA], memory[pB]];
}`,
    notes: [
      header,
      N(2, 'Places A and B in two memory cells, at index 0 and index 1.', 'A pointer only makes sense if the values live somewhere it can point to.', 'An array of two numbers stands in for two variables in memory.', 'Two separate variables could not be reached through an index, so an array is used.', 'Modelling memory to show what pointers do in a language without them.'),
      N(3, 'Sets the pointer pA to 0, the address of the cell holding A.', 'Every later read or write of A goes through this address.', 'The address is simply the index of the cell in the memory array.', 'In C++ this would be &A, the address-of operator.', 'Passing the location of a variable rather than its value.'),
      N(4, 'Sets the pointer pB to 1, the address of the cell holding B.', 'B must also be reachable through an address so it can be changed in place.', 'The second cell of the memory array is index 1.', 'In C++ this would be &B, handed to the function as an int pointer.', 'Giving a function access to a second variable it must change.'),
      N(5, 'Reads the value at address pA into the local copy valueA.', 'The cell at pA is about to be overwritten, so its value is saved first.', 'memory[pA] is the dereference: follow the address, read the value.', 'This first copy is the only one really needed, as the optimal version shows.', 'Saving a value before writing over the place that holds it.'),
      N(6, 'Reads the value at address pB into the local copy valueB.', 'The brute force saves both values before changing anything at all.', 'memory[pB] follows the second address and reads what B holds.', 'The cell at pB is not touched before it is read again, so this copy is spare.', 'A cautious first attempt that copies every input up front.'),
      N(7, 'Writes the saved B into the cell at address pA.', 'After the swap the variable A must hold the old value of B.', 'Assigning to memory[pA] changes the variable itself, not a copy of it.', 'In C++ this line is *pA = valueB, a write through the pointer.', 'Changing the caller\'s variable through its address.'),
      N(8, 'Writes the saved A into the cell at address pB.', 'After the swap the variable B must hold the old value of A.', 'valueA still has the original A even though memory[pA] changed.', 'Reading memory[pA] here instead would copy the old B back: the classic bug.', 'Finishing an exchange from a saved copy.'),
      N(9, 'Returns what the two memory cells now hold, A first then B.', 'The caller prints the variables after the call, which is the swapped pair.', 'Reading both cells through their pointers gives the final values.', 'In C++ the function returns nothing; main reads A and B afterwards.', 'Reporting the effect a function had on the caller\'s variables.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Two reads and two writes through fixed addresses, with two local copies of fixed size.' },
  },
  optimal: {
    name: 'A swap function that takes two pointers and one temporary',
    idea: 'Write swapValues(x, y) that receives two addresses. Save the value at x in temp, copy the value at y into the cell at x, then write temp into the cell at y. Because it works through addresses, the caller\'s A and B really change.',
    watch: ['memory', 'pA', 'pB', 'x', 'y', 'temp'],
    listing: `function solve({ A, B }) {
  const memory = [A, B];
  const pA = 0;
  const pB = 1;
  function swapValues(x, y) {
    const temp = memory[x];
    memory[x] = memory[y];
    memory[y] = temp;
  }
  swapValues(pA, pB);
  return [memory[pA], memory[pB]];
}`,
    notes: [
      header,
      N(2, 'Places A and B in two memory cells, at index 0 and index 1.', 'The function below must reach the variables themselves, so they live in memory cells.', 'An array of two numbers models two int variables in memory.', 'A plain pair of variables would be copied when passed, which is exactly the problem.', 'Showing pass-by-address in a language that passes numbers by value.'),
      N(3, 'Sets the pointer pA to 0, the address of A.', 'The function receives addresses, so the caller first takes the address of A.', 'The index of the cell plays the role of a memory address.', 'C++ writes this as &A when calling swapValues(&A, &B).', 'Preparing an argument for a function that changes a variable.'),
      N(4, 'Sets the pointer pB to 1, the address of B.', 'The second argument is the address of the second variable to change.', 'Index 1 is the cell holding B in the memory model.', 'Passing B itself would hand over a copy that the function cannot send back.', 'Preparing the second pointer argument of a swap.'),
      N(5, 'Enters swapValues with x and y, the two addresses to swap.', 'Wrapping the swap in a function makes it reusable for any two cells.', 'x and y are copies of the addresses, but both still point at the same cells.', 'Copying an address is harmless: the copy leads to the same variable.', 'Writing a helper that changes its caller\'s data, like std::swap.'),
      N(6, 'Saves the value at address x in temp.', 'The cell at x is overwritten on the next line and its value is needed later.', 'memory[x] dereferences x: it follows the address and reads the number.', 'Only one value needs saving, since the cell at y is read before it changes.', 'The first move of every temporary-variable swap.'),
      N(7, 'Copies the value at address y into the cell at address x.', 'The variable at x must end up holding the other variable\'s value.', 'Read through y, write through x; in C++ this is *x = *y.', 'Writing x = y would only change the local address, not the variable.', 'Writing through one pointer from another.'),
      N(8, 'Writes the saved value from temp into the cell at address y.', 'The variable at y must end up holding the old value from x.', 'temp kept the old value, which the cell at x no longer holds.', 'Writing memory[y] = memory[x] would copy the new value back by mistake.', 'Completing a swap through pointers.'),
      N(10, 'Calls swapValues with the addresses of A and B.', 'The swap happens inside the function, yet the caller\'s variables change.', 'The two addresses are passed; the function writes through them.', 'Passing the values A and B instead would leave the caller unchanged.', 'Calling a helper that modifies variables owned by the caller.'),
      N(11, 'Returns what the cells hold after the call, A first then B.', 'The driver prints A and B after the call, which shows the swap took effect.', 'Each cell is read through its pointer to get the final value.', 'The C++ function itself returns nothing; this return only reports the result.', 'Checking a function\'s side effect from the caller\'s side.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One saved value and three reads or writes through fixed addresses, whatever the numbers are.' },
  },
  teaching: {
    statement: 'Two whole numbers A and B are stored in variables. Write a function swapValues that receives the addresses of the two variables (pointers) and exchanges what they hold, so that after the call A has the old B and B has the old A. The function prints nothing; the caller shows the new A and then the new B.',
    inputFormat: 'A: a whole number from -100 to 100. B: a whole number from -100 to 100.',
    outputFormat: 'Two lines: the value of A after the call, then the value of B after the call.',
    intuition: 'A function normally gets copies of its arguments, so swapping the copies changes nothing for the caller. If it gets the addresses instead, it can follow them and change the original variables. Inside, the swap itself is the usual one: save one value, overwrite, restore.',
    bruteForce: 'Read both values through their pointers into two local copies, then write them back crossed over. Correct, but it uses two copies and is not packaged as a function the caller can reuse.',
    optimal: 'swapValues(x, y): temp = value at x; value at x = value at y; value at y = temp. Called as swapValues(address of A, address of B). Constant time and space.',
    edgeCases: ['A and B are equal: the swap still runs and leaves both unchanged.', 'Negative values move like any other value; the sign stays with the number.', 'Zero in either variable is swapped normally.'],
    mistakes: ['Swapping the pointers (x = y) instead of the values they point to: the variables do not change.', 'Writing the value at y from the value at x after x was already overwritten, so both end up equal.', 'Declaring the parameters as plain ints: the function swaps its own copies and the caller sees nothing.'],
    hints: ['If the function receives copies of A and B, can it change the caller\'s A and B at all?', 'What does the function need instead of the values, so it can reach the variables?', 'Inside, which single value must be saved before anything is overwritten?'],
    interview: 'Explain pass by value versus pass by address: with int* parameters you dereference to read and write. Mention that idiomatic C++ prefers references or std::swap, and that pointers allow a null check that references do not need.',
  },
  examples: [
    { name: 'Positive and negative', raw: { A: '12', B: '-5' }, why: 'Different signs make it easy to see that the values, not the addresses, traded places.' },
    { name: 'Equal values', raw: { A: '-8', B: '-8' }, why: 'Both cells hold the same number, so the swap leaves them unchanged but still runs every line.' },
    { name: 'Range ends', raw: { A: '100', B: '-100' }, why: 'The largest and smallest allowed values, the edge case of negative inputs.' },
    { name: 'Zero', raw: { A: '0', B: '7' }, why: 'Zero is written through the pointer into B like any other number.' },
  ],
  generate(rand) {
    return { A: S(randInt(rand, -100, 100)), B: S(rand() < 0.15 ? 0 : randInt(rand, -100, 100)) };
  },
});
