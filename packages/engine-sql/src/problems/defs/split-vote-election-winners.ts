import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select v.candidate
from votes v
where v.candidate is not null
group by v.candidate
having sum(1.0 / (select count(*) from votes s where s.voter = v.voter and s.candidate is not null))
       >= all (select sum(1.0 / (select count(*) from votes t where t.voter = u.voter and t.candidate is not null))
               from votes u
               where u.candidate is not null
               group by u.candidate)
order by v.candidate;`;

export const splitVoteElectionWinners: SqlProblemDef = {
  id: 'split-vote-election-winners',
  title: 'Election winners when each vote is split',
  catalogueIds: ['lc2820'],
  interpreted: false,
  area: 14,
  concepts: [
    'a share per row from a correlated count',
    'SUM of fractional shares per group',
    'HAVING … >= ALL to keep every tied winner',
    'numeric division instead of integer division',
  ],
  tables: [
    {
      name: 'votes',
      meaning: 'Ballots in a residents’ association committee election. A resident may back several candidates, one row each, or abstain with a single row whose candidate is NULL. Each (voter, candidate) pair appears at most once.',
      columns: [
        { name: 'voter', type: 'varchar(40)', meaning: 'The resident casting the ballot.' },
        { name: 'candidate', type: 'varchar(40)', nullable: true, meaning: 'A candidate this resident backs; NULL when the resident chose not to vote.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Five residents split their vote between two candidates and Farah abstains: Kavya collects four halves (2.0), Rohan and Meera three halves each (1.5), so Kavya wins alone.',
      rows: {
        votes: [
          ['Asha', 'Kavya'],
          ['Asha', 'Rohan'],
          ['Bilal', 'Kavya'],
          ['Bilal', 'Meera'],
          ['Chen', 'Kavya'],
          ['Chen', 'Rohan'],
          ['Dev', 'Kavya'],
          ['Dev', 'Meera'],
          ['Esha', 'Rohan'],
          ['Esha', 'Meera'],
          ['Farah', null],
        ],
      },
    },
    {
      id: 'split-beats-raw',
      name: 'Most backers is not most votes',
      why: 'Tara and Om are each backed by three residents who split their vote between them (1.5 each), while Neel’s two backers give him whole votes (2.0); Neel wins although he has fewer backers.',
      rows: {
        votes: [
          ['Uma', 'Tara'],
          ['Uma', 'Om'],
          ['Vik', 'Tara'],
          ['Vik', 'Om'],
          ['Wasim', 'Tara'],
          ['Wasim', 'Om'],
          ['Xavi', 'Neel'],
          ['Yash', 'Neel'],
        ],
      },
    },
    {
      id: 'thirds-tie',
      name: 'A three-way split and a tie',
      why: 'Ira splits three ways (a third each), then Jai backs Arjun and Kiran backs Bina, so Arjun and Bina tie at one and a third and both must be listed; Lata abstains.',
      rows: {
        votes: [
          ['Ira', 'Arjun'],
          ['Ira', 'Bina'],
          ['Ira', 'Chitra'],
          ['Jai', 'Arjun'],
          ['Kiran', 'Bina'],
          ['Lata', null],
        ],
      },
    },
    {
      id: 'nobody-voted',
      name: 'Everyone abstained',
      why: 'Every ballot has a NULL candidate, so no candidate has any votes and the answer is empty.',
      rows: {
        votes: [
          ['Mohan', null],
          ['Nila', null],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['candidate'],
      rows: [['Kavya']],
    },
    'split-beats-raw': {
      columns: ['candidate'],
      rows: [['Neel']],
    },
    'thirds-tie': {
      columns: ['candidate'],
      rows: [['Arjun'], ['Bina']],
    },
    'nobody-voted': {
      columns: ['candidate'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the winning candidate names.',
      why: 'The answer is a list of winners, possibly more than one when totals tie.',
      how: 'In the sample only Kavya survives the HAVING test.',
      alternatives: 'Adding the total as a second column would show why each candidate won, but it is not asked for.',
      tradeoff: 'Returning only the name keeps the output to the single column requested.',
      when: 'Reports that name the top group or groups.',
    },
    {
      line: 2,
      what: 'Reads every ballot row, calling the table `v`.',
      why: 'Each row is one backing of one candidate by one resident.',
      how: 'Eleven rows in the sample, one of them Farah’s abstention.',
      alternatives: 'There is only one table; the shares come from looking at the same table again.',
      tradeoff: 'Working row by row lets each backing carry its own share.',
      when: 'Any tally where each row contributes a weight.',
    },
    {
      line: 3,
      what: 'Ignores abstentions, the rows whose candidate is NULL.',
      why: 'A NULL candidate is a resident who chose not to vote; it gives nobody a vote.',
      how: 'Farah’s row is removed, leaving ten backings for Kavya, Rohan and Meera.',
      alternatives: 'Leaving it in would create a NULL “candidate” group, which could even win.',
      tradeoff: 'Filtering early keeps NULL out of every later step.',
      when: 'Whenever NULL means “no value” rather than a category.',
    },
    {
      line: 4,
      what: 'Makes one group per candidate.',
      why: 'Votes are totalled per candidate.',
      how: 'Kavya’s group holds four rows: from Asha, Bilal, Chen and Dev.',
      alternatives: 'Grouping by voter first would give ballots, not candidate totals.',
      tradeoff: 'One grouping level is enough because each row already knows its share.',
      when: 'Any total per category, such as votes per candidate.',
    },
    {
      line: 5,
      what: 'Adds up each backing’s share: one vote divided by how many candidates that voter backed.',
      why: 'Each resident has exactly one vote, split equally over their choices.',
      how: 'Asha backed 2 candidates, so her row for Kavya is worth 1.0 / 2 = 0.5; Kavya’s four halves make 2.0.',
      alternatives: 'A window, 1.0 / count(*) over (partition by voter), computes the same share without a subquery.',
      tradeoff: 'The correlated count is drawable step by step; the window is shorter and faster.',
      when: 'Weighting rows by the size of the group they belong to.',
    },
    {
      line: 6,
      what: 'Requires the candidate’s total to be at least every candidate’s total.',
      why: 'The winner has the highest total, and every candidate tied at the top is a winner.',
      how: 'Kavya’s 2.0 is ≥ 2.0, 1.5 and 1.5, so she passes; Rohan’s 1.5 is not ≥ 2.0.',
      alternatives: '= (select max(total) …) would need a derived table or CTE to compute the totals first.',
      tradeoff: '>= ALL keeps the reference a single SELECT at the cost of repeating the share expression.',
      when: 'Keeping the maximum group, ties included, without window functions.',
    },
    {
      line: 7,
      what: 'Reads the ballots again for the comparison list.',
      why: 'The list of all candidates’ totals must be computed independently of the current group.',
      how: 'All eleven sample rows are read again as `u`.',
      alternatives: 'A CTE holding the totals would let both sides read one computed list.',
      tradeoff: 'Repeating the work is cheap at this size and keeps the query drawable.',
      when: 'A subquery that recomputes a per-group figure for comparison.',
    },
    {
      line: 8,
      what: 'Skips abstentions in the comparison list too.',
      why: 'Otherwise a NULL group would appear in the list and its total would be compared.',
      how: 'Farah’s row is dropped again, so the list has three totals: 2.0, 1.5 and 1.5.',
      alternatives: 'The NULL group’s total would usually be small, but relying on that is fragile.',
      tradeoff: 'Both sides must filter the same way to compare like with like.',
      when: 'Whenever a subquery must mirror the outer query’s rules.',
    },
    {
      line: 9,
      what: 'Groups the comparison rows per candidate, giving one total each.',
      why: 'ALL compares against one value per candidate.',
      how: 'Kavya 2.0, Rohan 1.5, Meera 1.5 in the sample.',
      alternatives: 'max() over those totals would need a derived table, since aggregates cannot be nested directly.',
      tradeoff: 'Returning the full list and using ALL avoids nesting aggregates.',
      when: 'Comparing a group with all other groups.',
    },
    {
      line: 10,
      what: 'Sorts winners alphabetically and ends the statement.',
      why: 'The question asks for ascending candidate order.',
      how: 'In thirds-tie, Arjun comes before Bina.',
      alternatives: 'Ordering by total would be meaningless since every winner has the same total.',
      tradeoff: 'Candidate names are unique after grouping, so the order is fully determined.',
      when: 'Every answer whose row order is part of the specification.',
    },
  ],
  alternatives: [
    {
      name: 'Window share and CTE totals',
      sql: `with shares as (
  select candidate, 1.0 / count(*) over (partition by voter) as share
  from votes
  where candidate is not null
),
totals as (
  select candidate, sum(share) as total
  from shares
  group by candidate
)
select candidate
from totals
where total = (select max(total) from totals)
order by candidate;`,
      verdict: 'equivalent',
      explanation: 'The window counts each voter’s choices once per row, the CTE totals shares per candidate, and the final step keeps the candidates equal to the maximum.',
      readability: 'Each step has a name and does one thing.',
      performance: 'One sort for the window and two small groupings; better than a subquery per row on large data.',
      prefer: 'This in real work; the reference when every step must be drawn.',
    },
    {
      name: 'Counting backers, not votes',
      sql: `select v.candidate
from votes v
where v.candidate is not null
group by v.candidate
having count(*) >= all (select count(*) from votes u where u.candidate is not null group by u.candidate)
order by v.candidate;`,
      verdict: 'differs',
      differsOn: ['split-beats-raw'],
      explanation: 'Counting rows treats every backing as a whole vote, so a candidate shared by many split ballots beats one with fewer, undivided supporters.',
      readability: 'Shorter and simpler.',
      performance: 'Cheaper: no per-row subquery.',
      prefer: 'The reference: the rules split each vote.',
    },
  ],
  debugging: [
    {
      name: 'Integer division of the share',
      sql: `select v.candidate
from votes v
where v.candidate is not null
group by v.candidate
having sum(1 / (select count(*) from votes s where s.voter = v.voter and s.candidate is not null))
       >= all (select sum(1 / (select count(*) from votes t where t.voter = u.voter and t.candidate is not null))
               from votes u
               where u.candidate is not null
               group by u.candidate)
order by v.candidate;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but every split share becomes 0, so only whole votes count.',
      where: '`1 / (select count(*) …)` on lines 5 and 6.',
      why: 'In PostgreSQL integer / integer drops the fraction: 1 / 2 is 0. In the sample every total is 0 and all three candidates “tie”.',
      diagnose: 'Select the share alone and see 0 wherever a voter backed two candidates.',
      fix: 'Write 1.0 / count(*) so the division is numeric.',
      prevent: 'Make one side of every division non-integer when fractions matter.',
    },
    {
      name: 'Window function inside SUM',
      sql: `select candidate, sum(1.0 / count(*) over (partition by voter)) as total
from votes
where candidate is not null
group by candidate
order by candidate;`,
      errorPattern: 'aggregate function calls cannot contain window function calls',
      what: 'PostgreSQL refuses the statement.',
      where: '`sum(1.0 / count(*) over (partition by voter))`.',
      why: 'Window functions run after grouping, so their results cannot be fed into an aggregate of the same query level (in HAVING PostgreSQL refuses them outright).',
      diagnose: 'The message says aggregate calls cannot contain window function calls.',
      fix: 'Compute the share in an earlier step (a CTE or derived table), or with a correlated subquery as the reference does.',
      prevent: 'Remember the order: WHERE, GROUP BY, aggregates, HAVING, then windows.',
    },
  ],
  experiments: [
    {
      name: 'Farah votes for Meera',
      hypothesis: 'If the abstaining Farah backs Meera alone, Meera reaches 2.5 and overtakes Kavya.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: [
        "delete from votes where voter = 'Farah'",
        "insert into votes (voter, candidate) values ('Farah', 'Meera')",
      ],
      why: 'Meera already had 1.5; a whole vote from a single-choice ballot adds 1.0.',
      conclusion: 'A whole vote weighs as much as two halves, so undivided support can decide an election.',
      changesResult: true,
    },
    {
      name: 'Another resident abstains',
      hypothesis: 'Adding a NULL ballot for a new resident changes nothing.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into votes (voter, candidate) values ('Gopal', null)"],
      why: 'Rows with a NULL candidate are filtered out on both sides of the comparison.',
      conclusion: 'Abstentions are recorded but carry no weight.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A residents’ association elects its committee chair. Each resident may back several candidates, and their single vote is shared equally among them; some residents abstain.',
    statement: 'Each voter has one vote. A voter who backs n candidates gives each of them 1/n of a vote; a row with a NULL candidate is a voter who abstained. Return the candidate or candidates with the highest total, ordered by candidate ascending.',
    objective: 'Weight each row by its voter’s number of choices, total per candidate, and keep every candidate tied at the top.',
    assumptions: [
      'A NULL candidate means the voter abstained; such a voter has no other rows.',
      'Shares are exact fractions; the data avoids ties that would only hold after rounding (MySQL’s 1/3 keeps 4 decimals).',
      'Ties are all returned.',
    ],
    intuition: 'Turn each backing into a fraction of a vote: one divided by how many candidates the same voter backed. Then it is an ordinary sum per candidate and a “keep the maximum” filter.',
    construction: [
      'Drop rows with a NULL candidate.',
      'For each row, compute 1.0 / (number of non-NULL rows for that voter).',
      'Sum the shares per candidate.',
      'Keep candidates whose total is ≥ every total, and sort by name.',
    ],
    processing: 'FROM votes → WHERE candidate is not null → GROUP BY candidate → SUM(share from a correlated count) → HAVING total ≥ ALL (totals) → SELECT candidate → ORDER BY candidate.',
    complexity: 'The correlated count runs per row: O(n²) without an index on voter; the window version is O(n log n).',
    mistakes: [
      'Counting backers instead of summing shares.',
      'Integer division, turning every half vote into 0.',
      'Forgetting to drop NULL candidates, creating a phantom candidate.',
      'Returning only one winner when there is a tie.',
    ],
    hints: [
      'What is one backing worth if its voter backed three candidates?',
      'What does 1 / 2 give in PostgreSQL?',
      'How do you keep every candidate equal to the best total?',
    ],
    edgeCases: [
      'A voter who abstains: no votes for anyone.',
      'A three-way split that still produces a tie.',
      'More backers but fewer votes.',
      'Everyone abstained: empty.',
    ],
    postgresNotes: [
      'PostgreSQL integer / integer truncates (1 / 2 = 0); MySQL returns a decimal. Write 1.0 / count(*).',
      'A composite primary key cannot contain NULL in PostgreSQL, so this table has no primary key; the (voter, candidate) pair is unique by convention.',
      'Window functions cannot appear inside an aggregate at the same level in either database.',
    ],
    practice: 'Also return each winner’s total, rounded to two decimals.',
  },
};
