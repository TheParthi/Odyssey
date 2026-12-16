import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select a.student_name as "member_A",
       b.student_name as "member_B",
       c.student_name as "member_C"
from school_a a
cross join school_b b
cross join school_c c
where a.student_id <> b.student_id
  and a.student_id <> c.student_id
  and b.student_id <> c.student_id
  and a.student_name <> b.student_name
  and a.student_name <> c.student_name
  and b.student_name <> c.student_name
order by "member_A", "member_B", "member_C";`;

export const countryTeamTriplets: SqlProblemDef = {
  id: 'country-team-triplets',
  title: 'Three-school teams with no clashing names or numbers',
  catalogueIds: ['lc1623'],
  interpreted: false,
  area: 12,
  concepts: ['CROSS JOIN builds every combination', 'pairwise conditions: three pairs for three members', 'quoted output names keep capital letters'],
  tables: [
    {
      name: 'school_a',
      meaning: 'Students of the first school who volunteered for a national quiz team.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'Student number inside the national quiz register.' },
        { name: 'student_name', type: 'text', meaning: 'Student name; no two students of this school share a name.' },
      ],
    },
    {
      name: 'school_b',
      meaning: 'Students of the second school who volunteered for the team.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'Student number inside the national quiz register.' },
        { name: 'student_name', type: 'text', meaning: 'Student name; no two students of this school share a name.' },
      ],
    },
    {
      name: 'school_c',
      meaning: 'Students of the third school who volunteered for the team.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'Student number inside the national quiz register.' },
        { name: 'student_name', type: 'text', meaning: 'Student name; no two students of this school share a name.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three students per school. Some numbers repeat across schools (1, 2, 5) and some names repeat (Arjun, Bea), so only part of the 27 combinations are valid teams.',
      rows: {
        school_a: [
          [1, 'Arjun'],
          [2, 'Bea'],
          [3, 'Chen'],
        ],
        school_b: [
          [1, 'Dara'],
          [4, 'Bea'],
          [5, 'Eli'],
        ],
        school_c: [
          [2, 'Farah'],
          [5, 'Gus'],
          [6, 'Arjun'],
        ],
      },
    },
    {
      id: 'first-and-third-clash',
      name: 'Clashes between the first and the third school',
      why: 'Noor appears in schools A and C, and number 11 too; only the A–C check catches these, so a query that forgets that pair returns extra teams.',
      rows: {
        school_a: [
          [10, 'Noor'],
          [11, 'Pia'],
        ],
        school_b: [
          [12, 'Quinn'],
          [10, 'Rosa'],
        ],
        school_c: [
          [11, 'Sami'],
          [13, 'Noor'],
        ],
      },
    },
    {
      id: 'no-valid-team',
      name: 'No valid team',
      why: 'The only students of schools A and B are both called Lena, so every combination clashes and the answer is empty.',
      rows: {
        school_a: [[20, 'Lena']],
        school_b: [[21, 'Lena']],
        school_c: [[22, 'Max']],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['member_A', 'member_B', 'member_C'],
      rows: [['Arjun', 'Bea', 'Farah'], ['Arjun', 'Bea', 'Gus'], ['Arjun', 'Eli', 'Farah'], ['Bea', 'Dara', 'Arjun'], ['Bea', 'Dara', 'Gus'], ['Bea', 'Eli', 'Arjun'], ['Chen', 'Bea', 'Arjun'], ['Chen', 'Bea', 'Farah'], ['Chen', 'Bea', 'Gus'], ['Chen', 'Dara', 'Arjun'], ['Chen', 'Dara', 'Farah'], ['Chen', 'Dara', 'Gus'], ['Chen', 'Eli', 'Arjun'], ['Chen', 'Eli', 'Farah']],
    },
    'first-and-third-clash': {
      columns: ['member_A', 'member_B', 'member_C'],
      rows: [['Noor', 'Quinn', 'Sami'], ['Pia', 'Quinn', 'Noor'], ['Pia', 'Rosa', 'Noor']],
    },
    'no-valid-team': {
      columns: ['member_A', 'member_B', 'member_C'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the school A student’s name as the column member_A.',
      why: 'The answer names the three team members, one per school.',
      how: 'For the team Chen, Dara, Gus this column holds Chen.',
      alternatives: 'Without the double quotes PostgreSQL would name the column member_a in lower case.',
      tradeoff: 'Quoted names must be quoted again wherever they are referred to later.',
      when: 'Whenever an output column name must keep capital letters.',
    },
    {
      line: 2,
      what: 'Returns the school B student’s name as member_B.',
      why: 'The second member of every team comes from school B.',
      how: 'For the team Chen, Dara, Gus this column holds Dara.',
      alternatives: 'Returning student ids instead of names would answer a different question.',
      tradeoff: 'Names are what the question asks for; ids are only used in the conditions.',
      when: 'Reports that show people rather than their keys.',
    },
    {
      line: 3,
      what: 'Returns the school C student’s name as member_C.',
      why: 'The third member of every team comes from school C.',
      how: 'For the team Chen, Dara, Gus this column holds Gus.',
      alternatives: 'The column order could change, but A, B, C matches the school order.',
      tradeoff: 'Keeping the school order makes each row easy to read.',
      when: 'Any result built from three parallel tables.',
    },
    {
      line: 4,
      what: 'Reads school A’s students, calling the table a.',
      why: 'Every team needs exactly one member from school A.',
      how: 'The sample has three school A students: Arjun, Bea and Chen.',
      alternatives: 'Any of the three schools could come first; the result is the same set.',
      tradeoff: 'Short aliases a, b and c keep the six conditions readable.',
      when: 'The start of any combination query.',
    },
    {
      line: 5,
      what: 'Pairs every school A student with every school B student.',
      why: 'There is no column linking the schools, so every pairing is a candidate.',
      how: '3 × 3 = 9 pairs in the sample.',
      alternatives: 'An inner join with ON a.student_id <> b.student_id AND a.student_name <> b.student_name filters while joining.',
      tradeoff: 'CROSS JOIN then WHERE shows the idea plainly; the result size grows fast with bigger tables.',
      when: 'Building all combinations of items from separate lists.',
    },
    {
      line: 6,
      what: 'Adds every school C student to each pair, making all possible trios.',
      why: 'A team has one student from each of the three schools.',
      how: '9 pairs × 3 = 27 candidate teams in the sample.',
      alternatives: 'Writing FROM school_a a, school_b b, school_c c is the old comma form of the same thing.',
      tradeoff: 'Explicit CROSS JOIN tells the reader the missing ON condition is intentional.',
      when: 'Three-way combinations such as teams, outfits or menus.',
    },
    {
      line: 7,
      what: 'Drops trios where the A and B students share a number.',
      why: 'The three members must have three different student numbers.',
      how: 'Arjun (1) with Dara (1) is dropped here.',
      alternatives: 'a.student_id not in (b.student_id, c.student_id) checks two pairs at once.',
      tradeoff: 'One condition per pair is longer but impossible to misread.',
      when: 'Requiring different values across joined rows.',
    },
    {
      line: 8,
      what: 'Drops trios where the A and C students share a number.',
      why: 'This pair is easy to forget because the two tables are not next to each other.',
      how: 'Bea (2) from school A with Farah (2) from school C is dropped here.',
      alternatives: 'The IN-list form above folds this into line 7.',
      tradeoff: 'Three members means three pairs: A–B, A–C and B–C.',
      when: 'Any time n items must all differ: n × (n − 1) / 2 checks.',
    },
    {
      line: 9,
      what: 'Drops trios where the B and C students share a number.',
      why: 'The second and third members must also have different numbers.',
      how: 'Eli (5) from school B with Gus (5) from school C is dropped here.',
      alternatives: 'b.student_id <> c.student_id could also sit in the ON of the second join.',
      tradeoff: 'Keeping all checks in WHERE groups the rules in one place.',
      when: 'Completing a set of pairwise-different conditions.',
    },
    {
      line: 10,
      what: 'Drops trios where the A and B students share a name.',
      why: 'The three members must have three different names too.',
      how: 'Bea from school A with Bea from school B is dropped here.',
      alternatives: 'a.student_name not in (b.student_name, c.student_name) checks two pairs at once.',
      tradeoff: 'Names are compared exactly, so case or spacing differences would count as different.',
      when: 'Uniqueness rules on a second attribute.',
    },
    {
      line: 11,
      what: 'Drops trios where the A and C students share a name.',
      why: 'Like the number check, the A–C pair is the one most often missed.',
      how: 'Arjun from school A with Arjun from school C is dropped here.',
      alternatives: 'lower(a.student_name) <> lower(c.student_name) would also treat "arjun" as a clash.',
      tradeoff: 'Exact comparison follows the question; case-insensitive would be stricter.',
      when: 'Comparing text across non-adjacent tables.',
    },
    {
      line: 12,
      what: 'Drops trios where the B and C students share a name.',
      why: 'All three names must differ, which needs this third pair.',
      how: 'No sample trio fails only here, but the rule still has to be stated.',
      alternatives: 'This could move into the ON condition of an inner join to school_c.',
      tradeoff: 'A condition that rarely fires still prevents wrong teams on other data.',
      when: 'Finishing pairwise checks on every attribute.',
    },
    {
      line: 13,
      what: 'Sorts the teams by the three names and ends the statement.',
      why: 'Any order is accepted, but a fixed order makes two runs easy to compare.',
      how: 'The sample lists Arjun’s teams first, then Bea’s, then Chen’s.',
      alternatives: 'order by 1, 2, 3 sorts by column position without repeating the quoted names.',
      tradeoff: 'Quoted names must be repeated exactly, capital letters included.',
      when: 'Presenting combinations so a reader can scan them.',
    },
  ],
  alternatives: [
    {
      name: 'Inner joins with the conditions in ON',
      sql: `select a.student_name as "member_A",
       b.student_name as "member_B",
       c.student_name as "member_C"
from school_a a
join school_b b on a.student_id <> b.student_id and a.student_name <> b.student_name
join school_c c on c.student_id not in (a.student_id, b.student_id)
               and c.student_name not in (a.student_name, b.student_name);`,
      verdict: 'equivalent',
      explanation: 'The same six conditions, attached to the join that brings in each school.',
      readability: 'Shorter with NOT IN; the pairs are less visible.',
      performance: 'Same plan in practice: PostgreSQL treats both as nested loops with filters.',
      prefer: 'Either; the reference makes the three pairs explicit.',
    },
    {
      name: 'Checking only the numbers',
      sql: `select a.student_name as "member_A",
       b.student_name as "member_B",
       c.student_name as "member_C"
from school_a a
cross join school_b b
cross join school_c c
where a.student_id <> b.student_id
  and a.student_id <> c.student_id
  and b.student_id <> c.student_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'first-and-third-clash', 'no-valid-team'],
      explanation: 'Without the name checks, teams with two members of the same name slip through.',
      readability: 'Half as long, half the rules.',
      performance: 'Slightly fewer comparisons.',
      prefer: 'The reference: names must differ as well.',
    },
  ],
  debugging: [
    {
      name: 'MySQL backticks around the column names',
      sql: 'select a.student_name as `member_A`, b.student_name as `member_B`, c.student_name as `member_C`\nfrom school_a a cross join school_b b cross join school_c c\nwhere a.student_id <> b.student_id;',
      errorPattern: 'syntax error at or near',
      what: 'PostgreSQL refuses the statement.',
      where: 'The backtick-quoted aliases such as `member_A`.',
      why: 'Backticks are MySQL’s identifier quotes; PostgreSQL uses double quotes and does not accept the backtick character.',
      diagnose: 'A syntax error pointing at the first backtick.',
      fix: 'Write as "member_A" with double quotes.',
      prevent: 'In PostgreSQL, double quotes are for names and single quotes for text.',
    },
    {
      name: 'Forgetting the A–C pair',
      sql: `select a.student_name as "member_A",
       b.student_name as "member_B",
       c.student_name as "member_C"
from school_a a
cross join school_b b
cross join school_c c
where a.student_id <> b.student_id
  and b.student_id <> c.student_id
  and a.student_name <> b.student_name
  and b.student_name <> c.student_name;`,
      errorPattern: null,
      differsOn: ['sample', 'first-and-third-clash'],
      what: 'No error, but teams whose first and third members clash are returned.',
      where: 'The WHERE clause checks A–B and B–C only.',
      why: 'Comparing neighbours is not enough: A and C are never compared, so Arjun and Arjun can sit in one team.',
      diagnose: 'Look for rows whose member_A equals member_C.',
      fix: 'Add a.student_id <> c.student_id and a.student_name <> c.student_name.',
      prevent: 'Three items have three pairs; list them before writing the conditions.',
    },
  ],
  experiments: [
    {
      name: 'Rename Gus to Chen',
      hypothesis: 'If the school C student Gus is renamed Chen, every team pairing him with Chen from school A disappears.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update school_c set student_name = 'Chen' where student_id = 5"],
      changesResult: true,
      why: 'Chen (A) and Chen (C) now clash on the name, and the other teams with this student change their member_C.',
      conclusion: 'A change to one row affects every combination that row takes part in.',
    },
    {
      name: 'Add DISTINCT',
      hypothesis: 'DISTINCT changes nothing, because names are unique within each school.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select distinct a.student_name as "member_A",
       b.student_name as "member_B",
       c.student_name as "member_C"
from school_a a
cross join school_b b
cross join school_c c
where a.student_id <> b.student_id
  and a.student_id <> c.student_id
  and b.student_id <> c.student_id
  and a.student_name <> b.student_name
  and a.student_name <> c.student_name
  and b.student_name <> c.student_name
order by "member_A", "member_B", "member_C";`,
      changesResult: false,
      why: 'Each trio of rows gives a different trio of names, so there are no duplicates to remove.',
      conclusion: 'A cross join of tables with unique rows never produces duplicate combinations.',
    },
  ],
  teaching: {
    scenario: 'Three schools each send volunteers for a national quiz team. A team takes one student from each school, and the organisers want every possible line-up.',
    statement: 'Return member_A, member_B and member_C (the names of one student from school_a, school_b and school_c) for every trio whose three student numbers are all different and whose three names are all different. Any order is accepted.',
    objective: 'Build all combinations with CROSS JOIN and filter them with pairwise conditions.',
    assumptions: ['Names are unique within one school but may repeat across schools.', 'Student numbers may repeat across schools.', 'Names are compared exactly as stored.'],
    intuition: 'List every possible trio, then cross out any trio where two members share a number or a name; with three members there are three pairs to check for each rule.',
    construction: ['CROSS JOIN the three schools.', 'Require different numbers for the pairs A–B, A–C and B–C.', 'Require different names for the same three pairs.', 'Return the three names with quoted column names.'],
    processing: 'FROM school_a CROSS JOIN school_b CROSS JOIN school_c → WHERE six pairwise conditions → SELECT the three names.',
    complexity: 'Every combination is examined: O(a × b × c) rows, fine for small volunteer lists.',
    mistakes: ['Forgetting the A–C pair.', 'Checking ids but not names.', 'Unquoted member_A becoming member_a.'],
    hints: ['How many pairs are there among three people?', 'Is there any column that links the schools?', 'How do you keep a capital letter in a PostgreSQL column name?'],
    edgeCases: ['The same name in schools A and C.', 'The same number in schools A and C.', 'Every trio clashes: empty.'],
    postgresNotes: ['PostgreSQL folds unquoted names to lower case, so member_A must be written "member_A".', 'MySQL quotes names with backticks; PostgreSQL uses double quotes.'],
    practice: 'Return only the teams whose three student numbers add up to an even number.',
  },
};
