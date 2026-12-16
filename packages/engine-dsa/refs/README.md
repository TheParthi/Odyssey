# Reference solutions in Java, C++ and Python

One file per problem, per language, per approach: `refs/<lang>/<approach>/<id>.<ext>`.
- `<lang>`: `java` (`.java`), `cpp` (`.cpp`), `python` (`.py`).
- `<approach>`: `optimal` (the AlgorithmDef's own approach), `better`, `brute` (only where the problem's `approaches` has that key).
- The file is exactly what a learner would type in the editor for that problem: the starter from
  `foreignSupport(def).starter[lang]` with the body filled in (Java: `class Solution`; C++: the
  `solve` function or `class Solution`; Python: `def solve` or `class Solution`).

`refs/verified/<who>.json` records each file that passed the real judge (examples + 40 hidden
tests, real compilers), keyed `<lang>/<approach>/<id>` with the file's SHA-256. A file edited
after it was verified no longer counts. The coverage test counts only verified files.
See E:\odyssey-status\LANG-SPLIT.md for the tools.
