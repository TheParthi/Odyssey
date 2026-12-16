import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.name
from candidate c
join vote v on v.candidate_id = c.id
group by c.id, c.name
order by count(*) desc
limit 1;`;

export const mostVotedCandidate: SqlProblemDef = {
  id: 'most-voted-candidate',
  title: 'The candidate with the most votes',
  catalogueIds: ['lc574'],
  interpreted: false,
  area: 9,
  concepts: ['count votes per candidate with JOIN and GROUP BY', 'group by the key, not the name', 'ORDER BY an aggregate with LIMIT 1', 'inner join drops candidates with no votes'],
  tables: [
    {
      name: 'candidate',
      meaning: 'People standing for chair of a housing co-operative’s committee.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Candidate number on the ballot.' },
        { name: 'name', type: 'text', meaning: 'The candidate’s name; two candidates can share a name.' },
      ],
    },
    {
      name: 'vote',
      meaning: 'Ballots cast in the election, one row per ballot.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Ballot number.' },
        { name: 'candidate_id', type: 'integer', references: 'candidate.id', meaning: 'The candidate this ballot was cast for.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Six ballots: Tomas Kral gets 3, Ravi Menon 2, Ines Duarte 1 and Hana Sato none, so Tomas Kral wins.',
      rows: {
        candidate: [
          [1, 'Ines Duarte'],
          [2, 'Tomas Kral'],
          [3, 'Ravi Menon'],
          [4, 'Hana Sato'],
        ],
        vote: [
          [101, 2],
          [102, 3],
          [103, 2],
          [104, 1],
          [105, 2],
          [106, 3],
        ],
      },
    },
    {
      id: 'same-name',
      name: 'Two candidates share a name',
      why: 'Two different people called Ana Silva get 2 votes each and Joel Park gets 3. Joel wins; adding the two Anas together would wrongly give 4.',
      rows: {
        candidate: [
          [1, 'Ana Silva'],
          [2, 'Ana Silva'],
          [3, 'Joel Park'],
        ],
        vote: [
          [201, 1],
          [202, 3],
          [203, 2],
          [204, 1],
          [205, 3],
          [206, 2],
          [207, 3],
        ],
      },
    },
    {
      id: 'no-votes',
      name: 'Ballot box still empty',
      why: 'Candidates are registered but nobody has voted yet, so there is no winner and the answer is empty.',
      rows: {
        candidate: [
          [1, 'Lea Brandt'],
          [2, 'Omar Haddad'],
        ],
        vote: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['name'],
      rows: [['Tomas Kral']],
    },
    'same-name': {
      columns: ['name'],
      rows: [['Joel Park']],
    },
    'no-votes': {
      columns: ['name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns only the winning candidate’s name.',
      why: 'The question asks for the name, not the number of votes.',
      how: 'In the sample the single row returned is Tomas Kral.',
      alternatives: 'Adding count(*) as votes would show the margin too.',
      tradeoff: 'A count column helps checking but is not part of the answer.',
      when: 'Reports that name a single winner.',
    },
    {
      line: 2,
      what: 'Reads the candidates, calling the table c.',
      why: 'The name lives in candidate; vote only holds a candidate number.',
      how: 'Four candidates in the sample, numbered 1 to 4.',
      alternatives: 'Starting from vote and joining candidate gives the same rows.',
      tradeoff: 'Which side comes first does not matter for an inner join.',
      when: 'Any count that must be reported with a label from another table.',
    },
    {
      line: 3,
      what: 'Pairs each candidate with every ballot cast for them.',
      why: 'Counting a candidate’s rows after the join counts their votes.',
      how: 'Tomas Kral (2) pairs with ballots 101, 103 and 105; Hana Sato has no ballots and drops out.',
      alternatives: 'A LEFT JOIN would keep Hana Sato with one NULL row.',
      tradeoff: 'The inner join is right here: a candidate with no votes cannot win.',
      when: 'Counting child rows per parent when parents with none are irrelevant.',
    },
    {
      line: 4,
      what: 'Makes one group per candidate number, carrying the name along.',
      why: 'Two candidates may share a name, so the number is what identifies a person.',
      how: 'In the same-name case the two Ana Silvas stay separate groups of 2 votes each.',
      alternatives: 'Grouping by name alone would merge the two Anas into one group of 4.',
      tradeoff: 'Adding name to the grouping costs nothing since id already decides it.',
      when: 'Always group by a key when labels are not unique.',
    },
    {
      line: 5,
      what: 'Puts the candidate with the most ballots first.',
      why: 'The winner is the group with the largest count.',
      how: 'The sample counts are 3, 2 and 1, so Tomas Kral’s group comes first.',
      alternatives: 'Comparing with a subquery holding max(count) avoids sorting.',
      tradeoff: 'A sort is simple; ties would need a tie-break, but the data guarantees none.',
      when: 'Top-1 questions with a guaranteed unique winner.',
    },
    {
      line: 6,
      what: 'Keeps only the first row and ends the statement.',
      why: 'Only the single winner is wanted.',
      how: 'Ravi Menon and Ines Duarte are cut off, leaving Tomas Kral.',
      alternatives: 'FETCH FIRST 1 ROW ONLY is the standard SQL spelling.',
      tradeoff: 'LIMIT 1 would hide a tie silently; it is safe only because ties cannot occur.',
      when: 'Picking one top row after an ORDER BY.',
    },
  ],
  alternatives: [
    {
      name: 'Winner id from a subquery',
      sql: `select c.name
from candidate c
where c.id = (select v.candidate_id
              from vote v
              group by v.candidate_id
              order by count(*) desc
              limit 1);`,
      verdict: 'equivalent',
      explanation: 'The subquery finds the winning candidate number from the ballots alone; the outer query looks up the name. With no ballots the subquery is NULL and nothing matches.',
      readability: 'Separates “who won” from “what is their name”.',
      performance: 'Groups only the vote table, then one key lookup.',
      prefer: 'Either; this one when the name lookup is an afterthought.',
    },
    {
      name: 'Grouping by name',
      sql: `select c.name
from candidate c
join vote v on v.candidate_id = c.id
group by c.name
order by count(*) desc
limit 1;`,
      verdict: 'differs',
      differsOn: ['same-name'],
      explanation: 'Two different people with the same name are counted as one, so their votes are added together.',
      readability: 'Looks simpler and works until two candidates share a name.',
      performance: 'The same.',
      prefer: 'The reference: group by the candidate’s id.',
    },
  ],
  debugging: [
    {
      name: 'MySQL-style LIMIT offset, count',
      sql: `select c.name
from candidate c
join vote v on v.candidate_id = c.id
group by c.id, c.name
order by count(*) desc
limit 0, 1;`,
      errorPattern: 'LIMIT #,# syntax is not supported',
      what: 'PostgreSQL refuses the statement.',
      where: '`limit 0, 1`.',
      why: 'MySQL’s LIMIT offset, count form does not exist in PostgreSQL, which writes LIMIT count OFFSET offset.',
      diagnose: 'A “LIMIT #,# syntax is not supported” error, with a hint to use separate LIMIT and OFFSET.',
      fix: 'Write `limit 1` (or `limit 1 offset 0`).',
      prevent: 'Use LIMIT and OFFSET as separate keywords.',
    },
    {
      name: 'LEFT JOIN with count(*)',
      sql: `select c.name
from candidate c
left join vote v on v.candidate_id = c.id
group by c.id, c.name
order by count(*) desc
limit 1;`,
      errorPattern: null,
      differsOn: ['no-votes'],
      what: 'No error, but before anyone votes a candidate is still declared the winner.',
      where: 'The LEFT JOIN combined with count(*).',
      why: 'A candidate with no ballots keeps one NULL row, and count(*) counts it as 1.',
      diagnose: 'An empty ballot box returns a name.',
      fix: 'Use an inner join, or count(v.id) which ignores the NULL row.',
      prevent: 'After a LEFT JOIN, count a column from the right-hand table, never *.',
    },
  ],
  experiments: [
    {
      name: 'Two late ballots for Ravi Menon',
      hypothesis: 'Two more votes take Ravi Menon from 2 to 4 and past Tomas Kral’s 3.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into vote (id, candidate_id) values (107, 3), (108, 3)'],
      changesResult: true,
      why: 'Ravi Menon’s group now has 4 rows, the largest count.',
      conclusion: 'The winner is whichever group sorts first by count; nothing else is fixed.',
    },
    {
      name: 'Add a name tie-break',
      hypothesis: 'Adding c.name to the ORDER BY changes nothing, because the winner is unique.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select c.name
from candidate c
join vote v on v.candidate_id = c.id
group by c.id, c.name
order by count(*) desc, c.name
limit 1;`,
      changesResult: false,
      why: 'Tomas Kral has strictly more votes than anyone, so the tie-break is never consulted.',
      conclusion: 'A tie-break only matters when counts are equal; adding one is a cheap guard.',
    },
  ],
  teaching: {
    scenario: 'A housing co-operative elected a committee chair. The returning officer has the candidate list and the ballots and must announce the winner’s name.',
    statement: 'Return the name of the candidate who received the most votes, in a column named name. The data guarantees exactly one candidate has the highest count.',
    objective: 'Count child rows per parent with JOIN and GROUP BY, then keep the top group with ORDER BY and LIMIT.',
    assumptions: ['Exactly one candidate has the most votes whenever there are votes.', 'Every ballot refers to an existing candidate.', 'With no ballots at all there is no winner, so the answer is empty.'],
    intuition: 'Attach each ballot to its candidate, count ballots per candidate, sort the counts from high to low and keep the first.',
    construction: ['Join candidate to vote on the candidate number.', 'Group by candidate id (and name).', 'Order by count(*) descending.', 'Keep one row and return the name.'],
    processing: 'FROM candidate JOIN vote → GROUP BY c.id, c.name → COUNT(*) per group → ORDER BY count DESC → LIMIT 1 → SELECT name.',
    complexity: 'One join and one grouping pass over the ballots, then a sort of the candidates: about O(v + c log c).',
    mistakes: ['Grouping by name when names repeat.', 'A LEFT JOIN with count(*) that gives vote-less candidates 1.', 'MySQL’s LIMIT 0, 1 syntax.'],
    hints: ['Which column identifies a person: id or name?', 'What does count(*) give for a LEFT JOIN row of NULLs?', 'How do you keep only the top row after sorting?'],
    edgeCases: ['Two candidates with the same name.', 'A candidate with no votes.', 'No votes at all: empty.'],
    postgresNotes: ['MySQL LIMIT a, b becomes LIMIT b OFFSET a in PostgreSQL.', 'Output column names with capitals or spaces need double quotes in PostgreSQL, which folds unquoted names to lower case; candidateId becomes candidate_id here.'],
    practice: 'Change the query to return every candidate tied for the most votes, in case the guarantee were dropped.',
  },
};
