import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.post_id,
       coalesce(array_to_string(array_agg(distinct k.topic_id order by k.topic_id) filter (where k.topic_id is not null), ','), 'Ambiguous!') as topic
from posts p
left join keywords k on position(' ' || lower(k.word) || ' ' in ' ' || lower(p.content) || ' ') > 0
group by p.post_id
order by p.post_id;`;

export const postTopicsByKeyword: SqlProblemDef = {
  id: 'post-topics-by-keyword',
  title: 'Tag each post with the topics its words match',
  catalogueIds: ['lc2199'],
  interpreted: false,
  area: 11,
  concepts: [
    'LEFT JOIN on a text-matching condition',
    'whole-word matching by padding with spaces',
    'case-insensitive comparison with lower()',
    'ordered, de-duplicated list aggregation',
    'COALESCE for the no-match label',
  ],
  tables: [
    {
      name: 'keywords',
      meaning: 'Words a community forum uses to tag posts with topics; one topic has several words and a word can belong to several topics.',
      columns: [
        { name: 'topic_id', type: 'integer', primaryKey: true, meaning: 'The topic the word points to.' },
        { name: 'word', type: 'text', primaryKey: true, meaning: 'A single keyword (letters only) that signals the topic.' },
      ],
    },
    {
      name: 'posts',
      meaning: 'Posts written on the forum.',
      columns: [
        { name: 'post_id', type: 'integer', primaryKey: true, meaning: 'Post number.' },
        { name: 'content', type: 'text', meaning: 'The post text: English letters and spaces only.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample forum',
      why: 'Post 101 matches topics 3 and 12 (numeric order 3 before 12), post 103 matches topic 12 twice, and post 104 only contains bat inside longer words, so it is Ambiguous!.',
      rows: {
        keywords: [
          [3, 'monsoon'],
          [3, 'umbrella'],
          [7, 'bat'],
          [7, 'wicket'],
          [12, 'biryani'],
          [12, 'chai'],
        ],
        posts: [
          [101, 'Monsoon chai on the balcony'],
          [102, 'Lost my umbrella near the stadium after the last wicket'],
          [103, 'Chai and biryani tonight'],
          [104, 'The batter skipped combat drills'],
          [105, 'Weekend plans'],
        ],
      },
    },
    {
      id: 'letter-case',
      name: 'Shouting, shared words and prefixes',
      why: 'STORM in capitals must match the keyword storm, which belongs to topics 5 and 9; Rain is stored with a capital; goalkeeper must not match goal.',
      rows: {
        keywords: [
          [5, 'Rain'],
          [5, 'storm'],
          [9, 'storm'],
          [20, 'goal'],
        ],
        posts: [
          [1, 'STORM warning for the coast'],
          [2, 'what a Goal in the rain'],
          [3, 'goalkeeper training'],
        ],
      },
    },
    {
      id: 'no-posts',
      name: 'No posts yet',
      why: 'Keywords exist but nobody has posted, so there is nothing to tag and the answer is empty.',
      rows: {
        keywords: [
          [1, 'hello'],
          [2, 'news'],
        ],
        posts: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['post_id', 'topic'],
      rows: [[101, '3,12'], [102, '3,7'], [103, '12'], [104, 'Ambiguous!'], [105, 'Ambiguous!']],
    },
    'letter-case': {
      columns: ['post_id', 'topic'],
      rows: [[1, '5,9'], [2, '5,20'], [3, 'Ambiguous!']],
    },
    'no-posts': {
      columns: ['post_id', 'topic'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each post’s number, one row per post.',
      why: 'Every post must be tagged, even one that matches no keyword.',
      how: 'Posts 101 to 105 each get one row in the sample.',
      alternatives: 'Taking k columns here would give NULL for unmatched posts.',
      tradeoff: 'The key comes from posts because posts define the rows of the answer.',
      when: 'Per-item reports built on an outer join.',
    },
    {
      line: 2,
      what: 'Builds the sorted, comma-separated list of distinct topics, or Ambiguous! when there is none.',
      why: 'Topics must be listed once each, in ascending numeric order, with no spaces.',
      how: 'Post 101 matches monsoon (3) and chai (12), giving ‘3,12’; post 103 matches topic 12 twice but shows ‘12’; post 105 has no topic, so COALESCE gives ‘Ambiguous!’.',
      alternatives: 'string_agg(distinct …::text, \',\' order by …::text) sorts as text, putting 12 before 3.',
      tradeoff: 'array_agg keeps the integer order; FILTER drops the NULL that the LEFT JOIN adds for unmatched posts.',
      when: 'Turning many matching rows into one ordered list per group.',
    },
    {
      line: 3,
      what: 'Reads every post, calling the table `p`.',
      why: 'Posts with no matching keyword still need an Ambiguous! row.',
      how: 'Five posts in the sample, two of which match nothing.',
      alternatives: 'Starting from keywords would lose posts that match no keyword.',
      tradeoff: 'Start from the table whose rows the question lists.',
      when: 'Tagging or classifying every item of a list.',
    },
    {
      line: 4,
      what: 'Attaches every keyword that appears as a whole word in the post, ignoring letter case.',
      why: 'Padding both sides with spaces stops a keyword from matching inside a longer word.',
      how: '‘ the batter ’ does not contain ‘ bat ’, so post 104 gets no keyword; ‘ monsoon chai … ’ contains ‘ monsoon ’ once lowered.',
      alternatives: "lower(p.content) ~ ('\\m' || lower(k.word) || '\\M') uses regular-expression word boundaries instead.",
      tradeoff: 'Space padding is simple and correct because content has only letters and spaces; regex boundaries also handle punctuation.',
      when: 'Matching words, not substrings, inside free text.',
    },
    {
      line: 5,
      what: 'Makes one group per post so its matched topics can be listed together.',
      why: 'The answer has one row per post.',
      how: 'Post 102 has two joined rows (umbrella → 3, wicket → 7) that become one group.',
      alternatives: 'Grouping by p.post_id and p.content would give the same groups.',
      tradeoff: 'Only the key is selected, so grouping by the key is enough.',
      when: 'List aggregation after a one-to-many join.',
    },
    {
      line: 6,
      what: 'Lists the posts by their post number.',
      why: 'Any order is accepted; post order is easy to check.',
      how: 'Posts 101, 102, 103, 104 and 105 in the sample.',
      alternatives: 'Ordering by topic would group posts with the same tags together.',
      tradeoff: 'post_id is unique, so the order is deterministic.',
      when: 'Presenting a per-post list.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated subquery over distinct topics',
      sql: `select p.post_id,
       coalesce((select string_agg(t.topic_id::text, ',' order by t.topic_id)
                 from (select distinct k.topic_id
                       from keywords k
                       where position(' ' || lower(k.word) || ' ' in ' ' || lower(p.content) || ' ') > 0) t), 'Ambiguous!') as topic
from posts p
order by p.post_id;`,
      verdict: 'equivalent',
      explanation: 'For each post, find the distinct matching topics first, then join them as text in numeric order.',
      readability: 'Separates “which topics” from “how to print them”.',
      performance: 'One subquery per post; fine for a page of posts.',
      prefer: 'This when you want plain string_agg; the reference for one flat grouping.',
    },
    {
      name: 'Matching substrings instead of words',
      sql: `select p.post_id,
       coalesce(array_to_string(array_agg(distinct k.topic_id order by k.topic_id) filter (where k.topic_id is not null), ','), 'Ambiguous!') as topic
from posts p
left join keywords k on position(lower(k.word) in lower(p.content)) > 0
group by p.post_id
order by p.post_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'letter-case'],
      explanation: 'Without space padding, bat matches inside batter and goal inside goalkeeper, tagging posts that do not mention the keyword.',
      readability: 'Shorter, but wrong for this rule.',
      performance: 'The same.',
      prefer: 'The reference: keywords must be whole words.',
    },
  ],
  debugging: [
    {
      name: 'GROUP_CONCAT from MySQL',
      sql: `select p.post_id, group_concat(distinct k.topic_id order by k.topic_id) as topic
from posts p
left join keywords k on position(' ' || lower(k.word) || ' ' in ' ' || lower(p.content) || ' ') > 0
group by p.post_id;`,
      errorPattern: 'function group_concat\\(integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`group_concat(…)`.',
      why: 'GROUP_CONCAT is MySQL’s list aggregate; PostgreSQL has string_agg and array_agg.',
      diagnose: 'A “function group_concat(integer) does not exist” error.',
      fix: "Use array_to_string(array_agg(distinct k.topic_id order by k.topic_id), ',') or string_agg on text.",
      prevent: 'Remember the PostgreSQL names: string_agg(text, separator ORDER BY …).',
    },
    {
      name: 'Sorting topic ids as text',
      sql: `select p.post_id,
       coalesce(string_agg(distinct k.topic_id::text, ',' order by k.topic_id::text), 'Ambiguous!') as topic
from posts p
left join keywords k on position(' ' || lower(k.word) || ' ' in ' ' || lower(p.content) || ' ') > 0
group by p.post_id
order by p.post_id;`,
      errorPattern: null,
      differsOn: ['sample', 'letter-case'],
      what: 'No error, but post 101 shows ‘12,3’ instead of ‘3,12’, and post 2 shows ‘20,5’.',
      where: '`order by k.topic_id::text` inside string_agg.',
      why: 'Text compares character by character, so ‘12’ sorts before ‘3’. With DISTINCT, PostgreSQL insists the ORDER BY matches the argument, which pushes people into this text sort.',
      diagnose: 'Lists with a two-digit id before a one-digit id.',
      fix: 'Aggregate the integers with array_agg(distinct … order by …), then turn the array into text.',
      prevent: 'Sort numbers as numbers before turning them into text.',
    },
    {
      name: 'Case-sensitive match',
      sql: `select p.post_id,
       coalesce(array_to_string(array_agg(distinct k.topic_id order by k.topic_id) filter (where k.topic_id is not null), ','), 'Ambiguous!') as topic
from posts p
left join keywords k on position(' ' || k.word || ' ' in ' ' || p.content || ' ') > 0
group by p.post_id
order by p.post_id;`,
      errorPattern: null,
      differsOn: ['sample', 'letter-case'],
      what: 'No error, but ‘Monsoon’ no longer matches monsoon and ‘STORM’ no longer matches storm.',
      where: 'The join condition compares the text as stored.',
      why: 'PostgreSQL string comparison and position() are case-sensitive, unlike MySQL’s default collation.',
      diagnose: 'Posts that start a sentence with a keyword, or shout it, go untagged.',
      fix: 'Lower both sides (or use ILIKE / ~*).',
      prevent: 'When the rule says case-insensitive, lower both the pattern and the text.',
    },
  ],
  experiments: [
    {
      name: 'Another word for a topic the post already has',
      hypothesis: 'Adding stadium as a keyword of topic 7 does not change post 102, which already matches topic 7 through wicket.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into keywords (topic_id, word) values (7, 'stadium')"],
      why: 'Post 102 now has two rows for topic 7, and DISTINCT keeps one.',
      conclusion: 'DISTINCT inside the aggregate is what keeps each topic listed once.',
      changesResult: false,
    },
    {
      name: 'A new topic for balcony',
      hypothesis: 'Adding balcony as a keyword of topic 8 changes post 101 from ‘3,12’ to ‘3,8,12’.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into keywords (topic_id, word) values (8, 'balcony')"],
      why: 'Post 101 contains the word balcony, so topic 8 joins and sorts between 3 and 12.',
      conclusion: 'The list stays in numeric order whatever order the matches arrive in.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A community forum tags posts automatically: each topic has a few keywords, and a post gets every topic whose keyword it mentions. Posts that match nothing are flagged for a moderator.',
    statement: 'A post has a topic when any keyword of that topic appears in its content as a whole word, ignoring letter case. Return post_id and topic: the distinct topic ids in ascending order joined by commas with no spaces, or the text Ambiguous! when no keyword matches. Any order is accepted.',
    objective: 'LEFT JOIN on a whole-word, case-insensitive match and aggregate the matching topic ids into an ordered, de-duplicated list.',
    assumptions: ['Content contains only English letters and spaces.', 'A keyword is a single word.', 'Whole word means the keyword is surrounded by spaces or the start or end of the content.', 'Ambiguous! is written exactly like that, with the exclamation mark.'],
    intuition: 'Pad the post and the keyword with spaces and lower both; then “contains” means “contains as a word”. Gather the topics per post, de-duplicate, sort as numbers, and print them.',
    construction: [
      'Start from posts so every post appears.',
      'LEFT JOIN keywords where the padded, lowered keyword occurs in the padded, lowered content.',
      'Group per post.',
      'Aggregate distinct topic ids in numeric order and join them with commas.',
      'Replace a missing list with Ambiguous!.',
    ],
    processing: 'FROM posts → LEFT JOIN keywords (text match) → GROUP BY post → array_agg(DISTINCT … ORDER BY …) FILTER → array_to_string → COALESCE → SELECT → ORDER BY.',
    complexity: 'Every post is tested against every keyword: O(posts × keywords × content length).',
    mistakes: ['Matching substrings, so bat matches batter.', 'Forgetting lower(), so capitalised words are missed.', 'Sorting the ids as text, giving ‘12,3’.', 'Forgetting DISTINCT when two words of one topic match.', 'An inner join that drops posts with no topic.'],
    hints: ['How can you make “contains bat” fail for “batter”?', 'What does a LEFT JOIN give an unmatched post, and how do you turn that into Ambiguous!?', 'Which comes first as text, 12 or 3?'],
    edgeCases: ['A keyword inside a longer word: no match.', 'Keyword at the very start or end of the content.', 'Capitals in the post or the keyword.', 'Two keywords of the same topic in one post.', 'One word belonging to two topics.', 'No posts: empty answer.'],
    postgresNotes: ['MySQL GROUP_CONCAT becomes string_agg(... ORDER BY ...) in PostgreSQL; to sort integers with DISTINCT, aggregate them with array_agg first.', 'MySQL REGEXP / RLIKE becomes ~ (or ~* for case-insensitive) in PostgreSQL; LIKE and position() are case-sensitive in PostgreSQL.', 'MySQL’s INSTR(text, part) becomes position(part in text) or strpos(text, part).', 'MySQL’s IFNULL becomes COALESCE.'],
    practice: 'Also return how many distinct topics each post matched, with 0 for Ambiguous! posts.',
  },
};
