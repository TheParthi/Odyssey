import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.candidate_id
from candidates c
join rounds r on r.interview_id = c.interview_id
where c.years_of_exp >= 2
group by c.candidate_id
having sum(r.score) > 15;`;

export const acceptedInterviewCandidates: SqlProblemDef = {
  id: 'accepted-interview-candidates',
  title: 'Candidates accepted after their interview rounds',
  catalogueIds: ['lc2041'],
  interpreted: false,
  area: 10,
  concepts: ['inner join on a shared interview number', 'WHERE filters rows before grouping', 'HAVING filters groups by a SUM', 'strict versus inclusive thresholds'],
  tables: [
    {
      name: 'candidates',
      meaning: 'People who applied to a logistics firm’s analyst programme, each with the interview they sat.',
      columns: [
        { name: 'candidate_id', type: 'integer', primaryKey: true, meaning: 'Applicant number.' },
        { name: 'name', type: 'text', meaning: 'Applicant’s full name.' },
        { name: 'years_of_exp', type: 'integer', meaning: 'Whole years of relevant work experience the applicant has.' },
        { name: 'interview_id', type: 'integer', meaning: 'Number of the interview the applicant sat; its rounds are in the rounds table.' },
      ],
    },
    {
      name: 'rounds',
      meaning: 'The score each interview earned in each of its rounds.',
      columns: [
        { name: 'interview_id', type: 'integer', primaryKey: true, meaning: 'The interview this round belongs to.' },
        { name: 'round_id', type: 'integer', primaryKey: true, meaning: 'Round number within the interview.' },
        { name: 'score', type: 'integer', meaning: 'Points the panel gave in this round.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Meera (4 years, 18 points) and Luis (exactly 2 years, 17 points) pass; Tomasz scores 18 but has only 1 year; Adaeze has 6 years but only 12 points.',
      rows: {
        candidates: [
          [1, 'Meera Pillai', 4, 501],
          [2, 'Tomasz Nowak', 1, 502],
          [3, 'Adaeze Okafor', 6, 503],
          [4, 'Luis Herrera', 2, 504],
        ],
        rounds: [
          [501, 1, 7],
          [501, 2, 6],
          [501, 3, 5],
          [502, 1, 9],
          [502, 2, 9],
          [503, 1, 4],
          [503, 2, 5],
          [503, 3, 3],
          [504, 1, 8],
          [504, 2, 9],
        ],
      },
    },
    {
      id: 'boundaries',
      name: 'Exactly 15 points, one round, no rounds',
      why: 'Ingrid totals exactly 15, which is not more than 15; Kofi passes with 16 points from a single round; Hana has experience but no recorded rounds at all.',
      rows: {
        candidates: [
          [5, 'Ingrid Dahl', 2, 601],
          [6, 'Kofi Mensah', 3, 602],
          [7, 'Hana Sato', 5, 603],
        ],
        rounds: [
          [601, 1, 10],
          [601, 2, 5],
          [602, 1, 16],
        ],
      },
    },
    {
      id: 'nobody-qualifies',
      name: 'Nobody qualifies',
      why: 'Rafael scores 20 but has 1 year of experience; Zainab has 8 years but only 3 points, so the answer is empty.',
      rows: {
        candidates: [
          [8, 'Rafael Costa', 1, 701],
          [9, 'Zainab Yusuf', 8, 702],
        ],
        rounds: [
          [701, 1, 10],
          [701, 2, 10],
          [702, 1, 3],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['candidate_id'],
      rows: [[4], [1]],
    },
    boundaries: {
      columns: ['candidate_id'],
      rows: [[6]],
    },
    'nobody-qualifies': {
      columns: ['candidate_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number of each accepted candidate.',
      why: 'The question only asks which candidates were accepted, identified by candidate_id.',
      how: 'In the sample the result holds candidate 1 (Meera) and candidate 4 (Luis).',
      alternatives: 'Selecting c.name too would need name in the GROUP BY, and the answer must be one column.',
      tradeoff: 'One id column matches the asked output exactly and keeps the grouping simple.',
      when: 'Reports that list who passed a rule, identified by a key.',
    },
    {
      line: 2,
      what: 'Reads every candidate, calling the table c.',
      why: 'The experience rule and the answer column both live in candidates.',
      how: 'The sample has four candidates, each pointing at one interview number from 501 to 504.',
      alternatives: 'Starting from rounds and joining candidates gives the same rows for an inner join.',
      tradeoff: 'Starting from the table the answer is about reads most naturally.',
      when: 'Any query whose output is one row per member of a table.',
    },
    {
      line: 3,
      what: 'Attaches every round of the candidate’s interview to the candidate.',
      why: 'The scores to add up are in rounds, linked by interview_id.',
      how: 'Meera’s interview 501 has three rounds, so she becomes three joined rows with scores 7, 6 and 5.',
      alternatives: 'A LEFT JOIN would keep Hana (no rounds), but her NULL total fails the HAVING test anyway.',
      tradeoff: 'The inner join is enough: a candidate with no rounds cannot score more than 15.',
      when: 'Combining a parent row with its detail rows before adding the details up.',
    },
    {
      line: 4,
      what: 'Keeps only joined rows of candidates with at least two years of experience.',
      why: 'Experience is a per-candidate fact, so it can be checked before grouping, which shrinks the work.',
      how: 'Tomasz (1 year) loses both his rows here; Luis with exactly 2 years stays because the test is >= 2.',
      alternatives: 'The same test in HAVING works if years_of_exp is added to the GROUP BY.',
      tradeoff: 'Filtering rows early in WHERE is clearer and avoids grouping rows that will be thrown away.',
      when: 'Any condition on a single row’s own values, as opposed to a group total.',
    },
    {
      line: 5,
      what: 'Makes one group per remaining candidate.',
      why: 'The score total is computed per candidate across all their rounds.',
      how: 'Meera’s three joined rows form one group; Luis’s two rows form another.',
      alternatives: 'Grouping by c.interview_id would also work here, since each candidate has their own interview.',
      tradeoff: 'Grouping by the selected key keeps the SELECT list valid and the meaning obvious.',
      when: 'Per-person totals after a one-to-many join.',
    },
    {
      line: 6,
      what: 'Keeps the groups whose round scores add up to more than 15, and ends the statement.',
      why: 'The score rule is about the total, which only exists after grouping, so it belongs in HAVING.',
      how: 'Meera totals 18 and Luis 17, so both stay; Adaeze’s 12 is dropped; Ingrid’s exactly 15 is dropped too.',
      alternatives: 'A correlated subquery in WHERE, (select sum(score) …) > 15, avoids the GROUP BY altogether.',
      tradeoff: 'HAVING keeps one join and one pass; the subquery reads closer to the English rule.',
      when: 'Filtering on an aggregate such as a total, count or average.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated subquery in WHERE',
      sql: `select c.candidate_id
from candidates c
where c.years_of_exp >= 2
  and (select sum(r.score)
       from rounds r
       where r.interview_id = c.interview_id) > 15;`,
      verdict: 'equivalent',
      explanation: 'For each experienced candidate, add up their interview’s scores in a subquery; a candidate with no rounds gets NULL, which is not > 15.',
      readability: 'Reads like the English rule and needs no GROUP BY.',
      performance: 'One subquery per candidate; fine with an index on rounds.interview_id.',
      prefer: 'This when you think in per-candidate rules; the join when you also want the totals.',
    },
    {
      name: 'Experience checked in HAVING',
      sql: `select c.candidate_id
from candidates c
join rounds r on r.interview_id = c.interview_id
group by c.candidate_id, c.years_of_exp
having c.years_of_exp >= 2 and sum(r.score) > 15;`,
      verdict: 'equivalent',
      explanation: 'Moving the experience test after grouping gives the same answer, because years_of_exp is the same on every row of a candidate’s group.',
      readability: 'Puts both rules together, but mixes a row fact with a group total.',
      performance: 'Groups inexperienced candidates before discarding them, so slightly more work.',
      prefer: 'The reference: row conditions belong in WHERE.',
    },
  ],
  debugging: [
    {
      name: 'At least 15 instead of more than 15',
      sql: `select c.candidate_id
from candidates c
join rounds r on r.interview_id = c.interview_id
where c.years_of_exp >= 2
group by c.candidate_id
having sum(r.score) >= 15;`,
      errorPattern: null,
      differsOn: ['boundaries'],
      what: 'No error, but Ingrid, whose rounds total exactly 15, is wrongly accepted.',
      where: '`having sum(r.score) >= 15`.',
      why: 'The rule is strictly more than 15; >= also lets the boundary value through.',
      diagnose: 'Add sum(r.score) to the SELECT and look for a total of exactly 15 in the result.',
      fix: 'Use > 15.',
      prevent: 'Read “more than” as >, “at least” as >=, and test a value sitting exactly on the line.',
    },
    {
      name: 'Name selected but not grouped',
      sql: `select c.candidate_id, c.name
from candidates c
join rounds r on r.interview_id = c.interview_id
where c.years_of_exp >= 2
group by r.interview_id
having sum(r.score) > 15;`,
      errorPattern: 'column "c.candidate_id" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`group by r.interview_id` while selecting c.candidate_id and c.name.',
      why: 'Every selected column must be grouped or aggregated; PostgreSQL does not see that each interview belongs to one candidate.',
      diagnose: 'The error names the first selected column that is neither grouped nor aggregated.',
      fix: 'Group by the columns you select, here c.candidate_id.',
      prevent: 'Make the GROUP BY list match the non-aggregated SELECT list.',
    },
    {
      name: 'More than two years instead of at least two',
      sql: `select c.candidate_id
from candidates c
join rounds r on r.interview_id = c.interview_id
where c.years_of_exp > 2
group by c.candidate_id
having sum(r.score) > 15;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but Luis, who has exactly two years, is wrongly rejected.',
      where: '`where c.years_of_exp > 2`.',
      why: '“At least two years” includes two; > 2 starts at three.',
      diagnose: 'Look for a qualifying candidate with exactly 2 years who is missing from the result.',
      fix: 'Use >= 2.',
      prevent: 'Translate each boundary word carefully and keep a test row on each boundary.',
    },
  ],
  experiments: [
    {
      name: 'Adaeze sits a fourth round',
      hypothesis: 'A fourth round worth 6 points lifts Adaeze from 12 to 18, so she is accepted.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into rounds (interview_id, round_id, score) values (503, 4, 6)'],
      changesResult: true,
      why: 'Her group gains a fourth row and its total moves above 15.',
      conclusion: 'HAVING sees the total of every joined row in the group, however many rounds there are.',
    },
    {
      name: 'Move the experience test into HAVING',
      hypothesis: 'Checking years_of_exp after grouping instead of before gives the same accepted list.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select c.candidate_id
from candidates c
join rounds r on r.interview_id = c.interview_id
group by c.candidate_id, c.years_of_exp
having c.years_of_exp >= 2 and sum(r.score) > 15;`,
      changesResult: false,
      why: 'Experience is identical on every row of a candidate’s group, so testing it per row or per group keeps the same candidates.',
      conclusion: 'Row conditions can live in WHERE or HAVING; WHERE is preferred because it filters earlier.',
    },
  ],
  teaching: {
    scenario: 'A logistics firm runs a multi-round interview for its analyst programme. HR wants the applicants who have enough experience and scored well enough overall to receive an offer.',
    statement: 'Return candidate_id for every candidate with at least 2 years of experience whose interview round scores add up to more than 15. Any order is accepted.',
    objective: 'Join a parent table to its detail rows, filter rows in WHERE and filter totals in HAVING.',
    assumptions: ['Each candidate has their own interview_id; no interview is shared.', 'A candidate whose interview has no rounds has no score and cannot be accepted.'],
    intuition: 'Line up each candidate with all their round scores, drop the inexperienced, add up each candidate’s scores and keep totals above 15.',
    construction: ['Start from candidates.', 'Join rounds on interview_id.', 'Keep candidates with years_of_exp >= 2.', 'Group by candidate and keep sum(score) > 15.'],
    processing: 'FROM candidates → JOIN rounds → WHERE years_of_exp >= 2 → GROUP BY candidate_id → HAVING sum(score) > 15 → SELECT candidate_id.',
    complexity: 'One join on interview_id and one grouping pass: about O(c + r) with a hash join.',
    mistakes: ['Using >= 15 instead of > 15.', 'Using > 2 instead of >= 2 for experience.', 'Selecting columns that are not in the GROUP BY.'],
    hints: ['Which condition is about one row, and which is about a total?', 'Does a total of exactly 15 pass?', 'What happens to a candidate with no rounds in an inner join?'],
    edgeCases: ['Exactly 2 years of experience: allowed.', 'A total of exactly 15: rejected.', 'A single round worth more than 15.', 'No rounds at all.', 'Nobody qualifies: empty result.'],
    postgresNotes: ['PostgreSQL insists that every selected column is grouped or aggregated (unless you group by the table’s primary key); older MySQL modes let ungrouped columns through.'],
    practice: 'Also return each accepted candidate’s name and total score, highest total first.',
  },
};
