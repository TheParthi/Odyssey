import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select m.tag[1] as hashtag, count(*) as count
from tweets t
cross join lateral regexp_matches(t.tweet, '#\\w+', 'g') as m(tag)
where t.tweet_date between date '2024-02-01' and date '2024-02-29'
group by m.tag[1]
order by count desc, hashtag desc
limit 3;`;

export const february2024TopThreeHashtags: SqlProblemDef = {
  id: 'february-2024-top-three-hashtags',
  title: 'Top three hashtags of February 2024, several per post',
  catalogueIds: ['lc3103'],
  interpreted: false,
  area: 6,
  concepts: ['regexp_matches with the g flag returns every match', 'LATERAL turns each match into a row', 'GROUP BY the extracted text', 'ORDER BY with a tie-breaker, then LIMIT'],
  tables: [
    {
      name: 'tweets',
      meaning: 'Posts written on a college campus app during February 2024. A post may carry several hashtags.',
      columns: [
        { name: 'user_id', type: 'integer', meaning: 'Student who wrote the post.' },
        { name: 'tweet_id', type: 'integer', primaryKey: true, meaning: 'Number of the post.' },
        { name: 'tweet_date', type: 'date', meaning: 'Day the post was written, always in February 2024.' },
        { name: 'tweet', type: 'text', meaning: 'Text of the post; a hashtag is # followed by letters, digits or underscores.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: '#exams and #coffee are used three times each, partly in posts with two tags; three tags tie on one use, so the descending hashtag order picks #transport for third place.',
      rows: {
        tweets: [
          [11, 501, '2024-02-02', 'Filter coffee before the board exam #exams #coffee'],
          [12, 502, '2024-02-05', 'Mock test results are out #exams'],
          [13, 503, '2024-02-09', 'Rainy evening, hot bajji #monsoon #coffee'],
          [11, 504, '2024-02-14', 'Library stays open late this week #exams #library'],
          [14, 505, '2024-02-20', 'New cafe opened near the north gate #coffee'],
          [15, 506, '2024-02-27', 'Bus strike tomorrow, plan ahead #transport'],
        ],
      },
    },
    {
      id: 'ties-and-case',
      name: 'Ties, capitals and punctuation',
      why: 'Three hashtags tie on two uses and are ordered by text descending; #Chess and #chess are different tags; a comma or full stop after a tag is not part of it; 29 February is inside the month.',
      rows: {
        tweets: [
          [21, 601, '2024-02-01', '#Chess club meets at four #chess'],
          [22, 602, '2024-02-29', 'Leap day blitz tournament #chess #openings'],
          [23, 603, '2024-02-10', 'Studying #openings, then #endgames.'],
          [24, 604, '2024-02-11', '#endgames are the hardest part'],
        ],
      },
    },
    {
      id: 'no-hashtags',
      name: 'Nobody used a hashtag',
      why: 'Posts without a single # produce no matches, so there is nothing to count and the answer is empty.',
      rows: {
        tweets: [
          [31, 701, '2024-02-06', 'Hostel wifi is down again'],
          [32, 702, '2024-02-19', 'Anyone selling a used cycle?'],
        ],
      },
    },
  ],
  orderMatters: true,
  traceRefused: 'NATURAL, USING and LATERAL joins are not drawn by this trace.',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['hashtag', 'count'],
      rows: [['#exams', 3], ['#coffee', 3], ['#transport', 1]],
    },
    'ties-and-case': {
      columns: ['hashtag', 'count'],
      rows: [['#openings', 2], ['#endgames', 2], ['#chess', 2]],
    },
    'no-hashtags': {
      columns: ['hashtag', 'count'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each hashtag and the number of times it was used.',
      why: 'The answer reports a tag and its count; tag[1] takes the matched text out of the one-element array regexp_matches returns.',
      how: 'In the sample the group for #exams has three rows, so it shows #exams and 3.',
      alternatives: 'count(distinct t.tweet_id) would count posts instead of uses, which only differs when a post repeats a tag.',
      tradeoff: 'count(*) counts every use, which is what the source counts.',
      when: 'Frequency tables of things extracted from text.',
    },
    {
      line: 2,
      what: 'Reads every post from the tweets table, calling it t.',
      why: 'The hashtags live inside the post text, so every post has to be scanned.',
      how: 'The sample has six posts from 2 to 27 February.',
      alternatives: 'There is no separate hashtag table; a well-designed app would keep one, which would make this a plain GROUP BY.',
      tradeoff: 'Parsing text at query time is flexible but slower than a stored tag table.',
      when: 'When tags are only available inside free text.',
    },
    {
      line: 3,
      what: 'Finds every hashtag in each post and turns each one into its own row.',
      why: 'One post can hold several tags, and each must be counted separately.',
      how: "Post 501 'Filter coffee … #exams #coffee' becomes two rows, one for #exams and one for #coffee; post 502 becomes one row.",
      alternatives: 'substring(t.tweet from pattern) returns only the FIRST match, losing every later tag in the post.',
      tradeoff: 'The g flag is what makes the function return all matches; without it only the first comes back.',
      when: 'Splitting a text column into many rows, one per pattern match.',
    },
    {
      line: 4,
      what: 'Keeps only posts written in February 2024, both ends included.',
      why: 'The question is about February 2024; the filter documents that even though the data promises it.',
      how: 'All six sample posts pass; in the edge case 29 February passes because BETWEEN includes its upper end.',
      alternatives: "t.tweet_date >= date '2024-02-01' and t.tweet_date < date '2024-03-01' needs no knowledge of leap years.",
      tradeoff: 'The half-open range is safer for timestamps; with plain dates both forms are correct.',
      when: 'Restricting a report to one calendar month.',
    },
    {
      line: 5,
      what: 'Makes one group per distinct hashtag text.',
      why: 'The count is per hashtag, and matching is case-sensitive, so #Chess and #chess are different groups.',
      how: 'The sample groups are #exams (3), #coffee (3), #monsoon, #library and #transport (1 each).',
      alternatives: 'group by lower(m.tag[1]) would merge capitalised and lower-case tags, which the source does not do.',
      tradeoff: 'Grouping by the exact text follows the source; folding case is a product decision.',
      when: 'Counting how often each value occurs.',
    },
    {
      line: 6,
      what: 'Sorts by count from high to low, breaking ties by hashtag text from high to low.',
      why: 'The question fixes both keys, and the tie-breaker decides which tag gets a place when counts are equal.',
      how: '#exams and #coffee both have 3 and #exams sorts after #coffee alphabetically, so it comes first; among the 1s #transport is highest.',
      alternatives: 'Sorting only by count would leave tied tags in an arbitrary order and make the top three unstable.',
      tradeoff: 'A full tie-breaker makes the result deterministic at a negligible cost.',
      when: 'Every top-N query where ties are possible.',
    },
    {
      line: 7,
      what: 'Keeps the first three rows of that order and ends the statement.',
      why: 'Only the three trending hashtags are wanted.',
      how: 'Of five sample groups, #exams, #coffee and #transport are kept.',
      alternatives: 'fetch first 3 rows only is the SQL-standard spelling of the same thing.',
      tradeoff: 'LIMIT cuts exactly three rows even when the third place is tied, which is why the tie-breaker matters.',
      when: 'Top-N lists with a fixed N.',
    },
  ],
  alternatives: [
    {
      name: 'Matches in SELECT, grouped in a CTE',
      sql: `with tags as (
  select (regexp_matches(t.tweet, '#\\w+', 'g'))[1] as hashtag
  from tweets t
  where t.tweet_date between date '2024-02-01' and date '2024-02-29'
)
select hashtag, count(*) as count
from tags
group by hashtag
order by count desc, hashtag desc
limit 3;`,
      verdict: 'equivalent',
      explanation: 'A set-returning function in SELECT also produces one row per match; the CTE then counts them.',
      readability: 'Splits extraction and counting into two named steps.',
      performance: 'The same work as the LATERAL form.',
      prefer: 'Either; LATERAL is clearer about where the extra rows come from.',
    },
    {
      name: 'Words that start with #',
      sql: `select w.word as hashtag, count(*) as count
from tweets t
cross join lateral regexp_split_to_table(t.tweet, '\\s+') as w(word)
where w.word like '#%'
group by w.word
order by count desc, hashtag desc
limit 3;`,
      verdict: 'differs',
      differsOn: ['ties-and-case'],
      explanation: "Splitting on spaces keeps punctuation, so '#openings,' and '#endgames.' are counted as different tags from '#openings' and '#endgames'.",
      readability: 'Looks simpler than a regular expression.',
      performance: 'Similar.',
      prefer: 'The reference: the pattern stops at the first character that cannot be in a hashtag.',
    },
    {
      name: 'Case-insensitive tags',
      sql: `select lower(m.tag[1]) as hashtag, count(*) as count
from tweets t
cross join lateral regexp_matches(t.tweet, '#\\w+', 'g') as m(tag)
group by lower(m.tag[1])
order by count desc, hashtag desc
limit 3;`,
      verdict: 'differs',
      differsOn: ['ties-and-case'],
      explanation: '#Chess is folded into #chess, giving it 3 uses and first place.',
      readability: 'Reasonable for a product that treats tags as case-insensitive.',
      performance: 'The same.',
      prefer: 'The reference: the source compares hashtags exactly.',
    },
  ],
  debugging: [
    {
      name: 'Only the first hashtag of each post',
      sql: `select substring(t.tweet from '#\\w+') as hashtag, count(*) as count
from tweets t
where t.tweet like '%#%'
group by substring(t.tweet from '#\\w+')
order by count desc, hashtag desc
limit 3;`,
      errorPattern: null,
      differsOn: ['sample', 'ties-and-case'],
      what: 'No error, but #coffee drops to one use in the sample because it is the second tag in posts 501 and 503.',
      where: '`substring(t.tweet from …)` returns one match per post.',
      why: 'substring with a pattern stops at the first match; later tags in the same post are never seen.',
      diagnose: 'Count the # signs in the data by hand and compare with the total of the counts.',
      fix: "Use regexp_matches(t.tweet, '#\\w+', 'g') in a LATERAL join so every match becomes a row.",
      prevent: 'When a value can occur several times in one text, use a function that returns a set.',
    },
    {
      name: 'MySQL LIMIT with an offset',
      sql: `select m.tag[1] as hashtag, count(*) as count
from tweets t
cross join lateral regexp_matches(t.tweet, '#\\w+', 'g') as m(tag)
group by m.tag[1]
order by count desc, hashtag desc
limit 0, 3;`,
      errorPattern: 'LIMIT #,# syntax is not supported',
      what: 'PostgreSQL refuses the statement.',
      where: '`limit 0, 3`.',
      why: 'MySQL’s LIMIT offset, count form does not exist in PostgreSQL.',
      diagnose: 'The error message names the LIMIT #,# syntax directly.',
      fix: 'Write limit 3, or limit 3 offset 0 if an offset is really needed.',
      prevent: 'In PostgreSQL always spell the offset with the OFFSET keyword.',
    },
  ],
  experiments: [
    {
      name: 'One more #coffee post',
      hypothesis: 'A fourth #coffee use moves #coffee above #exams.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into tweets (user_id, tweet_id, tweet_date, tweet) values (16, 507, '2024-02-28', 'Last coffee of the month #coffee')"],
      changesResult: true,
      why: '#coffee now has 4 uses against #exams’ 3, so the count decides before the tie-breaker is needed.',
      conclusion: 'The tie-breaker only matters while counts are equal.',
    },
    {
      name: 'Every hashtag, without the limit',
      hypothesis: 'Removing LIMIT shows the tied tags that lost the third place.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select m.tag[1] as hashtag, count(*) as count
from tweets t
cross join lateral regexp_matches(t.tweet, '#\\w+', 'g') as m(tag)
group by m.tag[1]
order by count desc, hashtag desc;`,
      changesResult: true,
      why: '#monsoon and #library, also with one use, appear after #transport.',
      conclusion: 'LIMIT cuts through a tie; the descending text order decided who was kept.',
    },
  ],
  teaching: {
    scenario: 'A campus app wants to show which topics students talked about most in February 2024. Topics are hashtags written inside the posts, and a post may carry several.',
    statement: 'From tweets written in February 2024, find every hashtag (# followed by letters, digits or underscores) and count its uses. Return the top three as hashtag and count, ordered by count descending, then hashtag descending.',
    objective: 'Turn several pattern matches per row into rows with regexp_matches and LATERAL, then count and rank them with a deterministic tie-breaker.',
    assumptions: ['A hashtag is # followed by one or more word characters (letters, digits, underscore).', 'Hashtags are compared exactly: capitals matter.', 'Every use counts, even several in one post.'],
    intuition: 'First explode each post into one row per hashtag, then it is an ordinary "count per value, take the top three" problem.',
    construction: ['Read the posts.', 'Extract every hashtag with regexp_matches and the g flag through a LATERAL join.', 'Keep February 2024.', 'Group by the hashtag text and count.', 'Sort by count and text, both descending, and keep three.'],
    processing: 'FROM tweets → LATERAL regexp_matches (one row per tag) → WHERE February → GROUP BY tag → SELECT count → ORDER BY count, tag → LIMIT 3.',
    complexity: 'One pass over the text to find tags, then a sort of the distinct tags: O(text length + h log h) for h tags.',
    mistakes: ['Taking only the first hashtag of each post.', 'Splitting on spaces and keeping punctuation attached to the tag.', 'Sorting by count alone, so ties choose the third place at random.'],
    hints: ['How many rows should a post with two hashtags produce?', 'What does the g flag change in regexp_matches?', 'Which tag wins third place when several have the same count?'],
    edgeCases: ['Several tags in one post: each counts.', 'A tag followed by a comma or full stop.', '#Tag and #tag are different.', 'Ties at third place: the larger text wins.', 'No hashtags at all: empty.'],
    postgresNotes: ['MySQL’s REGEXP / RLIKE becomes ~ (or ~* case-insensitively) in PostgreSQL; extracting all matches uses regexp_matches with the g flag.', 'MySQL’s LIMIT offset, count becomes LIMIT count OFFSET offset.', 'LIKE is case-sensitive in PostgreSQL; ILIKE ignores case.'],
    practice: 'Return the top three hashtags per week of February instead of for the whole month.',
  },
};
