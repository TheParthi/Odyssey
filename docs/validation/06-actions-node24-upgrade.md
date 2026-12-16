# The Node 20 deprecation annotation, and the proposed action upgrade

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Status** | **Assessment and proposed diff. The workflow has NOT been changed.** |
| **Trigger** | CI run [47510299814](https://github.com/TheParthi/Odyssey/actions/runs/47510299814) passed and emitted one annotation |
| **Urgency** | **Low. Nothing is broken.** The annotation says the v4 actions are *being forced* to run on Node 24 — GitHub is already doing the right thing for us. This is warning-silencing, not a repair |

## 1. The annotation, verbatim

> Node.js 20 is deprecated. The following actions target Node.js 20 but are being forced to run on
> Node.js 24: `actions/checkout@v4`, `actions/setup-node@v4`.

**`actions/upload-artifact@v4` is not named** — because it only runs `if: failure()`, and the run
passed, so it never executed. It has the same problem and would be named on a failing run.

## 2. What each upgrade actually changes

| Action | Now | Proposed | Node 24 from | Behaviour change for **this** repository |
|---|---|---|---|---|
| `actions/checkout` | `v4` | **`v5`** | v5 | **None.** The only requirement is a runner at **v2.327.1 or later**; GitHub-hosted `ubuntu-latest` is always newer than that, and this workflow uses no self-hosted runner |
| `actions/setup-node` | `v4` | **`v5`** | v5 | **None for us — and this needed checking.** v5 turns package-manager caching **on by default**, but only when `package.json` declares a `packageManager` field. **Ours does not** (`grep -c packageManager package.json` → `0`), and we already pass `cache: npm` explicitly, so the default never applies |
| `actions/upload-artifact` | `v4` | **`v6`** | **v6, not v5** | **Runtime only**, per the upgrade reports. **Note the version: `v5` of this action is still Node 20**, so bumping it to v5 would silence nothing. This is the one place where "upgrade everything to v5" would be wrong |

**Newer majors exist** — `v7` of `setup-node` and `upload-artifact` are current, and `v7` of
`upload-artifact` is reported as ESM with an opt-in `archive: false`. **I am not proposing v7.** The
goal is to get off a deprecated runtime with the smallest behavioural delta, and v7 carries changes
we have no reason to take on today.

### 2.1 Confidence, stated honestly

| Claim | Source |
|---|---|
| `checkout` v5 and `setup-node` v5 run on Node 24 | The actions' own release notes, as reported. **Reasonably firm** |
| `setup-node` v5 caching defaults to on, gated on a `packageManager` field | The official `actions/setup-node` README, which documents the `package-manager-cache` input defaulting to `true`. **Firm**, and the gating condition is why it does not affect us |
| `upload-artifact` v6 is the first Node 24 major | **Third-party upgrade reports, not release notes. Weaker.** Verify against the release notes before pinning it |
| One source claims `setup-node` v6 is the minimum for Node 24, contradicting the v5 release notes | **Unresolved conflict.** The release notes are the better source, but if the first run after this change still warns, the answer is v6 |

`[CONSTRAINT]` **None of this is verified by a run.** It cannot be: the only way to prove an action
upgrade works is to push it and look. The proposal below is therefore a *proposal*, and the test is
the next green run with no annotation.

## 3. The proposed diff — three lines

    --- a/.github/workflows/check.yml
    +++ b/.github/workflows/check.yml
    @@
    -      - uses: actions/checkout@v4
    +      - uses: actions/checkout@v5

    -      - uses: actions/setup-node@v4
    +      - uses: actions/setup-node@v5
             with:
               node-version: '24'
               cache: npm
    @@
    -        uses: actions/upload-artifact@v4
    +        uses: actions/upload-artifact@v6

**Nothing else changes.** No step is added or removed, no input changes, `node-version: '24'` and
`cache: npm` stay exactly as they are.

## 4. How to tell whether it worked

1. The run goes **green** — the real test, since all three actions are load-bearing.
2. The **annotation is gone**. If `setup-node@v5` still warns, the conflicting source was right and the answer is `v6`.
3. The **Install** step still reports a cache hit or miss, which proves `cache: npm` is still being honoured and that v5's default did not take over.
4. The **Upload failure artefacts** step is still only exercised by a failing run, so it stays unverified until something fails. That is acceptable: it uploads a report and cannot break a passing build.

## 5. Recommendation

**Do it, but not on its own.** It is a three-line change with no deadline — GitHub is already
running these actions on Node 24. Attach it to the next push that has another reason to exist, so
one CI run tests both. Pushing three version bumps by themselves spends a run to silence a warning.

If the annotation becomes an error rather than a warning, this moves to the front of the queue.

## 6. Sources

The findings above come from the official `actions/setup-node` README and release notes for the
caching and runtime claims, and from third-party upgrade reports for `upload-artifact`'s version
mapping. Links are recorded in the session report rather than here, because they are search results
rather than durable references; the durable check is §4's first green run.
