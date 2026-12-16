import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly a: number;
}

const header = solveNote(
  'creates a Student that stores a in memory it allocates itself, prints that value, and releases the memory when the object is done',
  'a, the number the object stores',
  'A plain function wraps the class so the playground can call it; the object\'s life cycle is the point of the exercise.',
  'Any object that owns a resource (memory, a file, a socket, a lock) and must give it back.',
);

const heapRows = (v: unknown): Array<readonly [string, string]> => (v instanceof Map ? [...v].map(([k, x]) => [`address ${S(k)}`, S(x)] as const) : []);

export const destructor = problem<In, number>({
  id: 'destructor',
  title: 'Destructor',
  source: restCredit(1257, 'Destructor', [tufPage('object-lifecycle-cpp-4', 'Destructor')]),
  family: 'math',
  catalogueIds: ['t1257'],
  fields: [{ name: 'a', label: 'Value a', hint: 'A whole number from 1 to 100.' }],
  limits: 'a is a whole number from 1 to 100, as in the original. Memory is modelled as a table from addresses (starting at 100) to values, because JavaScript manages memory itself.',
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', 1, 100);
    if (!a.ok) return a;
    return { ok: true, input: { a: a.input } };
  },
  oracle({ a }) {
    const cell: number[] = [a];
    return cell[0] ?? a;
  },
  format: (o) => S(o),
  pic(v, input) {
    const rows = heapRows(v['heap']);
    const ptr = typeof v['this.ptr'] === 'number' ? v['this.ptr'] : v['s'] !== null && typeof v['s'] === 'object' && typeof (v['s'] as { ptr?: unknown }).ptr === 'number' ? (v['s'] as { ptr: number }).ptr : null;
    if (ptr !== null) rows.push(['ptr points to', `address ${S(ptr)}`] as const);
    if (typeof v['printed'] === 'number') rows.push(['printed', S(v['printed'])] as const);
    const live = ptr !== null && rows.some(([k]) => k === `address ${S(ptr)}`);
    return hashViz([input.a], rows, null, live ? `address ${S(ptr)}` : null);
  },
  brute: {
    name: 'Free the memory by hand, from outside the class',
    idea: 'The constructor allocates a cell and stores a in it; after printing, the code that made the object deletes the cell itself. It works here, but every user of the class must remember the free, exactly once, on every path out (including early returns and errors). Forget it and the memory leaks.',
    watch: ['heap', 'value', 'this.ptr', 's', 'printed'],
    listing: `function solve({ a }) {
  const heap = new Map();
  class Student {
    constructor(value) {
      this.ptr = 100 + heap.size;
      heap.set(this.ptr, value);
    }
  }
  const s = new Student(a);
  const printed = heap.get(s.ptr);
  heap.delete(s.ptr);
  return printed;
}`,
    notes: [
      header,
      N(2, 'Sets up heap, a table standing for dynamic memory: address to value.', 'JavaScript frees memory on its own, so the allocation and the free are modelled to be seen.', 'A Map from an address number to the value stored there.', 'Real C++ uses new int(value) and delete; the table only makes those two steps visible.', 'Modelling manual memory in a garbage-collected language.'),
      N(3, 'Declares the class Student, which will own one memory cell.', 'The task asks for a class named Student with a public pointer field ptr.', 'class Student { … } defines the type; this version has no destructor.', 'Adding a destructor would make the class free its own memory.', 'Classes that own a resource.'),
      N(4, 'Starts the constructor, which receives the value to store.', 'The memory must be allocated and filled when the object is created.', 'In C++, Student(int value) { ptr = new int(value); }.', 'Storing the int directly as a field would need no dynamic memory, which the task forbids.', 'Acquiring a resource at creation.'),
      N(5, 'Allocates a fresh address and keeps it in this.ptr.', 'The pointer field is how the object finds its memory later.', 'The next free address is 100 plus the number of cells in use.', 'Real allocators pick the address; any unused one works for the model.', 'new returning an address.'),
      N(6, 'Stores the value at that address.', 'The allocated cell must hold a so it can be printed.', 'heap.set writes value under the address in this.ptr.', 'new int(value) in C++ allocates and fills in one expression.', 'Writing through a pointer: *ptr = value.'),
      N(9, 'Creates the Student, which allocates and fills its cell.', 'The object now owns one cell holding a.', 'new runs the constructor with value = a.', 'A stack object in C++ (Student s(a);) behaves the same way here.', 'Creating an object that owns memory.'),
      N(10, 'Reads the value the pointer points to: the number to print.', 'The task prints *ptr, which must equal a.', 'heap.get looks up the address stored in s.ptr.', 'Reading a straight from the input would skip the pointer the task is about.', 'Dereferencing a pointer.'),
      N(11, 'Frees the cell by hand, from outside the class.', 'Memory that is never freed is a leak; here the caller has to remember.', 'heap.delete removes the address; in C++ this is delete s.ptr.', 'A destructor would do this automatically when the object\'s life ends.', 'Manual clean-up, the job a destructor takes over.'),
      N(12, 'Returns the printed value.', 'The expected output is exactly a.', 'printed was read before the cell was freed, so it is still valid.', 'Reading the cell after freeing it would be a use-after-free bug.', 'Producing the output after clean-up.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One cell is allocated, read and freed, a fixed amount of work and memory whatever a is.' },
  },
  optimal: {
    name: 'A destructor that frees the memory',
    idea: 'Give the class a destructor (~Student() in C++, a destroy method in this model) that deletes the cell ptr points to. It runs automatically when the object\'s life ends, so whoever creates a Student can never forget the free: the class cleans up after itself.',
    watch: ['heap', 'value', 'this.ptr', 's', 'printed'],
    listing: `function solve({ a }) {
  const heap = new Map();
  class Student {
    constructor(value) {
      this.ptr = 100 + heap.size;
      heap.set(this.ptr, value);
    }
    destroy() {
      heap.delete(this.ptr);
    }
  }
  const s = new Student(a);
  const printed = heap.get(s.ptr);
  s.destroy();
  return printed;
}`,
    notes: [
      header,
      N(2, 'Sets up heap, a table standing for dynamic memory: address to value.', 'JavaScript frees memory on its own, so the allocation and the free are modelled to be seen.', 'A Map from an address number to the value stored there.', 'Real C++ uses new int(value) and delete; the table only makes those two steps visible.', 'Modelling manual memory in a garbage-collected language.'),
      N(3, 'Declares the class Student, which owns one memory cell and frees it.', 'The task asks for a class named Student with a pointer field and a destructor.', 'class Student { … } holds the constructor and the destructor.', 'Without the destructor every caller must free the cell by hand.', 'Classes that own a resource (the RAII idea).'),
      N(4, 'Starts the constructor, which receives the value to store.', 'The memory must be allocated and filled when the object is created.', 'In C++, Student(int value) { ptr = new int(value); }.', 'Storing the int directly as a field would need no dynamic memory, which the task forbids.', 'Acquiring a resource at creation.'),
      N(5, 'Allocates a fresh address and keeps it in this.ptr.', 'The pointer field is how the object, and its destructor, find the memory later.', 'The next free address is 100 plus the number of cells in use.', 'Real allocators pick the address; any unused one works for the model.', 'new returning an address.'),
      N(6, 'Stores the value at that address.', 'The allocated cell must hold a so it can be printed.', 'heap.set writes value under the address in this.ptr.', 'new int(value) in C++ allocates and fills in one expression.', 'Writing through a pointer: *ptr = value.'),
      N(8, 'Starts the destructor: in C++ it is ~Student(), with no parameters and no return type.', 'It runs by itself when the object goes out of scope or is deleted, so clean-up cannot be forgotten.', 'JavaScript has no destructors, so a destroy method stands in and is called where C++ would call it.', 'Relying on callers to free memory spreads the duty everywhere.', 'Releasing anything an object acquired.'),
      N(9, 'Frees the cell ptr points to.', 'Each new needs exactly one matching delete, or memory leaks.', 'heap.delete removes the address; in C++ this is delete ptr.', 'Freeing twice (a copy of the object freeing it again) is a double-free bug.', 'The body of almost every destructor that owns memory.'),
      N(12, 'Creates the Student, which allocates and fills its cell.', 'The object now owns one cell holding a.', 'new runs the constructor with value = a.', 'A stack object in C++ (Student s(a);) gets its destructor called at the closing brace.', 'Creating an object that owns memory.'),
      N(13, 'Reads the value the pointer points to: the number to print.', 'The task prints *ptr, which must equal a.', 'heap.get looks up the address stored in s.ptr.', 'Reading a straight from the input would skip the pointer the task is about.', 'Dereferencing a pointer.'),
      N(14, 'Ends the object\'s life, which runs the destructor.', 'In C++ this happens automatically at the end of the scope; the model calls it at that point.', 'Calls destroy on s, which deletes its cell.', 'Freeing from outside works too but puts the duty on every caller.', 'The moment scope ends and destructors run.'),
      N(15, 'Returns the printed value.', 'The expected output is exactly a, and the heap is empty again.', 'printed was read while the cell was still alive.', 'Reading the cell after the destructor ran would be a use-after-free bug.', 'Producing the output after clean-up.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One cell is allocated, read and freed by the destructor, a fixed amount of work and memory whatever a is.' },
  },
  teaching: {
    statement: 'Write a class Student with a public pointer field ptr. Its constructor allocates one whole number dynamically, stores a there and keeps the address in ptr; its destructor frees that memory. Create a Student from a and print the value ptr points to.',
    inputFormat: 'a: a whole number from 1 to 100.',
    outputFormat: 'One number: the value stored through the pointer, which is a.',
    intuition: 'Whoever allocates memory must free it exactly once. Tying the free to the object\'s end of life (the destructor) means the class keeps that promise itself, however the object is used.',
    bruteForce: 'Free the memory by hand from outside after printing. Correct here, but every caller must remember it on every path, and forgetting leaks memory.',
    optimal: 'Allocate in the constructor, free in the destructor ~Student() { delete ptr; }. The object owns its memory for exactly its lifetime. O(1).',
    edgeCases: ['a = 1 and a = 100, the limits, are printed exactly.', 'The value must be read before the memory is freed; afterwards the pointer dangles.', 'Copying the object copies the pointer, so two destructors would free the same memory (the rule of three).'],
    mistakes: ['Forgetting the destructor, so the memory leaks.', 'Using delete[] for memory from new int, or delete for memory from new int[n].', 'Reading *ptr after the destructor ran (use after free).', 'Copying an object that owns a raw pointer without a copy constructor, causing a double free.'],
    hints: ['What runs automatically when an object goes out of scope?', 'Each new needs how many matching deletes?'],
    interview: 'Explain RAII: acquire in the constructor, release in the destructor. Mention the rule of three (or five) for classes that own raw pointers, and that std::unique_ptr removes the need to write the destructor at all.',
  },
  examples: [
    { name: 'A middle value', raw: { a: '58' }, why: 'The cell holds 58, it is printed, then the destructor empties the heap.' },
    { name: 'Smallest value', raw: { a: '1' }, why: 'The lower limit goes through the pointer unchanged.' },
    { name: 'Largest value', raw: { a: '100' }, why: 'The upper limit goes through the pointer unchanged.' },
  ],
  generate(rand) {
    return { a: S(rand() < 0.2 ? (rand() < 0.5 ? 1 : 100) : randInt(rand, 1, 100)) };
  },
});
