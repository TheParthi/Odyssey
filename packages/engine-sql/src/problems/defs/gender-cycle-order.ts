import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select g.user_id, g.gender
from genders g
join genders h on h.gender = g.gender and h.user_id <= g.user_id
group by g.user_id, g.gender
order by count(*),
         case g.gender when 'female' then 1 when 'other' then 2 else 3 end;`;

export const genderCycleOrder: SqlProblemDef = {
  id: 'gender-cycle-order',
  title: 'Arrange members so genders take turns',
  catalogueIds: ['lc2308'],
  interpreted: false,
  area: 14,
  concepts: ['a row’s position inside its group', 'self join plus COUNT as a row number', 'ROW_NUMBER window function', 'ordering by a CASE to fix a custom sequence'],
  tables: [
    {
      name: 'genders',
      meaning: 'Members of a community choir and the gender each one reported; every gender has the same number of members.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'Member number, unique for every member.' },
        { name: 'gender', type: 'text', meaning: "'female', 'other' or 'male'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three members of each gender with scattered ids; the answer must interleave them female, other, male, each gender’s ids rising.',
      rows: {
        genders: [
          [12, 'male'],
          [3, 'female'],
          [8, 'other'],
          [5, 'male'],
          [20, 'female'],
          [17, 'other'],
          [9, 'female'],
          [2, 'other'],
          [26, 'male'],
        ],
      },
    },
    {
      id: 'ids-out-of-step',
      name: 'Ids out of step with the cycle',
      why: 'All male ids are smaller than every female id, and rows are stored in no useful order, so sorting by user_id or by gender name alone gives the wrong sequence.',
      rows: {
        genders: [
          [44, 'female'],
          [1, 'male'],
          [30, 'other'],
          [41, 'female'],
          [2, 'male'],
          [31, 'other'],
          [3, 'male'],
          [50, 'female'],
          [29, 'other'],
          [4, 'male'],
          [35, 'other'],
          [47, 'female'],
        ],
      },
    },
    {
      id: 'no-members',
      name: 'No members',
      why: 'An empty table has nobody to arrange, so the answer is an empty list of rows.',
      rows: { genders: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'gender'],
      rows: [[3, 'female'], [2, 'other'], [5, 'male'], [9, 'female'], [8, 'other'], [12, 'male'], [20, 'female'], [17, 'other'], [26, 'male']],
    },
    'ids-out-of-step': {
      columns: ['user_id', 'gender'],
      rows: [[41, 'female'], [29, 'other'], [1, 'male'], [44, 'female'], [30, 'other'], [2, 'male'], [47, 'female'], [31, 'other'], [3, 'male'], [50, 'female'], [35, 'other'], [4, 'male']],
    },
    'no-members': {
      columns: ['user_id', 'gender'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each member’s id and gender, the two columns the answer shows.',
      why: 'The answer is the same rows as the table, only rearranged.',
      how: 'All nine sample members come back; only their order changes.',
      alternatives: 'Selecting the computed position as well would help debugging but adds a column the answer does not have.',
      tradeoff: 'Keeping the position only in ORDER BY leaves the output exactly as asked.',
      when: 'Rearranging rows without changing their content.',
    },
    {
      line: 2,
      what: 'Reads every member, calling the table g.',
      why: 'Each row of g is one row of the answer.',
      how: 'g holds the nine sample members, from user 2 to user 26.',
      alternatives: 'With a window function this would be the only table in FROM.',
      tradeoff: 'The self join below needs a second copy of the table, so the alias makes the roles clear.',
      when: 'Queries that compare a table with itself.',
    },
    {
      line: 3,
      what: 'Pairs each member with every member of the same gender whose id is not larger.',
      why: 'The number of such partners is the member’s position within their gender: 1 for the smallest id, 2 for the next.',
      how: 'Female 9 pairs with females 3 and 9, so it gets 2 partners and is the second female.',
      alternatives: 'row_number() over (partition by gender order by user_id) gives the same position directly.',
      tradeoff: 'The join makes about n²/2 pairs per gender, fine for small groups; the window function is linear after sorting.',
      when: 'Numbering rows within groups where window functions are not available.',
    },
    {
      line: 4,
      what: 'Folds each member’s pairs back into one row.',
      why: 'Every member must appear once, with count(*) telling how many partners they had.',
      how: 'Female 20’s three pairs (3, 9, 20) become one row whose count is 3.',
      alternatives: 'GROUP BY g.user_id alone is valid in PostgreSQL because it is the key, but listing gender too is clearer.',
      tradeoff: 'Naming every selected column in GROUP BY works everywhere and keeps the trace drawable.',
      when: 'Turning a self join back into one row per original row.',
    },
    {
      line: 5,
      what: 'Sorts first by the position within the gender.',
      why: 'All first members come before all second members, which makes the genders take turns.',
      how: 'Females 3, others 2 and males 5 have position 1 and form the first round of the cycle.',
      alternatives: 'Ordering by the window function’s row number in the same place is the usual form.',
      tradeoff: 'Sorting by an aggregate is allowed in ORDER BY even though it is not in the SELECT list.',
      when: 'Round-robin or interleaved orderings.',
    },
    {
      line: 6,
      what: 'Within one round, puts female first, then other, then male, and ends the statement.',
      why: 'The required cycle is not alphabetical, so a CASE maps each gender to its place.',
      how: 'In round 1, female 3 gets 1, other 2 gets 2 and male 5 gets 3, giving 3, 2, 5.',
      alternatives: "array_position(array['female', 'other', 'male'], g.gender) gives the same 1, 2, 3.",
      tradeoff: 'CASE is portable and plain; array_position is shorter but PostgreSQL-specific.',
      when: 'Any custom sort order that does not follow the alphabet or a number.',
    },
  ],
  alternatives: [
    {
      name: 'ROW_NUMBER window function',
      sql: `select user_id, gender
from genders
order by row_number() over (partition by gender order by user_id),
         case gender when 'female' then 1 when 'other' then 2 else 3 end;`,
      verdict: 'equivalent',
      explanation: 'row_number numbers each gender’s members by id; sorting by that number and then by the gender’s place gives the same cycle.',
      readability: 'Says "position within the gender" directly.',
      performance: 'One sort per gender instead of a quadratic self join.',
      prefer: 'This in practice; the reference shows the idea without window functions.',
    },
    {
      name: 'Gender names in alphabetical order',
      sql: `select g.user_id, g.gender
from genders g
join genders h on h.gender = g.gender and h.user_id <= g.user_id
group by g.user_id, g.gender
order by count(*), g.gender;`,
      verdict: 'differs',
      differsOn: ['sample', 'ids-out-of-step'],
      explanation: 'Alphabetical order is female, male, other, so male comes second in every round instead of last.',
      readability: 'Shorter, but answers a different order.',
      performance: 'The same.',
      prefer: 'The reference: the cycle female, other, male needs a CASE.',
    },
  ],
  debugging: [
    {
      name: 'MySQL FIELD() for the custom order',
      sql: `select user_id, gender
from genders
order by row_number() over (partition by gender order by user_id),
         field(gender, 'female', 'other', 'male');`,
      errorPattern: 'function field\\(text, unknown, unknown, unknown\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: "`field(gender, 'female', 'other', 'male')`.",
      why: 'FIELD() is a MySQL function that returns a value’s position in a list; PostgreSQL does not have it.',
      diagnose: 'An error saying function field(...) does not exist.',
      fix: "Use a CASE, or array_position(array['female', 'other', 'male'], gender).",
      prevent: 'Know which MySQL helpers have no PostgreSQL twin: FIELD, IF, IFNULL, GROUP_CONCAT.',
    },
    {
      name: 'Sorting by id, then gender',
      sql: `select user_id, gender
from genders
order by user_id, case gender when 'female' then 1 when 'other' then 2 else 3 end;`,
      errorPattern: null,
      differsOn: ['sample', 'ids-out-of-step'],
      what: 'No error, but the genders do not take turns.',
      where: 'The first ORDER BY key, user_id.',
      why: 'Ids are unique, so the gender key never decides anything and the rows come out in id order.',
      diagnose: 'Two or more members of the same gender appear next to each other.',
      fix: 'Sort by the position within the gender first, then by the gender’s place.',
      prevent: 'Ask which key makes the groups interleave: it is the rank inside the group, not the id.',
    },
  ],
  experiments: [
    {
      name: 'One new member of each gender with small ids',
      hypothesis: 'Member 1 becomes the first female, while 4 and 6 slot in as the second other and the second male, so the order changes and a fourth round appears.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into genders (user_id, gender) values (1, 'female'), (4, 'other'), (6, 'male')"],
      changesResult: true,
      why: 'Female 3 is pushed to position 2 by the new female 1; others 8 and 17 and males 12 and 26 move back one place behind the new 4 and 6.',
      conclusion: 'Positions are relative to the other ids in the same gender, not fixed numbers.',
    },
    {
      name: 'Count partners with a strictly smaller id',
      hypothesis: 'Using h.user_id < g.user_id drops the first member of each gender, because they have no partner at all.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select g.user_id, g.gender
from genders g
join genders h on h.gender = g.gender and h.user_id < g.user_id
group by g.user_id, g.gender
order by count(*),
         case g.gender when 'female' then 1 when 'other' then 2 else 3 end;`,
      changesResult: true,
      why: 'The inner join keeps only members with at least one smaller partner, so members 3, 2 and 5 vanish.',
      conclusion: 'The <= makes each member count itself, which is what keeps everyone in the answer.',
    },
  ],
  teaching: {
    scenario: 'A community choir seats its members so that voices of different genders alternate along the row, always in the pattern female, other, male.',
    statement: 'Return user_id and gender for every member, arranged so the genders cycle female, other, male, and within each gender the ids go from smallest to largest. The row order is the answer.',
    objective: 'Compute each row’s position within its group and sort by that position, then by a custom order of the groups.',
    assumptions: ["gender is always 'female', 'other' or 'male'.", 'Each gender has the same number of members, so the cycle never runs short.'],
    intuition: 'Number each gender’s members 1, 2, 3 by id. Put all the number-1s first (female, other, male), then all the number-2s, and so on.',
    construction: ['Join each member to the members of the same gender with a smaller or equal id.', 'Group back to one row per member; count(*) is the position.', 'Sort by position.', 'Break ties with a CASE that puts female, other, male in that order.'],
    processing: 'FROM genders g JOIN genders h → GROUP BY member → count(*) per member → SELECT id and gender → ORDER BY count, then the CASE.',
    complexity: 'The self join makes about n²/(2k) pairs for k genders; the window function form is O(n log n).',
    mistakes: ['Sorting by gender name, which puts male before other.', 'Sorting by user_id first, which never interleaves.', 'Using MySQL’s FIELD() for the custom order.', 'Counting only strictly smaller ids, which drops each gender’s first member.'],
    hints: ['How many members of the same gender have an id no larger than yours?', 'Which rows should come first in the answer?', 'How can you sort by an order that is not alphabetical?'],
    edgeCases: ['Ids interleaved across genders or all clustered in one gender.', 'Rows stored in random order: only ORDER BY fixes the result.', 'No members: empty.'],
    postgresNotes: ['MySQL’s FIELD(x, a, b, c) becomes a CASE or array_position(array[a, b, c], x) in PostgreSQL.', 'PostgreSQL lets a window function or an aggregate appear in ORDER BY without being selected.'],
    practice: 'Change the cycle to male, female, other and check the first three rows of the sample.',
  },
};
