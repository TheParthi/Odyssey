import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select to_char(d.day, 'FMDay, FMMonth FMDD, YYYY') as day
from days d
order by d.day;`;

export const weekdayMonthDateLabels: SqlProblemDef = {
  id: 'weekday-month-date-labels',
  title: 'Dates written out with weekday and month names',
  catalogueIds: ['lc1853'],
  interpreted: false,
  area: 10,
  concepts: [
    'to_char turns a date into text with a pattern',
    'the FM prefix removes the padding of Day, Month and DD',
    'full weekday and month names, day number without a leading zero',
    'MySQL DATE_FORMAT does not exist in PostgreSQL',
  ],
  tables: [
    {
      name: 'days',
      meaning: 'Dates a community theatre has booked for performances, one row per date.',
      columns: [{ name: 'day', type: 'date', primaryKey: true, meaning: 'A calendar date on which a performance is booked.' }],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Four booked dates with short and long weekday and month names, two of them in the first nine days of a month, so padding and leading zeros both show if they are left in.',
      rows: {
        days: [['2023-05-06'], ['2023-11-23'], ['2024-01-03'], ['2024-09-18']],
      },
    },
    {
      id: 'calendar-corners',
      name: 'Leap day, year starts and ends',
      why: 'A leap day, the first and last day of a year and the first of a month test that the day number is never padded and the year keeps four digits, including the year 2000.',
      rows: {
        days: [['2024-02-29'], ['2000-01-01'], ['2022-12-31'], ['2025-07-01']],
      },
    },
    {
      id: 'no-bookings',
      name: 'No bookings',
      why: 'With no booked dates there is nothing to format, so the answer has no rows at all.',
      rows: { days: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['day'],
      rows: [['Saturday, May 6, 2023'], ['Thursday, November 23, 2023'], ['Wednesday, January 3, 2024'], ['Wednesday, September 18, 2024']],
    },
    'calendar-corners': {
      columns: ['day'],
      rows: [['Saturday, January 1, 2000'], ['Saturday, December 31, 2022'], ['Thursday, February 29, 2024'], ['Tuesday, July 1, 2025']],
    },
    'no-bookings': {
      columns: ['day'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Turns each date into text such as "Saturday, May 6, 2023" and names the column day.',
      why: 'The question wants the weekday name, a comma, the month name, the day number, a comma and the four-digit year.',
      how: 'For 2023-05-06 the pattern gives Saturday for FMDay, May for FMMonth, 6 for FMDD and 2023 for YYYY.',
      alternatives: "trim(to_char(d.day, 'Day')) || ', ' || trim(to_char(d.day, 'Month')) || ' ' || extract(day from d.day) || ', ' || extract(year from d.day) builds the same text by hand.",
      tradeoff: 'One pattern is compact, but every FM must be in the right place, because FM only affects the element right after it.',
      when: 'Whenever a date must be shown to people in a fixed, readable wording rather than as an ISO date.',
    },
    {
      line: 2,
      what: 'Reads every booked date from the days table, calling it d.',
      why: 'Every date in the table appears exactly once in the answer, so no filter or join is needed.',
      how: 'The sample has four rows, so the answer has four formatted strings.',
      alternatives: 'There is no other source of dates; a generate_series would invent dates nobody booked.',
      tradeoff: 'Reading the one table straight through is the simplest and cheapest possible plan here.',
      when: 'Pure formatting questions that transform each row and keep all of them.',
    },
    {
      line: 3,
      what: 'Lists the formatted dates in calendar order and ends the statement.',
      why: 'Any order is accepted, but sorting by the real date keeps the output easy to check.',
      how: 'Sorting by d.day puts 2023-05-06 first and 2024-09-18 last in the sample.',
      alternatives: 'ORDER BY 1 would sort the text alphabetically, putting Saturday after Thursday regardless of the date.',
      tradeoff: 'Sorting by the date column, not the formatted text, is the only order that matches the calendar.',
      when: 'Any time formatted dates are shown in a list and the reader expects time order.',
    },
  ],
  alternatives: [
    {
      name: 'Build the text from pieces',
      sql: `select trim(to_char(d.day, 'Day')) || ', ' || trim(to_char(d.day, 'Month')) || ' '
       || extract(day from d.day) || ', ' || extract(year from d.day) as day
from days d
order by d.day;`,
      verdict: 'equivalent',
      explanation: 'trim removes the padding to nine characters that Day and Month add, and extract returns the day and year as numbers that are concatenated without leading zeros.',
      readability: 'Longer, but each part of the output is visible on its own.',
      performance: 'The same single pass with a few more function calls per row.',
      prefer: 'The single to_char pattern; use the pieces only when parts of the wording change by row.',
    },
    {
      name: 'Pattern without FM',
      sql: `select to_char(d.day, 'Day, Month DD, YYYY') as day
from days d
order by d.day;`,
      verdict: 'differs',
      differsOn: ['sample', 'calendar-corners'],
      explanation: 'Without FM, Day and Month are padded with spaces to nine letters and DD keeps a leading zero, so "Saturday , May       06, 2023" comes out. Only names exactly nine letters long and days of 10 or more look right.',
      readability: 'Looks almost the same as the reference.',
      performance: 'Identical.',
      prefer: 'The reference: the padding is invisible in a query tool but breaks exact text comparison.',
    },
  ],
  debugging: [
    {
      name: 'MySQL DATE_FORMAT',
      sql: `select date_format(d.day, '%W, %M %e, %Y') as day
from days d;`,
      errorPattern: 'function date_format\\(date, unknown\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The call to date_format.',
      why: 'DATE_FORMAT and its %W / %M / %e codes are MySQL. PostgreSQL formats dates with to_char and its own pattern words.',
      diagnose: 'An error saying function date_format(date, unknown) does not exist.',
      fix: "Use to_char(d.day, 'FMDay, FMMonth FMDD, YYYY').",
      prevent: 'Translate MySQL date functions to to_char, extract and date arithmetic before running them.',
    },
    {
      name: 'FM forgotten on the day number',
      sql: `select to_char(d.day, 'FMDay, FMMonth DD, YYYY') as day
from days d;`,
      errorPattern: null,
      differsOn: ['sample', 'calendar-corners'],
      what: 'No error; days 1 to 9 come out with a leading zero, such as "Saturday, May 06, 2023".',
      where: 'The DD element, which has no FM in front of it.',
      why: 'FM switches off padding only for the element that follows it, not for the whole pattern.',
      diagnose: 'Compare a date in the first nine days of a month with the expected text.',
      fix: 'Write FMDD as well as FMDay and FMMonth.',
      prevent: 'Put FM in front of every element whose padding you want removed, and test with a single-digit day.',
    },
  ],
  experiments: [
    {
      name: 'Book a new date',
      hypothesis: 'Adding 2024-10-05 adds exactly one new string, "Saturday, October 5, 2024".',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into days (day) values ('2024-10-05')"],
      why: 'Each row is formatted on its own, so one new date gives one new line and leaves the others unchanged.',
      conclusion: 'Formatting is a row-by-row transformation: the answer always has as many rows as the table.',
      changesResult: true,
    },
    {
      name: 'Abbreviated names',
      hypothesis: 'Switching Day and Month to Dy and Mon gives "Sat, May 6, 2023" instead of full names.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select to_char(d.day, 'FMDy, FMMon FMDD, YYYY') as day
from days d
order by d.day;`,
      why: 'Dy and Mon are the three-letter forms of the weekday and month names.',
      conclusion: 'The pattern word, not the date, decides the spelling; the question needs the full names.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A community theatre prints its booked performance dates on posters and wants each date written out in words, the way people read it.',
    statement: 'For every row of days, return one column named day holding the date as "Weekday, Month D, YYYY": the full weekday name, a comma, the full month name, the day number without a leading zero, a comma and the four-digit year. Any order is accepted.',
    objective: 'Format a date with to_char and remove its padding with FM.',
    assumptions: ['Names are English with a capital first letter, as PostgreSQL produces them by default.', 'The day number has no leading zero, and the output is compared as exact text.'],
    intuition: 'to_char reads the date through a pattern: Day becomes the weekday name, Month the month name, DD the day and YYYY the year; FM strips the spaces and zeros it would otherwise pad with.',
    construction: ['Read every row of days.', 'Write the pattern Day, Month DD, YYYY.', 'Put FM in front of Day, Month and DD.', 'Name the column day.'],
    processing: 'FROM days → SELECT to_char(...) for each row → ORDER BY the date.',
    complexity: 'One pass over the table, O(n), with constant work per row.',
    mistakes: ['Using MySQL DATE_FORMAT.', 'Leaving out FM, which pads names to nine letters.', 'Forgetting FM on DD, which leaves a leading zero.'],
    hints: ['Which PostgreSQL function turns a date into text?', 'What does to_char(date, \'Day\') return for a Friday, including spaces?', 'Does FM apply to the whole pattern or to one element?'],
    edgeCases: ['Days 1 to 9: no leading zero.', 'Short names such as May and Friday: no trailing spaces.', 'Leap day 29 February.', 'No rows: empty answer.'],
    postgresNotes: [
      "MySQL writes DATE_FORMAT(day, '%W, %M %e, %Y'); PostgreSQL writes to_char(day, 'FMDay, FMMonth FMDD, YYYY').",
      'PostgreSQL pads Day and Month to nine characters unless FM is used; MySQL %W and %M never pad.',
      'MySQL YEAR() and DAY() become extract(year from …) and extract(day from …).',
    ],
    practice: 'Return the same dates as "06/05/2023 (Sat)": day and month with leading zeros, then the abbreviated weekday.',
  },
};
