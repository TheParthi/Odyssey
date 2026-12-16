import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select user_id,
       count(*) as prompt_count,
       round(avg(tokens), 2) as avg_tokens
from prompts
group by user_id
having count(*) >= 3
   and max(tokens) > avg(tokens)
order by avg_tokens desc, user_id;`;

export const highTokenPrompters: SqlProblemDef = {
  id: 'high-token-prompters',
  title: 'Heavy AI-assistant users with uneven prompts',
  catalogueIds: ['lc3793'],
  interpreted: false,
  area: 10,
  concepts: ['HAVING with two aggregate conditions', '“some row above the group average” as MAX > AVG', 'ROUND on a numeric average', 'ordering by a rounded alias with a tie-breaker'],
  tables: [
    {
      name: 'prompts',
      meaning: 'Prompts that staff of a law firm sent to its internal AI assistant, with how many tokens each one used. A user never sends the same prompt text twice.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The staff member who sent the prompt.' },
        { name: 'prompt', type: 'text', primaryKey: true, meaning: 'The prompt text.' },
        { name: 'tokens', type: 'integer', meaning: 'Tokens the prompt consumed.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Users 1, 4 and 5 qualify. User 2 sent four prompts of exactly 500 tokens, so none is above their own average, and user 3 sent only two prompts. User 5 has a repeating average, 100.33.',
      rows: {
        prompts: [
          [1, 'Summarise this lease in plain English', 120],
          [1, 'Draft a reply to opposing counsel about the delay', 340],
          [1, 'List the deadlines in this order', 95],
          [2, 'Translate clause 4 into Tamil', 500],
          [2, 'Translate clause 5 into Tamil', 500],
          [2, 'Translate clause 6 into Tamil', 500],
          [2, 'Translate clause 7 into Tamil', 500],
          [3, 'Compare these two contracts line by line', 900],
          [3, 'Fix the grammar in this email', 50],
          [4, 'Outline arguments for the appeal', 210],
          [4, 'Find precedents on tenancy deposits', 180],
          [4, 'Rewrite this memo for a client', 260],
          [4, 'Check this citation format', 150],
          [4, 'Draft an engagement letter', 300],
          [5, 'Name three risks in this NDA', 100],
          [5, 'Name three risks in this MoU', 100],
          [5, 'Name three risks in this SLA', 101],
        ],
      },
    },
    {
      id: 'ties-and-repeating',
      name: 'Tied averages and the three-prompt boundary',
      why: 'Users 10 and 11 both average 1000 / 3 = 333.33, so user id breaks the tie. Each has exactly three prompts. User 12 has six prompts of 75 tokens and no prompt above average.',
      rows: {
        prompts: [
          [10, 'Draft a board resolution', 400],
          [10, 'Shorten this paragraph', 300],
          [10, 'Explain this tax clause', 300],
          [11, 'Summarise the witness statement', 250],
          [11, 'Summarise the expert report', 250],
          [11, 'Draft closing submissions', 500],
          [12, 'Proofread page 1', 75],
          [12, 'Proofread page 2', 75],
          [12, 'Proofread page 3', 75],
          [12, 'Proofread page 4', 75],
          [12, 'Proofread page 5', 75],
          [12, 'Proofread page 6', 75],
          [13, 'Classify this invoice', 80],
          [13, 'Classify this receipt', 90],
          [13, 'Classify this purchase order', 100],
        ],
      },
    },
    {
      id: 'no-heavy-users',
      name: 'Nobody qualifies',
      why: 'One user sent only two prompts and the other sent three prompts of identical size, so no user has a prompt above their own average and the answer is empty.',
      rows: {
        prompts: [
          [21, 'Draft a cover letter', 220],
          [21, 'Summarise the hearing notes', 640],
          [22, 'Format exhibit A', 60],
          [22, 'Format exhibit B', 60],
          [22, 'Format exhibit C', 60],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'prompt_count', 'avg_tokens'],
      rows: [[4, 5, '220.00'], [1, 3, '185.00'], [5, 3, '100.33']],
    },
    'ties-and-repeating': {
      columns: ['user_id', 'prompt_count', 'avg_tokens'],
      rows: [[10, 3, '333.33'], [11, 3, '333.33'], [13, 3, '90.00']],
    },
    'no-heavy-users': {
      columns: ['user_id', 'prompt_count', 'avg_tokens'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the user number of each qualifying user.',
      why: 'The report has exactly one row per heavy user, identified by user_id.',
      how: 'The sample has five users; users 1, 4 and 5 survive the HAVING rules.',
      alternatives: 'Joining a users table would add names, which the question does not ask for.',
      tradeoff: 'Selecting only the grouping column keeps the GROUP BY valid.',
      when: 'Per-user summaries from one activity table.',
    },
    {
      line: 2,
      what: 'Counts the prompts each user sent.',
      why: 'prompt_count is part of the output and the basis of the “at least three” rule.',
      how: 'User 4 sent five prompts, so prompt_count is 5.',
      alternatives: 'count(prompt) gives the same number because prompt is part of the key and never NULL.',
      tradeoff: 'count(*) counts rows and states the intent most plainly.',
      when: 'Whenever the size of each group is needed.',
    },
    {
      line: 3,
      what: 'Averages the user’s tokens and rounds to two decimals.',
      why: 'avg_tokens is reported with two decimals.',
      how: 'User 5: (100 + 100 + 101) / 3 = 100.333…, which rounds to 100.33.',
      alternatives: 'round(sum(tokens)::numeric / count(*), 2) spells out the same average.',
      tradeoff: 'AVG of an integer column is already numeric in PostgreSQL, so ROUND accepts it directly.',
      when: 'Any rounded average in a report.',
    },
    {
      line: 4,
      what: 'Reads the prompts table, one row per prompt sent.',
      why: 'Every rule is about a user’s own prompts, so one table is enough.',
      how: 'The sample has 17 prompts from five users.',
      alternatives: 'A CTE that precomputes averages would be needed only for the window-function form.',
      tradeoff: 'A single table and one grouping pass is the cheapest plan.',
      when: 'Single-table aggregate reports.',
    },
    {
      line: 5,
      what: 'Makes one group per user of the assistant.',
      why: 'Counts, averages and both rules are per user.',
      how: 'User 2’s four translation prompts form one group.',
      alternatives: 'Grouping by user_id and prompt would make one-row groups and break every rule.',
      tradeoff: 'Group at exactly the level of the answer.',
      when: 'Before per-user aggregates and HAVING.',
    },
    {
      line: 6,
      what: 'Keeps users with at least three prompts.',
      why: 'A user needs a real usage history before being reported.',
      how: 'User 3 sent two prompts, so that group is discarded.',
      alternatives: 'WHERE cannot do this, because WHERE runs before the groups exist.',
      tradeoff: 'HAVING filters whole groups after aggregation, which is what this rule needs.',
      when: 'Minimum-activity thresholds.',
    },
    {
      line: 7,
      what: 'Keeps users who have at least one prompt above their own average.',
      why: 'Some prompt is above the average exactly when the largest prompt is above it.',
      how: 'User 2: max 500 equals avg 500, so it fails. User 1: max 340 is above avg 185, so it passes.',
      alternatives: 'max(tokens) <> min(tokens) is equivalent: a group has a value above its mean exactly when its values are not all equal.',
      tradeoff: 'MAX > AVG matches the wording of the rule; MAX <> MIN is a clever shortcut that needs an argument.',
      when: 'Turning “exists a row with …” into an aggregate test.',
    },
    {
      line: 8,
      what: 'Lists the highest averages first, ties broken by the smaller user id.',
      why: 'The question orders by average tokens descending, then user id ascending.',
      how: 'Sample: 4 (220.00), 1 (185.00), 5 (100.33). In the tie case users 10 and 11 both show 333.33, so 10 comes first.',
      alternatives: 'Ordering by the unrounded avg(tokens) gives the same order in these cases.',
      tradeoff: 'Ordering by the alias sorts by exactly what the reader sees.',
      when: 'Ranked reports with a stated tie-breaker.',
    },
  ],
  alternatives: [
    {
      name: 'Not all prompts the same size',
      sql: `select user_id,
       count(*) as prompt_count,
       round(avg(tokens), 2) as avg_tokens
from prompts
group by user_id
having count(*) >= 3
   and max(tokens) <> min(tokens)
order by avg_tokens desc, user_id;`,
      verdict: 'equivalent',
      explanation: 'If any value is above the mean, the values are not all equal, and if they are not all equal the largest one is above the mean, so the two tests always agree.',
      readability: 'Shorter but needs a moment of algebra to trust.',
      performance: 'Identical: both use aggregates already computed.',
      prefer: 'The reference, because it states the rule as written.',
    },
    {
      name: 'Window average and bool_or',
      sql: `with scored as (
  select user_id, tokens,
         avg(tokens) over (partition by user_id) as user_avg,
         count(*) over (partition by user_id) as n
  from prompts
)
select user_id, max(n) as prompt_count, round(max(user_avg), 2) as avg_tokens
from scored
where n >= 3
group by user_id
having bool_or(tokens > user_avg)
order by avg_tokens desc, user_id;`,
      verdict: 'equivalent',
      explanation: 'Each prompt is compared with its own user’s average directly, then bool_or asks whether any prompt of the user was above it.',
      readability: 'Mirrors “a prompt above the average” literally, at the cost of a CTE.',
      performance: 'A sort per user plus a grouping; slower than the single grouping pass.',
      prefer: 'This when you also need to list which prompts were above average.',
    },
  ],
  debugging: [
    {
      name: 'Integer average',
      sql: `select user_id,
       count(*) as prompt_count,
       round(sum(tokens) / count(*), 2) as avg_tokens
from prompts
group by user_id
having count(*) >= 3
   and max(tokens) > avg(tokens)
order by avg_tokens desc, user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'ties-and-repeating'],
      what: 'No error, but repeating averages lose their decimals: 100.33 becomes 100.00.',
      where: '`sum(tokens) / count(*)` divides two integers.',
      why: 'PostgreSQL integer division drops the fraction before ROUND ever sees it.',
      diagnose: 'Every average ends in .00 even when the totals do not divide evenly.',
      fix: 'Use avg(tokens), or cast the sum to numeric before dividing.',
      prevent: 'Make one side numeric whenever you divide counts or sums.',
    },
    {
      name: 'Rounding a float',
      sql: `select user_id, round(avg(tokens)::float, 2) as avg_tokens
from prompts
group by user_id;`,
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`round(avg(tokens)::float, 2)`.',
      why: 'PostgreSQL has ROUND(numeric, int) but no two-argument ROUND for double precision; MySQL accepts both.',
      diagnose: 'The error names round with a double precision argument.',
      fix: 'Leave the average as numeric, or cast to numeric: round(x::numeric, 2).',
      prevent: 'Use numeric for anything you will round to decimal places.',
    },
  ],
  experiments: [
    {
      name: 'User 2 sends one long prompt',
      hypothesis: 'A 900-token prompt lifts one of user 2’s prompts above their average, so user 2 joins the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into prompts (user_id, prompt, tokens) values (2, 'Review the whole share purchase agreement', 900)"],
      why: 'User 2 now averages (4 × 500 + 900) / 5 = 580, and the new prompt’s 900 is above it.',
      conclusion: 'A single outlier is enough to satisfy “at least one prompt above average”.',
      changesResult: true,
    },
    {
      name: 'Count the prompt column instead of rows',
      hypothesis: 'Replacing count(*) with count(prompt) changes nothing.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select user_id,
       count(prompt) as prompt_count,
       round(avg(tokens), 2) as avg_tokens
from prompts
group by user_id
having count(prompt) >= 3
   and max(tokens) > avg(tokens)
order by avg_tokens desc, user_id;`,
      why: 'prompt is part of the primary key, so it is never NULL and count(prompt) counts every row.',
      conclusion: 'COUNT(column) only differs from COUNT(*) when the column can be NULL.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A law firm pays per token for its internal AI assistant. The operations lead wants to see regular users whose prompt sizes vary, to coach them on keeping long prompts short.',
    statement: 'For every user with at least 3 prompts who has at least one prompt using more tokens than their own average, return user_id, prompt_count and avg_tokens (the average tokens per prompt, rounded to 2 decimals). Order by avg_tokens descending, then user_id ascending.',
    objective: 'Express a per-row condition (“some prompt above average”) as an aggregate comparison in HAVING.',
    assumptions: ['“Above average” is strict: a prompt equal to the average does not count.', 'A user never repeats the same prompt text.'],
    intuition: 'Some prompt is above the user’s average exactly when their biggest prompt is above it — so compare MAX with AVG per user.',
    construction: ['Group prompts by user_id.', 'Keep groups with count(*) >= 3.', 'Keep groups whose max(tokens) is greater than avg(tokens).', 'Return the count and the rounded average.', 'Order by the rounded average descending, then user_id.'],
    processing: 'FROM prompts → GROUP BY user_id → HAVING count ≥ 3 AND max > avg → SELECT count and rounded avg → ORDER BY avg_tokens DESC, user_id.',
    complexity: 'One scan and one grouping pass: O(n) for n prompts, plus sorting the qualifying users.',
    mistakes: ['Dividing integer sums, which truncates the average.', 'Rounding a float with ROUND(x, 2).', 'Using >= so users whose prompts are all equal slip in.'],
    hints: ['If every prompt equals the average, what is the maximum?', 'Can WHERE see the user’s average? Where can you compare against it?', 'What type does avg() return for an integer column?'],
    edgeCases: ['All prompts the same size: excluded.', 'Exactly three prompts: included if uneven.', 'Repeating averages like 1000 / 3.', 'Tied averages: user id breaks the tie.', 'Nobody qualifies: empty.'],
    postgresNotes: ['PostgreSQL ROUND(x, n) needs numeric; cast a float average with ::numeric first.', 'PostgreSQL integer / integer truncates; MySQL returns a decimal.'],
    practice: 'Also return how many of each user’s prompts were above their average.',
  },
};
