import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select patient_id, patient_name, conditions
from patients
where conditions like 'DIAB1%' or conditions like '% DIAB1%'
order by patient_id;`;

export const conditionCodes: SqlProblemDef = {
  id: 'condition-codes',
  title: 'Patients with a type-1 diabetes code',
  catalogueIds: ['lc1527'],
  interpreted: false,
  area: 7,
  concepts: ['LIKE with % wildcards', 'matching a whole word in a space-separated list', 'regular expressions with ~'],
  tables: [
    {
      name: 'patients',
      meaning: 'One row per patient of a clinic. conditions is a space-separated list of condition codes, possibly empty.',
      columns: [
        { name: 'patient_id', type: 'integer', primaryKey: true, meaning: 'Patient number.' },
        { name: 'patient_name', type: 'text', meaning: 'Name.' },
        { name: 'conditions', type: 'text', meaning: 'Condition codes separated by single spaces; type-1 diabetes codes start with DIAB1.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Bina’s list starts with a DIAB1 code and Chirag has one after a space: both qualify. Dhruv’s code is +DIAB100 and Esi’s is SADIAB100 — DIAB1 appears inside another code, not at the start of one, so they do not.',
      rows: {
        patients: [
          [1, 'Arun', 'YFEV COUGH'],
          [2, 'Bina', 'DIAB100 MYOP'],
          [3, 'Chirag', 'ACNE DIAB100'],
          [4, 'Dhruv', 'ACNE +DIAB100'],
          [5, 'Esi', 'SADIAB100'],
          [6, 'Femi', ''],
        ],
      },
    },
    {
      id: 'none',
      name: 'No type-1 codes',
      why: 'Type-2 codes (DIAB2…) and empty lists do not match, so the answer is empty.',
      rows: {
        patients: [
          [7, 'Gul', 'DIAB201'],
          [8, 'Hana', ''],
        ],
      },
    },
    {
      id: 'middle',
      name: 'Code in the middle',
      why: 'A DIAB1 code can sit between other codes; the space before it is what marks the start of a code.',
      rows: {
        patients: [
          [9, 'Ivo', 'COUGH DIAB1 MYOP'],
          [10, 'Jaya', 'DIAB1'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['patient_id', 'patient_name', 'conditions'],
      rows: [
        [2, 'Bina', 'DIAB100 MYOP'],
        [3, 'Chirag', 'ACNE DIAB100'],
      ],
    },
    none: { columns: ['patient_id', 'patient_name', 'conditions'], rows: [] },
    middle: {
      columns: ['patient_id', 'patient_name', 'conditions'],
      rows: [
        [9, 'Ivo', 'COUGH DIAB1 MYOP'],
        [10, 'Jaya', 'DIAB1'],
      ],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the patient’s id, name and full list of codes.',
      why: 'The clinic wants to see who matched and why.',
      how: 'One row per matching patient; the list is shown unchanged.',
      alternatives: 'Return only the ids if the list is used by another step.',
      tradeoff: 'Showing the codes lets a reader check the match by eye.',
      when: 'Search results that need to show what matched.',
    },
    {
      line: 2,
      what: 'Reads every patient record.',
      why: 'Any patient may have the code somewhere in their list.',
      how: 'Every row goes to the WHERE test.',
      alternatives: 'A separate patient_conditions table, one code per row, would make this an equality test.',
      tradeoff: 'A list in one text column is easy to store and hard to query correctly.',
      when: 'Searching text columns that hold several values.',
    },
    {
      line: 3,
      what: 'Keeps a patient if a code starting with DIAB1 begins the list, or follows a space.',
      why: 'A code starts either at the very beginning of the list or right after a separating space.',
      how: 'In LIKE, % matches any run of characters. `\'DIAB1%\'` matches a list that starts with the code; `\'% DIAB1%\'` matches a space followed by it anywhere later. +DIAB100 and SADIAB100 match neither.',
      alternatives: 'The regular expression `conditions ~ \'(^| )DIAB1\'` says “start or space, then DIAB1” in one test.',
      tradeoff: 'Two LIKE patterns are portable and readable; the regex is shorter but needs regex knowledge.',
      when: 'Matching the start of a word inside delimited text.',
    },
    {
      line: 4,
      what: 'Sorts by patient id and ends the statement.',
      why: 'A stable order; the question accepts any order.',
      how: 'Ascending patient_id, smallest first.',
      alternatives: 'Sort by name for a list staff will scan.',
      tradeoff: 'Id order is reproducible; name order is friendlier.',
      when: 'Any list read by a person.',
    },
  ],
  alternatives: [
    {
      name: 'Regular expression',
      sql: `select patient_id, patient_name, conditions
from patients
where conditions ~ '(^| )DIAB1'
order by patient_id;`,
      verdict: 'equivalent',
      explanation: '`(^| )` means the start of the text or a space; it must be followed by DIAB1.',
      readability: 'Compact once regular expressions are familiar.',
      performance: 'Similar on small tables; neither form can use a plain index.',
      prefer: 'Either; the LIKE form is more widely understood.',
    },
  ],
  debugging: [
    {
      name: 'DIAB1 anywhere',
      sql: `select patient_id, patient_name, conditions
from patients
where conditions like '%DIAB1%'
order by patient_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; Dhruv and Esi are wrongly included.',
      where: 'WHERE: the pattern `\'%DIAB1%\'`.',
      why: 'This matches DIAB1 anywhere, including inside +DIAB100 and SADIAB100, which are other codes.',
      diagnose: 'Test codes that contain DIAB1 without starting with it.',
      fix: 'Require the start of the list or a space before DIAB1.',
      prevent: 'When searching inside a list, decide what marks the boundary of an item.',
    },
    {
      name: 'Pattern without quotes',
      sql: `select patient_id
from patients
where conditions like DIAB1%;`,
      errorPattern: 'syntax error',
      what: 'PostgreSQL refuses the statement.',
      where: 'WHERE: `DIAB1%`.',
      why: 'A LIKE pattern is a text value and needs single quotes; without them DIAB1 reads as a column name and % as an operator.',
      diagnose: 'A syntax error just after LIKE usually means the pattern is not quoted.',
      fix: 'Write `\'DIAB1%\'`.',
      prevent: 'Quote every text value, including patterns.',
    },
  ],
  experiments: [
    {
      name: 'One pattern or two?',
      hypothesis: 'The first pattern alone misses codes that are not at the start of the list.',
      caseId: 'sample',
      before: `select patient_id, patient_name, conditions
from patients
where conditions like 'DIAB1%'
order by patient_id;`,
      after: REFERENCE,
      why: 'Chirag’s DIAB100 comes after ACNE and a space; only the second pattern catches it.',
      conclusion: 'Each place a code can start needs to be covered.',
      changesResult: true,
    },
    {
      name: 'Arun is diagnosed',
      hypothesis: 'Adding a DIAB1 code to the end of Arun’s list adds him.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update patients set conditions = 'YFEV COUGH DIAB102' where patient_id = 1"],
      why: 'The new code follows a space, so the second pattern matches.',
      conclusion: 'Position in the list does not matter as long as the code starts after a space.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A clinic stores each patient’s conditions as a space-separated list of codes and wants to find everyone with type-1 diabetes, whose codes start with DIAB1.',
    statement: 'Return the id, name and conditions of every patient who has a condition code starting with DIAB1. The prefix must start a code, not appear inside one. Any order is accepted.',
    objective: 'Use LIKE patterns to match the start of an item inside delimited text.',
    assumptions: ['Codes are separated by single spaces.', 'Codes are upper case.'],
    intuition: 'A code starts at the beginning of the list or right after a space; look for DIAB1 in exactly those places.',
    construction: ['Match lists that start with DIAB1.', 'Match a space followed by DIAB1.', 'Combine with OR.', 'Check +DIAB100 is not matched.'],
    processing: 'Logically: FROM patients → WHERE either pattern matches → SELECT three columns → ORDER BY patient_id.',
    complexity: 'One scan, matching each list against two patterns: O(total text length).',
    mistakes: ['Using %DIAB1% and matching inside other codes.', 'Forgetting the start-of-list case.', 'Leaving the pattern unquoted.'],
    hints: ['Where can a code begin?', 'Does +DIAB100 start with DIAB1?'],
    edgeCases: ['A code inside another code.', 'The code first, last or in the middle.', 'An empty list.'],
    practice: 'Count how many patients have each first code in their list — hint: split_part(conditions, \' \', 1).',
  },
};
