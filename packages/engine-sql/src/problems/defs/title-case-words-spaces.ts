import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select content_id,
       content_text as original_text,
       initcap(content_text) as converted_text
from user_content
order by content_id;`;

export const titleCaseWordsSpaces: SqlProblemDef = {
  id: 'title-case-words-spaces',
  title: 'Capitalise the first letter of every word',
  catalogueIds: ['lc3368'],
  interpreted: false,
  area: 5,
  concepts: ['initcap capitalises each word and lowers the rest', 'spaces are kept exactly as they are', 'splitting text into words and joining it back', 'MySQL has no initcap'],
  tables: [
    {
      name: 'user_content',
      meaning: 'Short captions people typed for photos in a hobby-club app, before any clean-up. Captions contain only letters, digits and spaces.',
      columns: [
        { name: 'content_id', type: 'integer', primaryKey: true, meaning: 'Number of the caption.' },
        { name: 'content_text', type: 'text', meaning: 'The caption exactly as the member typed it.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three captions in lower, upper and mixed case all become one capital letter per word followed by lower-case letters.',
      rows: {
        user_content: [
          [7, 'sunset over the old pier'],
          [8, 'MORNING RUN WITH FRIENDS'],
          [9, 'my fIRST bonsai tREE'],
        ],
      },
    },
    {
      id: 'spacing-and-single-words',
      name: 'Double spaces, one-letter words and digits',
      why: 'The double space in caption 14 must survive; the one-letter word a becomes A; a word starting with a digit keeps the digit and lowers the rest; a single word is still capitalised.',
      rows: {
        user_content: [
          [14, 'tea  and a BOOK'],
          [15, 'kAYAK'],
          [16, 'our 2ND trip'],
        ],
      },
    },
    {
      id: 'no-captions',
      name: 'No captions',
      why: 'With no captions stored there is nothing to convert, so the answer is empty.',
      rows: { user_content: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['content_id', 'original_text', 'converted_text'],
      rows: [[7, 'sunset over the old pier', 'Sunset Over The Old Pier'], [8, 'MORNING RUN WITH FRIENDS', 'Morning Run With Friends'], [9, 'my fIRST bonsai tREE', 'My First Bonsai Tree']],
    },
    'spacing-and-single-words': {
      columns: ['content_id', 'original_text', 'converted_text'],
      rows: [[14, 'tea  and a BOOK', 'Tea  And A Book'], [15, 'kAYAK', 'Kayak'], [16, 'our 2ND trip', 'Our 2nd Trip']],
    },
    'no-captions': {
      columns: ['content_id', 'original_text', 'converted_text'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the caption number so every converted text can be traced back to its row.',
      why: 'The answer has one row per caption, identified by its content_id.',
      how: 'Captions 7, 8 and 9 each produce one output row in the sample.',
      alternatives: 'Leaving the id out would make the output impossible to match to the input.',
      tradeoff: 'Including the key costs nothing and makes the answer checkable.',
      when: 'Any row-by-row transformation report.',
    },
    {
      line: 2,
      what: 'Repeats the caption unchanged, renamed to original_text.',
      why: 'The answer shows the before and after versions side by side.',
      how: "Caption 8 shows 'MORNING RUN WITH FRIENDS' here exactly as typed.",
      alternatives: 'The column could keep its own name, but the question names it original_text.',
      tradeoff: 'An alias only renames; the value is untouched.',
      when: 'Presenting a value next to its cleaned-up version.',
    },
    {
      line: 3,
      what: 'Builds the converted caption: each word gets a capital first letter and lower-case for the rest.',
      why: 'PostgreSQL’s initcap does exactly this transformation, keeping every space where it was.',
      how: "'my fIRST bonsai tREE' becomes 'My First Bonsai Tree'; 'MORNING RUN WITH FRIENDS' becomes 'Morning Run With Friends'.",
      alternatives: 'Splitting on spaces, capitalising each piece with upper(left(…)) || lower(substr(…, 2)) and joining with string_agg.',
      tradeoff: 'initcap treats any non-letter-or-digit as a word break, which is fine here because captions have only spaces.',
      when: 'Title-casing names and short text that has no special characters.',
    },
    {
      line: 4,
      what: 'Reads every caption in the user_content table.',
      why: 'Each caption is converted on its own, so no join or grouping is needed.',
      how: 'The sample table has three captions.',
      alternatives: 'A recursive walk over characters works in MySQL, which has no initcap.',
      tradeoff: 'A single scan with a per-row function is the cheapest shape possible.',
      when: 'Per-row text transformations.',
    },
    {
      line: 5,
      what: 'Lists the captions by number and ends the statement.',
      why: 'Any order is accepted; caption order makes comparing easy.',
      how: 'The three sample captions come out in the order 7, 8, 9.',
      alternatives: 'Leaving ORDER BY out is allowed because the order is not part of the answer.',
      tradeoff: 'A sort is cheap on a small table and makes the result repeatable.',
      when: 'Presenting a transformed list.',
    },
  ],
  alternatives: [
    {
      name: 'Split into words, capitalise each, join back',
      sql: `select u.content_id,
       u.content_text as original_text,
       (select string_agg(upper(left(w.word, 1)) || lower(substr(w.word, 2)), ' ' order by w.pos)
        from unnest(string_to_array(u.content_text, ' ')) with ordinality as w(word, pos)) as converted_text
from user_content u
order by u.content_id;`,
      verdict: 'equivalent',
      explanation: 'Splitting on single spaces turns a double space into an empty word, which stays empty and puts both spaces back when the words are joined with a space.',
      readability: 'Shows exactly what “capitalise each word” means, at the cost of length.',
      performance: 'Builds an array per caption: slower than initcap but fine for short text.',
      prefer: 'This when words are separated only by spaces and other characters must not start a new word; initcap otherwise.',
    },
    {
      name: 'Capitalise only the first letter of the caption',
      sql: `select content_id,
       content_text as original_text,
       upper(left(content_text, 1)) || lower(substr(content_text, 2)) as converted_text
from user_content
order by content_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'spacing-and-single-words'],
      explanation: 'This is sentence case: only the very first letter is upper case, so every later word stays lower case.',
      readability: 'Simple, but answers a different question.',
      performance: 'The same.',
      prefer: 'The reference: every word must start with a capital.',
    },
  ],
  debugging: [
    {
      name: 'MySQL UCASE',
      sql: `select content_id,
       content_text as original_text,
       concat(ucase(left(content_text, 1)), lcase(substring(content_text, 2))) as converted_text
from user_content;`,
      errorPattern: 'function ucase\\(text\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`ucase(…)` and `lcase(…)`.',
      why: 'UCASE and LCASE are MySQL synonyms; PostgreSQL only has UPPER and LOWER.',
      diagnose: 'An error saying function ucase(text) does not exist.',
      fix: 'Use upper and lower, or simply initcap for the whole job.',
      prevent: 'Use the standard UPPER and LOWER names, which both databases accept.',
    },
    {
      name: 'Forgetting to lower the rest of each word',
      sql: `select u.content_id,
       u.content_text as original_text,
       (select string_agg(upper(left(w.word, 1)) || substr(w.word, 2), ' ' order by w.pos)
        from unnest(string_to_array(u.content_text, ' ')) with ordinality as w(word, pos)) as converted_text
from user_content u
order by u.content_id;`,
      errorPattern: null,
      differsOn: ['sample', 'spacing-and-single-words'],
      what: 'No error, but words typed in capitals stay in capitals.',
      where: '`substr(w.word, 2)` is not wrapped in lower().',
      why: "Only the first letter is changed, so 'MORNING' stays 'MORNING' and 'fIRST' becomes 'FIRST'.",
      diagnose: 'Captions that were already shouted remain shouted.',
      fix: 'Wrap the rest of each word in lower().',
      prevent: 'Title case has two halves: upper the first letter AND lower the rest.',
    },
  ],
  experiments: [
    {
      name: 'Add a caption that is already title case',
      hypothesis: 'A correctly typed caption passes through unchanged, so original and converted are equal.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into user_content (content_id, content_text) values (10, 'Spring Garden Walk')"],
      changesResult: true,
      why: 'A new row appears, and initcap leaves already-correct text as it is.',
      conclusion: 'initcap is idempotent: applying it to its own output changes nothing.',
    },
    {
      name: 'Apply initcap twice',
      hypothesis: 'initcap(initcap(text)) gives the same result as one initcap.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select content_id,
       content_text as original_text,
       initcap(initcap(content_text)) as converted_text
from user_content
order by content_id;`,
      changesResult: false,
      why: 'After one pass every word already starts with a capital and continues in lower case.',
      conclusion: 'Running the clean-up again on cleaned data is safe.',
    },
  ],
  teaching: {
    scenario: 'A hobby-club app shows photo captions on a public wall and wants them tidied so that every word starts with a capital letter, however the member typed it.',
    statement: 'For every caption return content_id, original_text (the caption as typed) and converted_text: the caption with the first letter of each word in upper case and every other letter in lower case, with all spaces kept. Any row order is accepted.',
    objective: 'Transform text word by word, with PostgreSQL’s initcap or by splitting into words and joining them back.',
    assumptions: ['Captions contain only letters, digits and spaces.', 'A word is a run of characters between spaces.'],
    intuition: 'Look at each character: if it starts the text or follows a space it becomes upper case, otherwise lower case. initcap does this walk for you.',
    construction: ['Read each caption.', 'Keep the original text as original_text.', 'Apply initcap to build converted_text.', 'Order by content_id for a stable display.'],
    processing: 'FROM user_content → SELECT content_id, content_text, initcap(content_text) → ORDER BY content_id.',
    complexity: 'One scan; initcap is linear in the caption length, so O(total characters).',
    mistakes: ['Capitalising only the first letter of the whole caption.', 'Forgetting to lower the remaining letters of each word.', 'Splitting on runs of spaces and losing a double space.'],
    hints: ['Does PostgreSQL have a function made for title case?', 'What should happen to the letters after the first one in each word?'],
    edgeCases: ['A double space between words.', 'A one-letter word.', 'A word starting with a digit.', 'No captions: empty.'],
    postgresNotes: [
      'PostgreSQL has initcap; MySQL does not, which is why MySQL solutions walk the text with a recursive CTE.',
      'MySQL REGEXP / RLIKE becomes ~ (or ~* to ignore case) in PostgreSQL, and LIKE is case-sensitive in PostgreSQL.',
      'MySQL UCASE and LCASE are UPPER and LOWER in PostgreSQL.',
    ],
    practice: 'Return only the captions whose converted text differs from the original.',
  },
};
