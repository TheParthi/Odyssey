# Backup record

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Method** | Two Git remotes on GitHub, account `TheParthi` |
| **Status** | ✅ **Backup created · integrity verified · restore test passed** — all three, separately checked |

---

## 1. Where the work lives

| Repository | Contents | Files | Visibility |
|---|---|---|---|
| **[`TheParthi/Odyssey`](https://github.com/TheParthi/Odyssey)** | All documentation, decisions, ADRs and generated reports | **80** | 🔴 **PUBLIC** |
| **[`TheParthi/odyssey-phase1-spikes`](https://github.com/TheParthi/odyssey-phase1-spikes)** | Raw research evidence, reproduction scripts, authored content | **111** | 🔴 **PUBLIC** |

`[CONSTRAINT]` **Both repositories are public by the owner's explicit decision**, made after the
exposure was raised: the research record includes the unvalidated-premise finding, the full risk
register, the independent audit's eleven defects, and all twelve open owner decisions with
recommendations. **Nothing in either repository is a credential or customer data** — verified by
extension sweep. The decision is recorded here so it is a choice on the record rather than a default.

**Why two repositories:** owner decision `Q-9` (repository hygiene) keeps research code out of the
documentation repository. Phase 1 preserved that boundary and verified it; the backup preserves it too.

## 2. What is in the documentation repository

| Category | Path | Files |
|---|---|---|
| Phase 0 baseline | `docs/phase0/` | 9 |
| Phase 0.5 approved baseline | `docs/phase0.5/` | 17 |
| Phase 0.5 owner review | `docs/phase0.5-owner-review/` | 9 |
| ADRs + owner decisions + corrections | `docs/decisions/` | 8 |
| Phase 1 research record | `docs/phase1/` | 29 |
| Generated reports | `docs/pdf/` | 5 |
| Indexes, `.gitattributes` | root, `docs/` | 3 |

## 3. What is in the evidence repository

| Category | Files | Note |
|---|---|---|
| Raw machine-generated evidence | **29** | Every Phase 1 figure traces to one of these |
| `evidence/s16-bar.timestamp` | 1 | Proves `S16`'s health bar was **pre-committed**, not tuned after scoring |
| Reproduction scripts | ~45 | `15` §5.2–5.3a names 21 of them |
| Authored content, fixtures, `S5` timestamps | ~31 | The two real units and the format |
| Dependency lock files | 2 | Pin the versions `S16` scored and `S17` compared |
| **`s17/old/pglite-0.5.14-node_modules.tgz`** | 1 (8.60 MB) | **See §4** |

### Deliberate exclusion, and the exception

`node_modules/` is excluded — 295 MB, restorable with `npm ci`.

**One exception was preserved.** `s17/old/node_modules` held PGlite **0.5.14 (PostgreSQL 18.6)**, the
baseline half of `S17`'s version-pair comparison and **the only local copy**. A blanket exclusion would
have left that comparison dependent on npm continuing to serve a superseded version — and `R17`
(dependency abandonment) is a live risk in this project, with `S16` having already found archived
repositories and an eight-month-stale package. It is archived as a 340-entry tarball and committed.
**Verified: the version inside the restored archive is `0.5.14`.**

## 4. Verification performed

Each line below was executed, not assumed.

| Check | Result |
|---|---|
| Remote refs match local `HEAD` | ✅ Both |
| **Fresh clone from GitHub** | ✅ Both cloned successfully |
| **SHA-256, every file, source vs restored clone** | ✅ **80/80 and 111/111 byte-identical. 0 missing, 0 extra, 0 mismatches** |
| `git fsck` on both restored clones | ✅ **0 problems** |
| Baseline commit `a7bcada` present in the clone | ✅ Present and readable |
| **Phase 0, blob-by-blob against `a7bcada`** | ✅ **9 of 9 identical** |
| All 29 evidence files restored | ✅ Present, byte-identical |
| `s16-bar.timestamp` restored | ✅ Present |
| PGlite archive restores to 0.5.14 | ✅ Verified from inside the restored tarball |
| All 5 PDFs restored | ✅ Byte-identical by SHA-256 |
| Source repository unmodified | ✅ Clean working tree; Phase 0 vs `a7bcada` shows **no difference** |
| `s17/old/node_modules` still on disk | ✅ 331 files, untouched |

### A defect found and fixed during verification

The first restore test showed **all 29 evidence files differing by SHA-256** from the originals.

**Cause:** Git for Windows sets `core.autocrlf=true`, which rewrites line endings on checkout.
`s4-decomposition.json` came back as **20,062 bytes instead of 19,275** — identical content, different
bytes. For a repository whose purpose is making measurements checkable, **a restored evidence file must
hash the same as the file the spike wrote.**

**Fix, in two steps:** `.gitattributes` with `* -text` to stop the conversion, then
`git add --renormalize .` so the stored blobs hold each file's exact on-disk bytes. 25 files in the
documentation repository and 11 in the evidence repository were re-stored verbatim. **No content
changed.** The third restore test was byte-clean.

`[CONSTRAINT]` **Two restore tests passed on content and failed on bytes before the third passed on
both.** A backup that is only checked for "files are there" would have shipped this.

## 5. Two pre-existing conditions, recorded not fixed

| | |
|---|---|
| `evidence/s16-raw.json` and `evidence/s16b-raw.json` | **2 bytes each, containing `{`** — not valid JSON **at source**. The named raw outputs for `S16` are `s16-output.txt` and `s16b-editors.txt`, which are intact. **Pre-existing, not caused by the backup**, and recorded here rather than altered: raw evidence is not rewritten after the fact |
| `docs/README.md` | ~~Still describes the repository as Phase 0 only.~~ **Fixed 2026-12-06**: the index now opens on the real state — six studios, a prepared release candidate, no licence — and lists every validation record. Recorded in [`validation/23-documentation-audit.md`](validation/23-documentation-audit.md) |

## 6. Remaining risks

| | Risk |
|---|---|
| **Public visibility** | Owner's explicit decision. Once indexed it is effectively permanent, deletion notwithstanding |
| **Commit author email is published** | Git commits carry `user.email`. This is inherent to a public repository, not specific to this backup |
| **Single provider** | Both copies are on GitHub. A second destination — external drive or a different host — would remove that dependency. **No external drive is attached to this machine** (one physical disk: `C:` and `E:` are partitions of the same Intel NVMe SSD) |
| **`node_modules` restorability** | Depends on npm serving the pinned versions. Mitigated for PGlite 0.5.14 only |
| **The evidence has no history before today** | The spike workspace was never under version control. This backup captures its state on 2026-12-05, not any earlier state |

## 7. How to restore

```
git clone https://github.com/TheParthi/Odyssey.git
git clone https://github.com/TheParthi/odyssey-phase1-spikes.git

cd odyssey-phase1-spikes
npm ci                                                    # restores node_modules
cd s17/old && tar -xzf pglite-0.5.14-node_modules.tgz      # restores PGlite 0.5.14
```

Reproduction instructions for every spike: `docs/phase1/15-research-limitations.md` §5.2–5.3a.

---

## 8. The local snapshot store, and what verifying it actually found

| | |
|---|---|
| **Added** | 2026-12-06 |
| **Where** | `C:\odyssey-snapshots` — **thirteen** snapshots as of 2026-12-06, the latest being `2026-12-06d-release-finalisation` (424 files; `2026-12-06c-completion-sprint` before it) (428 files, verified by extraction as well as by hash; the archive's SHA-256 is in the snapshot's own `README.md` and `SHA256SUMS.archive.posix.txt`, not repeated here — a hash recorded inside the tree it hashes can never be correct). Ten as of this document's original date, each a `tar.gz` of the working tree plus its checksums and `git status -uall`. **None has been deleted, moved or overwritten** |
| **Why it is separate from §1** | This store holds the work while it is **uncommitted by instruction**. The two GitHub repositories hold only what has been pushed, and nothing has been pushed since `6645708` |
| **Verified** | **All ten archives are intact**, by recomputing SHA-256 and comparing against the hash recorded at capture |

**What verifying it found — part of it already known, and credited:** the checksum files of the
six earliest snapshots carry a UTF-8 BOM and CRLF line endings, and three of those store a bare
hash with no filename field, so `sha256sum -c` fails on all six — reporting, misleadingly, that
the archive is missing.

The bare-digest problem was **already recorded on 2026-12-05** in
[`validation/05-consolidated-acceptance-matrix.md`](validation/05-consolidated-acceptance-matrix.md)
§*Snapshot integrity*, for the three snapshots it then affected, and those three were compared by
hand and matched. What today's run added is that the defect is **broader than three** — BOM and
CRLF make three *more* files unverifiable for a different reason than the missing filename — and
that it was never fixed, only noted. **A backup whose verification command fails is a backup
nobody verifies.** The archives themselves were fine; the records of them were not usable.

Each snapshot now carries an additional `SHA256SUMS.archive.posix.txt` (LF, no BOM, correct
format). **No original checksum file was altered or removed** — a historical record that is
wrong is still the historical record. The full account, including the per-snapshot table, is in
`C:\odyssey-snapshots\VERIFICATION-2026-12-06.md`, which is outside this repository because the
store is.

**The single-provider risk in §6 is now worse than it reads, not better:** the snapshot store is
on `C:`, and `C:` and `E:` are partitions of the same physical SSD. Thirteen verified snapshots
and the working tree share one disk. An external destination remains the open item.

### The final snapshot of the release candidate

`2026-12-06d-release-finalisation`, taken after the documentation audit and the release artefacts.
**424 files**, against snapshot `c`'s 428: `428 − 14 + 10`, where the 14 are `tsconfig.tsbuildinfo`
build artefacts now excluded and the 10 are the new release and record documents plus
`browserStore.test.ts`. The two file lists were compared with `comm`, not by eye. Verified at
capture by `sha256sum -c` **and** by extraction — file count, the closed storage finding, the
corrected README, the seven commit groups and the seal all checked inside the extracted copy.
The archive's hash lives in the snapshot's own `SHA256SUMS.archive.posix.txt` and nowhere else.
