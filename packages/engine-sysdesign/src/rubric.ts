/**
 * S-5: the §5 rubric for an interview prompt, section by section, on the learner's own answer.
 *
 * Each of the 18 sections gets one entry. Where something about it can be computed, the entry is
 * `computed`: it says what it saw (the numbers, the components, the links) and what it could not
 * check. Where nothing can be computed (trade-offs, security, alternatives…), the entry is
 * `self`: the learner rates themselves against the prompt's weak / solid / strong rubric, and the
 * model answer is shown after. Nothing here reads free text for meaning: matching prose to
 * requirements would be a guess, so it is never done, and the entry says so.
 *
 * Statuses:
 * - `met` / `not-met`: a computed check passed or failed, with the evidence.
 * - `note`: a computed fact that is not pass/fail (the learner's assumptions may differ from
 *   Odyssey's and still be fine; the numbers are shown side by side).
 * - `missing`: the learner left the section empty.
 * - `self`: not computable; self-assess.
 */

import { check, type Verdict } from './check.js';
import { evaluate } from './evaluate.js';
import type { InterviewPrompt } from './interview/types.js';
import type { PromptTargets } from './interview/targets.js';
import { estimate, type ComponentKind, type Design } from './model.js';
import { validateDesign } from './validate.js';

/** The learner's answer to one prompt. Every section is optional: an empty one is reported as missing. */
export interface SdAnswer {
  readonly statement?: string;
  readonly functional?: ReadonlyArray<string>;
  readonly nonFunctional?: {
    readonly text?: ReadonlyArray<string>;
    /** The learner's own reading of the prompt's numbers, when they give them. */
    readonly latencyMs?: number;
    readonly availability?: number;
  };
  readonly clarifying?: ReadonlyArray<{ readonly question: string; readonly assumption: string }>;
  readonly capacity?: {
    readonly input?: { readonly users: number; readonly requestsPerUserPerDay: number; readonly peakFactor: number; readonly bytesPerRequest: number };
    readonly averageRps?: number;
    readonly peakRps?: number;
    readonly dailyStorageBytes?: number;
  };
  readonly api?: ReadonlyArray<{ readonly method: string; readonly path: string; readonly purpose: string }>;
  readonly dataModel?: ReadonlyArray<{ readonly entity: string; readonly fields: ReadonlyArray<string>; readonly store: string; readonly storeComponent?: string }>;
  readonly design?: Design;
  readonly components?: ReadonlyArray<{ readonly id: string; readonly responsibility: string }>;
  readonly deepDives?: ReadonlyArray<{ readonly topic: string; readonly design: string; readonly tradeoff: string }>;
  /** A flow may name the components it passes through, in order; then each hop is checked against the design's links. */
  readonly flows?: ReadonlyArray<{ readonly name: string; readonly steps: ReadonlyArray<string>; readonly path?: ReadonlyArray<string> }>;
  readonly scaling?: ReadonlyArray<string>;
  /** A failure may name the component it is about; single points of failure are matched by it. */
  readonly reliability?: ReadonlyArray<{ readonly failure: string; readonly handling: string; readonly component?: string }>;
  readonly security?: ReadonlyArray<string>;
  readonly tradeoffs?: ReadonlyArray<{ readonly decision: string; readonly chose: string; readonly gaveUp: string }>;
  readonly alternatives?: ReadonlyArray<{ readonly name: string; readonly tradeoff: string }>;
  readonly evolution?: ReadonlyArray<{ readonly change: string; readonly response: string }>;
}

export type RubricStatus = 'met' | 'not-met' | 'note' | 'missing' | 'self';

export interface RubricCheck {
  /** What was checked, in a few words. */
  readonly name: string;
  readonly status: Exclude<RubricStatus, 'self' | 'missing'>;
  /** What it saw, with the numbers. */
  readonly saw: string;
}

export interface RubricSection {
  /** §5 section number, 1–18. */
  readonly n: number;
  readonly title: string;
  readonly kind: 'computed' | 'self';
  /** The section's overall status: the worst of its checks, or missing / self. */
  readonly status: RubricStatus;
  readonly checks: ReadonlyArray<RubricCheck>;
  /** What Odyssey cannot check about this section, always said. */
  readonly couldNotCheck: string;
  /** For self-assessed sections: the prompt's rubric rows to rate against. */
  readonly rubric?: InterviewPrompt['rubric'];
  /** The check() verdicts behind the architecture section, for the canvas. */
  readonly verdicts?: ReadonlyArray<Verdict>;
}

export interface RubricReport {
  readonly promptId: string;
  readonly sections: ReadonlyArray<RubricSection>;
  readonly counts: Readonly<Record<RubricStatus, number>>;
  /** Computed figures come from the stated model: `modelled` (design) and `derived` (arithmetic). */
  readonly provenance: 'modelled';
}

/** The learner's arithmetic is right when it is within this fraction of the recomputed value. */
export const ARITHMETIC_TOLERANCE = 0.05;
/** The learner's peak is "the prompt's scale" when within this factor of Odyssey's. */
export const SCALE_FACTOR = 2;

const STORAGE_KINDS: ReadonlySet<ComponentKind> = new Set<ComponentKind>(['database', 'cache', 'object-store', 'search', 'queue', 'cdn']);
/** HTTP verbs: an endpoint with one must name a URL path. Other kinds (WS messages, internal calls) are free-form. */
const HTTP: ReadonlySet<string> = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);
const URL_PATH = /(^|\s)\/\S*/;

const fmt = (n: number): string => (Number.isFinite(n) ? String(Math.round(n * 100) / 100) : 'unbounded');
const close = (got: number, want: number, tol: number): boolean => (want === 0 ? Math.abs(got) < 1e-9 : Math.abs(got - want) / Math.abs(want) <= tol);
const nonEmpty = (xs: ReadonlyArray<unknown> | undefined): boolean => xs !== undefined && xs.length > 0;
const filled = (s: string | undefined): boolean => s !== undefined && s.trim() !== '';

const worst = (checks: ReadonlyArray<RubricCheck>): RubricStatus => (checks.some((c) => c.status === 'not-met') ? 'not-met' : checks.some((c) => c.status === 'met') ? 'met' : 'note');

/** Builds the rubric report for one prompt and one learner answer. */
export function rubricReport(prompt: InterviewPrompt, targets: PromptTargets, answer: SdAnswer): RubricReport {
  const sections: RubricSection[] = [];
  const computed = (n: number, title: string, answered: boolean, checks: RubricCheck[], couldNotCheck: string, extra: Partial<RubricSection> = {}): void => {
    // Answered, but nothing in it could be computed (e.g. flows that name no components): self-assess.
    sections.push({ n, title, kind: 'computed', status: !answered ? 'missing' : checks.length === 0 ? 'self' : worst(checks), checks: answered ? checks : [], couldNotCheck, rubric: prompt.rubric, ...extra });
  };
  const self = (n: number, title: string, answered: boolean, couldNotCheck: string): void => {
    sections.push({ n, title, kind: 'self', status: answered ? 'self' : 'missing', checks: [], couldNotCheck, rubric: prompt.rubric });
  };

  self(1, 'Problem statement', filled(answer.statement), 'Whether your statement captures the problem is for you to judge against the model answer.');
  self(2, 'Functional requirements', nonEmpty(answer.functional), 'Odyssey does not read your requirements for meaning, so it cannot say whether they match the prompt; compare them with the model answer.');

  // §3: the numbers the learner read from the prompt, against the ones the prompt states.
  {
    const nf = answer.nonFunctional;
    const checks: RubricCheck[] = [];
    const stated = (why: string): boolean => why.startsWith('Stated:');
    if (nf?.latencyMs !== undefined) {
      const ok = close(nf.latencyMs, targets.targets.latencyMs, 1e-9);
      checks.push({
        name: 'Latency budget',
        status: stated(targets.why.latency) ? (ok ? 'met' : 'not-met') : 'note',
        saw: `You wrote ${fmt(nf.latencyMs)} ms; ${stated(targets.why.latency) ? 'the prompt states' : "the prompt does not state one, and Odyssey's assumption is"} ${fmt(targets.targets.latencyMs)} ms. ${targets.why.latency}`,
      });
    }
    if (nf?.availability !== undefined) {
      const ok = close(nf.availability, targets.targets.availability, 1e-9);
      checks.push({
        name: 'Availability',
        status: stated(targets.why.availability) ? (ok ? 'met' : 'not-met') : 'note',
        saw: `You wrote ${String(nf.availability)}; ${stated(targets.why.availability) ? 'the prompt states' : "the prompt does not state a number, and Odyssey's reading is"} ${String(targets.targets.availability)}. ${targets.why.availability}`,
      });
    }
    computed(3, 'Non-functional requirements', nonEmpty(nf?.text) || checks.length > 0, checks, 'Only the latency and availability numbers you enter are compared, and only where the prompt states them; your written requirements are not read.');
  }

  self(4, 'Clarifying questions', nonEmpty(answer.clarifying), 'Which questions are worth asking is a judgement; compare yours with the model answer.');

  // §5: the learner's own arithmetic, recomputed, and their scale against the prompt's.
  {
    const cap = answer.capacity;
    const checks: RubricCheck[] = [];
    if (cap?.input !== undefined) {
      const e = estimate(cap.input);
      const own = `${fmt(cap.input.users)} users × ${fmt(cap.input.requestsPerUserPerDay)} requests/day ÷ 86 400 s`;
      if (cap.averageRps !== undefined)
        checks.push({ name: 'Average rate arithmetic', status: close(cap.averageRps, e.averageRps, ARITHMETIC_TOLERANCE) ? 'met' : 'not-met', saw: `${own} = ${fmt(e.averageRps)}/s; you wrote ${fmt(cap.averageRps)}/s (tolerance ${String(ARITHMETIC_TOLERANCE * 100)}%).` });
      if (cap.peakRps !== undefined)
        checks.push({ name: 'Peak rate arithmetic', status: close(cap.peakRps, e.peakRps, ARITHMETIC_TOLERANCE) ? 'met' : 'not-met', saw: `Average ${fmt(e.averageRps)}/s × peak factor ${fmt(cap.input.peakFactor)} = ${fmt(e.peakRps)}/s; you wrote ${fmt(cap.peakRps)}/s (tolerance ${String(ARITHMETIC_TOLERANCE * 100)}%).` });
      if (cap.dailyStorageBytes !== undefined)
        checks.push({
          name: 'Bytes-per-day arithmetic',
          status: close(cap.dailyStorageBytes, e.dailyStorageBytes, ARITHMETIC_TOLERANCE) ? 'met' : 'not-met',
          saw: `${fmt(e.dailyRequests)} requests/day × ${fmt(cap.input.bytesPerRequest)} bytes = ${fmt(e.dailyStorageBytes)} bytes/day (stored or served, as the prompt's bytes per request defines); you wrote ${fmt(cap.dailyStorageBytes)}.`,
        });
    }
    if (cap?.peakRps !== undefined) {
      const theirs = cap.peakRps;
      const ours = targets.targets.peakRps;
      const ratio = theirs / ours;
      checks.push({
        name: "Scale against Odyssey's plan",
        status: 'note',
        saw: `Your peak is ${fmt(theirs)}/s and Odyssey's plan gives ${fmt(ours)}/s, so yours is ${fmt(ratio)}× Odyssey's: ${ratio >= 1 / SCALE_FACTOR && ratio <= SCALE_FACTOR ? `the same scale (within ${String(SCALE_FACTOR)}×)` : 'a different scale, so check which assumption differs from the model answer'}.`,
      });
    }
    computed(5, 'Capacity estimate', cap !== undefined && (cap.input !== undefined || cap.peakRps !== undefined || cap.averageRps !== undefined), checks, 'Your assumptions (users, requests per user, peak factor) are yours to defend: only the arithmetic from them is checked, and your scale is shown beside Odyssey\'s, not graded.');
  }

  // §6: API entries are checked for form only.
  {
    const api = answer.api ?? [];
    const checks: RubricCheck[] = [];
    const badMethod = api.filter((a) => a.method.trim() === '');
    const badPath = api.filter((a) => HTTP.has(a.method.trim().toUpperCase()) && !URL_PATH.test(a.path));
    const keys = api.map((a) => `${a.method.trim().toUpperCase()} ${a.path.trim()}`);
    const dupes = [...new Set(keys.filter((k, i) => keys.indexOf(k) !== i))];
    const noPurpose = api.filter((a) => !filled(a.purpose));
    if (api.length > 0) {
      checks.push({ name: 'Methods', status: badMethod.length === 0 ? 'met' : 'not-met', saw: badMethod.length === 0 ? `${String(api.length)} endpoints, each with a method or kind (an HTTP verb, WS, internal…).` : `No method or kind for: ${badMethod.map((a) => a.path).join(', ')}.` });
      checks.push({ name: 'Paths', status: badPath.length === 0 ? 'met' : 'not-met', saw: badPath.length === 0 ? 'Every HTTP endpoint names a URL path (text starting with /).' : `HTTP endpoints with no URL path (text starting with /): ${badPath.map((a) => `${a.method} ${a.path}`).join(', ')}.` });
      checks.push({ name: 'No duplicates', status: dupes.length === 0 ? 'met' : 'not-met', saw: dupes.length === 0 ? 'No method and path appears twice.' : `Appears twice: ${dupes.join(', ')}.` });
      checks.push({ name: 'Purposes', status: noPurpose.length === 0 ? 'met' : 'not-met', saw: noPurpose.length === 0 ? 'Every endpoint says what it is for.' : `No purpose given for: ${noPurpose.map((a) => `${a.method} ${a.path}`).join(', ')}.` });
    }
    computed(6, 'API', api.length > 0, checks, 'Whether the endpoints cover every functional requirement is not checked (that would mean reading your text for meaning); tick them off yourself against your requirements.');
  }

  // §7: data model entries, and where an entity names the component it lives in, that component.
  {
    const dm = answer.dataModel ?? [];
    const comps = new Map((answer.design?.components ?? []).map((c) => [c.id, c]));
    const checks: RubricCheck[] = [];
    if (dm.length > 0) {
      const noFields = dm.filter((d) => d.fields.filter((f) => f.trim() !== '').length === 0);
      const noStore = dm.filter((d) => !filled(d.store));
      checks.push({ name: 'Fields', status: noFields.length === 0 ? 'met' : 'not-met', saw: noFields.length === 0 ? `${String(dm.length)} entities, each with fields.` : `No fields: ${noFields.map((d) => d.entity).join(', ')}.` });
      checks.push({ name: 'Stores', status: noStore.length === 0 ? 'met' : 'not-met', saw: noStore.length === 0 ? 'Every entity says where it is stored.' : `No store given: ${noStore.map((d) => d.entity).join(', ')}.` });
      const placed = dm.filter((d) => d.storeComponent !== undefined);
      if (placed.length > 0) {
        const wrong = placed.filter((d) => {
          const c = comps.get(d.storeComponent ?? '');
          return c === undefined || !STORAGE_KINDS.has(c.kind);
        });
        checks.push({
          name: 'Stored in the design',
          status: wrong.length === 0 ? 'met' : 'not-met',
          saw:
            wrong.length === 0
              ? `${String(placed.length)} entities point at a storage component of your design.`
              : wrong.map((d) => (comps.has(d.storeComponent ?? '') ? `${d.entity} is placed in ${d.storeComponent ?? ''}, a ${comps.get(d.storeComponent ?? '')?.kind ?? ''}, which stores nothing in the model` : `${d.entity} is placed in "${d.storeComponent ?? ''}", which is not in your design`)).join('; ') + '.',
        });
      }
    }
    computed(7, 'Data model', dm.length > 0, checks, 'Whether the fields and the choice of store suit the access patterns is a judgement; the model answer explains its choices.');
  }

  // §8: the design itself, validated and then checked against the prompt's targets.
  {
    const d = answer.design;
    const checks: RubricCheck[] = [];
    let verdicts: ReadonlyArray<Verdict> | undefined;
    if (d !== undefined) {
      const v = validateDesign(d);
      const errors = v.problems.filter((p) => p.severity === 'error');
      checks.push({ name: 'The model can evaluate it', status: v.ok ? 'met' : 'not-met', saw: v.ok ? `Valid${v.problems.length > 0 ? `, with ${String(v.problems.length)} warning(s): ${v.problems.map((p) => p.message).join(' ')}` : '.'}` : errors.map((p) => p.message).join(' ') });
      if (v.ok) {
        verdicts = check(d, targets.targets).verdicts;
        for (const x of verdicts) checks.push({ name: `Target: ${x.target}`, status: x.status === 'not-met' ? 'not-met' : 'met', saw: `${x.status === 'at-risk' ? 'Met, at risk: ' : ''}${x.says}` });
      }
    }
    computed(8, 'High-level architecture', d !== undefined, checks, "Every figure comes from Odyssey's stated queueing model (modelled, not measured). Whether the shape is the one you would defend in an interview is yours to argue.", verdicts === undefined ? {} : { verdicts });
  }

  // §9: one responsibility per component of the design.
  {
    const ids = (answer.design?.components ?? []).map((c) => c.id);
    const given = new Map((answer.components ?? []).filter((c) => filled(c.responsibility)).map((c) => [c.id, c.responsibility]));
    const checks: RubricCheck[] = [];
    if (answer.design !== undefined) {
      const without = ids.filter((id) => !given.has(id));
      const unknown = [...given.keys()].filter((id) => !ids.includes(id));
      checks.push({ name: 'Every component has a job', status: without.length === 0 ? 'met' : 'not-met', saw: without.length === 0 ? `All ${String(ids.length)} components have a responsibility.` : `No responsibility for: ${without.join(', ')}.` });
      if (unknown.length > 0) checks.push({ name: 'Only real components', status: 'not-met', saw: `Responsibilities for components not in your design: ${unknown.join(', ')}.` });
    }
    computed(9, 'Components and responsibilities', answer.design !== undefined && nonEmpty(answer.components), checks, 'Whether each responsibility is well chosen is not read; only that every component has one.');
  }

  self(10, 'Deep dives', nonEmpty(answer.deepDives), 'Deep dives are arguments; compare yours with the model answer.');

  // §11: a flow that names its path must follow the design's links.
  {
    const flows = answer.flows ?? [];
    const links = new Set((answer.design?.links ?? []).map((l) => `${l.from}→${l.to}`));
    const ids = new Set((answer.design?.components ?? []).map((c) => c.id));
    const checks: RubricCheck[] = [];
    for (const f of flows) {
      if (f.path === undefined || f.path.length === 0) continue;
      const missing: string[] = [];
      f.path.forEach((id, i) => {
        if (!ids.has(id)) missing.push(`"${id}" is not a component`);
        const next = f.path?.[i + 1];
        if (next !== undefined && !links.has(`${id}→${next}`)) missing.push(`no link ${id} → ${next}`);
      });
      checks.push({ name: `Flow: ${f.name}`, status: missing.length === 0 ? 'met' : 'not-met', saw: missing.length === 0 ? `${f.path.join(' → ')}: every hop is a link in your design.` : `${f.path.join(' → ')}: ${[...new Set(missing)].join('; ')}.` });
    }
    computed(11, 'Request flows', flows.length > 0, checks, 'The steps you write are not read; a flow is checked only when you name the components it passes through.');
  }

  // §12: where the design breaks, from the model.
  {
    const checks: RubricCheck[] = [];
    if (answer.design !== undefined && validateDesign(answer.design).ok) {
      const e = evaluate({ ...answer.design, arrivalRate: targets.targets.peakRps });
      const first = [...e.components].sort((a, b) => b.utilisation - a.utilisation)[0];
      checks.push({
        name: 'Breaking point',
        status: 'note',
        saw: `In the model your design carries up to about ${fmt(e.breakingPointRps)} requests/second (${fmt(e.breakingPointRps / targets.targets.peakRps)}× the ${fmt(targets.targets.peakRps)}/s peak); ${first === undefined ? 'no component' : `${first.label} saturates first`}. Your scaling notes should say what you would change there.`,
      });
    }
    computed(12, 'Scaling', nonEmpty(answer.scaling) || checks.length > 0, checks, 'Your scaling notes are not read; the breaking point is shown so you can compare it with what you wrote.');
  }

  // §13: single points of failure must be addressed.
  {
    const checks: RubricCheck[] = [];
    if (answer.design !== undefined && validateDesign(answer.design).ok) {
      const e = evaluate({ ...answer.design, arrivalRate: targets.targets.peakRps });
      const covered = new Set((answer.reliability ?? []).map((r) => r.component).filter((x): x is string => x !== undefined));
      const spof = e.singlePointsOfFailure;
      checks.push({
        name: 'Single points of failure',
        status: spof.length === 0 ? 'met' : 'not-met',
        saw: spof.length === 0 ? 'Every component on the request path has more than one instance.' : `One instance on the request path: ${spof.join(', ')}${spof.some((s) => covered.has(s)) ? ` (your reliability notes name ${spof.filter((s) => covered.has(s)).join(', ')}, but the design still has one instance)` : ''}.`,
      });
    }
    computed(13, 'Reliability', nonEmpty(answer.reliability) || checks.length > 0, checks, 'How you handle each failure is not read; only the design is checked for components with a single instance. Try the failure lab for the rest.');
  }

  self(14, 'Security', nonEmpty(answer.security), 'Security choices are not checked; compare yours with the model answer.');
  self(15, 'Trade-offs', nonEmpty(answer.tradeoffs), 'Trade-offs are arguments; compare yours with the model answer.');
  self(16, 'Alternatives', nonEmpty(answer.alternatives), 'Alternatives are judgements; compare yours with the model answer.');
  self(17, 'Evolution', nonEmpty(answer.evolution), 'How the design should evolve is a judgement; compare yours with the model answer.');
  self(18, 'Rubric', true, 'Rate yourself against each row of the rubric: weak, solid or strong.');

  const counts: Record<RubricStatus, number> = { met: 0, 'not-met': 0, note: 0, missing: 0, self: 0 };
  for (const s of sections) counts[s.status] += 1;
  return { promptId: prompt.id, sections, counts, provenance: 'modelled' };
}

/** The prompt's own model answer, in the learner's answer shape (for the reveal and for tests). */
export function modelAnswer(prompt: InterviewPrompt, targets: PromptTargets): SdAnswer {
  const stated = (why: string): boolean => why.startsWith('Stated:');
  return {
    statement: prompt.statement,
    functional: prompt.functional,
    nonFunctional: {
      text: prompt.nonFunctional,
      ...(stated(targets.why.latency) ? { latencyMs: targets.targets.latencyMs } : {}),
      ...(stated(targets.why.availability) ? { availability: targets.targets.availability } : {}),
    },
    clarifying: prompt.clarifying,
    capacity: { input: prompt.capacity.input, averageRps: prompt.capacity.expected.averageRps, peakRps: prompt.capacity.expected.peakRps },
    api: prompt.api,
    dataModel: prompt.dataModel,
    design: prompt.architecture,
    components: prompt.components,
    deepDives: prompt.deepDives,
    flows: prompt.flows,
    scaling: prompt.scaling,
    reliability: prompt.reliability,
    security: prompt.security,
    tradeoffs: prompt.tradeoffs,
    alternatives: prompt.alternatives,
    evolution: prompt.evolution,
  };
}
