// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DATASET } from '../../content/dataset.js';
import { SqlEditor, schemaOf } from './SqlEditor.js';

describe('the SQL editor', () => {
  afterEach(() => cleanup());

  it('completes from the dataset the lesson runs on: every table, with its columns', () => {
    const schema = schemaOf(DATASET);
    expect(Object.keys(schema)).toEqual(DATASET.tables.map((t) => t.name));
    expect(schema['employees']).toEqual(['id', 'name', 'salary', 'dept_id', 'hired_on']);
  });

  it('is a labelled text box holding the query, and says how to leave it and run', () => {
    render(<SqlEditor value={'select 1'} onChange={vi.fn()} onRun={vi.fn()} dataset={DATASET} />);
    const box = screen.getByRole('textbox', { name: 'Your SQL query' });
    expect(box).toHaveTextContent('select 1');
    // The wording changed (the hint was 95ch and wrapped); the two facts it must state did not.
    const hint = screen.getByText(/Ctrl\+Enter/);
    expect(hint).toHaveTextContent(/Tab leaves the editor/);
    expect(hint).toHaveTextContent(/runs the query/);
  });
});
