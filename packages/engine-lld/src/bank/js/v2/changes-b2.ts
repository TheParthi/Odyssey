import type { LldChange } from '../../../change.js';
import { CONTRACTS_B2 } from '../contracts-b2.js';

const ops = (id: string): LldChange['ops'] => CONTRACTS_B2[id]?.ops ?? [];
const refusal = (id: string, extra: string): string => `${CONTRACTS_B2[id]?.refusal ?? ''}${extra === '' ? '' : ` After the change also: ${extra}`}`;

/** Runnable requirement changes for the problems of batch-02 (see change.ts). */
export const CHANGES_B2: Readonly<Record<string, LldChange>> = {
  'lld-09': {
    id: 'lld-09',
    index: 1,
    change: 'Level 1 is reserved for staff on weekdays.',
    ops: [
      ...ops('lld-09').map((o) => (o.op === 'park' ? { ...o, fields: `${o.fields}, staff?: boolean`, does: `${o.does} On a weekday only staff may take a level-1 spot.` } : o)),
      { op: 'day', fields: 'weekday: boolean', does: 'Sets the day type (the lot starts on a weekend day). Output: "weekday: level 1 staff only" or "weekend: all levels open".' },
    ],
    refusal: refusal('lld-09', ''),
    cases: [
      { name: 'weekday keeps visitors off level 1', kind: 'example', input: [{ op: 'lot', levels: ['M', 'M'] }, { op: 'day', weekday: true }, { op: 'park', plate: 'V1', size: 'S' }, { op: 'park', plate: 'ST', size: 'S', staff: true }, { op: 'park', plate: 'V2', size: 'M' }, { op: 'day', weekday: false }, { op: 'leave', plate: 'ST' }, { op: 'park', plate: 'V2', size: 'M' }], expected: ['lot with 2 level(s)', 'weekday: level 1 staff only', 'V1 → L2-1 (M)', 'ST → L1-1 (M)', 'refused: no spot for M', 'weekend: all levels open', 'ST left L1-1', 'V2 → L1-1 (M)'], why: 'The reservation filters levels before the strategy chooses; staff may still use level 1, and at the weekend everyone may.' },
    ],
    invalid: [],
  },
  'lld-10': {
    id: 'lld-10',
    index: 0,
    change: 'Fire mode: all cars return to the ground floor and ignore calls.',
    ops: [
      ...ops('lld-10').map((o) => (o.op === 'call' || o.op === 'go' ? { ...o, does: `${o.does} In fire mode: "refused: fire mode".` } : o)),
      { op: 'fire', fields: 'on: boolean', does: 'on: true replaces every in-service car\'s stops with the ground floor (none if already there) and refuses calls ("fire mode on"; "already in fire mode"). on: false ends it ("fire mode off").' },
    ],
    refusal: refusal('lld-10', 'fire off when the building is not in fire mode ("not in fire mode").'),
    cases: [
      { name: 'fire sends cars down and refuses calls', kind: 'example', input: [{ op: 'building', floors: 6, cars: 2 }, { op: 'call', floor: 4 }, { op: 'step', times: 2 }, { op: 'fire', on: true }, { op: 'call', floor: 3 }, { op: 'go', car: 'E2', floor: 5 }, { op: 'step', times: 2 }, { op: 'fire', on: false }, { op: 'call', floor: 2 }], expected: ['6 floors, 2 car(s)', 'call 4 → E1', 'no stops | E1@2 up, E2@0 idle', 'fire mode on', 'refused: fire mode', 'refused: fire mode', 't4: E1 opens at 0 | E1@0 idle, E2@0 idle', 'fire mode off', 'call 2 → E1'], why: 'The pending stop at 4 is dropped: the car goes straight to the ground floor, and normal service resumes after.' },
      { name: 'a car already on the ground floor stays', kind: 'edge', input: [{ op: 'building', floors: 4, cars: 1 }, { op: 'fire', on: true }, { op: 'fire', on: true }, { op: 'step', times: 1 }], expected: ['4 floors, 1 car(s)', 'fire mode on', 'already in fire mode', 'no stops | E1@0 idle'], why: 'No stop is added for a car that is already down.' },
    ],
    invalid: [{ name: 'fire off when not in fire mode', input: [{ op: 'building', floors: 4, cars: 1 }, { op: 'fire', on: false }], error: 'not in fire mode', why: 'Leaving a mode the building is not in is a broken request.' }],
  },
  'lld-11': {
    id: 'lld-11',
    index: 1,
    change: 'Daily limit of 20 000 per card.',
    ops: [
      ...ops('lld-11').map((o) => (o.op === 'withdraw' ? { ...o, does: `${o.does} Also refused past 20000 withdrawn on the card today: "refused: daily limit, <left> left today".` } : o)),
      { op: 'day', fields: '', does: 'Starts a new day: every card\'s withdrawn-today total goes back to 0. Output: "new day".' },
    ],
    refusal: refusal('lld-11', ''),
    cases: [
      { name: 'limit across withdrawals, reset next day', kind: 'example', input: [{ op: 'load', notes: { '2000': 20 } }, { op: 'account', card: 'C1', pin: '1111', balance: 50000 }, { op: 'insert', card: 'C1' }, { op: 'pin', pin: '1111' }, { op: 'withdraw', amount: 12000 }, { op: 'withdraw', amount: 10000 }, { op: 'withdraw', amount: 8000 }, { op: 'day' }, { op: 'withdraw', amount: 10000 }, { op: 'balance' }], expected: ['cash loaded', 'account C1', 'card C1 inserted', 'PIN accepted', 'dispensed 6×2000', 'refused: daily limit, 8000 left today', 'dispensed 4×2000', 'new day', 'dispensed 5×2000', 'balance 20000'], why: 'The limit counts the day\'s total, not one withdrawal; a refused amount is not counted; a new day resets it.' },
    ],
    invalid: [],
  },
  'lld-12': {
    id: 'lld-12',
    index: 1,
    change: 'Group bookings must sit together in one row.',
    ops: [
      ...ops('lld-12'),
      { op: 'group', fields: 'user: string, show: string, count: number (>= 1), at: number', does: 'Finds the first count adjacent free seats in one row (rows in order, left to right) and holds them as hold does. Output: as hold, or "refused: no <count> seats together".' },
    ],
    refusal: refusal('lld-12', 'a group of fewer than one ("Group size").'),
    cases: [
      { name: 'groups sit together or are refused', kind: 'example', input: [{ op: 'show', id: 'S1', rows: 2, cols: 4, premiumRows: 1 }, { op: 'hold', user: 'a', show: 'S1', seats: ['A2'], at: 0 }, { op: 'group', user: 'b', show: 'S1', count: 3, at: 1 }, { op: 'group', user: 'c', show: 'S1', count: 3, at: 2 }, { op: 'group', user: 'd', show: 'S1', count: 2, at: 20 }], expected: ['show S1', 'H1 held A2 for a until 10, total 150', 'H2 held B1,B2,B3 for b until 11, total 750', 'refused: no 3 seats together', 'H3 held A1,A2 for d until 30, total 300'], why: 'A held seat splits row A, so the group goes to row B; no row has three together for the next; after expiry row A is free again.' },
    ],
    invalid: [{ name: 'empty group', input: [{ op: 'show', id: 'S1', rows: 1, cols: 2, premiumRows: 0 }, { op: 'group', user: 'a', show: 'S1', count: 0, at: 0 }], error: 'Group size', why: 'A group needs at least one person.' }],
  },
  'lld-13': {
    id: 'lld-13',
    index: 0,
    change: 'Weekend nights cost 20% more.',
    ops: [
      ...ops('lld-13').map((o) => (o.op === 'reserve' || o.op === 'checkout' || o.op === 'cancel' ? { ...o, does: `${o.does} Each weekend night costs 20% more; the total is the sum of the nights; a late-cancel fee is the first night's price.` } : o)),
      { op: 'weekend', fields: 'days: number[]', does: 'Marks these nights as weekend nights (none are by default). Output: "weekend nights <days joined by ", ">".' },
    ],
    refusal: refusal('lld-13', ''),
    cases: [
      { name: 'stay across a weekend', kind: 'example', input: [{ op: 'weekend', days: [5, 6] }, { op: 'room', no: '101', type: 'double' }, { op: 'reserve', guest: 'ann', type: 'double', from: 4, to: 7 }, { op: 'checkin', res: 'R1', day: 4 }, { op: 'checkout', res: 'R1' }], expected: ['weekend nights 5, 6', 'room 101', 'R1: room 101 (double) days 4–7, 3 nights, 510', 'R1 checked in', 'R1 checked out, total 510'], why: '150 + 180 + 180: the price depends on each night, and the bill uses the stored total.' },
      { name: 'late cancel of a weekend night', kind: 'failure', input: [{ op: 'weekend', days: [5] }, { op: 'room', no: '1', type: 'single' }, { op: 'reserve', guest: 'bo', type: 'single', from: 5, to: 6 }, { op: 'cancel', res: 'R1', day: 4 }], expected: ['weekend nights 5', 'room 1', 'R1: room 1 (single) days 5–6, 1 nights, 120', 'R1 cancelled, fee 120'], why: 'The one-night fee is the price of that night.' },
    ],
    invalid: [],
  },
  'lld-14': {
    id: 'lld-14',
    index: 0,
    change: 'Restaurants may reject an order after it is placed.',
    ops: [
      ...ops('lld-14'),
      { op: 'reject', fields: 'order: string', does: 'The restaurant rejects a PLACED order: it becomes REJECTED (terminal), the kitchen is freed, and the same items are placed again with the next-best restaurant, never one that rejected it. Output: "<orderId> REJECTED (<user> notified); <the new order line>", or "refused: <orderId> is <STATUS>".' },
    ],
    refusal: refusal('lld-14', ''),
    cases: [
      { name: 'rejected order moves to the next restaurant', kind: 'example', input: [{ op: 'restaurant', id: 'R1', capacity: 2, menu: { pizza: 100 } }, { op: 'restaurant', id: 'R2', capacity: 2, menu: { pizza: 120 } }, { op: 'order', user: 'u', items: { pizza: 2 } }, { op: 'reject', order: 'O1' }, { op: 'advance', order: 'O1' }, { op: 'reject', order: 'O2' }], expected: ['restaurant R1', 'restaurant R2', 'O1 → R1, total 200', 'O1 REJECTED (u notified); O2 → R2, total 240', 'refused: O1 already REJECTED', 'O2 REJECTED (u notified); refused: no restaurant can take this order'], why: 'REJECTED is terminal, and a restaurant that rejected the order is not asked again.' },
      { name: 'only a placed order can be rejected', kind: 'edge', input: [{ op: 'restaurant', id: 'R1', capacity: 1, menu: { pizza: 100 } }, { op: 'order', user: 'u', items: { pizza: 1 } }, { op: 'advance', order: 'O1' }, { op: 'reject', order: 'O1' }], expected: ['restaurant R1', 'O1 → R1, total 100', 'O1 ACCEPTED (u notified)', 'refused: O1 is ACCEPTED'], why: 'The new branch leaves only PLACED.' },
    ],
    invalid: [],
  },
  'lld-15': {
    id: 'lld-15',
    index: 1,
    change: 'Split by shares (e.g. 2:1:1).',
    ops: ops('lld-15').map((o) => (o.op === 'expense' ? { ...o, fields: o.fields.replace("'percent'", "'percent' | 'shares'"), does: `${o.does} split 'shares': shares are whole weights (>= 1); the amount is divided in proportion, leftover cents one each to the first participants.` } : o)),
    refusal: refusal('lld-15', 'a shares split without one weight per participant ("one share weight per participant").'),
    cases: [
      { name: 'split 2:1:1', kind: 'example', input: [{ op: 'user', id: 'a' }, { op: 'user', id: 'b' }, { op: 'user', id: 'c' }, { op: 'expense', paidBy: 'a', amount: 1000, split: 'shares', among: ['a', 'b', 'c'], shares: [2, 1, 1] }, { op: 'balances' }], expected: ['user a', 'user b', 'user c', 'a paid 1000: a 500, b 250, c 250', 'b owes a 250; c owes a 250'], why: 'Shares are proportional to the weights.' },
      { name: 'shares with a leftover cent', kind: 'edge', input: [{ op: 'user', id: 'a' }, { op: 'user', id: 'b' }, { op: 'expense', paidBy: 'a', amount: 100, split: 'shares', among: ['a', 'b'], shares: [1, 2] }], expected: ['user a', 'user b', 'a paid 100: a 34, b 66'], why: 'The same spread() rule as the other splits.' },
    ],
    invalid: [{ name: 'too few weights', input: [{ op: 'user', id: 'a' }, { op: 'user', id: 'b' }, { op: 'expense', paidBy: 'a', amount: 100, split: 'shares', among: ['a', 'b'], shares: [1] }], error: 'one share weight per participant', why: 'Every participant needs a weight.' }],
  },
  'lld-16': {
    id: 'lld-16',
    index: 1,
    change: 'Add a variant piece (e.g. an Archbishop: bishop + knight).',
    ops: ops('lld-16').map((o) => (o.op === 'setup' ? { ...o, fields: o.fields.replace('K Q R B N P', 'K Q R B N P A'), does: `${o.does} A / a is an archbishop: it moves as a bishop (path must be clear) or as a knight; its move letter is A.` } : o)),
    refusal: refusal('lld-16', ''),
    cases: [
      { name: 'archbishop moves as knight and bishop, not through pieces', kind: 'example', input: [{ op: 'setup', pieces: { e1: 'K', e8: 'k', c1: 'A', d2: 'P' }, turn: 'white' }, { op: 'move', from: 'c1', to: 'e3' }, { op: 'move', from: 'c1', to: 'b3' }, { op: 'move', from: 'e8', to: 'f8' }, { op: 'move', from: 'b3', to: 'd4' }], expected: ['position set, white to move', 'refused: illegal move for archbishop', 'white Ac1-b3', 'black Ke8-f8', 'white Ab3-d4'], why: 'The blocked diagonal is refused, the knight jump and a clear diagonal are allowed.' },
    ],
    invalid: [],
  },
};
