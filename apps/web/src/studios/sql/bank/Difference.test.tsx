// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { compareRelations, type Relation } from '@odyssey/engine-sql';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { columnsSwapped, Difference, firstOutOfPlace } from './Difference.js';

const expected: Relation = { columns: ['id', 'name'], rows: [[1, 'a'], [2, 'b'], [3, 'c']] };
const show = (actual: Relation, ordered = false) =>
  render(<Difference actual={actual} expected={expected} comparison={compareRelations(actual, expected, ordered)} />);
const rowsOf = (group: string) => screen.getByRole('group', { name: group }).querySelectorAll('tbody tr');

describe('what differs', () => {
  afterEach(cleanup);

  it('lists the missing and the unexpected rows', () => {
    show({ columns: ['id', 'name'], rows: [[1, 'a'], [2, 'B'], [3, 'c']] });
    expect(rowsOf('Missing rows')).toHaveLength(1);
    expect(rowsOf('Missing rows')[0]).toHaveTextContent('2b');
    expect(rowsOf('Unexpected rows')[0]).toHaveTextContent('2B');
  });

  it('names both column lists when the count differs', () => {
    show({ columns: ['name'], rows: [['a']] });
    expect(document.body.textContent).toContain('Your columnsname');
    expect(document.body.textContent).toContain('Expected columnsid, name');
  });

  it('points at the first row out of place when only the order is wrong', () => {
    const actual: Relation = { columns: ['id', 'name'], rows: [[1, 'a'], [3, 'c'], [2, 'b']] };
    expect(firstOutOfPlace(actual, expected)).toBe(1);
    show(actual, true);
    expect(screen.getByText('The first row out of place is row 2.')).toBeInTheDocument();
    expect(rowsOf('Your row')[0]).toHaveTextContent('3c');
  });

  it('says when only the column order is wrong, and the verdict stays a fail', () => {
    const actual: Relation = { columns: ['name', 'id'], rows: [['a', 1], ['b', 2], ['c', 3]] };
    expect(columnsSwapped(actual, expected)).toBe(true);
    expect(compareRelations(actual, expected, false).matches).toBe(false);
    show(actual);
    expect(document.body.textContent).toContain('right values in a different order');
    expect(columnsSwapped(expected, expected)).toBe(false);
  });
});
