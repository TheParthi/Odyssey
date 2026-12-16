import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select tweet_id
from tweets
where char_length(content) > 140
   or char_length(content) - char_length(replace(content, '@', '')) > 3
   or char_length(content) - char_length(replace(content, '#', '')) > 3
order by tweet_id;`;

export const tweetsBreakingPostingRules: SqlProblemDef = {
  id: 'tweets-breaking-posting-rules',
  title: 'Posts that break the length, mention or hashtag rules',
  catalogueIds: ['lc3150'],
  interpreted: false,
  area: 6,
  concepts: ['char_length counts characters, not bytes', 'counting a symbol by removing it with replace', 'OR across several rules', 'strict versus inclusive limits'],
  tables: [
    {
      name: 'tweets',
      meaning: 'Short posts written on a neighbourhood notice-board app.',
      columns: [
        { name: 'tweet_id', type: 'integer', primaryKey: true, meaning: 'Number of the post.' },
        { name: 'content', type: 'text', meaning: 'The full text of the post, including any @mentions and #hashtags.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Post 202 mentions four people, post 203 is 144 characters long and post 204 carries four hashtags; posts 201 and 205 stay within every rule.',
      rows: {
        tweets: [
          [201, 'Ferry to the island is twenty minutes late because of fog #commute'],
          [202, '@ravi @meena @joel @asha lunch at the canteen at one?'],
          [203, 'Reminder for block C: the water supply will be off from ten until two tomorrow while the plumbers replace the main valve beside the lift, sorry.'],
          [204, '#ipl #cricket #final #chennai what a last over'],
          [205, '@ravi thanks for the notes #exams #study'],
        ],
      },
    },
    {
      id: 'exact-limits',
      name: 'Exactly on the limits',
      why: 'A 140-character post and exactly three mentions or three hashtags are still allowed; 141 characters is one too many. Post 304 has accents, so it takes more bytes than characters.',
      rows: {
        tweets: [
          [301, 'Ferry to the island is running twenty minutes late this morning because of thick fog over the harbour, so the 8:40 sailing leaves at 9:05!!!'],
          [302, 'Ferry to the island is running twenty minutes late this morning because of thick fog over the harbour, so the 8:40 sailing leaves at 9:05!!!!'],
          [303, '@kavi @sam @lee three friends, #rain #chai #books three tags'],
          [304, 'Café menu today: crème brûlée, pâté, soufflé, purée, flambé, entrée, gâteau, crêpe, éclair, sauté, rosé and frappé. Order at the counter.'],
          [305, '@a @b @c @d'],
        ],
      },
    },
    {
      id: 'all-valid',
      name: 'Every post is fine',
      why: 'Short posts with at most three mentions and three hashtags each break no rule, so the answer is empty.',
      rows: {
        tweets: [
          [401, 'Power is back in sector 4 #update'],
          [402, '@nila @arun the library opens at nine'],
          [403, '#yoga #park #sunday join us at six'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['tweet_id'],
      rows: [[202], [203], [204]],
    },
    'exact-limits': {
      columns: ['tweet_id'],
      rows: [[302], [305]],
    },
    'all-valid': {
      columns: ['tweet_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns only the number of each post that breaks a rule.',
      why: 'The moderators only need to know which posts to review, not their text.',
      how: 'In the sample the rows that survive the filter give 202, 203 and 204.',
      alternatives: 'Selecting content as well would help a reviewer, but the answer asks for tweet_id alone.',
      tradeoff: 'A single key column keeps the result small and easy to compare with other lists.',
      when: 'Any report that flags rows for someone else to look at later.',
    },
    {
      line: 2,
      what: 'Reads every post from the tweets table, one row per post.',
      why: 'Each rule is checked on a single post, so no join or grouping is needed at all.',
      how: 'The sample has five posts, numbered 201 to 205, and each is tested once.',
      alternatives: 'There is no other table to read; a join would only add rows to remove again.',
      tradeoff: 'One table scan is the cheapest possible plan for a row-by-row check like this.',
      when: 'Validation rules that look at one row at a time.',
    },
    {
      line: 3,
      what: 'Flags a post whose text is longer than 140 characters.',
      why: 'The length rule is strict: exactly 140 characters is still allowed, 141 is not.',
      how: 'Post 203 has 144 characters and is flagged; in the edge case 301 has 140 and passes while 302 has 141 and fails.',
      alternatives: 'length(content) is the same as char_length for text in PostgreSQL; octet_length counts bytes instead.',
      tradeoff: 'char_length says exactly what is meant; octet_length would punish accented letters.',
      when: 'Limits on how much text a person may type.',
    },
    {
      line: 4,
      what: 'Flags a post with more than three @ symbols by measuring how much shorter it gets without them.',
      why: 'Removing every @ shortens the text by one character per @, which is the number of mentions.',
      how: 'Post 202 is 53 characters with its four @ and 49 without, a difference of 4, which is more than 3.',
      alternatives: "array_length(string_to_array(content, '@'), 1) - 1 or counting regexp_matches(content, '@', 'g') give the same count.",
      tradeoff: 'The replace trick works in every SQL dialect; the regular expression form is more flexible but heavier.',
      when: 'Counting how often one character appears in a string.',
    },
    {
      line: 5,
      what: 'Flags a post with more than three # symbols in the same way, joined to the rest by OR.',
      why: 'A post is invalid when ANY rule is broken, so the three tests are combined with OR.',
      how: 'Post 204 holds four #, so the difference is 4; post 205 holds two and is not flagged.',
      alternatives: 'A CASE that returns a reason per rule would let the report say which rule was broken.',
      tradeoff: 'OR stops at the first true test, but all three are cheap either way.',
      when: 'Any several-rule validation where one failure is enough.',
    },
    {
      line: 6,
      what: 'Lists the flagged posts by number and ends the statement.',
      why: 'The answer must be sorted by tweet_id from smallest to largest.',
      how: 'The sample answer comes out as 202, 203 and 204 in that order.',
      alternatives: 'order by 1 sorts by the first output column and gives the same order here.',
      tradeoff: 'Naming the column is clearer than a position number when the query changes later.',
      when: 'Whenever the problem fixes the order of the result.',
    },
  ],
  alternatives: [
    {
      name: 'Count symbols by splitting the text',
      sql: `select tweet_id
from tweets
where char_length(content) > 140
   or array_length(string_to_array(content, '@'), 1) - 1 > 3
   or array_length(string_to_array(content, '#'), 1) - 1 > 3
order by tweet_id;`,
      verdict: 'equivalent',
      explanation: 'Splitting on @ gives one more piece than there are @ symbols, so pieces minus one is the mention count.',
      readability: 'Reads well once the "pieces minus one" idea is clear.',
      performance: 'Builds an array per post, a little more work than replace.',
      prefer: 'The replace form, which also works in MySQL unchanged.',
    },
    {
      name: 'Three or more counts as too many',
      sql: `select tweet_id
from tweets
where char_length(content) >= 140
   or char_length(content) - char_length(replace(content, '@', '')) >= 3
   or char_length(content) - char_length(replace(content, '#', '')) >= 3
order by tweet_id;`,
      verdict: 'differs',
      differsOn: ['exact-limits', 'all-valid'],
      explanation: 'Every limit becomes inclusive, so a 140-character post and posts with exactly three mentions or tags are flagged wrongly.',
      readability: 'Looks almost the same, which is why the mistake is easy to miss.',
      performance: 'The same.',
      prefer: 'The reference: the rules say MORE than 140 characters and MORE than three symbols.',
    },
  ],
  debugging: [
    {
      name: 'Counting bytes instead of characters',
      sql: `select tweet_id
from tweets
where octet_length(content) > 140
   or char_length(content) - char_length(replace(content, '@', '')) > 3
   or char_length(content) - char_length(replace(content, '#', '')) > 3
order by tweet_id;`,
      errorPattern: null,
      differsOn: ['exact-limits'],
      what: 'No error, but the 137-character menu post 304 is flagged as too long.',
      where: '`octet_length(content)` in the first test.',
      why: 'Each accented letter takes two bytes in UTF-8, so the byte length is 153 although only 137 characters are visible.',
      diagnose: 'A post that looks short is flagged; compare char_length and octet_length for it.',
      fix: 'Use char_length (or length) for a limit on what a person types.',
      prevent: 'Ask whether a limit is on characters or on storage before choosing the function.',
    },
    {
      name: 'Double quotes around the symbol, MySQL style',
      sql: `select tweet_id
from tweets
where char_length(content) > 140
   or char_length(content) - char_length(replace(content, "@", '')) > 3
order by tweet_id;`,
      errorPattern: 'column "@" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`replace(content, "@", \'\')`.',
      why: 'In PostgreSQL double quotes name a column or table; only single quotes make a text value. MySQL accepts both for strings.',
      diagnose: 'A "column ... does not exist" error naming the symbol you meant as text.',
      fix: "Write the symbol as '@' with single quotes.",
      prevent: 'Use single quotes for every text value, in every dialect.',
    },
  ],
  experiments: [
    {
      name: 'Post 205 gains two more hashtags',
      hypothesis: 'With four hashtags, post 205 joins the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update tweets set content = '@ravi thanks for the notes #exams #study #maths #finals' where tweet_id = 205"],
      changesResult: true,
      why: 'Post 205 now holds four # symbols, which is more than three.',
      conclusion: 'Each rule is checked independently, so breaking any single one is enough.',
    },
    {
      name: 'Show the three measurements',
      hypothesis: 'Listing each post’s length, mentions and hashtags explains every row of the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select tweet_id,
       char_length(content) as chars,
       char_length(content) - char_length(replace(content, '@', '')) as mentions,
       char_length(content) - char_length(replace(content, '#', '')) as hashtags
from tweets
order by tweet_id;`,
      changesResult: true,
      why: 'All five posts are listed with their numbers, instead of only the three flagged ones.',
      conclusion: 'Seeing the measured values first makes it easy to check which limit each post breaks.',
    },
  ],
  teaching: {
    scenario: 'A neighbourhood notice-board app limits how long a post may be and how many people and topics it may tag. Moderators want a list of the posts that break those limits.',
    statement: 'Return the tweet_id of every post that is longer than 140 characters, contains more than three @ symbols, or contains more than three # symbols. Sort by tweet_id ascending.',
    objective: 'Count characters and symbol occurrences with string functions, and combine several strict rules with OR.',
    assumptions: ['Every @ counts as one mention and every # as one hashtag.', 'content is never NULL.', 'The limits are strict: exactly 140 characters, three mentions or three hashtags is allowed.'],
    intuition: 'Length is a direct function. To count a symbol, delete it and see how many characters disappeared: each missing character is one occurrence.',
    construction: ['Read every post.', 'Test the character length against 140.', 'Count @ symbols with the replace trick and test against 3.', 'Count # symbols the same way.', 'Combine the tests with OR and sort by tweet_id.'],
    processing: 'FROM tweets → WHERE (length OR mentions OR hashtags) → SELECT tweet_id → ORDER BY tweet_id.',
    complexity: 'One pass over the posts, with work proportional to the total length of the text: O(total characters).',
    mistakes: ['Using >= instead of >, which flags posts exactly on a limit.', 'Counting bytes with octet_length, which flags accented text.', 'Combining the rules with AND, which only flags posts breaking all three.'],
    hints: ['How much shorter is a text once every @ is removed?', 'Is a post of exactly 140 characters allowed?', 'Does one broken rule make a post invalid, or must all three be broken?'],
    edgeCases: ['Exactly 140 characters: valid.', 'Exactly three mentions or hashtags: valid.', 'Accented letters: count as one character each.', 'No invalid posts: empty answer.'],
    postgresNotes: ['MySQL’s CHAR_LENGTH and PostgreSQL’s char_length agree; MySQL’s LENGTH counts bytes, but PostgreSQL’s length on text counts characters.', 'Text values need single quotes in PostgreSQL; double quotes name columns.'],
    practice: 'Also return which rule each flagged post broke, as a column called reason.',
  },
};
