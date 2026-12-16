import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

/** Times in seconds since the Unix epoch, as JWT claims use. */
export interface JwtTimeInput {
  readonly now: number;
  readonly leewaySeconds: number;
  readonly exp?: number;
  readonly nbf?: number;
  readonly iat?: number;
  /** When set, a token without exp is rejected. */
  readonly requireExp: boolean;
}

export interface JwtTimeOutput {
  readonly valid: boolean;
  readonly problems: ReadonlyArray<'expired' | 'not-yet-valid' | 'issued-in-future' | 'missing-exp'>;
}

export function solve(input: JwtTimeInput, rec: Recorder): JwtTimeOutput {
  const { now, leewaySeconds: skew, exp, nbf, iat } = input;
  if (!(skew >= 0)) throw new Error('leewaySeconds must not be negative');
  for (const [name, v] of [['now', now], ['exp', exp], ['nbf', nbf], ['iat', iat]] as const) {
    if (v !== undefined && !Number.isInteger(v)) throw new Error(`${name} must be a whole number of seconds`);
  }
  const problems: Array<JwtTimeOutput['problems'][number]> = [];
  if (exp === undefined) { if (input.requireExp) problems.push('missing-exp'); }
  else if (now >= exp + skew) problems.push('expired');
  rec.step(exp === undefined ? `no exp${input.requireExp ? ' (required)' : ''}` : `exp: now ${String(now)} ${now >= exp + skew ? '≥' : '<'} exp + leeway ${String(exp + skew)}`, { problems: [...problems] });
  if (nbf !== undefined && now < nbf - skew) problems.push('not-yet-valid');
  rec.step(nbf === undefined ? 'no nbf' : `nbf: now ${String(now)} ${now < nbf - skew ? '<' : '≥'} nbf − leeway ${String(nbf - skew)}`, { problems: [...problems] });
  if (iat !== undefined && iat > now + skew) problems.push('issued-in-future');
  rec.step(iat === undefined ? 'no iat' : `iat: ${String(iat)} ${iat > now + skew ? '>' : '≤'} now + leeway ${String(now + skew)}`, { problems: [...problems] });
  return { valid: problems.length === 0, problems };
}

const base = { now: 1_000_000, leewaySeconds: 30, requireExp: true };

export const p023: BankProblem<JwtTimeInput, JwtTimeOutput> = {
  id: 'sd-023',
  source: { number: 23, title: 'Validate JWT Time Claims', section: 'API Fundamentals', topics: ['JWT', 'Authentication', 'Boundary Conditions'], difficulty: 'Easy', access: 'free' },
  credit: credit(23, 'Validate JWT Time Claims', 'API Fundamentals'),
  statement:
    'Check a token’s time claims at time now, allowing leeway seconds of clock difference between servers. exp (expiry): the token is expired once now ≥ exp + leeway. nbf (not before): it is not yet valid while now < nbf − leeway. ' +
    'iat (issued at): reject a token issued more than leeway seconds in the future. If requireExp is set, a missing exp is a problem. Report every problem found; valid means none.',
  scenario: 'An API gateway rejects some fresh tokens with "not yet valid" and accepts a few seconds-old expired ones. The servers’ clocks differ by a few seconds; the team must pick a leeway and get the boundaries right.',
  requirements: ['Boundaries exactly as stated (≥ for exp, < for nbf, > for iat).', 'Report all problems, in the order exp, nbf, iat.', 'Signature checking is out of scope: time claims mean nothing on an unverified token.'],
  constraints: ['Whole seconds; leeway ≥ 0.'],
  input: '{ now, leewaySeconds, exp?, nbf?, iat?, requireExp }',
  output: '{ valid, problems: (expired | not-yet-valid | issued-in-future | missing-exp)[] }',
  concepts: ['JWT registered claims', 'clock skew', 'boundary conditions', 'fail closed'],
  prerequisites: ['Unix time'],
  intuition: 'Each claim is a window edge. Leeway widens the window a little on each side to forgive clocks that disagree — never more than that.',
  algorithm: ['Check exp (or its absence).', 'Check nbf.', 'Check iat.', 'Valid if no problems.'],
  pseudocode: ['if exp missing and required: problem', 'elif now >= exp + skew: expired', 'if nbf and now < nbf - skew: not yet valid', 'if iat and iat > now + skew: issued in future'],
  solve,
  code: [
    { src: "if (exp === undefined) { if (input.requireExp) problems.push('missing-exp'); }", what: 'Fails closed on a missing expiry.', why: 'A token without exp never expires; most APIs should refuse it.', how: 'Configurable, because some internal tokens deliberately omit it.' },
    { src: 'else if (now >= exp + skew) problems.push(\'expired\');', what: 'Expiry with leeway.', why: 'exp is the first instant the token is no longer accepted; leeway forgives a slightly fast server clock.', how: '"≥" makes the boundary instant invalid.' },
    { src: 'if (nbf !== undefined && now < nbf - skew) problems.push(\'not-yet-valid\');', what: 'Not-before with leeway.', why: 'A token minted on a server whose clock runs ahead would otherwise be rejected for a few seconds.', how: 'Valid from nbf − leeway onward.' },
    { src: 'if (iat !== undefined && iat > now + skew) problems.push(\'issued-in-future\');', what: 'Rejects tokens from the future.', why: 'A far-future iat signals a broken issuer clock or a forged token.', how: 'Only beyond the leeway.', alternative: 'Also cap token age (now − iat ≤ max age) — useful when tokens lack exp.' },
  ],
  sample: { ...base, exp: 1_000_010, nbf: 999_990, iat: 999_990 },
  cases: [
    { name: 'a fresh token', kind: 'example', input: { ...base, exp: 1_000_600, nbf: 999_990, iat: 999_990 }, expected: { valid: true, problems: [] }, why: 'Well inside every window.' },
    { name: 'expired, but within leeway', kind: 'edge', input: { ...base, exp: 999_975 }, expected: { valid: true, problems: [] }, why: 'exp + 30 = 1,000,005 > now.' },
    { name: 'exactly at exp + leeway', kind: 'edge', input: { ...base, exp: 999_970 }, expected: { valid: false, problems: ['expired'] }, why: 'The boundary instant is expired.' },
    { name: 'issuer clock far ahead', kind: 'failure', input: { ...base, exp: 1_001_000, nbf: 1_000_100, iat: 1_000_100 }, expected: { valid: false, problems: ['not-yet-valid', 'issued-in-future'] }, why: 'A 100 s skew exceeds the 30 s leeway; both problems reported.' },
    { name: 'no expiry', kind: 'failure', input: { ...base }, expected: { valid: false, problems: ['missing-exp'] }, why: 'Fail closed.' },
  ],
  invalid: [{ name: 'fractional seconds', input: { ...base, exp: 1.5 }, error: 'whole number', why: 'Claims are integer NumericDates in this exercise.' }],
  failureScenarios: ['A huge leeway (hours) quietly extends every stolen token’s life.', 'Checking time claims before verifying the signature lets an attacker choose them.'],
  alternatives: [
    { name: 'Short-lived tokens + refresh tokens', tradeoff: 'Limits damage from theft; more round-trips and a refresh flow to secure (see problem 34).' },
    { name: 'Server-side sessions', tradeoff: 'Instant revocation; needs a shared session store.' },
  ],
  complexity: { time: 'O(1)', space: 'O(1)', note: 'Three comparisons.' },
  mistakes: ['Using > instead of ≥ for exp.', 'Applying leeway in the wrong direction.', 'Treating a missing exp as valid by default.', 'Validating claims on an unverified token.'],
  hints: ['Draw a time line with nbf and exp on it.', 'Leeway widens the window on both sides.', 'Which side of each boundary is inclusive?'],
  practice: ['Add a maxAge rule using iat and decide its boundary.', 'Choose a leeway for servers synced by NTP to within 1 s, and justify it.'],
  assessment: [
    { competency: 'predictive', prompt: 'now 100, exp 90, leeway 10. Valid?', options: ['Yes', 'No'], answer: 1, why: '100 ≥ 90 + 10.' },
    { competency: 'conceptual', prompt: 'Why is leeway needed at all?', answer: 'Issuer and verifier clocks differ slightly; without leeway, fresh tokens can be "not yet valid" and boundaries flap.', why: 'Clock skew.' },
  ],
};
