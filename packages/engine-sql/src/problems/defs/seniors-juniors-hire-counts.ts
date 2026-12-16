import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with senior_run as (
  select employee_id,
         sum(salary) over (order by salary, employee_id) as running_total
  from candidates
  where experience = 'Senior'
),
senior_spend as (
  select coalesce(max(running_total), 0) as spent
  from senior_run
  where running_total <= 70000
),
junior_run as (
  select employee_id,
         sum(salary) over (order by salary, employee_id) as running_total
  from candidates
  where experience = 'Junior'
)
select 'Senior' as experience, count(*) as accepted_candidates
from senior_run
where running_total <= 70000
union all
select 'Junior', count(*)
from junior_run
where running_total <= 70000 - (select spent from senior_spend);`;

export const seniorsJuniorsHireCounts: SqlProblemDef = {
  id: 'seniors-juniors-hire-counts',
  title: 'How many seniors and juniors a fixed budget can hire',
  catalogueIds: ['lc2004'],
  interpreted: false,
  area: 14,
  concepts: ['running total with SUM() OVER', 'a unique tiebreaker in the window order', 'CTEs that feed each other', 'UNION ALL for fixed category rows'],
  tables: [
    {
      name: 'candidates',
      meaning: 'Applicants a start-up could hire this quarter, with the yearly salary each one asks for.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Applicant number.' },
        { name: 'experience', type: 'text', meaning: "Seniority level: 'Senior' or 'Junior' (an ENUM in the MySQL original)." },
        { name: 'salary', type: 'integer', meaning: 'Salary the applicant asks for, in dollars.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'The three cheapest seniors cost 18500 + 21000 + 24000 = 63500; the fourth would break 70000. The 6500 left buys the two cheapest juniors (2500 + 3000) but not the third.',
      rows: {
        candidates: [
          [101, 'Senior', 21000],
          [102, 'Senior', 18500],
          [103, 'Senior', 24000],
          [104, 'Senior', 30000],
          [201, 'Junior', 3000],
          [202, 'Junior', 2500],
          [203, 'Junior', 4000],
        ],
      },
    },
    {
      id: 'tie-salaries',
      name: 'Several candidates with the same salary',
      why: 'Four seniors each ask 20000: three fit (60000), the fourth does not. The 10000 left buys two of the three juniors at 5000. A running total that lumps ties together would get both counts wrong.',
      rows: {
        candidates: [
          [301, 'Senior', 20000],
          [302, 'Senior', 20000],
          [303, 'Senior', 20000],
          [304, 'Senior', 20000],
          [401, 'Junior', 5000],
          [402, 'Junior', 5000],
          [403, 'Junior', 5000],
        ],
      },
    },
    {
      id: 'only-juniors-exact-budget',
      name: 'No seniors, juniors filling the budget exactly',
      why: 'With no senior applicants the Senior row must still appear with 0. Juniors at 30000 and 40000 use exactly 70000, which is allowed; the 45000 junior does not fit.',
      rows: {
        candidates: [
          [501, 'Junior', 40000],
          [502, 'Junior', 30000],
          [503, 'Junior', 45000],
        ],
      },
    },
    {
      id: 'no-candidates',
      name: 'No applicants',
      why: 'With nobody to hire both rows still appear, each reporting 0 accepted candidates.',
      rows: { candidates: [] },
    },
  ],
  fixedRows: 2,
  orderMatters: false,
  traceRefused: 'Window functions are outside the first-release curriculum',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['experience', 'accepted_candidates'],
      rows: [['Senior', 3], ['Junior', 2]],
    },
    'tie-salaries': {
      columns: ['experience', 'accepted_candidates'],
      rows: [['Senior', 3], ['Junior', 2]],
    },
    'only-juniors-exact-budget': {
      columns: ['experience', 'accepted_candidates'],
      rows: [['Senior', 0], ['Junior', 2]],
    },
    'no-candidates': {
      columns: ['experience', 'accepted_candidates'],
      rows: [['Senior', 0], ['Junior', 0]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a named step, senior_run, that will hold each senior’s running cost.',
      why: 'Hiring the cheapest seniors first means walking through them in salary order and adding up as we go.',
      how: 'In the sample this step will hold the four seniors 102, 101, 103 and 104 with their running totals.',
      alternatives: 'A correlated subquery that sums every cheaper senior gives the same running total without a CTE.',
      tradeoff: 'Naming the step keeps the long query readable; the trace cannot draw CTEs, though.',
      when: 'Breaking a multi-stage calculation into readable named steps.',
    },
    {
      line: 2,
      what: 'Keeps each senior’s number in the step’s output.',
      why: 'Each row of the running list stands for one candidate who might be hired.',
      how: 'Rows for 102, 101, 103 and 104 in the sample.',
      alternatives: 'Only the running total is used later, so the id could be dropped; keeping it helps checking.',
      tradeoff: 'An extra column costs nothing and makes the intermediate list easy to inspect.',
      when: 'Keeping keys on intermediate results for debugging.',
    },
    {
      line: 3,
      what: 'Adds up salaries from the cheapest senior up to and including this one.',
      why: 'If the running total is within budget, every senior up to this one can be hired together.',
      how: 'Cheapest first: 18500, then 18500 + 21000 = 39500, then 63500, then 93500. employee_id breaks salary ties so each row adds exactly one person.',
      alternatives: 'Writing rows between unbounded preceding and current row makes the frame explicit with salary alone in the order.',
      tradeoff: 'Ordering by salary alone uses a RANGE frame that gives tied salaries the same total, which rejects affordable people.',
      when: 'Any greedy “take the cheapest until the budget runs out” calculation.',
    },
    {
      line: 4,
      what: 'Reads the candidates table for this step.',
      why: 'Every applicant, senior or junior, lives in the one candidates table.',
      how: 'The sample has seven applicants: four seniors and three juniors.',
      alternatives: 'There is no separate seniors table, so filtering this one is the only route.',
      tradeoff: 'One table with a level column keeps both groups in the same shape.',
      when: 'Splitting one table into groups that are processed separately.',
    },
    {
      line: 5,
      what: 'Keeps only senior applicants in this step.',
      why: 'Seniors are hired first, out of their own running total.',
      how: 'Leaves 101, 102, 103 and 104 in the sample.',
      alternatives: "partition by experience in the window could handle both levels in one step instead.",
      tradeoff: 'Separate steps keep the senior-first rule obvious; a partition is shorter but hides it.',
      when: 'When each group follows its own rule.',
    },
    {
      line: 7,
      what: 'Starts a step, senior_spend, holding how much the hired seniors cost in total.',
      why: 'Juniors can only use the money the seniors leave behind.',
      how: 'In the sample this will be 63500, leaving 6500 for juniors.',
      alternatives: 'The same amount is the sum of salaries of the seniors whose running total fits.',
      tradeoff: 'Taking the largest running total that fits is the shortest way to that sum.',
      when: 'Passing a single computed value from one stage to the next.',
    },
    {
      line: 8,
      what: 'Takes the largest running total that fits, or 0 when no senior fits.',
      why: 'The last senior who fits has the running total equal to the whole senior spend.',
      how: 'Totals 18500, 39500 and 63500 fit, so max is 63500. In the no-seniors case max is NULL and coalesce makes it 0.',
      alternatives: 'sum(salary) over the hired seniors gives the same number by adding again.',
      tradeoff: 'Without coalesce a NULL spend would make the junior budget NULL and hire no juniors.',
      when: 'Turning “nothing found” into a neutral zero before arithmetic.',
    },
    {
      line: 9,
      what: 'Reads the seniors’ running list built in the first step.',
      why: 'The spend is computed from the running totals, not from raw salaries.',
      how: 'Four rows in the sample, with totals 18500, 39500, 63500 and 93500.',
      alternatives: 'Recomputing the running total here would repeat the first step.',
      tradeoff: 'Reusing the named step keeps each rule written once.',
      when: 'Chaining CTEs where one builds on another.',
    },
    {
      line: 10,
      what: 'Keeps only the running totals that stay within the 70000 budget.',
      why: 'Only those seniors are hired, so only their cost counts.',
      how: '93500 is over budget and is dropped; the other three totals stay.',
      alternatives: 'A strict < 70000 would wrongly refuse a hire that uses the budget exactly.',
      tradeoff: 'Inclusive <= treats spending exactly 70000 as affordable.',
      when: 'Budget checks where spending everything is allowed.',
    },
    {
      line: 12,
      what: 'Starts a step, junior_run, with each junior’s running cost.',
      why: 'Juniors are hired cheapest first from what is left, exactly like seniors.',
      how: 'In the sample: 202 at 2500, then 201 at 5500, then 203 at 9500.',
      alternatives: 'The senior and junior steps could be one window with partition by experience.',
      tradeoff: 'Two parallel steps read like the two hiring rounds the question describes.',
      when: 'Repeating the same running-total pattern for a second group.',
    },
    {
      line: 13,
      what: 'Keeps each junior’s number in the junior running list.',
      why: 'Each row stands for one junior who might be hired.',
      how: 'Rows for 202, 201 and 203 in the sample.',
      alternatives: 'Dropping the id would not change the final count, only the readability.',
      tradeoff: 'Keeping the key makes the intermediate list self-explanatory.',
      when: 'Intermediate results someone may need to inspect.',
    },
    {
      line: 14,
      what: 'Adds up junior salaries cheapest first, with employee_id breaking ties.',
      why: 'A junior can be hired when the running total fits into the budget left after the seniors.',
      how: '2500, then 5500, then 9500; in the tie case 5000, 10000 and 15000 thanks to the id tiebreaker.',
      alternatives: 'A correlated sum of every cheaper junior computes the same running total.',
      tradeoff: 'The window is one pass; the correlated sum is drawable but quadratic.',
      when: 'Greedy budget allocation within a group.',
    },
    {
      line: 15,
      what: 'Reads the candidates table again for the juniors.',
      why: 'Juniors are in the same table as seniors.',
      how: 'Seven applicants in the sample, three of them juniors.',
      alternatives: 'Reading the table once with a partitioned window is possible but mixes the two rounds.',
      tradeoff: 'Reading a small table twice is cheap and keeps each step simple.',
      when: 'Separate passes for separate groups of one table.',
    },
    {
      line: 16,
      what: 'Keeps only junior applicants in this step.',
      why: 'The second hiring round considers juniors only.',
      how: 'Leaves 201, 202 and 203 in the sample.',
      alternatives: "experience <> 'Senior' is the same while only two levels exist.",
      tradeoff: 'Naming the level directly stays correct if a third level is ever added.',
      when: 'Selecting one category explicitly.',
    },
    {
      line: 18,
      what: 'Builds the Senior row: the label and how many seniors are hired.',
      why: 'The answer must have one row per experience level, even when the count is 0.',
      how: 'Three running totals fit in the sample, so the row is (Senior, 3).',
      alternatives: 'GROUP BY experience would drop a level with no candidates at all.',
      tradeoff: 'count(*) without GROUP BY always returns a row, 0 when nothing fits.',
      when: 'Reports with a fixed list of category rows.',
    },
    {
      line: 19,
      what: 'Counts from the seniors’ running list.',
      why: 'The hired seniors are exactly those whose running total fits.',
      how: 'Four candidate rows are checked in the sample.',
      alternatives: 'Counting from senior_spend is impossible: it only keeps the total, not the people.',
      tradeoff: 'Reading the running list keeps the count and the spend consistent.',
      when: 'Counting the members of an affordable prefix.',
    },
    {
      line: 20,
      what: 'Counts only seniors whose running total stays within 70000.',
      why: 'That is the set the budget can pay for, cheapest first.',
      how: '18500, 39500 and 63500 fit; 93500 does not: 3 seniors.',
      alternatives: 'A strict < would wrongly reject a total of exactly 70000.',
      tradeoff: 'Same inclusive test as the spend step, so the two never disagree.',
      when: 'Counting the affordable prefix of a sorted list.',
    },
    {
      line: 21,
      what: 'Appends the next row under the Senior row, keeping every row.',
      why: 'The Senior and Junior counts come from different steps and are stacked into one result.',
      how: 'The result becomes two rows: Senior then Junior.',
      alternatives: 'UNION would also work because the labels differ, but it searches for duplicates for nothing.',
      tradeoff: 'UNION ALL is the honest choice when duplicates are impossible.',
      when: 'Stacking separately computed category rows.',
    },
    {
      line: 22,
      what: 'Builds the Junior row: the label and how many juniors are hired.',
      why: 'The second level needs its own row in the answer, even when it is 0.',
      how: 'Two juniors fit in the sample, so the row is (Junior, 2).',
      alternatives: 'The column names come from the first branch of the UNION, so no alias is needed here.',
      tradeoff: 'Repeating the alias would be harmless but is ignored by PostgreSQL.',
      when: 'Later branches of a UNION ALL.',
    },
    {
      line: 23,
      what: 'Counts from the juniors’ running list.',
      why: 'The hired juniors are the cheapest prefix that fits in the remaining money.',
      how: 'Three junior rows are checked in the sample.',
      alternatives: 'Counting raw candidates would ignore the cheapest-first order.',
      tradeoff: 'The running list already encodes the greedy order.',
      when: 'Counting a prefix against a budget.',
    },
    {
      line: 24,
      what: 'Keeps juniors whose running total fits in 70000 minus the seniors’ spend.',
      why: 'Seniors were paid first; juniors only get what is left.',
      how: '70000 − 63500 = 6500: running totals 2500 and 5500 fit, 9500 does not, so 2 juniors.',
      alternatives: 'Adding the senior spend to the junior running total and comparing with 70000 is the same test.',
      tradeoff: 'Subtracting once from the budget reads like “money left”.',
      when: 'Any second-round allocation from a shared budget.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated running totals, no window',
      sql: `select 'Senior' as experience, count(*) as accepted_candidates
from candidates c
where c.experience = 'Senior'
  and (select sum(c2.salary) from candidates c2
       where c2.experience = 'Senior'
         and (c2.salary, c2.employee_id) <= (c.salary, c.employee_id)) <= 70000
union all
select 'Junior', count(*)
from candidates c
where c.experience = 'Junior'
  and (select sum(c2.salary) from candidates c2
       where c2.experience = 'Junior'
         and (c2.salary, c2.employee_id) <= (c.salary, c.employee_id))
      <= 70000 - coalesce((select sum(s.salary) from candidates s
                            where s.experience = 'Senior'
                              and (select sum(s2.salary) from candidates s2
                                   where s2.experience = 'Senior'
                                     and (s2.salary, s2.employee_id) <= (s.salary, s.employee_id)) <= 70000), 0);`,
      verdict: 'equivalent',
      explanation: 'Each candidate’s running total is the sum of everyone in their level who is cheaper or equally priced with a smaller id; the senior spend is the sum of seniors whose running total fits.',
      readability: 'No window functions, but the nested subqueries are hard to read.',
      performance: 'Quadratic in the number of candidates per level; fine for small pools.',
      prefer: 'The window form; this one shows what a running total really is.',
    },
    {
      name: 'Running total ordered by salary only',
      sql: `with senior_run as (
  select employee_id, sum(salary) over (order by salary) as running_total
  from candidates
  where experience = 'Senior'
),
senior_spend as (
  select coalesce(max(running_total), 0) as spent
  from senior_run
  where running_total <= 70000
),
junior_run as (
  select employee_id, sum(salary) over (order by salary) as running_total
  from candidates
  where experience = 'Junior'
)
select 'Senior' as experience, count(*) as accepted_candidates
from senior_run
where running_total <= 70000
union all
select 'Junior', count(*)
from junior_run
where running_total <= 70000 - (select spent from senior_spend);`,
      verdict: 'differs',
      differsOn: ['tie-salaries'],
      explanation: 'With ORDER BY salary alone the default frame is RANGE, so all tied seniors share the total 80000 and none is hired; the juniors then wrongly get the whole budget.',
      readability: 'Shorter and looks natural.',
      performance: 'The same.',
      prefer: 'The reference: add a unique tiebreaker (or a ROWS frame) to every running total.',
    },
  ],
  debugging: [
    {
      name: 'Juniors get the whole budget',
      sql: `with senior_run as (
  select employee_id, sum(salary) over (order by salary, employee_id) as running_total
  from candidates
  where experience = 'Senior'
),
junior_run as (
  select employee_id, sum(salary) over (order by salary, employee_id) as running_total
  from candidates
  where experience = 'Junior'
)
select 'Senior' as experience, count(*) as accepted_candidates
from senior_run
where running_total <= 70000
union all
select 'Junior', count(*)
from junior_run
where running_total <= 70000;`,
      errorPattern: null,
      differsOn: ['sample', 'tie-salaries'],
      what: 'No error, but too many juniors are hired: all three in the sample instead of two.',
      where: 'The junior branch compares with 70000 instead of 70000 minus the senior spend.',
      why: 'The budget is shared; whatever the seniors cost is no longer available to juniors.',
      diagnose: 'Add up the salaries of everyone reported as hired and see that it exceeds 70000.',
      fix: 'Compute the seniors’ spend and subtract it from the juniors’ budget.',
      prevent: 'For multi-round allocation, carry the remaining budget from one round to the next explicitly.',
    },
    {
      name: 'MySQL IFNULL',
      sql: `select ifnull(max(running_total), 0) as spent
from (select sum(salary) over (order by salary, employee_id) as running_total
      from candidates
      where experience = 'Senior') r
where running_total <= 70000;`,
      errorPattern: 'function ifnull\\(bigint, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`ifnull(max(running_total), 0)`.',
      why: 'IFNULL is MySQL’s name; PostgreSQL uses the standard COALESCE.',
      diagnose: 'A “function ifnull(bigint, integer) does not exist” error.',
      fix: 'Write coalesce(max(running_total), 0).',
      prevent: 'Use COALESCE everywhere; it is standard SQL and works in MySQL too.',
    },
  ],
  experiments: [
    {
      name: 'A cheap senior applies',
      hypothesis: 'A senior asking only 5000 gets hired, raising the senior count to 4 and leaving only 1500 for juniors.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into candidates (employee_id, experience, salary) values (105, 'Senior', 5000)"],
      changesResult: true,
      why: 'Seniors now cost 5000 + 18500 + 21000 + 24000 = 68500, leaving 1500, which is less than the cheapest junior’s 2500.',
      conclusion: 'Because seniors are served first, a cheaper senior can crowd juniors out entirely.',
    },
    {
      name: 'Partition one window by level',
      hypothesis: 'One running total partitioned by experience gives each level the same totals as the two separate steps.',
      caseId: 'sample',
      before: `select employee_id,
       sum(salary) over (order by salary, employee_id) as running_total
from candidates
where experience = 'Senior'
order by employee_id;`,
      after: `select employee_id,
       sum(salary) over (partition by experience order by salary, employee_id) as running_total
from candidates
order by employee_id;`,
      changesResult: true,
      why: 'The partitioned version also lists the juniors, with their own totals restarting at their cheapest salary; the senior rows are identical.',
      conclusion: 'PARTITION BY restarts the running total for each level, so one window could serve both hiring rounds.',
    },
  ],
  teaching: {
    scenario: 'A start-up has 70000 dollars for new hires this quarter. It wants as many senior engineers as the money allows, and then as many juniors as the rest will pay for.',
    statement: 'With a budget of 70000, hire seniors cheapest first for as long as the next one still fits, then hire juniors cheapest first from what is left. Return experience and accepted_candidates: one row for Senior and one for Junior, each present even when 0. Any order.',
    objective: 'Use a running total with a unique tiebreaker to find the affordable prefix of each group, carrying the remaining budget from one group to the next.',
    assumptions: ['Spending exactly 70000 is allowed.', 'Candidates with equal salaries are interchangeable; only how many are hired matters, so employee_id just makes the order unique.', 'Both levels always appear in the answer, with 0 when nobody is hired.'],
    intuition: 'Line the seniors up from cheapest to dearest and keep a running bill; everyone whose bill is still within budget is hired. Do the same for juniors with the money left.',
    construction: ['Running total of senior salaries, cheapest first, ties broken by id.', 'Senior spend = largest running total within 70000, or 0.', 'Running total of junior salaries the same way.', 'Count seniors within 70000 and juniors within 70000 minus the spend, as two UNION ALL rows.'],
    processing: 'FROM candidates → WHERE level → window SUM OVER (ORDER BY salary, id) per CTE → MAX within budget → final SELECTs with COUNT(*) → UNION ALL.',
    complexity: 'Two sorts of the candidates, one per level, plus linear scans: O(n log n).',
    mistakes: ['Ordering the window by salary alone, so tied salaries share one total.', 'Giving juniors the whole budget instead of what the seniors left.', 'Using GROUP BY experience, which loses a level with no candidates.'],
    hints: ['What is the running total of three candidates who each ask 20000?', 'How much money is left for juniors after the seniors are hired?', 'How do you get a row for a level that has no candidates at all?'],
    edgeCases: ['Tied salaries.', 'A running total exactly equal to 70000.', 'No senior applicants: Senior row with 0.', 'No applicants at all: both rows 0.'],
    postgresNotes: ['MySQL ENUM columns become text (optionally with a CHECK constraint) or a PostgreSQL enum type created with CREATE TYPE.', 'In PostgreSQL, as in MySQL 8, a window ORDER BY without a frame clause uses RANGE, which gives peers with equal values the same running total.', 'MySQL’s IFNULL becomes COALESCE.'],
    practice: 'Return the employee_id of every hired candidate instead of the counts, keeping the same budget rule.',
  },
};
