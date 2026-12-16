import type { LldChange } from '../../../change.js';
import { CONTRACTS_B3 } from '../contracts-b3.js';

const ops = (id: string): LldChange['ops'] => CONTRACTS_B3[id]?.ops ?? [];

/** Runnable requirement changes for the problems of batch-03 (see change.ts). */
export const CHANGES_B3: Readonly<Record<string, LldChange>> = {
  'lld-17': {
    id: 'lld-17',
    index: 1,
    change: 'Boards with portals that move you to a random square.',
    ops: [
      ...ops('lld-17').map((o) =>
        o.op === 'game'
          ? { ...o, fields: `${o.fields}, portals: number[] (optional: squares holding a portal)`, does: `${o.does} A portal square may not also start a snake or ladder.` }
          : o.op === 'roll'
            ? { ...o, fields: `${o.fields}, portalTo: number (optional: the square the random source gives if this roll lands on a portal)`, does: `${o.does} Landing on a portal moves you to portalTo: ", portal to <sq>" (a portal does not chain into another jump).` }
            : o,
      ),
    ],
    refusal: `${CONTRACTS_B3['lld-17']?.refusal ?? ''} After the change also: landing on a portal with no portalTo ("No portal value loaded"), a portalTo off the board ("off the board"), a portal on a square where a snake or ladder starts ("Two jumps start at").`,
    cases: [
      { name: 'portal moves the player to the given square', kind: 'example', input: [{ op: 'game', size: 30, snakes: { '17': 4 }, ladders: { '3': 22 }, portals: [5, 12], players: ['ana', 'bo'] }, { op: 'roll', value: 5, portalTo: 20 }, { op: 'roll', value: 3 }, { op: 'roll', value: 4 }, { op: 'roll', value: 6 }], expected: ['board 30, 2 players', 'ana rolls 5: 0→5, portal to 20', 'bo rolls 3: 0→3, ladder to 22', 'ana rolls 4: 20→24', 'bo rolls 6: 22→28'], why: 'The portal end is decided at landing by the injected source, not stored on the board.' },
      { name: 'a portal to the last square wins', kind: 'edge', input: [{ op: 'game', size: 30, snakes: {}, ladders: {}, portals: [10], players: ['ana', 'bo'] }, { op: 'roll', value: 4 }, { op: 'roll', value: 1 }, { op: 'roll', value: 6, portalTo: 30 }, { op: 'roll', value: 1 }], expected: ['board 30, 2 players', 'ana rolls 4: 0→4', 'bo rolls 1: 0→1', 'ana rolls 6: 4→10, portal to 30 and wins', 'refused: game over'], why: 'The win check runs after the jump, whatever kind of jump it was.' },
    ],
    invalid: [
      { name: 'landing on a portal with no value', input: [{ op: 'game', size: 30, snakes: {}, ladders: {}, portals: [5], players: ['a', 'b'] }, { op: 'roll', value: 5 }], error: 'No portal value loaded', why: 'The random source must say where the portal leads.' },
      { name: 'portal off the board', input: [{ op: 'game', size: 30, snakes: {}, ladders: {}, portals: [5], players: ['a', 'b'] }, { op: 'roll', value: 5, portalTo: 31 }], error: 'off the board', why: 'A portal cannot send you off the board.' },
      { name: 'portal on a snake head', input: [{ op: 'game', size: 30, snakes: { '5': 2 }, ladders: {}, portals: [5], players: ['a', 'b'] }], error: 'Two jumps start at', why: 'One square starts at most one jump.' },
    ],
  },
  'lld-18': {
    id: 'lld-18',
    index: 0,
    change: '10% discount for rentals of 7 days or more, applied to everything.',
    ops: ops('lld-18').map((o) => (o.op === 'reserve' ? { ...o, does: `${o.does} A rental of 7 days or more gets 10% off the whole quote (rounded), shown as a last part "discount -<n>".` } : o)),
    refusal: CONTRACTS_B3['lld-18']?.refusal ?? '',
    cases: [
      { name: 'one week gets 10% off everything, six days do not', kind: 'example', input: [{ op: 'car', plate: 'E1', type: 'economy' }, { op: 'car', plate: 'S1', type: 'suv' }, { op: 'reserve', customer: 'ana', type: 'economy', from: 1, to: 8, addons: ['insurance'] }, { op: 'reserve', customer: 'bo', type: 'suv', from: 1, to: 7, addons: [] }, { op: 'pickup', res: 'K1' }, { op: 'return', res: 'K1', day: 9 }], expected: ['car E1', 'car S1', 'K1 for ana: E1 (economy) days 1–8, 378 [economy 280 + insurance 140 + discount -42]', 'K2 for bo: S1 (suv) days 1–7, 420 [suv 420]', 'K1 picked up E1', 'K1 returned 1 days late, total 438'], why: 'Exactly 7 days qualifies; the discount wraps the add-ons too; the late fee is not discounted.' },
      { name: 'discount covers one-off add-ons', kind: 'edge', input: [{ op: 'car', plate: 'E1', type: 'economy' }, { op: 'reserve', customer: 'ana', type: 'economy', from: 1, to: 11, addons: ['gps', 'childseat'] }], expected: ['car E1', 'K1 for ana: E1 (economy) days 1–11, 414 [economy 400 + gps 50 + childseat 10 + discount -46]'], why: 'Applied to everything: the decorator wraps the whole chain.' },
    ],
    invalid: [],
  },
  'lld-19': {
    id: 'lld-19',
    index: 1,
    change: 'Rooms on several floors; prefer the organiser’s floor.',
    ops: ops('lld-19').map((o) =>
      o.op === 'room'
        ? { ...o, fields: `${o.fields}, floor: number (optional, whole, >= 0; default 0)` }
        : o.op === 'book'
          ? { ...o, fields: `${o.fields}, floor: number (optional: the organiser's floor)`, does: `${o.does} When floor is given, fitting rooms on that floor come first, then the smallest.` }
          : o,
    ),
    refusal: `${CONTRACTS_B3['lld-19']?.refusal ?? ''} After the change also: a floor that is not a whole number >= 0 ("Floor must be a whole number").`,
    cases: [
      { name: 'the organiser’s floor beats a smaller room', kind: 'example', input: [{ op: 'room', name: 'Aspen', capacity: 4, equipment: [], floor: 1 }, { op: 'room', name: 'Birch', capacity: 8, equipment: ['projector'], floor: 2 }, { op: 'room', name: 'Cedar', capacity: 6, equipment: [], floor: 2 }, { op: 'book', organizer: 'ana', attendees: ['bo'], start: 540, end: 600, needs: [], floor: 2 }, { op: 'book', organizer: 'raj', attendees: ['kim'], start: 540, end: 600, needs: [], floor: 2 }, { op: 'book', organizer: 'lee', attendees: [], start: 540, end: 600, needs: [], floor: 2 }, { op: 'book', organizer: 'zed', attendees: [], start: 600, end: 660, needs: [] }], expected: ['room Aspen', 'room Birch', 'room Cedar', 'M1: Cedar 09:00–10:00, 2 people', 'M2: Birch 09:00–10:00, 2 people', 'M3: Aspen 09:00–10:00, 1 people', 'M4: Aspen 10:00–11:00, 1 people'], why: 'Same floor first (smallest there), then other floors; no floor given keeps the old order.' },
      { name: 'the floor is a preference, not a filter', kind: 'edge', input: [{ op: 'room', name: 'Aspen', capacity: 4, equipment: [], floor: 1 }, { op: 'room', name: 'Cedar', capacity: 6, equipment: [], floor: 2 }, { op: 'book', organizer: 'ana', attendees: ['b', 'c', 'd', 'e'], start: 540, end: 600, needs: [], floor: 1 }], expected: ['room Aspen', 'room Cedar', 'M1: Cedar 09:00–10:00, 5 people'], why: 'Specs still filter by capacity; ranking only orders what fits.' },
    ],
    invalid: [{ name: 'negative floor', input: [{ op: 'room', name: 'Aspen', capacity: 4, equipment: [], floor: -1 }], error: 'Floor must be a whole number', why: 'Floors are counted from the ground floor.' }],
  },
  'lld-20': {
    id: 'lld-20',
    index: 0,
    change: 'Different limits for free and paid clients.',
    ops: [
      ...ops('lld-20'),
      { op: 'plan', fields: 'client: string, limit: number (>= 1)', does: 'Gives the client its own limit (a paid plan) under the configured algorithm and window; others keep the default. Must come before that client\'s first request; a new config clears plans. Output: "<client>: <limit> per <windowMs> ms".' },
    ],
    refusal: `${CONTRACTS_B3['lld-20']?.refusal ?? ''} After the change also: a plan after the client's first request ("Plan must be set before"), a plan limit below 1 ("positive whole numbers").`,
    cases: [
      { name: 'paid client gets a higher limit', kind: 'example', input: [{ op: 'config', algorithm: 'fixed', limit: 1, windowMs: 1000 }, { op: 'plan', client: 'paid', limit: 3 }, { op: 'request', client: 'paid', at: 0 }, { op: 'request', client: 'paid', at: 10 }, { op: 'request', client: 'paid', at: 20 }, { op: 'request', client: 'paid', at: 30 }, { op: 'request', client: 'free', at: 0 }, { op: 'request', client: 'free', at: 10 }], expected: ['fixed: 1 per 1000 ms', 'paid: 3 per 1000 ms', 'paid@0: allowed (remaining 2)', 'paid@10: allowed (remaining 1)', 'paid@20: allowed (remaining 0)', 'paid@30: rejected (retry in 970 ms)', 'free@0: allowed (remaining 0)', 'free@10: rejected (retry in 990 ms)'], why: 'The factory builds each limiter with the client’s plan limit.' },
      { name: 'plans apply to every algorithm and reset with config', kind: 'edge', input: [{ op: 'config', algorithm: 'sliding', limit: 1, windowMs: 1000 }, { op: 'plan', client: 'paid', limit: 2 }, { op: 'request', client: 'paid', at: 0 }, { op: 'request', client: 'paid', at: 500 }, { op: 'request', client: 'paid', at: 600 }, { op: 'config', algorithm: 'bucket', limit: 1, windowMs: 1000 }, { op: 'request', client: 'paid', at: 0 }, { op: 'request', client: 'paid', at: 0 }], expected: ['sliding: 1 per 1000 ms', 'paid: 2 per 1000 ms', 'paid@0: allowed (remaining 1)', 'paid@500: allowed (remaining 0)', 'paid@600: rejected (retry in 400 ms)', 'bucket: 1 per 1000 ms', 'paid@0: allowed (remaining 0)', 'paid@0: rejected (retry in 1000 ms)'], why: 'The plan lookup lives in the factory, so it works the same for each algorithm.' },
    ],
    invalid: [
      { name: 'plan after the first request', input: [{ op: 'config', algorithm: 'fixed', limit: 1, windowMs: 1000 }, { op: 'request', client: 'a', at: 0 }, { op: 'plan', client: 'a', limit: 5 }], error: 'Plan must be set before', why: 'The client already has a limiter built with the old limit.' },
      { name: 'zero plan limit', input: [{ op: 'config', algorithm: 'fixed', limit: 1, windowMs: 1000 }, { op: 'plan', client: 'a', limit: 0 }], error: 'positive whole numbers', why: 'A plan of zero blocks everything.' },
    ],
  },
  'lld-21': {
    id: 'lld-21',
    index: 1,
    change: 'Block payments from a list of flagged customers.',
    ops: [
      ...ops('lld-21').map((o) => (o.op === 'pay' ? { ...o, does: `${o.does} A flagged customer is refused first, before any other check: "refused: <customer> is blocked" (a replay of an earlier key still replays).` } : o)),
      { op: 'flag', fields: 'customer: string (not empty)', does: 'Adds the customer to the blocklist. Output: "<customer> flagged".' },
    ],
    refusal: `${CONTRACTS_B3['lld-21']?.refusal ?? ''} After the change also: flagging an empty name ("Name the customer to flag").`,
    cases: [
      { name: 'a flagged customer is blocked; replays and refunds still work', kind: 'example', input: [{ op: 'pay', key: 'k1', customer: 'ana', amount: 500, method: 'upi' }, { op: 'flag', customer: 'ana' }, { op: 'pay', key: 'k2', customer: 'ana', amount: 100, method: 'card' }, { op: 'pay', key: 'k1', customer: 'ana', amount: 500, method: 'upi' }, { op: 'refund', payment: 'P1', amount: 500 }, { op: 'pay', key: 'k3', customer: 'bo', amount: 100, method: 'upi' }], expected: ['P1: captured 500 via upi', 'ana flagged', 'refused: ana is blocked', 'P1: replay — captured 500 via upi', 'P1: refunded 500 (fully refunded)', 'P2: captured 100 via upi'], why: 'The blocklist is a new check in the chain; it records no attempt and blocks nobody else.' },
      { name: 'the blocklist runs before the cap', kind: 'edge', input: [{ op: 'flag', customer: 'zed' }, { op: 'pay', key: 'k1', customer: 'zed', amount: 200000, method: 'card' }], expected: ['zed flagged', 'refused: zed is blocked'], why: 'Placed first in the chain, so the reason given is the block, not the amount.' },
    ],
    invalid: [{ name: 'flag with no name', input: [{ op: 'flag', customer: '' }], error: 'Name the customer to flag', why: 'A blocklist entry names a customer.' }],
  },
  'lld-22': {
    id: 'lld-22',
    index: 1,
    change: 'Notify purchasing automatically on low stock.',
    ops: [
      ...ops('lld-22'),
      { op: 'reorder', fields: 'sku: string, qty: number (whole, >= 1)', does: 'Asks purchasing to reorder qty units whenever the product falls below its threshold: once per fall, after the low-stock alert, as " | purchasing: reorder <qty> <name>" on the line that caused it. Output: "reorder <name>: <qty> when below <threshold>".' },
    ],
    refusal: `${CONTRACTS_B3['lld-22']?.refusal ?? ''} After the change also: a reorder quantity below 1 ("positive whole number").`,
    cases: [
      { name: 'purchasing is told once per fall below the threshold', kind: 'example', input: [{ op: 'add', sku: 'S1', name: 'Soap', threshold: 5 }, { op: 'reorder', sku: 'S1', qty: 20 }, { op: 'receive', warehouse: 'North', sku: 'S1', qty: 8 }, { op: 'reserve', order: 'o1', sku: 'S1', qty: 4 }, { op: 'reserve', order: 'o2', sku: 'S1', qty: 2 }, { op: 'release', order: 'o1' }, { op: 'ship', order: 'o2' }, { op: 'receive', warehouse: 'North', sku: 'S1', qty: 1 }, { op: 'reserve', order: 'o3', sku: 'S1', qty: 3 }], expected: ['Soap (S1): alert below 5', 'reorder Soap: 20 when below 5', 'North +8 Soap (North has 8)', 'o1 reserved 4 Soap (North 4) | alert: Soap low (4 < 5) | purchasing: reorder 20 Soap', 'o2 reserved 2 Soap (North 2)', 'o1 released 4 Soap | Soap restocked (6)', 'o2 shipped 2 Soap', 'North +1 Soap (North has 7)', 'o3 reserved 3 Soap (North 3) | alert: Soap low (4 < 5) | purchasing: reorder 20 Soap'], why: 'A new listener reacts to the same notifications; staying low does not repeat the request.' },
      { name: 'only products with a reorder rule are reordered', kind: 'edge', input: [{ op: 'add', sku: 'S1', name: 'Soap', threshold: 5 }, { op: 'add', sku: 'T1', name: 'Tape', threshold: 5 }, { op: 'reorder', sku: 'S1', qty: 20 }, { op: 'receive', warehouse: 'North', sku: 'T1', qty: 2 }], expected: ['Soap (S1): alert below 5', 'Tape (T1): alert below 5', 'reorder Soap: 20 when below 5', 'North +2 Tape (North has 2) | alert: Tape low (2 < 5)'], why: 'The alert still fires for every product; reordering is per product.' },
    ],
    invalid: [{ name: 'reorder nothing', input: [{ op: 'add', sku: 'S1', name: 'Soap', threshold: 5 }, { op: 'reorder', sku: 'S1', qty: 0 }], error: 'positive whole number', why: 'A reorder of zero units is not a request.' }],
  },
  'lld-23': {
    id: 'lld-23',
    index: 0,
    change: 'Match the highest-rated driver within 3 km.',
    ops: [
      ...ops('lld-23'),
      { op: 'matching', fields: "rule: 'nearest' or 'rated'", does: 'Chooses how new requests (and driver re-matches) find a driver. rated: among free drivers of the vehicle within 3 km of the pickup, the highest average rating (unrated counts as 0), ties by nearest then id; none within 3 km means "refused: no available <vehicle>". Output: "matching: nearest" or "matching: highest rated within 3 km".' },
    ],
    refusal: `${CONTRACTS_B3['lld-23']?.refusal ?? ''} After the change also: a matching rule other than nearest or rated ("Unknown matching rule").`,
    cases: [
      { name: 'the best-rated driver within 3 km wins over the nearest', kind: 'example', input: [{ op: 'driver', id: 'd1', x: 0, y: 0, vehicle: 'car' }, { op: 'driver', id: 'd2', x: 2, y: 0, vehicle: 'car' }, { op: 'driver', id: 'd3', x: 9, y: 9, vehicle: 'car' }, { op: 'request', rider: 'r1', x: 2, y: 0, toX: 2, toY: 1, vehicle: 'car' }, { op: 'start', trip: 'T1' }, { op: 'complete', trip: 'T1' }, { op: 'rate', trip: 'T1', stars: 5 }, { op: 'request', rider: 'r2', x: 9, y: 9, toX: 9, toY: 8, vehicle: 'car' }, { op: 'start', trip: 'T2' }, { op: 'complete', trip: 'T2' }, { op: 'rate', trip: 'T2', stars: 5 }, { op: 'request', rider: 'r3', x: 0, y: 0, toX: 0, toY: 1, vehicle: 'car' }, { op: 'start', trip: 'T3' }, { op: 'complete', trip: 'T3' }, { op: 'rate', trip: 'T3', stars: 3 }, { op: 'matching', rule: 'rated' }, { op: 'request', rider: 'ana', x: 0, y: 0, toX: 1, toY: 0, vehicle: 'car' }, { op: 'request', rider: 'bo', x: 0, y: 0, toX: 1, toY: 0, vehicle: 'car' }, { op: 'request', rider: 'cy', x: 0, y: 0, toX: 1, toY: 0, vehicle: 'car' }], expected: ['d1: car at (0,0)', 'd2: car at (2,0)', 'd3: car at (9,9)', 'T1: r1 → d2 (0 km away), 1 km trip, fare 65', 'T1 started', 'T1 completed; r1 pays 65; d2 now at (2,1)', 'd2 rated 5 (average 5.0 from 1)', 'T2: r2 → d3 (0 km away), 1 km trip, fare 65', 'T2 started', 'T2 completed; r2 pays 65; d3 now at (9,8)', 'd3 rated 5 (average 5.0 from 1)', 'T3: r3 → d1 (0 km away), 1 km trip, fare 65', 'T3 started', 'T3 completed; r3 pays 65; d1 now at (0,1)', 'd1 rated 3 (average 3.0 from 1)', 'matching: highest rated within 3 km', 'T4: ana → d2 (3 km away), 1 km trip, fare 65', 'T5: bo → d1 (1 km away), 1 km trip, fare 65', 'refused: no available car'], why: 'd2 (5.0, 3 km) beats d1 (3.0, 1 km); d3 (5.0) is 17 km away, so it is never sent.' },
    ],
    invalid: [{ name: 'unknown matching rule', input: [{ op: 'matching', rule: 'best' }], error: 'Unknown matching rule', why: 'Only the two strategies exist.' }],
  },
  'lld-24': {
    id: 'lld-24',
    index: 0,
    change: 'Gold members jump the waitlist.',
    ops: ops('lld-24').map((o) =>
      o.op === 'book'
        ? { ...o, fields: `${o.fields}, tier: 'gold' or 'standard' (optional)`, does: `${o.does} A gold booking waits ahead of every standard one in its cabin (gold among themselves by time of joining); the position shown is in that order.` }
        : o,
    ),
    refusal: `${CONTRACTS_B3['lld-24']?.refusal ?? ''} After the change also: a tier other than gold or standard ("Unknown tier").`,
    cases: [
      { name: 'a gold member is promoted first', kind: 'example', input: [{ op: 'flight', id: 'F1', route: 'BLR-DEL', rows: 1, business: 0, width: 2, fare: 100 }, { op: 'book', passenger: 'ana', flight: 'F1', cabin: 'economy' }, { op: 'book', passenger: 'bo', flight: 'F1', cabin: 'economy' }, { op: 'book', passenger: 'cy', flight: 'F1', cabin: 'economy' }, { op: 'book', passenger: 'dee', flight: 'F1', cabin: 'economy', tier: 'gold' }, { op: 'manifest', flight: 'F1' }, { op: 'cancel', booking: 'B1', daysBefore: 10 }, { op: 'cancel', booking: 'B2', daysBefore: 0 }], expected: ['F1 BLR-DEL: 2 seats (0 business), economy 100, business 300', 'B1: ana on F1 seat 1A (economy, 100)', 'B2: bo on F1 seat 1B (economy, 100)', 'B3: cy waitlisted on F1 economy (position 1)', 'B4: dee waitlisted on F1 economy (position 1)', 'F1: 1A ana B1, 1B bo B2; 2 of 2 seats taken; waitlist cy B3, dee B4', 'B1 cancelled; refund 100 (100%) | B4: dee confirmed in seat 1A', 'B2 cancelled; refund 0 (0%) | B3: cy confirmed in seat 1B'], why: 'dee joined later but is gold, so she is first in the queue; the manifest still lists in joining order.' },
      { name: 'gold only jumps the queue of its own cabin', kind: 'edge', input: [{ op: 'flight', id: 'F2', route: 'BLR-BOM', rows: 2, business: 1, width: 2, fare: 100 }, { op: 'book', passenger: 'ana', flight: 'F2', seat: '1A' }, { op: 'book', passenger: 'bo', flight: 'F2', seat: '1B' }, { op: 'book', passenger: 'cy', flight: 'F2', seat: '2A' }, { op: 'book', passenger: 'dee', flight: 'F2', seat: '2B' }, { op: 'book', passenger: 'eve', flight: 'F2', cabin: 'business', tier: 'gold' }, { op: 'book', passenger: 'fay', flight: 'F2', cabin: 'economy' }, { op: 'cancel', booking: 'B3', daysBefore: 3 }], expected: ['F2 BLR-BOM: 4 seats (2 business), economy 100, business 300', 'B1: ana on F2 seat 1A (business, 300)', 'B2: bo on F2 seat 1B (business, 300)', 'B3: cy on F2 seat 2A (economy, 100)', 'B4: dee on F2 seat 2B (economy, 100)', 'B5: eve waitlisted on F2 business (position 1)', 'B6: fay waitlisted on F2 economy (position 1)', 'B3 cancelled; refund 50 (50%) | B6: fay confirmed in seat 2A'], why: 'A freed economy seat goes to the economy queue; a gold business passenger is not moved into economy.' },
    ],
    invalid: [{ name: 'unknown tier', input: [{ op: 'flight', id: 'F1', route: 'X', rows: 1, business: 0, width: 2, fare: 100 }, { op: 'book', passenger: 'ana', flight: 'F1', cabin: 'economy', tier: 'platinum' }], error: 'Unknown tier', why: 'Only gold and standard exist.' }],
  },
};
