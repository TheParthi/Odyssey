import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly kinds: string[];
}

const MAX = 6;
const BASE_MSG = 'Base show() ran';
const DERIVED_MSG = 'Derived show() ran';

const header = solveNote(
  'creates one object per entry of kinds, holds each through a Base-typed reference, calls show() on it and returns the lines printed',
  'kinds, the class of each object to create, in order',
  'Classes are the point of the exercise: the call through a base reference must reach the right show().',
  'Plug-in style code: one loop calls draw(), save() or show() on many objects without knowing their exact classes.',
);

/** One row per object: its real class and what its show() printed so far. */
function picture(v: Vars, input: In): Viz {
  const shown = Array.isArray(v['shown']) ? (v['shown'] as unknown[]).map(S) : [];
  const rows = input.kinds.map((k, j) => [k, shown[j] ?? '']);
  return gridViz(rows, {
    rowLabels: input.kinds.map((_, j) => `object ${S(j)}`),
    colLabels: ['real class', 'show() printed'],
    tones: rows.map((r, j) => [j === shown.length ? ('on' as const) : ('plain' as const), r[1] === '' ? ('muted' as const) : ('done' as const)]),
    current: shown.length < rows.length ? [shown.length, 0] : null,
    depsLabel: 'every object is reached through a reference of type Base',
  });
}

export const runtimeDisplayResolution = problem<In, string>({
  id: 'runtime-display-resolution',
  title: 'Runtime Display Resolution',
  source: restCredit(1262, 'Runtime Display Resolution', [tufPage('runtime-polymorphism-cpp-1', 'Runtime Display Resolution')]),
  family: 'math',
  catalogueIds: ['t1262'],
  fields: [{ name: 'kinds', label: 'Objects to create', hint: `1 to ${S(MAX)} class names, each Base or Derived, separated by commas.` }],
  limits: `1–${S(MAX)} objects, each of class Base or Derived. (The original reads no input: it makes exactly one Derived object behind a Base pointer and calls show() once. Here you choose the objects, so the same call can be watched resolving to either version. The printed messages are Odyssey's own wording.)`,
  parse(raw): Parsed<In> {
    const parts = (raw['kinds'] ?? '').split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length === 0) return err('kinds', 'Enter at least one class name: Base or Derived, separated by commas.');
    if (parts.length > MAX) return err('kinds', `${S(parts.length)} objects is over the limit of ${S(MAX)}.`);
    const kinds: string[] = [];
    for (const p of parts) {
      const low = p.toLowerCase();
      if (low === 'base') kinds.push('Base');
      else if (low === 'derived') kinds.push('Derived');
      else return err('kinds', `"${p}" is not a class here; use Base or Derived.`);
    }
    return { ok: true, input: { kinds } };
  },
  oracle({ kinds }) {
    const message: Readonly<Record<string, string>> = { Base: BASE_MSG, Derived: DERIVED_MSG };
    return kinds.map((k) => message[k] ?? '').join('\n');
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'A type tag and a hand-written check',
    idea: 'Without virtual functions, each object carries a tag naming its class, and one show routine checks the tag with an if/else to decide what to print. It works, but every new class means editing that check, and forgetting one silently prints the base message.',
    watch: ['kind', 'obj', 'shown'],
    listing: `function solve({ kinds }) {
  const shown = [];
  for (const kind of kinds) {
    const obj = { tag: kind };
    if (obj.tag === 'Derived') {
      shown.push('${DERIVED_MSG}');
    } else {
      shown.push('${BASE_MSG}');
    }
  }
  return shown.join('\\n');
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of printed lines.', 'Each call to show prints one line, and the answer is all of them in order.', 'An empty array; every show adds one line to its end.', 'Building one string directly would also work; a list keeps one line per object.', 'Collecting console output to check it.'),
      N(3, 'Takes the requested objects one by one.', 'Each one is created and asked to show itself, in the given order.', 'for...of gives each class name in kinds.', 'An index loop would work too; the index is never needed here.', 'Processing a list of items in order.'),
      N(4, 'Creates the object as a plain record tagged with its class name.', 'With no real classes, the tag is the only way to know what the object is.', 'The record { tag: kind } stores "Base" or "Derived".', 'This is how C code fakes polymorphism: a struct with a type field.', 'Tagged records or unions in languages without virtual dispatch.'),
      N(5, 'Checks whether the object is tagged Derived.', 'Only the tag says which message this object should print.', 'Compares the tag with the text "Derived".', 'A switch over the tag scales a little better, but every new class still edits it.', 'Manual dispatch on a type field.'),
      N(6, 'Prints the Derived message.', 'A Derived object must show its own, overriding version.', 'Adds the Derived line to the output.', 'This line lives far from the Derived "class"; real methods keep them together.', 'One branch of a hand-written dispatch.'),
      N(8, 'Prints the Base message.', 'Anything not tagged Derived is treated as a plain Base object.', 'Adds the Base line to the output.', 'Falling back to Base hides mistakes: a mistyped tag also lands here.', 'The default branch of a dispatch.'),
      N(11, 'Returns the printed lines, one per row.', 'The checker compares the full output, line by line.', 'join with a line break puts each message on its own row.', 'Returning the list would hide whether the lines are printed in order.', 'Turning collected output into the final text.'),
    ],
    complexity: { time: 'O(k)', space: 'O(k)', reason: 'k objects, each created and checked once; the output holds one line per object.' },
  },
  optimal: {
    name: 'Virtual dispatch: override show() in Derived',
    idea: 'Give Base a show() method and let Derived override it. Every object is then used through a Base-typed reference, and the call ref.show() runs the version of the object\'s real class, chosen at run time. Adding a class means adding a class, not editing a check.',
    watch: ['kind', 'ref', 'shown'],
    listing: `function solve({ kinds }) {
  class Base {
    show() {
      return '${BASE_MSG}';
    }
  }
  class Derived extends Base {
    show() {
      return '${DERIVED_MSG}';
    }
  }
  const shown = [];
  for (const kind of kinds) {
    const ref = kind === 'Derived' ? new Derived() : new Base();
    shown.push(ref.show());
  }
  return shown.join('\\n');
}`,
    notes: [
      header,
      N(2, 'Declares the Base class.', 'Base defines the show() that every object can be asked for.', 'In C++ the method must be marked virtual so a call through Base* looks up the real class.', 'Without virtual, C++ would bind ref->show() to Base::show at compile time.', 'Declaring the interface of a class hierarchy.'),
      N(3, 'Enters Base\'s show(), the base version.', 'Plain Base objects, and classes that do not override it, use this version.', 'The method is looked up on the object at run time; JavaScript methods are always virtual.', 'In C++: virtual void show() { cout << ...; }.', 'The default implementation in a hierarchy.'),
      N(4, 'Produces the Base message.', 'This is the line a plain Base object prints.', 'Returns the text instead of printing, so the output can be collected.', 'Printing directly from the method works the same in C++.', 'A base-class method body.'),
      N(7, 'Declares Derived, which inherits from Base.', 'A Derived is a Base, so it can be held through a Base-typed reference.', 'extends Base sets up the inheritance, like class Derived : public Base in C++.', 'Public inheritance is what lets a Derived* convert to a Base*.', 'Extending a class to change one behaviour.'),
      N(8, 'Enters Derived\'s show(), which overrides Base\'s.', 'A Derived object must print its own message even when reached through Base.', 'Same name and parameters as Base::show, so it replaces it for Derived objects.', 'In C++ add override so the compiler checks the signatures really match.', 'Overriding a virtual method.'),
      N(9, 'Produces the Derived message.', 'This is the line a Derived object prints, whatever the reference type.', 'Returns the text for the caller to collect.', 'Calling the Base version too would be super.show(), which is not wanted here.', 'A derived-class method body.'),
      N(12, 'Starts an empty list of printed lines.', 'Each show() call contributes one line, in order.', 'An empty array; every call adds one line to its end.', 'One growing string would also do; a list keeps one line per object.', 'Collecting console output to check it.'),
      N(13, 'Takes the requested objects one by one.', 'Each one is created and asked to show itself, in the given order.', 'for...of gives each class name in kinds.', 'The loop body is the same for every class: no checks on the type.', 'Treating many objects uniformly.'),
      N(14, 'Creates the object and keeps it in a Base-typed reference.', 'This is solve() from the original: a new Derived handed back as a Base*.', 'new Derived() or new Base() builds the object; ref only promises it is some kind of Base.', 'The choice of class happens once, here, and nowhere else.', 'Factories that return a base pointer to a concrete object.'),
      N(15, 'Calls show() through the base reference and records the line.', 'The call must reach the real class\'s version: that is runtime polymorphism.', 'ref.show() looks up show on the object\'s own class first, then on Base.', 'The brute force needed an if here; dispatch makes the check disappear.', 'Calling an overridden method through a base reference.'),
      N(17, 'Returns the printed lines, one per row.', 'The checker compares the full output, line by line.', 'join with a line break puts each message on its own row.', 'Returning the list would hide whether the lines are printed in order.', 'Turning collected output into the final text.'),
    ],
    complexity: { time: 'O(k)', space: 'O(k)', reason: 'k objects, each created once with one dispatched call; the output holds one line per object.' },
  },
  teaching: {
    statement: 'Write a class Base with a method show() that prints a message saying the Base version ran, and a class Derived that inherits from Base and overrides show() to print a message saying the Derived version ran. Create each requested object, keep it only through a reference of type Base, and call show() on it. Return the lines printed.',
    inputFormat: 'kinds: 1 to 6 class names, each Base or Derived, separated by commas. (The original has no input and creates a single Derived object.)',
    outputFormat: `One line per object, in order: "${BASE_MSG}" or "${DERIVED_MSG}", depending on the object's real class.`,
    intuition: 'The reference type says what you may call; the object\'s real class says which code runs. Marking show() virtual in Base (automatic in JavaScript) makes the call look at the object, so a Derived behind a Base pointer still prints its own message.',
    bruteForce: 'Store a type tag in every object and decide what to print with an if/else on the tag. Correct, but the check must be edited for every new class.',
    optimal: 'Declare show() virtual in Base and override it in Derived; create the object, hold it as Base, call show(). The language picks the version at run time through the virtual table. O(1) per call.',
    edgeCases: ['A Derived object behind a Base reference: the case the original tests, which must print the Derived message.', 'A plain Base object prints the Base message.', 'Mixed lists such as Base, Derived, Base: each call resolves on its own.'],
    mistakes: ['Forgetting virtual on Base::show in C++, so the Base message prints for a Derived object.', 'Returning the object by value as a Base, which slices off the Derived part.', 'Changing the parameter list in Derived, which hides Base::show instead of overriding it (override catches this).', 'Deleting through a Base pointer without a virtual destructor.'],
    hints: ['What decides which show() runs: the type of the pointer or the type of the object?', 'Which keyword in C++ tells the compiler to decide at run time?', 'How could the compiler warn you if Derived::show does not really override anything?'],
    interview: 'Explain compile-time versus run-time binding, the virtual table (vtable) and virtual pointer behind it, why override is good practice, object slicing when passing by value, and why a polymorphic base needs a virtual destructor.',
  },
  examples: [
    { name: 'The original case: one Derived', raw: { kinds: 'Derived' }, why: 'A Derived object behind a Base reference must still print the Derived message.' },
    { name: 'A plain Base', raw: { kinds: 'Base' }, why: 'With no override involved, the Base version runs.' },
    { name: 'A mixed list', raw: { kinds: 'Base, Derived, Derived, Base' }, why: 'The same call site resolves to a different version for each object, decided at run time.' },
  ],
  generate(rand) {
    const k = randInt(rand, 1, rand() < 0.7 ? 3 : MAX);
    const kinds = Array.from({ length: k }, (): string => (rand() < 0.5 ? 'Base' : 'Derived'));
    return { kinds: kinds.join(', ') };
  },
});
