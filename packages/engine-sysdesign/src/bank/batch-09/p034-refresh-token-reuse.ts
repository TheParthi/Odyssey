import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface RefreshInput {
  /** The refresh token issued at login. */
  readonly initial: string;
  /** Refresh tokens presented, in order. */
  readonly presented: ReadonlyArray<string>;
}

export interface RefreshOutput {
  readonly results: ReadonlyArray<string>;
  readonly familyRevoked: boolean;
}

export function solve(input: RefreshInput, rec: Recorder): RefreshOutput {
  if (input.initial === '') throw new Error('initial token must not be empty');
  const used = new Map<string, boolean>([[input.initial, false]]);
  let revoked = false;
  let counter = 2;
  const results = input.presented.map((t) => {
    let r: string;
    if (revoked) r = 'rejected';
    else if (!used.has(t)) r = 'rejected';
    else if (used.get(t) === true) {
      revoked = true;
      r = 'reuse-detected';
    } else {
      used.set(t, true);
      const fresh = `r${String(counter++)}`;
      used.set(fresh, false);
      r = `issued:${fresh}`;
    }
    rec.step(`present ${t} → ${r}${revoked ? ' (family revoked)' : ''}`, { t, r, revoked });
    return r;
  });
  return { results, familyRevoked: revoked };
}

export const p034: BankProblem<RefreshInput, RefreshOutput> = {
  id: 'sd-034',
  source: { number: 34, title: 'Detect Refresh Token Reuse', section: 'Caching', topics: ['OAuth 2.0', 'JWT', 'Security', 'State Machine'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(34, 'Detect Refresh Token Reuse', 'Caching'),
  statement:
    'Refresh tokens rotate: presenting a valid, unused token marks it used and issues the next one in the same family (named r2, r3, … in order). Presenting an already-used token means two parties hold it — revoke the whole family. After revocation every token of the family is rejected; unknown tokens are rejected too. ' +
    'Return each result ("issued:rN", "reuse-detected" or "rejected") and whether the family was revoked.',
  scenario: 'An attacker copies a user’s refresh token from a compromised laptop. Whoever uses it second — attacker or user — triggers detection, and both are logged out.',
  requirements: ['Rotation on every refresh.', 'Reuse revokes the family.', 'Rejected tokens do not issue new ones.'],
  constraints: ['One token family; no expiry times.'],
  input: '{ initial, presented[] }',
  output: '{ results[], familyRevoked }',
  concepts: ['refresh token rotation', 'reuse detection', 'token families', 'state machines'],
  prerequisites: ['Problem 25 (JWT time claims)'],
  intuition: 'A refresh token should be spent exactly once. Seeing it spent twice proves it was copied, and you cannot tell which holder is legitimate.',
  algorithm: ['Unknown or revoked → reject.', 'Used → reuse detected; revoke.', 'Unused → mark used; issue next.'],
  pseudocode: ['if revoked or t unknown: reject', 'elif used[t]: revoke; reuse', 'else: used[t] = true; issue next'],
  solve,
  code: [
    { src: 'if (revoked) r = \'rejected\';', what: 'After revocation nothing works.', why: 'Both holders must log in again.', how: 'Checked first.' },
    { src: "else if (used.get(t) === true) {", what: 'Detects reuse.', why: 'A used token appearing again means it was copied.', how: 'Tokens are remembered after use.' },
    { src: 'revoked = true;', what: 'Revokes the family.', why: 'The server cannot know which holder is the attacker.', how: 'One flag for every token descended from the login.' },
    { src: 'used.set(fresh, false);', what: 'Issues the next token.', why: 'Rotation limits how long a stolen token is useful.', how: 'New unused token in the family.', alternative: 'Sender-constrained tokens (bound to a client key, e.g. DPoP) make stolen tokens useless without the key.' },
  ],
  sample: { initial: 'r1', presented: ['r1', 'r2', 'r3'] },
  cases: [
    { name: 'normal rotation', kind: 'example', input: { initial: 'r1', presented: ['r1', 'r2', 'r3'] }, expected: { results: ['issued:r2', 'issued:r3', 'issued:r4'], familyRevoked: false }, why: 'Each token used once.' },
    { name: 'stolen token replayed', kind: 'failure', input: { initial: 'r1', presented: ['r1', 'r1', 'r2'] }, expected: { results: ['issued:r2', 'reuse-detected', 'rejected'], familyRevoked: true }, why: 'The attacker replays r1; the user’s r2 then stops working too.' },
    { name: 'unknown token', kind: 'edge', input: { initial: 'r1', presented: ['zz', 'r1'] }, expected: { results: ['rejected', 'issued:r2'], familyRevoked: false }, why: 'Garbage does not revoke the family.' },
  ],
  invalid: [{ name: 'empty initial token', input: { initial: '', presented: [] }, error: 'must not be empty', why: 'No session.' }],
  failureScenarios: ['Network retries that re-send a refresh request look like reuse — allow a short grace period.', 'Without rotation a stolen refresh token works until it expires.'],
  alternatives: [
    { name: 'Long-lived refresh tokens without rotation', tradeoff: 'Simple; theft is silent.' },
    { name: 'Sender-constrained tokens', tradeoff: 'Strong; clients must manage keys.' },
  ],
  complexity: { time: 'O(presented)', space: 'O(tokens issued)', note: '' },
  mistakes: ['Deleting used tokens (reuse then looks like "unknown").', 'Revoking only the reused token.', 'Issuing a new token on a rejected request.'],
  hints: ['Has this token been used before?', 'What does a second use prove?', 'Which tokens are affected?'],
  practice: ['Add a 2-second grace period for legitimate retries.', 'Track several families (one per device).'],
  assessment: [
    { competency: 'predictive', prompt: 'r1 → r2, then r2, then r2. Third result?', options: ['reuse-detected', 'issued:r4', 'rejected'], answer: 0, why: 'r2 was already used.' },
    { competency: 'conceptual', prompt: 'Why revoke the whole family on reuse?', answer: 'The server cannot tell whether the attacker or the user presented the token, so every token derived from it is unsafe.', why: 'Unknown holder.' },
  ],
};
