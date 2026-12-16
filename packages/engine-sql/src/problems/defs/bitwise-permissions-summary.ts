import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select bit_and(permissions) as common_perms,
       bit_or(permissions) as any_perms
from user_permissions;`;

export const bitwisePermissionsSummary: SqlProblemDef = {
  id: 'bitwise-permissions-summary',
  title: 'Permission bits every user has, and bits any user has',
  catalogueIds: ['lc3204'],
  interpreted: false,
  area: 9,
  concepts: ['bit_and and bit_or as aggregate functions', 'an integer as a set of yes/no flags', 'aggregate with no GROUP BY returns one row', 'NULL when there is nothing to aggregate'],
  tables: [
    {
      name: 'user_permissions',
      meaning: 'Access rights of the staff accounts in a clinic’s records system, packed into one integer per account.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'Staff account number.' },
        {
          name: 'permissions',
          type: 'integer',
          meaning: 'Bit mask of rights: 1 = read charts, 2 = write notes, 4 = prescribe, 8 = billing, 16 = admin. A set bit means the account holds that right.',
        },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Four accounts (11, 7, 3, 19) all share bits 1 and 2, so common_perms is 3; together they cover bits 1, 2, 4, 8 and 16, so any_perms is 31.',
      rows: {
        user_permissions: [
          [301, 11],
          [302, 7],
          [303, 3],
          [304, 19],
        ],
      },
    },
    {
      id: 'no-shared-bit',
      name: 'No bit is shared, one account has nothing',
      why: 'Account 412 holds no rights at all (0), which forces common_perms to 0; the masks overlap on bit 2, so adding them would overshoot the OR.',
      rows: {
        user_permissions: [
          [410, 6],
          [411, 10],
          [412, 0],
        ],
      },
    },
    {
      id: 'single-account',
      name: 'Only one account',
      why: 'With a single row both the AND and the OR of one value are that value itself: 21 and 21.',
      rows: {
        user_permissions: [[520, 21]],
      },
    },
    {
      id: 'empty',
      name: 'No accounts',
      why: 'With no rows there is nothing to combine, yet an aggregate without GROUP BY still returns one row, holding NULL in both columns.',
      rows: { user_permissions: [] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['common_perms', 'any_perms'],
      rows: [[3, 31]],
    },
    'no-shared-bit': {
      columns: ['common_perms', 'any_perms'],
      rows: [[0, 14]],
    },
    'single-account': {
      columns: ['common_perms', 'any_perms'],
      rows: [[21, 21]],
    },
    empty: {
      columns: ['common_perms', 'any_perms'],
      rows: [[null, null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Combines every account’s mask with bitwise AND and names the result common_perms.',
      why: 'A bit survives an AND only when it is set in every value, which is exactly “a right every account holds”.',
      how: 'In the sample 11 & 7 & 3 & 19 keeps bits 1 and 2 only (binary 00011), giving 3.',
      alternatives: 'Testing each bit separately with bool_and((permissions & 4) <> 0) per right works but needs one column per right.',
      tradeoff: 'bit_and answers for all rights at once but returns a packed number the reader has to decode.',
      when: 'Finding flags shared by every row: common feature toggles, rights or capabilities.',
    },
    {
      line: 2,
      what: 'Combines every account’s mask with bitwise OR and names the result any_perms.',
      why: 'A bit is set in an OR as soon as one value has it, which is “a right at least one account holds”.',
      how: 'In the sample 11 | 7 | 3 | 19 sets bits 1, 2, 4, 8 and 16, giving 31.',
      alternatives: 'sum(permissions) is tempting but adds overlapping bits twice, so it is wrong whenever two masks share a bit.',
      tradeoff: 'bit_or never double counts; it costs nothing extra over sum in a single pass.',
      when: 'Finding the union of flags across rows, such as every right granted anywhere.',
    },
    {
      line: 3,
      what: 'Reads every staff account from user_permissions and ends the statement.',
      why: 'The answer is a summary of the whole table, so there is no filter and no grouping.',
      how: 'Four rows in the sample collapse into the single summary row.',
      alternatives: 'Adding GROUP BY would split the summary per group and lose the one-row guarantee on an empty table.',
      tradeoff: 'Without GROUP BY the query always answers with one row, even when the table is empty.',
      when: 'Whole-table statistics where exactly one answer row is expected.',
    },
  ],
  alternatives: [
    {
      name: 'Aggregate distinct masks only',
      sql: `select bit_and(distinct permissions) as common_perms,
       bit_or(distinct permissions) as any_perms
from user_permissions;`,
      verdict: 'equivalent',
      explanation: 'AND and OR ignore repeats (x & x = x and x | x = x), so dropping duplicate masks first cannot change either answer.',
      readability: 'The DISTINCT adds noise without meaning anything here.',
      performance: 'DISTINCT makes PostgreSQL sort or hash the values first, so it is slightly slower.',
      prefer: 'The reference; the DISTINCT version is only useful to show that the operations are idempotent.',
    },
    {
      name: 'Adding masks instead of OR-ing them',
      sql: `select bit_and(permissions) as common_perms,
       sum(permissions) as any_perms
from user_permissions;`,
      verdict: 'differs',
      differsOn: ['sample', 'no-shared-bit'],
      explanation: 'Addition counts a shared bit once per account and carries into higher bits, so the total stops being a mask at all.',
      readability: 'Looks reasonable, which is why it is a common mistake.',
      performance: 'Same single pass.',
      prefer: 'The reference: only OR combines masks correctly.',
    },
  ],
  debugging: [
    {
      name: 'Boolean aggregate on an integer',
      sql: `select bool_and(permissions) as common_perms,
       bool_or(permissions) as any_perms
from user_permissions;`,
      errorPattern: 'function bool_and\\(integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`bool_and(permissions)`.',
      why: 'bool_and and bool_or combine true/false values; for integers the bitwise versions are bit_and and bit_or.',
      diagnose: 'An error saying bool_and(integer) does not exist.',
      fix: 'Use bit_and and bit_or, which work on integer and bit types.',
      prevent: 'Pick the aggregate by the column type: bool_* for boolean, bit_* for integer masks.',
    },
    {
      name: 'Showing user_id next to the summary',
      sql: `select user_id, bit_and(permissions) as common_perms,
       bit_or(permissions) as any_perms
from user_permissions;`,
      errorPattern: 'column "user_permissions.user_id" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`user_id` in the SELECT list beside the aggregates.',
      why: 'The summary collapses all accounts into one row, so there is no single user_id to show.',
      diagnose: 'A “must appear in the GROUP BY clause” error naming user_id.',
      fix: 'Remove user_id; the question asks only for the two combined masks.',
      prevent: 'In an aggregate with no GROUP BY, every selected column must be inside an aggregate.',
    },
    {
      name: 'Using max for “any right”',
      sql: `select bit_and(permissions) as common_perms,
       max(permissions) as any_perms
from user_permissions;`,
      errorPattern: null,
      differsOn: ['sample', 'no-shared-bit'],
      what: 'No error; any_perms is the largest mask instead of the union of all masks.',
      where: '`max(permissions)`.',
      why: 'The largest number is not the combination of rights: 19 lacks bits 4 and 8 that other accounts hold.',
      diagnose: 'Decode any_perms in binary and check it against a right you know someone holds.',
      fix: 'Use bit_or(permissions).',
      prevent: 'Treat a mask as a set of bits, not as a quantity to compare.',
    },
  ],
  experiments: [
    {
      name: 'Add an account with no rights',
      hypothesis: 'An account with mask 0 wipes out every shared bit, so common_perms drops to 0 while any_perms stays 31.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into user_permissions (user_id, permissions) values (305, 0)'],
      why: 'Anything AND 0 is 0; anything OR 0 is unchanged.',
      conclusion: 'One empty mask is enough to make the AND empty, which is why a fresh account with no rights matters.',
      changesResult: true,
    },
    {
      name: 'Add an account that copies an existing mask',
      hypothesis: 'A second account with mask 7 changes neither answer, because AND and OR ignore repeats.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into user_permissions (user_id, permissions) values (306, 7)'],
      why: '7 & 7 = 7 and 7 | 7 = 7, so a repeated mask adds no new information.',
      conclusion: 'Bitwise aggregates depend on which masks exist, not on how many accounts hold each one.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A clinic’s records system stores each staff account’s rights as a bit mask. The security officer wants to know which rights every account holds and which rights are held by at least one account.',
    statement: 'Return one row with common_perms, the bitwise AND of all permission masks, and any_perms, the bitwise OR of all permission masks.',
    objective: 'Use bit_and and bit_or as aggregates and see why an aggregate without GROUP BY always returns one row.',
    assumptions: ['permissions is never NULL.', 'Each account appears once.', 'With no accounts the single row holds NULL in both columns, which is what PostgreSQL returns.'],
    intuition: 'Write each mask in binary and stack them: a column of bits that is all 1s survives the AND, and a column with at least one 1 survives the OR.',
    construction: ['Read user_permissions.', 'Combine every mask with bit_and for the shared rights.', 'Combine every mask with bit_or for the union of rights.', 'Leave out GROUP BY so the answer is a single row.'],
    processing: 'FROM user_permissions → one implicit group of all rows → bit_and and bit_or over that group → SELECT the two results.',
    complexity: 'One pass over the table, O(n), with constant memory for the two running masks.',
    mistakes: ['Adding masks with sum, which double counts shared bits.', 'Using bool_and or bool_or, which only accept booleans.', 'Using max for the union of rights.'],
    hints: ['Write 11, 7, 3 and 19 in binary and stack them.', 'Which bits are 1 in every row? Which are 1 in at least one?', 'Which aggregate functions does PostgreSQL offer for bits?'],
    edgeCases: ['An account with mask 0 makes common_perms 0.', 'A single account: both answers equal its mask.', 'No accounts: one row of NULLs.'],
    postgresNotes: ['MySQL’s BIT_AND and BIT_OR exist in PostgreSQL as bit_and and bit_or.', 'MySQL returns 18446744073709551615 for BIT_AND over no rows and 0 for BIT_OR; PostgreSQL returns NULL for both.'],
    practice: 'Also return how many accounts hold the prescribe right (bit 4), using permissions & 4.',
  },
};
