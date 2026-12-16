# Porting an LLD reference to Java and C++

Every LLD problem has a JavaScript reference, `bank/js/lNN-slug.js`, plus a planted bug in
`bank/js/lNN-slug.bad.js`. The TypeScript reference with its scenarios is in `bank/batch-0X/lNN-slug.ts`.
The Java and C++ ports go here:

```
bank/java/lNN-slug/ref/   Simulation.java + one file per top-level type (default package)
bank/java/lNN-slug/bad/   only the file(s) the bug changes, the whole file, first line "// Planted bug: …"
bank/cpp/lNN-slug/ref/    simulation.cpp (one file, #include "odyssey.hpp")
bank/cpp/lNN-slug/bad/    simulation.cpp with the bug, first line "// Planted bug: …"
```

The worked example is `l01-vending-machine` in both languages. The harness the learner compiles
with is in `harness/java` (Op, Json, Odyssey, plus the hidden Main) and `harness/cpp`
(odyssey.hpp, plus the hidden main.cpp). Read those, and do not change them.

## The rules

- **Same design, same outputs.** The same class names and responsibilities as the JS/TS reference,
  and byte-identical output lines. The judge compares strings exactly.
- **Refusals.** An invalid script must be refused with a message containing the stated text. In
  Java, throw `IllegalArgumentException` (or another RuntimeException) explicitly. In C++, call
  `odyssey::refuse("…")`: this toolchain has no exceptions (`-fno-exceptions`), and refuse() ends
  the program.
- **Java limits (the browser runs Java through TeaVM):** compile with `--release 11`, so no records,
  no switch expressions, no text blocks, no `instanceof` patterns. Keep the code plain. Default package, one top-level type per file, named as the file. No `Scanner`, no
  `printf` or `String.format`, no `System.out` at all (simulate returns its output), no reflection.
  Never rely on an implicit exception (a NullPointerException, an ArithmeticException, an index out
  of range) for a refusal: TeaVM cannot catch those. Check and throw explicitly.
- **C++ limits:** C++20, `-O2 -fno-exceptions -Wall`. No `try`, `throw`, RTTI tricks or threads.
  Compile warnings are allowed but keep them at zero if you can.
- **Numbers print like JavaScript.** JS prints `5` for a whole number and `2.5` for a fraction. Use
  `long` / `long long` where the values are whole. Where a value can be fractional, format it the
  way JS's `String(x)` would for the values the scenarios produce (a whole double prints without
  `.0`). Check every output against the scenarios, not by eye.
- **Ordering.** JS `Map` and `Set` keep insertion order. Use `LinkedHashMap` / `LinkedHashSet` in
  Java. In C++, `std::map` is sorted, not insertion-ordered: keep a vector of keys, or a vector of
  entries, wherever the JS code iterates a Map or Set and the order shows in the output.
- **Sorting.** JS `Array.prototype.sort` is stable; Java's `List.sort` / `Collections.sort` are
  stable; in C++ use `std::stable_sort`. Default JS sort with no comparator sorts as strings.
- **Planted bug.** Port the same bug as the JS `.bad.js` file (its first line names it), and keep
  that first-line comment.

## Checking

From `E:\odyssey`:

```
npx vitest run packages/engine-lld/src/harness -t "lld-NN"
```

Both languages' reference must pass every scenario, and both planted bugs must be caught. Never
change a scenario, the judge, the harness or the test to make a port pass.

## Python

```
bank/python/lNN-slug/ref/simulation.py   one file: the classes and def simulate(script)
bank/python/lNN-slug/bad/simulation.py   the whole file with the bug, first line "# Planted bug: …"
```

- Python 3.10+ standard library only (Pyodide runs the same files in the browser). The script is
  a list of dicts; `simulate` returns a list of str.
- Refuse by raising an exception (`ValueError`) whose message contains the stated text, or
  `refuse("…")` from `odyssey`.
- Idiomatic Python: classes with `__init__`, `abc.ABC` for roles, `dataclass` for plain records,
  `dict` keeps insertion order like a JS Map, `sorted(..., key=...)` is stable. Integers print
  like JS; for fractional values match JS `String(x)` (`2.5`, and a whole float printed without
  `.0`, e.g. via a small helper).
- Check: `npx vitest run packages/engine-lld/src/harness -t "Python references.*lld-NN"`.
