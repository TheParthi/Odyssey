import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select hall_id, min(start_day) as start_day, max(end_day) as end_day
from (
  select hall_id, start_day, end_day,
         sum(is_new) over (partition by hall_id order by start_day, end_day rows unbounded preceding) as grp
  from (
    select hall_id, start_day, end_day,
           case when start_day <= max(end_day) over (partition by hall_id order by start_day, end_day
                                                     rows between unbounded preceding and 1 preceding)
                then 0 else 1 end as is_new
    from hall_events
  ) flagged
) grouped
group by hall_id, grp
order by hall_id, start_day;`;

export const mergedHallBookings: SqlProblemDef = {
  id: 'merged-hall-bookings',
  title: 'Merge overlapping bookings of the same hall',
  catalogueIds: ['lc2494'],
  interpreted: false,
  area: 12,
  concepts: [
    'gaps and islands over date ranges',
    'a running MAX over earlier rows',
    'a running SUM numbers the islands',
    'interval overlap on shared days',
    'duplicate rows',
  ],
  tables: [
    {
      name: 'hall_events',
      meaning: 'Bookings of a conference centre’s halls; each row is one event occupying a hall from its first to its last day, both included. The same booking may be recorded twice.',
      columns: [
        { name: 'hall_id', type: 'integer', meaning: 'The hall that is booked.' },
        { name: 'start_day', type: 'date', meaning: 'First day the event occupies the hall.' },
        { name: 'end_day', type: 'date', meaning: 'Last day the event occupies the hall, never before start_day.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Hall 1 has two events sharing 6 February (merged) and a third starting the day after (kept apart); hall 2 has a long event containing two short ones; hall 3 has a single event.',
      rows: {
        hall_events: [
          [1, '2025-02-03', '2025-02-06'],
          [1, '2025-02-06', '2025-02-09'],
          [1, '2025-02-10', '2025-02-12'],
          [2, '2025-02-01', '2025-02-20'],
          [2, '2025-02-05', '2025-02-07'],
          [2, '2025-02-15', '2025-02-18'],
          [3, '2025-03-01', '2025-03-02'],
        ],
      },
    },
    {
      id: 'chains-duplicates',
      name: 'Chains, duplicates and a long event reaching past short ones',
      why: 'Hall 7 has a chain of three events each touching the next (one island), a duplicated booking and an adjacent event; hall 8 has a month-long event whose end must be remembered past a short event so a later one still merges across the month boundary.',
      rows: {
        hall_events: [
          [7, '2025-05-04', '2025-05-07'],
          [7, '2025-05-01', '2025-05-04'],
          [7, '2025-05-07', '2025-05-09'],
          [7, '2025-05-10', '2025-05-12'],
          [7, '2025-05-10', '2025-05-12'],
          [8, '2025-06-01', '2025-06-30'],
          [8, '2025-06-10', '2025-06-12'],
          [8, '2025-06-25', '2025-07-02'],
          [8, '2025-07-03', '2025-07-03'],
        ],
      },
    },
    {
      id: 'no-bookings',
      name: 'No bookings',
      why: 'With no events in any hall there is nothing to merge, so the answer is empty.',
      rows: { hall_events: [] },
    },
  ],
  orderMatters: false,
  traceRefused: 'Window functions are outside the first-release curriculum',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['hall_id', 'start_day', 'end_day'],
      rows: [[1, '2025-02-03', '2025-02-09'], [1, '2025-02-10', '2025-02-12'], [2, '2025-02-01', '2025-02-20'], [3, '2025-03-01', '2025-03-02']],
    },
    'chains-duplicates': {
      columns: ['hall_id', 'start_day', 'end_day'],
      rows: [[7, '2025-05-01', '2025-05-09'], [7, '2025-05-10', '2025-05-12'], [8, '2025-06-01', '2025-07-02'], [8, '2025-07-03', '2025-07-03']],
    },
    'no-bookings': {
      columns: ['hall_id', 'start_day', 'end_day'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns one row per merged event: its hall, its earliest start and its latest end.',
      why: 'Once events are numbered by island, the merged event spans from the smallest start to the largest end.',
      how: 'Hall 1’s island made of 3–6 and 6–9 February becomes 2025-02-03 to 2025-02-09.',
      alternatives: 'Keeping one representative row per island would lose the true outer bounds.',
      tradeoff: 'MIN and MAX are cheap and handle contained and duplicate events without extra logic.',
      when: 'Collapsing any island of rows into a single range.',
    },
    {
      line: 2,
      what: 'Opens the derived table that numbers each event’s island.',
      why: 'Window results cannot be grouped in the same SELECT, so they are computed one level down.',
      how: 'Every one of the seven sample events comes out of it with an island number grp.',
      alternatives: 'A WITH clause names the same step and reads top to bottom instead of inside out.',
      tradeoff: 'Nested subqueries avoid WITH but must be read from the innermost level outwards.',
      when: 'Whenever a window result must be filtered or grouped.',
    },
    {
      line: 3,
      what: 'Carries each event’s hall and days up to the outer level.',
      why: 'The outer grouping needs the original days as well as the island number.',
      how: 'The row (2, 2025-02-05, 2025-02-07) passes through unchanged next to its grp.',
      alternatives: 'select flagged.* would carry is_new up too, which the outer level does not need.',
      tradeoff: 'Naming the columns keeps the intermediate result small and explicit.',
      when: 'Multi-step queries where each level hands data to the next.',
    },
    {
      line: 4,
      what: 'Numbers the islands by adding up the “starts a new island” flags in date order per hall.',
      why: 'Every event that starts a new island raises the running total, so all events of one island share a number.',
      how: 'Hall 1’s flags in order are 1, 0, 1, giving island numbers 1, 1, 2.',
      alternatives: 'count(*) filter (where is_new = 1) over (…) gives the same running count.',
      tradeoff: 'A running SUM of 0/1 flags is the standard and shortest island numbering.',
      when: 'Gaps-and-islands problems: streaks, sessions, merged ranges.',
    },
    {
      line: 5,
      what: 'Opens the innermost derived table that flags island starts.',
      why: 'The running SUM needs the flag already computed, and window functions cannot be nested directly.',
      how: 'It yields every event with is_new 0 or 1.',
      alternatives: 'A second WITH step would name this as flagged up front.',
      tradeoff: 'One more level of nesting is the price of avoiding WITH.',
      when: 'When one window result feeds another window.',
    },
    {
      line: 6,
      what: 'Passes each event’s hall and days through the flagging step.',
      why: 'The middle level needs them to order the running sum and to report the merged range.',
      how: 'All seven sample events pass through with their original days.',
      alternatives: 'select *, case … would also work but keeps every column implicitly.',
      tradeoff: 'Explicit columns make each level’s output clear.',
      when: 'Every step of a layered query.',
    },
    {
      line: 7,
      what: 'Compares the event’s start with the latest end among the hall’s earlier events.',
      why: 'An event joins the current island if it starts on or before a day that some earlier event still occupies.',
      how: 'For 2025-02-06 → 09 in hall 1, the earlier latest end is 2025-02-06, and 6 February <= 6 February, so it overlaps.',
      alternatives: 'LAG(end_day) looks only at the previous event and misses a long event that reaches further.',
      tradeoff: 'The running MAX costs a little more but survives contained events and out-of-order lengths.',
      when: 'Merging ranges where one range can swallow several later ones.',
    },
    {
      line: 8,
      what: 'Limits that MAX to the events strictly before the current one.',
      why: 'Including the current row would compare the event with its own end and always find an overlap.',
      how: 'For hall 1’s first event the frame is empty, MAX is NULL and the comparison is not true.',
      alternatives: 'Removing the frame clause uses the default frame, which includes the current row.',
      tradeoff: 'The explicit frame is longer to write but is exactly what the rule needs.',
      when: 'Any “compared with everything before me” window.',
    },
    {
      line: 9,
      what: 'Flags 0 for an event that continues an island and 1 for one that starts a new island.',
      why: 'A NULL comparison (first event) or a start after every earlier end both mean a new island.',
      how: 'Hall 1’s 10–12 February starts after 9 February, so it gets 1 and opens a second island.',
      alternatives: 'case when start_day > … then 1 else 0 end needs an extra test for the NULL first row.',
      tradeoff: 'Testing the overlap and defaulting to 1 handles the first row for free.',
      when: 'Turning a condition into a 0/1 flag for a running sum.',
    },
    {
      line: 10,
      what: 'Reads every booked event of every hall.',
      why: 'Every event, duplicates included, takes part in finding islands.',
      how: 'The sample has seven events across three halls.',
      alternatives: 'select distinct first would remove duplicates, though the running MAX already absorbs them.',
      tradeoff: 'Leaving duplicates in costs nothing because MIN and MAX ignore repeats.',
      when: 'The base of every layered query.',
    },
    {
      line: 11,
      what: 'Names the innermost derived table flagged.',
      why: 'PostgreSQL requires an alias on a subquery in FROM, and the name says what it holds.',
      how: 'flagged holds the seven sample events with their is_new flags.',
      alternatives: 'Any name works; a WITH clause would give the step the same name earlier.',
      tradeoff: 'A meaningful alias makes the inside-out reading easier.',
      when: 'Every subquery placed in a FROM clause.',
    },
    {
      line: 12,
      what: 'Names the middle derived table grouped.',
      why: 'The outer query groups the rows of this level by hall and island.',
      how: 'grouped holds each event with its island number grp.',
      alternatives: 'A WITH step called islands would carry the same data.',
      tradeoff: 'Nesting keeps it one statement; WITH reads more like a recipe.',
      when: 'Subqueries in FROM that feed a GROUP BY.',
    },
    {
      line: 13,
      what: 'Makes one group per island of each hall.',
      why: 'Island numbers restart in every hall, so the hall must be part of the group.',
      how: 'Hall 1 forms groups (1, 1) and (1, 2); hall 2 forms a single group.',
      alternatives: 'Grouping by grp alone would merge islands numbered 1 in different halls.',
      tradeoff: 'Both keys are required; neither alone identifies an island.',
      when: 'Collapsing islands that are numbered per partition.',
    },
    {
      line: 14,
      what: 'Sorts the merged events by hall and then by start day, and ends the statement.',
      why: 'Any order is accepted; a calendar order makes the merged bookings easy to read.',
      how: 'Hall 1’s two merged events come first, then hall 2’s, then hall 3’s.',
      alternatives: 'Ordering by length would show the longest occupancy first.',
      tradeoff: 'Calendar order is the natural view for bookings.',
      when: 'Presenting date ranges such as bookings or shifts.',
    },
  ],
  alternatives: [
    {
      name: 'Same steps written with WITH',
      sql: `with flagged as (
  select hall_id, start_day, end_day,
         case when start_day <= max(end_day) over (partition by hall_id order by start_day, end_day
                                                   rows between unbounded preceding and 1 preceding)
              then 0 else 1 end as is_new
  from hall_events
), grouped as (
  select hall_id, start_day, end_day,
         sum(is_new) over (partition by hall_id order by start_day, end_day rows unbounded preceding) as grp
  from flagged
)
select hall_id, min(start_day) as start_day, max(end_day) as end_day
from grouped
group by hall_id, grp
order by hall_id, start_day;`,
      verdict: 'equivalent',
      explanation: 'The same flag-then-number-then-collapse steps, named and read top to bottom.',
      readability: 'Easier to read than nested subqueries because each step has a name before it is used.',
      performance: 'PostgreSQL inlines simple CTEs, so the plan is the same.',
      prefer: 'This in real code; the nested form only when WITH is not allowed.',
    },
    {
      name: 'Compare with the previous event only (LAG)',
      sql: `select hall_id, min(start_day) as start_day, max(end_day) as end_day
from (
  select hall_id, start_day, end_day,
         sum(is_new) over (partition by hall_id order by start_day, end_day rows unbounded preceding) as grp
  from (
    select hall_id, start_day, end_day,
           case when start_day <= lag(end_day) over (partition by hall_id order by start_day, end_day)
                then 0 else 1 end as is_new
    from hall_events
  ) flagged
) grouped
group by hall_id, grp
order by hall_id, start_day;`,
      verdict: 'differs',
      differsOn: ['sample', 'chains-duplicates'],
      explanation: 'LAG sees only the event just before; when a long event contains a short one, the next event is compared with the short one’s end and wrongly starts a new island (hall 2’s 15–18 February, hall 8’s 25 June).',
      readability: 'Looks simpler and works for chains, which hides the bug.',
      performance: 'Slightly cheaper than a running MAX.',
      prefer: 'The reference: a contained event must not hide the long event’s end.',
    },
  ],
  debugging: [
    {
      name: 'Requiring a strict overlap',
      sql: `select hall_id, min(start_day) as start_day, max(end_day) as end_day
from (
  select hall_id, start_day, end_day,
         sum(is_new) over (partition by hall_id order by start_day, end_day rows unbounded preceding) as grp
  from (
    select hall_id, start_day, end_day,
           case when start_day < max(end_day) over (partition by hall_id order by start_day, end_day
                                                    rows between unbounded preceding and 1 preceding)
                then 0 else 1 end as is_new
    from hall_events
  ) flagged
) grouped
group by hall_id, grp
order by hall_id, start_day;`,
      errorPattern: null,
      differsOn: ['sample', 'chains-duplicates'],
      what: 'No error, but events that share only their boundary day stay separate.',
      where: 'The `<` in the overlap test.',
      why: 'Both ends are included, so an event ending on 6 February and one starting on 6 February share that day and must merge.',
      diagnose: 'Look for two output rows of one hall where one ends on the day the next begins.',
      fix: 'Use `<=` so a shared boundary day counts as an overlap.',
      prevent: 'Decide whether range ends are inclusive before writing any overlap test.',
    },
    {
      name: 'Nesting one window inside another',
      sql: `select hall_id, start_day, end_day,
       sum(case when start_day <= max(end_day) over (partition by hall_id order by start_day
                                                     rows between unbounded preceding and 1 preceding)
                then 0 else 1 end) over (partition by hall_id order by start_day) as grp
from hall_events;`,
      errorPattern: 'window function calls cannot be nested',
      what: 'PostgreSQL refuses the statement.',
      where: 'The running MAX written inside the running SUM.',
      why: 'A window function’s argument cannot itself be a window function; each window step needs its own query level.',
      diagnose: 'The error says window function calls cannot be nested.',
      fix: 'Compute the flag in a subquery (or CTE) and run the SUM over that result.',
      prevent: 'Give every window computation that feeds another its own SELECT level.',
    },
  ],
  experiments: [
    {
      name: 'Bridge the gap in hall 1',
      hypothesis: 'A one-day-overlapping event from 9 to 10 February joins hall 1’s two islands into one.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into hall_events (hall_id, start_day, end_day) values (1, '2025-02-09', '2025-02-10')"],
      changesResult: true,
      why: 'The new event shares 9 February with the first island and 10 February with the second, so all four events become one island from 3 to 12 February.',
      conclusion: 'Merging is transitive: an event that touches two islands fuses them.',
    },
    {
      name: 'Look at the flags and island numbers',
      hypothesis: 'Printing the middle level shows each event’s island number before the rows are collapsed.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select hall_id, start_day, end_day,
       sum(is_new) over (partition by hall_id order by start_day, end_day rows unbounded preceding) as grp
from (
  select hall_id, start_day, end_day,
         case when start_day <= max(end_day) over (partition by hall_id order by start_day, end_day
                                                   rows between unbounded preceding and 1 preceding)
              then 0 else 1 end as is_new
  from hall_events
) flagged
order by hall_id, start_day, end_day;`,
      changesResult: true,
      why: 'Hall 1 shows island numbers 1, 1, 2 and hall 2 shows 1, 1, 1, which is exactly how the outer GROUP BY collapses them.',
      conclusion: 'Checking the island numbers is the fastest way to debug any gaps-and-islands query.',
    },
  ],
  teaching: {
    scenario: 'A conference centre’s booking system records each event separately, even when bookings of the same hall overlap. Facilities staff want each hall’s actual occupied periods, with overlapping bookings merged.',
    statement: 'Merge the events of each hall that share at least one day, directly or through a chain of other events, and return hall_id, start_day and end_day of each merged event. Both ends of an event are occupied days. Events that only sit next to each other without sharing a day stay separate. Any order is accepted.',
    objective: 'Solve a gaps-and-islands problem with a running MAX, a 0/1 flag and a running SUM.',
    assumptions: [
      'start_day and end_day are both included in the event.',
      'Events on consecutive days without a shared day (ending the 9th, starting the 10th) are not merged.',
      'Duplicate rows describe the same booking and merge with it.',
    ],
    intuition: 'Sort each hall’s events by start. Walk through them remembering the latest end seen so far; an event that starts after that day opens a new island, any other event belongs to the current one. Number the islands and collapse each into its first start and last end.',
    construction: [
      'For each event, find the latest end among the same hall’s earlier events.',
      'Flag 1 when the event starts after that end (or is first), else 0.',
      'Running SUM of the flags gives an island number.',
      'Group by hall and island; take MIN(start_day) and MAX(end_day).',
    ],
    processing: 'FROM hall_events → window MAX over earlier rows → CASE flag → (next level) window SUM → (outer level) GROUP BY hall_id, grp → MIN/MAX → ORDER BY.',
    complexity: 'Two window passes, each needing a sort by hall and start day: O(n log n) overall.',
    mistakes: [
      'Comparing only with the previous event, which misses a long earlier event.',
      'Using a strict < and splitting events that share a boundary day.',
      'Nesting window functions directly.',
    ],
    hints: [
      'Sort by start_day: when does an event start a new merged block?',
      'Why is the previous event’s end not enough?',
      'How can a running total turn “new block” flags into block numbers?',
    ],
    edgeCases: [
      'An event that contains several later ones.',
      'Events touching on exactly one day.',
      'Adjacent events with no shared day.',
      'Duplicate rows.',
      'A hall with a single event.',
    ],
    postgresNotes: [
      'Window functions and frame clauses behave the same in PostgreSQL and MySQL 8.',
      'PostgreSQL requires an alias on every subquery in FROM, as MySQL does.',
    ],
    practice: 'Also return how many original bookings each merged event absorbed, counting duplicates.',
  },
};
