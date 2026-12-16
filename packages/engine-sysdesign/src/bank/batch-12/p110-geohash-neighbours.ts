import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';
const DIRS = [['n', 1, 0], ['ne', 1, 1], ['e', 0, 1], ['se', -1, 1], ['s', -1, 0], ['sw', -1, -1], ['w', 0, -1], ['nw', 1, -1]] as const;

export type Neighbours = Readonly<Record<(typeof DIRS)[number][0], string | null>>;

export function solve(input: { readonly hash: string }, rec: Recorder): Neighbours {
  const h = input.hash;
  if (h.length === 0 || [...h].some((ch) => !BASE32.includes(ch))) throw new Error('Not a geohash');
  const bits = [...h].flatMap((ch) => { const v = BASE32.indexOf(ch); return [4, 3, 2, 1, 0].map((b) => (v >> b) & 1); });
  let lon = 0;
  let lat = 0;
  bits.forEach((b, i) => { if (i % 2 === 0) lon = lon * 2 + b; else lat = lat * 2 + b; });
  const lonBits = Math.ceil(bits.length / 2);
  const latBits = Math.floor(bits.length / 2);
  rec.step(`${h}: column ${String(lon)} of ${String(2 ** lonBits)}, row ${String(lat)} of ${String(2 ** latBits)}`, { lon, lat });
  const encode = (x: number, y: number): string => {
    const out: number[] = [];
    for (let i = 0; i < bits.length; i++) {
      const fromLon = i % 2 === 0;
      const pos = fromLon ? lonBits - 1 - i / 2 : latBits - 1 - (i - 1) / 2;
      out.push(((fromLon ? x : y) >> pos) & 1);
    }
    let s = '';
    for (let i = 0; i < out.length; i += 5) s += BASE32[out.slice(i, i + 5).reduce((a, b) => a * 2 + b, 0)] ?? '';
    return s;
  };
  const result: Record<string, string | null> = {};
  for (const [name, dy, dx] of DIRS) {
    const y = lat + dy;
    const x = (lon + dx + 2 ** lonBits) % 2 ** lonBits;
    result[name] = y < 0 || y >= 2 ** latBits ? null : encode(x, y);
    rec.step(`${name}: ${String(result[name])}`, { name });
  }
  return result as Neighbours;
}

export const p110: BankProblem<{ readonly hash: string }, Neighbours> = {
  id: 'sd-110',
  source: { number: 110, title: 'Find Adjacent Geohash Cells', section: 'Distributed Data Structures', topics: ['Geohash', 'Spatial Indexing', 'Bit Manipulation', 'Grids'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(110, 'Find Adjacent Geohash Cells', 'Distributed Data Structures'),
  statement:
    'A geohash interleaves longitude and latitude bits (longitude first) and writes them five at a time in base32 "0123456789bcdefghjkmnpqrstuvwxyz". Return the eight neighbouring cells of the same precision (n, ne, e, se, s, sw, w, nw). Longitude wraps around the antimeridian; beyond the poles there is no neighbour (null).',
  scenario: 'A ride app finds drivers near a rider by geohash prefix. A rider standing on a cell edge would miss the driver just across it, so the app also searches the eight neighbours.',
  requirements: ['Same precision as the input.', 'Wrap east–west; stop at the poles.', 'Invalid characters refused.'],
  constraints: ['Any precision.'],
  input: '{ hash }',
  output: '{ n, ne, e, se, s, sw, w, nw } — geohash or null',
  concepts: ['geohash encoding', 'bit interleaving', 'grid neighbours', 'edge effects in prefix search'],
  prerequisites: ['Problem 105 (encode a geohash)'],
  intuition: 'Un-interleave the bits to get a column and a row number in a grid. Neighbours are just column ± 1 and row ± 1; interleave them back.',
  algorithm: ['Decode to (column, row).', 'Add the offset; wrap columns, drop rows off the grid.', 'Re-interleave and encode.'],
  pseudocode: ['bits = base32 → bits; lon = even bits; lat = odd bits', 'for each (dy, dx): x = (lon + dx) mod 2^lonBits; y = lat + dy', 'encode(x, y) or null'],
  solve,
  code: [
    { src: 'bits.forEach((b, i) => { if (i % 2 === 0) lon = lon * 2 + b; else lat = lat * 2 + b; });', what: 'Un-interleaves the bits.', why: 'Neighbours are easy in (column, row) form.', how: 'Even bits are longitude.' },
    { src: 'const lonBits = Math.ceil(bits.length / 2);', what: 'Longitude gets the extra bit.', why: 'With an odd bit count, longitude (first) has one more.', how: 'Ceiling of half.' },
    { src: 'const x = (lon + dx + 2 ** lonBits) % 2 ** lonBits;', what: 'Wraps longitude.', why: 'East of 180° is −180°.', how: 'Modulo the column count.' },
    { src: 'result[name] = y < 0 || y >= 2 ** latBits ? null : encode(x, y);', what: 'Stops at the poles.', why: 'There is nothing north of the north pole.', how: 'Null outside the rows.', alternative: 'Some libraries decode to the centre point, shift by one cell size, and re-encode.' },
  ],
  sample: { hash: 'u4pru' },
  cases: [
    { name: 'a cell in Denmark', kind: 'example', input: { hash: 'u4pru' }, expected: { n: 'u4r2h', ne: 'u4r2j', e: 'u4prv', se: 'u4prt', s: 'u4prs', sw: 'u4pre', w: 'u4prg', nw: 'u4r25' }, why: 'North crosses into a different 3-character prefix.' },
    { name: 'south-west corner of the world', kind: 'edge', input: { hash: '0' }, expected: { n: '2', ne: '3', e: '1', se: null, s: null, sw: null, w: 'p', nw: 'r' }, why: 'West wraps to the far east; south is off the map.' },
    { name: 'neighbours with no common prefix', kind: 'failure', input: { hash: 'ezzz' }, expected: { n: 'gbpb', ne: 'u000', e: 'spbp', se: 'spbn', s: 'ezzy', sw: 'ezzw', w: 'ezzx', nw: 'gbp8' }, why: 'Searching only prefix "ezz" misses places a few metres east in "spbp".' },
  ],
  invalid: [{ name: 'letter a', input: { hash: 'u4a' }, error: 'Not a geohash', why: 'a is not in the alphabet.' }],
  failureScenarios: ['Prefix-only search misses points across cell edges (the failure case).', 'Cells near the poles are very thin.'],
  alternatives: [
    { name: 'S2 / H3 cells', tradeoff: 'More uniform cells and neighbour functions; more complex.' },
    { name: 'R-tree index', tradeoff: 'Exact range queries; harder to shard by key.' },
  ],
  complexity: { time: 'O(precision)', space: 'O(precision)', note: '' },
  mistakes: ['Starting the interleave with latitude.', 'Not wrapping longitude.', 'Assuming neighbours share a prefix.'],
  hints: ['Which bits are longitude?', 'What are the column and row?', 'What is east of the last column?'],
  practice: ['Return the 8 neighbours at precision 6 for a point you know.', 'Use neighbours to build a radius query.'],
  assessment: [
    { competency: 'predictive', prompt: 'Is the west neighbour of "0" null?', options: ['no — it wraps to "p"', 'yes'], answer: 0, why: 'Longitude wraps.' },
    { competency: 'conceptual', prompt: 'Why search neighbouring cells, not just the cell of the query point?', answer: 'A nearby point can lie across a cell boundary with a completely different prefix.', why: 'Edge effects.' },
  ],
};
