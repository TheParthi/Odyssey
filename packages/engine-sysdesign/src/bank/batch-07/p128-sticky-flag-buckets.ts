import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface FlagInput {
  readonly flag: string;
  readonly users: ReadonlyArray<string>;
  /** Percentage of users on, before and after a rollout change. */
  readonly rolloutBefore: number;
  readonly rolloutAfter: number;
}

export interface FlagOutput {
  readonly buckets: ReadonlyArray<{ readonly user: string; readonly bucket: number }>;
  readonly onBefore: ReadonlyArray<string>;
  readonly onAfter: ReadonlyArray<string>;
  /** Users who had the feature and lost it. */
  readonly turnedOff: ReadonlyArray<string>;
}

/** 32-bit FNV-1a over UTF-16 code units (all inputs here are ASCII). */
function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function solve(input: FlagInput, rec: Recorder): FlagOutput {
  for (const p of [input.rolloutBefore, input.rolloutAfter]) if (!(p >= 0 && p <= 100)) throw new Error('rollout must be a percentage 0 … 100');
  const buckets = input.users.map((user) => {
    const bucket = fnv1a(`${input.flag}:${user}`) % 100;
    rec.step(`${user}: fnv1a("${input.flag}:${user}") mod 100 = bucket ${String(bucket)}`, { user, bucket });
    return { user, bucket };
  });
  const onBefore = buckets.filter((b) => b.bucket < input.rolloutBefore).map((b) => b.user);
  const onAfter = buckets.filter((b) => b.bucket < input.rolloutAfter).map((b) => b.user);
  const turnedOff = onBefore.filter((u) => !onAfter.includes(u));
  rec.step(`${String(input.rolloutBefore)}% → ${String(input.rolloutAfter)}%: on [${onBefore.join(', ')}] → [${onAfter.join(', ')}]`, { onBefore, onAfter, turnedOff });
  return { buckets, onBefore, onAfter, turnedOff };
}

const users = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'];

export const p128: BankProblem<FlagInput, FlagOutput> = {
  id: 'sd-128',
  source: { number: 128, title: 'Build Sticky Feature-Flag Buckets', section: 'Deployment Patterns', topics: ['Feature Flags', 'Deployment', 'Hashing'], difficulty: 'Easy', access: 'free' },
  credit: credit(128, 'Build Sticky Feature-Flag Buckets', 'Deployment Patterns'),
  statement:
    'Assign each user a bucket 0–99 by hashing "flag:user" with 32-bit FNV-1a and taking it mod 100. A user has the feature when bucket < rollout percentage. For a rollout change from rolloutBefore to rolloutAfter, return each user’s bucket, who is on before and after, and who lost the feature.',
  scenario: 'A new checkout page goes to 10% of users, then 50%. Users must not flip between old and new pages on every visit, and nobody who already had it should lose it when the rollout grows.',
  requirements: ['Same user + flag → same bucket, always.', 'Including the flag name gives different flags independent buckets.', 'Validate percentages.'],
  constraints: ['FNV-1a is used for teaching; production systems often use MurmurHash or SHA-based hashing.'],
  input: '{ flag, users[], rolloutBefore, rolloutAfter }',
  output: '{ buckets[], onBefore[], onAfter[], turnedOff[] }',
  concepts: ['deterministic bucketing', 'sticky assignment', 'monotonic rollouts', 'independent flags'],
  prerequisites: ['Hashing', 'Modulo'],
  intuition: 'Hash the user once into a fixed spot on a 0–99 line; the rollout is a threshold that slides right. Sliding right only adds users.',
  algorithm: ['bucket = fnv1a(flag:user) mod 100.', 'on = bucket < rollout.', 'turnedOff = on before but not after.'],
  pseudocode: ['b(u) = fnv1a(flag + ":" + u) % 100', 'on(p) = [u where b(u) < p]', 'turnedOff = on(before) - on(after)'],
  solve,
  code: [
    { src: 'h = Math.imul(h, 0x01000193) >>> 0;', what: 'FNV-1a multiply step.', why: 'Spreads each character’s effect across all 32 bits.', how: '32-bit multiply, kept unsigned.' },
    { src: 'const bucket = fnv1a(`${input.flag}:${user}`) % 100;', what: 'The user’s bucket for this flag.', why: 'Deterministic: no storage needed to keep users sticky.', how: 'Flag name included so flags are independent.', alternative: 'Storing an assignment per user allows manual overrides but needs a database lookup.' },
    { src: 'const onAfter = buckets.filter((b) => b.bucket < input.rolloutAfter).map((b) => b.user);', what: 'Who has the feature after the change.', why: 'A threshold on a fixed bucket makes growth monotonic.', how: 'bucket < percentage.' },
    { src: 'const turnedOff = onBefore.filter((u) => !onAfter.includes(u));', what: 'Users who lost the feature.', why: 'Empty when the rollout grows; non-empty only when it shrinks.', how: 'Set difference.' },
  ],
  sample: { flag: 'new-checkout', users, rolloutBefore: 10, rolloutAfter: 50 },
  cases: [
    { name: 'grow from 10% to 50%', kind: 'example', input: { flag: 'new-checkout', users, rolloutBefore: 10, rolloutAfter: 50 }, expected: { buckets: [{ user: 'u1', bucket: 76 }, { user: 'u2', bucket: 33 }, { user: 'u3', bucket: 14 }, { user: 'u4', bucket: 71 }, { user: 'u5', bucket: 52 }, { user: 'u6', bucket: 9 }], onBefore: ['u6'], onAfter: ['u2', 'u3', 'u6'], turnedOff: [] }, why: 'u6 (bucket 9) keeps the feature; u2 and u3 join.' },
    { name: 'nobody to everybody', kind: 'edge', input: { flag: 'new-checkout', users, rolloutBefore: 0, rolloutAfter: 100 }, expected: { buckets: [{ user: 'u1', bucket: 76 }, { user: 'u2', bucket: 33 }, { user: 'u3', bucket: 14 }, { user: 'u4', bucket: 71 }, { user: 'u5', bucket: 52 }, { user: 'u6', bucket: 9 }], onBefore: [], onAfter: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'], turnedOff: [] }, why: 'Every bucket is below 100.' },
    { name: 'rollout cut back', kind: 'failure', input: { flag: 'new-checkout', users, rolloutBefore: 50, rolloutAfter: 20 }, expected: { buckets: [{ user: 'u1', bucket: 76 }, { user: 'u2', bucket: 33 }, { user: 'u3', bucket: 14 }, { user: 'u4', bucket: 71 }, { user: 'u5', bucket: 52 }, { user: 'u6', bucket: 9 }], onBefore: ['u2', 'u3', 'u6'], onAfter: ['u3', 'u6'], turnedOff: ['u2'] }, why: 'Shrinking takes the feature away from u2 (bucket 33) mid-use.' },
  ],
  invalid: [{ name: 'percentage above 100', input: { flag: 'f', users: [], rolloutBefore: 0, rolloutAfter: 101 }, error: 'rollout must be', why: 'Not a percentage.' }],
  failureScenarios: ['Shrinking a rollout turns the feature off for some users mid-session (the failure case).', 'Hashing only the user id gives every flag the same 10% of users.'],
  alternatives: [
    { name: 'Random per request', tradeoff: 'Trivial; users flip between versions.' },
    { name: 'Stored assignments', tradeoff: 'Overrides and audits; needs storage and lookups.' },
  ],
  complexity: { time: 'O(users × key length)', space: 'O(users)', note: '' },
  mistakes: ['Random assignment per request.', 'Same hash for every flag.', 'Using bucket ≤ rollout (gives 11% at 10).'],
  hints: ['What makes the bucket stable?', 'What happens to a user’s bucket when the rollout grows?', 'Why include the flag name?'],
  practice: ['Compute buckets for flag "dark-mode" and compare with "new-checkout".', 'Show that 0% and 100% give nobody and everybody.'],
  assessment: [
    { competency: 'conceptual', prompt: 'Why does increasing the rollout never turn the feature off for anyone?', answer: 'Buckets are fixed per user, and raising the threshold only adds buckets below it.', why: 'Monotonic rollouts.' },
    { competency: 'predictive', prompt: 'Bucket 37, rollout 37%. On?', options: ['yes', 'no'], answer: 1, why: 'bucket < 37 is false.' },
  ],
};
