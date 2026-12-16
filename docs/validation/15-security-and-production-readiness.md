# Security, reliability and production readiness

| | |
|---|---|
| **Date** | 2026-12-06 |
| **Scope** | The whole application as it stands: six studios, the project lab, five execution engines |
| **Method** | Code inspection against a named checklist, plus the automated checks that enforce each item. Where a control is enforced by a test or a lint, that is named; where it rests on inspection alone, that is said |
| **What this is not** | A penetration test, an audit by a security professional, or a claim of conformance to any standard. No external party has reviewed this |

---

## 1. The shape of the attack surface, which is unusually small

Odyssey is **local-first and serverless**. There is no backend, no account, no session, no
database the product owns, and no network request carrying learner data. Everything runs in the
browser from static files.

That removes, by construction and not by diligence, the categories that dominate most web
security work: authentication bypass, broken access control, server-side injection, SSRF,
insecure deserialisation on a server, secrets in a deployed environment, and the entire class of
multi-tenant data leaks. **There is no tenant and no server to leak from.**

What remains is genuinely different: executing untrusted code the learner typed, rendering text,
storing data locally, and the supply chain.

---

## 2. Executing learner code

Three engines execute something a learner wrote. Each is examined separately because the risks
differ.

| Engine | What it runs | Isolation | Termination |
|---|---|---|---|
| `ody@1` | Ody source, by tree-walking interpreter | **No `eval`, no `Function`, no DOM, no network.** A program cannot name anything outside the interpreter's own data structures | A step budget enforced **inside** the interpreter: 200,000 statements, after which it stops and says where |
| `dsa-ref@1` | A fixed operation vocabulary, parsed | The verbs are a closed set; arguments are integers only | Operation counts bounded by input length; `range` refuses over 100,000 |
| `pglite@0.6.1` | Real SQL | A WebAssembly PostgreSQL in a Worker, with no filesystem or network binding | Query timeouts; the engine is sandboxed by WASM itself |

**The checks that enforce this, rather than describe it:**

- **No global `eval` and no `Function` constructor.** Verified 2026-12-06 with
  `grep -rnE "(^|[^.\w])eval\s*\(|new Function\s*\("` across `packages/*/src` and
  `apps/web/src`. The single match is the *declaration* of
  `Interpreter.eval(expr, scope)` — a private method that walks the syntax tree. The name is
  unfortunate in a security review and is recorded here so the next reader does not have to
  re-derive that it is not the global.
- **No browser global reaches the interpreter.** Verified by grep for `document`, `window`,
  `fetch`, `XMLHttpRequest`, `localStorage` and dynamic `import(` across
  `packages/engine-prog/src`: **no matches**. The only thing it touches outside itself is the
  Worker `postMessage` boundary, which lives in the app rather than the package.
- `while True: pass` is covered by a test that asserts it terminates with a legible message
  rather than hanging — `interpreter.test.ts`, *"stops an endless loop"*.
- The budget is in the interpreter, **not** a worker timeout, deliberately: a timeout cannot say
  where the program was when it ran out, and killing a worker loses the output already produced.

### 2.1 The honest limit

A learner's program cannot reach the page, but it **can** consume CPU for as long as its budget
allows, on their own machine. That is inherent to running code at all and is bounded rather than
prevented. Nothing a learner writes is sent anywhere or runs on anyone else's machine.

---

## 3. Rendering

**No `dangerouslySetInnerHTML` and no `innerHTML` anywhere.** Verified by grep across `apps/`
and `packages/` on 2026-12-06: the only match is the sentence in `RichText.tsx` saying it is not
used. Every string reaches the DOM as a React text node, which escapes it.

The one place that could have gone wrong is `learning/RichText.tsx`, which renders `**bold**`
and `` `code` `` in lesson prose. It builds React elements from a tokenised string and
**cannot emit markup**; its own comment records that "it is our own content" was explicitly
rejected as a reason to use `innerHTML`.

Learner-supplied text — programs, operation sequences, Git commands, project code — is rendered
the same way, as text. A program containing `<script>` displays those characters.

---

## 4. Storage

| What | Where | Risk |
|---|---|---|
| Lesson progress, attempts, hints | `localStorage` | Readable by anything running on the same origin. There is nothing else running on this origin |
| Theme choice | `localStorage` | None |
| Project decision journal | `localStorage` | As above |
| Learner code | Memory only, not persisted | Lost on reload — which the interface does not claim otherwise |

Nothing stored is sensitive by construction: there is no identity, no email, no credential and
no personal data of any kind, because the product never asks for any. **The strongest privacy
property is that there is nothing to protect.**

Storage failures are handled rather than assumed: `ProgressStore` has `first-visit`, `restored`,
`lost` and `unreadable` states, and `Q-G4` forbids the interface saying "saved" unqualified.
The project journal catches a write failure and continues in memory rather than throwing.

---

## 5. Secrets

- **No `.env` file of any kind** in the repository, and none referenced.
- **No API key, token, password or credential** appears in any source file. Verified by a
  case-insensitive grep for those words on 2026-12-06; the only matches were a `pos()` method and
  a regex constant named `TOKEN`, both unrelated.
- Nothing is sent anywhere, so there is nothing to authenticate with.
- The one genuinely sensitive file — `docs/content/H-6-SEALED-planted-errors.md` — is
  **untracked and git-ignored** (`.gitignore:14`), because the repository is public. Verified:
  `git check-ignore` matches and `git ls-files` does not.

---

## 6. Dependencies

The production dependency list is deliberately tiny:

| Package | Why | Risk note |
|---|---|---|
| `react`, `react-dom` | The interface | Large, extremely well exercised |
| `@electric-sql/pglite` | The SQL engine | **The one substantial supply-chain exposure.** A young, effectively single-vendor WASM build, already recorded as risk `R17`. It executes only SQL the learner typed, in a WASM sandbox with no filesystem or network |
| `@fontsource*` | Self-hosted fonts | Static assets; self-hosting removes a third-party request |

`npm ci` installs **109 packages** including all development tooling. There is no bundler plugin
executing at runtime, no analytics, no telemetry, no CDN and no third-party script tag — so the
runtime supply chain is the three entries above.

**Not done:** no automated vulnerability scanning is wired into CI, and `npm audit` results are
not recorded here because a snapshot of them ages immediately. That is a gap, named rather than
papered over, and the fix is a scheduled job rather than a document.

---

## 7. Reliability

| Failure | Behaviour | Enforced by |
|---|---|---|
| A studio chunk fails to download | Named, with a way back; progress stated as not lost | `StudioBoundary`, e2e test |
| A Worker fails to construct | The studio says so and disables Run | `useDsaEngine` / `useProgEngine`, `AC-MVP-29` |
| The engine download fails or the user is offline | Reported; no results invented | e2e tests in `execution.spec.ts` |
| A learner's program never terminates | Stopped with a count and a location | Interpreter budget + test |
| A query, program or operation faults | Line, message and a next action | `Q-G2`, enforced by the `StateMessage` type |
| `localStorage` unreadable | A distinct state, not silence | `ProgressStore` |
| An unexpected render error in a studio | Caught by the boundary | `StudioBoundary` |

`Q-G7` asserts the ten core flows produce **no console error and no unhandled rejection**, and
it runs in the browser suite at three viewports.

### 7.1 Worker lifecycle

Every engine hook terminates its worker on unmount and clears its pending-callback map. Studios
are code-split and unmounted on navigation, so switching studios releases the previous one's
worker. This is enforced by inspection rather than by a test, which is a gap worth naming: a
leak would show as memory growth across many navigations, and nothing currently measures that.

---

## 8. What a reviewer should look at first

Ranked by where a real problem is most likely, for whoever reviews this next:

1. **`packages/engine-prog/src/interpreter.ts`** — the only component that executes
   learner-authored logic. Specifically: that no path reaches a browser global, and that the
   step budget cannot be bypassed by recursion or by a built-in.
2. **`apps/web/src/learning/RichText.tsx`** — the only component that turns a string into
   elements.
3. **`packages/engine-git/src/session.ts`** — parses learner input into commands; check the
   tokeniser for anything that could produce an unintended verb.
4. **The `localStorage` read paths** — every one of them. `localStorage` is a place the learner,
   anything else on this origin, a browser extension and an older build of Odyssey can all
   write to, so a `JSON.parse(raw) as T` cast is a claim the code cannot support.

**Item 4 was a real finding and is now closed.** It was recorded here as unfixed — `JSON.parse`
output cast to the expected type without checking it — and the fix landed on 2026-12-06. Every
read path now decodes:

| Read path | Decoder | Behaviour on damage |
|---|---|---|
| `ProgressStore.load` (`packages/progress`) | `decodeProgress` — the whole shape, not the version alone | `unreadable`, a named state; the raw value is **left in place** |
| Project work and decision journal (`apps/web/src/studios/projects/workStore.ts`) | `stringRecord(max)` — every value text, every value capped | Reported, not repaired |
| The learner's program (`apps/web/src/app/programStore.ts`) | `decodeProgram` — text, capped at 20,000 characters | Treated as absent |
| **The SQL workspace snapshot and its breadcrumb** (`apps/web/src/app/browserStore.ts`) | `decodeSnapshot`, `decodeBreadcrumb` — added 2026-12-06; `lessonId`, `sql`, `savedAt` all text, `sql` capped | Treated as absent, and with the breadcrumb still present `load()` says **lost**, which is the honest answer |
| Theme choice (`apps/web/src/app/theme.ts`) | An inline check against the three allowed values | Falls back to `system` |

`apps/web/src/app/browserStore.test.ts` plants each shape that used to type-check and be untrue:
truncated JSON, wrong field types, an array, and text over the cap. `e2e/storage-corruption.spec.ts`
plants the same damage in a real browser and proves the application still renders.

The impact was always bounded — a corrupted record misbehaves for the person who corrupted it,
on their own machine, with no server to affect — and nothing in the fix changes what is stored.

---

## 9. Honest status

| | |
|---|---|
| **Reviewed by** | The author of the code, which is the weakest form of review there is |
| **Not done** | Any external review; the **online** dependency advisory query in CI (`check` runs the offline policy checks — pinning, lockfile agreement, integrity hashes, no install scripts); a worker-leak measurement across many navigations; **any run in Firefox or Safari** |
| **Enforced automatically** | No `eval`, no `innerHTML`, no console errors on the core flows, every failure state naming a next action, the sealed study material staying out of the repository |
| **Structural advantage** | No server, no account, no personal data, no third-party runtime code. Most of what a security review would normally look for does not exist here |
