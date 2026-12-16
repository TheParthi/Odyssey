import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select product_id, product_name, description
from products
where description ~ 'SN[0-9]{4}-[0-9]{4}'
order by product_id;`;

export const serialNumberProducts: SqlProblemDef = {
  id: 'serial-number-products',
  title: 'Products whose description carries a valid serial number',
  catalogueIds: ['lc3465'],
  interpreted: false,
  area: 6,
  concepts: ['regular expressions with ~', 'case-sensitive matching', 'digit classes instead of the _ wildcard', 'a match anywhere in the text'],
  tables: [
    {
      name: 'products',
      meaning: 'Items in an electronics shop’s catalogue, with the free text the warehouse typed in for each.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Catalogue number of the product.' },
        { name: 'product_name', type: 'text', meaning: 'Short name shown on the shelf label.' },
        { name: 'description', type: 'text', meaning: 'Free-text notes from the warehouse, which may mention a serial number anywhere.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Products 1, 3 and 6 carry SN, four digits, a hyphen and four digits at the middle, start and end of the text. Product 4 writes sn in lower case and product 5 has only three digits before the hyphen.',
      rows: {
        products: [
          [1, 'Trail Lantern', 'Rechargeable lantern, unit SN4821-0937, 400 lumens'],
          [2, 'Desk Fan', 'Quiet 3-speed fan, no serial on the box'],
          [3, 'Smart Plug', 'SN7710-2245 printed under the lid'],
          [4, 'Steel Kettle', 'Kettle with sn5502-1189 etched on the base'],
          [5, 'Webcam', 'Sticker reads SN903-44128'],
          [6, 'Router', 'Dual band, ships with SN3390-7016'],
        ],
      },
    },
    {
      id: 'letter-case',
      name: 'Near misses and letter case',
      why: 'Sn with a lower-case n, a space after SN and letters in place of digits are all rejected; a description that is only the serial, and one where a bad serial precedes a good one, are kept.',
      rows: {
        products: [
          [11, 'Headset', 'Model Sn1234-5678 in the box'],
          [12, 'Monitor', 'Panel label SN 2045-6633'],
          [13, 'Charger', 'SN6001-1200'],
          [14, 'USB Cable', 'Two codes: SN11112222 and SN4400-9123'],
          [15, 'Mouse', 'Label SNAB12-3456 on the underside'],
        ],
      },
    },
    {
      id: 'no-serials',
      name: 'No valid serial anywhere',
      why: 'Every description either lacks a serial or writes it wrongly (lower case, S/N, a slash in place of the hyphen), so the answer is empty.',
      rows: {
        products: [
          [21, 'Power Bank', 'serial sn8800-1234 on the side'],
          [22, 'Speaker', 'S/N 4410-2210'],
          [23, 'Tripod', 'Code SN5521/7781 on the leg'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_id', 'product_name', 'description'],
      rows: [[1, 'Trail Lantern', 'Rechargeable lantern, unit SN4821-0937, 400 lumens'], [3, 'Smart Plug', 'SN7710-2245 printed under the lid'], [6, 'Router', 'Dual band, ships with SN3390-7016']],
    },
    'letter-case': {
      columns: ['product_id', 'product_name', 'description'],
      rows: [[13, 'Charger', 'SN6001-1200'], [14, 'USB Cable', 'Two codes: SN11112222 and SN4400-9123']],
    },
    'no-serials': {
      columns: ['product_id', 'product_name', 'description'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the product number, name and the full description.',
      why: 'The question asks for the whole product row so the matched serial can be read in context.',
      how: 'For product 1 that is Trail Lantern and its description containing SN4821-0937.',
      alternatives: 'select * returns the same three columns here, but naming them protects against future columns.',
      tradeoff: 'Listing the columns is a little longer and far more stable.',
      when: 'Any filter that returns whole records of a small table.',
    },
    {
      line: 2,
      what: 'Reads every product in the catalogue table.',
      why: 'The serial lives in the description, so each row has to be tested on its own.',
      how: 'The sample catalogue has six products to test.',
      alternatives: 'No join is needed because everything is in one table.',
      tradeoff: 'A full scan is unavoidable for a pattern that can appear anywhere in the text.',
      when: 'Searching free text for a structured fragment.',
    },
    {
      line: 3,
      what: 'Keeps rows whose description contains SN, four digits, a hyphen and four digits.',
      why: 'The ~ operator matches a regular expression anywhere in the text and is case-sensitive, exactly as the rule requires.',
      how: "'unit SN4821-0937, 400 lumens' matches in the middle; 'sn5502-1189' fails on the lower-case letters and 'SN903-44128' fails because only three digits come before the hyphen.",
      alternatives: "description similar to '%SN[0-9]{4}-[0-9]{4}%' is the SQL-standard spelling of the same test.",
      tradeoff: 'A regular expression is precise about digits; LIKE with _ would also accept letters.',
      when: 'Finding codes with a fixed shape inside longer text.',
    },
    {
      line: 4,
      what: 'Lists the products by their catalogue number and ends the statement.',
      why: 'The question asks for the result in product_id order, so the order is part of the answer.',
      how: 'The sample result is 1, 3 and 6 in that order.',
      alternatives: 'Ordering by product_name would be friendlier for people but is not what is asked.',
      tradeoff: 'The key order is unique, so the result is fully deterministic.',
      when: 'Any report whose order is fixed by the question.',
    },
  ],
  alternatives: [
    {
      name: 'SIMILAR TO',
      sql: `select product_id, product_name, description
from products
where description similar to '%SN[0-9]{4}-[0-9]{4}%'
order by product_id;`,
      verdict: 'equivalent',
      explanation: 'SIMILAR TO matches the whole string, so the pattern is wrapped in % to allow text on both sides; its [0-9]{4} means the same as in a regular expression.',
      readability: 'Looks like LIKE, which some readers find friendlier.',
      performance: 'PostgreSQL turns SIMILAR TO into a regular expression internally, so the cost is the same.',
      prefer: 'The ~ form: it is the more common and better-documented spelling in PostgreSQL.',
    },
    {
      name: 'LIKE with single-character wildcards',
      sql: `select product_id, product_name, description
from products
where description like '%SN____-____%'
order by product_id;`,
      verdict: 'differs',
      differsOn: ['letter-case'],
      explanation: 'Each _ matches any character, so SNAB12-3456 is accepted even though it contains letters.',
      readability: 'Easy to read but states a weaker rule.',
      performance: 'LIKE is slightly cheaper than a regular expression.',
      prefer: 'The reference: only digits are allowed after SN.',
    },
  ],
  debugging: [
    {
      name: 'Case-insensitive match',
      sql: `select product_id, product_name, description
from products
where description ~* 'SN[0-9]{4}-[0-9]{4}'
order by product_id;`,
      errorPattern: null,
      differsOn: ['sample', 'letter-case', 'no-serials'],
      what: 'No error, but sn5502-1189, Sn1234-5678 and sn8800-1234 are accepted.',
      where: 'The ~* operator on the WHERE line.',
      why: '~* ignores letter case, and the rule says the SN must be upper case.',
      diagnose: 'Look for matched rows whose serial is written with a lower-case s or n.',
      fix: 'Use ~, which is case-sensitive.',
      prevent: 'Decide whether letter case matters before choosing between ~ and ~*.',
    },
    {
      name: 'REGEXP from MySQL',
      sql: `select product_id, product_name, description
from products
where description regexp 'SN[0-9]{4}-[0-9]{4}'
order by product_id;`,
      errorPattern: 'syntax error at or near',
      what: 'PostgreSQL refuses to parse the statement.',
      where: 'The word regexp in the WHERE clause.',
      why: 'REGEXP and RLIKE are MySQL operators; PostgreSQL spells a regular-expression match ~.',
      diagnose: 'A syntax error pointing at the word right after description.',
      fix: "Write description ~ 'SN[0-9]{4}-[0-9]{4}'.",
      prevent: 'Translate MySQL operators (REGEXP, RLIKE) to ~ or ~* when moving queries to PostgreSQL.',
    },
  ],
  experiments: [
    {
      name: 'The kettle’s serial is retyped in upper case',
      hypothesis: 'Fixing the letter case of product 4’s serial adds it to the result.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update products set description = 'Kettle with SN5502-1189 etched on the base' where product_id = 4"],
      changesResult: true,
      why: 'Only the letters were wrong; with SN in upper case the pattern matches.',
      conclusion: 'The match is case-sensitive, so the same serial in different case is a different string.',
    },
    {
      name: '\\d instead of [0-9]',
      hypothesis: 'Writing the digit class as \\d returns the same rows, because both mean one digit.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select product_id, product_name, description
from products
where description ~ 'SN\\d{4}-\\d{4}'
order by product_id;`,
      changesResult: false,
      why: 'In PostgreSQL regular expressions \\d is shorthand for [[:digit:]], which matches the same characters as [0-9] here.',
      conclusion: 'Shorthand classes change only how the pattern is written, not what it matches.',
    },
  ],
  teaching: {
    scenario: 'An electronics shop’s warehouse types free notes for each product. Support needs the products whose notes include a proper serial number so warranty claims can be checked.',
    statement: 'Return product_id, product_name and description for every product whose description contains, anywhere, the upper-case letters SN followed by four digits, a hyphen and four more digits. The match is case-sensitive. Order by product_id.',
    objective: 'Use a case-sensitive regular expression to find a fixed-shape code inside free text.',
    assumptions: ['The serial may appear at the start, middle or end of the description.', 'Only upper-case SN counts.', 'Text around the serial does not matter.'],
    intuition: 'Describe the serial as a pattern (SN, four digits, hyphen, four digits) and ask PostgreSQL whether the description contains it.',
    construction: ['Read the products table.', 'Write the serial as SN[0-9]{4}-[0-9]{4}.', 'Test the description with the case-sensitive ~ operator.', 'Order the matches by product_id.'],
    processing: 'FROM products → WHERE description ~ pattern → SELECT the three columns → ORDER BY product_id.',
    complexity: 'One scan with a regular-expression test per row: O(n × length of the description).',
    mistakes: ['Using ~* or ILIKE, which also accept sn.', 'Using LIKE with _, which accepts letters in place of digits.', 'Writing MySQL REGEXP.'],
    hints: ['Which PostgreSQL operator matches a regular expression with case?', 'How do you say exactly four digits in a pattern?', 'Does the serial have to be at the start of the text?'],
    edgeCases: ['Lower-case sn: not matched.', 'A space between SN and the digits: not matched.', 'Three digits before the hyphen: not matched.', 'A description that is only the serial: matched.', 'No valid serial anywhere: empty result.'],
    postgresNotes: ['MySQL REGEXP / RLIKE becomes ~ in PostgreSQL, and ~* when case should be ignored.', 'MySQL REGEXP is usually case-insensitive under its default collation; PostgreSQL ~ is case-sensitive.', 'PostgreSQL LIKE is case-sensitive too; ILIKE is the case-insensitive form.'],
    practice: 'Also return the serial itself as a separate column, using substring with the same pattern.',
  },
};
