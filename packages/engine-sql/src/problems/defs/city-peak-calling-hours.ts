import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.city, extract(hour from c.call_time)::int as peak_calling_hour, count(*) as number_of_calls
from calls c
group by c.city, extract(hour from c.call_time)
having count(*) = (select count(*)
                   from calls x
                   where x.city = c.city
                   group by extract(hour from x.call_time)
                   order by count(*) desc
                   limit 1)
order by peak_calling_hour desc, c.city desc;`;

export const cityPeakCallingHours: SqlProblemDef = {
  id: 'city-peak-calling-hours',
  title: 'Peak calling hours in each city',
  catalogueIds: ['lc2984'],
  interpreted: false,
  area: 10,
  concepts: ['EXTRACT(hour FROM …) as a grouping key', 'GROUP BY two keys', 'HAVING against a correlated per-city maximum', 'ties kept'],
  tables: [
    {
      name: 'calls',
      meaning: 'Calls placed through a regional taxi dispatch line, with the city the caller was in.',
      columns: [
        { name: 'caller_id', type: 'integer', primaryKey: true, meaning: 'The customer who placed the call.' },
        { name: 'recipient_id', type: 'integer', primaryKey: true, meaning: 'The dispatcher who answered.' },
        { name: 'call_time', type: 'timestamp', primaryKey: true, meaning: 'When the call started, in local time.' },
        { name: 'city', type: 'text', meaning: 'The city the call came from.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Leeds peaks at 9 with 3 calls, Osaka at 21 with 2, and Porto has 2 calls at both 11 and 18, so Porto appears twice.',
      rows: {
        calls: [
          [12, 401, '2025-02-03 09:05:00', 'Leeds'],
          [15, 401, '2025-02-03 09:41:00', 'Leeds'],
          [12, 402, '2025-02-04 09:12:00', 'Leeds'],
          [18, 402, '2025-02-04 14:30:00', 'Leeds'],
          [21, 405, '2025-02-03 18:02:00', 'Porto'],
          [22, 405, '2025-02-03 18:47:00', 'Porto'],
          [23, 406, '2025-02-04 11:20:00', 'Porto'],
          [21, 406, '2025-02-05 11:55:00', 'Porto'],
          [24, 405, '2025-02-05 07:10:00', 'Porto'],
          [31, 409, '2025-02-03 21:15:00', 'Osaka'],
          [32, 409, '2025-02-04 21:50:00', 'Osaka'],
        ],
      },
    },
    {
      id: 'hour-edges-across-days',
      name: 'Hour boundaries, midnight and several days',
      why: 'Lima’s 09:59:59 is hour 9 and 10:00:00 is hour 10; its three 10 o’clock calls fall on different days but count together. Kyiv peaks at hour 0, and Bern ties hours 23 and 0.',
      rows: {
        calls: [
          [51, 601, '2025-03-10 09:59:59', 'Lima'],
          [52, 601, '2025-03-10 10:00:00', 'Lima'],
          [53, 602, '2025-03-11 10:15:00', 'Lima'],
          [51, 602, '2025-03-12 10:40:00', 'Lima'],
          [54, 601, '2025-03-11 09:10:00', 'Lima'],
          [61, 611, '2025-03-10 00:05:00', 'Kyiv'],
          [62, 611, '2025-03-11 00:50:00', 'Kyiv'],
          [63, 612, '2025-03-11 23:59:00', 'Kyiv'],
          [71, 621, '2025-03-10 23:10:00', 'Bern'],
          [72, 621, '2025-03-11 00:20:00', 'Bern'],
        ],
      },
    },
    {
      id: 'no-calls',
      name: 'No calls logged',
      why: 'With an empty calls table no city has any hour at all, so the answer is empty rather than a row with 0 calls.',
      rows: { calls: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['city', 'peak_calling_hour', 'number_of_calls'],
      rows: [['Osaka', 21, 2], ['Porto', 18, 2], ['Porto', 11, 2], ['Leeds', 9, 3]],
    },
    'hour-edges-across-days': {
      columns: ['city', 'peak_calling_hour', 'number_of_calls'],
      rows: [['Bern', 23, 1], ['Lima', 10, 3], ['Kyiv', 0, 2], ['Bern', 0, 1]],
    },
    'no-calls': {
      columns: ['city', 'peak_calling_hour', 'number_of_calls'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the city, the hour of day and how many calls that hour had.',
      why: 'The question asks for each city’s peak hour(s) with the call count; ::int shows the hour as a whole number.',
      how: 'For Leeds the hour 9 group holds three calls (09:05, 09:41 and 09:12), so the row is Leeds, 9, 3.',
      alternatives: 'date_part(\'hour\', c.call_time) is the function form of EXTRACT and returns double precision.',
      tradeoff: 'EXTRACT is standard SQL; in PostgreSQL 14+ it returns numeric, hence the cast to int.',
      when: 'Grouping timestamps by hour of day regardless of the date.',
    },
    {
      line: 2,
      what: 'Reads every call from the calls table, calling it c.',
      why: 'Each call contributes to exactly one city-and-hour group.',
      how: 'The sample has eleven calls across three cities.',
      alternatives: 'Filtering to one city here would answer for a single city only.',
      tradeoff: 'All cities are needed, so the whole table is read.',
      when: 'Per-category summaries over an event log.',
    },
    {
      line: 3,
      what: 'Makes one group per city and hour of day.',
      why: 'The busiest hour is found among a city’s hourly counts, so each count needs its own group.',
      how: 'Porto forms three groups: hour 7 (1 call), hour 11 (2) and hour 18 (2).',
      alternatives: 'group by 1, 2 groups by the first two output columns and is the same here.',
      tradeoff: 'Repeating the expression is explicit; the positional form is shorter.',
      when: 'Two-level summaries such as city by hour.',
    },
    {
      line: 4,
      what: 'Keeps a group only when its count equals the city’s highest hourly count.',
      why: 'Every hour that ties for the top must be kept, so the comparison is with the maximum, not a single winner.',
      how: 'Porto’s maximum is 2, so hours 11 and 18 stay and hour 7 (1 call) goes.',
      alternatives: 'count(*) >= all (select count(*) … group by hour) is the same test without ORDER BY and LIMIT.',
      tradeoff: 'The subquery re-counts the city’s calls for each group; fine for a dispatch log.',
      when: 'Keeping top values per category with ties.',
    },
    {
      line: 5,
      what: 'Starts the subquery over the calls table again, as x.',
      why: 'The maximum hourly count is computed over the city’s own calls.',
      how: 'For Porto it reads the same calls table, five of whose rows are Porto’s.',
      alternatives: 'A CTE of hourly counts would let both parts read the counts once.',
      tradeoff: 'Re-reading keeps the reference a single SELECT the trace can draw.',
      when: 'Correlated subqueries that compare a group with its peers.',
    },
    {
      line: 6,
      what: 'Restricts the subquery to the same city as the outer group.',
      why: 'Each city has its own peak; the correlation to c.city makes the maximum per city.',
      how: 'When the outer group is Porto, hour 11, only Porto’s five calls are counted.',
      alternatives: 'Dropping this line would compare every city with the busiest hour anywhere.',
      tradeoff: 'c.city is a grouping column, so PostgreSQL allows it inside HAVING’s subquery.',
      when: 'Per-group maxima inside HAVING.',
    },
    {
      line: 7,
      what: 'Groups the city’s calls by hour inside the subquery.',
      why: 'The maximum is taken over hourly counts, the same grouping as the outer query.',
      how: 'For Porto: hour 7 → 1, hour 11 → 2, hour 18 → 2.',
      alternatives: 'Grouping by date_trunc(\'hour\', call_time) would split each hour by day, which is a different question.',
      tradeoff: 'The hour of day merges all days, as the question intends.',
      when: 'Recomputing the same grouping in a subquery.',
    },
    {
      line: 8,
      what: 'Sorts the city’s hourly counts from highest to lowest.',
      why: 'The first row after sorting holds the maximum count.',
      how: 'Porto’s counts come out as 2, 2, 1.',
      alternatives: 'order by 1 desc would sort by the only selected value.',
      tradeoff: 'Only the value matters, so which tied hour comes first is irrelevant.',
      when: 'Finding an extreme of grouped values without nesting aggregates.',
    },
    {
      line: 9,
      what: 'Keeps the single highest count so the subquery returns one value.',
      why: 'HAVING compares with one number.',
      how: 'Porto’s subquery returns 2; Leeds’s returns 3.',
      alternatives: 'max(cnt) over a derived table of counts returns the same value.',
      tradeoff: 'ORDER BY with LIMIT 1 keeps the query free of derived tables.',
      when: 'Scalar subqueries that pick a top value.',
    },
    {
      line: 10,
      what: 'Orders by peak hour from latest to earliest, then by city in reverse alphabetical order, ending the statement.',
      why: 'The question fixes this order, and each (city, hour) appears once, so it is deterministic.',
      how: 'The sample comes out as Osaka 21, Porto 18, Porto 11, Leeds 9.',
      alternatives: 'order by 2 desc, 1 desc is the positional form.',
      tradeoff: 'Named columns survive changes to the select list.',
      when: 'Reports whose order is part of the expected answer.',
    },
  ],
  alternatives: [
    {
      name: 'RANK over hourly counts',
      sql: `with hourly as (
  select city, extract(hour from call_time)::int as h, count(*) as cnt
  from calls
  group by city, extract(hour from call_time)
), ranked as (
  select city, h, cnt, rank() over (partition by city order by cnt desc) as rk
  from hourly
)
select city, h as peak_calling_hour, cnt as number_of_calls
from ranked
where rk = 1
order by peak_calling_hour desc, city desc;`,
      verdict: 'equivalent',
      explanation: 'RANK gives every hour that ties for the top count rank 1, so filtering rk = 1 keeps all peak hours.',
      readability: 'The usual window-function pattern for “top per group with ties”.',
      performance: 'Counts once and ranks once, avoiding the per-group subquery.',
      prefer: 'For large logs; the HAVING form for a single drawable SELECT.',
    },
    {
      name: 'One row per city with DISTINCT ON',
      sql: `select distinct on (city) city, extract(hour from call_time)::int as peak_calling_hour, count(*) as number_of_calls
from calls
group by city, extract(hour from call_time)
order by city, count(*) desc, extract(hour from call_time)::int desc;`,
      verdict: 'differs',
      differsOn: ['sample', 'hour-edges-across-days'],
      explanation: 'DISTINCT ON keeps only the first row per city, so a tied hour is lost, and its order (by city) is not the requested one.',
      readability: 'Compact PostgreSQL-only shorthand.',
      performance: 'One sort.',
      prefer: 'The reference: ties must be kept and the order is fixed.',
    },
  ],
  debugging: [
    {
      name: 'Hour of a particular day instead of hour of day',
      sql: `select c.city, extract(hour from date_trunc('hour', c.call_time))::int as peak_calling_hour, count(*) as number_of_calls
from calls c
group by c.city, date_trunc('hour', c.call_time)
having count(*) = (select count(*)
                   from calls x
                   where x.city = c.city
                   group by date_trunc('hour', x.call_time)
                   order by count(*) desc
                   limit 1)
order by peak_calling_hour desc, c.city desc;`,
      errorPattern: null,
      differsOn: ['sample', 'hour-edges-across-days'],
      what: 'No error; calls at the same hour on different days are counted separately, so peaks shrink and spurious ties appear.',
      where: "`date_trunc('hour', c.call_time)` keeps the date as well as the hour.",
      why: 'date_trunc rounds a timestamp down to the hour but keeps the day, so 9 a.m. on 3 and 4 February are different groups.',
      diagnose: 'A city’s peak count is lower than the number of calls you can see in that hour across the week.',
      fix: 'Group by extract(hour from call_time), which ignores the date.',
      prevent: 'Decide whether “hour” means a clock hour across all days or one hour of one day.',
    },
    {
      name: 'MySQL HOUR()',
      sql: `select c.city, hour(c.call_time) as peak_calling_hour, count(*) as number_of_calls
from calls c
group by c.city, hour(c.call_time);`,
      errorPattern: 'function hour\\(timestamp without time zone\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`hour(c.call_time)`.',
      why: 'HOUR() is MySQL’s; PostgreSQL uses EXTRACT(hour FROM …) or date_part.',
      diagnose: 'An error saying function hour(timestamp without time zone) does not exist.',
      fix: 'Write extract(hour from c.call_time).',
      prevent: 'Use EXTRACT for date parts in PostgreSQL.',
    },
  ],
  experiments: [
    {
      name: 'Two more afternoon calls in Leeds',
      hypothesis: 'Two more 14:00-hour calls give Leeds 3 calls at hour 14, tying with hour 9, so Leeds appears twice.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: [
        "insert into calls (caller_id, recipient_id, call_time, city) values (19, 401, '2025-02-05 14:05:00', 'Leeds')",
        "insert into calls (caller_id, recipient_id, call_time, city) values (20, 402, '2025-02-06 14:45:00', 'Leeds')",
      ],
      why: 'Leeds’s maximum stays 3, and hour 14 now reaches it too.',
      conclusion: 'Comparing with the maximum keeps every tied hour without any extra rule.',
      changesResult: true,
    },
    {
      name: 'At least the maximum instead of equal to it',
      hypothesis: 'Using >= instead of = in HAVING changes nothing, because no hour can exceed its city’s maximum.',
      caseId: 'hour-edges-across-days',
      before: REFERENCE,
      after: `select c.city, extract(hour from c.call_time)::int as peak_calling_hour, count(*) as number_of_calls
from calls c
group by c.city, extract(hour from c.call_time)
having count(*) >= (select count(*)
                    from calls x
                    where x.city = c.city
                    group by extract(hour from x.call_time)
                    order by count(*) desc
                    limit 1)
order by peak_calling_hour desc, c.city desc;`,
      why: 'The subquery returns the city’s largest hourly count, so “at least” and “equal” keep the same groups.',
      conclusion: 'Against a true maximum, = and >= agree; = states the intent more plainly.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A regional taxi dispatch service wants to know, for each city, the hour of the day when its phone line is busiest, so it can schedule extra dispatchers then.',
    statement: 'For each city, find the hour(s) of day (0–23) with the most calls. Return city, peak_calling_hour and number_of_calls, keeping every hour that ties for the top, ordered by peak_calling_hour descending and then city descending.',
    objective: 'Group by city and hour of day, then keep the groups whose count equals the city’s highest hourly count.',
    assumptions: ['“Hour” is the clock hour of call_time, merging all dates (as the doocs solution’s HOUR(call_time) does).', 'Ties are all kept, each as its own row.'],
    intuition: 'Turn each call into (city, hour), count per pair, and ask of each pair: is this as many calls as the city’s busiest hour?',
    construction: ['Group calls by city and extract(hour from call_time).', 'Count each group.', 'In HAVING, compare with the city’s top hourly count from a correlated subquery.', 'Order by hour descending, then city descending.'],
    processing: 'FROM calls → GROUP BY city, hour → COUNT → HAVING = (correlated subquery per group: same city, grouped by hour, top count) → SELECT → ORDER BY hour DESC, city DESC.',
    complexity: 'The grouping is O(n log n); the correlated subquery re-reads each city’s calls per group, roughly O(groups × calls per city).',
    mistakes: ['Grouping by date_trunc(\'hour\', …), which keeps the date.', 'Picking one hour per city and losing ties.', 'Using MySQL’s HOUR().'],
    hints: ['Which part of call_time do you group by?', 'How do you know the busiest count for a city?', 'Can two hours share the top count?'],
    edgeCases: ['09:59:59 is hour 9; 10:00:00 is hour 10.', 'Midnight is hour 0.', 'A city with two peak hours.', 'No calls: empty.'],
    postgresNotes: ['MySQL date functions such as HOUR(), DATE_FORMAT and DATEDIFF become EXTRACT, to_char and date subtraction in PostgreSQL.', 'EXTRACT returns numeric in PostgreSQL 14 and later, so cast the hour to int for a whole-number column.'],
    practice: 'Return each city’s quietest hour instead, among hours that had at least one call.',
  },
};
