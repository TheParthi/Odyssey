# `S7` · Browser persistence — evidence record

| | |
|---|---|
| **Research question** | `RQ-05` — how durable is browser-local learner state, and what does loss look like? |
| **Status** | **PARTIALLY COMPLETE** — loss modes measured; **quota exhaustion not reached, no Safari/iOS** |
| **Result** | **Hypothesis SUPPORTED, and worse than assumed on one point.** Persistence cannot be requested successfully, but **every loss mode observed is detectable on the next load**. |
| **Risk addressed** | `R15` — learner data loss |
| **Executed** | 2026-12-04 · Chromium 159.0.8154.6 via Playwright, secure context |
| **Scripts** | `s7-persistence.mjs`, `s7b-quota.mjs` |
| **Raw evidence** | `evidence/s7-persistence.json` |

---

## 1. Hypothesis, as stated in Doc 14

> Browser-local storage is durable enough for a learner's own progress, but **not** durable enough to
> be the only copy, and the failure modes are silent.

**Falsification condition:** false if `navigator.storage.persist()` is granted and the data survives
eviction pressure, or if every loss mode announces itself.

## 2. Baseline — real

| Capability | Result |
|---|---|
| `navigator.storage.estimate()` supported | **Yes** |
| Reported quota | **10,737,418,240 B — 10,240 MB** |
| IndexedDB supported | **Yes** |
| **OPFS** (`navigator.storage.getDirectory`) supported | **Yes** |
| Secure context | **Yes** |
| `persisted()` before asking | `false` |

## 3. The finding on `persist()`

```
navigator.storage.persist()  →  granted: false
navigator.storage.persisted() after the request  →  false
```

**The request was denied, silently, with no user prompt.** Chromium grants persistence on engagement
heuristics (installed PWA, bookmark, high site engagement), not on request. A first-time learner on a
fresh profile — **exactly persona P1 on day one** — gets **best-effort** storage and cannot opt out
of it.

`[CONSTRAINT]` This means the product **cannot promise durability on first visit**, and any UI text
saying "your work is saved" is, on the measured behaviour, an overstatement unless it says *where*.

## 4. What was written, and what survived

| Probe | Result |
|---|---|
| Write competency record to IndexedDB, read back | **`L2` ✅** |
| Survives a page reload | **present, `L2` ✅** |
| Write learner work to **OPFS**, read back | **"learner work", 12 B ✅** |
| **After `clear-site-data`** — IndexedDB databases | **`[]` — destroyed** |
| **After `clear-site-data`** — OPFS file | **gone** |
| **Fresh browser profile** — IndexedDB databases | **`[]` — nothing** |

**Both** storage mechanisms die together. OPFS is **not** a safer tier: it is cleared by the same
user action. Treating OPFS as a durable backup for IndexedDB would be a design error, and this
measurement rules it out.

## 5. Are the loss modes silent?

**No — and this is the most useful finding in the spike.**

| Loss mode | Observed | Detectable on next load? |
|---|---|---|
| `clear-site-data` | IndexedDB list empty, OPFS file absent | **Yes** — the database simply is not there |
| Fresh profile / new device | IndexedDB list empty | **Yes** — same signal |
| Reload | nothing lost | n/a |
| Eviction under quota pressure | **NOT REACHED** (§6) | **Unknown** |

The hypothesis said the failure modes are silent. For the two modes actually reached, **they are not**:
the absence of the database is observable with a single read on startup. The product can therefore
**detect a cold start and say so**, rather than silently presenting an empty profile as a new learner.

`[CONSTRAINT]` *Detectable* is not *recoverable*. The data is still gone. Detection only buys an
honest message and an export prompt — which is precisely what `R15`'s mitigation needs.

## 6. Why quota exhaustion is NOT TESTED

Two attempts:

| Attempt | Written | Quota after | Failure |
|---|---|---|---|
| Direct fill | **320 MB** | 10,240 MB | **none** |
| Forced, with CDP `Storage.overrideQuotaForOrigin` | 60 MB | **10,240 MB — unchanged** | **none** |

`[CONSTRAINT]` **The quota override had no effect** — the reported quota stayed at 10,240 MB, so the
eviction path was never entered. Writing 10 GB to reach it honestly was not attempted on the owner's
laptop, which is already disk-constrained.

**Therefore: eviction behaviour under quota pressure is UNTESTED. It must not be reported as passing.**

A second measured defect is relevant here: after writing **60 MB**, `estimate().usage` reported
**0.15 MB**. **`estimate()` is unreliable for measuring how much the learner has stored**, so the
product cannot use it to warn a learner that they are near a limit.

**Reproducible procedure:** launch Chromium with `--disk-cache-size` and a small fixed quota via
`--unlimited-storage` disabled plus a constrained profile partition, or run under a filesystem with a
small quota, then write in 50 MB increments until a `QuotaExceededError` is raised, recording whether
earlier records are evicted and whether the error is catchable. Budget: ~1 hour.

## 7. Limitations

1. **Chromium only.** **Safari and iOS are the known-worst case** — a 7-day eviction window for
   script-writable storage — and **neither was tested.** No Apple device is available here. This is
   the single largest gap in the spike, because it is where `R15` actually bites.
2. **Quota exhaustion not reached** (§6).
3. **Small payloads.** 12 B to OPFS, one IndexedDB record. Not a realistic learner profile.
4. **No private-browsing test**, no third-party-cookie-blocked context, no storage-partitioned iframe.
5. **One profile, one machine, one session.** No multi-day run, which is what eviction heuristics
   actually respond to.

## 8. What the evidence supports

| Decision | Support |
|---|---|
| `RQ-05` | **Partially answered.** Durable enough to be *a* copy; proven not durable enough to be the *only* copy. |
| `R15` | **Confirmed, and the mitigation is now specific:** detect the cold start, say so, and offer export. Severity **unchanged** — Safari untested. |
| **Export must exist in v0.1** | **Supported by measurement**, not by caution. `persist()` is denied, both stores die together, and a fresh profile is indistinguishable from a new learner. |
| **"Your progress is saved" copy** | **Must be qualified.** On measured behaviour it is not a promise the browser keeps. |
| OPFS as a backup tier | **Ruled out** — cleared by the same action as IndexedDB. |
| `estimate()` as a learner-facing gauge | **Ruled out** — reported 0.15 MB after 60 MB written. |
| `AC-MVP-*` data-safety criteria | Supported for detection; **unverified for eviction**. |
