import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface GeohashInput {
  readonly lat: number;
  readonly lon: number;
  /** Number of base-32 characters (each carries 5 bits). */
  readonly precision: number;
}

const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';

export function solve(input: GeohashInput, rec: Recorder): string {
  const { lat, lon, precision } = input;
  if (!(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) throw new Error('Latitude must be in [-90, 90] and longitude in [-180, 180]');
  if (!Number.isInteger(precision) || precision < 1 || precision > 12) throw new Error('precision must be 1 … 12');
  const latR = [-90, 90];
  const lonR = [-180, 180];
  let hash = '';
  let bits = 0;
  let count = 0;
  let evenBit = true;
  while (hash.length < precision) {
    const range = evenBit ? lonR : latR;
    const v = evenBit ? lon : lat;
    const mid = ((range[0] ?? 0) + (range[1] ?? 0)) / 2;
    if (v >= mid) {
      bits = bits * 2 + 1;
      range[0] = mid;
    } else {
      bits = bits * 2;
      range[1] = mid;
    }
    evenBit = !evenBit;
    if (++count === 5) {
      hash += BASE32[bits] ?? '';
      rec.step(`5 bits ${bits.toString(2).padStart(5, '0')} → '${BASE32[bits] ?? ''}'; cell now lat [${String(latR[0])}, ${String(latR[1])}], lon [${String(lonR[0])}, ${String(lonR[1])}]`, { hash });
      bits = 0;
      count = 0;
    }
  }
  return hash;
}

export const p105: BankProblem<GeohashInput, string> = {
  id: 'sd-105',
  source: { number: 105, title: 'Encode a Geohash', section: 'Distributed Data Structures', topics: ['Geohash', 'Spatial Indexing', 'Binary Search', 'Encoding'], difficulty: 'Medium', access: 'free' },
  credit: credit(105, 'Encode a Geohash', 'Distributed Data Structures'),
  statement:
    'Encode a latitude/longitude as a geohash of `precision` characters. Alternately bisect the longitude range [-180, 180] and the latitude range [-90, 90], starting with longitude: write 1 and keep the upper half if the value is ≥ the midpoint, else 0 and keep the lower half. ' +
    'Every 5 bits become one character of the alphabet 0123456789bcdefghjkmnpqrstuvwxyz.',
  scenario: 'A ride-hailing service stores drivers by geohash prefix so “drivers near me” becomes a prefix lookup in an ordinary key-value store.',
  requirements: ['Longitude bit first.', 'Ties (value = midpoint) go to the upper half.', 'Validate coordinates and precision 1–12.'],
  constraints: ['No neighbour search here (see problem 110).'],
  input: '{ lat, lon, precision }',
  output: 'string — the geohash',
  concepts: ['interleaved bisection (binary search on two axes)', 'Z-order curve', 'prefix = containing cell', 'precision vs cell size'],
  prerequisites: ['Binary search', 'Base conversion'],
  intuition: 'Each bit halves the cell. Interleaving longitude and latitude bits means a longer shared prefix is a smaller shared cell.',
  algorithm: ['Alternate axes, starting with longitude.', 'Compare with the midpoint, emit a bit, shrink the range.', 'Group bits in fives into characters.'],
  pseudocode: ['while len(hash) < p:', '  axis = lon if even else lat', '  bit = v >= mid(axis); shrink(axis, bit)', '  every 5 bits: hash += BASE32[bits]'],
  solve,
  code: [
    { src: 'const range = evenBit ? lonR : latR;', what: 'Chooses the axis for this bit.', why: 'Interleaving keeps cells roughly square.', how: 'Even positions are longitude.' },
    { src: 'if (v >= mid) {', what: 'One step of bisection.', why: 'Each bit halves the uncertainty on one axis — a binary search.', how: 'Upper half on ties.' },
    { src: 'range[0] = mid;', what: 'Keeps the upper half.', why: 'The value lies at or above the midpoint.', how: 'Raises the lower bound.' },
    { src: "hash += BASE32[bits] ?? '';", what: 'Emits a character.', why: 'Five bits per character keeps hashes short and URL-safe.', how: 'Alphabet without a, i, l, o.', alternative: 'S2 cells and H3 hexagons give more uniform cell sizes than geohash rectangles.' },
  ],
  sample: { lat: 57.64911, lon: 10.40744, precision: 11 },
  cases: [
    { name: 'a point in Denmark', kind: 'example', input: { lat: 57.64911, lon: 10.40744, precision: 11 }, expected: 'u4pruydqqvj', why: 'The commonly used worked example.' },
    { name: 'the origin', kind: 'edge', input: { lat: 0, lon: 0, precision: 3 }, expected: 's00', why: 'Ties go up: first bits 1, 1, then lower halves.' },
    { name: 'neighbours across a cell boundary', kind: 'failure', input: { lat: 0, lon: -0.000001, precision: 3 }, expected: 'ebp', why: 'A point a fraction of a metre west of (0, 0) shares no prefix with "s00": prefix search alone misses nearby points — query the neighbouring cells too.' },
  ],
  invalid: [{ name: 'latitude out of range', input: { lat: 91, lon: 0, precision: 5 }, error: 'Latitude must be', why: 'Not on Earth.' }],
  failureScenarios: ['Nearby points on either side of a cell edge have different prefixes (the failure case).', 'Cells shrink in width towards the poles, so “precision 6” covers different areas.'],
  alternatives: [
    { name: 'Quadtree (problem 107)', tradeoff: 'Adapts to density; needs a tree, not a string key.' },
    { name: 'H3 / S2', tradeoff: 'Better geometry; more complex libraries.' },
  ],
  complexity: { time: 'O(precision)', space: 'O(precision)', note: '5 bits per character.' },
  mistakes: ['Starting with latitude.', 'Using the standard base-32 alphabet with a, i, l, o.', 'Assuming close points share a prefix.'],
  hints: ['Which axis comes first?', 'Is the value in the upper or lower half?', 'How many bits make a character?'],
  practice: ['Encode (0, 0) to precision 1 and explain each of the 5 bits.', 'Decode "s00" back to its bounding box.'],
  assessment: [
    { competency: 'predictive', prompt: 'First bit for longitude -10?', options: ['0', '1'], answer: 0, why: '-10 < 0, the midpoint.' },
    { competency: 'conceptual', prompt: 'Why is a geohash prefix search not enough for "nearby"?', answer: 'Points just across a cell boundary have different prefixes, so the neighbouring cells must also be searched.', why: 'Edge effects.' },
  ],
};
