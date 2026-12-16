import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select f.policy_id, f.state, f.fraud_score
from fraud f
where f.fraud_score = (select max(g.fraud_score)
                       from fraud g
                       where g.state = f.state)
order by f.state, f.fraud_score desc, f.policy_id;`;

export const topFraudScorePerState: SqlProblemDef = {
  id: 'top-fraud-score-per-state',
  title: 'Top-percentile fraud claims in each state',
  catalogueIds: ['lc3055'],
  interpreted: false,
  area: 14,
  concepts: ['correlated subquery for a per-group maximum', 'ties at the top are all kept', 'RANK() as the window form', 'multi-key ORDER BY'],
  tables: [
    {
      name: 'fraud',
      meaning: 'Insurance claims scored by a fraud-detection model, one row per policy.',
      columns: [
        { name: 'policy_id', type: 'integer', primaryKey: true, meaning: 'Policy the claim was made under.' },
        { name: 'state', type: 'text', meaning: 'US state the policy was issued in.' },
        { name: 'fraud_score', type: 'numeric(3,2)', meaning: 'Model’s fraud score between 0 and 1; higher means more suspicious.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three states with one clear top claim each. Texas’s second claim (0.91) equals California’s top score, which catches queries that compare against every state’s maximum at once.',
      rows: {
        fraud: [
          [101, 'California', 0.91],
          [102, 'California', 0.62],
          [103, 'California', 0.78],
          [104, 'Texas', 0.97],
          [105, 'Texas', 0.91],
          [106, 'Texas', 0.4],
          [107, 'Texas', 0.55],
          [108, 'Ohio', 0.33],
          [109, 'Ohio', 0.85],
        ],
      },
    },
    {
      id: 'tie-at-top',
      name: 'A tie at the top, and a state with one claim',
      why: 'Policies 201 and 202 share Oregon’s top score 0.88, so both are returned, ordered by policy_id; Maine’s only claim (0.12) is its own top, however low.',
      rows: {
        fraud: [
          [201, 'Oregon', 0.88],
          [202, 'Oregon', 0.88],
          [203, 'Oregon', 0.5],
          [204, 'Maine', 0.12],
        ],
      },
    },
    {
      id: 'no-claims',
      name: 'No claims',
      why: 'With no scored claims there is no state and no top claim, so the correct answer is empty.',
      rows: { fraud: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['policy_id', 'state', 'fraud_score'],
      rows: [[101, 'California', '0.91'], [109, 'Ohio', '0.85'], [104, 'Texas', '0.97']],
    },
    'tie-at-top': {
      columns: ['policy_id', 'state', 'fraud_score'],
      rows: [[204, 'Maine', '0.12'], [201, 'Oregon', '0.88'], [202, 'Oregon', '0.88']],
    },
    'no-claims': {
      columns: ['policy_id', 'state', 'fraud_score'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the policy, its state and its fraud score.',
      why: 'These are the three columns the investigators asked for.',
      how: 'For the sample: 101 California 0.91, 109 Ohio 0.85 and 104 Texas 0.97.',
      alternatives: 'select * would also return them, but names the columns less clearly.',
      tradeoff: 'Listing columns fixes their order and survives table changes.',
      when: 'Any result with a required column list.',
    },
    {
      line: 2,
      what: 'Reads every scored claim, calling the table f.',
      why: 'Each claim is tested against the top score of its own state.',
      how: 'Nine sample claims across California, Texas and Ohio.',
      alternatives: 'A derived table with RANK() would compute the ranks first.',
      tradeoff: 'Naming the outer table lets the subquery refer back to it.',
      when: 'Correlated subqueries always need the outer table named.',
    },
    {
      line: 3,
      what: 'Keeps a claim only when its score equals the highest score in its state.',
      why: 'With a handful of claims per state, the top 5 percent is the top-scored claim, ties included.',
      how: 'Texas’s maximum is 0.97, so 104 stays and 105 (0.91) goes.',
      alternatives: 'rank() over (partition by state order by fraud_score desc) = 1 is the window form.',
      tradeoff: 'Equality with the maximum keeps all tied claims, just like RANK.',
      when: 'Picking the top row or rows of each group.',
    },
    {
      line: 4,
      what: 'Looks at the claims table a second time, as g.',
      why: 'The maximum must be taken over a separate copy of the table.',
      how: 'For outer claim 105, g scans the claims again to find Texas’s best score.',
      alternatives: 'A grouped CTE of (state, max_score) joined back gives the same answer.',
      tradeoff: 'The subquery reruns per outer row, which is fine on small tables.',
      when: 'Comparing a row with an aggregate of its own group.',
    },
    {
      line: 5,
      what: 'Limits the maximum to claims from the same state as the outer claim.',
      why: 'Without this link the subquery would return the highest score in the whole country.',
      how: 'For 101 only the three California claims are seen, giving 0.91.',
      alternatives: 'Dropping this line gives one national winner instead of one per state.',
      tradeoff: 'This is what makes the subquery correlated and per-state.',
      when: 'Every per-group comparison written as a subquery.',
    },
    {
      line: 6,
      what: 'Orders by state, then by score highest first, then by policy number.',
      why: 'The question fixes this three-level order, and policy_id breaks ties.',
      how: 'California, Ohio, Texas; in the tie case Maine, then Oregon 201 before 202.',
      alternatives: 'order by 2, 3 desc, 1 uses column positions, which breaks if columns move.',
      tradeoff: 'Names are longer but stay right when the SELECT list changes.',
      when: 'Any result whose order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'RANK() window',
      sql: `select policy_id, state, fraud_score
from (
  select policy_id, state, fraud_score,
         rank() over (partition by state order by fraud_score desc) as rk
  from fraud
) ranked
where rk = 1
order by state, fraud_score desc, policy_id;`,
      verdict: 'equivalent',
      explanation: 'RANK gives every claim tied for the top score rank 1, so it keeps exactly the claims the maximum comparison keeps.',
      readability: 'The usual modern form, and the one the doocs solution uses.',
      performance: 'One sort per state instead of a subquery per claim; better on large tables.',
      prefer: 'This in production; the reference stays inside the first-release curriculum.',
    },
    {
      name: 'PERCENT_RANK() within 5 percent',
      sql: `select policy_id, state, fraud_score
from (
  select policy_id, state, fraud_score,
         percent_rank() over (partition by state order by fraud_score desc) as pr
  from fraud
) ranked
where pr <= 0.05
order by state, fraud_score desc, policy_id;`,
      verdict: 'equivalent',
      explanation: 'A literal 5 percent cut-off. With fewer than 21 claims per state only rank 1 has a percent rank of 0.05 or less, so it agrees with the reference on these cases.',
      readability: 'States the “top 5 percent” rule literally.',
      performance: 'The same as RANK.',
      prefer: 'Worth knowing: on states with many claims it would keep more than the top score.',
    },
    {
      name: 'ROW_NUMBER() keeps one claim per state',
      sql: `select policy_id, state, fraud_score
from (
  select policy_id, state, fraud_score,
         row_number() over (partition by state order by fraud_score desc, policy_id) as rn
  from fraud
) ranked
where rn = 1
order by state, fraud_score desc, policy_id;`,
      verdict: 'differs',
      differsOn: ['tie-at-top'],
      explanation: 'ROW_NUMBER numbers tied claims 1 and 2, so policy 202 is dropped even though it shares Oregon’s top score.',
      readability: 'Looks the same as the RANK version.',
      performance: 'The same.',
      prefer: 'The reference or RANK: tied top claims are equally suspicious.',
    },
  ],
  debugging: [
    {
      name: 'Matching any state’s maximum',
      sql: `select f.policy_id, f.state, f.fraud_score
from fraud f
where f.fraud_score in (select max(g.fraud_score) from fraud g group by g.state)
order by f.state, f.fraud_score desc, f.policy_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but Texas’s 0.91 claim (105) is returned as well.',
      where: 'IN against the list of every state’s maximum, with no link to the claim’s own state.',
      why: '0.91 is California’s maximum, so it is in the list, even though it is not Texas’s maximum.',
      diagnose: 'A state shows a claim that is not its highest score.',
      fix: 'Correlate the subquery with where g.state = f.state, or compare the pair (state, score).',
      prevent: 'When comparing with a per-group value, make sure the group is part of the comparison.',
    },
    {
      name: 'Selecting policy_id next to MAX with GROUP BY state',
      sql: `select policy_id, state, max(fraud_score) as fraud_score
from fraud
group by state;`,
      errorPattern: 'column "fraud\\.policy_id" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: 'policy_id in the SELECT list of a query grouped by state.',
      why: 'A state group has several policies; PostgreSQL will not pick one for you (older MySQL silently did).',
      diagnose: 'A “must appear in the GROUP BY clause or be used in an aggregate function” error.',
      fix: 'Find the maximum per state first, then compare each claim with it.',
      prevent: 'Every selected column must be grouped or aggregated.',
    },
  ],
  experiments: [
    {
      name: 'A California claim is rescored higher',
      hypothesis: 'Raising policy 102 to 0.95 makes it California’s new top claim, replacing 101.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update fraud set fraud_score = 0.95 where policy_id = 102'],
      why: 'California’s maximum becomes 0.95, and only 102 equals it.',
      conclusion: 'Each state’s top is recomputed from its own claims every time.',
      changesResult: true,
    },
    {
      name: 'A low-scoring Ohio claim arrives',
      hypothesis: 'Adding a 0.20 claim in Ohio leaves the answer unchanged, because Ohio’s top is still 0.85.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into fraud (policy_id, state, fraud_score) values (110, 'Ohio', 0.20)"],
      why: 'The maximum only changes when a new score beats it.',
      conclusion: 'Rows below the top never appear and never affect the answer.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'An insurer’s fraud team can only investigate a few claims per state each week, so it wants the highest-scoring claims in every state.',
    statement: 'Return policy_id, state and fraud_score for the claims in the top 5 percent of fraud_score within their state — here, every claim whose score equals the highest score in its state, ties included. Order by state ascending, fraud_score descending, then policy_id ascending.',
    objective: 'Select the top row or rows of each group with a correlated subquery, keeping ties.',
    assumptions: [
      'The doocs page computes the top 5 percent as RANK() = 1 per state (highest score, ties kept); this problem follows that rule.',
      'Every state here has fewer than 21 claims, so the rule agrees with a literal PERCENT_RANK() <= 0.05 cut-off.',
      'fraud_score is a decimal between 0 and 1, as the doocs examples show (the page’s table lists it as int).',
    ],
    intuition: 'For each claim, ask “is there a higher score in my state?” If not, the claim is at the top and belongs in the answer.',
    construction: [
      'Read every claim as f.',
      'In a subquery, find the maximum score among claims of f’s state.',
      'Keep f when its score equals that maximum.',
      'Order by state, score descending, policy.',
    ],
    processing: 'FROM fraud f → WHERE runs the correlated MAX subquery per claim → SELECT → ORDER BY state, fraud_score desc, policy_id.',
    complexity: 'O(n²) as written (a subquery scan per claim); O(n log n) with RANK() or an index on (state, fraud_score).',
    mistakes: [
      'Comparing with every state’s maximum through IN without the state link.',
      'Using ROW_NUMBER, which drops tied top claims.',
      'Selecting policy_id beside MAX() in a GROUP BY state query.',
    ],
    hints: [
      'What is the highest score in Texas?',
      'How do you make a subquery look only at the outer claim’s state?',
      'Two claims tie at the top: should both be investigated?',
    ],
    edgeCases: [
      'Ties at the top: all kept.',
      'A state with one claim: that claim is the top.',
      'A lower score in one state equal to another state’s top.',
      'No claims: empty.',
    ],
    postgresNotes: [
      'Both PostgreSQL and MySQL 8 support RANK() and PERCENT_RANK(); the correlated form works in both and in older MySQL too.',
      'PostgreSQL rejects non-grouped columns next to an aggregate, which older MySQL allowed silently.',
    ],
    practice: 'Also return, for each state, how far the top claim’s score is above the state’s average score.',
  },
};
