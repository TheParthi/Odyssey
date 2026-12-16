import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select bike_number, max(end_time) as end_time
from bikes
group by bike_number
order by end_time desc, bike_number;`;

export const bikeLastRideEnd: SqlProblemDef = {
  id: 'bike-last-ride-end',
  title: 'When each bike was last used',
  catalogueIds: ['lc2687'],
  interpreted: false,
  area: 10,
  concepts: ['MAX on a timestamp per group', 'an alias that shares a column’s name', 'ORDER BY uses the output alias', 'a tie-break for equal times'],
  tables: [
    {
      name: 'bikes',
      meaning: 'Rides on a city bike-share scheme; each row is one ride on one bike.',
      columns: [
        { name: 'ride_id', type: 'integer', primaryKey: true, meaning: 'Ride number, unique for every ride.' },
        { name: 'bike_number', type: 'integer', meaning: 'The number painted on the bike that was ridden.' },
        { name: 'start_time', type: 'timestamp', meaning: 'When the bike was unlocked for this ride.' },
        { name: 'end_time', type: 'timestamp', meaning: 'When the bike was docked again at the end of this ride.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Bike 714 has three rides and its latest ends on 2024-09-03 18:40; bikes 208 and 355 have fewer rides, and the latest finish must be found per bike, not overall.',
      rows: {
        bikes: [
          [1, 714, '2024-09-01 07:55:00', '2024-09-01 08:20:00'],
          [2, 208, '2024-09-01 09:10:00', '2024-09-01 09:42:00'],
          [3, 714, '2024-09-02 17:30:00', '2024-09-02 18:05:00'],
          [4, 355, '2024-09-02 12:00:00', '2024-09-02 12:25:00'],
          [5, 208, '2024-09-03 06:45:00', '2024-09-03 07:10:00'],
          [6, 714, '2024-09-03 18:10:00', '2024-09-03 18:40:00'],
        ],
      },
    },
    {
      id: 'same-minute-and-midnight',
      name: 'Equal last times and a ride across midnight',
      why: 'Bikes 42 and 17 were both last docked at exactly 2024-12-31 23:50, so bike_number breaks the tie; bike 90’s night ride starts on one day and ends on the next.',
      rows: {
        bikes: [
          [10, 42, '2024-12-31 23:40:00', '2024-12-31 23:50:00'],
          [11, 17, '2024-12-31 22:00:00', '2024-12-31 22:15:00'],
          [12, 17, '2024-12-31 23:35:00', '2024-12-31 23:50:00'],
          [13, 90, '2024-12-31 23:45:00', '2025-01-01 00:30:00'],
          [14, 5, '2024-12-30 10:00:00', '2024-12-30 10:30:00'],
        ],
      },
    },
    {
      id: 'no-rides',
      name: 'No rides recorded',
      why: 'On the scheme’s launch day the table is still empty, so no bike has a last ride and the answer is empty.',
      rows: { bikes: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['bike_number', 'end_time'],
      rows: [[714, '2024-09-03 18:40:00'], [208, '2024-09-03 07:10:00'], [355, '2024-09-02 12:25:00']],
    },
    'same-minute-and-midnight': {
      columns: ['bike_number', 'end_time'],
      rows: [[90, '2025-01-01 00:30:00'], [17, '2024-12-31 23:50:00'], [42, '2024-12-31 23:50:00'], [5, '2024-12-30 10:30:00']],
    },
    'no-rides': {
      columns: ['bike_number', 'end_time'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each bike and the latest time any of its rides ended, named end_time.',
      why: 'The last time a bike was used is the end of its most recent ride, which is the largest end_time.',
      how: 'Bike 714’s rides end at 08:20 on 1 Sep, 18:05 on 2 Sep and 18:40 on 3 Sep; MAX picks 2024-09-03 18:40.',
      alternatives: 'A correlated subquery could pick the ride with no later ride, but MAX does it in one step.',
      tradeoff: 'Reusing the name end_time matches the source but means ORDER BY end_time refers to the alias.',
      when: 'Latest or earliest event per entity: last login, last order, last service.',
    },
    {
      line: 2,
      what: 'Reads every ride in the bikes table.',
      why: 'Any ride could be the latest for its bike, so all of them must be considered.',
      how: 'The sample reads six rides spread over bikes 714, 208 and 355.',
      alternatives: 'A WHERE on a date range would answer "last use within a period" instead.',
      tradeoff: 'Reading everything is needed because the question has no time window.',
      when: 'Per-entity summaries over the full history of a table.',
    },
    {
      line: 3,
      what: 'Makes one group of rides per bike number.',
      why: 'MAX must be computed per bike, not across all bikes at once.',
      how: 'Bike 208’s rides 2 and 5 form one group whose latest end is 2024-09-03 07:10.',
      alternatives: 'Grouping by bike_number and start_time would leave one row per ride.',
      tradeoff: 'Group only by the column that identifies one output row.',
      when: 'Any one-row-per-entity aggregate.',
    },
    {
      line: 4,
      what: 'Lists the most recently used bike first, with equal times ordered by bike number.',
      why: 'The question orders by the last-use time from newest to oldest, and equal times need a rule.',
      how: 'In the tie case bikes 17 and 42 both end at 23:50 on 31 Dec, so 17 comes before 42.',
      alternatives: 'order by max(end_time) desc, bike_number says the same thing without relying on the alias.',
      tradeoff: 'Here end_time means the output alias; writing bikes.end_time would refer to the raw column and fail.',
      when: 'Ranking entities by their most recent activity.',
    },
  ],
  alternatives: [
    {
      name: 'Sort by the aggregate itself',
      sql: `select bike_number, max(end_time) as end_time
from bikes
group by bike_number
order by max(end_time) desc, bike_number;`,
      verdict: 'equivalent',
      explanation: 'Repeating max(end_time) in ORDER BY sorts by the same value as the alias does.',
      readability: 'Leaves no doubt about which end_time is meant, at the cost of repeating the expression.',
      performance: 'Identical: PostgreSQL computes the aggregate once per group.',
      prefer: 'This form when an alias shares a name with a real column and the reader might be confused.',
    },
    {
      name: 'Sort by the start of the last ride',
      sql: `select bike_number, max(end_time) as end_time
from bikes
group by bike_number
order by max(start_time) desc, bike_number;`,
      verdict: 'differs',
      differsOn: ['same-minute-and-midnight'],
      explanation: 'Bike 42 left at 23:40 and bike 17 at 23:35, but both came back at 23:50; sorting by departure puts 42 before 17, while the question’s tie-break puts 17 first.',
      readability: 'Looks reasonable, but last use means when the bike came back, not when it left.',
      performance: 'The same cost as the reference.',
      prefer: 'The reference: the question orders by the end time of the last ride.',
    },
  ],
  debugging: [
    {
      name: 'Naming the table column in ORDER BY',
      sql: `select bike_number, max(end_time) as end_time
from bikes
group by bike_number
order by bikes.end_time desc;`,
      errorPattern: 'column "bikes.end_time" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: 'ORDER BY bikes.end_time names the raw column, not the alias.',
      why: 'After grouping there is no single end_time per bike, only the aggregate; the qualified name cannot be the alias.',
      diagnose: 'The error says the column must appear in GROUP BY or be used in an aggregate.',
      fix: 'Write order by end_time (the alias) or order by max(end_time).',
      prevent: 'After GROUP BY, sort only by grouped columns, aliases or aggregates.',
    },
    {
      name: 'Oldest first',
      sql: `select bike_number, max(end_time) as end_time
from bikes
group by bike_number
order by end_time, bike_number;`,
      errorPattern: null,
      differsOn: ['sample', 'same-minute-and-midnight'],
      what: 'No error, but the bike that has been idle longest comes first.',
      where: 'The ORDER BY lacks DESC on end_time.',
      why: 'ORDER BY sorts ascending unless told otherwise.',
      diagnose: 'The first row shows the oldest timestamp in the output.',
      fix: 'Add desc after end_time.',
      prevent: 'Read the question’s order aloud and check each key’s direction.',
    },
  ],
  experiments: [
    {
      name: 'Bike 355 goes out again',
      hypothesis: 'A new late ride on bike 355 moves it from last place to first.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into bikes (ride_id, bike_number, start_time, end_time) values (7, 355, '2024-09-04 08:00:00', '2024-09-04 08:30:00')"],
      changesResult: true,
      why: 'Bike 355’s MAX(end_time) becomes 2024-09-04 08:30, the latest of all bikes.',
      conclusion: 'Only each bike’s single latest ride matters; earlier rides never affect the answer.',
    },
    {
      name: 'Adding an old ride changes nothing',
      hypothesis: 'A ride that ended before bike 714’s latest ride leaves its last-use time unchanged.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into bikes (ride_id, bike_number, start_time, end_time) values (8, 714, '2024-08-30 10:00:00', '2024-08-30 10:20:00')"],
      changesResult: false,
      why: 'MAX ignores values smaller than the current maximum, so 2024-09-03 18:40 still wins.',
      conclusion: 'MAX per group is unaffected by any row that is not the new maximum.',
    },
  ],
  teaching: {
    scenario: 'A city bike-share team wants to spot idle bikes by checking when each bike was last docked after a ride.',
    statement: 'Return every bike_number with end_time, the latest end_time among its rides. Sort by end_time from newest to oldest; when two bikes share the same time, list the smaller bike_number first.',
    objective: 'Use MAX per group on a timestamp and sort by an aggregate alias that shares its name with a table column.',
    assumptions: ['Rows are ordered by the time, newest first, and then by bike_number ascending, so the order is complete.', 'Every ride has an end_time, so MAX never sees a NULL.'],
    intuition: 'Collect each bike’s rides, keep the latest docking time, and line the bikes up from most recently used to longest idle.',
    construction: ['Read bikes.', 'Group by bike_number.', 'Take MAX(end_time) and call it end_time.', 'Order by end_time descending, then bike_number.'],
    processing: 'FROM bikes → GROUP BY bike_number → MAX(end_time) per group → SELECT with alias end_time → ORDER BY the alias desc, bike_number.',
    complexity: 'One grouping pass over n rides and a sort of the b bikes: about O(n + b log b).',
    mistakes: ['Sorting ascending, which shows the most idle bike first.', 'Qualifying the column in ORDER BY, which refers to the raw column after grouping.', 'Using start_time instead of end_time as the moment of last use.'],
    hints: ['Which aggregate finds the latest of several timestamps?', 'After GROUP BY, which end_time does ORDER BY end_time refer to?'],
    edgeCases: ['Two bikes last docked at the same minute: bike_number decides.', 'A ride that ends after midnight belongs to the next day.', 'No rides: empty.'],
    postgresNotes: ['MySQL’s DATETIME is PostgreSQL’s timestamp (without time zone); MAX works the same on both.', 'In PostgreSQL ORDER BY with a bare name prefers an output alias; a qualified name such as bikes.end_time always means the table column.'],
    practice: 'Also return how many rides each bike has made, keeping the same order.',
  },
};
