import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.name as country
from person p
join calls k on p.id in (k.caller_id, k.callee_id)
join country c on c.country_code = left(p.phone_number, 3)
group by c.country_code, c.name
having avg(k.duration) > (select avg(duration) from calls);`;

export const countriesAboveGlobalCallAverage: SqlProblemDef = {
  id: 'countries-above-global-call-average',
  title: 'Countries whose calls run longer than the global average',
  catalogueIds: ['lc1501', 'tuf86'],
  interpreted: false,
  area: 12,
  concepts: [
    'a join condition with IN to match either end of a call',
    'joining on part of a string (the country code in a phone number)',
    'HAVING compared with a scalar subquery',
    'a call between two people of one country counts twice for it',
  ],
  tables: [
    {
      name: 'country',
      meaning: 'Countries a telecom start-up might expand into, with their dialling codes.',
      columns: [
        { name: 'name', type: 'text', meaning: 'The country’s name.' },
        { name: 'country_code', type: 'text', primaryKey: true, meaning: 'The country’s three-digit dialling code, e.g. 091.' },
      ],
    },
    {
      name: 'person',
      meaning: 'Subscribers of the start-up’s calling app.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Subscriber number.' },
        { name: 'name', type: 'text', meaning: 'The subscriber’s name.' },
        { name: 'phone_number', type: 'text', meaning: "Phone number written 'xxx-yyyyyyy'; the first three digits are the country code." },
      ],
    },
    {
      name: 'calls',
      meaning: 'Calls made through the app. The same caller, callee and duration may appear more than once.',
      columns: [
        { name: 'caller_id', type: 'integer', references: 'person.id', meaning: 'The subscriber who placed the call.' },
        { name: 'callee_id', type: 'integer', references: 'person.id', meaning: 'The subscriber who answered; never the caller.' },
        { name: 'duration', type: 'integer', meaning: 'Length of the call in minutes.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Six calls average 220 / 6 ≈ 36.67 minutes. Japan’s calls (counted from both ends) average 55.6, India’s 26.8 and Brazil’s 14, so only Japan qualifies; Kenya has no subscribers and never appears. The 45-minute call is listed twice and both copies count.',
      rows: {
        country: [
          ['India', '091'],
          ['Japan', '081'],
          ['Brazil', '055'],
          ['Kenya', '254'],
        ],
        person: [
          [1, 'Aditi Rao', '091-4417230'],
          [2, 'Vikram Shah', '091-5520981'],
          [3, 'Yuki Sato', '081-3306612'],
          [4, 'Kenji Mori', '081-7781204'],
          [5, 'Lucas Prado', '055-6612093'],
        ],
        calls: [
          [1, 2, 12],
          [1, 3, 45],
          [1, 3, 45],
          [3, 4, 90],
          [4, 5, 8],
          [5, 1, 20],
        ],
      },
    },
    {
      id: 'tie-at-the-average',
      name: 'A country exactly at the average',
      why: 'The global average is 200 / 4 = 50. Peru’s calls average exactly 50 and must be left out, because only strictly longer counts; Norway averages 55 and is in. Counting callers only would make every country 50 and wrongly return nothing.',
      rows: {
        country: [
          ['Chile', '056'],
          ['Norway', '047'],
          ['Peru', '051'],
        ],
        person: [
          [10, 'Camila Rojas', '056-2210457'],
          [11, 'Mateo Vidal', '056-9083321'],
          [12, 'Ingrid Dahl', '047-4471190'],
          [13, 'Rosa Quispe', '051-7730268'],
        ],
        calls: [
          [10, 11, 40],
          [10, 12, 60],
          [12, 13, 50],
          [13, 10, 50],
        ],
      },
    },
    {
      id: 'nobody-above',
      name: 'Every call the same length',
      why: 'All calls last 25 minutes, so every country’s average equals the global average and no country is strictly above it.',
      rows: {
        country: [
          ['United Kingdom', '044'],
          ['France', '033'],
        ],
        person: [
          [20, 'Oliver Hart', '044-6120074'],
          [21, 'Chloe Martin', '033-5512608'],
        ],
        calls: [
          [20, 21, 25],
          [21, 20, 25],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['country'],
      rows: [['Japan']],
    },
    'tie-at-the-average': {
      columns: ['country'],
      rows: [['Norway']],
    },
    'nobody-above': {
      columns: ['country'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the name of each qualifying country, in a column called country.',
      why: 'The answer is a list of countries that are worth investing in.',
      how: 'In the sample only Japan survives the HAVING test, so the answer is one row: Japan.',
      alternatives: 'Returning country_code as well would identify the country without relying on unique names.',
      tradeoff: 'Only the name is asked for, so the code stays in GROUP BY and out of the output.',
      when: 'Reports that name the groups passing a threshold.',
    },
    {
      line: 2,
      what: 'Reads every subscriber, calling the table p.',
      why: 'A call belongs to a country through the people on it, so the people come first.',
      how: 'The sample has five subscribers in three countries.',
      alternatives: 'Starting from calls and joining person twice (caller and callee) is the other common shape.',
      tradeoff: 'One person join with IN is shorter than two joins whose rows must then be combined.',
      when: 'When each event must be credited to every participant.',
    },
    {
      line: 3,
      what: 'Attaches every call the subscriber took part in, as caller or as callee.',
      why: 'A call counts for the caller’s country and for the callee’s country.',
      how: 'Aditi (1) matches calls (1,2,12), both (1,3,45) copies and (5,1,20); each call matches two people, so six calls make twelve rows.',
      alternatives: 'on k.caller_id = p.id or k.callee_id = p.id says the same thing.',
      tradeoff: 'IN with a list reads clearly; neither form can use a simple index on one column as easily as an equality.',
      when: 'Matching a row against any one of several columns.',
    },
    {
      line: 4,
      what: 'Finds each subscriber’s country from the first three characters of the phone number.',
      why: 'The phone number is the only link between a person and a country.',
      how: "left('081-3306612', 3) is '081', which matches Japan.",
      alternatives: "split_part(p.phone_number, '-', 1) or substring(p.phone_number from 1 for 3) give the same code.",
      tradeoff: 'left() depends on the fixed format; split_part survives a code of a different length.',
      when: 'Joining on a value buried inside a text column.',
    },
    {
      line: 5,
      what: 'Makes one group per country, keyed by its code and name.',
      why: 'The average call length is compared country by country.',
      how: 'Japan’s group holds five rows: 45, 45 (Yuki on both copies), 90 twice (Yuki and Kenji) and 8.',
      alternatives: 'Grouping by country_code alone is valid PostgreSQL because it is the key.',
      tradeoff: 'Listing name too is what the trace can draw and makes the selected column plainly grouped.',
      when: 'Grouping by a key while showing a descriptive column.',
    },
    {
      line: 6,
      what: 'Keeps a country only if its average call is strictly longer than the average over all calls.',
      why: 'Safe countries are those where people talk longer than the world-wide average.',
      how: 'Japan: (45 + 45 + 90 + 90 + 8) / 5 = 55.6, above 220 / 6 ≈ 36.67; India’s 26.8 is not.',
      alternatives: 'The global average could be computed in a CTE and cross joined, or written as a window over all rows.',
      tradeoff: 'A scalar subquery is the most direct way to compare a group with one global number.',
      when: 'Comparing each group with an overall figure.',
    },
  ],
  alternatives: [
    {
      name: 'split_part for the code',
      sql: `select c.name as country
from person p
join calls k on p.id in (k.caller_id, k.callee_id)
join country c on c.country_code = split_part(p.phone_number, '-', 1)
group by c.country_code, c.name
having avg(k.duration) > (select avg(duration) from calls);`,
      verdict: 'equivalent',
      explanation: 'split_part takes the text before the first dash, which is the same three-digit code here.',
      readability: 'Says “the part before the dash”, which matches the phone format’s description.',
      performance: 'The same.',
      prefer: 'This if codes could ever have a different length.',
    },
    {
      name: 'At or above the average',
      sql: `select c.name as country
from person p
join calls k on p.id in (k.caller_id, k.callee_id)
join country c on c.country_code = left(p.phone_number, 3)
group by c.country_code, c.name
having avg(k.duration) >= (select avg(duration) from calls);`,
      verdict: 'differs',
      differsOn: ['tie-at-the-average', 'nobody-above'],
      explanation: 'With >= a country exactly at the average (Peru at 50, or every country when all calls are equal) is wrongly included.',
      readability: 'One character away from the reference.',
      performance: 'The same.',
      prefer: 'The reference: the question says strictly above.',
    },
  ],
  debugging: [
    {
      name: 'Only the caller’s country',
      sql: `select c.name as country
from person p
join calls k on k.caller_id = p.id
join country c on c.country_code = left(p.phone_number, 3)
group by c.country_code, c.name
having avg(k.duration) > (select avg(duration) from calls);`,
      errorPattern: null,
      differsOn: ['tie-at-the-average'],
      what: 'No error, but each call counts only for the country that placed it.',
      where: '`on k.caller_id = p.id`.',
      why: 'A call belongs to both the caller’s and the callee’s country; Norway’s 60-minute incoming call is lost and Norway drops to 50.',
      diagnose: 'Count rows per country: each call should appear once for each of its two people.',
      fix: 'Join on p.id in (k.caller_id, k.callee_id).',
      prevent: 'Ask who an event belongs to before writing the join.',
    },
    {
      name: 'MySQL SUBSTRING_INDEX',
      sql: `select c.name as country
from person p
join calls k on p.id in (k.caller_id, k.callee_id)
join country c on c.country_code = substring_index(p.phone_number, '-', 1)
group by c.country_code, c.name
having avg(k.duration) > (select avg(duration) from calls);`,
      errorPattern: 'function substring_index\\(text, unknown, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`substring_index(p.phone_number, \'-\', 1)`.',
      why: 'SUBSTRING_INDEX is a MySQL function; PostgreSQL has split_part for the same job.',
      diagnose: 'A “function substring_index(…) does not exist” error.',
      fix: "Use split_part(p.phone_number, '-', 1) or left(p.phone_number, 3).",
      prevent: 'Translate MySQL string functions before running copied queries.',
    },
  ],
  experiments: [
    {
      name: 'One very long call from Brazil',
      hypothesis: 'A 200-minute call from Lucas to Aditi lifts Brazil above the new global average.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into calls (caller_id, callee_id, duration) values (5, 1, 200)'],
      changesResult: true,
      why: 'The global average rises to 420 / 7 = 60. Brazil becomes (8 + 20 + 200) / 3 = 76, while Japan (55.6) and India (334 / 6 ≈ 55.7) fall below 60.',
      conclusion: 'One call moves both sides of the comparison: the country’s own average and the global one.',
    },
    {
      name: 'Global average taken over the joined rows',
      hypothesis: 'Averaging over the person-call rows instead of the calls table does not change the threshold.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select c.name as country
from person p
join calls k on p.id in (k.caller_id, k.callee_id)
join country c on c.country_code = left(p.phone_number, 3)
group by c.country_code, c.name
having avg(k.duration) > (select avg(k2.duration)
                          from person p2
                          join calls k2 on p2.id in (k2.caller_id, k2.callee_id));`,
      changesResult: false,
      why: 'Every call appears exactly twice among the joined rows, once per person, so the average is the same 36.67.',
      conclusion: 'Doubling every value leaves an average unchanged; doubling only some of them would not.',
    },
  ],
  teaching: {
    scenario: 'A telecom start-up wants to know where to expand. It looks for countries where people talk longer than average, measured on calls made through its app.',
    statement: 'Return the name of every country whose average call duration is strictly greater than the average duration of all calls, in a column called country. A call counts for the caller’s country and for the callee’s country (twice for one country if both people live there). Any order is accepted.',
    objective: 'Credit each call to both participants with an IN join, find countries from phone prefixes, and compare a group average with a global one in HAVING.',
    assumptions: [
      'The global average is the plain average of duration over all rows of calls (duplicates included).',
      'A call between two people in one country contributes two rows to that country.',
      'Every phone number starts with a code present in country.',
    ],
    intuition: 'Write each call down once under each person on it, file each line under that person’s country, and compare each country’s average with the average call length overall.',
    construction: [
      'Join person to calls on p.id in (caller_id, callee_id).',
      'Join country on the first three characters of the phone number.',
      'Group by country.',
      'Keep groups whose avg(duration) is greater than (select avg(duration) from calls).',
    ],
    processing: 'FROM person → JOIN calls (either end) → JOIN country (prefix) → GROUP BY country → HAVING avg > global subquery → SELECT name.',
    complexity: 'Each call becomes two joined rows, then one grouping pass: about O(people + calls), plus one pass for the global average.',
    mistakes: [
      'Counting a call only for the caller.',
      'Using >= instead of strictly greater.',
      'Using MySQL’s SUBSTRING_INDEX.',
      'Removing duplicate calls, which the question keeps.',
    ],
    hints: [
      'How many times should one call be counted, and for whom?',
      'How do you get the country code out of 091-4417230?',
      'Where does a condition on an average go: WHERE or HAVING?',
    ],
    edgeCases: [
      'A country exactly at the average is left out.',
      'A call within one country counts twice for it.',
      'Duplicate call rows both count.',
      'A country with no subscribers never appears.',
      'All calls the same length: empty answer.',
    ],
    postgresNotes: [
      'MySQL SUBSTRING_INDEX / LEFT tricks become split_part / substring in PostgreSQL.',
      'PostgreSQL’s avg of integers is numeric, so 220 / 6 keeps its fraction; there is no integer-division trap here.',
    ],
    practice: 'Also return each qualifying country’s average call duration, rounded to two decimals.',
  },
};
