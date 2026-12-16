import type { Note } from './factory.js';

/** Note builders for lines that recur across patterns with different numbers in them. */

export function rowsN(count: string, why: string): Note {
  return {
    what: `Loops over the rows: r goes from 0 up to ${count} − 1, one pass per printed row.`,
    why,
    how: `A counting for-loop; r is the row index and the body builds exactly one row.`,
    choice: 'Counting r from 0 keeps every formula in terms of "how far down" the row is; 1-based works if every formula shifts.',
    when: 'Any output whose rows follow a rule based on the row number.',
  };
}

export function widthBox(count: string, why: string): Note {
  return {
    what: `Walks every cell of the row's bounding box: c goes from 0 to ${count} − 1.`,
    why,
    how: 'A nested counting loop; each pass decides one cell and pushes it.',
    choice: 'Only visiting cells that are part of the shape is faster, but needs the run lengths worked out first (the optimal approach).',
    when: 'Drawing any shape on a grid when a per-cell rule is easier to state than per-row counts.',
  };
}

export function tokenRule(what: string, why: string, how: string): Note {
  return {
    what,
    why,
    how,
    choice: 'A per-cell test is the easiest rule to get right; its cost is testing cells that end up blank.',
    when: 'Rasterising shapes: deciding pixel by pixel whether a point lies inside.',
  };
}

export function repeatRun(what: string, why: string, how: string): Note {
  return {
    what,
    why,
    how,
    choice: 'String repeat (or Array fill) builds the run in one call instead of a loop that tests every cell.',
    when: 'Padding and alignment in text output: tables, receipts, centred headings.',
  };
}

export function pushJoined(what: string, why: string): Note {
  return {
    what,
    why,
    how: 'The row string is appended to rows; nothing after the last visible token is added.',
    choice: 'Building the row from its runs means there are never trailing blanks to trim.',
    when: 'Assembling a line from computed pieces.',
  };
}
