import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select substring(t.tweet from '#[^ ]+') as hashtag,
       count(*) as hashtag_count
from tweets t
where t.tweet_date >= '2024-02-01'
  and t.tweet_date < '2024-03-01'
group by substring(t.tweet from '#[^ ]+')
order by hashtag_count desc, hashtag desc
limit 3;`;

export const february2024TopHashtags: SqlProblemDef = {
  id: 'february-2024-top-hashtags',
  title: 'Top three hashtags of February 2024',
  catalogueIds: ['lc3087'],
  interpreted: false,
  area: 10,
  concepts: ['substring with a regular expression', 'a half-open date range for one month', 'GROUP BY an expression', 'ORDER BY with a tie-breaker, then LIMIT', 'February 2024 has 29 days'],
  tables: [
    {
      name: 'tweets',
      meaning: 'Posts on a gardening club’s micro-blog. Every post contains exactly one hashtag.',
      columns: [
        { name: 'user_id', type: 'integer', meaning: 'The member who posted.' },
        { name: 'tweet_id', type: 'integer', primaryKey: true, meaning: 'Post number.' },
        { name: 'tweet_date', type: 'date', meaning: 'Day the post was published.' },
        { name: 'tweet', type: 'text', meaning: 'The post’s text, containing one hashtag such as #RainyDay, ended by a space or the end of the text.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: '#GardenTips is used 3 times and #RainyDay twice in February; #Recipes and #Yoga tie on 1, and #Yoga wins the third place because ties go to the hashtag later in descending order. January’s two #Recipes posts do not count.',
      rows: {
        tweets: [
          [5, 1, '2024-01-28', 'Weekend baking #Recipes'],
          [6, 2, '2024-01-30', 'Lemon tart tonight #Recipes'],
          [5, 3, '2024-02-02', 'Mulch before the frost #GardenTips'],
          [7, 4, '2024-02-05', 'Puddles everywhere #RainyDay'],
          [8, 5, '2024-02-09', 'Prune roses now #GardenTips'],
          [6, 6, '2024-02-12', 'Soup weather #Recipes'],
          [7, 7, '2024-02-14', 'Stuck indoors again #RainyDay'],
          [9, 8, '2024-02-20', 'Morning stretch #Yoga'],
          [5, 9, '2024-02-25', 'Start tomato seeds indoors #GardenTips'],
        ],
      },
    },
    {
      id: 'leap-day-and-month-edges',
      name: 'Leap day and month edges',
      why: 'Both #LeapDay posts are on 29 February, which belongs to February 2024. 31 January and 1 March posts are left out, leaving #Marathon, #Chess and #Budget tied on 1; descending order keeps #Marathon and #Chess.',
      rows: {
        tweets: [
          [11, 21, '2024-01-31', 'Late night #Chess'],
          [12, 22, '2024-02-01', 'Up early for the #Marathon training'],
          [13, 23, '2024-02-10', 'Club tournament #Chess'],
          [11, 24, '2024-02-15', 'Seed spending #Budget'],
          [12, 25, '2024-02-29', 'A bonus day #LeapDay'],
          [14, 26, '2024-02-29', 'Planting on #LeapDay'],
          [13, 27, '2024-03-01', 'Race day #Marathon'],
        ],
      },
    },
    {
      id: 'wrong-year-only',
      name: 'February of another year',
      why: 'Every post is from February 2023 or March 2024, so nothing falls in February 2024 and the correct answer is empty.',
      rows: {
        tweets: [
          [15, 31, '2023-02-10', 'First frost #GardenTips'],
          [16, 32, '2023-02-21', 'Storm warning #RainyDay'],
          [15, 33, '2024-03-03', 'Spring is here #GardenTips'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['hashtag', 'hashtag_count'],
      rows: [['#GardenTips', 3], ['#RainyDay', 2], ['#Yoga', 1]],
    },
    'leap-day-and-month-edges': {
      columns: ['hashtag', 'hashtag_count'],
      rows: [['#LeapDay', 2], ['#Marathon', 1], ['#Chess', 1]],
    },
    'wrong-year-only': {
      columns: ['hashtag', 'hashtag_count'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Pulls the hashtag out of each post: a # followed by every character up to the next space.',
      why: 'Posts are counted per hashtag, so the hashtag must be cut out of the free text first.',
      how: "substring('Prune roses now #GardenTips' from '#[^ ]+') returns '#GardenTips', keeping the #.",
      alternatives: "'#' || split_part(split_part(t.tweet, '#', 2), ' ', 1) cuts on the # and then on the space.",
      tradeoff: 'The regular expression says “a # and the non-space run after it” in one step.',
      when: 'Extracting one token of a known shape from free text.',
    },
    {
      line: 2,
      what: 'Counts the February posts carrying each hashtag and names the column hashtag_count.',
      why: 'Trending is measured by how many posts used the hashtag that month.',
      how: '#GardenTips appears in posts 3, 5 and 9, so its count is 3.',
      alternatives: 'count(distinct t.user_id) would count people instead of posts, which is a different question.',
      tradeoff: 'Counting posts matches the source; one keen member can push a hashtag up.',
      when: 'Popularity rankings based on volume.',
    },
    {
      line: 3,
      what: 'Reads every post, calling the table t.',
      why: 'All posts are candidates before the month filter is applied.',
      how: 'The sample has nine posts, two of them from January.',
      alternatives: 'There is only one table; no join is needed for this question.',
      tradeoff: 'A short alias keeps the repeated substring expression readable.',
      when: 'Any single-table filter, group and rank query.',
    },
    {
      line: 4,
      what: 'Keeps posts from 1 February 2024 onwards.',
      why: 'This is the inclusive start of the month being ranked.',
      how: "Posts 1 and 2, from 28 and 30 January, fail this test; post 3 on '2024-02-02' passes.",
      alternatives: "to_char(t.tweet_date, 'YYYY-MM') = '2024-02' tests the month as text instead.",
      tradeoff: 'Comparing the raw date lets an index on tweet_date be used; to_char cannot.',
      when: 'Start of any date range filter.',
    },
    {
      line: 5,
      what: 'Keeps posts strictly before 1 March 2024, so the whole of February is covered.',
      why: 'A half-open range never needs to know how many days the month has.',
      how: 'Posts on 29 February pass; a post on 1 March does not.',
      alternatives: "<= '2024-02-29' also works for 2024 but needs the leap-day fact; <= '2024-02-28' silently loses a day.",
      tradeoff: 'The exclusive upper bound is correct for every month and for timestamps too.',
      when: 'End of any calendar-period filter.',
    },
    {
      line: 6,
      what: 'Makes one group per hashtag, using the same expression as the select list.',
      why: 'PostgreSQL requires every non-aggregated select value to come from the GROUP BY.',
      how: '#RainyDay collects posts 4 and 7; #Yoga collects only post 8.',
      alternatives: 'GROUP BY 1 or GROUP BY hashtag refer to the select-list column by position or alias.',
      tradeoff: 'Repeating the expression is explicit and portable, at the cost of some repetition.',
      when: 'Grouping by a value computed from a column.',
    },
    {
      line: 7,
      what: 'Ranks hashtags by count, highest first, and breaks ties by hashtag in descending order.',
      why: 'The question fixes both sort keys, and the second one makes the ranking deterministic.',
      how: '#Recipes and #Yoga both have 1; descending text order puts #Yoga before #Recipes.',
      alternatives: 'ORDER BY 2 DESC, 1 DESC sorts by column positions, as the MySQL original does.',
      tradeoff: 'Naming the columns is clearer and keeps working if the select list is reordered.',
      when: 'Top-N lists, which always need a tie-breaker.',
    },
    {
      line: 8,
      what: 'Keeps only the first three rows of the ranking and ends the statement.',
      why: 'Only the top three trending hashtags are wanted.',
      how: 'From #GardenTips, #RainyDay, #Yoga, #Recipes the first three are kept.',
      alternatives: 'FETCH FIRST 3 ROWS ONLY is the SQL-standard spelling of the same limit.',
      tradeoff: 'LIMIT is short and common; FETCH FIRST can also keep ties WITH TIES if wanted.',
      when: 'Any top-N question after a deterministic ORDER BY.',
    },
  ],
  alternatives: [
    {
      name: 'split_part and a text month',
      sql: `select '#' || split_part(split_part(t.tweet, '#', 2), ' ', 1) as hashtag,
       count(*) as hashtag_count
from tweets t
where to_char(t.tweet_date, 'YYYY-MM') = '2024-02'
group by '#' || split_part(split_part(t.tweet, '#', 2), ' ', 1)
order by hashtag_count desc, hashtag desc
limit 3;`,
      verdict: 'equivalent',
      explanation: 'Splitting on # and then on a space finds the same word, and to_char turns each date into its year and month.',
      readability: 'Avoids regular expressions, but the nested split_part calls take a moment to read.',
      performance: 'to_char on every row prevents an index on tweet_date from being used.',
      prefer: 'The reference: the half-open range is index-friendly and clearly marks the month.',
    },
    {
      name: 'Month number only',
      sql: `select substring(t.tweet from '#[^ ]+') as hashtag,
       count(*) as hashtag_count
from tweets t
where extract(month from t.tweet_date) = 2
group by substring(t.tweet from '#[^ ]+')
order by hashtag_count desc, hashtag desc
limit 3;`,
      verdict: 'differs',
      differsOn: ['wrong-year-only'],
      explanation: 'Testing only the month accepts February of any year, so the 2023 posts are counted.',
      readability: 'Looks simpler, which hides the missing year.',
      performance: 'Same cost, and like to_char it cannot use a date index.',
      prefer: 'The reference: a month is only a month together with its year.',
    },
  ],
  debugging: [
    {
      name: 'Ending February on the 28th',
      sql: `select substring(t.tweet from '#[^ ]+') as hashtag,
       count(*) as hashtag_count
from tweets t
where t.tweet_date between '2024-02-01' and '2024-02-28'
group by substring(t.tweet from '#[^ ]+')
order by hashtag_count desc, hashtag desc
limit 3;`,
      errorPattern: null,
      differsOn: ['leap-day-and-month-edges'],
      what: 'No error, but #LeapDay disappears and #Budget takes a top-three place.',
      where: "between '2024-02-01' and '2024-02-28'.",
      why: '2024 is a leap year, so 29 February exists and its posts are cut off.',
      diagnose: 'Check the highest date in the data against the upper bound of the filter.',
      fix: "Use tweet_date >= '2024-02-01' and tweet_date < '2024-03-01'.",
      prevent: 'Always end a month with “before the first of next month”, never with a hard-coded last day.',
    },
    {
      name: 'MySQL DATE_FORMAT',
      sql: `select substring(t.tweet from '#[^ ]+') as hashtag,
       count(*) as hashtag_count
from tweets t
where date_format(t.tweet_date, '%Y%m') = '202402'
group by 1
order by 2 desc, 1 desc
limit 3;`,
      errorPattern: 'function date_format\\(date, unknown\\) does not exist',
      what: 'PostgreSQL refuses the statement and names the missing function.',
      where: "date_format(t.tweet_date, '%Y%m').",
      why: 'DATE_FORMAT is MySQL’s; PostgreSQL formats dates with to_char and different pattern letters.',
      diagnose: 'The error says function date_format(date, unknown) does not exist.',
      fix: "Use to_char(t.tweet_date, 'YYYYMM') = '202402', or better a date range.",
      prevent: 'Filter dates by range rather than by formatting them as text.',
    },
  ],
  experiments: [
    {
      name: 'A second #Recipes post in February',
      hypothesis: '#Recipes rises to 2 and ties with #RainyDay; descending text order puts #Recipes first.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into tweets (user_id, tweet_id, tweet_date, tweet) values (8, 10, '2024-02-27', 'Bread for the week #Recipes')"],
      why: "'#Recipes' sorts after '#RainyDay' (e after a), so with equal counts it comes first in descending order, and #Yoga drops to fourth.",
      conclusion: 'The tie-breaker decides which hashtags make the top three when counts are equal.',
      changesResult: true,
    },
    {
      name: 'Ending on 29 February with BETWEEN',
      hypothesis: "between '2024-02-01' and '2024-02-29' covers the same days as the half-open range for this date column.",
      caseId: 'leap-day-and-month-edges',
      before: REFERENCE,
      after: `select substring(t.tweet from '#[^ ]+') as hashtag,
       count(*) as hashtag_count
from tweets t
where t.tweet_date between '2024-02-01' and '2024-02-29'
group by substring(t.tweet from '#[^ ]+')
order by hashtag_count desc, hashtag desc
limit 3;`,
      why: 'For a date column both forms accept exactly the 29 days of February 2024.',
      conclusion: 'Both are right here, but only the half-open range stays right for timestamps and other months.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A gardening club’s micro-blog wants to feature the three hashtags its members used most in February 2024 in the March newsletter.',
    statement: 'Each post contains exactly one hashtag. Return the three hashtags (with the #) used in the most posts in February 2024, with their counts as hashtag_count, ordered by hashtag_count descending and then hashtag descending.',
    objective: 'Extract a token from text, filter a calendar month correctly, then rank with a tie-breaker and LIMIT.',
    assumptions: ['A hashtag is the # and the characters after it up to the next space or the end of the post.', 'Ties at the cut-off are settled by the hashtag in descending order, as the ordering rule states.', 'Hashtags are compared exactly as written; every hashtag here starts with a capital letter.'],
    intuition: 'Cut the hashtag out of each February post, count how often each appears, sort by that count with the tag as a tie-breaker, and keep the top three.',
    construction: ['Filter to posts dated in February 2024.', 'Extract the hashtag with a regular expression.', 'Group by the hashtag and count.', 'Order by count desc, hashtag desc.', 'Limit to 3.'],
    processing: 'FROM tweets → WHERE the date is in February 2024 → GROUP BY the extracted hashtag → count(*) → SELECT → ORDER BY count desc, hashtag desc → LIMIT 3.',
    complexity: 'One scan with a regex per row, a grouping pass and a sort of the groups: about O(n + g log g).',
    mistakes: ['Ending February on the 28th in a leap year.', 'Filtering by month number and forgetting the year.', 'No tie-breaker, so the third place changes between runs.'],
    hints: ['How many days does February 2024 have?', 'Which characters make up a hashtag?', 'What decides between two hashtags with the same count?'],
    edgeCases: ['Posts on 29 February.', 'Posts on 31 January and 1 March.', 'Ties at third place.', 'February of a different year: empty result.'],
    postgresNotes: ['MySQL DATE_FORMAT(d, \'%Y%m\') becomes to_char(d, \'YYYYMM\') in PostgreSQL, or better a date range.', 'MySQL SUBSTRING_INDEX becomes split_part or substring with a regular expression in PostgreSQL.', 'MySQL LIMIT a, b becomes LIMIT b OFFSET a in PostgreSQL.', 'LIKE and regular expressions are case-sensitive in PostgreSQL; ~* and ILIKE ignore case.'],
    practice: 'Return the top three hashtags for every month of 2024 instead of only February.',
  },
};
