import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type FlagRule =
  | { readonly when: { readonly attr: string; readonly in: ReadonlyArray<string> } | null; readonly serve: string }
  | { readonly when: { readonly attr: string; readonly in: ReadonlyArray<string> } | null; readonly rollout: number };

export interface FlagInput {
  readonly flag: string;
  readonly rules: ReadonlyArray<FlagRule>;
  readonly fallback: string;
  readonly users: ReadonlyArray<{ readonly id: string; readonly attrs: Readonly<Record<string, string>> }>;
}

const fnv1a = (s: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h;
};

export function solve(input: FlagInput, rec: Recorder): ReadonlyArray<string> {
  for (const r of input.rules) if ('rollout' in r && !(r.rollout >= 0 && r.rollout <= 100)) throw new Error('Rollout must be 0–100');
  return input.users.map((u) => {
    for (const [i, r] of input.rules.entries()) {
      const value = r.when === null ? undefined : u.attrs[r.when.attr];
      if (r.when !== null && (value === undefined || !r.when.in.includes(value))) continue;
      if ('serve' in r) { rec.step(`${u.id}: rule ${String(i)} matches → ${r.serve}`, { i }); return `${r.serve} (rule ${String(i)})`; }
      const bucket = fnv1a(`${input.flag}:${u.id}`) % 100;
      rec.step(`${u.id}: rule ${String(i)} rollout, bucket ${String(bucket)} vs ${String(r.rollout)}%`, { bucket });
      if (bucket < r.rollout) return `on (rule ${String(i)})`;
    }
    return `${input.fallback} (default)`;
  });
}

const rules: FlagRule[] = [
  { when: { attr: 'country', in: ['FR'] }, serve: 'off' },
  { when: { attr: 'plan', in: ['beta'] }, serve: 'on' },
  { when: null, rollout: 20 },
];
const users = [
  { id: 'u1', attrs: { country: 'FR', plan: 'beta' } },
  { id: 'u2', attrs: { country: 'US', plan: 'beta' } },
  { id: 'u3', attrs: { country: 'US', plan: 'free' } },
  { id: 'u4', attrs: { country: 'US', plan: 'free' } },
];

export const p131: BankProblem<FlagInput, ReadonlyArray<string>> = {
  id: 'sd-131',
  source: { number: 131, title: 'Evaluate Ordered Feature-Flag Rules', section: 'Deployment Patterns', topics: ['Feature Flags', 'Rule Engine', 'Hashing'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(131, 'Evaluate Ordered Feature-Flag Rules', 'Deployment Patterns'),
  statement:
    'A flag has ordered rules. A rule’s condition (attribute value in a list, or null for everyone) must match. A "serve" rule returns its variant. A "rollout" rule computes bucket = FNV-1a-32("flag:userId") mod 100 and returns "on" if bucket < percent; otherwise evaluation continues with the next rule. If no rule decides, return the fallback. ' +
    'Output "variant (rule i)" or "fallback (default)" per user.',
  scenario: 'A new checkout is legally blocked in one country, forced on for beta testers, and rolled out to 20% of everyone else. One misplaced rule would ship it where it is not allowed.',
  requirements: ['First deciding rule wins.', 'Sticky rollout buckets per flag.', 'Missing attributes never match.'],
  constraints: ['Rollout percent 0–100.'],
  input: '{ flag, rules, fallback, users }',
  output: 'string[]',
  concepts: ['rule engines', 'ordered evaluation', 'percentage rollouts', 'deny-first ordering'],
  prerequisites: ['Problem 128 (sticky flag buckets)', 'Problem 117'],
  intuition: 'Read the rules top to bottom like a bouncer’s list; the first one that applies decides. A rollout rule only decides for users inside its percentage.',
  algorithm: ['For each rule: skip if the condition fails.', 'serve → decide.', 'rollout → decide only if in bucket.', 'Fallback.'],
  pseudocode: ['for i, r in rules: if not match(r.when): continue', '  if serve: return r.serve', '  if bucket(flag:user) < r.rollout: return on', 'return fallback'],
  solve,
  code: [
    { src: 'if (r.when !== null && (value === undefined || !r.when.in.includes(value))) continue;', what: 'Condition check.', why: 'A user without the attribute must not match by accident.', how: 'Missing value fails.' },
    { src: "if ('serve' in r) { rec.step(`${u.id}: rule ${String(i)} matches → ${r.serve}`, { i }); return `${r.serve} (rule ${String(i)})`; }", what: 'Serve rule decides.', why: 'Explicit targeting overrides later rules.', how: 'Return immediately.' },
    { src: 'const bucket = fnv1a(`${input.flag}:${u.id}`) % 100;', what: 'Sticky bucket per flag.', why: 'Including the flag name gives each flag an independent 20%.', how: 'Hash of flag and user.' },
    { src: 'if (bucket < r.rollout) return `on (rule ${String(i)})`;', what: 'Rollout decides only inside its slice.', why: 'Everyone else falls through to later rules.', how: 'Bucket below percent.', alternative: 'Some engines make a rollout rule decide for everyone it matches (serving off to the rest).' },
  ],
  sample: { flag: 'new-checkout', rules, fallback: 'off', users },
  cases: [
    { name: 'block, beta, rollout', kind: 'example', input: { flag: 'new-checkout', rules, fallback: 'off', users }, expected: ['off (rule 0)', 'on (rule 1)', 'on (rule 2)', 'off (default)'], why: 'u3 is in bucket 14, u4 in 71.' },
    { name: 'no rules', kind: 'edge', input: { flag: 'x', rules: [], fallback: 'blue', users: [{ id: 'a', attrs: {} }] }, expected: ['blue (default)'], why: 'Fallback only.' },
    { name: 'allow rule placed before the block', kind: 'failure', input: { flag: 'new-checkout', rules: [{ when: { attr: 'plan', in: ['beta'] }, serve: 'on' }, { when: { attr: 'country', in: ['FR'] }, serve: 'off' }], fallback: 'off', users: [{ id: 'u1', attrs: { country: 'FR', plan: 'beta' } }] }, expected: ['on (rule 0)'], why: 'A beta tester in France now gets a feature that is not allowed there: put deny rules first.' },
  ],
  invalid: [{ name: 'rollout above 100', input: { flag: 'x', rules: [{ when: null, rollout: 150 }], fallback: 'off', users: [] }, error: '0–100', why: 'Out of range.' }],
  failureScenarios: ['Wrong rule order leaks a blocked feature (the failure case).', 'Changing the hash input reshuffles every user’s bucket.'],
  alternatives: [
    { name: 'Separate kill-switch flag', tradeoff: 'Clear override; two flags to manage.' },
    { name: 'Server-side segments', tradeoff: 'Reusable targeting; another moving part.' },
  ],
  complexity: { time: 'O(rules × list size) per user', space: 'O(1)', note: '' },
  mistakes: ['Evaluating all rules and taking the last match.', 'Hashing the user alone for every flag.', 'Matching missing attributes.'],
  hints: ['Which is the first rule whose condition holds?', 'Is it serve or rollout?', 'Where does this user’s bucket fall?'],
  practice: ['Add a "not in" operator.', 'Return the evaluation trace for debugging.'],
  assessment: [
    { competency: 'predictive', prompt: 'Rollout 0% rule then serve "on" for everyone. Result?', options: ['on (rule 1)', 'off (default)'], answer: 0, why: 'The rollout falls through.' },
    { competency: 'conceptual', prompt: 'Why include the flag name in the rollout hash?', answer: 'So the same users are not always the early cohort for every flag; each flag gets an independent sample.', why: 'Independent cohorts.' },
  ],
};
