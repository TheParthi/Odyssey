import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct u.user_id
from users u
where (select count(*)
       from users v
       where v.user_id = u.user_id
         and v.created_at::date between u.created_at::date and u.created_at::date + 7) >= 2
order by u.user_id;`;

export const repeatBuyersWithinSevenDays: SqlProblemDef = {
  id: 'repeat-buyers-within-seven-days',
  title: 'Shoppers who bought again within seven days',
  catalogueIds: ['lc2688'],
  interpreted: false,
  area: 14,
  concepts: ['a correlated subquery that counts nearby rows', 'comparing calendar dates of timestamps', 'an inclusive 7-day window across month ends', 'DISTINCT on the result'],
  tables: [
    {
      name: 'users',
      meaning: 'Purchases in a home-gadgets web shop; the table has no key and the same purchase can be recorded twice.',
      columns: [
        { name: 'user_id', type: 'integer', meaning: 'The shopper who made the purchase.' },
        { name: 'item', type: 'text', meaning: 'The product that was bought.' },
        { name: 'created_at', type: 'timestamp', meaning: 'When the purchase was made.' },
        { name: 'amount', type: 'integer', meaning: 'What the purchase cost, in whole rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Shopper 11 buys twice three days apart and shopper 15 buys on 20 and 25 January, so both are active; shopper 12’s purchases are ten days apart and shopper 13 bought once.',
      rows: {
        users: [
          [11, 'Wi-Fi Plug', '2024-03-04 10:15:00', 1299],
          [11, 'Motion Sensor', '2024-03-07 19:40:00', 2150],
          [12, 'Smart Bulb', '2024-03-01 08:00:00', 899],
          [12, 'Video Doorbell', '2024-03-11 08:30:00', 6499],
          [13, 'Air Purifier', '2024-03-02 14:20:00', 11999],
          [15, 'Robot Vacuum', '2024-01-01 11:00:00', 18999],
          [15, 'Spare Brushes', '2024-01-20 16:05:00', 499],
          [15, 'Dust Bags', '2024-01-25 09:30:00', 350],
        ],
      },
    },
    {
      id: 'window-edges',
      name: 'Exactly seven days, month ends and duplicates',
      why: 'Shoppers 21 and 22 buy on 31 May and 7 June (seven calendar days, inclusive) and shopper 25 buys twice on one day, so all are active; shopper 23’s gap over New Year is eight days; shopper 24 has one purchase recorded twice.',
      rows: {
        users: [
          [21, 'Smart Lock', '2024-05-31 22:00:00', 7999],
          [21, 'Door Sensor', '2024-06-07 09:00:00', 1199],
          [22, 'Thermostat', '2024-05-31 09:00:00', 9999],
          [22, 'Room Sensor', '2024-06-07 21:00:00', 1499],
          [23, 'Smart Speaker', '2024-12-28 12:00:00', 4999],
          [23, 'Speaker Stand', '2025-01-05 12:00:00', 799],
          [24, 'Leak Detector', '2024-08-14 17:45:00', 1899],
          [24, 'Leak Detector', '2024-08-14 17:45:00', 1899],
          [25, 'Smart Plug', '2024-09-09 08:10:00', 999],
          [25, 'Smart Plug', '2024-09-09 20:55:00', 999],
        ],
      },
    },
    {
      id: 'no-close-repeats',
      name: 'Nobody buys again within a week',
      why: 'Every shopper either bought once or waited more than seven days before buying again, so no shopper is active and the answer is empty.',
      rows: {
        users: [
          [31, 'Ceiling Fan Controller', '2024-04-01 10:00:00', 3499],
          [31, 'Fan Remote', '2024-04-09 10:00:00', 599],
          [32, 'Smart Blinds', '2024-02-27 15:00:00', 12999],
          [32, 'Blind Motor', '2024-03-08 15:00:00', 4599],
          [33, 'Kettle', '2024-06-15 07:30:00', 2799],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id'],
      rows: [[11], [15]],
    },
    'window-edges': {
      columns: ['user_id'],
      rows: [[21], [22], [24], [25]],
    },
    'no-close-repeats': {
      columns: ['user_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each active shopper’s id once, however many qualifying purchases they have.',
      why: 'The answer is a list of shoppers, and one shopper can pass the test on several of their purchases.',
      how: 'Shopper 15 passes on the 20 January purchase only, shopper 11 on 4 March; DISTINCT keeps one row for each.',
      alternatives: 'GROUP BY u.user_id would also collapse the repeated ids into one row per shopper.',
      tradeoff: 'DISTINCT states the intent directly when no aggregate is needed in the output.',
      when: 'Listing entities that have at least one row passing a test.',
    },
    {
      line: 2,
      what: 'Reads every purchase, calling the table u for "this purchase".',
      why: 'Each purchase is tested as a possible first purchase of a close pair.',
      how: 'The sample reads eight purchases by shoppers 11, 12, 13 and 15.',
      alternatives: 'Starting from a list of distinct shoppers would need a second step to find their purchases.',
      tradeoff: 'Testing every purchase is simple and the table is small per shopper.',
      when: 'Row-by-row tests that compare a row with other rows of the same table.',
    },
    {
      line: 3,
      what: 'Opens a subquery that counts purchases in a seven-day window starting at this purchase.',
      why: 'A shopper is active when some purchase has at least one other purchase in its window.',
      how: 'For shopper 11’s 4 March purchase the window is 4 to 11 March and holds 2 purchases.',
      alternatives: 'EXISTS with a condition that the other row differs would need a key this table does not have.',
      tradeoff: 'Counting includes the purchase itself, so the test is ">= 2" rather than ">= 1".',
      when: 'Detecting a second event within a time window when rows have no unique id.',
    },
    {
      line: 4,
      what: 'Scans the purchases again, calling them v for "the other purchase".',
      why: 'The window must be filled from the same table, so it is read a second time.',
      how: 'For each u row in the sample, all eight purchases are candidates before filtering.',
      alternatives: 'A window function such as LAG would see the neighbouring purchase in one pass.',
      tradeoff: 'The correlated form is drawable step by step but reads the table once per purchase.',
      when: 'Small tables, or when the logic must be traced row by row.',
    },
    {
      line: 5,
      what: 'Keeps only purchases by the same shopper.',
      why: 'Purchases by different shoppers never make anyone active.',
      how: 'For shopper 12’s purchase on 1 March only shopper 12’s two purchases remain.',
      alternatives: 'Forgetting this condition would count other shoppers’ purchases in the window.',
      tradeoff: 'The correlation to u.user_id is what makes the count personal.',
      when: 'Per-entity comparisons inside a correlated subquery.',
    },
    {
      line: 6,
      what: 'Keeps purchases whose calendar day lies from this purchase’s day to seven days later, inclusive.',
      why: 'The rule counts whole days, so 31 May and 7 June are within seven days whatever the clock time.',
      how: 'Shopper 22 bought on 31 May at 09:00 and on 7 June at 21:00; the dates are 7 apart, so both fall in the window.',
      alternatives: 'Comparing raw timestamps with interval \'7 days\' would drop shopper 22, whose purchases are 7 days 12 hours apart.',
      tradeoff: 'Casting to date matches the source’s day-based rule but cannot use a plain index on created_at.',
      when: 'Calendar-day rules such as "within a week" or "on consecutive days".',
    },
    {
      line: 7,
      what: 'Lists the active shoppers by id and ends the statement.',
      why: 'Any order is accepted; sorting by id makes the list easy to check.',
      how: 'The sample prints 11 and then 15.',
      alternatives: 'Leaving the ORDER BY out would be accepted, since order is not part of the answer.',
      tradeoff: 'A sort costs a little but gives a stable, readable output.',
      when: 'Presenting a set of ids to a person.',
    },
  ],
  alternatives: [
    {
      name: 'Previous purchase with LAG',
      sql: `select distinct user_id
from (select user_id, created_at,
             lag(created_at) over (partition by user_id order by created_at) as prev_at
      from users) t
where created_at::date - prev_at::date <= 7
order by user_id;`,
      verdict: 'equivalent',
      explanation: 'Sorting each shopper’s purchases in time, a close pair exists exactly when some purchase is at most seven days after the one before it.',
      readability: 'Natural once window functions are known; it compares each purchase with its neighbour only.',
      performance: 'One sort per shopper instead of one subquery per purchase, so it scales better.',
      prefer: 'This on large tables; the reference when the steps must be drawn without window functions.',
    },
    {
      name: 'Self-join on strictly later purchases',
      sql: `select distinct a.user_id
from users a
join users b on b.user_id = a.user_id
           and b.created_at > a.created_at
where b.created_at::date - a.created_at::date <= 7
order by a.user_id;`,
      verdict: 'differs',
      differsOn: ['window-edges'],
      explanation: 'Requiring a strictly later timestamp ignores a purchase recorded twice, so shopper 24 is dropped.',
      readability: 'Pairs purchases explicitly, which reads naturally.',
      performance: 'Builds every same-shopper pair, which grows quickly for frequent shoppers.',
      prefer: 'The reference, which follows the source in counting every recorded row.',
    },
  ],
  debugging: [
    {
      name: 'DATEDIFF from MySQL',
      sql: `select distinct u.user_id
from users u
join users v on v.user_id = u.user_id
where datediff(v.created_at, u.created_at) between 0 and 7;`,
      errorPattern: 'function datediff\\(timestamp without time zone, timestamp without time zone\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'datediff(v.created_at, u.created_at).',
      why: 'DATEDIFF is a MySQL function; PostgreSQL subtracts dates directly and gets a whole number of days.',
      diagnose: 'The error says no function datediff exists for these argument types.',
      fix: 'Write v.created_at::date - u.created_at::date.',
      prevent: 'Translate MySQL date functions to date subtraction, intervals and EXTRACT before running.',
    },
    {
      name: 'Exact timestamps instead of calendar days',
      sql: `select distinct u.user_id
from users u
where (select count(*)
       from users v
       where v.user_id = u.user_id
         and v.created_at between u.created_at and u.created_at + interval '7 days') >= 2
order by u.user_id;`,
      errorPattern: null,
      differsOn: ['window-edges'],
      what: 'No error, but shopper 22 disappears.',
      where: 'The window compares raw timestamps with a 7-day interval.',
      why: 'Shopper 22’s purchases are 7 days and 12 hours apart, outside a 168-hour window, though only seven calendar days apart.',
      diagnose: 'Look for pairs whose dates are 7 apart but whose second purchase is later in the day.',
      fix: 'Cast both sides to date before comparing.',
      prevent: 'Decide whether a rule counts days or hours, and compare values of that type.',
    },
  ],
  experiments: [
    {
      name: 'Shopper 12 buys again three days later',
      hypothesis: 'A purchase on 4 March puts shopper 12’s first and new purchases within seven days, making them active.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into users (user_id, item, created_at, amount) values (12, 'Bulb Hub', '2024-03-04 12:00:00', 1599)"],
      changesResult: true,
      why: 'The window from 1 to 8 March now holds two of shopper 12’s purchases.',
      conclusion: 'One extra purchase is enough to turn a shopper active when it lands within the window.',
    },
    {
      name: 'A six-day window on the sample',
      hypothesis: 'Shrinking the window to six days changes nothing in the sample, because the close pairs are three and five days apart.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select distinct u.user_id
from users u
where (select count(*)
       from users v
       where v.user_id = u.user_id
         and v.created_at::date between u.created_at::date and u.created_at::date + 6) >= 2
order by u.user_id;`,
      changesResult: false,
      why: 'Shopper 11’s gap is 3 days and shopper 15’s is 5, both inside six days; shopper 12’s 10-day gap is outside either way.',
      conclusion: 'The exact window size only matters for pairs near the boundary, which is why the edge case tests exactly seven days.',
    },
  ],
  teaching: {
    scenario: 'A home-gadgets web shop wants to find shoppers who come back quickly, buying again within a week of an earlier purchase.',
    statement: 'Return the user_id of every active shopper: one with two purchases whose calendar dates are at most seven days apart, inclusive (31 May and 7 June count). The table may contain duplicate rows. Any order is accepted.',
    objective: 'Test each row against other rows of the same shopper with a correlated subquery over a date window, then report each shopper once.',
    assumptions: ['"Within seven days" counts calendar days, ignoring the time of day; 31 May and 7 June are within seven days.', 'Two purchases on the same day count, because they are 0 days apart.', 'A purchase recorded twice is two rows and makes the shopper active.'],
    intuition: 'For each purchase, look seven days ahead in that shopper’s history; if the window holds anything besides the purchase itself, the shopper came back quickly.',
    construction: ['Read every purchase as u.', 'Count that shopper’s purchases whose date is from u’s date to seven days later.', 'Keep purchases where the count is at least 2.', 'Return each shopper once with DISTINCT.'],
    processing: 'FROM users u → for each row, the subquery filters users v by shopper and date window and counts → WHERE count >= 2 → SELECT DISTINCT user_id → ORDER BY.',
    complexity: 'The subquery scans the shopper’s purchases for each purchase: O(n × k) for n purchases and k per shopper; the LAG form is O(n log n).',
    mistakes: ['Comparing raw timestamps, which drops pairs seven calendar days apart but more than 168 hours.', 'Testing ">= 1" and making every shopper active through their own purchase.', 'Using DATEDIFF, which PostgreSQL does not have.'],
    hints: ['If you count purchases in a window that starts at this purchase, does the count include this purchase?', 'Should 31 May 09:00 and 7 June 21:00 count as within seven days?'],
    edgeCases: ['Exactly seven days apart across a month end: active.', 'Eight days apart across New Year: not active.', 'Two purchases on the same day: active.', 'A purchase recorded twice: active.', 'Only single or distant purchases: empty.'],
    postgresNotes: ['MySQL date functions (DATE_FORMAT, DATEDIFF, DATE_SUB, YEAR, MONTH) become to_char, date subtraction, interval arithmetic and EXTRACT in PostgreSQL.', 'In PostgreSQL date - date gives an integer number of days and date + 7 adds seven days; timestamp + interval keeps the clock time.'],
    practice: 'Change the query to also require that the two purchases are of different items.',
  },
};
