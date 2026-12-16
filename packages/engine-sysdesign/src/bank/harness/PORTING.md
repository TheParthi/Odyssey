# Porting a System Design reference to Java, C++ and Python

Every implementation problem has a reference `solve(input, rec)` in TypeScript,
`bank/batch-NN/pNNN-slug.ts`, with its `cases` and `invalid` inputs. The learner's contract
(`learner.ts`, `sdContract`) is `solve(input)` → output; the recorder is not part of it. A port is
judged by the same `judgeSolve` on the same cases as JavaScript.

## Layout

```
bank/java/sd-NNN/ref/Solution.java     public final class Solution { public static Object solve(Object input) }
bank/java/sd-NNN/bad/Solution.java     the whole file with one planted bug, first line "// Planted bug: …"
bank/cpp/sd-NNN/ref/solution.cpp       #include "odyssey.hpp"; odyssey::Value solve(const odyssey::Value& input)
bank/cpp/sd-NNN/bad/solution.cpp       first line "// Planted bug: …"
bank/python/sd-NNN/ref/solution.py     def solve(input)
bank/python/sd-NNN/bad/solution.py     first line "# Planted bug: …"
```

The folder name is the problem id (`sd-001`). Helper classes in Java go in extra files in the same
folder (default package, one top-level type per file). The worked example is `sd-001` in all three.

The harness (`harness/java`, `harness/cpp`, `harness/python`) parses the input, calls `solve`, and
prints the output marked. Read it, and do not change it to make a port pass.

## The rules

- **Same algorithm, same output.** Port the reference's logic, idiomatically. The output is
  compared with `sameShape` and the problem's `equal` (deep equality, or `near(tol)` for numbers):
  same keys, same list lengths and order, same types (a number is never `null`, a whole number is
  a number either way).
- **Refusals.** Each invalid input must be refused with a message containing the stated text; copy
  the reference's message. Java: `throw new IllegalArgumentException(…)` explicitly (TeaVM cannot
  catch implicit NullPointer/Arithmetic/Index exceptions, so check and throw). C++: call
  `odyssey::refuse("…")` (no exceptions, `-fno-exceptions`). Python: `raise ValueError(…)`.
- **Inputs.** Java gets `Map` / `List` / `String` / `Long` / `Double` / `Boolean` / null (read with
  `Json.map`, `Json.list`, `Json.num`, `Json.lng`…); return the same kinds. C++ gets
  `odyssey::Value` (read with `at`, `get`, `num`, `integer`, `str`, `items`; build with `obj`,
  `set`, `list`, `num_value`, `integer_value`, `text`, `boolean_value`, `null_value`). Python gets
  dict / list / str / int / float / bool / None. A JSON `1` arrives as a whole number even where the
  reference treats it as a fraction: read numbers with `Json.num` / `odyssey::num`.
- **Infinity** crosses both ways as `1e999` and reads as Infinity (`Double.POSITIVE_INFINITY`,
  `INFINITY`, `float("inf")`). NaN is written as `null`.
- **Java limits (TeaVM in the browser):** `--release 11`: no records, switch expressions, text
  blocks or `instanceof` patterns. No `Scanner`, `String.format`, reflection, and no `System.out`
  (solve returns its output).
- **C++ limits:** C++20, `-O2 -fno-exceptions -Wall`. No `try`/`throw`, RTTI tricks or threads.
- **Ordering.** JS objects and `Map` keep insertion order: use `LinkedHashMap` in Java, a vector
  (or `odyssey::set`, which keeps first-set order) in C++, `dict` in Python. JS `sort` is stable:
  Java `List.sort` and Python `sorted` are too; in C++ use `std::stable_sort`. A JS sort with no
  comparator sorts as strings.
- **Strings built from numbers** (in an output) must match JS `String(x)` / `toFixed`: a whole
  double prints without `.0`. Check against the cases, not by eye.
- **Planted bug.** One small, realistic mistake (a wrong rule, an off-by-one, a missed edge) that
  at least one case catches. Name it on the first line.

## Checking one port

From `E:\odyssey`:

```
npx vitest run --maxWorkers=2 packages/engine-sysdesign/src/bank/harness -t "sd-NNN"
```

Every language's reference must pass every case and refuse every invalid input, and every
planted bug must fail at least one. One language only: `-t "SD Python ports.*sd-NNN"` (or
`SD Java ports`, `SD C++ ports`). C++ compiles in WebAssembly and takes ~25 s per program; set
`ODYSSEY_SKIP_CPP=1` to skip it while iterating (skipped is never passed). Then add the id to
`REQUIRED_PORTS` in `coverage.test.ts` (or, once all 150 are ported, set `REQUIRE_ALL_PORTS`).

Never change a case, the judge, the harness or a test to make a port pass.
