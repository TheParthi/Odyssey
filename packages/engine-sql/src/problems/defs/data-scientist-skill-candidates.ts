import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select candidate_id
from candidates
where skill in ('Python', 'Tableau', 'PostgreSQL')
group by candidate_id
having count(*) = 3
order by candidate_id;`;

export const dataScientistSkillCandidates: SqlProblemDef = {
  id: 'data-scientist-skill-candidates',
  title: 'Candidates with all three required skills',
  catalogueIds: ['lc3051'],
  interpreted: false,
  area: 10,
  concepts: ['WHERE … IN keeps only the required skills', 'HAVING count(*) = 3 means all of them', 'one row per skill turns “has all” into counting', 'why AND on one row can never work'],
  tables: [
    {
      name: 'candidates',
      meaning: 'Skills listed by people applying to an analytics team, one row per candidate and skill.',
      columns: [
        { name: 'candidate_id', type: 'integer', primaryKey: true, meaning: 'Applicant number.' },
        { name: 'skill', type: 'text', primaryKey: true, meaning: 'One skill the applicant listed, such as Python or Excel.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Candidates 101 and 103 list Python, Tableau and PostgreSQL (101 also lists Excel); 102 lacks PostgreSQL and 104 has three skills, none of them required.',
      rows: {
        candidates: [
          [101, 'Python'],
          [101, 'Tableau'],
          [101, 'PostgreSQL'],
          [101, 'Excel'],
          [102, 'Python'],
          [102, 'Tableau'],
          [103, 'PostgreSQL'],
          [103, 'Python'],
          [103, 'Tableau'],
          [104, 'Java'],
          [104, 'R'],
          [104, 'Excel'],
        ],
      },
    },
    {
      id: 'near-misses',
      name: 'Close but not enough',
      why: 'Candidates 201 and 204 have four or three skills but a different database instead of PostgreSQL, and 203 has only PostgreSQL. Only 202, with five skills including all three, qualifies.',
      rows: {
        candidates: [
          [201, 'Python'],
          [201, 'Tableau'],
          [201, 'MySQL'],
          [201, 'Excel'],
          [202, 'Spark'],
          [202, 'Python'],
          [202, 'R'],
          [202, 'PostgreSQL'],
          [202, 'Tableau'],
          [203, 'PostgreSQL'],
          [204, 'Python'],
          [204, 'Tableau'],
          [204, 'SQL Server'],
        ],
      },
    },
    {
      id: 'nobody-qualifies',
      name: 'Nobody has the full set',
      why: 'Each candidate misses at least one of the three required skills, so the answer is empty.',
      rows: {
        candidates: [
          [301, 'Python'],
          [301, 'PostgreSQL'],
          [301, 'Power BI'],
          [302, 'Tableau'],
          [302, 'Excel'],
          [302, 'SAS'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['candidate_id'],
      rows: [[101], [103]],
    },
    'near-misses': {
      columns: ['candidate_id'],
      rows: [[202]],
    },
    'nobody-qualifies': {
      columns: ['candidate_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number of each qualifying candidate.',
      why: 'The question asks only for the candidates’ ids.',
      how: 'In the sample, 101 and 103 are returned.',
      alternatives: 'Adding count(*) as a second column would show how many required skills each has.',
      tradeoff: 'Returning only the id matches the requested output exactly.',
      when: 'Lists of people who meet a condition.',
    },
    {
      line: 2,
      what: 'Reads the candidates table, one row per candidate and skill.',
      why: 'Each skill is its own row, so “has all three” must be checked across several rows.',
      how: 'The sample has twelve skill rows for four candidates.',
      alternatives: 'Three self-joins, one per skill, could also test the rows side by side.',
      tradeoff: 'Grouping scales to any number of skills; self-joins need one join per skill.',
      when: 'Tag or skill tables in one-row-per-item form.',
    },
    {
      line: 3,
      what: 'Keeps only rows whose skill is one of the three required.',
      why: 'Other skills must not count towards the three.',
      how: 'Candidate 101’s Excel row and all of candidate 104’s rows are removed.',
      alternatives: "A FILTER clause in HAVING, count(*) filter (where skill in (…)) = 3, keeps all rows and counts only the required ones.",
      tradeoff: 'Filtering early in WHERE makes the groups smaller and the HAVING simpler.',
      when: 'Counting matches against a fixed list.',
    },
    {
      line: 4,
      what: 'Makes one group per candidate from the remaining rows.',
      why: 'The count of required skills is per candidate.',
      how: 'Candidate 101 has three rows left, 102 two and 103 three.',
      alternatives: 'Grouping by candidate and skill would make one-row groups and lose the count.',
      tradeoff: 'Grouping by the candidate alone gives exactly the per-person count needed.',
      when: 'Per-person tallies of matching rows.',
    },
    {
      line: 5,
      what: 'Keeps candidates who matched all three required skills.',
      why: 'Since (candidate, skill) is unique, three matching rows means three different required skills.',
      how: '101 and 103 have 3 and stay; 102 has 2 and is dropped.',
      alternatives: 'count(distinct skill) = 3 would also work and protects against duplicate rows.',
      tradeoff: 'count(*) relies on the key; count(distinct) is safer without one but slightly slower.',
      when: 'Relational division: “has every item in a list”.',
    },
    {
      line: 6,
      what: 'Sorts the candidate numbers ascending and ends the statement.',
      why: 'The question asks for the result ordered by candidate_id.',
      how: 'Candidate 101 is listed before candidate 103.',
      alternatives: 'Descending order would list the latest applicants first.',
      tradeoff: 'The id is unique, so this order is fully determined.',
      when: 'Whenever the output order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'Count with FILTER, no WHERE',
      sql: `select candidate_id
from candidates
group by candidate_id
having count(*) filter (where skill in ('Python', 'Tableau', 'PostgreSQL')) = 3
order by candidate_id;`,
      verdict: 'equivalent',
      explanation: 'Every candidate forms a group, and FILTER counts only the required skills inside it.',
      readability: 'Keeps the whole condition in HAVING.',
      performance: 'Groups every row instead of only the matching ones.',
      prefer: 'This when other counts are needed from the same groups; the reference otherwise.',
    },
    {
      name: 'Any three skills',
      sql: `select candidate_id
from candidates
group by candidate_id
having count(*) >= 3
order by candidate_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'near-misses', 'nobody-qualifies'],
      explanation: 'Without restricting to the required skills, anyone who lists three skills of any kind passes.',
      readability: 'Shorter, but checks quantity rather than the right skills.',
      performance: 'The same.',
      prefer: 'The reference: the three skills are named.',
    },
  ],
  debugging: [
    {
      name: 'AND on a single row',
      sql: `select candidate_id
from candidates
where skill = 'Python' and skill = 'Tableau' and skill = 'PostgreSQL'
order by candidate_id;`,
      errorPattern: null,
      differsOn: ['sample', 'near-misses'],
      what: 'No error, and never any rows.',
      where: 'The WHERE with three equalities joined by AND.',
      why: 'WHERE looks at one row at a time, and one row has one skill, so it cannot equal three values.',
      diagnose: 'The result is empty even for candidates who clearly have all three skills.',
      fix: 'Keep rows with IN, group per candidate, and require count(*) = 3.',
      prevent: 'When a condition spans several rows, think GROUP BY and HAVING.',
    },
    {
      name: 'Showing the skill without grouping it',
      sql: `select candidate_id, skill
from candidates
where skill in ('Python', 'Tableau', 'PostgreSQL')
group by candidate_id
having count(*) = 3
order by candidate_id;`,
      errorPattern: 'column "candidates.skill" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`skill` in the SELECT list.',
      why: 'Each group holds three skills; PostgreSQL will not pick one for you. Older MySQL would silently pick any.',
      diagnose: 'The error names candidates.skill and GROUP BY.',
      fix: 'Remove skill, or aggregate it, e.g. string_agg(skill, \',\').',
      prevent: 'Every selected column must be grouped or aggregated.',
    },
  ],
  experiments: [
    {
      name: 'Candidate 101 removes Tableau',
      hypothesis: 'Without Tableau, 101 has only two required skills and drops out.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["delete from candidates where candidate_id = 101 and skill = 'Tableau'"],
      changesResult: true,
      why: 'Candidate 101’s group now counts 2, which fails HAVING count(*) = 3.',
      conclusion: 'Every one of the three skills is required; Excel does not make up for a missing one.',
    },
    {
      name: 'count(distinct skill) instead of count(*)',
      hypothesis: 'Because the key forbids duplicate skills per candidate, counting distinct skills gives the same answer.',
      caseId: 'near-misses',
      before: REFERENCE,
      after: REFERENCE.replace('count(*) = 3', 'count(distinct skill) = 3'),
      changesResult: false,
      why: 'Every (candidate, skill) pair is unique, so the two counts are always equal.',
      conclusion: 'count(distinct) is a safety net only when duplicates are possible.',
    },
  ],
  teaching: {
    scenario: 'An analytics team is hiring and will only interview applicants who list Python, Tableau and PostgreSQL among their skills.',
    statement: "Return the candidate_id of every candidate who has all three skills 'Python', 'Tableau' and 'PostgreSQL'. Other skills do not matter. Order by candidate_id.",
    objective: 'Answer a “has all of these” question by filtering to the wanted values and counting per group.',
    assumptions: ['Each (candidate_id, skill) pair appears at most once.', 'Skill names are spelled exactly as given, including capital letters.'],
    intuition: 'Throw away every skill that is not one of the three, then a candidate who still has three rows must have all three.',
    construction: ['Read candidates.', 'Keep rows with skill IN the three required skills.', 'Group by candidate.', 'Keep groups with count(*) = 3 and order by candidate_id.'],
    processing: 'FROM candidates → WHERE skill IN (…) → GROUP BY candidate_id → HAVING count(*) = 3 → SELECT → ORDER BY candidate_id.',
    complexity: 'One scan and one grouping pass over the candidate rows: O(n).',
    mistakes: ['Writing skill = A AND skill = B in WHERE, which no single row can satisfy.', 'Counting all skills instead of the required ones.', 'Selecting skill without grouping it.'],
    hints: ['How many rows does one candidate with three skills have?', 'Can one row have two different skills?', 'Which rows should be removed before counting?'],
    edgeCases: ['Extra skills beyond the three.', 'Three skills but the wrong database.', 'Only one or two of the required skills.', 'Nobody qualifies: empty.'],
    postgresNotes: ['Text comparison is case-sensitive in PostgreSQL by default, while MySQL’s default collation usually ignores case.', 'PostgreSQL rejects selected columns that are neither grouped nor aggregated.'],
    practice: 'List candidates who have at least two of the three required skills, with how many they have.',
  },
};
