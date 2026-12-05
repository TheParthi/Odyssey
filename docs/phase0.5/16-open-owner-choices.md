# 16 · Open Owner Choices and Unresolved Conflicts

| | |
|---|---|
| **Phase** | 0.5 (addendum) |
| **Status** | **`[OPEN]` — awaiting the owner. Nothing here has been decided.** |
| **Created** | 2026-12-04, while applying owner decisions Q-1…Q-11 |
| **Purpose** | Record every choice that remains the owner's, and every conflict the approved decisions created, **without resolving any of them** |
| **Carries** | Correction `G-7`; owner-review Doc 03 §OD-05-b; owner decisions Q-5 and Q-8 |

---

## 0. Why this document exists

Two separate reasons, and they must not be blurred.

**§1 — Four choices no analysis can settle.** Licence, contributor position, data retention and
internationalisation are value and policy decisions. The owner-review report named them explicitly as
*"four owner choices no analysis can settle"*, and the owner's instruction when approving Q-1…Q-11 was
explicit: **do not silently choose a licence, CLA, retention period or internationalisation
commitment.** They are open here because they are *supposed* to be open.

**§2–§3 — Problems created by the approved decisions themselves.** One direct contradiction between
Q-5 and Q-8, and one measurability consequence of Q-8 that no document anticipated. A **third** —
Phase 0's `AC-MVP-13` against Q-11's curriculum reduction — was found while applying the decisions and
is recorded where acceptance criteria live, `12-acceptance-criteria.md` §2.0, with a pointer in §4
below. These are **findings**, not choices, and all three would have been silently absorbed had they
not been written down.

`[CONSTRAINT]` **No position in this document has been assumed, defaulted or inferred.** Where a
downstream document needed one of these answers, it says `[OPEN]` and names this document, rather
than inventing a value. That is correction `G-7`'s requirement.

---

## 1. The four open owner choices

### 1.1 Content licence `[OPEN]`

| | |
|---|---|
| **The question** | Under what licence is Odyssey's **learning content** published — lesson text, exercises, assessment items, visualisation scripts? |
| **Why it is not settled** | ADR-0003 settled the **software** model (free, open, self-hostable). Content is a different asset with different economics: it is the expensive half (Doc 07 §6: ~55–135 h for v0.1 alone), and a permissive content licence makes it trivially re-hostable by anyone, including with the attribution stripped. |
| **Why it cannot be deferred indefinitely** | The **first published unit** fixes a de-facto expectation. Re-licensing content after contributors have added to it requires every contributor's consent. |
| **What depends on it** | `Q-G8` (the authoring guide must state the licence a contributor's work is published under) · `R18` contributor onboarding · the self-hosting promise's practical meaning · the §1.2 CLA question, which is partly downstream of this one |
| **Not needed before** | The first externally contributed unit, or the first public publication of content — **whichever comes first.** Phase 1 research does not need it. |
| **What has been assumed meanwhile** | **Nothing.** No document states a content licence. |

### 1.2 Contributor position and CLA `[OPEN]`

| | |
|---|---|
| **The question** | Does Odyssey accept external contributors at all in the foreseeable future, and if so does it require a Contributor Licence Agreement or Developer Certificate of Origin? |
| **Why it is not settled** | It is two questions wearing one name. **Whether** to accept contributors is a strategy choice bearing directly on `R10` (bus factor 1) — the single risk most likely to end the project. **How** to accept them is a legal-mechanics choice that only matters once the first is yes. |
| **The tension** | `R10`'s only real mitigation is other people. `R18` says onboarding a contributor is expensive and currently unmeasured. `R14` says content correctness needs review the maintainer cannot perform alone. All three argue for contributors; none of them says the maintainer has time to manage them. |
| **What depends on it** | `R10` · `R18` · `Q-G8` (an authoring guide for *a stranger* presupposes strangers are wanted) · `S15`'s premise of independent review · whether §1.1's licence needs to accommodate third-party copyright at all |
| **Not needed before** | The repository is made public, or the first external contribution is solicited. |
| **What has been assumed meanwhile** | **Nothing.** `Q-G8` is specified as a *measurable property of the documentation* — could a stranger add a unit — which is a useful `R18` measurement **whether or not** contributors are ever accepted. It does not presuppose the answer. |

### 1.3 Data-retention statement `[OPEN]`

| | |
|---|---|
| **The question** | What does Odyssey promise about how long learner work and competency records persist, where they live, and what may delete them? |
| **Why it is not settled** | It is a **promise to a person**, and the honest version is uncomfortable: data lives in a browser profile, and a cleared cache, a browser setting, an eviction under storage pressure or a new device destroys it. Writing that plainly is a product-positioning decision, not a technical one. |
| **Why it is unusually urgent** | **It blocks a criterion already accepted.** `AC-Q-G4` condition (a) — *a first-run disclosure stating where work is stored and what can delete it* — **is** a retention statement. The criterion was approved under owner decision Q-5 condition 3 and **cannot be fully specified until this choice is made.** |
| **What depends on it** | `AC-Q-G4` (a) · Doc 01 principle 12 · `R15` data loss · `AC-MVP-18` persistence · spike `S7` (persistence + durability), whose findings should **inform** this choice but cannot make it |
| **Not needed before** | `AC-Q-G4`'s wording is finalised — which is Phase 3 at the latest, and sooner if `S7` returns bad news about browser storage durability. |
| **What has been assumed meanwhile** | **Nothing. No retention period has been invented.** `AC-Q-G4` is specified as *three observable behaviours*; the **content** of disclosure (a) is explicitly marked `[OPEN]` in Doc 12 §2.1. |

### 1.4 Internationalisation position `[OPEN]`

| | |
|---|---|
| **The question** | Is Odyssey English-only by design, English-first with translation later, or internationalised from the start? |
| **Why it is not settled** | The cheap-sounding option is not cheap in the direction that matters. Retrofitting i18n into *software* is routine; retrofitting it into **content** means re-authoring and re-reviewing every unit in every language, and content is the expensive half. A target audience is also implied either way, and that is a product-strategy choice. |
| **The complication specific to this product** | Much of what Odyssey teaches is **English-keyword** (`SELECT`, `LEFT JOIN`) and much of its explanatory value is in *prose precision*. Translation here is closer to re-authoring than to string substitution, and a mistranslated explanation is `R14` (incorrect explanations) arriving in a language the maintainer cannot review. |
| **What depends on it** | Content platform structure (Doc 07) · `R6` content volume, multiplied per language · `R14`, which gets materially worse without reviewers per language · `Q-G8`'s authoring guide · audience and persona definitions |
| **Not needed before** | The content format is finalised — **spike `S5`**, which is authorised. If i18n is ever wanted, the format should not actively prevent it. |
| **What has been assumed meanwhile** | **Nothing is stated as a commitment.** All existing documents are written in English and assume English content; that is the *current state*, not a decided position. |

### 1.5 Summary

| # | Choice | Latest responsible moment | Already blocking something? |
|---|---|---|---|
| 1.1 | Content licence | First public content publication, or first external contribution | No |
| 1.2 | Contributor position / CLA | Repository made public, or first contribution solicited | No |
| **1.3** | **Data-retention statement** | **`AC-Q-G4`'s final wording** | **Yes — `AC-Q-G4` (a)** |
| 1.4 | Internationalisation | Content format finalised (`S5`) | Not blocking, but `S5` is **authorised and imminent** |

**Two of the four now interact with authorised Phase 1 work.** 1.3 blocks part of an accepted
criterion; 1.4 should be considered **before `S5` fixes the content format**, since format choices are
expensive to revisit once units exist. Neither is a reason to delay Phase 1.

---

## 2. Conflict — Q-5 condition 5 contradicts Q-8 on `S15`

**This must not be resolved silently.** Both are owner approvals from the same session, and they
disagree.

| | |
|---|---|
| **Q-5, condition 5** | Requires that **`RQ-25` / spike `S15` be scheduled** — the measurement of whether the educational review process catches anything. Principle 11 (*"educational correctness is verified, not assumed"*) was confirmed on this condition. |
| **Q-8** | Lists `S15` as **READY, non-blocking, at the owner's discretion** and states that **`S12` and `S15` remain optional and NOT authorized.** |
| **The contradiction** | Q-5 makes `S15` a **condition of a confirmed principle**. Q-8 makes it **optional and unauthorised**. A condition that is not scheduled is not a condition. |

### What is at stake

Principle 11 was confirmed, and **Doc 01 now carries a standing limitation stating plainly that
independent educational review does not exist.** That limitation is honest. But `S15` is the only
instrument that would tell the owner whether the *review process* — which does exist, as a nine-point
checklist in Doc 07 §5 — detects a wrong explanation at all.

Without `S15`:

- Quality gate **G-E (educational correctness)** is a **process gate, not an efficacy gate**: it
  verifies the checklist was run, never that running it helps. Recorded as such in Doc 15 §7.
- Risk **`R14` (incorrect explanations) is 🔴 Critical and its mitigation remains unmeasured.** `R14`
  is the risk most likely to do real harm to a learner, because a confidently wrong explanation is
  worse than no explanation.
- Principle 11 is confirmed on a condition that was not met.

### The honest case against scheduling it

`S15` as written measures **the maintainer's own detection rate on defects the maintainer planted**.
That is a weak instrument — it cannot distinguish "the checklist works" from "I remember what I hid".
The owner-review report said so. A weak instrument reported as evidence is worse than none, which is a
defensible reason to leave it unauthorised.

### Options — **for the owner, not resolved here**

| Option | Consequence |
|---|---|
| **(a)** Authorise `S15` as written | Condition 5 met. Evidence is weak and must be labelled weak. ~2 days. |
| **(b)** Keep `S15` unauthorised and **withdraw Q-5 condition 5** | Honest and consistent. Principle 11 then rests solely on the standing limitation, and G-E stays a process gate — **explicitly, on the record.** |
| **(c)** Redesign `S15` so a second person plants the defects | Materially stronger evidence. **Becomes participant-blocked**, joining `S2`, `S5`'s reader trial, `S11` and `Q-G8`. |
| **(d)** Defer the conflict to the pre-v0.1 content gate | Decides nothing now; the conflict stays live on the record. |

**Status: `[OPEN]`.** Pending the owner, the documents record **both** positions and the conflict
between them. Doc 01's standing limitation stands either way, because it does not depend on `S15`.

---

## 3. Finding — `S12` unauthorised makes most of Phase 0's success criteria unmeasurable

Not a conflict and not a choice: a **consequence** of Q-8 that no document anticipated. Recorded
because it changes what "success" can mean at v0.1.

### The chain

1. Phase 0 §8 defines **eight success criteria** for the product.
2. Doc 03 §10.1's reconciliation (added under owner decision **Q-4**, condition 6) maps them to the
   competency model and finds: **four of the eight are engagement measures** (retention, completion,
   return rate and similar), **two are competency measures**, and two are neither.
3. Every engagement measure requires **telemetry**: knowing whether a learner returned means
   recording that they did.
4. **`RQ-09`** asks how measurement is reconciled with the privacy position — `AC-MVP-26` states that
   **no learner content is transmitted anywhere by default.**
5. **`S12`** is the spike that answers `RQ-09`. Under Q-8, **`S12` is optional and not authorised.**
6. Therefore `RQ-09` is unanswered, no measurement approach is sanctioned, and **the four engagement
   criteria cannot be evaluated at v0.1.**

### Why it also reaches the competency criteria

The two competency measures depend on competency *evidence* being collected and retrievable. Doc 03
§11 requires engagement and competency data to be stored **structurally separately** — which was
`R15`'s and principle 12's protection and is correct. But the **reporting** path for competency data
is part of the same unresolved measurement question, so these two are **conditionally** affected: they
are measurable *locally*, for one learner on one device, and **not aggregable** without an answer to
`RQ-09`.

### The honest count

| Phase 0 §8 criteria | Measurable at v0.1 without `S12`? |
|---|---|
| 4 engagement measures | **No** |
| 2 competency measures | **Locally yes, in aggregate no** |
| 2 others | Yes |

**So 6 of 8 are unmeasurable as stated, and 2 of those 6 are the only criteria that measure whether
anyone learned anything.**

### What this does and does not mean

**It does not mean Q-8 was wrong.** Declining `S12` is a defensible privacy-first position, and
`AC-MVP-26` is one of the product's better commitments. The cost is simply that **a product that
measures nothing about its learners cannot report whether it worked** — and that cost had not been
written down anywhere.

**It does not block Phase 1.** No authorised spike depends on `S12`.

**It does mean one of three things must eventually be true**, and the owner picks which:

| | Position |
|---|---|
| **(a)** | Authorise `S12`, and find a measurement approach compatible with the privacy position (local-first, aggregate-only, opt-in, or on-device). |
| **(b)** | Accept that **v0.1 reports no engagement or aggregate competency data**, and restate Phase 0 §8's eight criteria as **four plus two-local plus two**, explicitly, so a later reader does not think they were measured and passed. |
| **(c)** | Replace the engagement criteria with something observable without telemetry — for example, criteria about the *artifacts* a learner exports, which they volunteer. |

**Status: `[OPEN]`.** Nothing here has been chosen. Phase 0 §8 has **not** been modified — Phase 0
remains byte-identical to its committed baseline — and Doc 03 §10.1 records the reconciliation without
rewriting the criteria.

---

## 4. Register

| # | Item | Kind | Blocking now? | Decided? |
|---|---|---|---|---|
| 1.1 | Content licence | Owner choice | No | **No** |
| 1.2 | Contributor position / CLA | Owner choice | No | **No** |
| 1.3 | Data-retention statement | Owner choice | **Yes — `AC-Q-G4` (a)** | **No** |
| 1.4 | Internationalisation position | Owner choice | Consider before `S5` | **No** |
| 2 | `S15`: Q-5 condition 5 vs Q-8 | **Conflict between approvals** | Blocks Q-5 condition 5 and gate G-E's meaning | **No** |
| 3 | `S12` → `RQ-09` → 6 of 8 success criteria | **Finding** | No | **No** |
| 4 | **`AC-MVP-13` vs `Q-11`** — Phase 0 requires a curriculum reaching window functions, transactions, indexes and normalisation; `Q-11` defers all four to v0.15 | **Documentation conflict** | At the **v0.1 release gate** | **No** — a defensible reading is recorded in Doc 12 §2.0, not a resolution |

`[CONSTRAINT]` **Seven open items, zero resolved.** Every downstream document that touches one of them
says `[OPEN]` and points here. Nothing was defaulted, nothing was inferred, and no value was invented
to make a document read as finished.
