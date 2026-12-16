import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with traffic as (
  select departure_airport as airport_id, flights_count from flights
  union all
  select arrival_airport, flights_count from flights
)
select airport_id
from traffic
group by airport_id
having sum(flights_count) >= all (select sum(flights_count) from traffic group by airport_id)
order by airport_id;`;

export const busiestAirportByTraffic: SqlProblemDef = {
  id: 'busiest-airport-by-traffic',
  title: 'The airport with the most traffic, ties kept',
  catalogueIds: ['lc2112'],
  interpreted: false,
  area: 14,
  concepts: ['UNION ALL unpivots two columns into one', 'GROUP BY and SUM per airport', '>= ALL keeps every tie at the top', 'why UNION would lose rows'],
  tables: [
    {
      name: 'flights',
      meaning: 'Weekly scheduled flights of a regional airline between pairs of airports, one row per direction.',
      columns: [
        { name: 'departure_airport', type: 'integer', primaryKey: true, meaning: 'The airport the flights leave from.' },
        { name: 'arrival_airport', type: 'integer', primaryKey: true, meaning: 'The airport the flights land at.' },
        { name: 'flights_count', type: 'integer', meaning: 'How many flights a week fly this route in this direction.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Airport 3 has 7 + 6 departures and 9 + 4 arrivals, 26 in all, more than any other; airport 5 only ever receives flights and must still be counted.',
      rows: {
        flights: [
          [3, 8, 7],
          [8, 3, 9],
          [3, 5, 6],
          [2, 3, 4],
          [8, 5, 3],
        ],
      },
    },
    {
      id: 'tie-and-repeats',
      name: 'Two airports tie, with repeated counts',
      why: 'Airports 10 and 20 both reach 12 flights. Airport 10 has a departure of 6 and an arrival of 6 on different routes, so de-duplicating the stacked rows would wrongly drop one of them.',
      rows: {
        flights: [
          [10, 31, 6],
          [40, 10, 6],
          [20, 32, 5],
          [33, 20, 7],
        ],
      },
    },
    {
      id: 'no-flights',
      name: 'No flights',
      why: 'With no flights no airport has any traffic, so there is no busiest airport and the answer is empty.',
      rows: { flights: [] },
    },
  ],
  orderMatters: false,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['airport_id'],
      rows: [[3]],
    },
    'tie-and-repeats': {
      columns: ['airport_id'],
      rows: [[10], [20]],
    },
    'no-flights': {
      columns: ['airport_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Names a temporary result, traffic, that the rest of the query reads twice.',
      why: 'Both the per-airport totals and the maximum to compare with need the same stacked list of airports.',
      how: 'In the sample traffic holds ten rows: five departures and five arrivals.',
      alternatives: 'Repeating the UNION ALL as a derived table in both places works but doubles the text.',
      tradeoff: 'A CTE avoids repetition, but Odyssey’s trace cannot draw it.',
      when: 'Whenever one intermediate result is needed more than once.',
    },
    {
      line: 2,
      what: 'Lists every route once from the departing airport’s side, with its flight count.',
      why: 'A departing flight is traffic for the airport it leaves from.',
      how: 'Route 3→8 with 7 flights becomes the row (3, 7).',
      alternatives: 'A lateral VALUES list can produce both sides of a route in one scan.',
      tradeoff: 'Two plain SELECTs are the most widely understood way to unpivot.',
      when: 'Turning two columns that hold the same kind of thing into one column.',
    },
    {
      line: 3,
      what: 'Stacks the two lists, keeping every row including exact duplicates.',
      why: 'Two different routes can give the same (airport, count) pair, and both must be counted.',
      how: 'In the tie case airport 10 has (10, 6) from departures and (10, 6) from arrivals; UNION ALL keeps both.',
      alternatives: 'UNION removes duplicate rows, which would silently drop one of those 6s.',
      tradeoff: 'UNION ALL is also faster, since it does not de-duplicate.',
      when: 'Combining lists that will be summed or counted later.',
    },
    {
      line: 4,
      what: 'Lists every route again from the arriving airport’s side.',
      why: 'An arriving flight is traffic for the airport it lands at.',
      how: 'Route 8→3 with 9 flights becomes (3, 9), adding to airport 3’s total.',
      alternatives: 'The column name comes from the first SELECT, so no alias is needed here.',
      tradeoff: 'Relying on the first branch’s names keeps the second branch short.',
      when: 'The second half of any unpivot by UNION ALL.',
    },
    {
      line: 6,
      what: 'Returns the airport id of each airport that survives the HAVING test.',
      why: 'The question asks only for the busiest airport ids.',
      how: 'In the sample only airport 3 survives.',
      alternatives: 'Adding sum(flights_count) would show the traffic figure as well.',
      tradeoff: 'Returning only the id matches the required output exactly.',
      when: 'Arg-max questions that ask which item, not how much.',
    },
    {
      line: 7,
      what: 'Reads the stacked list of airports and counts.',
      why: 'Each airport’s traffic is the sum of its rows in this list.',
      how: 'Ten rows in the sample, mentioning airports 2, 3, 5 and 8.',
      alternatives: 'Reading flights directly would need two joins or two subqueries per airport.',
      tradeoff: 'Unpivoting first turns the problem into a simple group and sum.',
      when: 'After an unpivot, aggregate the stacked list.',
    },
    {
      line: 8,
      what: 'Makes one group per airport.',
      why: 'Traffic is measured per airport.',
      how: 'Airport 3’s group has the four rows 7, 6, 9 and 4.',
      alternatives: 'GROUP BY 1 refers to the first selected column, but naming it is clearer.',
      tradeoff: 'Grouping the stacked rows needs no join at all.',
      when: 'Per-entity totals after stacking or joining rows.',
    },
    {
      line: 9,
      what: 'Keeps the airports whose total is at least every airport’s total, which is the maximum.',
      why: 'Several airports may share the highest traffic and all of them must be returned.',
      how: 'Totals in the sample are 2: 4, 3: 26, 5: 9 and 8: 19; only 26 is >= all of them.',
      alternatives: 'rank() over (order by sum(flights_count) desc) = 1 in an outer query keeps the same ties.',
      tradeoff: '>= ALL repeats the grouping in a subquery; a window ranks once but needs an extra level.',
      when: 'Top-1 questions where ties must be kept.',
    },
    {
      line: 10,
      what: 'Lists the busiest airports by id.',
      why: 'Any order is accepted; id order makes ties easy to read.',
      how: 'In the tie case the result reads 10 then 20.',
      alternatives: 'Without ORDER BY ties come out in whatever order grouping produced.',
      tradeoff: 'A small sort on a handful of rows.',
      when: 'Making results with ties predictable to read.',
    },
  ],
  alternatives: [
    {
      name: 'RANK over the totals',
      sql: `select airport_id
from (select airport_id, rank() over (order by sum(flights_count) desc) as rnk
      from (select departure_airport as airport_id, flights_count from flights
            union all
            select arrival_airport, flights_count from flights) t
      group by airport_id) r
where rnk = 1
order by airport_id;`,
      verdict: 'equivalent',
      explanation: 'rank() gives every airport with the top total rank 1, so ties are all kept.',
      readability: 'Common in practice; nested levels make it longer.',
      performance: 'Groups once and sorts once.',
      prefer: 'When the next question asks for the top 3 instead of the top 1.',
    },
    {
      name: 'UNION instead of UNION ALL',
      sql: `with traffic as (
  select departure_airport as airport_id, flights_count from flights
  union
  select arrival_airport, flights_count from flights
)
select airport_id
from traffic
group by airport_id
having sum(flights_count) >= all (select sum(flights_count) from traffic group by airport_id)
order by airport_id;`,
      verdict: 'differs',
      differsOn: ['tie-and-repeats'],
      explanation: 'UNION removes duplicate rows, so airport 10’s two separate 6s collapse into one and its total falls from 12 to 6.',
      readability: 'Looks identical except for one word.',
      performance: 'Slower, because it has to de-duplicate.',
      prefer: 'UNION ALL whenever the stacked rows will be summed.',
    },
  ],
  debugging: [
    {
      name: 'LIMIT 1 drops ties',
      sql: `select airport_id
from (select departure_airport as airport_id, flights_count from flights
      union all
      select arrival_airport, flights_count from flights) t
group by airport_id
order by sum(flights_count) desc, airport_id
limit 1;`,
      errorPattern: null,
      differsOn: ['tie-and-repeats'],
      what: 'No error, but only one of two tied airports is returned.',
      where: '`limit 1`.',
      why: 'LIMIT cuts after a fixed number of rows, regardless of whether the next row has the same total.',
      diagnose: 'Build a case where two airports share the top total.',
      fix: 'Compare with the maximum (>= ALL or = max) or use rank().',
      prevent: 'When the question says ties are kept, never use LIMIT for the top.',
    },
    {
      name: 'Nesting MAX around SUM',
      sql: `select airport_id
from (select departure_airport as airport_id, flights_count from flights
      union all
      select arrival_airport, flights_count from flights) t
group by airport_id
having sum(flights_count) = max(sum(flights_count));`,
      errorPattern: 'aggregate function calls cannot be nested',
      what: 'PostgreSQL refuses the statement.',
      where: '`max(sum(flights_count))`.',
      why: 'An aggregate works on rows of one group; the maximum over all groups needs its own query level.',
      diagnose: 'The error says aggregate calls cannot be nested.',
      fix: 'Put the totals in a subquery and take the max of that, or use >= ALL.',
      prevent: 'Ask which rows each aggregate runs over; group totals compared across groups need a second level.',
    },
  ],
  experiments: [
    {
      name: 'More flights into airport 8',
      hypothesis: 'A new route from airport 2 into airport 8 with 7 flights lifts airport 8 from 19 to 26, tying airport 3.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into flights (departure_airport, arrival_airport, flights_count) values (2, 8, 7)'],
      why: 'Airport 8’s arrivals rise by 7, so both airports have 26 and both are returned.',
      conclusion: '>= ALL keeps every airport that reaches the maximum.',
      changesResult: true,
    },
    {
      name: 'See every airport’s total',
      hypothesis: 'Removing the HAVING test shows the totals the test compares.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select airport_id, sum(flights_count) as traffic
from (select departure_airport as airport_id, flights_count from flights
      union all
      select arrival_airport, flights_count from flights) t
group by airport_id
order by airport_id;`,
      why: 'The totals are 4, 26, 9 and 19 for airports 2, 3, 5 and 8.',
      conclusion: 'Check the per-airport totals before trusting the arg-max on top of them.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A regional airline wants to know which airport handles the most of its weekly flights, counting both departures and arrivals, to plan where to base extra ground staff.',
    statement: 'flights lists departure_airport, arrival_airport and flights_count for each directed route. An airport’s traffic is the total of flights departing from it and arriving at it. Return airport_id for every airport with the largest traffic, ties included, in any order.',
    objective: 'Unpivot two columns into one with UNION ALL, total per airport, and keep every airport at the maximum.',
    assumptions: ['A route never departs from and arrives at the same airport.', 'flights_count is positive.', 'Ties are all returned.'],
    intuition: 'Write each route down twice, once for each end, then add up every airport’s flights and pick the biggest totals.',
    construction: ['Stack departures and arrivals with UNION ALL.', 'Group by airport and sum.', 'Keep totals that are >= every total.', 'Return the airport ids.'],
    processing: 'The CTE stacks both sides → FROM traffic → GROUP BY airport → HAVING compares each sum with all sums from the subquery → SELECT → ORDER BY.',
    complexity: 'Two scans of flights, a grouping, and a second grouping for the comparison: O(n) with hashing.',
    mistakes: ['Using UNION, which drops equal (airport, count) rows from different routes.', 'Counting only departures.', 'LIMIT 1, which drops ties.'],
    hints: ['How can one route add to two airports?', 'What does UNION do to two identical rows?', 'How do you keep all airports tied at the top?'],
    edgeCases: ['An airport with only arrivals.', 'Two airports tied for the top.', 'The same count on two routes of one airport.', 'No flights: empty.'],
    postgresNotes: ['The source’s published solution stacks the two sides with UNION; Odyssey uses UNION ALL because UNION would merge equal rows from different routes.', 'PostgreSQL does not allow nested aggregates such as MAX(SUM(...)), just as MySQL does not.'],
    practice: 'Return each airport’s departures, arrivals and total traffic side by side.',
  },
};
