import type { SqlProblemDef } from '../model.js';

const REFERENCE = `update system_settings
set is_active = 0;`;

const STATE = 'select setting_id, setting_name, is_active from system_settings order by setting_id';

export const deactivateAllSettings: SqlProblemDef = {
  id: 'deactivate-all-settings',
  title: 'Switch every system setting off',
  catalogueIds: ['tuf87'],
  interpreted: false,
  area: 4,
  concepts: ['UPDATE without WHERE', 'affected-row count includes unchanged rows', 'a 0/1 flag in a smallint column', 'idempotent statements'],
  tables: [
    {
      name: 'system_settings',
      meaning: 'One row per feature switch of a ticketing platform, read by the application at start-up.',
      columns: [
        { name: 'setting_id', type: 'integer', primaryKey: true, meaning: 'Setting number.' },
        { name: 'setting_name', type: 'text', meaning: 'What the switch controls, such as sla_alerts.' },
        { name: 'is_active', type: 'smallint', meaning: '1 when the switch is on, 0 when it is off.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two switches are on and two are already off. All four must end at 0, and PostgreSQL reports 4 rows updated — the two already-off rows count too.',
      rows: {
        system_settings: [
          [1, 'sla_alerts', 1],
          [2, 'auto_assign', 0],
          [3, 'csat_survey', 1],
          [4, 'beta_inbox', 0],
        ],
      },
    },
    {
      id: 'already-off',
      name: 'Everything already off',
      why: 'No value actually changes, yet the UPDATE still writes both rows and reports 2 updated: without WHERE every row is matched.',
      rows: {
        system_settings: [
          [10, 'sla_alerts', 0],
          [11, 'auto_assign', 0],
        ],
      },
    },
    {
      id: 'empty',
      name: 'No settings',
      why: 'Even with no WHERE, an UPDATE on an empty table touches nothing: 0 rows updated and the table stays empty.',
      rows: { system_settings: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  change: { stateQuery: STATE, affected: { sample: 4, 'already-off': 2, empty: 0 } },
  expected: {
    sample: {
      columns: ['setting_id', 'setting_name', 'is_active'],
      rows: [
        [1, 'sla_alerts', 0],
        [2, 'auto_assign', 0],
        [3, 'csat_survey', 0],
        [4, 'beta_inbox', 0],
      ],
    },
    'already-off': {
      columns: ['setting_id', 'setting_name', 'is_active'],
      rows: [
        [10, 'sla_alerts', 0],
        [11, 'auto_assign', 0],
      ],
    },
    empty: { columns: ['setting_id', 'setting_name', 'is_active'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Begins a change to rows of the system_settings table.',
      why: 'Switching a setting off changes a fact about a setting that still exists, so the row stays and one column changes.',
      how: 'UPDATE names one table. With no WHERE clause following, every row of that table is a candidate — and every candidate is updated.',
      alternatives: 'DELETE would remove the settings entirely, and the application could no longer tell “off” from “never configured”.',
      tradeoff: 'UPDATE keeps the setting and its name for later; DELETE loses them. Keep the row whenever the thing should still be known.',
      when: 'Changing a value in place — flags, statuses, counters — rather than removing records.',
    },
    {
      line: 2,
      what: 'Sets is_active to 0 on every row and ends the statement — there is deliberately no WHERE.',
      why: 'The task is to switch every setting off regardless of its current state, so no row may be skipped.',
      how: 'Without WHERE, PostgreSQL rewrites every row, including those already at 0, and counts them all: 4 updated in the sample, 2 in the already-off case. The value 0 is a plain integer that fits smallint.',
      alternatives: '`where is_active = 1` leaves the same final table but updates only the rows that were on (2 in the sample), so it writes less and reports a smaller count.',
      tradeoff: 'No WHERE is simplest and plainly says “all”; filtering to rows that are on avoids rewriting rows for nothing, which matters on large tables and with triggers.',
      when: 'A deliberate reset of a whole table — and only then. Everywhere else, a missing WHERE is the classic accident.',
    },
  ],
  alternatives: [
    {
      name: 'Only touch the settings that are on',
      sql: `update system_settings
set is_active = 0
where is_active = 1;`,
      verdict: 'equivalent',
      explanation: 'Leaves exactly the same table on every case, because rows already at 0 would not change anyway. What differs is PostgreSQL’s count: 2 instead of 4 in the sample, 0 instead of 2 when everything is already off.',
      readability: 'Slightly longer, and a reader must think about whether any other value (or NULL) could hide in is_active.',
      performance: 'Rewrites fewer rows. In PostgreSQL every updated row becomes a new row version, so skipping no-op updates saves writes and later cleanup.',
      prefer: 'This one on a big table or when triggers fire on update; the reference when the table is small and “all” is the clearest message.',
    },
    {
      name: 'Toggle instead of switching off',
      sql: `update system_settings
set is_active = 1 - is_active;`,
      verdict: 'differs',
      differsOn: ['sample', 'already-off'],
      explanation: 'Flips each flag: settings that were on go off, but settings that were off come ON. It agrees only on the empty table, where there is nothing to flip.',
      readability: 'Clever-looking arithmetic that hides the fact that the outcome depends on the old value.',
      performance: 'Same as the reference.',
      prefer: 'The reference: the task is “off regardless of current state”, so the new value must not depend on the old one.',
    },
  ],
  debugging: [
    {
      name: 'Writing FALSE into a smallint flag',
      sql: `update system_settings
set is_active = false;`,
      errorPattern: 'column "is_active" is of type smallint but expression is of type boolean',
      what: 'PostgreSQL refuses the statement and changes nothing.',
      where: 'SET — the value `false`.',
      why: 'is_active is a smallint here, and PostgreSQL has no automatic assignment conversion from boolean to smallint. (MySQL treats FALSE as the number 0, which is why this works there.)',
      diagnose: 'The message names the column, its type and the type of the value; compare it with the table definition.',
      fix: '`set is_active = 0`, or declare the column boolean and use false throughout.',
      prevent: 'Match the value to the column’s declared type; check the schema before writing a flag.',
    },
    {
      name: 'A test WHERE left behind',
      sql: `update system_settings
set is_active = 0
where setting_id = 1;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; only setting 1 is switched off and csat_survey stays on.',
      where: 'The leftover `where setting_id = 1`.',
      why: 'The WHERE from trying the statement on one row was never removed, so every other row is skipped. It agrees on the already-off case only because nothing there was on, and on the empty table trivially.',
      diagnose: 'PostgreSQL reports 1 row updated where the task expects every row; afterwards, `select count(*) from system_settings where is_active = 1` is not 0.',
      fix: 'Remove the WHERE so every row is updated.',
      prevent: 'Before running, predict the affected count (here: the table’s row count) and compare it with what PostgreSQL reports.',
    },
  ],
  experiments: [
    {
      name: 'How many rows will be touched?',
      hypothesis: 'The UPDATE touches every row, not just the ones that are on — so its count is the table’s size, not the number of active settings.',
      caseId: 'sample',
      before: `select count(*) as active_now
from system_settings
where is_active = 1;`,
      after: `select count(*) as rows_updated
from system_settings;`,
      changesResult: true,
      why: '2 settings are on, but the UPDATE without WHERE matches all 4 rows — which is the count PostgreSQL reports for it.',
      conclusion: 'Without WHERE the affected-row count is the whole table, including rows whose value does not change.',
    },
    {
      name: 'Run the reset on the editable copy',
      hypothesis: 'After the UPDATE, every is_active reads 0.',
      caseId: 'sample',
      before: 'select setting_id, is_active from system_settings order by setting_id',
      after: 'select setting_id, is_active from system_settings order by setting_id',
      dataChange: [REFERENCE],
      changesResult: true,
      why: 'sla_alerts and csat_survey go from 1 to 0; the other two were already 0 and stay 0.',
      conclusion: 'The statement is idempotent: running it again leaves the same table, even though it reports 4 rows updated each time.',
    },
  ],
  teaching: {
    scenario: 'A ticketing platform is about to be migrated, and every feature switch in its system settings must be turned off before the cut-over, whatever state each is in now.',
    statement: 'Write one UPDATE that sets is_active to 0 for every row of system_settings, regardless of its current value.',
    objective: 'Use UPDATE without WHERE on purpose, and understand that PostgreSQL counts every matched row as updated, even when its value does not change.',
    assumptions: ['is_active holds only 0 or 1.', 'Every setting must end inactive; none is exempt.'],
    intuition: 'There is no “which rows” question here — the answer is all of them — so the statement is just the SET.',
    construction: [
      'Predict the affected count: the number of rows in the table.',
      'Write `update system_settings set is_active = 0;` with no WHERE.',
      'Check PostgreSQL reports the table’s row count, not just the number that were on.',
      'Read the table back and confirm every is_active is 0.',
    ],
    processing: 'For each row of system_settings: there is no WHERE, so the row qualifies; SET writes 0 into is_active and the row is rewritten even if it already held 0; PostgreSQL then reports how many rows it updated.',
    complexity: 'One full pass over the table, rewriting every row once — n writes for n settings.',
    mistakes: ['Expecting the count to include only the rows that were on.', 'Writing `false` into a smallint column.', 'Toggling with `1 - is_active` instead of setting 0.', 'Leaving a test WHERE in place.'],
    hints: ['Which rows should change? Is there any row that should not?', 'What type is is_active, and which value means “off”?', 'How many rows will PostgreSQL say it updated in the sample?'],
    edgeCases: ['Every setting already off: same table afterwards, but every row still counted as updated.', 'An empty table: 0 rows updated, no error.', 'Running the statement twice: the same final table.'],
    postgresNotes: [
      'Odyssey uses snake_case names for the source’s SystemSettings table and its columns (system_settings, setting_id, setting_name, is_active), because PostgreSQL folds unquoted names to lower case.',
      'The source stores is_active as TINYINT, which PostgreSQL does not have. Odyssey uses smallint, PostgreSQL’s smallest integer type, and keeps the values 1 and 0. A native PostgreSQL design would use boolean with true/false; MySQL’s BOOLEAN is itself just TINYINT(1).',
      'PostgreSQL’s affected-row count for UPDATE is every row that matched, changed or not, so the sample reports 4. MySQL by default reports only rows whose values really changed, so the same statement there reports 2.',
    ],
    practice: 'Write the UPDATE that switches only sla_alerts back on, predict its affected count before running it, then check the count and the table.',
  },
};
