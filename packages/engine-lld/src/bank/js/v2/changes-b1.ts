import type { LldChange } from '../../../change.js';
import { CONTRACTS_B1 } from '../contracts-b1.js';

const ops = (id: string): LldChange['ops'] => CONTRACTS_B1[id]?.ops ?? [];

/** Runnable requirement changes for the problems of batch-01 (see change.ts and README in this folder's test). */
export const CHANGES_B1: Readonly<Record<string, LldChange>> = {
  'lld-01': {
    id: 'lld-01',
    index: 1,
    change: 'Add a maintenance mode.',
    ops: [
      ...ops('lld-01').map((o) => (o.op === 'insert' || o.op === 'select' || o.op === 'cancel' ? { ...o, does: `${o.does} In maintenance: "refused: in maintenance" (a coin is not taken).` } : o)),
      { op: 'maintenance', fields: 'on: boolean', does: 'on: true enters maintenance ("maintenance on"; "already in maintenance" if it is; "refused: return <cents> first" while a balance is held). on: false leaves it ("maintenance off").' },
    ],
    refusal: `${CONTRACTS_B1['lld-01']?.refusal ?? ''} After the change also: maintenance off when the machine is not in maintenance ("not in maintenance").`,
    cases: [
      { name: 'maintenance refuses customers, then reopens', kind: 'example', input: [{ op: 'stock', code: 'A1', name: 'Chips', price: 65, qty: 2 }, { op: 'maintenance', on: true }, { op: 'insert', coin: 100 }, { op: 'select', code: 'A1' }, { op: 'cancel' }, { op: 'maintenance', on: false }, { op: 'insert', coin: 100 }, { op: 'select', code: 'A1' }], expected: ['stocked A1', 'maintenance on', 'refused: in maintenance', 'refused: in maintenance', 'refused: in maintenance', 'maintenance off', 'balance 100', 'dispensed Chips, change 35'], why: 'Maintenance is a third state: every customer action is refused, and leaving it returns to idle.' },
      { name: 'coin refused in maintenance is not kept', kind: 'failure', input: [{ op: 'maintenance', on: true }, { op: 'insert', coin: 25 }, { op: 'maintenance', on: false }, { op: 'cancel' }], expected: ['maintenance on', 'refused: in maintenance', 'maintenance off', 'nothing to return'], why: 'A refused coin must not end up in the balance.' },
      { name: 'cannot enter maintenance holding money', kind: 'edge', input: [{ op: 'insert', coin: 25 }, { op: 'maintenance', on: true }, { op: 'cancel' }, { op: 'maintenance', on: true }, { op: 'maintenance', on: true }], expected: ['balance 25', 'refused: return 25 first', 'returned 25', 'maintenance on', 'already in maintenance'], why: 'The customer money is returned before the machine is taken out of service.' },
    ],
    invalid: [{ name: 'maintenance off when not in maintenance', input: [{ op: 'maintenance', on: false }], error: 'not in maintenance', why: 'Leaving a mode the machine is not in is a broken request.' }],
  },  'lld-02': {
    id: 'lld-02',
    index: 0,
    change: 'Electric cars get the first hour free.',
    ops: ops('lld-02').map((o) => (o.op === 'enter' ? { ...o, fields: `${o.fields}, ev?: boolean (only for cars)`, does: `${o.does} An electric car (ev: true) is charged one hour less at exit (never below 0).` } : o)),
    refusal: `${CONTRACTS_B1['lld-02']?.refusal ?? ''} After the change also: ev: true on a bike or truck ("Only cars can be electric").`,
    cases: [
      { name: 'electric car: first hour free', kind: 'example', input: [{ op: 'open', car: 2, bike: 0, truck: 0 }, { op: 'enter', plate: 'EV1', type: 'car', at: 0, ev: true }, { op: 'enter', plate: 'P1', type: 'car', at: 0 }, { op: 'exit', ticket: 'T1', at: 150 }, { op: 'exit', ticket: 'T2', at: 150 }], expected: ['open', 'ticket T1 for EV1 (car)', 'ticket T2 for P1 (car)', 'T1 paid 40', 'T2 paid 60'], why: 'Three started hours: the EV pays two, the petrol car three.' },
      { name: 'short EV stay is free', kind: 'edge', input: [{ op: 'open', car: 1, bike: 0, truck: 0 }, { op: 'enter', plate: 'EV1', type: 'car', at: 0, ev: true }, { op: 'exit', ticket: 'T1', at: 30 }], expected: ['open', 'ticket T1 for EV1 (car)', 'T1 paid 0'], why: 'The minimum one hour is the free hour; the fee never goes negative.' },
      { name: 'lost EV ticket still costs the flat fee', kind: 'failure', input: [{ op: 'open', car: 1, bike: 0, truck: 0 }, { op: 'enter', plate: 'EV1', type: 'car', at: 0, ev: true }, { op: 'lost', plate: 'EV1' }], expected: ['open', 'ticket T1 for EV1 (car)', 'lost ticket for EV1: T1 paid 200'], why: 'The discount is an hourly-fee rule; the lost-ticket fee is unchanged.' },
    ],
    invalid: [{ name: 'electric truck', input: [{ op: 'open', car: 0, bike: 0, truck: 1 }, { op: 'enter', plate: 'X', type: 'truck', at: 0, ev: true }], error: 'Only cars can be electric', why: 'The rule is for electric cars only.' }],
  },
  'lld-03': {
    id: 'lld-03',
    index: 1,
    change: 'Students may hold 5 books, staff 10.',
    ops: ops('lld-03').map((o) =>
      o.op === 'join'
        ? { ...o, fields: "member: string, type?: 'student' | 'staff'", does: 'Registers a member; students may hold 5 loans, staff 10, a member with no type 2. Output: "member <id>".' }
        : o.op === 'borrow'
          ? { ...o, does: `${o.does} The limit is the member's own ("refused: <member> has <limit> loans").` }
          : o,
    ),
    refusal: `${CONTRACTS_B1['lld-03']?.refusal ?? ''} After the change also: a membership type other than student or staff ("Unknown membership type").`,
    cases: [
      { name: 'student holds five, not six', kind: 'example', input: [{ op: 'addBook', isbn: 'B', title: 'Dune', copies: 6 }, { op: 'join', member: 's', type: 'student' }, ...[1, 2, 3, 4, 5, 6].map(() => ({ op: 'borrow', member: 's', isbn: 'B', day: 1 }))], expected: ['added 6 × Dune', 'member s', 's borrowed B-1, due day 15', 's borrowed B-2, due day 15', 's borrowed B-3, due day 15', 's borrowed B-4, due day 15', 's borrowed B-5, due day 15', 'refused: s has 5 loans'], why: 'The limit comes from the member type.' },
      { name: 'staff hold more than five', kind: 'example', input: [{ op: 'addBook', isbn: 'B', title: 'Dune', copies: 7 }, { op: 'join', member: 't', type: 'staff' }, ...[1, 2, 3, 4, 5, 6].map(() => ({ op: 'borrow', member: 't', isbn: 'B', day: 1 }))], expected: ['added 7 × Dune', 'member t', 't borrowed B-1, due day 15', 't borrowed B-2, due day 15', 't borrowed B-3, due day 15', 't borrowed B-4, due day 15', 't borrowed B-5, due day 15', 't borrowed B-6, due day 15'], why: 'Staff have a limit of 10.' },
      { name: 'member without a type keeps two', kind: 'edge', input: [{ op: 'addBook', isbn: 'B', title: 'Dune', copies: 3 }, { op: 'join', member: 'm' }, { op: 'borrow', member: 'm', isbn: 'B', day: 1 }, { op: 'borrow', member: 'm', isbn: 'B', day: 1 }, { op: 'borrow', member: 'm', isbn: 'B', day: 1 }], expected: ['added 3 × Dune', 'member m', 'm borrowed B-1, due day 15', 'm borrowed B-2, due day 15', 'refused: m has 2 loans'], why: 'The change must not alter existing members.' },
    ],
    invalid: [{ name: 'unknown membership type', input: [{ op: 'join', member: 'x', type: 'alumni' }], error: 'Unknown membership type', why: 'Only the known types carry a limit.' }],
  },
  'lld-04': {
    id: 'lld-04',
    index: 0,
    change: 'Buy 2 pens, get 1 free.',
    ops: [
      ...ops('lld-04').map((o) => (o.op === 'total' ? { ...o, does: `${o.does} Promotions are taken off first, then the coupon is worked out on what is left.` } : o)),
      { op: 'promotion', fields: 'sku: string', does: 'Buy 2 get 1 free on that product: every third unit in its line is free. Output: "promotion buy 2 get 1 free on <name>".' },
    ],
    refusal: `${CONTRACTS_B1['lld-04']?.refusal ?? ''} After the change also: a promotion on a sku not in the catalogue ("Unknown product").`,
    cases: [
      { name: 'three pens for the price of two', kind: 'example', input: [{ op: 'product', sku: 'PEN', name: 'Pen', price: 100, stock: 10 }, { op: 'promotion', sku: 'PEN' }, { op: 'add', sku: 'PEN', qty: 3 }, { op: 'total' }, { op: 'add', sku: 'PEN', qty: 4 }, { op: 'total' }], expected: ['product PEN', 'promotion buy 2 get 1 free on Pen', 'added 3 × Pen', 'subtotal 300, discount 100, total 200', 'added 4 × Pen', 'subtotal 700, discount 200, total 500'], why: 'The deal depends on the line quantity, not on the subtotal.' },
      { name: 'coupon on what is left after the promotion', kind: 'edge', input: [{ op: 'product', sku: 'PEN', name: 'Pen', price: 100, stock: 10 }, { op: 'product', sku: 'BK', name: 'Book', price: 1000, stock: 5 }, { op: 'promotion', sku: 'PEN' }, { op: 'add', sku: 'PEN', qty: 3 }, { op: 'add', sku: 'BK', qty: 1 }, { op: 'coupon', code: 'SAVE10' }, { op: 'checkout' }], expected: ['product PEN', 'product BK', 'promotion buy 2 get 1 free on Pen', 'added 3 × Pen', 'added 1 × Book', 'coupon SAVE10 applied', 'order placed: 1080'], why: '1300 − 100 free pen = 1200, then 10% off = 1080.' },
    ],
    invalid: [{ name: 'promotion on unknown product', input: [{ op: 'promotion', sku: 'NOPE' }], error: 'Unknown product', why: 'A deal must name a real product.' }],
  },
  'lld-05': {
    id: 'lld-05',
    index: 0,
    change: 'Allow a 1 000 overdraft on premium accounts.',
    ops: ops('lld-05').map((o) =>
      o.op === 'open'
        ? { ...o, fields: 'id: string, premium?: boolean', does: 'Opens an account with balance 0. Output: "opened <id>", or for premium "opened <id> (premium, overdraft 1000)".' }
        : o.op === 'withdraw' || o.op === 'transfer' || o.op === 'reverse'
          ? { ...o, does: `${o.does} A premium account may go down to -1000.` }
          : o,
    ),
    refusal: CONTRACTS_B1['lld-05']?.refusal ?? '',
    cases: [
      { name: 'premium goes into overdraft, basic does not', kind: 'example', input: [{ op: 'open', id: 'p', premium: true }, { op: 'open', id: 'b' }, { op: 'withdraw', id: 'p', amount: 600 }, { op: 'withdraw', id: 'b', amount: 600 }, { op: 'balance', id: 'p' }, { op: 'audit' }], expected: ['opened p (premium, overdraft 1000)', 'opened b', 'tx1: withdraw 600 from p', 'refused: b has 0, needs 600', 'p balance -600', 'ledger balanced'], why: 'The overdraft rule is per account.' },
      { name: 'overdraft limit reached exactly, then refused', kind: 'failure', input: [{ op: 'open', id: 'p', premium: true }, { op: 'open', id: 'q' }, { op: 'transfer', from: 'p', to: 'q', amount: 1000 }, { op: 'withdraw', id: 'p', amount: 1 }], expected: ['opened p (premium, overdraft 1000)', 'opened q', 'tx1: transfer 1000 p→q', 'refused: p has -1000, needs 1'], why: 'Down to -1000 is allowed, beyond it is not.' },
    ],
    invalid: [],
  },
  'lld-06': {
    id: 'lld-06',
    index: 1,
    change: 'Payroll must include bonuses paid this month.',
    ops: [
      ...ops('lld-06').map((o) => (o.op === 'payroll' ? { ...o, does: 'Sums the salaries and the bonuses paid in a department. Output: "<dept> payroll <sum>".' } : o)),
      { op: 'bonus', fields: 'id: string, amount: number (whole, > 0)', does: 'Pays the employee a bonus this month (bonuses add up). Output: "<name> bonus <amount>".' },
    ],
    refusal: `${CONTRACTS_B1['lld-06']?.refusal ?? ''} After the change also: a bonus that is not a positive whole number ("Bonus must be").`,
    cases: [
      { name: 'payroll includes bonuses', kind: 'example', input: [{ op: 'hire', id: 'a', name: 'Al', dept: 'eng', salary: 1000 }, { op: 'hire', id: 'b', name: 'Bo', dept: 'eng', salary: 800, manager: 'a' }, { op: 'bonus', id: 'b', amount: 100 }, { op: 'bonus', id: 'b', amount: 50 }, { op: 'payroll', dept: 'eng' }], expected: ['hired Al', 'hired Bo', 'Bo bonus 100', 'Bo bonus 50', 'eng payroll 1950'], why: 'Two bonuses for one person both count.' },
      { name: 'bonus counts in its own department only', kind: 'edge', input: [{ op: 'hire', id: 'a', name: 'Al', dept: 'eng', salary: 1000 }, { op: 'hire', id: 's', name: 'Sy', dept: 'ops', salary: 500 }, { op: 'bonus', id: 's', amount: 70 }, { op: 'payroll', dept: 'eng' }, { op: 'payroll', dept: 'ops' }], expected: ['hired Al', 'hired Sy', 'Sy bonus 70', 'eng payroll 1000', 'ops payroll 570'], why: 'Pay components belong to the employee.' },
    ],
    invalid: [
      { name: 'negative bonus', input: [{ op: 'hire', id: 'a', name: 'Al', dept: 'eng', salary: 1000 }, { op: 'bonus', id: 'a', amount: -5 }], error: 'Bonus must be', why: 'A bonus is a payment, never a deduction.' },
      { name: 'bonus for nobody', input: [{ op: 'bonus', id: 'z', amount: 5 }], error: 'Unknown employee', why: 'Bonuses are paid to existing employees.' },
    ],
  },
  'lld-07': {
    id: 'lld-07',
    index: 1,
    change: 'Add WhatsApp.',
    ops: ops('lld-07').map((o) =>
      o.op === 'user'
        ? { ...o, fields: 'id: string, email?: string, phone?: string, device?: string, whatsapp?: string, prefer: string[] (channel names: email, sms, push, whatsapp)' }
        : o.op === 'send'
          ? { ...o, does: `${o.does} WhatsApp lines: "whatsapp <number>: <text>" (not shortened).` }
          : o,
    ),
    refusal: CONTRACTS_B1['lld-07']?.refusal ?? '',
    cases: [
      { name: 'WhatsApp first choice', kind: 'example', input: [{ op: 'user', id: 'u', whatsapp: '+91 1', email: 'u@x', prefer: ['whatsapp', 'email'] }, { op: 'send', user: 'u', text: 'Your order shipped and will arrive tomorrow' }], expected: ['user u', 'whatsapp +91 1: Your order shipped and will arrive tomorrow'], why: 'The new channel is used like any other; it has no length limit.' },
      { name: 'no WhatsApp number falls back', kind: 'edge', input: [{ op: 'user', id: 'u', phone: '555', email: 'u@x', prefer: ['whatsapp', 'email'] }, { op: 'send', user: 'u', text: 'hi' }], expected: ['user u', 'email u@x: hi'], why: 'A channel that cannot reach the user is skipped.' },
      { name: 'WhatsApp down, urgent uses the rest', kind: 'failure', input: [{ op: 'user', id: 'u', whatsapp: 'w1', device: 'd1', prefer: ['whatsapp', 'push'] }, { op: 'down', channel: 'whatsapp' }, { op: 'send', user: 'u', text: 'alert', urgent: true }, { op: 'up', channel: 'whatsapp' }, { op: 'send', user: 'u', text: 'alert', urgent: true }], expected: ['user u', 'whatsapp down', 'push d1: alert', 'whatsapp up', 'whatsapp w1: alert; push d1: alert'], why: 'The new channel takes part in down/up and urgent fan-out.' },
    ],
    invalid: [],
  },
  'lld-08': {
    id: 'lld-08',
    index: 0,
    change: 'Each record must carry the current request id.',
    ops: [
      ...ops('lld-08').map((o) => (o.op === 'log' ? { ...o, does: `${o.does} Inside a request the plain part is "[<LEVEL>] <logger or root> [<request>]: <msg>" and the json part has a final "request" field.` } : o)),
      { op: 'begin', fields: 'request: string', does: 'Starts a request; records logged until "end" carry its id. Output: "request <id> begins".' },
      { op: 'end', fields: '', does: 'Ends the current request. Output: "request <id> ends".' },
    ],
    refusal: `${CONTRACTS_B1['lld-08']?.refusal ?? ''} After the change also: end with no request in progress ("No request in progress"), begin while one is in progress ("still in progress").`,
    cases: [
      { name: 'records inside a request carry its id', kind: 'example', input: [{ op: 'appender', logger: '', name: 'out', format: 'plain' }, { op: 'log', logger: 'app', level: 'INFO', msg: 'boot' }, { op: 'begin', request: 'r1' }, { op: 'log', logger: 'app', level: 'INFO', msg: 'hello' }, { op: 'end' }, { op: 'log', logger: 'app', level: 'INFO', msg: 'idle' }], expected: ['appender out', 'out: [INFO] app: boot', 'request r1 begins', 'out: [INFO] app [r1]: hello', 'request r1 ends', 'out: [INFO] app: idle'], why: 'Only records inside the request carry its id.' },
      { name: 'json carries the id too', kind: 'edge', input: [{ op: 'appender', logger: '', name: 'j', format: 'json' }, { op: 'begin', request: 'r9' }, { op: 'log', logger: 'db', level: 'WARN', msg: 'slow' }, { op: 'end' }], expected: ['appender j', 'request r9 begins', 'j: {"level":"WARN","logger":"db","msg":"slow","request":"r9"}', 'request r9 ends'], why: 'Every formatter includes the context.' },
    ],
    invalid: [
      { name: 'end without a request', input: [{ op: 'end' }], error: 'No request in progress', why: 'There is nothing to end.' },
      { name: 'nested begin', input: [{ op: 'begin', request: 'a' }, { op: 'begin', request: 'b' }], error: 'still in progress', why: 'One request at a time in this single-threaded model.' },
    ],
  },
};
