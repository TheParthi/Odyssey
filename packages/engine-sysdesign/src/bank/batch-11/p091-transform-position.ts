import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type EditOp =
  | { readonly type: 'insert'; readonly pos: number; readonly text: string }
  | { readonly type: 'delete'; readonly pos: number; readonly len: number };

export interface TransformInput {
  readonly text: string;
  readonly cursor: number;
  /** Where the cursor goes when text is inserted exactly at it: stay left of it, or move right past it. */
  readonly bias: 'left' | 'right';
  readonly ops: ReadonlyArray<EditOp>;
}

export interface TransformOutput { readonly text: string; readonly cursor: number }

export function solve(input: TransformInput, rec: Recorder): TransformOutput {
  let text = input.text;
  let cursor = input.cursor;
  if (cursor < 0 || cursor > text.length) throw new Error('Cursor is outside the document');
  for (const op of input.ops) {
    const end = op.type === 'delete' ? op.pos + op.len : op.pos;
    if (op.pos < 0 || end > text.length || (op.type === 'delete' && op.len < 0)) throw new Error(`Operation at ${String(op.pos)} is outside the document`);
    if (op.type === 'insert') {
      if (op.pos < cursor || (op.pos === cursor && input.bias === 'right')) cursor += op.text.length;
      text = text.slice(0, op.pos) + op.text + text.slice(op.pos);
    } else {
      if (cursor >= end) cursor -= op.len;
      else if (cursor > op.pos) cursor = op.pos;
      text = text.slice(0, op.pos) + text.slice(end);
    }
    rec.step(`${op.type} at ${String(op.pos)} → "${text}", cursor ${String(cursor)}`, { text, cursor });
  }
  return { text, cursor };
}

export const p091: BankProblem<TransformInput, TransformOutput> = {
  id: 'sd-091',
  source: { number: 91, title: 'Transform an Edit Position', section: 'Distributed System Concepts', topics: ['Operational Transformation', 'Collaborative Editing', 'Distributed Systems'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(91, 'Transform an Edit Position', 'Distributed System Concepts'),
  statement:
    'In a shared document, a user’s cursor sits at an index. Other users’ operations arrive in order: insert(pos, text) or delete(pos, len). Transform the cursor through each: an insert before the cursor shifts it right by the text length; an insert exactly at the cursor shifts it only if bias is "right"; a delete entirely before the cursor shifts it left by len; a delete covering the cursor moves it to the delete position. ' +
    'Apply the operations to the text as well and return both. Positions outside the current document are refused.',
  scenario: 'Two people edit the same paragraph. When your colleague deletes the sentence before your cursor, your cursor must stay on the word you were typing, not jump into the middle of something else.',
  requirements: ['Transform rules as stated.', 'Text and cursor stay consistent.', 'Out-of-range edits refused.'],
  constraints: ['Single cursor; operations already in a total order.'],
  input: '{ text, cursor, bias, ops }',
  output: '{ text, cursor }',
  concepts: ['operational transformation', 'position mapping', 'tie-breaking for concurrent inserts', 'convergence'],
  prerequisites: ['Problem 87'],
  intuition: 'A position is an address that becomes stale when text before it changes. Inserts before you push you right, deletes before you pull you left, and a delete that swallows you drops you at its edge.',
  algorithm: ['For each op: adjust the cursor by the rules.', 'Apply the op to the text.'],
  pseudocode: ['insert: if pos < c or (pos == c and right): c += len(text)', 'delete: if c >= pos+len: c -= len elif c > pos: c = pos'],
  solve,
  code: [
    { src: "if (op.pos < cursor || (op.pos === cursor && input.bias === 'right')) cursor += op.text.length;", what: 'Insert transform.', why: 'Text before the cursor moves it; a tie needs a fixed rule so all clients agree.', how: 'Bias decides ties.' },
    { src: 'if (cursor >= end) cursor -= op.len;', what: 'Delete entirely before.', why: 'The cursor’s text moved left by len characters.', how: 'Shift left.' },
    { src: 'else if (cursor > op.pos) cursor = op.pos;', what: 'Delete covering the cursor.', why: 'The characters around it no longer exist.', how: 'Collapse to the delete start.' },
    { src: 'text = text.slice(0, op.pos) + text.slice(end);', what: 'Applies the delete.', why: 'Keeps text and cursor in step for the next op.', how: 'Cut the range.', alternative: 'CRDTs (e.g. RGA, Yjs) give characters permanent ids so positions never need transforming.' },
  ],
  sample: { text: 'hello world', cursor: 6, bias: 'left', ops: [{ type: 'insert', pos: 0, text: 'Oh, ' }, { type: 'delete', pos: 4, len: 6 }, { type: 'insert', pos: 4, text: 'big ' }] },
  cases: [
    { name: 'insert, delete, insert at cursor', kind: 'example', input: { text: 'hello world', cursor: 6, bias: 'left', ops: [{ type: 'insert', pos: 0, text: 'Oh, ' }, { type: 'delete', pos: 4, len: 6 }, { type: 'insert', pos: 4, text: 'big ' }] }, expected: { text: 'Oh, big world', cursor: 4 }, why: 'The cursor stays before "big" because of left bias.' },
    { name: 'right bias', kind: 'example', input: { text: 'ab', cursor: 1, bias: 'right', ops: [{ type: 'insert', pos: 1, text: 'X' }] }, expected: { text: 'aXb', cursor: 2 }, why: 'Moves past the inserted text.' },
    { name: 'no operations', kind: 'edge', input: { text: 'abc', cursor: 3, bias: 'left', ops: [] }, expected: { text: 'abc', cursor: 3 }, why: 'Nothing changes.' },
    { name: 'cursor inside a deleted range', kind: 'failure', input: { text: 'abcdef', cursor: 3, bias: 'left', ops: [{ type: 'delete', pos: 1, len: 4 }] }, expected: { text: 'af', cursor: 1 }, why: 'Naively subtracting len would give −1; the cursor must collapse to the deletion point.' },
  ],
  invalid: [{ name: 'delete past the end', input: { text: 'abc', cursor: 0, bias: 'left', ops: [{ type: 'delete', pos: 2, len: 5 }] }, error: 'outside the document', why: 'Positions must exist.' }],
  failureScenarios: ['A cursor inside deleted text must collapse, not go negative (the failure case).', 'Clients using different tie rules diverge.'],
  alternatives: [
    { name: 'CRDT sequence', tradeoff: 'No central ordering; larger metadata.' },
    { name: 'Locking paragraphs', tradeoff: 'Simple; users block each other.' },
  ],
  complexity: { time: 'O(ops × text) with string copies', space: 'O(text)', note: 'The cursor transform alone is O(1) per op.' },
  mistakes: ['Shifting on inserts after the cursor.', 'Going negative inside deletes.', 'Inconsistent tie rules.'],
  hints: ['Is the edit before, at, or after the cursor?', 'Does a delete swallow the cursor?', 'What does bias decide?'],
  practice: ['Transform a selection (two positions).', 'Transform one insert against another with site-id tie-breaking.'],
  assessment: [
    { competency: 'predictive', prompt: 'Cursor 5; delete(2, 2). New cursor?', options: ['3', '2', '5'], answer: 0, why: 'Delete ends at 4 ≤ 5: shift by 2.' },
    { competency: 'conceptual', prompt: 'Why does an insert exactly at the cursor need a bias rule?', answer: 'Both outcomes are valid, and every client must pick the same one or their views diverge.', why: 'Convergence.' },
  ],
};
