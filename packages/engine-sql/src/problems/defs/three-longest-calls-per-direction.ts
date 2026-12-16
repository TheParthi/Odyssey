import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select ct.first_name, c.type,
       to_char(c.duration * interval '1 second', 'HH24:MI:SS') as duration_formatted
from calls c
join contacts ct on ct.id = c.contact_id
where (select count(*) from calls c2
       where c2.type = c.type and c2.duration > c.duration) < 3
order by c.type desc, c.duration desc, ct.first_name desc;`;

export const threeLongestCallsPerDirection: SqlProblemDef = {
  id: 'three-longest-calls-per-direction',
  title: 'The three longest incoming and outgoing calls, as HH:MM:SS',
  catalogueIds: ['lc3124'],
  interpreted: false,
  area: 14,
  concepts: ['top N per group with a correlated count', 'RANK-style ties: equal durations share a place', 'seconds to HH:MM:SS with interval and to_char', 'a three-key ORDER BY'],
  tables: [
    {
      name: 'contacts',
      meaning: 'People in a small courier office’s phone book.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Contact number.' },
        { name: 'first_name', type: 'text', meaning: 'Contact’s first name.' },
        { name: 'last_name', type: 'text', meaning: 'Contact’s last name.' },
      ],
    },
    {
      name: 'calls',
      meaning: 'Phone calls between the office and its contacts.',
      columns: [
        { name: 'contact_id', type: 'integer', primaryKey: true, references: 'contacts.id', meaning: 'The contact on the other end of the call.' },
        { name: 'type', type: 'text', primaryKey: true, meaning: "Direction of the call: 'incoming' or 'outgoing'." },
        { name: 'duration', type: 'integer', primaryKey: true, meaning: 'Length of the call in seconds.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Five incoming and four outgoing calls; the three longest of each direction are kept, one of them over an hour, and outgoing is listed before incoming.',
      rows: {
        contacts: [
          [1, 'Anita', 'Rao'],
          [2, 'Bharat', 'Iyer'],
          [3, 'Chitra', 'Das'],
          [4, 'Dev', 'Menon'],
          [5, 'Farah', 'Khan'],
          [6, 'Gopal', 'Nair'],
        ],
        calls: [
          [1, 'incoming', 1520],
          [2, 'incoming', 845],
          [3, 'incoming', 3725],
          [4, 'incoming', 60],
          [5, 'incoming', 300],
          [1, 'outgoing', 2400],
          [6, 'outgoing', 95],
          [2, 'outgoing', 610],
          [3, 'outgoing', 1800],
        ],
      },
    },
    {
      id: 'tied-durations',
      name: 'Equal durations and a short direction',
      why: 'Two incoming calls tie for first and two tie for third, so four incoming calls are kept and ties are ordered by first name descending; only two outgoing calls exist, one of 23:59:59.',
      rows: {
        contacts: [
          [11, 'Lata', 'Pillai'],
          [12, 'Mohan', 'Reddy'],
          [13, 'Nisha', 'Bose'],
          [14, 'Omar', 'Shaikh'],
          [15, 'Priya', 'Varma'],
        ],
        calls: [
          [11, 'incoming', 900],
          [12, 'incoming', 900],
          [13, 'incoming', 450],
          [14, 'incoming', 450],
          [15, 'incoming', 120],
          [15, 'outgoing', 86399],
          [11, 'outgoing', 5],
        ],
      },
    },
    {
      id: 'no-calls',
      name: 'Nobody has called yet',
      why: 'Contacts exist but there are no calls, so no call can be among the longest and the answer is empty.',
      rows: {
        contacts: [
          [21, 'Ravi', 'Kumar'],
          [22, 'Sana', 'Mirza'],
        ],
        calls: [],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['first_name', 'type', 'duration_formatted'],
      rows: [['Anita', 'outgoing', '00:40:00'], ['Chitra', 'outgoing', '00:30:00'], ['Bharat', 'outgoing', '00:10:10'], ['Chitra', 'incoming', '01:02:05'], ['Anita', 'incoming', '00:25:20'], ['Bharat', 'incoming', '00:14:05']],
    },
    'tied-durations': {
      columns: ['first_name', 'type', 'duration_formatted'],
      rows: [['Priya', 'outgoing', '23:59:59'], ['Lata', 'outgoing', '00:00:05'], ['Mohan', 'incoming', '00:15:00'], ['Lata', 'incoming', '00:15:00'], ['Omar', 'incoming', '00:07:30'], ['Nisha', 'incoming', '00:07:30']],
    },
    'no-calls': {
      columns: ['first_name', 'type', 'duration_formatted'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the caller’s first name and the direction of the call.',
      why: 'The answer names who was on the call and whether it was incoming or outgoing.',
      how: 'The first sample row is Anita with an outgoing call.',
      alternatives: "first_name || ' ' || last_name would give the full name, but the answer asks for the first name only.",
      tradeoff: 'The last name stays in the table for a fuller report later.',
      when: 'Lists that label events with a person.',
    },
    {
      line: 2,
      what: 'Formats the duration in seconds as hours, minutes and seconds.',
      why: 'The answer must show durations as HH:MM:SS.',
      how: 'Multiplying 3725 by one second gives an interval of 1:02:05, and to_char prints 01:02:05.',
      alternatives: "lpad((duration / 3600)::text, 2, '0') || ':' || … builds the string by hand with integer division.",
      tradeoff: 'The interval form is short; HH24 shows hours up to 23, which covers calls shorter than a day.',
      when: 'Showing a count of seconds as a clock time.',
    },
    {
      line: 3,
      what: 'Reads every call, calling the table c.',
      why: 'Each call is a candidate for the top three of its direction.',
      how: 'The sample has nine calls, five incoming and four outgoing.',
      alternatives: 'Starting from contacts would give the same rows after the inner join.',
      tradeoff: 'Starting from the table being ranked reads most naturally.',
      when: 'Top-N queries over events.',
    },
    {
      line: 4,
      what: 'Attaches the contact of each call to get the first name.',
      why: 'calls only stores contact_id; the name lives in contacts.',
      how: 'contact_id 3 finds Chitra.',
      alternatives: 'A LEFT JOIN would keep calls with an unknown contact, which the foreign key rules out.',
      tradeoff: 'An inner join is enough when every call has a contact.',
      when: 'Looking up labels for ids.',
    },
    {
      line: 5,
      what: 'Counts, for each call, how many calls of the same direction were strictly longer.',
      why: 'A call is in the top three when fewer than three calls of its direction beat it, which is exactly RANK() ≤ 3.',
      how: 'For Bharat’s 845-second incoming call, only 3725 and 1520 are longer: a count of 2.',
      alternatives: 'rank() over (partition by type order by duration desc) <= 3 in a CTE, as the source solution does.',
      tradeoff: 'The correlated count is drawable and needs no window, but re-reads calls once per call.',
      when: 'Top N per group in SQL without window functions.',
    },
    {
      line: 6,
      what: 'Keeps the call when that count is below three.',
      why: 'Strictly longer calls are counted, so calls with equal durations share a place, as RANK does.',
      how: 'Dev’s 60-second call has four longer incoming calls and is dropped; in the tied case both 450-second calls have two longer calls and stay.',
      alternatives: 'Counting c2.duration >= c.duration would count the call itself and its ties, cutting the list short.',
      tradeoff: 'Strictly greater gives the shared-place behaviour; a tie at third place keeps more than three rows.',
      when: 'Any ranking filter where ties must be kept together.',
    },
    {
      line: 7,
      what: 'Sorts outgoing before incoming, then longest first, then by first name descending, and ends the statement.',
      why: 'The answer orders by type, duration and first name, all descending.',
      how: "'outgoing' sorts after 'incoming', so descending puts it first; the two 900-second calls list Mohan before Lata.",
      alternatives: 'Ordering by duration_formatted descending gives the same order because the text has a fixed width.',
      tradeoff: 'Sorting by the number is safer than sorting by text.',
      when: 'Any result whose order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'RANK in a CTE',
      sql: `with ranked as (
  select ct.first_name, c.type, c.duration,
         rank() over (partition by c.type order by c.duration desc) as rk
  from calls c
  join contacts ct on ct.id = c.contact_id
)
select first_name, type, to_char(duration * interval '1 second', 'HH24:MI:SS') as duration_formatted
from ranked
where rk <= 3
order by type desc, duration desc, first_name desc;`,
      verdict: 'equivalent',
      explanation: 'RANK numbers calls by duration within each direction, giving equal durations the same rank, and keeps ranks 1 to 3.',
      readability: 'The standard top-N-per-group pattern.',
      performance: 'One sort per direction instead of a count per call.',
      prefer: 'This on large tables; the correlated form for learning and drawing.',
    },
    {
      name: 'ROW_NUMBER instead of RANK',
      sql: `with ranked as (
  select ct.first_name, c.type, c.duration,
         row_number() over (partition by c.type order by c.duration desc, ct.first_name desc) as rn
  from calls c
  join contacts ct on ct.id = c.contact_id
)
select first_name, type, to_char(duration * interval '1 second', 'HH24:MI:SS') as duration_formatted
from ranked
where rn <= 3
order by type desc, duration desc, first_name desc;`,
      verdict: 'differs',
      differsOn: ['tied-durations'],
      explanation: 'ROW_NUMBER gives every call a different number, so one of the two calls tied at third place is cut and exactly three remain.',
      readability: 'Looks almost the same.',
      performance: 'The same.',
      prefer: 'The reference follows the source, which keeps tied calls together.',
    },
  ],
  debugging: [
    {
      name: 'MySQL SEC_TO_TIME',
      sql: `select ct.first_name, c.type, sec_to_time(c.duration) as duration_formatted
from calls c
join contacts ct on ct.id = c.contact_id;`,
      errorPattern: 'function sec_to_time\\(integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`sec_to_time(c.duration)`.',
      why: 'SEC_TO_TIME is a MySQL function; PostgreSQL turns seconds into an interval by multiplying with interval \'1 second\'.',
      diagnose: 'A "function … does not exist" error naming the MySQL function.',
      fix: "Use to_char(c.duration * interval '1 second', 'HH24:MI:SS').",
      prevent: 'Translate MySQL time functions to interval arithmetic and to_char.',
    },
    {
      name: 'Counting the call itself',
      sql: `select ct.first_name, c.type,
       to_char(c.duration * interval '1 second', 'HH24:MI:SS') as duration_formatted
from calls c
join contacts ct on ct.id = c.contact_id
where (select count(*) from calls c2
       where c2.type = c.type and c2.duration >= c.duration) < 3
order by c.type desc, c.duration desc, ct.first_name desc;`,
      errorPattern: null,
      differsOn: ['sample', 'tied-durations'],
      what: 'No error, but only two calls per direction come back in the sample.',
      where: '`c2.duration >= c.duration` in the subquery.',
      why: 'With >= the call counts itself, so the longest call already has a count of 1 and the third has 3, which fails the test.',
      diagnose: 'Show the count next to each call: the longest call should have 0, not 1.',
      fix: 'Count only strictly longer calls with >.',
      prevent: 'Decide whether a correlated count includes the row itself before choosing > or >=.',
    },
  ],
  experiments: [
    {
      name: 'A new longest outgoing call',
      hypothesis: 'A 3000-second outgoing call to Gopal pushes Bharat’s 610 seconds out.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into calls (contact_id, type, duration) values (6, 'outgoing', 3000)"],
      changesResult: true,
      why: 'Bharat’s 610-second call now has three longer outgoing calls (3000, 2400 and 1800).',
      conclusion: 'Each new call changes the counts of every shorter call of the same direction.',
    },
    {
      name: 'A very short incoming call',
      hypothesis: 'A 30-second incoming call changes nothing.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into calls (contact_id, type, duration) values (6, 'incoming', 30)"],
      changesResult: false,
      why: 'The new call has five longer incoming calls, and it is longer than none of the top three, so no count among them changes.',
      conclusion: 'Only calls longer than a kept call can push it out.',
    },
  ],
  teaching: {
    scenario: 'A courier office’s manager wants to see the longest phone calls in each direction to find conversations that might need follow-up or better scripts.',
    statement: 'Return first_name, type and duration_formatted (HH:MM:SS) for the three longest calls of each type. Calls with equal durations share a place, as with RANK. Order by type descending, then duration descending, then first_name descending.',
    objective: 'Select the top N rows per group with a correlated count (or RANK), and format seconds as a clock time.',
    assumptions: ['Ties follow RANK: equal durations share a place, so a tie at third place can return more than three calls.', 'Calls last less than 24 hours.', 'Every call’s contact exists.'],
    intuition: 'A call is in the top three of its direction exactly when fewer than three calls of that direction are longer than it.',
    construction: ['Join calls to contacts for the first name.', 'For each call count longer calls of the same type.', 'Keep calls with a count below 3.', 'Format the seconds with interval and to_char.', 'Sort by type, duration and first name, all descending.'],
    processing: 'FROM calls → JOIN contacts → WHERE (correlated count < 3) → SELECT name, type, formatted time → ORDER BY type, duration, first name.',
    complexity: 'The correlated count re-reads calls once per call: O(n²) without an index; the RANK form is O(n log n).',
    mistakes: ['Counting the call itself with >=.', 'Using ROW_NUMBER, which splits ties at third place.', 'Sorting type ascending, which lists incoming first.'],
    hints: ['How many longer calls can a third-longest call have?', 'Should two calls of the same length share a place?', 'Which comes first in descending order, incoming or outgoing?'],
    edgeCases: ['Two calls tied at third place: both kept.', 'A direction with fewer than three calls: all of them.', 'A call of 86399 seconds: 23:59:59.', 'No calls: empty.'],
    postgresNotes: ['MySQL’s SEC_TO_TIME and DATE_FORMAT become duration * interval \'1 second\' and to_char(…, \'HH24:MI:SS\') in PostgreSQL.', 'The MySQL ENUM column becomes text here (a CHECK constraint or an enum type would also work).'],
    practice: 'Return the two longest calls per contact instead of per direction.',
  },
};
