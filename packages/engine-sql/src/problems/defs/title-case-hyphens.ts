import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.content_id, c.content_text as original_text,
       (select string_agg(upper(left(p.piece, 1)) || substring(p.piece from 2), '' order by p.n)
        from regexp_split_to_table(lower(c.content_text), '(?<=[ -])') with ordinality as p(piece, n)) as converted_text
from user_content c
order by c.content_id;`;

export const titleCaseHyphens: SqlProblemDef = {
  id: 'title-case-hyphens',
  title: 'Capitalise every word, hyphenated parts too',
  catalogueIds: ['lc3374'],
  interpreted: false,
  area: 14,
  concepts: ['splitting text with regexp_split_to_table', 'WITH ORDINALITY keeps the pieces in order', 'a lookbehind split that keeps the separators', 'STRING_AGG to rebuild the text', 'why INITCAP is not the same rule'],
  tables: [
    {
      name: 'user_content',
      meaning: 'Headings typed by a café’s staff for its website, in inconsistent capitals.',
      columns: [
        { name: 'content_id', type: 'integer', primaryKey: true, meaning: 'Heading number.' },
        { name: 'content_text', type: 'text', meaning: 'The heading as typed. Words are separated by spaces; some words are joined with hyphens.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Every word gets one capital at its start and lower case after it; each part of state-of-the-art and gluten-free is treated as a word; the comma stays where it is.',
      rows: {
        user_content: [
          [1, 'monsoon MENU at the cafe'],
          [2, 'state-of-the-art KITCHEN tools'],
          [3, 'gluten-free bread, fresh daily'],
        ],
      },
    },
    {
      id: 'awkward-text',
      name: 'Apostrophes, double spaces and digits',
      why: 'chef’s must become Chef’s, not Chef’S; a double space is kept; a word starting with a digit has no letter to raise, and its letters are lowered.',
      rows: {
        user_content: [
          [4, "CHEF'S special"],
          [5, 'two  spaces here'],
          [6, '3RD-floor deli'],
        ],
      },
    },
    {
      id: 'no-content',
      name: 'No headings',
      why: 'With no headings there is nothing to convert, so the answer is empty.',
      rows: { user_content: [] },
    },
  ],
  orderMatters: false,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['content_id', 'original_text', 'converted_text'],
      rows: [[1, 'monsoon MENU at the cafe', 'Monsoon Menu At The Cafe'], [2, 'state-of-the-art KITCHEN tools', 'State-Of-The-Art Kitchen Tools'], [3, 'gluten-free bread, fresh daily', 'Gluten-Free Bread, Fresh Daily']],
    },
    'awkward-text': {
      columns: ['content_id', 'original_text', 'converted_text'],
      rows: [[4, 'CHEF\'S special', 'Chef\'s Special'], [5, 'two  spaces here', 'Two  Spaces Here'], [6, '3RD-floor deli', '3rd-Floor Deli']],
    },
    'no-content': {
      columns: ['content_id', 'original_text', 'converted_text'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each heading’s number and its original text, unchanged.',
      why: 'The answer shows the original next to the converted copy.',
      how: 'content_text is simply renamed original_text.',
      alternatives: 'Showing only the converted text would hide what changed.',
      tradeoff: 'Side by side makes the conversion easy to check.',
      when: 'Before-and-after views of a text clean-up.',
    },
    {
      line: 2,
      what: 'Rebuilds the text from its pieces, raising the first character of each piece.',
      why: 'Each piece starts exactly where a word (or a hyphenated part) starts.',
      how: "upper(left(piece, 1)) raises the first character; the rest is already lower case; string_agg glues the pieces back with '' in their original order n.",
      alternatives: 'Splitting into single characters and deciding each one’s case also works (see the alternatives).',
      tradeoff: 'Word-sized pieces mean fewer rows than a character-by-character split.',
      when: 'Transforming text piece by piece and putting it back together.',
    },
    {
      line: 3,
      what: 'Lower-cases the heading and cuts it after every space and every hyphen, numbering the pieces.',
      why: 'After lower-casing, only the first character of each piece needs to change.',
      how: "The pattern (?<=[ -]) matches the empty point right after a space or hyphen, so nothing is removed: 'state-of-the-art kitchen tools' → 'state-', 'of-', 'the-', 'art ', 'kitchen ', 'tools'. WITH ORDINALITY numbers them 1, 2, 3, …",
      alternatives: "regexp_split_to_table(text, ' ') would split on spaces but drop them and ignore hyphens.",
      tradeoff: 'A lookbehind keeps the separators inside the pieces, so the spacing survives exactly.',
      when: 'Splitting text when the separators must be kept.',
    },
    {
      line: 4,
      what: 'Reads every heading, calling the table `c`.',
      why: 'Every heading is converted; none are filtered out.',
      how: 'Three headings in the sample; the subquery above runs once for each.',
      alternatives: 'A LATERAL join could hold the split instead of a scalar subquery.',
      tradeoff: 'The scalar subquery keeps one output row per heading automatically.',
      when: 'Per-row text transformations.',
    },
    {
      line: 5,
      what: 'Lists headings by number and ends the statement.',
      why: 'Any order is accepted; numbering order makes checking easy.',
      how: 'Sorts the three headings by content_id.',
      alternatives: 'Ordering by the converted text would sort alphabetically.',
      tradeoff: 'Key order is the most neutral.',
      when: 'Presenting a cleaned list.',
    },
  ],
  alternatives: [
    {
      name: 'Character by character',
      sql: `select c.content_id, c.content_text as original_text,
       (select string_agg(case when ch.n = 1 or substr(c.content_text, (ch.n - 1)::int, 1) in (' ', '-')
                               then upper(ch.letter) else lower(ch.letter) end, '' order by ch.n)
        from regexp_split_to_table(c.content_text, '') with ordinality as ch(letter, n)) as converted_text
from user_content c
order by c.content_id;`,
      verdict: 'equivalent',
      explanation: 'Splits the text into single characters and raises a character only if it is first or follows a space or hyphen; everything else is lowered.',
      readability: 'States the rule one character at a time.',
      performance: 'One row per character instead of one per word.',
      prefer: 'This when the rule is easier to state per character, for example with more separators.',
    },
    {
      name: 'INITCAP',
      sql: `select content_id, content_text as original_text, initcap(content_text) as converted_text
from user_content
order by content_id;`,
      verdict: 'differs',
      differsOn: ['awkward-text'],
      explanation: 'INITCAP starts a new word after any character that is not a letter or digit, so CHEF’S becomes Chef’S.',
      readability: 'Shortest by far.',
      performance: 'Fastest.',
      prefer: 'The reference when only spaces and hyphens start words.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting to lower the rest',
      sql: `select c.content_id, c.content_text as original_text,
       (select string_agg(upper(left(p.piece, 1)) || substring(p.piece from 2), '' order by p.n)
        from regexp_split_to_table(c.content_text, '(?<=[ -])') with ordinality as p(piece, n)) as converted_text
from user_content c
order by c.content_id;`,
      errorPattern: null,
      differsOn: ['sample', 'awkward-text'],
      what: 'No error; words typed in capitals stay in capitals: MENU, KITCHEN.',
      where: 'The split reads content_text instead of lower(content_text).',
      why: 'Only the first character of each piece is changed, so the rest keeps whatever case was typed.',
      diagnose: 'Look for upper-case letters after the first letter of a word.',
      fix: 'Split lower(content_text).',
      prevent: 'Normalise everything first, then apply the exceptions.',
    },
    {
      name: 'STRING_AGG without a separator',
      sql: `select c.content_id,
       (select string_agg(upper(left(p.piece, 1)) || substring(p.piece from 2) order by p.n)
        from regexp_split_to_table(lower(c.content_text), '(?<=[ -])') with ordinality as p(piece, n)) as converted_text
from user_content c;`,
      errorPattern: 'function string_agg\\(text\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`string_agg(… order by p.n)` with one argument.',
      why: 'STRING_AGG always takes a separator; here it is the empty string because the pieces keep their own spaces.',
      diagnose: 'A “function string_agg(text) does not exist” error.',
      fix: "Add `, ''` before ORDER BY.",
      prevent: 'Remember: STRING_AGG(value, separator ORDER BY …).',
    },
  ],
  experiments: [
    {
      name: 'See the pieces',
      hypothesis: 'Showing the pieces of heading 2 reveals that every space and hyphen stays at the end of its piece.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select p.n, p.piece
from user_content c, regexp_split_to_table(lower(c.content_text), '(?<=[ -])') with ordinality as p(piece, n)
where c.content_id = 2
order by p.n;`,
      why: "The pieces are 'state-', 'of-', 'the-', 'art ', 'kitchen ', 'tools'.",
      conclusion: 'A lookbehind split cuts after a separator without removing it.',
      changesResult: true,
    },
    {
      name: 'Add a slash-separated heading',
      hypothesis: 'A heading “tea/coffee bar” becomes Tea/coffee Bar, because only spaces and hyphens start new words.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into user_content (content_id, content_text) values (7, 'tea/coffee bar')"],
      why: 'The slash is not in [ -], so the split does not cut there and coffee stays lower case.',
      conclusion: 'The separators in the pattern define what a word is.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A café’s website headings were typed with random capitals. The web editor wants each word to start with a capital and continue in lower case, treating hyphenated parts as words.',
    statement: 'Return content_id, original_text and converted_text for every row. converted_text is content_text with the first character of every word in upper case and every other letter in lower case. Words are separated by spaces, and each part of a hyphenated word counts as a word. All other characters and spacing stay as they are. Any order is accepted.',
    objective: 'Split text into word pieces while keeping separators, transform each piece, and rebuild the text in order.',
    assumptions: ['Only spaces and hyphens separate words.', 'Letters are English letters.'],
    intuition: 'Lower-case everything, cut the text after each space and hyphen, raise the first character of each piece, glue the pieces back.',
    construction: ['lower(content_text).', "Split with the lookbehind pattern '(?<=[ -])', WITH ORDINALITY.", 'Raise each piece’s first character.', "string_agg(…, '' ORDER BY n)."],
    processing: 'FROM user_content c → for each row, the scalar subquery splits, transforms and re-joins the text → SELECT → ORDER BY content_id.',
    complexity: 'Linear in the total length of the text: each character is split, changed and joined once.',
    mistakes: ['INITCAP, which also capitalises after apostrophes.', 'Forgetting to lower the rest of each word.', 'Splitting on spaces and losing them.', 'STRING_AGG without a separator.'],
    hints: ['Which characters start a new word?', 'How can you split without losing the separators?', 'How do you glue pieces back in order?'],
    edgeCases: ['An apostrophe inside a word.', 'Two spaces in a row.', 'A word starting with a digit.', 'No rows: empty.'],
    postgresNotes: ['MySQL has no INITCAP and no regexp split to rows; there the usual route is a recursive CTE or a numbers table. PostgreSQL offers regexp_split_to_table WITH ORDINALITY.'],
    practice: 'Also treat a slash as a word separator, so tea/coffee becomes Tea/Coffee.',
  },
};
