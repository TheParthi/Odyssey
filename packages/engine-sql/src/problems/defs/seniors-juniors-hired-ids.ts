import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.employee_id
from candidates c
where (select sum(p.salary)
       from candidates p
       where p.experience = c.experience
         and p.salary <= c.salary)
      + case when c.experience = 'Junior'
             then coalesce((select sum(s.salary)
                            from candidates s
                            where s.experience = 'Senior'
                              and (select sum(t.salary)
                                   from candidates t
                                   where t.experience = 'Senior'
                                     and t.salary <= s.salary) <= 70000), 0)
             else 0
        end
      <= 70000;`;

export const seniorsJuniorsHiredIds: SqlProblemDef = {
  id: 'seniors-juniors-hired-ids',
  title: 'Which seniors and juniors a fixed budget hires',
  catalogueIds: ['lc2010'],
  interpreted: false,
  area: 14,
  concepts: ['running total as a correlated SUM', 'greedy cheapest-first selection', 'a second round funded by what the first left', 'nested correlated subqueries'],
  tables: [
    {
      name: 'candidates',
      meaning: 'Applicants a robotics lab could take on this year, with the salary each asks for. No two applicants ask for the same salary.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Applicant number.' },
        { name: 'experience', type: 'text', meaning: "Seniority level: 'Senior' or 'Junior' (an ENUM in the MySQL original)." },
        { name: 'salary', type: 'integer', meaning: 'Salary the applicant asks for, in dollars; unique across all applicants.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Seniors 11, 12 and 14 cost 19000 + 23500 + 26000 = 68500, and senior 13 at 31000 does not fit. The 1500 left buys junior 22 at 900 but not junior 21 at 1200.',
      rows: {
        candidates: [
          [11, 'Senior', 19000],
          [12, 'Senior', 23500],
          [13, 'Senior', 31000],
          [14, 'Senior', 26000],
          [21, 'Junior', 1200],
          [22, 'Junior', 900],
          [23, 'Junior', 2500],
        ],
      },
    },
    {
      id: 'no-senior-fits',
      name: 'No senior fits, juniors fill the budget exactly',
      why: 'Every senior asks more than 70000, so none is hired and the juniors get the whole budget: 15000 + 25000 + 30000 is exactly 70000, so all three are hired.',
      rows: {
        candidates: [
          [31, 'Senior', 72000],
          [32, 'Senior', 80000],
          [41, 'Junior', 30000],
          [42, 'Junior', 25000],
          [43, 'Junior', 15000],
        ],
      },
    },
    {
      id: 'nobody-affordable',
      name: 'Nobody is affordable',
      why: 'The only senior asks 75000 and the only junior 70500, both above the 70000 budget, so nobody is hired and the answer is empty.',
      rows: {
        candidates: [
          [51, 'Senior', 75000],
          [61, 'Junior', 70500],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id'],
      rows: [[11], [12], [14], [22]],
    },
    'no-senior-fits': {
      columns: ['employee_id'],
      rows: [[41], [42], [43]],
    },
    'nobody-affordable': {
      columns: ['employee_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number of every hired applicant, senior or junior.',
      why: 'The question asks for the ids of everyone the budget pays for, in one column.',
      how: 'In the sample the result is 11, 12, 14 and 22.',
      alternatives: 'Adding c.experience would label each hire, but the answer must be one column.',
      tradeoff: 'One column matches the asked output exactly.',
      when: 'Listing the members of a selected set by key.',
    },
    {
      line: 2,
      what: 'Reads every applicant, calling the table c.',
      why: 'Each applicant is tested on their own: hired or not.',
      how: 'Seven applicants in the sample: four seniors and three juniors.',
      alternatives: 'Two queries, one per level, stacked with UNION ALL, would split the work by level.',
      tradeoff: 'One query with a per-row test keeps it a single SELECT the trace can draw.',
      when: 'Selecting rows from one table by a rule that looks at other rows.',
    },
    {
      line: 3,
      what: 'Opens the test: the running cost up to and including this applicant, within their level.',
      why: 'Cheapest-first hiring means a candidate is hired exactly when the cheaper ones plus them still fit.',
      how: 'For senior 14 (26000) the cheaper-or-equal seniors are 11, 12 and 14 themselves: 68500.',
      alternatives: 'sum(salary) over (partition by experience order by salary) computes the same running total in one pass.',
      tradeoff: 'The correlated sum is drawable but re-reads the table per row; the window is faster but not drawn.',
      when: 'Running totals where window functions are not available or not wanted.',
    },
    {
      line: 4,
      what: 'Looks through the applicants again, calling this copy p (for “priced no higher”).',
      why: 'The running total needs every applicant priced at or below the one being tested.',
      how: 'For junior 21 the copy p offers all seven applicants to the filters below.',
      alternatives: 'A self-join of c to p with GROUP BY c.employee_id would compute the same sums.',
      tradeoff: 'The subquery keeps one output row per applicant without a GROUP BY.',
      when: 'Comparing each row with the rest of its own table.',
    },
    {
      line: 5,
      what: 'Keeps only applicants at the same level as the one being tested.',
      why: 'Seniors and juniors are hired in separate rounds with separate running totals.',
      how: 'For junior 21 only juniors 21, 22 and 23 pass.',
      alternatives: "Hard-coding 'Senior' and 'Junior' in two separate subqueries works too, but repeats the logic.",
      tradeoff: 'Matching on c.experience lets one subquery serve both levels.',
      when: 'Per-group running totals inside one table.',
    },
    {
      line: 6,
      what: 'Keeps only applicants who ask for no more than this one, so the sum is the running total.',
      why: 'Salaries are unique, so salary alone orders applicants without ties.',
      how: 'For junior 21 at 1200, juniors 22 (900) and 21 (1200) pass: 2100.',
      alternatives: 'With duplicate salaries, (p.salary, p.employee_id) <= (c.salary, c.employee_id) would be needed.',
      tradeoff: 'Relying on unique salaries keeps the test short; the pair form is safer for real data.',
      when: 'Cumulative sums over a strictly ordered key.',
    },
    {
      line: 7,
      what: 'Adds, for juniors only, what the hired seniors already cost.',
      why: 'Juniors are paid from what the seniors leave, so a junior’s running cost starts at the senior spend.',
      how: 'In the sample the seniors cost 68500, so junior 22’s test is 68500 + 900 = 69400.',
      alternatives: 'Subtracting the senior spend from 70000 for juniors is the same comparison.',
      tradeoff: 'Adding to the left side keeps a single <= 70000 test for both levels.',
      when: 'A second round funded by what the first round left.',
    },
    {
      line: 8,
      what: 'Computes the senior spend, or 0 when no senior is hired.',
      why: 'If no senior fits, the sum below is NULL and must become 0 or every junior would fail.',
      how: 'In the no-senior-fits case no senior qualifies, the sum is NULL and coalesce turns it into 0.',
      alternatives: 'A CTE that computes the spend once would avoid repeating it per junior.',
      tradeoff: 'The inline subquery stays a single SELECT; the CTE is cheaper but not drawn.',
      when: 'Using an aggregate that may find no rows in arithmetic.',
    },
    {
      line: 9,
      what: 'Looks through the applicants for the senior spend, calling this copy s.',
      why: 'The spend is the total salary of the seniors who are hired.',
      how: 'In the sample s offers all seven applicants to the filters below.',
      alternatives: 'Reading a precomputed list of hired seniors would need a CTE or a view.',
      tradeoff: 'Recomputing from the table keeps everything in one statement.',
      when: 'An aggregate over a subset defined by another rule.',
    },
    {
      line: 10,
      what: 'Keeps only seniors for the spend.',
      why: 'Only seniors are paid in the first round.',
      how: 'Seniors 11, 12, 13 and 14 pass in the sample.',
      alternatives: "experience <> 'Junior' is the same while there are only two levels.",
      tradeoff: 'Naming the level directly stays correct if a third level appears.',
      when: 'Restricting an aggregate to one category.',
    },
    {
      line: 11,
      what: 'Keeps a senior only if their own running total fits the budget, i.e. they are hired.',
      why: 'The spend must count only hired seniors, not every senior.',
      how: 'Senior 13’s running total is 99500, so it is excluded; 11, 12 and 14 stay and sum to 68500.',
      alternatives: 'max(running total) within budget gives the same spend when a window is available.',
      tradeoff: 'Nesting the running total inside the spend is the drawable way to say “hired seniors”.',
      when: 'An aggregate over the rows that pass a running-total test.',
    },
    {
      line: 12,
      what: 'Looks through the applicants once more for that senior’s running total, calling this copy t.',
      why: 'Each senior’s running total is the sum of seniors priced at or below them.',
      how: 'For senior 14, t supplies seniors 11, 12 and 14.',
      alternatives: 'A window running total would avoid this third copy of the table.',
      tradeoff: 'The nesting is deep but each layer asks one simple question.',
      when: 'Nested correlated subqueries.',
    },
    {
      line: 13,
      what: 'Keeps only seniors in that inner running total.',
      why: 'Senior running totals never include juniors.',
      how: 'For senior 12 only seniors are considered: 11 and 12.',
      alternatives: 'Matching t.experience = s.experience would be equivalent, since s is always a senior here.',
      tradeoff: 'Writing the literal makes the senior round explicit.',
      when: 'Per-category cumulative sums.',
    },
    {
      line: 14,
      what: 'Keeps seniors priced at or below the senior being checked; the sum is compared with 70000 on the line above.',
      why: 'This closes the running total for senior s, which decides whether s is hired.',
      how: 'For senior 12: 19000 + 23500 = 42500, within 70000, so 12 counts toward the spend.',
      alternatives: 'With duplicate salaries a tiebreaker on employee_id would be needed here too.',
      tradeoff: 'Unique salaries keep this comparison short and correct.',
      when: 'Closing a correlated running-total test.',
    },
    {
      line: 15,
      what: 'Adds nothing for seniors, whose round comes first.',
      why: 'Seniors are hired first, so nothing has been spent before them.',
      how: 'Senior 14’s test is just 68500 + 0 <= 70000.',
      alternatives: 'Leaving out ELSE would give NULL for seniors, and NULL <= 70000 is not true, so no senior would be hired.',
      tradeoff: 'An explicit 0 keeps the arithmetic defined for every row.',
      when: 'CASE expressions used inside arithmetic.',
    },
    {
      line: 16,
      what: 'Closes the CASE that adds the senior spend for juniors.',
      why: 'The CASE value is added to the applicant’s own running total.',
      how: 'Juniors get 68500 added in the sample; seniors get 0.',
      alternatives: 'Two OR-ed conditions, one per level, could replace the CASE.',
      tradeoff: 'One CASE keeps one comparison against the budget.',
      when: 'Adding a level-dependent offset.',
    },
    {
      line: 17,
      what: 'Hires the applicant when the total stays within the 70000 budget, and ends the statement.',
      why: 'Spending the budget exactly is allowed; going over it is not.',
      how: 'Junior 22: 69400 fits. Junior 21: 68500 + 2100 = 70600 does not. In the edge case the third junior lands on exactly 70000 and is hired.',
      alternatives: 'A strict < 70000 would refuse a hire that uses the budget to the last dollar.',
      tradeoff: 'Inclusive <= matches “fits in the budget”.',
      when: 'Budget tests where spending everything is allowed.',
    },
  ],
  alternatives: [
    {
      name: 'Running totals with window functions',
      sql: `with senior_run as (
  select employee_id, sum(salary) over (order by salary) as running_total
  from candidates
  where experience = 'Senior'
),
senior_hired as (
  select employee_id, running_total
  from senior_run
  where running_total <= 70000
),
junior_run as (
  select employee_id, sum(salary) over (order by salary) as running_total
  from candidates
  where experience = 'Junior'
)
select employee_id from senior_hired
union all
select employee_id
from junior_run
where running_total <= 70000 - (select coalesce(max(running_total), 0) from senior_hired);`,
      verdict: 'equivalent',
      explanation: 'A window SUM gives each candidate’s running total in one pass per level; the largest senior total that fits is what the seniors spent.',
      readability: 'Each step is named and reads like the hiring story.',
      performance: 'One sort per level instead of a subquery per row: much faster on large pools.',
      prefer: 'This in production; the reference when you want the trace to draw it.',
    },
    {
      name: 'First come, first served',
      sql: `select c.employee_id
from candidates c
where (select sum(p.salary)
       from candidates p
       where p.experience = c.experience
         and p.employee_id <= c.employee_id)
      + case when c.experience = 'Junior'
             then coalesce((select sum(s.salary)
                            from candidates s
                            where s.experience = 'Senior'
                              and (select sum(t.salary)
                                   from candidates t
                                   where t.experience = 'Senior'
                                     and t.employee_id <= s.employee_id) <= 70000), 0)
             else 0
        end
      <= 70000;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Hiring in application order instead of cheapest first spends the budget on whoever applied first: in the sample senior 13 at 31000 blocks the cheaper senior 14, so only two seniors are hired and all three juniors fit. In the other cases id order happens to match the outcome.',
      readability: 'Identical shape; only the ordering column changes.',
      performance: 'The same.',
      prefer: 'The reference: the rule is to take the cheapest remaining candidate each time.',
    },
  ],
  debugging: [
    {
      name: 'Juniors ignore what the seniors spent',
      sql: `select c.employee_id
from candidates c
where (select sum(p.salary)
       from candidates p
       where p.experience = c.experience
         and p.salary <= c.salary) <= 70000;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but too many juniors are hired: all three in the sample.',
      where: 'The test compares each junior’s running total with 70000 directly.',
      why: 'The budget is shared; juniors can only use what is left after the seniors.',
      diagnose: 'Add up the salaries of everyone returned and see that it is more than 70000.',
      fix: 'Add the hired seniors’ total to each junior’s running total before comparing.',
      prevent: 'When rounds share a budget, carry the remainder from one round into the next.',
    },
    {
      name: 'Level written in double quotes',
      sql: `select employee_id
from candidates
where experience = "Senior";`,
      errorPattern: 'column "Senior" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`"Senior"` in double quotes.',
      why: 'In PostgreSQL double quotes name an identifier such as a column; text values need single quotes. MySQL accepts both by default.',
      diagnose: 'A “column "Senior" does not exist” error, naming your value as if it were a column.',
      fix: "Write 'Senior' with single quotes.",
      prevent: 'Single quotes for values, double quotes only for unusual identifiers.',
    },
  ],
  experiments: [
    {
      name: 'Senior 13 lowers the asking salary',
      hypothesis: 'If senior 13 asks 25000 instead of 31000, they become the third cheapest senior and push senior 14 out of the budget.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update candidates set salary = 25000 where employee_id = 13'],
      changesResult: true,
      why: 'Seniors in order are now 19000, 23500, 25000 (67500) and 26000 (93500), so 13 replaces 14. 2500 is left, enough for juniors 22 and 21 (2100) but not 23.',
      conclusion: 'Cheapest-first means one price change reshuffles who is hired in both rounds.',
    },
    {
      name: 'Running totals laid side by side',
      hypothesis: 'Showing each applicant’s running total within their level explains every hire decision.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select c.employee_id, c.experience, c.salary,
       (select sum(p.salary)
        from candidates p
        where p.experience = c.experience
          and p.salary <= c.salary) as running_total
from candidates c
order by c.experience desc, c.salary;`,
      changesResult: true,
      why: 'Seniors show 19000, 42500, 68500 and 99500; juniors 900, 2100 and 4600. Only the junior at 900 fits in the 1500 the seniors left.',
      conclusion: 'The running total is the whole idea: everything else is comparing it with the right budget.',
    },
  ],
  teaching: {
    scenario: 'A robotics lab has 70000 dollars for new staff. It hires the cheapest senior engineers one by one until the next would not fit, then does the same with juniors using whatever money is left.',
    statement: 'With a budget of 70000, hire seniors cheapest first while the next one still fits, then hire juniors cheapest first from the remaining money. Return the employee_id of every hired applicant, in any order. Salaries are unique.',
    objective: 'Express a greedy cheapest-first selection as a running-total test, carrying the leftover budget from the first round into the second.',
    assumptions: ['Salaries are unique, so “cheapest remaining” is never a tie.', 'Spending exactly 70000 is allowed.', 'Because candidates are taken cheapest first, stopping at the first one who does not fit and skipping them give the same result: everyone after them costs more.'],
    intuition: 'Sort each level by salary and keep a running bill; a candidate is hired when the bill up to them fits. Juniors start their bill at whatever the seniors cost.',
    construction: ['For each applicant, sum the salaries of their level priced at or below them.', 'For juniors, add the hired seniors’ total (0 if none).', 'Keep applicants whose total is at most 70000.', 'Return their ids.'],
    processing: 'FROM candidates → WHERE (correlated running total + CASE senior spend) <= 70000, evaluated per row → SELECT employee_id.',
    complexity: 'The correlated form is O(n²) per level because each row re-sums its cheaper peers; the window form is O(n log n).',
    mistakes: ['Letting juniors use the full 70000.', 'Hiring in id or application order instead of cheapest first.', 'Forgetting coalesce, so juniors fail when no senior is hired.'],
    hints: ['What is the running total of the three cheapest seniors?', 'How much is left for juniors after that?', 'What does sum() return when no senior is hired, and what does NULL + 900 give?'],
    edgeCases: ['No senior fits: juniors get the whole budget.', 'A running total exactly equal to 70000.', 'Nobody fits: empty result.'],
    postgresNotes: ['MySQL ENUM columns become text (optionally with a CHECK constraint) or a PostgreSQL enum type.', "Text values need single quotes in PostgreSQL; \"Senior\" in double quotes is read as a column name."],
    practice: 'Change the rule so that a candidate who does not fit is skipped and cheaper later ones are still considered, with salaries no longer unique.',
  },
};
