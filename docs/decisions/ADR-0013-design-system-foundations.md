# ADR-0013 — Design system: tokens, scales and the eight states, so quality is enforceable rather than aspirational

| | |
|---|---|
| **Status** | **Proposed** — awaiting owner review of the Phase 2 architecture package |
| **Date** | 2026-12-05 |
| **Phase** | 2 (architecture) |
| **Implements** | `Q-10`'s ten quality criteria · `phase0.5/15-professional-first-release-standard.md` |
| **Related** | `phase1/05-s6-editor.md` §5.1 · `phase1/14-product-feasibility.md` §3 · ADR-0011 gate 4 |

---

## Context

`Q-10` approved ten quality criteria and nine gates. Phase 1 could evidence **4 of 10** — `Q-G2`
supported, `Q-G5` partially, `Q-G6` baseline set, `Q-G9` prototyped — because Phase 1 was explicitly
not authorised to design. `14` §3 states the position: *"professionally designed first release is
understood as a requirement and unproven as an outcome."*

`phase0.5/15` is unambiguous that MVP means **controlled scope, not reduced quality**, and that a
generic screen with interchangeable lesson content is not an acceptable studio architecture.

Phase 1 also produced three measurements that constrain this ADR concretely:

| Measured | Source |
|---|---|
| CodeMirror lays out correctly at **375 / 360 / 768 px** — no overflow, no horizontal page scroll, tap-to-type works | `S6` §5.1 |
| CodeMirror's default content font is **13 px** — below the 16 px mobile convention | `S6` §5.1 |
| **Unstyled default buttons measured 21 px tall** — failing the 44 px tap-target floor | `S6` §5.1 |
| A page with **no `<meta name="viewport">`** silently got a **981 px layout viewport** on a 375 px profile, and **nothing errored** | `S6` §5.1 |

The last one is the reason this is an ADR and not a stylesheet: **a quality gate can fail while every
component passes.**

## Decision

### 1. Tokens are the only source of design values, and the rule is enforced

CSS custom properties, defined once in `packages/ui`, consumed everywhere. **No component declares a
raw colour, spacing, radius, font size or duration.** A lint rule fails the build on a hard-coded
value where a token exists — the same pattern as ADR-0008's import rule, which `S13` showed catches
real violations rather than relying on review.

### 2. Scales, not arbitrary values

| Scale | Definition |
|---|---|
| **Spacing** | A single geometric scale on a 4 px base. Every margin, padding and gap comes from it |
| **Type** | A bounded ramp with explicit line heights. **Body text and all text input ≥ 16 px** — `S6` measured CodeMirror's 13 px default as below convention, so the editor is overridden explicitly rather than inherited |
| **Radius** | Three steps. More reads as indecision |
| **Elevation** | Three steps, each a specified shadow, used for meaning and not decoration |
| **Motion** | Two durations and two easings, both honouring `prefers-reduced-motion` with a **designed reduced state**, not a disabled one |

### 3. Colour is defined as semantic roles, with contrast as an acceptance criterion

Roles — surface, raised surface, border, text, muted text, accent, and one role per provenance value —
not a palette of named hues. Light and dark are two value sets behind the same roles.

**Acceptance, checked in CI (ADR-0011 gate 4):** **4.5:1** for body text, **3:1** for large text and UI
boundaries, in **both** themes.

`[CONSTRAINT]` **Provenance is never distinguished by colour alone.** ADR-0008 §5 requires `real`,
`derived`, `modelled` and `curated` to be legible, and `Q-10` plus the global accessibility floor
forbid colour-only meaning. **Each provenance value has a label and a distinct shape or border
treatment**; colour is reinforcement.

### 4. Eight states exist for every interactive element, or it is not finished

`default · hover · focus-visible · active · disabled · loading`, plus **`empty` and `error` wherever
data appears.**

| | |
|---|---|
| **Focus** | A visible focus ring on **every** focusable element, never removed. `S6` found Monaco's default Tab behaviour blocks keyboard access to **execute** — a WCAG 2.1.2 concern on the one interaction the product cannot do without |
| **Loading** | Determinate where bytes are known. ADR-0010 §2 requires the engine load to report real progress, not an indeterminate spinner |
| **Error and empty** | Each names a next action (`Q-G2`). An empty results panel after a query returning zero rows is a **different** state from one before any query has run, and they must not look alike |
| **Refusal** | A **ninth** state, specific to this product: *"we cannot show you this step, because the engine did not take it."* `S4` measured 3 of 25 stages reaching it. It is designed, not an error style reused |

### 5. Three breakpoints, designed, with mobile first

**375 / 768 / 1280 px**, matching `Q-G5` and `S6`'s measured profiles.

- **Tap targets ≥ 44 px.** `S6` measured unstyled defaults at **21 px** — the floor is a token, not a hope
- **`<meta name="viewport" content="width=device-width, initial-scale=1">` is present and
  CI-asserted.** Its absence is invisible and defeats everything above it
- The SQL Studio's multi-panel workspace is **re-laid out** at 375 px, not scaled down

### 6. The studio owns its own visual language within the system

`phase0.5/15` requires studios to have meaningful, distinct interaction models. **The design system
provides tokens and primitives; it does not provide the SQL Studio's layout.** A future studio
inherits the tokens and designs its own workspace — which is what keeps `contracts` honest
(ADR-0006 §6) and what stops Odyssey becoming one generic lesson screen.

## Consequences

| | |
|---|---|
| **Enables** | Gate 6 work to proceed now, engine-independently. `Q-G1`, `Q-G3`, `Q-G4`, `Q-G7` become buildable |
| **Costs** | Tokens and nine states per element is more work than styling as you go, and it is the difference `phase0.5/15` is asking for |
| **Accepts** | Dark mode doubles the contrast surface to verify. The token roles make it mechanical |
| **Does not claim** | **That the result is well designed.** This ADR makes quality *enforceable*; whether it is *achieved* is judged on the rendered artefact, and `Q-G8`'s stranger test and `S2`'s learners remain unexecuted |

## Alternatives considered

| Alternative | Why not |
|---|---|
| A component library (MUI, Chakra, shadcn) | Fastest to a working screen, and `phase0.5/15` forbids the generic result. **A borrowed visual identity is the single most reliable way to look templated** |
| Tailwind with default tokens | Tailwind is a reasonable *mechanism*; its **defaults** are the recognisable look. If adopted, the theme is replaced wholesale — a token decision, not a framework one |
| Style per component, no system | How spacing and colour drift. `Q-10` asks for consistency as a criterion |
| Desktop-first, then shrink | `S6`'s 981 px finding is what this produces: a layout that technically renders and was never designed at 375 px |
| Colour-coded provenance only | Fails the colour-only rule and is unreadable to a colour-blind learner — on the product's central distinction |

## Evidence still needed

| | |
|---|---|
| **The rendered result judged** | ADR-0011 gate 4 checks contrast, focus, breakpoints and states. **It cannot judge whether the thing looks professional** |
| `H-8` real mid-range device | Emulation resizes viewports; it does not emulate a slow CPU or a **soft keyboard**. `S6`'s mobile result is Chromium emulation only |
| `H-7` screen-reader verification | **Impossible in CI** — Playwright's accessibility API is removed in 1.65.2 |
| `Q-G8`, `Q-G1`, `Q-G3`, `Q-G4`, `Q-G7`, `Q-G10` | **Six of ten criteria still have no evidence** |

## Review condition

**Revisit if:** `H-8` shows the soft keyboard makes the Run button unreachable at 375 px — a
functional failure, not a styling note · a design review finds the token set cannot express the
studio's needs without arbitrary values.

---

## Amendments made during implementation (2026-12-05)

These were decided while building `packages/ui`, are recorded here rather than left in code,
and are both reversible.

### A1 — Tokens are plain CSS custom properties; Tailwind was not adopted

The owner's standing design preference is React + TypeScript + **Tailwind** where the choice is
free. The choice was not free here. This ADR already required that a Tailwind theme be replaced
wholesale, which removes most of what Tailwind supplies, and §1 requires a **build-time lint that
fails on a hard-coded visual value**. That lint is decidable over plain CSS — `scripts/lint-tokens.mjs`
greps for literal colours, px sizes, durations and easings — and is not decidable over utility
classes, where `mt-[13px]` and `mt-4` are the same kind of token to a scanner.

The enforcement requirement therefore outranked the stack preference. **This is flagged for the
owner**: if the preference is the stronger of the two, Tailwind v4's `@theme` can consume
`tokens.css` unchanged and the lint would need rewriting against the class list.

Two documented exemptions were added to the lint because a token genuinely cannot express the value:
`@media` breakpoints (a custom property is not usable in a media query) and `1px` hairlines.

### A2 — `--measure` is 54ch, not 66ch

The intent in `docs/design/01-art-direction.md` is a line of about 66 characters. Measured in the
browser, `66ch` in IBM Plex Sans renders **about 82 characters**, because `ch` is the width of the
digit zero and Plex's zero is wider than its average letter. The token now carries the value that
produces the intended line, with the measurement recorded beside it.

### A3 — Rule contrast was raised

`--c-rule` as first drafted measured **1.27:1** against the light ground and failed the gate in
`scripts/check-contrast.mjs`. It was darkened to `#b6c1b2` (1.52:1) and the dark value lightened to
`#3b453e` (1.80:1). All 34 pairs across both themes now pass.

---

## Amendment A4 — approved palette: Slate + Violet (2026-12-05)

The owner selected **Palette 4, Slate + Violet**, as Odyssey's global visual direction, with
**one global design system carrying per-studio accent colours**. This ADR's structure is
unchanged: tokens are still CSS custom properties in `packages/ui/src/tokens.css`, the lint still
fails the build on a hard-coded value, contrast is still a build gate, and provenance is still
never communicated by colour alone. Only the values changed.

### What the studio accent is, and is not

A studio sets exactly one token, `--c-accent`, via a `[data-studio]` block. It inherits the
background, surfaces, typography, spacing, radii, elevation and every component unchanged. The
accent is permitted in six places — active rail item, breadcrumb dot, primary action, selected
tab, focused input border, schema table marker — and nowhere else. **A studio is an identity
inside one product, not a theme of its own.**

Three accent tokens exist rather than one, for a measured reason:

| Token | Job | Threshold |
|---|---|---|
| `--c-accent` | Graphics: markers, bars, active indicators, focus borders | 3:1 |
| `--c-accent-text` | The accent carrying words | 4.5:1 |
| `--c-accent-solid` | The fill behind `--c-on-accent` in a solid button | 4.5:1 with its label |

Several approved accents are correct as a 3:1 graphic but cannot carry white text at 4.5:1 —
`#0284C7`, `#059669` and `#B7791F` measured 4.10, 3.77 and 3.64 against white. The identity
colour is kept for graphics and a darkened pair is used where the accent becomes text, so the
owner's chosen colours survive intact and the floor is still met.

### Deviations from the approved list, each forced by a measurement

| Token | Approved | Shipped | Measured reason |
|---|---|---|---|
| light `text-muted` | `#858096` | `#6E6A7D` | 3.33:1 on `surface-raised`, below the 4.5:1 body floor |
| dark `text-muted` | `#918BA7` | `#9A94B0` | 4.49:1 on `surface-raised` |
| light `border` | `#E5E2F0` | `#CECBD8` | 1.20:1 on `bg` — a panel edge that faint is not a boundary |
| dark `border` | `#34334B` | `#3A3950` | 1.39:1 on `surface` |
| control boundary | *(none)* | `#8C8898` / `#726E90` | WCAG 1.4.11 requires 3:1 for an interactive component's boundary; the approved strong border measured 1.62:1 |

**No threshold was lowered.** `scripts/check-contrast.mjs` now asserts 165 distinct pairs across
two themes and six studios.

### New primitives added by this amendment

`Select` (native `<select>`, styled — chosen over a custom listbox because the platform's
keyboard handling, screen-reader support and touch picker are not worth re-implementing),
`Dialog` (native `<dialog>`, so the browser owns the focus trap, the top layer and Escape),
`Tooltip` (for the collapsed rail only; the trigger always carries its own accessible name,
because a touch device has no hover), and `Progress` (determinate when the byte total is known,
and an honest indeterminate shuttle when it is not — it never animates toward a total it has not
been told).

### Theme behaviour

The choice is Light / Dark / **System**, stored under `odyssey:theme` and applied to `<html>` by
an inline script in `index.html` before first paint, so there is no flash of the wrong theme. A
`prefers-color-scheme` change is followed live while the choice is System. Switching themes does
not touch workspace state; an end-to-end test asserts that the editor's contents survive it.
