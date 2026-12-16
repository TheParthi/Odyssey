import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly a: number;
}

const header = solveNote(
  'stores the address of a in the pointer p and returns the value read back through p',
  'a, the whole number held by the variable',
  'JavaScript has no raw pointers, so memory is an array and a pointer is an index into it.',
  'Any code that reaches a variable through its address: output parameters, linked structures, arrays.',
);

const NAMES = ['x', 'y', 'a'];

function cell(x: unknown): string {
  return typeof x === 'number' ? S(x) : x === null ? 'null' : '';
}

/** The memory cells with their variable names, plus the pointer and helpers. */
function memoryPic(v: Readonly<Record<string, unknown>>, helpers: ReadonlyArray<string>): Viz {
  const mem = Array.isArray(v['memory']) ? (v['memory'] as unknown[]) : [];
  const p = typeof v['p'] === 'number' ? v['p'] : -1;
  const rows: string[][] = [
    ...NAMES.map((name, k) => [cell(mem[k]), `variable ${name}`]),
    ...helpers.map((h) => [cell(v[h]), h === 'p' || h === 'addr' || h === 'addrA' ? 'an address' : 'a value read']),
  ];
  return gridViz(rows, {
    rowLabels: [...NAMES.map((_, k) => `memory[${S(k)}]`), ...helpers],
    colLabels: ['holds', 'meaning'],
    tones: rows.map((r, k) => [k === p ? ('on' as const) : r[0] === '' ? ('muted' as const) : ('plain' as const), 'plain' as const]),
    depsLabel: 'memory cells are variables; a pointer holds the index of a cell',
  });
}

export const declareAndDereferenceAPointer = problem<In, number>({
  id: 'declare-and-dereference-a-pointer',
  title: 'Declare and Dereference a Pointer',
  source: restCredit(1247, 'Declare and Dereference a Pointer', [tufPage('pointer-cpp-1', 'Declare and Dereference a Pointer')]),
  family: 'math',
  catalogueIds: ['t1247'],
  fields: [{ name: 'a', label: 'a', hint: 'A whole number from 1 to 100.' }],
  limits: 'a is a whole number from 1 to 100, as in the original (a C++ exercise where p starts as a null int pointer).',
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', 1, 100);
    if (!a.ok) return a;
    return { ok: true, input: { a: a.input } };
  },
  oracle({ a }) {
    const box = { value: a };
    return box.value;
  },
  format: (o) => S(o),
  pic(v) {
    return memoryPic(v, ['p', 'value']);
  },
  brute: {
    name: 'Find the address by looking the name up in a symbol table',
    idea: 'Keep a table of variable names beside memory, scan it until the name "a" is found, and store that position in p. Then follow p to read the value. It works, but it searches for an address the program already knew when a was declared.',
    watch: ['names', 'memory', 'p', 'addr'],
    pic(v) {
      return memoryPic(v, ['p', 'addr']);
    },
    listing: `function solve({ a }) {
  const names = ['x', 'y', 'a'];
  const memory = [0, 0, a];
  let p = null;
  for (let addr = 0; addr < names.length; addr++) {
    if (names[addr] === 'a') {
      p = addr;
    }
  }
  return memory[p];
}`,
    notes: [
      header,
      N(2, 'Lists the names of the three variables in memory order.', 'This brute force finds a by its name, so it needs a name for every cell.', 'names[k] is the name of the variable stored in memory[k].', 'A compiler keeps such a table, but a running program never needs to search it.', 'A debugger or interpreter mapping names to locations.'),
      N(3, 'Places three variables in memory, with a in the last cell.', 'A pointer only makes sense if the value lives in some cell it can point to.', 'x and y hold 0; the third cell holds the input a.', 'Other variables around a show that the address really picks one cell.', 'Modelling memory to show what pointers do.'),
      N(4, 'Declares the pointer p, pointing at nothing yet.', 'The problem gives p as a null pointer that must be set.', 'null stands for nullptr, the address of no variable.', 'Leaving p undefined would hide whether it was set on purpose.', 'Declaring a pointer before it has a target.'),
      N(5, 'Visits each address addr from 0 to the last cell.', 'The brute force does not know where a is, so it looks at every cell.', 'addr runs over 0, 1 and 2.', 'Taking the address directly when a is declared avoids the search.', 'A linear search over a small table.'),
      N(6, 'Checks whether the variable at addr is named a.', 'Only the cell named a may be stored in the pointer.', "Compares names[addr] with the text 'a'.", 'Searching memory for the value a instead could pick x or y if they held the same number.', 'Matching a key while scanning a table.'),
      N(7, 'Stores the found address in p.', 'From now on p points at a.', 'p takes the index of the cell named a.', 'In C++ this is p = &a, with no search at all.', 'Pointing a pointer at a variable.'),
      N(10, 'Returns the value read through p.', 'Dereferencing means following the address to the value it leads to.', 'memory[p] reads the cell whose index p holds; in C++ this is *p.', 'Returning p itself would print an address, not the number.', 'Reading a variable through a pointer.'),
    ],
    complexity: { time: 'O(k)', space: 'O(k)', reason: 'The name table of k variables is scanned once and stored beside memory; here k is 3.' },
  },
  optimal: {
    name: 'Take the address when a is placed, then dereference',
    idea: 'The address of a is known the moment a is put in memory: it is the cell it went into. Store that address in p (C++: p = &a), then read the value at the address (C++: *p). No search is needed.',
    watch: ['memory', 'addrA', 'p', 'value'],
    listing: `function solve({ a }) {
  const memory = [0, 0];
  const addrA = memory.length;
  memory.push(a);
  let p = null;
  p = addrA;
  const value = memory[p];
  return value;
}`,
    notes: [
      header,
      N(2, 'Sets up memory with two other variables, x and y, already in it.', 'a will land in the next free cell, not at index 0, so its address is not obvious.', 'Two cells holding 0 stand for x and y.', 'Starting with empty memory would make every address 0, hiding the idea.', 'Modelling a stack frame with several variables.'),
      N(3, 'Records the address the next variable will get, the first free cell.', 'This is the address of a, known before a is even stored.', 'memory.length is the index the next push will use.', 'Searching afterwards for a cell holding a could find a different variable with the same value.', 'Remembering where something is stored at the moment of storing it.'),
      N(4, 'Stores a in memory at address addrA.', 'Declaring int a puts its value into one cell of memory.', 'push writes a into index addrA.', 'Writing memory[addrA] = a would do the same here.', 'Declaring a variable that a pointer will reach.'),
      N(5, 'Declares the pointer p as null.', 'The exercise starts with p pointing at nothing.', 'null models nullptr.', 'Dereferencing p now would be an error, which is why it is set before use.', 'A pointer declared before its target is known.'),
      N(6, 'Stores the address of a in p.', 'This is the "declare" half of the task: p now points to a.', 'p takes the value addrA; in C++ this is p = &a.', 'Copying a into p would store the number, not where it lives.', 'Pointing a pointer at an existing variable.'),
      N(7, 'Reads the value at the address held by p into value.', 'This is the "dereference" half: following p gives back a.', 'memory[p] looks up the cell at index p; in C++ this is *p.', 'Reading memory[addrA] directly would skip the pointer the task asks for.', 'Dereferencing a pointer to read its target.'),
      N(8, 'Returns the value read through the pointer.', 'The driver prints this value, which equals a.', 'value is the number stored in a.', 'The C++ function prints with cout instead of returning.', 'Reporting what a pointer points to.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One address is taken and one cell is read, whatever the value of a.' },
  },
  teaching: {
    statement: 'A whole number a is stored in a variable, and a pointer p starts out pointing at nothing (null). Make p point to a by storing the address of a in it, then print the value of a by reading it through p, not by using a directly.',
    inputFormat: 'a: a whole number from 1 to 100.',
    outputFormat: 'One line: the value read through p, which equals a.',
    intuition: 'A pointer holds an address, the place where a variable lives. "Taking the address" (&a) gives that place; "dereferencing" (*p) follows it back to the value stored there. Doing one then the other returns the original value.',
    bruteForce: 'Look the variable up by name in a table of variable names, store the position found in p, then read memory at p. Correct, but it searches for something already known.',
    optimal: 'p = &a; print *p. In the model: remember the cell a was stored in, put that index in p, read memory[p]. O(1).',
    edgeCases: ['a = 1 and a = 100, the ends of the range, are read back unchanged.', 'Other variables may hold the same number as a; the pointer still picks a\'s own cell.', 'p must be set before it is dereferenced; reading through null is an error.'],
    mistakes: ['Printing p instead of *p, which prints an address.', 'Writing *p = &a or p = a, mixing up the address and the value.', 'Dereferencing p while it is still null.'],
    hints: ['What operator gives the address of a variable?', 'Once p holds an address, how do you get the value stored there?'],
    interview: 'Explain & (address-of) and * (dereference) and that int* p declares a pointer. Mention nullptr checks, and that the C++ stub takes p by reference (int*&) so that setting p inside the function changes the caller\'s pointer.',
  },
  examples: [
    { name: 'A typical value', raw: { a: '42' }, why: 'An ordinary value: the address search runs over all three names.' },
    { name: 'Smallest a', raw: { a: '1' }, why: 'The lower end of the range is read back through the pointer unchanged.' },
    { name: 'Largest a', raw: { a: '100' }, why: 'The upper end of the range, read back through p.' },
  ],
  generate(rand) {
    const r = rand();
    return { a: S(r < 0.1 ? 1 : r < 0.2 ? 100 : randInt(rand, 1, 100)) };
  },
});
