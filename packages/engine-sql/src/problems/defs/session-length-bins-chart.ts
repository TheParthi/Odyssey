import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select '[0-5>' as bin, count(*) as total from sessions where duration < 300
union all
select '[5-10>', count(*) from sessions where duration >= 300 and duration < 600
union all
select '[10-15>', count(*) from sessions where duration >= 600 and duration < 900
union all
select '15 or more', count(*) from sessions where duration >= 900;`;

export const sessionLengthBinsChart: SqlProblemDef = {
  id: 'session-length-bins-chart',
  title: 'Session lengths in five-minute bins, empty bins included',
  catalogueIds: ['lc1435'],
  interpreted: false,
  area: 14,
  concepts: [
    'one row per fixed bin with UNION ALL',
    'COUNT(*) without GROUP BY returns 0, not nothing',
    'half-open ranges: start included, end excluded',
    'seconds versus minutes',
  ],
  tables: [
    {
      name: 'sessions',
      meaning: 'Listening sessions on a podcast app.',
      columns: [
        { name: 'session_id', type: 'integer', primaryKey: true, meaning: 'Session number.' },
        { name: 'duration', type: 'integer', meaning: 'How long the session lasted, in seconds.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two short sessions, one in the five-to-ten-minute bin, none between ten and fifteen minutes and two long ones. The [10-15> bin must still appear with 0.',
      rows: {
        sessions: [
          [801, 95],
          [802, 241],
          [803, 512],
          [804, 1460],
          [805, 3075],
        ],
      },
    },
    {
      id: 'bin-edges',
      name: 'Exactly on the edges',
      why: '0 and 299 seconds are under five minutes; 300 starts the second bin; 599 is still in it; 600 and 899 are in the third; 900 is fifteen minutes and goes to the last bin.',
      rows: {
        sessions: [
          [901, 0],
          [902, 299],
          [903, 300],
          [904, 599],
          [905, 600],
          [906, 899],
          [907, 900],
        ],
      },
    },
    {
      id: 'no-sessions',
      name: 'No sessions',
      why: 'With no sessions at all every bin still appears, each with a total of 0.',
      rows: { sessions: [] },
    },
  ],
  fixedRows: 4,
  orderMatters: false,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['bin', 'total'],
      rows: [['[0-5>', 2], ['[5-10>', 1], ['[10-15>', 0], ['15 or more', 2]],
    },
    'bin-edges': {
      columns: ['bin', 'total'],
      rows: [['[0-5>', 2], ['[5-10>', 2], ['[10-15>', 2], ['15 or more', 1]],
    },
    'no-sessions': {
      columns: ['bin', 'total'],
      rows: [['[0-5>', 0], ['[5-10>', 0], ['[10-15>', 0], ['15 or more', 0]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Counts sessions shorter than five minutes and labels the row [0-5>.',
      why: 'The first bin covers 0 up to but not including 300 seconds, and it must appear even when empty.',
      how: 'In the sample, sessions of 95 and 241 seconds give a total of 2.',
      alternatives: 'A CASE that labels each session, then GROUP BY the label, also counts the bins.',
      tradeoff: 'COUNT(*) with no GROUP BY always returns a row, so this bin can never vanish; GROUP BY would drop it when empty.',
      when: 'A fixed list of categories that must all be shown.',
    },
    {
      line: 2,
      what: 'Glues the next bin’s row under the first.',
      why: 'Each bin is its own one-row SELECT, and the answer is all of them stacked.',
      how: 'After this line there are two rows: [0-5> and [5-10>.',
      alternatives: 'UNION without ALL would also work here because the labels differ, but it adds a needless duplicate check.',
      tradeoff: 'UNION ALL keeps rows as they are and does no extra work.',
      when: 'Stacking results that cannot overlap.',
    },
    {
      line: 3,
      what: 'Counts sessions from five minutes up to but not including ten.',
      why: '300 seconds belongs here, not in the first bin, and 600 belongs to the next one.',
      how: 'In the sample only session 803, 512 seconds, falls here, so the total is 1.',
      alternatives: 'duration between 300 and 599 is the same for whole seconds.',
      tradeoff: '>= and < state the half-open range exactly and would still be right for fractional seconds.',
      when: 'Ranges that must tile without gaps or overlaps.',
    },
    {
      line: 4,
      what: 'Adds the third bin’s row under the first two.',
      why: 'The [10-15> bin is one more fixed row in the stack.',
      how: 'The stack now has three rows.',
      alternatives: 'A VALUES list of bins joined to sessions could produce all bins in one SELECT.',
      tradeoff: 'Repeating SELECTs is long but every boundary is in plain sight.',
      when: 'Short, fixed category lists.',
    },
    {
      line: 5,
      what: 'Counts sessions from ten minutes up to but not including fifteen.',
      why: 'This bin can be empty, and the chart still needs its bar at 0.',
      how: 'No sample session lies between 600 and 899 seconds, so COUNT(*) returns 0 rather than no row.',
      alternatives: 'duration / 300 = 2 picks the same sessions using integer division.',
      tradeoff: 'Spelled-out comparisons are easier to check than arithmetic tricks.',
      when: 'Showing zero-count categories.',
    },
    {
      line: 6,
      what: 'Adds the last bin’s row under the other three.',
      why: 'The open-ended bin is the fourth and final fixed row.',
      how: 'The stack now has all four rows.',
      alternatives: 'Building the stack with a VALUES list of four labels and a LEFT JOIN.',
      tradeoff: 'UNION ALL needs no extra table or list.',
      when: 'The last step of a fixed list of categories.',
    },
    {
      line: 7,
      what: 'Counts sessions of fifteen minutes or more and ends the statement.',
      why: 'The last bin has no upper edge, and exactly 900 seconds belongs here.',
      how: 'Sessions of 1460 and 3075 seconds give a total of 2.',
      alternatives: 'duration > 899 is the same for whole seconds.',
      tradeoff: '>= 900 matches the words “15 minutes or more” directly.',
      when: 'An open-ended top category.',
    },
  ],
  alternatives: [
    {
      name: 'A list of bins joined to the sessions',
      sql: `select b.bin, count(s.session_id) as total
from (values ('[0-5>', 0, 300), ('[5-10>', 300, 600), ('[10-15>', 600, 900), ('15 or more', 900, null)) as b(bin, lo, hi)
left join sessions s on s.duration >= b.lo and (b.hi is null or s.duration < b.hi)
group by b.bin;`,
      verdict: 'equivalent',
      explanation: 'Writes the bins as a small table of label, lower and upper edge, then counts the sessions that fall inside each. The LEFT JOIN keeps empty bins and count(s.session_id) gives them 0.',
      readability: 'All boundaries sit in one list, easy to change.',
      performance: 'One pass over the sessions per bin; the same order of work.',
      prefer: 'This when the bins may change or grow; UNION ALL for a short fixed list.',
    },
    {
      name: 'CASE label with GROUP BY',
      sql: `select case when duration < 300 then '[0-5>'
            when duration < 600 then '[5-10>'
            when duration < 900 then '[10-15>'
            else '15 or more' end as bin,
       count(*) as total
from sessions
group by 1;`,
      verdict: 'differs',
      differsOn: ['sample', 'no-sessions'],
      explanation: 'GROUP BY only makes groups for labels that occur, so an empty bin is missing instead of showing 0.',
      readability: 'Compact and natural.',
      performance: 'One pass over the sessions.',
      prefer: 'The reference: the chart must show every bin.',
    },
  ],
  debugging: [
    {
      name: 'Closed ranges on the edges',
      sql: `select '[0-5>' as bin, count(*) as total from sessions where duration <= 300
union all
select '[5-10>', count(*) from sessions where duration > 300 and duration <= 600
union all
select '[10-15>', count(*) from sessions where duration > 600 and duration <= 900
union all
select '15 or more', count(*) from sessions where duration > 900;`,
      errorPattern: null,
      differsOn: ['bin-edges'],
      what: 'No error; sessions of exactly 5, 10 or 15 minutes land in the lower bin.',
      where: 'The `<=` and `>` comparisons.',
      why: 'The label [0-5> means 5 minutes is excluded from the first bin; <= 300 includes it.',
      diagnose: 'Run a session of exactly 300 seconds and see which bin it is counted in.',
      fix: 'Use >= for the lower edge and < for the upper edge.',
      prevent: 'Read [a-b> as “a included, b excluded” and test the exact edges.',
    },
    {
      name: 'Labels in double quotes',
      sql: `select "[0-5>" as bin, count(*) as total from sessions where duration < 300
union all
select "[5-10>", count(*) from sessions where duration >= 300 and duration < 600
union all
select "[10-15>", count(*) from sessions where duration >= 600 and duration < 900
union all
select "15 or more", count(*) from sessions where duration >= 900;`,
      errorPattern: 'column "\\[0-5>" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The double-quoted labels.',
      why: 'In PostgreSQL double quotes name a column, so "[0-5>" is read as a column name. Text needs single quotes.',
      diagnose: 'The error names the label as a column that does not exist.',
      fix: "Write '[0-5>' in single quotes.",
      prevent: 'Single quotes for text values, double quotes only for identifiers.',
    },
  ],
  experiments: [
    {
      name: 'A twelve-minute session',
      hypothesis: 'Adding a 720-second session fills the empty [10-15> bin.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into sessions (session_id, duration) values (806, 720)'],
      why: '720 seconds is 12 minutes, inside [10-15>, so that bin’s count goes from 0 to 1.',
      conclusion: 'The bin was always in the answer; only its count changes.',
      changesResult: true,
    },
    {
      name: 'Minutes instead of seconds',
      hypothesis: 'Comparing duration with 5, 10 and 15 instead of 300, 600 and 900 puts every sample session into the last bin.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select '[0-5>' as bin, count(*) as total from sessions where duration < 5
union all
select '[5-10>', count(*) from sessions where duration >= 5 and duration < 10
union all
select '[10-15>', count(*) from sessions where duration >= 10 and duration < 15
union all
select '15 or more', count(*) from sessions where duration >= 15;`,
      why: 'Durations are stored in seconds; every sample session lasts longer than 15 seconds.',
      conclusion: 'Check the unit of a column before writing bin edges.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A podcast app wants a bar chart of how long listening sessions last, in five-minute bins, to decide how long new episodes should be.',
    statement: "Return bin and total: the number of sessions in each of the bins '[0-5>', '[5-10>', '[10-15>' and '15 or more' (minutes; each bin includes its start and excludes its end). Durations are in seconds. Every bin appears, with 0 when empty. Any order.",
    objective: 'Produce a fixed set of category rows, including empty ones, and place values on half-open bin edges correctly.',
    assumptions: ['Durations are whole seconds and never negative.', 'The labels are exactly those in the task, including “15 or more”.'],
    intuition: 'Ask four separate counting questions, one per bin, and stack the answers. A count with no GROUP BY always answers, even with 0.',
    construction: [
      'Convert bin edges to seconds: 300, 600 and 900.',
      'Write one COUNT(*) SELECT per bin with its label.',
      'Stack the four with UNION ALL.',
    ],
    processing: 'Each branch: FROM sessions → WHERE in range → COUNT(*) → one row with the label. Then UNION ALL stacks the four rows.',
    complexity: 'Four scans of sessions, O(4·n); the VALUES-join version does the same work in one statement.',
    mistakes: [
      'GROUP BY on a CASE label, which loses empty bins.',
      'Using <= on the upper edge, so 300 seconds lands in [0-5>.',
      'Comparing seconds with minute values.',
      'Double-quoting the labels.',
    ],
    hints: [
      'What does SELECT count(*) FROM sessions WHERE false return?',
      'Which bin does a session of exactly 600 seconds belong to?',
    ],
    edgeCases: ['Sessions of exactly 0, 300, 600 and 900 seconds.', 'A bin with no sessions: 0.', 'No sessions at all: four rows of 0.'],
    postgresNotes: ['MySQL accepts "[0-5>" as a string; PostgreSQL reads double quotes as a column name.'],
    practice: 'Add a fifth bin, “60 or more”, and change “15 or more” to [15-60>.',
  },
};
