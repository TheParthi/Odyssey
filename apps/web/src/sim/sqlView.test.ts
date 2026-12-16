import { describe, expect, it } from 'vitest';
import { changeView, selectItems, walkView } from './sqlView.js';

const says = (v: { frames: ReadonlyArray<{ caption: { what: string; why: string } }> }) => v.frames.map((f) => f.caption.what);

describe('the select list', () => {
  it('is split at its own commas, without the names', () => {
    expect(selectItems("select distinct id, coalesce(a, 0) as total, 'x, y' as t from s")).toEqual(['id', 'coalesce(a, 0)', "'x, y'"]);
  });
});

describe('a query told row by row', () => {
  const sql = 'select name, pay * 2 as twice\nfrom staff s\nwhere s.pay > 10';
  const trace = {
    ok: true,
    tables: [{ name: 'staff', alias: 's', columns: ['name', 'pay'], rows: [['Asha', 20], ['Ben', 5], ['Cy', null]] }],
    stages: [
      { kind: 'where', predicate: 's.pay > 10', rows: [{ id: [1], verdict: true }, { id: [2], verdict: false }, { id: [3], verdict: null }] },
      { kind: 'select', labels: ['name', 'twice'], rows: [{ from: [1], values: ['Asha', 40] }] },
      { kind: 'result', input: null, columns: ['name', 'twice'], rows: [['Asha', 40]] },
    ],
  };
  const view = walkView(sql, [{ role: 'answer', name: 'answer', kind: 'trace', from: 1, to: 3, text: sql, trace, unfinished: false }] as never, []);

  it('asks each row, with the row’s own value, and says what NULL does', () => {
    const asked = view.frames.filter((f) => f.word === 'Filtering').map((f) => [f.caption.what, f.caption.why]);
    expect(asked[0]).toEqual(['Row 1: yes, it stays.', 'A row stays only when pay is more than 10. Here pay is 20.']);
    expect(asked[1]![0]).toBe('Row 2: no, it leaves.');
    expect(asked[2]![0]).toBe('Row 3: nobody can say, so it leaves.');
  });
  it('works a new column out in front of the reader, and ends with the answer', () => {
    const f = view.frames.find((x) => x.word === 'Working out');
    expect(f?.caption).toMatchObject({ what: 'Row 1: twice is 40.', why: 'twice is pay times 2.' });
    expect(says(view).at(-1)).toBe('This is the answer: 1 row.');
  });
});

it('a change is told one row at a time', () => {
  const columns = ['id', 'sex'];
  const v = changeView('update staff set sex = …', 'staff', { columns, rows: [[1, 'm'], [2, 'f'], [3, 'm']] }, { columns, rows: [[1, 'f'], [2, 'f']] });
  expect(says(v)).toEqual(['staff before the change: 3 rows.', 'The row with id 3 has to go.', 'id 1: sex was m and becomes f.', '1 row changed, 1 row removed.', 'staff now has 2 rows.']);
});
