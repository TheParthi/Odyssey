# Phase 6, Stage 6: C++ asset delivery for Cloudflare Pages (local implementation)

Local only: not committed, not pushed, not deployed. No hosting account, Cloudflare, Firebase or credential touched.

- **Base:** `main` at `6296c682` (Stage 5 commit, CI green). Date: 2026-12-21.

## What was built

| Piece | File | What it does |
|---|---|---|
| Parts format | `apps/web/src/ide/runners/cpp/toolchainParts.ts` (new) | One module for build and browser. Split into 20 MiB parts; manifest `<file>.parts.json` (version, file, size, SHA-256 of the whole, and of each part); `parseManifest` (strict: name, order, sizes, checksums, total); `fetchJoined` (fetches parts in order, checks each part's length and SHA-256 before passing its bytes on, returns one response typed as the original, with `content-length` = original size) |
| Worker loader | `toolchainFetch.ts`, `cpp.worker.ts` | Assets marked `parts` (llvm.core.wasm, llvm-resources.tar, production builds only) go through `fetchJoined`. Cache Storage still keeps the **whole** file, and a body that failed a check is never stored. The dev server still serves whole files. |
| Build step | `apps/web/build/hostAssets.ts` (new), registered in `apps/web/vite.config.ts` | After every `vite build`: splits the two files and deletes the originals; **fails the build** if either is missing, or if any file left (source maps aside) is ≥ 24 MiB; writes `_headers` |
| Headers | `deploy/headers.json` | Adds `Strict-Transport-Security: max-age=31536000; includeSubDomains` (also sent by `vite preview`) |
| Cloudflare `_headers` | generated into the build | `/*` all security headers from `deploy/headers.json`; `/assets/*` `public, max-age=31536000, immutable`; `/`, `/index.html` `no-cache`; `/toolchains/*`, `/sim-refs/*` `max-age=0, must-revalidate` |
| Live-build guard | `scripts/build-live.mjs` | Also stops if: any file ≥ 24 MiB; not exactly 2 parts lists; any part mismatches its list; the joined parts are not **byte-identical** to `node_modules/@yowasp/clang/gen/<original>`; an original is still there whole; `_headers` is missing or lacks any header from `deploy/headers.json` |
| Tests | `toolchainParts.test.ts` (new, 10 tests); `e2e/dsa-bank.spec.ts` (+1 test × 3 viewports) | covered below |

### Why the compiler's behaviour is unchanged

- `@yowasp/clang` still asks for `llvm.core.wasm` and `llvm-resources.tar` through `fetch`.
- It still gets one `Response` holding the exact original bytes, with type `application/wasm` for the core.
- It still compiles the core with `WebAssembly.compileStreaming` and reads the tar whole.
- The library and its files are not modified.

## Result

`npm run build:live`:

```
build:live: 715 files, 218 MB, no source maps, no keys, no Firestore or progress sharing; no file over 24 MiB; C++ parts rebuild the originals; _headers matches.
```

| File | Before | After |
|---|---|---|
| `llvm.core-Ut625A44.wasm` | 74,467,624 bytes (71.0 MiB) | 4 parts (3 × 20 MiB + 11.0 MiB) + manifest |
| `llvm-resources-CFafqHpw.tar` | 29,634,560 bytes (28.3 MiB) | 2 parts (20 MiB + 8.3 MiB) + manifest |
| largest file now | — | `algo-*.js` 21.70 MiB (under the 24 MiB guard; 25 MiB host limit) |

## Verification

| Check | Result |
|---|---|
| New unit tests (`toolchainParts.test.ts`) | 10 passed. They cover: split sizes and names; a single part and an empty file; manifest accept and refuse (HTML fallback, wrong file, reordered or `../` names, wrong total, bad checksum, wrong version); exact byte rebuild; damaged, short or missing part fails; missing manifest fails clearly; streams part by part; Cache Storage keeps the joined file and serves it with no network; a failed part is never stored |
| Existing `toolchainFetch.test.ts` | 5 passed (unchanged) |
| Full web unit suite (`npx vitest run apps/web --maxWorkers=2`) | **110 files, 1,336 passed** |
| New browser test, 3 viewports (production build via `vite preview`) | **3 of 3 passed.** The worker downloaded both manifests and all 6 parts, and never an original file. Cache Storage held both whole files. After a reload, a second compile downloaded **no** parts. |
| Existing C++ browser test (real compile, Submit passes, compile error on its line) | passed on the split build, 3 viewports |
| Full main browser suite (`CI=1 npx playwright test --workers=2`) | **2,296 passed, 0 failed, 38 skipped** (1.3 h) |
| Sharing-off suite (`playwright.local-only.config.ts`, rebuilt with the new plugin) | 7 passed, 1 skipped (production Google popup, as in Stage 5) |
| Lints (tokens, provenance, timeouts, contrast, deps offline, sql-bank) | all pass |
| Type checks (`apps/web`, `typecheck:e2e`, which now includes `apps/web/build`) | pass |
| `npm run build:live` with the new guards | pass |

## Not tested, and limitations

1. **Nothing has run on Cloudflare yet.** These need the authorized preview deploy:
   - whether Cloudflare compresses the `.wasm` and `.tar` parts;
   - whether `_headers` is applied exactly as written;
   - real download time.
2. **Memory on low-end phones:** not measured. The caching path holds the whole file while storing it, as before.
3. **The build guard's failure paths** (a damaged part, a missing header) were not triggered on purpose. The same checks in the unit tests do fail as intended.
4. **Pages single-page-app fallback:** if a parts list is missing, Pages may return `index.html`. This is handled: the error says the parts list "is not there" (unit test).
5. **CSP is unchanged.** `'unsafe-inline'` and `'unsafe-eval'` remain, as before; tightening them is separate work.
6. `toolchains/teavm-javac/*` (Java) keeps fixed names with `must-revalidate`; that is existing behaviour.

## Files

- **Changed:**
  - `apps/web/src/ide/runners/cpp/cpp.worker.ts`, `toolchainFetch.ts`
  - `apps/web/vite.config.ts`, `deploy/headers.json`
  - `e2e/dsa-bank.spec.ts`, `e2e/tsconfig.json`, `scripts/build-live.mjs`
  - Total: 98 insertions, 6 deletions.
- **New:** `apps/web/build/hostAssets.ts`, `apps/web/src/ide/runners/cpp/toolchainParts.ts`, `toolchainParts.test.ts` (368 lines).
- Also modified: `reports/PHASE_6_STAGE_5B_…md` (Stage 5 CI closure section).

No production deployment without separate approval.
