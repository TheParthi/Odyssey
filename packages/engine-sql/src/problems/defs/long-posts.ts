import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select post_id
from posts
where length(content) > 15
order by post_id;`;

export const longPosts: SqlProblemDef = {
  id: 'long-posts',
  title: 'Posts over the length limit',
  catalogueIds: ['lc1683', 'tuf56'],
  interpreted: false,
  area: 6,
  concepts: ['length()', 'strict vs inclusive comparison', 'counting characters, spaces included'],
  tables: [
    {
      name: 'posts',
      meaning: 'One row per short post on a micro-blogging app that allows at most 15 characters.',
      columns: [
        { name: 'post_id', type: 'integer', primaryKey: true, meaning: 'Post number.' },
        { name: 'content', type: 'text', meaning: 'The text of the post, spaces and punctuation included.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Post 2 is exactly 15 characters and is allowed; post 3 is 16 and breaks the limit. Post 4 has 16 characters only because of its spaces, which count too.',
      rows: {
        posts: [
          [1, 'Good morning!'],
          [2, 'Fifteen letters'],
          [3, 'Sixteen letters!'],
          [4, 'a  b  c  d  e  f'],
        ],
      },
    },
    {
      id: 'all-short',
      name: 'All within the limit',
      why: 'No post is longer than 15 characters, so the answer is empty. An empty post is not invalid.',
      rows: {
        posts: [
          [5, 'ok'],
          [6, ''],
        ],
      },
    },
    {
      id: 'unicode',
      name: 'Accented letters',
      why: 'length counts characters, not bytes. “Crème brûlée ok” is exactly 15 characters but 18 bytes in UTF-8, so it is allowed; “Café crème brûlée” is 17 characters and is reported.',
      rows: {
        posts: [
          [7, 'Café crème brûlée'],
          [8, 'Crème brûlée ok'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: { columns: ['post_id'], rows: [[3], [4]] },
    'all-short': { columns: ['post_id'], rows: [] },
    unicode: { columns: ['post_id'], rows: [[7]] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number of each post that breaks the limit.',
      why: 'Moderators need the ids to find the posts.',
      how: 'One row per post that passes WHERE.',
      alternatives: 'Also return `length(content)` to show by how much each post is over.',
      tradeoff: 'The length helps a moderator; the question asks for ids only.',
      when: 'Producing a work list of keys.',
    },
    {
      line: 2,
      what: 'Reads every post in the table.',
      why: 'Any post may be over the limit.',
      how: 'All rows go on to the WHERE test.',
      alternatives: 'No other table is involved, so no join is needed.',
      tradeoff: 'Nothing to weigh: the posts table holds every text.',
      when: 'Single-table validation checks.',
    },
    {
      line: 3,
      what: 'Keeps posts with more than 15 characters.',
      why: 'The limit allows 15, so only 16 or more breaks it.',
      how: 'length() counts characters, spaces and punctuation included; `> 15` excludes exactly 15.',
      alternatives: '`char_length(content)` is the standard name for the same function; `octet_length` counts bytes instead.',
      tradeoff: 'Character count matches what a reader sees; byte count matters only for storage limits.',
      when: 'Any rule about the length of text.',
    },
    {
      line: 4,
      what: 'Sorts by post number and ends the statement.',
      why: 'A stable order; any order is accepted.',
      how: 'Ascending post_id, smallest first.',
      alternatives: 'Sort by length, longest first, to see the worst offenders.',
      tradeoff: 'Id order is reproducible; length order is more useful to a moderator.',
      when: 'Any list read by a person.',
    },
  ],
  alternatives: [
    {
      name: 'char_length',
      sql: `select post_id
from posts
where char_length(content) > 15
order by post_id;`,
      verdict: 'equivalent',
      explanation: 'char_length is the SQL-standard name; in PostgreSQL it is the same function as length for text.',
      readability: 'Says “characters” explicitly.',
      performance: 'Identical.',
      prefer: 'Either.',
    },
    {
      name: 'Counting bytes',
      sql: `select post_id
from posts
where octet_length(content) > 15
order by post_id;`,
      verdict: 'differs',
      differsOn: ['unicode'],
      explanation: 'Accented letters take two bytes each in UTF-8, so “Crème brûlée ok” — 15 characters, 18 bytes — is wrongly flagged. Without such letters the two counts agree.',
      readability: 'Clear about what it counts, which is not what the rule means.',
      performance: 'Identical.',
      prefer: 'The reference: the limit is about characters.',
    },
  ],
  debugging: [
    {
      name: 'At least 15',
      sql: `select post_id
from posts
where length(content) >= 15
order by post_id;`,
      errorPattern: null,
      differsOn: ['sample', 'unicode'],
      what: 'No error; a post of exactly 15 characters is flagged.',
      where: 'WHERE: `>=`.',
      why: 'The limit allows 15 characters; only more than 15 is a violation.',
      diagnose: 'Test a value exactly at the boundary.',
      fix: 'Use `> 15`.',
      prevent: 'Write the boundary case down before choosing between > and >=.',
    },
    {
      name: 'A function from another database',
      sql: `select post_id
from posts
where len(content) > 15;`,
      errorPattern: 'function len\\(text\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'WHERE: `len(…)`.',
      why: 'len is SQL Server’s name; PostgreSQL calls it length or char_length.',
      diagnose: '“function … does not exist” with a plausible name usually means another dialect.',
      fix: 'Write `length(content)`.',
      prevent: 'Check function names in the PostgreSQL documentation for the dialect you are using.',
    },
  ],
  experiments: [
    {
      name: 'Show the lengths',
      hypothesis: 'Post 2 measures exactly 15 and post 4 measures 16.',
      caseId: 'sample',
      before: `select post_id, length(content) as chars
from posts
order by post_id;`,
      after: REFERENCE,
      why: 'Seeing the numbers explains which posts pass `> 15`.',
      conclusion: 'Spaces count, and 15 is still allowed.',
      changesResult: true,
    },
    {
      name: 'Trim a post',
      hypothesis: 'Removing the exclamation mark from post 3 takes it off the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update posts set content = 'Sixteen letters' where post_id = 3"],
      why: 'The text is now 15 characters, within the limit.',
      conclusion: 'The boundary is between 15 and 16.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A micro-blogging app allows posts of at most 15 characters; an old bug let longer ones through, and moderators need to find them.',
    statement: 'Return the id of every post whose text is longer than 15 characters. Any order is accepted.',
    objective: 'Measure text with length() and choose the right comparison at a boundary.',
    assumptions: ['content is never NULL.', 'Every character counts, including spaces.'],
    intuition: 'Measure each post and keep the ones past the limit.',
    construction: ['Show length(content) for every post.', 'Find which lengths break the rule.', 'Filter with `> 15`.', 'Return ids.'],
    processing: 'Logically: FROM posts → WHERE length > 15 → SELECT post_id → ORDER BY post_id.',
    complexity: 'One scan, measuring each text: O(total text length).',
    mistakes: ['Using >= and flagging posts of exactly 15.', 'Using another database’s function name.', 'Counting bytes instead of characters.'],
    hints: ['Is a post of exactly 15 characters allowed?', 'Do spaces count?'],
    edgeCases: ['Exactly 15 characters is allowed.', 'Spaces count.', 'An empty post is allowed.'],
    practice: 'Return each post with how many characters it is over the limit, only for the posts that are over.',
  },
};
