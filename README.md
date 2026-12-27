# Odyssey

**Live: https://odyssey-tech.pages.dev**

**Practise software engineering, and watch every line run.**

Odyssey is a free website for learning and practising software engineering: data structures and
algorithms, SQL, low-level design and system design. You write real code, it runs inside your own
browser, and you can watch what each line did.

![The front page: a sort running, with the code beside the picture](docs/images/home.png)

## What is in it

| Studio | What you can do |
|---|---|
| **Data structures and algorithms** | 1,549 problems ready to practise, in Java, Python, C++ and JavaScript, with solutions to watch step by step |
| **SQL** | 376 problems on a real PostgreSQL that runs in the page |
| **Low-level design** | 47 object-oriented designs, with classes you can run in a terminal |
| **System design** | 150 problems to build and 18 interview questions to design |
| **Also** | A compiler page, a Git studio, a project lab, timed practice and revision |

There are accounts (email or Google), a daily streak, a profile, a yearly activity grid, and a private
admin page for the owner.

| | |
|---|---|
| ![The problem list](docs/images/dsa-bank.png) | ![A low-level design problem with its editor](docs/images/low-level-design.png) |
| ![The daily streak](docs/images/streak.png) | |

## How it works

- **There is no code-running server.** The compilers and the database are WebAssembly programs that
  run in the visitor's browser, in background threads: PostgreSQL (PGlite), Python (Pyodide), Java
  (TeaVM) and C++ (Clang).
- **The pictures come from the run.** A simulation is drawn from a trace of the code that ran, not from
  a prepared animation.
- **Saved work.** On a site built with the saving server (`apps/api`: Node.js, Fastify, PostgreSQL), progress,
  code and notes are saved to the account, merged between devices, and come back after a cleared browser. Without
  it they stay in the visitor's browser. See [`ADR-0019`](docs/decisions/ADR-0019-saved-work-on-a-server.md) and
  [`docs/PRIVACY.md`](docs/PRIVACY.md).
- **Built with** React 19, TypeScript, Vite, CodeMirror, Three.js, Firebase Authentication and
  Firestore. It is one repository: the site is in `apps/web`, the saving server in `apps/api`, the engines in `packages`.

## Tests

On 2026-12-16 all 55,074 unit tests passed. The browser suite covers phone, tablet and laptop sizes, with
accessibility checks: 2,284 passed, 38 were skipped because they do not apply to that size, and 3 failed. One
failed because the computer slept; two found a real defect, which was fixed. All three then passed, with
the tests of every page the fix touched. The separate accounts suite passed 27 of 27. Reference solutions are
run against their tests, except the C++ ones below.

**What is not done:** no teacher has reviewed the lessons, and Firefox and Safari are untested. The full list is in
[`docs/KNOWN-LIMITATIONS.md`](docs/KNOWN-LIMITATIONS.md).

## Run it

```bash
npm ci
npm run dev        # then open http://localhost:5173
npm run check      # types, lints and unit tests
npm run test:e2e   # the browser suite
```

Node 22 or newer. Accounts are off unless Firebase is set up: [`docs/FIREBASE-SETUP.md`](docs/FIREBASE-SETUP.md).
Hosting is described in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md), and the decisions behind the design are in
[`docs/decisions`](docs/decisions).

## Licence

© 2026 Parthiban Gunasekaran. **All rights reserved.** You may read this code here. You may not copy,
host, distribute or sell it without written permission: see [`LICENSE`](LICENSE). Software made by other
people keeps its own licence and is named on the site's Credits page.

Contact: odysseyparthi@gmail.com
