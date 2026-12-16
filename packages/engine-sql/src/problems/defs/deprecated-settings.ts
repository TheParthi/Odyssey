import type { SqlProblemDef } from '../model.js';

const REFERENCE = `delete from settings
where deprecated;`;

const STATE = 'select key, value, deprecated from settings order by key';

export const deprecatedSettings: SqlProblemDef = {
  id: 'deprecated-settings',
  title: 'Remove deprecated system settings',
  catalogueIds: [],
  extra: {
    kind: 'extra-practice',
    row: 'tuf87',
    note: "Odyssey extra practice, not a checklist row. Odyssey wrote it from the title of TakeUForward row 87 before that page was opened; the page turned out to pose a different task, so row 87 now opens a workspace that follows the page. This one is kept as further practice on the same topic; it is not TakeUForward's problem.",
  },
  interpreted: true,
  area: 4,
  concepts: ['DELETE … WHERE', 'a boolean column as the condition', 'affected-row count', 'DELETE versus UPDATE'],
  tables: [
    {
      name: 'settings',
      meaning: 'One row per configuration setting of an internal web application.',
      columns: [
        { name: 'key', type: 'text', primaryKey: true, meaning: 'The setting’s name, such as mail.host.' },
        { name: 'value', type: 'text', meaning: 'Its current value.' },
        { name: 'deprecated', type: 'boolean', meaning: 'TRUE once the setting is no longer read by the application.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two of five settings are deprecated and must go; the other three must stay exactly as they are.',
      rows: {
        settings: [
          ['mail.host', 'smtp.local', false],
          ['mail.legacy_port', '25', true],
          ['ui.theme', 'slate', false],
          ['ui.old_banner', 'on', true],
          ['log.level', 'info', false],
        ],
      },
    },
    {
      id: 'nothing-deprecated',
      name: 'Nothing deprecated',
      why: 'No row matches, so 0 rows are deleted and the table is unchanged — a successful statement, not an error.',
      rows: { settings: [['ui.theme', 'slate', false]] },
    },
    {
      id: 'all-deprecated',
      name: 'Everything deprecated',
      why: 'Every row matches, so the table is left empty — and the statement still had a WHERE.',
      rows: {
        settings: [
          ['a.old', '1', true],
          ['b.old', '2', true],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  change: { stateQuery: STATE, affected: { sample: 2, 'nothing-deprecated': 0, 'all-deprecated': 2 } },
  expected: {
    sample: {
      columns: ['key', 'value', 'deprecated'],
      rows: [
        ['log.level', 'info', false],
        ['mail.host', 'smtp.local', false],
        ['ui.theme', 'slate', false],
      ],
    },
    'nothing-deprecated': { columns: ['key', 'value', 'deprecated'], rows: [['ui.theme', 'slate', false]] },
    'all-deprecated': { columns: ['key', 'value', 'deprecated'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Removes rows from the settings table.',
      why: 'A deprecated setting is no longer read, so keeping it only misleads whoever reads the table next.',
      how: 'DELETE removes whole rows; it cannot remove a single column’s value. Each removed row is gone from the table once the statement finishes.',
      alternatives: '`update settings set value = …` would keep the row and change its value — but the setting would still exist.',
      tradeoff: 'DELETE removes the thing; UPDATE changes a fact about it. Choose by whether the thing should still exist.',
      when: 'Removing records that no longer describe anything real.',
    },
    {
      line: 2,
      what: 'Limits the deletion to deprecated settings.',
      why: 'Without WHERE, DELETE empties the whole table.',
      how: 'A boolean column can be the whole condition: rows where `deprecated` is TRUE are deleted. PostgreSQL reports how many it removed — 2 in the sample.',
      alternatives: '`where deprecated = true` and `where deprecated is true` say the same thing for a NOT NULL column. Adding `returning key` lists the deleted keys.',
      tradeoff: 'The bare column is shortest; RETURNING costs nothing and shows exactly what went, which is worth having in a real change.',
      when: 'Every DELETE that should not empty the table.',
    },
  ],
  alternatives: [
    {
      name: 'Compare with TRUE and list what went',
      sql: `delete from settings
where deprecated = true
returning key;`,
      verdict: 'equivalent',
      explanation: 'Deletes the same rows. RETURNING also hands back the deleted keys, without changing what is deleted.',
      readability: 'States the comparison, and shows its own effect.',
      performance: 'Same.',
      prefer: 'This one when someone will want to know exactly what was removed.',
    },
    {
      name: 'The opposite condition',
      sql: `delete from settings
where not deprecated;`,
      verdict: 'differs',
      differsOn: ['sample', 'nothing-deprecated', 'all-deprecated'],
      explanation: 'Deletes every setting that is still in use and keeps the deprecated ones — wrong on every dataset.',
      readability: 'One word different.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'DELETE without FROM',
      sql: `delete settings
where deprecated;`,
      errorPattern: 'syntax error at or near "settings"',
      what: 'PostgreSQL rejects the statement.',
      where: 'At `settings`, right after DELETE.',
      why: 'PostgreSQL’s DELETE is `delete from table`; FROM is required (some other databases allow it to be left out).',
      diagnose: 'A syntax error at the table name after DELETE: look for FROM.',
      fix: '`delete from settings where deprecated;`.',
      prevent: 'DELETE FROM, INSERT INTO, UPDATE … SET.',
    },
    {
      name: 'Blanking the value instead of deleting',
      sql: `update settings
set value = null
where deprecated;`,
      errorPattern: 'violates not-null constraint',
      what: 'PostgreSQL refuses the statement and changes nothing.',
      where: 'SET `value = null`.',
      why: 'The value column is NOT NULL. And even without the constraint, a row with no value still claims the setting exists.',
      diagnose: 'The message names the column and constraint; ask whether you meant to remove the row.',
      fix: 'Use DELETE to remove the setting.',
      prevent: 'Decide first whether the record should still exist.',
    },
    {
      name: 'No WHERE',
      sql: `delete from settings;`,
      errorPattern: null,
      differsOn: ['sample', 'nothing-deprecated'],
      what: 'No error; every setting is deleted.',
      where: 'The missing WHERE.',
      why: 'DELETE without WHERE removes every row. It agrees only when every row was deprecated anyway.',
      diagnose: 'Compare the affected-row count with the number you expected.',
      fix: 'Add `where deprecated`.',
      prevent: 'Run the WHERE as a SELECT first and count the rows.',
    },
  ],
  experiments: [
    {
      name: 'Preview what would go',
      hypothesis: 'A SELECT with the same WHERE lists exactly the rows the DELETE removes.',
      caseId: 'sample',
      before: `select key
from settings
order by key;`,
      after: `select key
from settings
where deprecated
order by key;`,
      why: 'Two of the five keys come back: mail.legacy_port and ui.old_banner.',
      conclusion: 'Preview every DELETE as a SELECT with the same WHERE.',
      changesResult: true,
    },
    {
      name: 'Run the deletion on the editable copy',
      hypothesis: 'After the DELETE the table has three rows instead of five.',
      caseId: 'sample',
      before: 'select count(*) as n from settings',
      after: 'select count(*) as n from settings',
      dataChange: [REFERENCE],
      why: 'Two deprecated rows were removed.',
      conclusion: '“Reset data” rebuilds the copy, so you can run it again.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'An internal web application’s settings table has collected settings the application no longer reads; they are marked deprecated and should be removed.',
    statement: 'Write one statement that deletes every deprecated setting and leaves every other setting untouched.',
    objective: 'Remove rows with DELETE … WHERE, check the affected-row count, and tell DELETE apart from UPDATE.',
    assumptions: ['`deprecated` is never NULL.', 'Nothing else refers to a setting.'],
    intuition: 'Say which rows (WHERE) and remove them whole.',
    construction: ['SELECT the deprecated rows and count them.', 'Turn the SELECT into `delete from settings where deprecated`.', 'Check PostgreSQL reports the same count.', 'Read the table to confirm what is left.'],
    processing: 'For each row of settings: WHERE is checked; if TRUE the row is removed. PostgreSQL then reports how many rows it deleted.',
    complexity: 'One pass over the table, removing each matching row once.',
    mistakes: ['No WHERE.', 'Leaving out FROM.', 'Using UPDATE to blank a value when the row should go.'],
    hints: ['Which rows should disappear, as a SELECT?', 'What keyword follows DELETE in PostgreSQL?', 'How many rows did PostgreSQL say it deleted?'],
    edgeCases: ['Nothing matches: 0 rows, no error.', 'Everything matches: an empty table.', 'A deleted row cannot be read back afterwards.'],
    practice: 'Mark log.level as deprecated with an UPDATE, check it changed exactly one row, then run the DELETE again.',
  },
};
