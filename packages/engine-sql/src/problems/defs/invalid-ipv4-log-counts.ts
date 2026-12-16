import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select ip, count(*) as invalid_count
from logs
where array_length(string_to_array(ip, '.'), 1) <> 4
   or ip ~ '(^|\\.)0[0-9]'
   or ip ~ '(^|\\.)(25[6-9]|2[6-9][0-9]|[3-9][0-9]{2}|[0-9]{4,})(\\.|$)'
group by ip
order by invalid_count desc, ip desc;`;

export const invalidIpv4LogCounts: SqlProblemDef = {
  id: 'invalid-ipv4-log-counts',
  title: 'Count the log rows with an invalid IPv4 address',
  catalogueIds: ['lc3451'],
  interpreted: false,
  area: 6,
  concepts: ['regular expressions with ~', 'splitting a string with string_to_array', 'a lone 0 is not a leading zero', 'GROUP BY the text itself', 'ordering by a count, then by text'],
  tables: [
    {
      name: 'logs',
      meaning: 'Requests that reached a web gateway, each with the client address written as text and the HTTP status returned.',
      columns: [
        { name: 'log_id', type: 'integer', primaryKey: true, meaning: 'Number of the log line.' },
        { name: 'ip', type: 'text', meaning: 'Client address as the gateway recorded it; digits and dots only, sometimes malformed.' },
        { name: 'status_code', type: 'integer', meaning: 'HTTP status the gateway sent back, such as 200 or 403.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: '300.12.7.1 has an octet above 255 and appears three times; 172.16.05.9 has a leading zero twice; 88.21.4 has three parts and 45.9.120.33.8 has five. The two valid addresses are left out.',
      rows: {
        logs: [
          [1, '192.168.4.20', 200],
          [2, '300.12.7.1', 403],
          [3, '10.0.0.7', 200],
          [4, '172.16.05.9', 500],
          [5, '300.12.7.1', 404],
          [6, '88.21.4', 400],
          [7, '172.16.05.9', 403],
          [8, '300.12.7.1', 500],
          [9, '45.9.120.33.8', 400],
        ],
      },
    },
    {
      id: 'boundaries',
      name: 'Zeros and the 255 edge',
      why: '0.0.0.0 and 255.255.255.255 are valid because a lone 0 is not a leading zero and 255 is allowed; 256, 700 and 0255 are not. Three addresses tie on one row and are ordered by text, descending.',
      rows: {
        logs: [
          [21, '0.0.0.0', 200],
          [22, '255.255.255.255', 200],
          [23, '256.0.0.1', 403],
          [24, '1.2.3.255', 200],
          [25, '9.8.7.0255', 400],
          [26, '100.200.250.01', 400],
          [27, '7.70.700.7', 404],
          [28, '256.0.0.1', 500],
        ],
      },
    },
    {
      id: 'all-valid',
      name: 'Every address is valid',
      why: 'All four parts are present, every octet is at most 255 and no part starts with a zero, so nothing is counted and the answer is empty.',
      rows: {
        logs: [
          [41, '8.8.8.8', 200],
          [42, '203.0.113.9', 301],
          [43, '127.0.0.1', 200],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['ip', 'invalid_count'],
      rows: [['300.12.7.1', 3], ['172.16.05.9', 2], ['88.21.4', 1], ['45.9.120.33.8', 1]],
    },
    boundaries: {
      columns: ['ip', 'invalid_count'],
      rows: [['256.0.0.1', 2], ['9.8.7.0255', 1], ['7.70.700.7', 1], ['100.200.250.01', 1]],
    },
    'all-valid': {
      columns: ['ip', 'invalid_count'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each invalid address and how many log rows carry it.',
      why: 'The report counts invalid rows per address, so the address is the group and count(*) the measure.',
      how: 'In the sample 300.12.7.1 survives the filter three times, so its count is 3.',
      alternatives: 'count(log_id) gives the same number because log_id is the key and never NULL.',
      tradeoff: 'count(*) says plainly that rows are being counted, not values of a column.',
      when: 'Any frequency report over rows that passed a filter.',
    },
    {
      line: 2,
      what: 'Reads every row of the gateway log table.',
      why: 'All the information needed, the address text, lives in this single table.',
      how: 'The sample has nine log rows, two of them with valid addresses.',
      alternatives: 'No join is needed; a lookup table of valid addresses would not help.',
      tradeoff: 'One table scan is the cheapest possible plan for this question.',
      when: 'Validation reports that look at one column of one table.',
    },
    {
      line: 3,
      what: 'Keeps rows whose address does not split into exactly four parts.',
      why: 'An IPv4 address has exactly four dot-separated octets; three or five is malformed.',
      how: "string_to_array('88.21.4', '.') has 3 elements and '45.9.120.33.8' has 5, so both rows are kept.",
      alternatives: "Counting dots with length(ip) - length(replace(ip, '.', '')) <> 3 is the same test.",
      tradeoff: 'The array length reads as the rule itself; the dot count avoids building an array.',
      when: 'Checking how many fields a delimited string has.',
    },
    {
      line: 4,
      what: 'Also keeps rows where some part starts with 0 and has another digit after it.',
      why: 'A leading zero is forbidden, but a part that is just 0 is legal, so the zero must be followed by a digit.',
      how: "In '172.16.05.9' the text '.05' matches; in '10.0.0.7' every 0 is followed by a dot, so it does not match.",
      alternatives: "ip ~ '(^|\\.)0' would also flag the lone zeros of 10.0.0.7, which is the debugging trap below.",
      tradeoff: 'A regular expression is compact, but each character in it carries meaning and is easy to misread.',
      when: 'Format rules that depend on the position of a character inside a field.',
    },
    {
      line: 5,
      what: 'Also keeps rows where some whole part is a number above 255.',
      why: 'An octet ranges from 0 to 255, so any part of 256 or more makes the address invalid.',
      how: "'300.12.7.1' matches [3-9][0-9]{2} followed by a dot; 255 matches none of the branches, so 255.255.255.255 stays valid.",
      alternatives: 'Casting each split_part to numeric and comparing with 255, guarded by a CASE, is the alternative shown below.',
      tradeoff: 'The pattern never fails on odd text; the cast reads more naturally but can raise an error on an empty part.',
      when: 'Range checks on numbers embedded in text when a safe cast is awkward.',
    },
    {
      line: 6,
      what: 'Makes one group per distinct address string.',
      why: 'The count is reported per address, so identical strings must fall into one group.',
      how: 'The three 300.12.7.1 rows form one group and the two 172.16.05.9 rows another.',
      alternatives: 'Grouping by an expression of ip would merge different spellings, which the question does not ask for.',
      tradeoff: 'Grouping by the raw text keeps every distinct spelling visible.',
      when: 'Counting occurrences of a value after filtering.',
    },
    {
      line: 7,
      what: 'Lists the most frequent invalid address first, ties broken by address text descending.',
      why: 'The question fixes this order, and the second key makes ties deterministic.',
      how: "88.21.4 and 45.9.120.33.8 both have 1; '8' sorts after '4', so 88.21.4 comes first.",
      alternatives: 'Ordering by count(*) desc instead of the alias gives the same result.',
      tradeoff: 'Text ordering compares character by character, not number by number, which is what the question asks.',
      when: 'Ranking lists that need a stable tie-breaker.',
    },
  ],
  alternatives: [
    {
      name: 'Shape check, then numeric casts in a CASE',
      sql: `select ip, count(*) as invalid_count
from logs
where case
        when ip !~ '^[0-9]+(\\.[0-9]+){3}$' then true
        when ip ~ '(^|\\.)0[0-9]' then true
        else greatest(split_part(ip, '.', 1)::numeric, split_part(ip, '.', 2)::numeric,
                      split_part(ip, '.', 3)::numeric, split_part(ip, '.', 4)::numeric) > 255
      end
group by ip
order by invalid_count desc, ip desc;`,
      verdict: 'equivalent',
      explanation: 'The CASE only casts the four parts once the shape is known to be four runs of digits, so the casts can never fail.',
      readability: 'The range rule reads as a plain comparison with 255.',
      performance: 'A little more work per row, still one scan.',
      prefer: 'This when the rule may change (another limit), the reference when a single pattern is acceptable.',
    },
    {
      name: 'Forgetting the leading-zero rule',
      sql: `select ip, count(*) as invalid_count
from logs
where array_length(string_to_array(ip, '.'), 1) <> 4
   or ip ~ '(^|\\.)(25[6-9]|2[6-9][0-9]|[3-9][0-9]{2}|[0-9]{4,})(\\.|$)'
group by ip
order by invalid_count desc, ip desc;`,
      verdict: 'differs',
      differsOn: ['sample', 'boundaries'],
      explanation: 'Addresses such as 172.16.05.9 and 100.200.250.01 pass every remaining test and disappear from the report.',
      readability: 'Shorter, but silently incomplete.',
      performance: 'One regular expression fewer per row.',
      prefer: 'The reference: all three rules are part of the definition.',
    },
  ],
  debugging: [
    {
      name: 'Treating every zero as a leading zero',
      sql: `select ip, count(*) as invalid_count
from logs
where array_length(string_to_array(ip, '.'), 1) <> 4
   or ip ~ '(^|\\.)0'
   or ip ~ '(^|\\.)(25[6-9]|2[6-9][0-9]|[3-9][0-9]{2}|[0-9]{4,})(\\.|$)'
group by ip
order by invalid_count desc, ip desc;`,
      errorPattern: null,
      differsOn: ['sample', 'boundaries', 'all-valid'],
      what: 'No error, but valid addresses such as 10.0.0.7 and 0.0.0.0 are reported as invalid.',
      where: "The pattern '(^|\\.)0' on the leading-zero line.",
      why: 'A part that is exactly 0 also starts with 0; the rule is only about a zero followed by more digits.',
      diagnose: 'Look for flagged addresses whose zeros all stand alone between dots.',
      fix: "Require a digit after the zero: '(^|\\.)0[0-9]'.",
      prevent: 'Test a format rule on its boundary values, here a lone 0, before trusting it.',
    },
    {
      name: 'SUBSTRING_INDEX from MySQL',
      sql: `select ip, count(*) as invalid_count
from logs
where substring_index(ip, '.', 1) > 255
group by ip;`,
      errorPattern: 'function substring_index\\(.*\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The call substring_index(ip, \'.\', 1).',
      why: 'SUBSTRING_INDEX is a MySQL function; PostgreSQL has split_part and string_to_array instead.',
      diagnose: 'A "function substring_index(text, unknown, integer) does not exist" error.',
      fix: "Use split_part(ip, '.', 1), cast to numeric only after checking the shape.",
      prevent: 'When porting string code from MySQL, look up the PostgreSQL name of each string function.',
    },
  ],
  experiments: [
    {
      name: 'A valid address arrives',
      hypothesis: 'Adding a request from a well-formed address changes nothing, because only invalid rows are counted.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into logs (log_id, ip, status_code) values (10, '64.233.160.0', 200)"],
      changesResult: false,
      why: '64.233.160.0 has four parts, no part above 255 and its final 0 stands alone, so the WHERE drops it.',
      conclusion: 'The filter runs before grouping; rows it drops never reach a count.',
    },
    {
      name: 'A second request from 88.21.4',
      hypothesis: 'A repeat of the three-part address raises its count to 2 and moves it above 45.9.120.33.8, tied with 172.16.05.9.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into logs (log_id, ip, status_code) values (10, '88.21.4', 404)"],
      changesResult: true,
      why: 'The tie at 2 is broken by text descending, and 88.21.4 sorts after 172.16.05.9 because 8 is greater than 1.',
      conclusion: 'The second sort key only matters when counts tie, and then it decides the order.',
    },
  ],
  teaching: {
    scenario: 'A web gateway records the client address of every request as free text. Security wants to know which recorded addresses are not valid IPv4 and how often each one appears.',
    statement: 'Return ip and invalid_count for every address that is invalid: it does not have exactly four dot-separated parts, or a part is above 255, or a part has a leading zero. invalid_count is the number of log rows with that address. Order by invalid_count descending, then ip descending.',
    objective: 'Express three format rules as WHERE conditions on a text column and count the rows that break any of them.',
    assumptions: ['The ip text contains only digits and dots.', 'No part is empty (no two dots side by side).', 'A part that is exactly 0 is valid; only a zero followed by more digits is a leading zero.'],
    intuition: 'An address is bad if any one rule fails, so the three rules are joined with OR; whatever survives is grouped by its exact text and counted.',
    construction: ['Split on dots and require exactly four parts.', 'Flag a zero that starts a part and is followed by another digit.', 'Flag a part whose value is 256 or more.', 'Join the three tests with OR, group by ip, count, and sort.'],
    processing: 'FROM logs → WHERE (wrong part count OR leading zero OR part above 255) → GROUP BY ip → count(*) → SELECT → ORDER BY count desc, ip desc.',
    complexity: 'One scan with a few string operations per row, then a hash or sort aggregate over the invalid rows: about O(n).',
    mistakes: ['Treating a lone 0 as a leading zero.', 'Casting a part to integer before knowing the address has four numeric parts.', 'Using MySQL string functions such as SUBSTRING_INDEX.'],
    hints: ['What does string_to_array do with an address that has only three dots?', 'Which characters must follow a zero for it to be a leading zero?', 'How would you match a three-digit number above 255 without casting?'],
    edgeCases: ['0.0.0.0 is valid.', '255 is the largest allowed part.', 'A part with four or more digits is always invalid.', 'Ties in the count are ordered by the address text, descending.', 'All addresses valid: empty result.'],
    postgresNotes: ["MySQL's SUBSTRING_INDEX and LEFT tricks become split_part, string_to_array or substring in PostgreSQL.", 'MySQL REGEXP / RLIKE becomes the ~ operator (or ~* to ignore case).', 'In a PostgreSQL string literal a backslash is literal, so a regex dot is written \\. directly.'],
    practice: 'Also report the most common status code returned to each invalid address.',
  },
};
