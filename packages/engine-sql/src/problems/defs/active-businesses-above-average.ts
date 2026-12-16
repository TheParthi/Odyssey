import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.business_id
from events e
where e.occurrences > (select avg(x.occurrences) from events x where x.event_type = e.event_type)
group by e.business_id
having count(*) > 1
order by e.business_id;`;

export const activeBusinessesAboveAverage: SqlProblemDef = {
  id: 'active-businesses-above-average',
  title: 'Businesses above average on more than one event type',
  catalogueIds: ['lc1126'],
  interpreted: false,
  area: 10,
  concepts: [
    'a per-group average as a correlated subquery',
    'strictly greater than: ties do not count',
    'WHERE filters rows before GROUP BY',
    'HAVING COUNT(*) > 1',
  ],
  tables: [
    {
      name: 'events',
      meaning: 'How often each local business on a city guide app received each kind of customer interaction last month.',
      columns: [
        { name: 'business_id', type: 'integer', primaryKey: true, meaning: 'The business listed on the guide.' },
        { name: 'event_type', type: 'text', primaryKey: true, meaning: "The kind of interaction, such as 'reviews', 'ads', 'page views' or 'check-ins'." },
        { name: 'occurrences', type: 'integer', meaning: 'How many times that interaction happened for the business.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Averages: reviews 8.5, ads 6.25, page views 48.33, check-ins 5. Business 1 beats reviews and page views and business 5 beats reviews and ads, so both qualify; businesses 2 and 4 beat only one type each.',
      rows: {
        events: [
          [1, 'reviews', 12],
          [1, 'ads', 3],
          [1, 'page views', 50],
          [2, 'reviews', 4],
          [2, 'ads', 9],
          [2, 'page views', 25],
          [3, 'reviews', 8],
          [3, 'ads', 6],
          [4, 'page views', 70],
          [4, 'check-ins', 5],
          [5, 'reviews', 10],
          [5, 'ads', 7],
        ],
      },
    },
    {
      id: 'ties-and-single',
      name: 'Exactly on the average',
      why: 'Ads average 8 and reviews average 10. Business 13 equals the ads average and business 14 equals the reviews average and is the only business with stories, so neither is strictly above twice; only business 12 qualifies.',
      rows: {
        events: [
          [11, 'ads', 6],
          [11, 'reviews', 4],
          [12, 'ads', 10],
          [12, 'reviews', 14],
          [13, 'ads', 8],
          [13, 'reviews', 12],
          [14, 'reviews', 10],
          [14, 'stories', 3],
        ],
      },
    },
    {
      id: 'nobody-twice',
      name: 'Above average only once each',
      why: 'Business 21 leads on ads and business 22 leads on reviews, but neither leads on two types, so the answer is empty.',
      rows: {
        events: [
          [21, 'ads', 9],
          [21, 'reviews', 2],
          [22, 'ads', 3],
          [22, 'reviews', 8],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['business_id'],
      rows: [[1], [5]],
    },
    'ties-and-single': {
      columns: ['business_id'],
      rows: [[12]],
    },
    'nobody-twice': {
      columns: ['business_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number of each business that passes both tests.',
      why: 'The question only asks which businesses are active, not by how much.',
      how: 'In the sample, businesses 1 and 5 survive the WHERE and HAVING filters.',
      alternatives: 'Adding count(*) as types_above would also show how many types each beat.',
      tradeoff: 'A single key column keeps the answer exactly in the requested shape.',
      when: 'Membership questions answered by a filtered grouping.',
    },
    {
      line: 2,
      what: 'Reads every (business, event type) row, calling the outer copy `e`.',
      why: 'Each row is one score that must be compared with its own type’s average.',
      how: 'Twelve rows enter in the sample, one per business and type.',
      alternatives: 'Joining to a derived table of per-type averages is the common alternative shape.',
      tradeoff: 'Reading the table twice (outer and subquery) is fine at this size and easy to trace.',
      when: 'Comparing each row with a statistic of its own group.',
    },
    {
      line: 3,
      what: 'Keeps rows whose occurrences are strictly above the average for the same event type.',
      why: 'An active type is one where the business beats the type’s average, and equal is not above.',
      how: 'Reviews average (12 + 4 + 8 + 10) / 4 = 8.5, so business 1 (12) and 5 (10) pass and business 3 (8) does not.',
      alternatives: 'avg(occurrences) over (partition by event_type) computes the same average with a window function.',
      tradeoff: 'The correlated subquery is drawable and clear; the window form scans once on large tables.',
      when: 'Row-versus-group comparisons without window functions.',
    },
    {
      line: 4,
      what: 'Makes one group per business from the rows that passed.',
      why: 'The number of beaten types is counted per business.',
      how: 'Business 1 keeps reviews and page views, two rows; business 2 keeps only ads, one row.',
      alternatives: 'Grouping by business_id and counting distinct event_type gives the same, because the key forbids repeats.',
      tradeoff: 'Filtering before grouping means count(*) already counts only beaten types.',
      when: 'Counting qualifying rows per entity.',
    },
    {
      line: 5,
      what: 'Keeps businesses that beat their average on more than one event type.',
      why: 'One strong type is not enough; the business must be active in at least two.',
      how: 'Businesses 1 and 5 have two rows each and pass; businesses 2 and 4 have one and fail.',
      alternatives: 'having count(*) >= 2 is the same test for whole counts.',
      tradeoff: 'Writing > 1 mirrors the wording “more than one” directly.',
      when: 'Thresholds on how many qualifying rows a group has.',
    },
    {
      line: 6,
      what: 'Lists businesses by number and ends the statement.',
      why: 'Any order is accepted; numeric order makes the result easy to check.',
      how: 'Business 1 is listed before business 5.',
      alternatives: 'Ordering by how many types were beaten would rank the most active first.',
      tradeoff: 'Key order is deterministic and neutral.',
      when: 'Presenting a short list of ids.',
    },
  ],
  alternatives: [
    {
      name: 'Join to per-type averages',
      sql: `select e.business_id
from events e
join (select event_type, avg(occurrences) as avg_occ from events group by event_type) a
  on a.event_type = e.event_type
where e.occurrences > a.avg_occ
group by e.business_id
having count(*) > 1
order by e.business_id;`,
      verdict: 'equivalent',
      explanation: 'The averages are computed once per type in a derived table and joined back to every row.',
      readability: 'Makes the averages a visible step, which many people find clearer.',
      performance: 'One aggregation and one join; no per-row subquery.',
      prefer: 'This on large tables; the reference while learning, because the trace cannot draw a derived table.',
    },
    {
      name: 'At or above the average',
      sql: `select e.business_id
from events e
where e.occurrences >= (select avg(x.occurrences) from events x where x.event_type = e.event_type)
group by e.business_id
having count(*) > 1
order by e.business_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'ties-and-single'],
      explanation: 'Ties now count. Business 4 is the only one with check-ins, so it always equals that average; business 13 equals the ads average and business 14 equals both of its averages.',
      readability: 'One character different from the reference.',
      performance: 'The same.',
      prefer: 'The reference: the rule is strictly greater than the average.',
    },
  ],
  debugging: [
    {
      name: 'Aggregate in WHERE',
      sql: `select e.business_id
from events e
where e.occurrences > avg(e.occurrences)
group by e.business_id
having count(*) > 1;`,
      errorPattern: 'aggregate functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: '`avg(e.occurrences)` inside WHERE.',
      why: 'WHERE runs on single rows before any grouping, so there is no group to average yet.',
      diagnose: 'An “aggregate functions are not allowed in WHERE” error.',
      fix: 'Compute the average in a subquery over the same event type.',
      prevent: 'Remember the order: WHERE sees rows, HAVING sees groups.',
    },
    {
      name: 'One average for all types',
      sql: `select e.business_id
from events e
where e.occurrences > (select avg(x.occurrences) from events x)
group by e.business_id
having count(*) > 1
order by e.business_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but the sample answer is empty instead of businesses 1 and 5.',
      where: 'The subquery has no `where x.event_type = e.event_type`.',
      why: 'Every row is compared with the average over all types (about 17.4), which page views beat easily and reviews and ads never do.',
      diagnose: 'Types with large numbers dominate, and small-number types never count as active.',
      fix: 'Correlate the subquery on the event type.',
      prevent: 'Check that a “group average” subquery mentions the outer row’s group.',
    },
  ],
  experiments: [
    {
      name: 'Business 2 records check-ins',
      hypothesis: 'Nine check-ins lift the check-ins average to 7 and give business 2 a second beaten type.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into events (business_id, event_type, occurrences) values (2, 'check-ins', 9)"],
      why: 'Check-ins average (5 + 9) / 2 = 7; business 2 beats it with 9 and already beat ads, so it now qualifies.',
      conclusion: 'A new row changes both the average and the comparison, so averages must be recomputed with the data.',
      changesResult: true,
    },
    {
      name: 'Count distinct event types instead of rows',
      hypothesis: 'count(distinct e.event_type) > 1 gives the same businesses, because a business has each type at most once.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.business_id
from events e
where e.occurrences > (select avg(x.occurrences) from events x where x.event_type = e.event_type)
group by e.business_id
having count(distinct e.event_type) > 1
order by e.business_id;`,
      why: 'The key (business_id, event_type) means each surviving row is a different type.',
      conclusion: 'DISTINCT is only needed when the key does not already guarantee uniqueness.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A city guide app tracks how often each listed business receives reviews, ad clicks, page views and check-ins. The sales team wants businesses that stand out on several kinds of activity.',
    statement: 'The average activity of an event type is the mean of occurrences over all businesses that have that type. Return business_id for every business that has more than one event type on which its occurrences are strictly greater than that type’s average. Any order is accepted.',
    objective: 'Compare each row with its own group’s average using a correlated subquery, then count the qualifying rows per business with HAVING.',
    assumptions: [
      'Each business has at most one row per event type, as the key guarantees.',
      'The average of a type is taken over the businesses that have a row for it.',
      'Equal to the average does not count as above it.',
    ],
    intuition: 'First mark every row where the business beats its type’s average. Then a business is active if it has at least two marked rows.',
    construction: [
      'For each row, compute the average occurrences of the same event type.',
      'Keep rows strictly above that average.',
      'Group the survivors by business.',
      'Keep businesses with more than one surviving row.',
    ],
    processing: 'FROM events e → WHERE occurrences > (average for e’s type) → GROUP BY business → HAVING count(*) > 1 → SELECT → ORDER BY.',
    complexity: 'The correlated average runs once per row: about O(n²) without an index on event_type; a derived table or window makes it O(n) plus one aggregation.',
    mistakes: [
      'Using >= so ties, including single-business types, count as above average.',
      'Comparing against one average over all types.',
      'Putting avg() directly in WHERE.',
      'Using HAVING count(*) >= 1, which accepts one strong type.',
    ],
    hints: [
      'What does the average of a type with one business equal?',
      'Should the type filter be applied before or after grouping by business?',
      'How does the subquery know which event type the current row has?',
    ],
    edgeCases: [
      'A business exactly on an average: not above it.',
      'An event type only one business has: never strictly above.',
      'A business above average on exactly one type: excluded.',
      'Non-integer averages such as 48.33.',
      'No business above average twice: an empty result.',
    ],
    postgresNotes: [
      'avg() of an integer column returns numeric in PostgreSQL, so comparisons with fractional averages like 8.5 are exact.',
      'Window functions such as avg(...) over (partition by event_type) exist in both PostgreSQL and MySQL 8, but cannot be used in WHERE directly in either.',
    ],
    practice: 'Also return, for each active business, how many event types it beats the average on.',
  },
};
