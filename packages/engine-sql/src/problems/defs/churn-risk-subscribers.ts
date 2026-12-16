import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.user_id,
       e.plan_name as current_plan,
       e.monthly_amount as current_monthly_amount,
       (select max(m.monthly_amount) from subscription_events m where m.user_id = e.user_id) as max_historical_amount,
       e.event_date - (select min(f.event_date) from subscription_events f where f.user_id = e.user_id) as days_as_subscriber
from subscription_events e
where e.event_date = (select max(l.event_date) from subscription_events l where l.user_id = e.user_id)
  and e.event_type <> 'cancel'
  and exists (select 1 from subscription_events d where d.user_id = e.user_id and d.event_type = 'downgrade')
  and 2 * e.monthly_amount < (select max(m.monthly_amount) from subscription_events m where m.user_id = e.user_id)
  and e.event_date - (select min(f.event_date) from subscription_events f where f.user_id = e.user_id) >= 60
order by days_as_subscriber desc, e.user_id;`;

const WINDOW_FORM = `with ranked as (
  select user_id, event_type, plan_name, monthly_amount, event_date,
         row_number() over (partition by user_id order by event_date desc, event_id desc) as rn,
         max(monthly_amount) over (partition by user_id) as max_amount,
         min(event_date) over (partition by user_id) as first_date,
         count(*) filter (where event_type = 'downgrade') over (partition by user_id) as downgrades
  from subscription_events
)
select user_id,
       plan_name as current_plan,
       monthly_amount as current_monthly_amount,
       max_amount as max_historical_amount,
       event_date - first_date as days_as_subscriber
from ranked
where rn = 1
  and event_type <> 'cancel'
  and downgrades >= 1
  and monthly_amount < 0.5 * max_amount
  and event_date - first_date >= 60
order by days_as_subscriber desc, user_id;`;

export const churnRiskSubscribers: SqlProblemDef = {
  id: 'churn-risk-subscribers',
  title: 'Subscribers drifting towards cancelling',
  catalogueIds: ['lc3716'],
  interpreted: false,
  area: 14,
  concepts: ['the latest row per group with a correlated MAX subquery', 'EXISTS for “did this ever happen”', 'per-user MAX and MIN as correlated subqueries', 'date subtraction gives whole days', 'ROW_NUMBER as the window version'],
  tables: [
    {
      name: 'subscription_events',
      meaning: 'Every change to a music-streaming subscription: when it started, each plan change, and cancellations. A user has at most one event per day.',
      columns: [
        { name: 'event_id', type: 'integer', primaryKey: true, meaning: 'Event number, unique across all users.' },
        { name: 'user_id', type: 'integer', meaning: 'The subscriber the event belongs to.' },
        { name: 'event_date', type: 'date', meaning: 'Day the event took effect.' },
        { name: 'event_type', type: 'text', meaning: "'start', 'upgrade', 'downgrade' or 'cancel'." },
        { name: 'plan_name', type: 'text', meaning: 'The plan the user is on after this event.' },
        { name: 'monthly_amount', type: 'numeric(8,2)', meaning: 'Monthly price after this event, in dollars; 0.00 for a cancel.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Users 11 and 16 match every rule. User 12 cancelled last, 13 is still above half its peak price, 14 has only 36 days, and 15 never downgraded (it cancelled and came back cheaper).',
      rows: {
        subscription_events: [
          [1, 11, '2025-01-05', 'start', 'Premium', 29.99],
          [2, 11, '2025-02-10', 'downgrade', 'Standard', 19.99],
          [3, 11, '2025-04-01', 'downgrade', 'Basic', 9.99],
          [4, 12, '2025-01-10', 'start', 'Premium', 29.99],
          [5, 12, '2025-03-15', 'downgrade', 'Basic', 9.99],
          [6, 12, '2025-04-20', 'cancel', 'Basic', 0.0],
          [7, 13, '2025-02-01', 'start', 'Standard', 19.99],
          [8, 13, '2025-03-01', 'upgrade', 'Premium', 29.99],
          [9, 13, '2025-04-15', 'downgrade', 'Standard', 19.99],
          [10, 14, '2025-01-20', 'start', 'Family', 39.99],
          [11, 14, '2025-02-25', 'downgrade', 'Basic', 9.99],
          [12, 15, '2024-11-01', 'start', 'Premium', 29.99],
          [13, 15, '2024-12-01', 'cancel', 'Premium', 0.0],
          [14, 15, '2025-01-15', 'start', 'Basic', 9.99],
          [15, 16, '2024-10-01', 'start', 'Family', 49.99],
          [16, 16, '2024-12-01', 'downgrade', 'Standard', 19.99],
          [17, 16, '2025-03-01', 'downgrade', 'Basic', 9.99],
        ],
      },
    },
    {
      id: 'day-and-price-edges',
      name: 'Exactly 60 days, exactly half, a cancel in the middle',
      why: 'User 20 crosses a year end and user 21 a month end, both landing on exactly 60 days, so they tie and user id decides. User 22 pays exactly half its peak (not under half), 23 has 59 days, and 24 cancelled once but came back, so its last event is not a cancel.',
      rows: {
        subscription_events: [
          [31, 20, '2024-12-31', 'start', 'Pro', 30.0],
          [32, 20, '2025-02-01', 'downgrade', 'Plus', 20.0],
          [33, 20, '2025-03-01', 'downgrade', 'Lite', 10.0],
          [34, 21, '2025-01-01', 'start', 'Pro', 30.0],
          [35, 21, '2025-03-02', 'downgrade', 'Lite', 12.0],
          [36, 22, '2025-01-01', 'start', 'Pro', 30.0],
          [37, 22, '2025-03-02', 'downgrade', 'Half', 15.0],
          [38, 23, '2025-01-02', 'start', 'Pro', 30.0],
          [39, 23, '2025-03-02', 'downgrade', 'Lite', 12.0],
          [40, 24, '2024-11-01', 'start', 'Pro', 30.0],
          [41, 24, '2024-12-01', 'downgrade', 'Lite', 10.0],
          [42, 24, '2025-01-15', 'cancel', 'Lite', 0.0],
          [43, 24, '2025-03-01', 'start', 'Lite', 10.0],
        ],
      },
    },
    {
      id: 'no-risk',
      name: 'No churn risk',
      why: 'One user already cancelled, one upgraded without ever downgrading, and one downgraded only a week after joining, so nobody is reported and the answer is empty.',
      rows: {
        subscription_events: [
          [51, 31, '2025-01-01', 'start', 'Premium', 29.99],
          [52, 31, '2025-02-01', 'downgrade', 'Basic', 9.99],
          [53, 31, '2025-04-01', 'cancel', 'Basic', 0.0],
          [54, 32, '2025-01-01', 'start', 'Basic', 9.99],
          [55, 32, '2025-05-01', 'upgrade', 'Premium', 29.99],
          [56, 33, '2025-04-01', 'start', 'Premium', 29.99],
          [57, 33, '2025-04-08', 'downgrade', 'Basic', 9.99],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'current_plan', 'current_monthly_amount', 'max_historical_amount', 'days_as_subscriber'],
      rows: [[16, 'Basic', '9.99', '49.99', 151], [11, 'Basic', '9.99', '29.99', 86]],
    },
    'day-and-price-edges': {
      columns: ['user_id', 'current_plan', 'current_monthly_amount', 'max_historical_amount', 'days_as_subscriber'],
      rows: [[24, 'Lite', '10.00', '30.00', 120], [20, 'Lite', '10.00', '30.00', 60], [21, 'Lite', '12.00', '30.00', 60]],
    },
    'no-risk': {
      columns: ['user_id', 'current_plan', 'current_monthly_amount', 'max_historical_amount', 'days_as_subscriber'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the subscriber’s number from their latest event row.',
      why: 'Each user appears once, through the single row that is their most recent event.',
      how: 'For user 11 the surviving row is event 3 on 2025-04-01; its user_id is 11.',
      alternatives: 'A GROUP BY user_id version could return the id, but not the latest plan name without another trick.',
      tradeoff: 'Keeping one whole row per user lets plan and price come straight from it.',
      when: 'Reports about each entity’s current state taken from an event log.',
    },
    {
      line: 2,
      what: 'Shows the plan the user is on now.',
      why: 'The latest event records the plan in effect after it, which is the current plan.',
      how: 'User 11’s latest event moved them to Basic, so current_plan is Basic.',
      alternatives: 'A window function such as first_value(plan_name) over (… order by event_date desc) reads it too.',
      tradeoff: 'Reading it from the filtered row needs no extra machinery.',
      when: 'Whenever the “current” value is the value on the newest row.',
    },
    {
      line: 3,
      what: 'Shows the monthly price the user pays now.',
      why: 'The price check compares this current amount with the historical maximum.',
      how: 'User 11 pays 9.99 after event 3; user 16 also pays 9.99 after event 17.',
      alternatives: 'It could be fetched with another correlated subquery, but this row already holds it.',
      tradeoff: 'Using the row’s own column avoids a second lookup.',
      when: 'Current-state columns of a latest-row query.',
    },
    {
      line: 4,
      what: 'Looks up the highest monthly price the user ever paid.',
      why: 'max_historical_amount is part of the output and the yardstick for “under half”.',
      how: 'For user 11 the subquery scans events 1 to 3 and returns 29.99; for user 16 it returns 49.99.',
      alternatives: 'max(monthly_amount) over (partition by user_id) computes it for every row at once.',
      tradeoff: 'A correlated subquery is easy to read and drawable; the window form scans once for all users.',
      when: 'Per-row comparisons with a per-group maximum.',
    },
    {
      line: 5,
      what: 'Counts the days from the user’s first event to their latest one.',
      why: 'days_as_subscriber measures how long the user has been with the service.',
      how: 'Subtracting two dates gives an integer: 2025-04-01 minus 2025-01-05 is 86 for user 11.',
      alternatives: 'age(e.event_date, first_date) returns an interval in months and days instead of a day count.',
      tradeoff: 'Plain date subtraction gives whole days directly, which is what the question measures.',
      when: 'Tenure, gaps and durations between two dates.',
    },
    {
      line: 6,
      what: 'Reads every subscription event, calling the table `e`.',
      why: 'The query keeps one event row per user and the alias lets the subqueries refer back to it.',
      how: 'The sample has 17 events for six users.',
      alternatives: 'Starting from a users table would need a join back to the events anyway.',
      tradeoff: 'One table with correlated lookups keeps the whole query a single SELECT.',
      when: 'Event-log questions answered per entity.',
    },
    {
      line: 7,
      what: 'Keeps only each user’s most recent event.',
      why: 'The current plan, price and the “last event is not a cancel” rule all depend on the latest row.',
      how: 'For user 12 the latest date is 2025-04-20, so only event 6 survives for that user.',
      alternatives: 'row_number() over (partition by user_id order by event_date desc) = 1 in a CTE does the same.',
      tradeoff: 'This relies on one event per user per day; ROW_NUMBER with event_id as a tie-breaker does not.',
      when: 'Picking the latest row per group without window functions.',
    },
    {
      line: 8,
      what: 'Drops users whose latest event is a cancellation.',
      why: 'Someone who already cancelled has churned; they are no longer a risk to watch.',
      how: 'User 12’s latest event 6 is a cancel, so user 12 is removed here.',
      alternatives: 'NOT EXISTS any cancel would wrongly drop users like 24 who cancelled once and came back.',
      tradeoff: 'Testing only the latest event matches the rule exactly.',
      when: 'Rules about a subject’s current status.',
    },
    {
      line: 9,
      what: 'Requires at least one downgrade anywhere in the user’s history.',
      why: 'Churn risk is signalled by having moved to a cheaper plan at some point.',
      how: 'User 15 has events start, cancel, start but no downgrade, so EXISTS is false and the user is dropped.',
      alternatives: "(select count(*) … where d.event_type = 'downgrade') >= 1 asks the same with a count.",
      tradeoff: 'EXISTS can stop at the first match; a count reads every matching row.',
      when: '“Has this ever happened” checks.',
    },
    {
      line: 10,
      what: 'Requires the current price to be strictly under half of the highest price.',
      why: 'A large drop in spending is the second warning sign; exactly half does not count.',
      how: 'User 13: 2 × 19.99 = 39.98 is not under 29.99, so it fails. User 11: 2 × 9.99 = 19.98 < 29.99 passes.',
      alternatives: 'e.monthly_amount < 0.5 * (select max(…)) is the same test written as a fraction.',
      tradeoff: 'Doubling the left side keeps the comparison in exact numeric arithmetic either way.',
      when: 'Ratio thresholds against a group maximum.',
    },
    {
      line: 11,
      what: 'Requires at least 60 days between the first and the latest event.',
      why: 'Short-lived subscribers are too new to count as churn risks.',
      how: 'User 14: 2025-02-25 minus 2025-01-20 is 36 days, under 60, so it is dropped.',
      alternatives: "e.event_date >= (select min(…)) + 60 expresses the same rule as date + integer.",
      tradeoff: 'Repeating the output expression makes the threshold easy to match with the column shown.',
      when: 'Tenure, age and minimum-duration thresholds.',
    },
    {
      line: 12,
      what: 'Lists the longest-standing subscribers first, ties broken by smaller user id.',
      why: 'The question orders by days_as_subscriber descending, then user_id ascending.',
      how: 'Sample: user 16 (151 days) before user 11 (86 days). In the edge case users 20 and 21 both have 60 days, so 20 comes first.',
      alternatives: 'Ordering by the full expression instead of the alias gives the same order.',
      tradeoff: 'A bare output alias in ORDER BY is the clearest form PostgreSQL allows.',
      when: 'Ranked lists with a stated tie-breaker.',
    },
  ],
  alternatives: [
    {
      name: 'ROW_NUMBER and window aggregates in a CTE',
      sql: WINDOW_FORM,
      verdict: 'equivalent',
      explanation: 'Each event row learns its user’s rank by date, maximum price, first date and number of downgrades; the outer query keeps rank 1 and applies the rules.',
      readability: 'Everything per user is computed in one place, and event_id breaks any same-day tie.',
      performance: 'One sort per user instead of several correlated lookups per row; better on large logs.',
      prefer: 'This in production on large tables; the correlated form for learning and for the logical trace.',
    },
    {
      name: 'Excluding anyone who ever cancelled',
      sql: `select e.user_id,
       e.plan_name as current_plan,
       e.monthly_amount as current_monthly_amount,
       (select max(m.monthly_amount) from subscription_events m where m.user_id = e.user_id) as max_historical_amount,
       e.event_date - (select min(f.event_date) from subscription_events f where f.user_id = e.user_id) as days_as_subscriber
from subscription_events e
where e.event_date = (select max(l.event_date) from subscription_events l where l.user_id = e.user_id)
  and not exists (select 1 from subscription_events c where c.user_id = e.user_id and c.event_type = 'cancel')
  and exists (select 1 from subscription_events d where d.user_id = e.user_id and d.event_type = 'downgrade')
  and 2 * e.monthly_amount < (select max(m.monthly_amount) from subscription_events m where m.user_id = e.user_id)
  and e.event_date - (select min(f.event_date) from subscription_events f where f.user_id = e.user_id) >= 60
order by days_as_subscriber desc, e.user_id;`,
      verdict: 'differs',
      differsOn: ['day-and-price-edges'],
      explanation: 'User 24 cancelled in January and resubscribed in March. Their last event is a start, so they are at risk, but this version drops them for the old cancel.',
      readability: 'Reads naturally, which hides the mistake.',
      performance: 'Similar.',
      prefer: 'The reference: the rule is about the last event only.',
    },
  ],
  debugging: [
    {
      name: '“At most half” instead of “under half”',
      sql: `select e.user_id,
       e.plan_name as current_plan,
       e.monthly_amount as current_monthly_amount,
       (select max(m.monthly_amount) from subscription_events m where m.user_id = e.user_id) as max_historical_amount,
       e.event_date - (select min(f.event_date) from subscription_events f where f.user_id = e.user_id) as days_as_subscriber
from subscription_events e
where e.event_date = (select max(l.event_date) from subscription_events l where l.user_id = e.user_id)
  and e.event_type <> 'cancel'
  and exists (select 1 from subscription_events d where d.user_id = e.user_id and d.event_type = 'downgrade')
  and 2 * e.monthly_amount <= (select max(m.monthly_amount) from subscription_events m where m.user_id = e.user_id)
  and e.event_date - (select min(f.event_date) from subscription_events f where f.user_id = e.user_id) >= 60
order by days_as_subscriber desc, e.user_id;`,
      errorPattern: null,
      differsOn: ['day-and-price-edges'],
      what: 'No error, but user 22, who pays exactly 15.00 of a 30.00 peak, is reported.',
      where: 'The price line uses `<=` instead of `<`.',
      why: '“Less than half” is strict; exactly half is not less than half.',
      diagnose: 'Look for a reported user whose current amount is exactly half of the maximum.',
      fix: 'Use a strict `<`.',
      prevent: 'Turn each threshold in the question into a boundary test case before writing the comparison.',
    },
    {
      name: 'MySQL DATEDIFF',
      sql: `select user_id, datediff(max(event_date), min(event_date)) as days_as_subscriber
from subscription_events
group by user_id;`,
      errorPattern: 'function datediff\\(date, date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`datediff(max(event_date), min(event_date))`.',
      why: 'DATEDIFF is MySQL’s; in PostgreSQL subtracting one date from another already returns the number of days.',
      diagnose: 'The error says no function datediff accepts two dates.',
      fix: 'Write max(event_date) - min(event_date).',
      prevent: 'Translate MySQL date helpers to plain date arithmetic, intervals and EXTRACT.',
    },
  ],
  experiments: [
    {
      name: 'User 13 drops to the cheapest plan',
      hypothesis: 'A further downgrade to 9.99 pushes user 13 under half of its 29.99 peak and onto the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into subscription_events (event_id, user_id, event_date, event_type, plan_name, monthly_amount) values (18, 13, '2025-05-01', 'downgrade', 'Basic', 9.99)"],
      why: 'User 13’s latest event is now this downgrade: 2 × 9.99 = 19.98 is under 29.99, and 2025-05-01 minus 2025-02-01 is 89 days.',
      conclusion: 'A new latest event changes the current plan and price, and with them the verdict.',
      changesResult: true,
    },
    {
      name: 'Half as a fraction instead of doubling',
      hypothesis: 'Writing the price rule as monthly_amount < 0.5 * max gives the same rows.',
      caseId: 'day-and-price-edges',
      before: REFERENCE,
      after: `select e.user_id,
       e.plan_name as current_plan,
       e.monthly_amount as current_monthly_amount,
       (select max(m.monthly_amount) from subscription_events m where m.user_id = e.user_id) as max_historical_amount,
       e.event_date - (select min(f.event_date) from subscription_events f where f.user_id = e.user_id) as days_as_subscriber
from subscription_events e
where e.event_date = (select max(l.event_date) from subscription_events l where l.user_id = e.user_id)
  and e.event_type <> 'cancel'
  and exists (select 1 from subscription_events d where d.user_id = e.user_id and d.event_type = 'downgrade')
  and e.monthly_amount < 0.5 * (select max(m.monthly_amount) from subscription_events m where m.user_id = e.user_id)
  and e.event_date - (select min(f.event_date) from subscription_events f where f.user_id = e.user_id) >= 60
order by days_as_subscriber desc, e.user_id;`,
      why: 'numeric arithmetic is exact, so 15.00 < 0.5 × 30.00 is false just like 30.00 < 30.00.',
      conclusion: 'With numeric (not float) money, the two spellings of “under half” agree even at the boundary.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A music-streaming service wants an early-warning list of subscribers who are still paying but have been trimming their plan, so the retention team can reach out before they cancel.',
    statement: 'Return user_id, current_plan, current_monthly_amount, max_historical_amount and days_as_subscriber for every user whose latest event is not a cancel, who downgraded at least once, whose current monthly amount is less than half of the highest amount they ever paid, and whose first and latest events are at least 60 days apart. Order by days_as_subscriber descending, then user_id ascending.',
    objective: 'Pick each user’s latest row with a correlated MAX, and check history-wide rules with EXISTS and correlated MAX/MIN subqueries.',
    assumptions: ['A user has at most one event per day, so the latest date identifies one row.', 'days_as_subscriber is the number of days from the first event to the latest event.', 'A cancel event has monthly_amount 0.00.'],
    intuition: 'Stand on each user’s newest event: it tells you the current plan and price. Then look back over the whole history for a downgrade, the highest price, and the first date.',
    construction: ['Keep the row whose event_date equals the user’s maximum event_date.', 'Drop it if that event is a cancel.', 'Require EXISTS a downgrade for the user.', 'Compare twice the current price with the user’s maximum price.', 'Compute the tenure as latest date minus first date and require 60 or more.', 'Order by tenure descending, then user id.'],
    processing: 'FROM subscription_events e → WHERE latest row, not cancel, has a downgrade, price under half, tenure ≥ 60 (each with a correlated subquery) → SELECT current columns and looked-up max and tenure → ORDER BY.',
    complexity: 'Each row runs a few correlated lookups over the same user’s events: about O(n · k) for n events and k events per user, or O(n log n) with the window version.',
    mistakes: ['Excluding users who ever cancelled instead of those whose last event is a cancel.', 'Using <= for “less than half”.', 'Taking the plan from MAX(plan_name), which is alphabetical, not the latest.', 'Using MySQL’s DATEDIFF.'],
    hints: ['Which single row per user tells you the current plan?', 'How do you ask “did this user ever downgrade?” without joining?', 'What does date minus date return in PostgreSQL?'],
    edgeCases: ['Exactly 60 days passes; 59 does not.', 'Exactly half the peak price fails.', 'A cancel followed by a restart is not a current cancel.', 'Tenure crossing a month or year end.', 'Nobody at risk: empty result.'],
    postgresNotes: ['MySQL’s DATEDIFF(a, b) becomes a - b on two dates in PostgreSQL, which returns an integer number of days.', 'MySQL’s DATE_SUB(d, INTERVAL 60 DAY) becomes d - 60 or d - interval \'60 days\'.', 'Store money as numeric so “exactly half” compares exactly.'],
    practice: 'Also return the date of each at-risk user’s most recent downgrade.',
  },
};
