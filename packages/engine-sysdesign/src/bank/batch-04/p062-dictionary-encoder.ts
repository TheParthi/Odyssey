import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface DictInput {
  readonly values: ReadonlyArray<string>;
}

export interface DictOutput {
  /** Distinct values in first-seen order; a value's code is its index here. */
  readonly dictionary: ReadonlyArray<string>;
  readonly codes: ReadonlyArray<number>;
  /** Bytes per code: 1 up to 256 distinct values, 2 up to 65,536, else 4. */
  readonly codeWidth: 1 | 2 | 4;
  readonly rawBytes: number;
  readonly encodedBytes: number;
}

const utf8Length = (s: string): number => new TextEncoder().encode(s).length;

export function solve(input: DictInput, rec: Recorder): DictOutput {
  const index = new Map<string, number>();
  const dictionary: string[] = [];
  const codes = input.values.map((v) => {
    let code = index.get(v);
    if (code === undefined) {
      code = dictionary.length;
      index.set(v, code);
      dictionary.push(v);
      rec.step(`New value "${v}" gets code ${String(code)}`, { dictionary: [...dictionary] });
    }
    return code;
  });
  const codeWidth: 1 | 2 | 4 = dictionary.length <= 256 ? 1 : dictionary.length <= 65536 ? 2 : 4;
  const rawBytes = input.values.reduce((s, v) => s + utf8Length(v), 0);
  const encodedBytes = dictionary.reduce((s, v) => s + utf8Length(v), 0) + codes.length * codeWidth;
  rec.step(`${String(dictionary.length)} distinct → ${String(codeWidth)}-byte codes; raw ${String(rawBytes)} B vs dictionary + codes ${String(encodedBytes)} B`, { codeWidth, rawBytes, encodedBytes });
  return { dictionary, codes, codeWidth, rawBytes, encodedBytes };
}

export const p062: BankProblem<DictInput, DictOutput> = {
  id: 'sd-062',
  source: { number: 62, title: 'Design a Dictionary Encoder', section: 'Databases', topics: ['Data Compression', 'Dictionary Encoding', 'Hash Map', 'Design'], difficulty: 'Medium', access: 'free' },
  credit: credit(62, 'Design a Dictionary Encoder', 'Databases'),
  statement:
    'Dictionary-encode a column of strings: give each distinct value an integer code in order of first appearance, and replace every value with its code. Choose the narrowest code width (1, 2 or 4 bytes) that fits the number of distinct values. ' +
    'Report the dictionary, codes, width, the raw size (UTF-8 bytes of all values) and the encoded size (dictionary bytes + codes × width), ignoring length prefixes.',
  scenario: 'An events table stores a "browser" string on a billion rows, but there are only 40 browsers. Storing a one-byte code per row instead of the string cuts the column by an order of magnitude.',
  requirements: ['Codes in first-seen order, starting at 0.', 'Exact string equality (case-sensitive).', 'Sizes in UTF-8 bytes.'],
  constraints: ['Length prefixes and alignment are ignored to keep the arithmetic checkable.'],
  input: '{ values: string[] }',
  output: '{ dictionary, codes, codeWidth, rawBytes, encodedBytes }',
  concepts: ['dictionary encoding', 'cardinality', 'columnar compression', 'code width'],
  prerequisites: ['Hash maps', 'Problem 58 (RLE)'],
  intuition: 'Write each distinct string once in a dictionary; everywhere else write a small number that points to it.',
  algorithm: ['Walk values; assign the next code to each unseen value.', 'Pick the code width from the dictionary size.', 'Compute both sizes.'],
  pseudocode: ['for v in values: if v not in idx: idx[v] = len(dict); dict.append(v); codes.append(idx[v])', 'width = 1 if len(dict) <= 256 else 2 if <= 65536 else 4'],
  solve,
  code: [
    { src: 'const utf8Length = (s: string): number => new TextEncoder().encode(s).length;', what: 'Byte length of a string.', why: 'Storage is measured in bytes; "é" is two bytes, not one character.', how: 'Encodes to UTF-8 and counts.' },
    { src: 'code = dictionary.length;', what: 'Assigns the next code.', why: 'Dense codes from 0 keep them as small as possible.', how: 'The dictionary’s current size is the next free index.' },
    { src: "const codeWidth: 1 | 2 | 4 = dictionary.length <= 256 ? 1 : dictionary.length <= 65536 ? 2 : 4;", what: 'Chooses the narrowest code.', why: 'The win comes from codes being much smaller than values.', how: '256 codes fit in a byte (0–255), 65,536 in two.', alternative: 'Bit-packing (e.g. 6 bits for 40 values) saves more; costs CPU to unpack.' },
    { src: 'const encodedBytes = dictionary.reduce((s, v) => s + utf8Length(v), 0) + codes.length * codeWidth;', what: 'Encoded size.', why: 'Shows when encoding pays off and when it does not.', how: 'Dictionary once, plus one code per row.' },
  ],
  sample: { values: ['chrome', 'safari', 'chrome', 'chrome', 'firefox', 'safari'] },
  cases: [
    { name: 'low cardinality wins', kind: 'example', input: { values: ['chrome', 'safari', 'chrome', 'chrome', 'firefox', 'safari'] }, expected: { dictionary: ['chrome', 'safari', 'firefox'], codes: [0, 1, 0, 0, 2, 1], codeWidth: 1, rawBytes: 6 + 6 + 6 + 6 + 7 + 6, encodedBytes: 6 + 6 + 7 + 6 }, why: '37 bytes → 25.' },
    { name: 'multi-byte characters', kind: 'edge', input: { values: ['é', 'é'] }, expected: { dictionary: ['é'], codes: [0, 0], codeWidth: 1, rawBytes: 4, encodedBytes: 4 }, why: 'é is 2 bytes in UTF-8.' },
    { name: 'all distinct: no gain', kind: 'failure', input: { values: ['id-1', 'id-2', 'id-3'] }, expected: { dictionary: ['id-1', 'id-2', 'id-3'], codes: [0, 1, 2], codeWidth: 1, rawBytes: 12, encodedBytes: 15 }, why: 'Unique values (ids) get bigger when dictionary-encoded.' },
  ],
  invalid: [],
  failureScenarios: ['High-cardinality columns (ids, timestamps) grow under dictionary encoding; engines fall back to plain encoding per block.', 'A dictionary that outgrows memory forces a fallback mid-file.'],
  alternatives: [
    { name: 'Plain encoding', tradeoff: 'Best for unique values; no lookup.' },
    { name: 'Dictionary + RLE on codes', tradeoff: 'Sorted low-cardinality columns shrink to almost nothing (Parquet does this).' },
  ],
  complexity: { time: 'O(n)', space: 'O(distinct)', note: '' },
  mistakes: ['Counting characters instead of bytes.', 'Using 4-byte codes for 40 values.', 'Encoding unique columns.'],
  hints: ['How many distinct values are there?', 'How many bits does a code need?', 'What is stored once and what per row?'],
  practice: ['At what number of distinct 8-byte values do 1-byte codes stop paying off for 1,000 rows?', 'Apply RLE to the codes of a sorted column.'],
  assessment: [
    { competency: 'predictive', prompt: '300 distinct values. Code width?', options: ['1', '2', '4'], answer: 1, why: 'More than 256.' },
    { competency: 'conceptual', prompt: 'When does dictionary encoding make data larger?', answer: 'When most values are distinct: the dictionary repeats the data and codes are added on top.', why: 'Cardinality.' },
  ],
};
