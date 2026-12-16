import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

export interface RedactInput { readonly record: Json; readonly denyKeys: ReadonlyArray<string> }

export interface RedactOutput { readonly record: Json; readonly redactions: number }

export function solve(input: RedactInput, rec: Recorder): RedactOutput {
  if (input.record === null || typeof input.record !== 'object' || Array.isArray(input.record)) throw new Error('A log record must be an object');
  const deny = new Set(input.denyKeys.map((k) => k.toLowerCase()));
  let redactions = 0;
  const walk = (v: Json, path: string): Json => {
    if (Array.isArray(v)) return v.map((x, i) => walk(x, `${path}[${String(i)}]`));
    if (v !== null && typeof v === 'object') {
      const out: { [k: string]: Json } = {};
      for (const [k, x] of Object.entries(v)) {
        if (deny.has(k.toLowerCase())) { out[k] = '[REDACTED]'; redactions++; rec.step(`${path}.${k}: denied key`, { redactions }); }
        else out[k] = walk(x, `${path}.${k}`);
      }
      return out;
    }
    if (typeof v !== 'string') return v;
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { redactions++; rec.step(`${path}: email masked`, { redactions }); return `***@${v.split('@')[1] ?? ''}`; }
    if (/^\d{13,19}$/.test(v)) { redactions++; rec.step(`${path}: card number masked`, { redactions }); return '*'.repeat(v.length - 4) + v.slice(-4); }
    return v;
  };
  return { record: walk(input.record, '$'), redactions };
}

const record: Json = { user: { email: 'ana@example.com', password: 'hunter2', name: 'Ana' }, card: '4111111111111111', items: [{ note: 'call 555', token: 'abc' }], Authorization: 'Bearer x' };

export const p143: BankProblem<RedactInput, RedactOutput> = {
  id: 'sd-143',
  source: { number: 143, title: 'Redact Sensitive Structured Log Fields', section: 'Observability', topics: ['Logging', 'Security', 'Data Privacy', 'Structured Logs'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(143, 'Redact Sensitive Structured Log Fields', 'Observability'),
  statement:
    'Before a structured (JSON) log record leaves the service, redact it recursively through objects and arrays: a key on the deny list (case-insensitive) has its whole value replaced by "[REDACTED]"; a string that is entirely an email has its local part replaced by "***"; a string of 13–19 digits (a card number) keeps only its last four digits, the rest replaced by "*". ' +
    'Return the redacted record and the number of redactions. The root must be an object.',
  scenario: 'A support engineer searching logs should never see a customer’s password or full card number, even when a developer logs a whole request body by mistake.',
  requirements: ['Recursive.', 'Key rules before value rules.', 'Original record not modified.'],
  constraints: ['Whole-value patterns only (free text is not scanned).'],
  input: '{ record, denyKeys }',
  output: '{ record, redactions }',
  concepts: ['PII redaction', 'structured logging', 'defence in depth', 'deny lists vs patterns'],
  prerequisites: ['Problem 139 (log schema drift)'],
  intuition: 'Walk the record like a tree. Some branches are secret by name (password, token): cut them off. Leaves that look like emails or card numbers get masked wherever they appear.',
  algorithm: ['Arrays: map.', 'Objects: deny-listed key → redact; else recurse.', 'Strings: email / card masks.'],
  pseudocode: ['walk(obj): for k, v: deny(k) ? "[REDACTED]" : walk(v)', 'walk(str): email → ***@domain; card → ****1234'],
  solve,
  code: [
    { src: "if (deny.has(k.toLowerCase())) { out[k] = '[REDACTED]';", what: 'Key-based redaction.', why: 'Secrets are known by field name even when their values look harmless.', how: 'Case-insensitive deny list.' },
    { src: 'else out[k] = walk(x, `${path}.${k}`);', what: 'Recurses into values.', why: 'Secrets hide in nested bodies and arrays.', how: 'Walk every value.' },
    { src: "if (/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(v)) { redactions++;", what: 'Email masking.', why: 'Keeps the domain for debugging, hides the person.', how: 'Whole-string email pattern.' },
    { src: "if (/^\\d{13,19}$/.test(v)) { redactions++;", what: 'Card masking.', why: 'Card data must never be stored in logs (PCI DSS).', how: 'Keep the last four digits.', alternative: 'Allow-listing logged fields is safer than deny-listing secrets.' },
  ],
  sample: { record, denyKeys: ['password', 'token', 'authorization'] },
  cases: [
    { name: 'nested record', kind: 'example', input: { record, denyKeys: ['password', 'token', 'authorization'] }, expected: { record: { user: { email: '***@example.com', password: '[REDACTED]', name: 'Ana' }, card: '************1111', items: [{ note: 'call 555', token: '[REDACTED]' }], Authorization: '[REDACTED]' }, redactions: 5 }, why: 'Authorization matches case-insensitively.' },
    { name: 'empty record', kind: 'edge', input: { record: {}, denyKeys: ['password'] }, expected: { record: {}, redactions: 0 }, why: 'Nothing to redact.' },
    { name: 'card number inside free text', kind: 'failure', input: { record: { msg: 'paid with 4111111111111111' }, denyKeys: [] }, expected: { record: { msg: 'paid with 4111111111111111' }, redactions: 0 }, why: 'Whole-value patterns miss secrets embedded in messages: log structured fields, or scan text too.' },
  ],
  invalid: [{ name: 'array root', input: { record: [1, 2], denyKeys: [] }, error: 'must be an object', why: 'Records are objects.' }],
  failureScenarios: ['Secrets in free text slip through (the failure case).', 'New secret field names are missed by a deny list.'],
  alternatives: [
    { name: 'Allow-list of loggable fields', tradeoff: 'Safe by default; developers must declare fields.' },
    { name: 'Redact in the log pipeline', tradeoff: 'Central; secrets still cross the network first.' },
  ],
  complexity: { time: 'O(size of record)', space: 'O(size of record)', note: '' },
  mistakes: ['Case-sensitive key matching.', 'Mutating the original record.', 'Only checking top-level keys.'],
  hints: ['Is this key secret by name?', 'Is this value an email or card?', 'Did you look inside arrays?'],
  practice: ['Add phone-number masking.', 'Scan free text for card numbers with a Luhn check.'],
  assessment: [
    { competency: 'predictive', prompt: 'Key "Password" with deny list ["password"]?', options: ['redacted', 'kept'], answer: 0, why: 'Case-insensitive.' },
    { competency: 'conceptual', prompt: 'Why is an allow-list safer than a deny-list for logging?', answer: 'Unknown new fields are excluded by default, so a forgotten secret name cannot leak.', why: 'Default deny.' },
  ],
};
