import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.platform, n.experiment_name, count(e.experiment_id) as num_experiments
from (select 'Android' as platform union all select 'IOS' union all select 'Web') p
cross join (select 'Reading' as experiment_name union all select 'Sports' union all select 'Programming') n
left join experiments e on e.platform = p.platform and e.experiment_name = n.experiment_name
group by p.platform, n.experiment_name
order by p.platform, n.experiment_name;`;

export const experimentsPerPlatformGrid: SqlProblemDef = {
  id: 'experiments-per-platform-grid',
  title: 'Experiments per platform and topic, zeros included',
  catalogueIds: ['lc1990'],
  interpreted: false,
  area: 14,
  concepts: ['building the full grid of categories with CROSS JOIN', 'listing fixed values with UNION ALL', 'LEFT JOIN so empty cells survive', 'COUNT(column) gives 0 for no match'],
  tables: [
    {
      name: 'experiments',
      meaning: 'A/B experiments run by a language-learning app’s product team.',
      columns: [
        { name: 'experiment_id', type: 'integer', primaryKey: true, meaning: 'The experiment’s number.' },
        { name: 'platform', type: 'text', meaning: "Where the experiment ran: 'Android', 'IOS' or 'Web'." },
        { name: 'experiment_name', type: 'text', meaning: "The kind of experiment: 'Reading', 'Sports' or 'Programming'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Seven experiments spread over five of the nine platform and topic pairs; the other four pairs, including every Web pair but one, must still appear with 0.',
      rows: {
        experiments: [
          [301, 'IOS', 'Programming'],
          [302, 'IOS', 'Programming'],
          [303, 'Android', 'Reading'],
          [304, 'Web', 'Sports'],
          [305, 'Android', 'Sports'],
          [306, 'IOS', 'Reading'],
          [307, 'Android', 'Reading'],
        ],
      },
    },
    {
      id: 'one-platform-only',
      name: 'Only Android has experiments',
      why: 'All experiments ran on Android, so IOS and Web never appear in the table, yet their six pairs must be listed with 0.',
      rows: {
        experiments: [
          [401, 'Android', 'Sports'],
          [402, 'Android', 'Sports'],
          [403, 'Android', 'Programming'],
        ],
      },
    },
    {
      id: 'no-experiments',
      name: 'No experiments',
      why: 'With an empty table all nine pairs still appear, each with 0; this checks that the grid does not come from the data.',
      rows: { experiments: [] },
    },
  ],
  fixedRows: 9,
  orderMatters: false,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['platform', 'experiment_name', 'num_experiments'],
      rows: [['Android', 'Programming', 0], ['Android', 'Reading', 2], ['Android', 'Sports', 1], ['IOS', 'Programming', 2], ['IOS', 'Reading', 1], ['IOS', 'Sports', 0], ['Web', 'Programming', 0], ['Web', 'Reading', 0], ['Web', 'Sports', 1]],
    },
    'one-platform-only': {
      columns: ['platform', 'experiment_name', 'num_experiments'],
      rows: [['Android', 'Programming', 1], ['Android', 'Reading', 0], ['Android', 'Sports', 2], ['IOS', 'Programming', 0], ['IOS', 'Reading', 0], ['IOS', 'Sports', 0], ['Web', 'Programming', 0], ['Web', 'Reading', 0], ['Web', 'Sports', 0]],
    },
    'no-experiments': {
      columns: ['platform', 'experiment_name', 'num_experiments'],
      rows: [['Android', 'Programming', 0], ['Android', 'Reading', 0], ['Android', 'Sports', 0], ['IOS', 'Programming', 0], ['IOS', 'Reading', 0], ['IOS', 'Sports', 0], ['Web', 'Programming', 0], ['Web', 'Reading', 0], ['Web', 'Sports', 0]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each platform and experiment name with the number of experiments for that pair.',
      why: 'The answer is a 3 × 3 grid: every platform with every experiment name, and its count.',
      how: 'In the sample IOS / Programming counts 2 (301, 302) and Web / Reading counts 0.',
      alternatives: 'count(*) would count the LEFT JOIN’s empty row as 1 for pairs with no experiments.',
      tradeoff: 'Counting a column of the joined table is what turns “no match” into 0.',
      when: 'Counting matches after a LEFT JOIN.',
    },
    {
      line: 2,
      what: 'Builds a three-row list of the platforms, called p.',
      why: 'Platforms with no experiments do not appear in the data, so the list must be written out.',
      how: "The list is 'Android', 'IOS' and 'Web' whatever the table holds; in the one-platform-only case IOS and Web come only from here.",
      alternatives: "A VALUES list, (values ('Android'), ('IOS'), ('Web')) as p(platform), or unnest(array[…]) give the same rows.",
      tradeoff: 'UNION ALL works in every database; VALUES is shorter in PostgreSQL.',
      when: 'Reports that must show categories even when no data exists for them.',
    },
    {
      line: 3,
      what: 'Pairs every platform with each of the three experiment names, giving nine rows.',
      why: 'Every combination is required in the output, including those never tried.',
      how: '3 platforms × 3 names = 9 pairs, such as Web / Programming.',
      alternatives: 'Reading distinct platforms and names from the table would miss values that never occur.',
      tradeoff: 'A CROSS JOIN of two short fixed lists is tiny, and it fixes the shape of the answer.',
      when: 'Building a complete grid of two category sets.',
    },
    {
      line: 4,
      what: 'Attaches the experiments that match both the platform and the name of each pair, keeping pairs with none.',
      why: 'A LEFT JOIN keeps each of the nine pairs even when no experiment matches it.',
      how: 'Android / Reading matches 303 and 307; Web / Reading matches nothing and keeps one row with NULLs.',
      alternatives: 'An inner join would drop the empty pairs, leaving only those that occur in the data.',
      tradeoff: 'Both conditions go in ON; putting them in WHERE would discard the NULL rows again.',
      when: 'Filling a grid of categories with counts from the data.',
    },
    {
      line: 5,
      what: 'Makes one group per platform and experiment name.',
      why: 'The count is reported per pair.',
      how: 'Android / Reading collects two rows; Web / Reading collects its single NULL row.',
      alternatives: 'Grouping by the joined table’s columns, e.platform and e.experiment_name, would merge all empty pairs into one NULL group.',
      tradeoff: 'Group by the grid’s columns, never by the data’s, so empty pairs keep their names.',
      when: 'Grouping after a LEFT JOIN from a category list.',
    },
    {
      line: 6,
      what: 'Sorts the grid by platform and then name, and ends the statement.',
      why: 'Any order is accepted; a sorted grid is easy to read and compare.',
      how: 'Android rows come first (Programming, Reading, Sports), then IOS, then Web.',
      alternatives: 'Ordering by count descending would show the busiest pairs first.',
      tradeoff: 'Alphabetical order keeps the grid’s shape visible.',
      when: 'Presenting a fixed grid of categories.',
    },
  ],
  alternatives: [
    {
      name: 'VALUES lists',
      sql: `select p.platform, n.experiment_name, count(e.experiment_id) as num_experiments
from (values ('Android'), ('IOS'), ('Web')) as p(platform)
cross join (values ('Reading'), ('Sports'), ('Programming')) as n(experiment_name)
left join experiments e on e.platform = p.platform and e.experiment_name = n.experiment_name
group by p.platform, n.experiment_name
order by p.platform, n.experiment_name;`,
      verdict: 'equivalent',
      explanation: 'VALUES builds the same two fixed lists more compactly; the rest of the query is unchanged.',
      readability: 'Shorter and clearer in PostgreSQL; MySQL 8 spells it VALUES ROW(…).',
      performance: 'The same.',
      prefer: 'VALUES in PostgreSQL; UNION ALL when the query must run in older MySQL too.',
    },
    {
      name: 'Grouping the table directly',
      sql: `select platform, experiment_name, count(*) as num_experiments
from experiments
group by platform, experiment_name
order by platform, experiment_name;`,
      verdict: 'differs',
      differsOn: ['sample', 'one-platform-only', 'no-experiments'],
      explanation: 'Only pairs that actually occur are listed; pairs with no experiments are missing instead of showing 0.',
      readability: 'The obvious first attempt.',
      performance: 'Cheaper, because it skips the grid.',
      prefer: 'The reference: all nine pairs are required.',
    },
  ],
  debugging: [
    {
      name: 'COUNT(*) after the LEFT JOIN',
      sql: `select p.platform, n.experiment_name, count(*) as num_experiments
from (select 'Android' as platform union all select 'IOS' union all select 'Web') p
cross join (select 'Reading' as experiment_name union all select 'Sports' union all select 'Programming') n
left join experiments e on e.platform = p.platform and e.experiment_name = n.experiment_name
group by p.platform, n.experiment_name
order by p.platform, n.experiment_name;`,
      errorPattern: null,
      differsOn: ['sample', 'one-platform-only', 'no-experiments'],
      what: 'No error, but every empty pair shows 1 instead of 0.',
      where: '`count(*)`.',
      why: 'The LEFT JOIN keeps one row for an empty pair, with NULLs on the experiments side; count(*) counts that row.',
      diagnose: 'No pair ever shows 0, even with an empty table.',
      fix: 'Count a column from the joined table: count(e.experiment_id).',
      prevent: 'After a LEFT JOIN, count a column of the right-hand table.',
    },
    {
      name: 'Category names in double quotes',
      sql: `select p.platform, count(e.experiment_id) as num_experiments
from (select "Android" as platform) p
left join experiments e on e.platform = p.platform
group by p.platform;`,
      errorPattern: 'column "Android" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`"Android"`.',
      why: 'In PostgreSQL double quotes name a column or table; text values need single quotes. MySQL accepts either by default.',
      diagnose: 'An error saying a column named after your value does not exist.',
      fix: "Write 'Android' in single quotes.",
      prevent: 'Single quotes for values, double quotes only for identifiers.',
    },
  ],
  experiments: [
    {
      name: 'A Web reading experiment starts',
      hypothesis: 'One new experiment turns the Web / Reading cell from 0 to 1 and leaves the grid at nine rows.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into experiments (experiment_id, platform, experiment_name) values (308, 'Web', 'Reading')"],
      why: 'The new row matches exactly one pair of the grid.',
      conclusion: 'The grid’s rows come from the lists, so data only changes the counts, never the number of rows.',
      changesResult: true,
    },
    {
      name: 'Filter in WHERE instead of ON',
      hypothesis: "Moving the platform match into WHERE drops the pairs with no experiments, because WHERE removes the LEFT JOIN's NULL rows.",
      caseId: 'sample',
      before: REFERENCE,
      after: `select p.platform, n.experiment_name, count(e.experiment_id) as num_experiments
from (select 'Android' as platform union all select 'IOS' union all select 'Web') p
cross join (select 'Reading' as experiment_name union all select 'Sports' union all select 'Programming') n
left join experiments e on e.experiment_name = n.experiment_name
where e.platform = p.platform
group by p.platform, n.experiment_name
order by p.platform, n.experiment_name;`,
      why: 'A NULL e.platform never equals p.platform, so the empty pairs are filtered out after the join.',
      conclusion: 'Conditions on the right-hand table of a LEFT JOIN belong in ON when unmatched rows must survive.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A language-learning app’s product team runs experiments on three platforms and in three topic areas. Their planning board shows a 3 × 3 grid, and every cell must show a number, even when nothing has been tried there yet.',
    statement: "Return platform, experiment_name and num_experiments for every combination of platform ('Android', 'IOS', 'Web') and experiment name ('Reading', 'Sports', 'Programming'), nine rows in all, with 0 for combinations that have no experiments. Any order is accepted.",
    objective: 'Build the full grid of fixed categories with a CROSS JOIN of literal lists, then fill it with counts through a LEFT JOIN.',
    assumptions: ['platform and experiment_name only ever hold the three listed values each.', 'The values are spelled exactly as listed, including IOS in capitals.'],
    intuition: 'Draw the empty 3 × 3 grid first, independently of the data. Then drop each experiment into its cell and count; cells nobody touched stay at 0.',
    construction: ['List the three platforms.', 'CROSS JOIN the three experiment names: nine pairs.', 'LEFT JOIN experiments on both columns.', 'Group by the pair and count experiment_id.'],
    processing: 'FROM platform list → CROSS JOIN name list → LEFT JOIN experiments → GROUP BY pair → COUNT(e.experiment_id) → SELECT → ORDER BY.',
    complexity: 'Nine grid rows joined to n experiments: O(n) with a hash join, plus a tiny grouping.',
    mistakes: ['Grouping the table directly and losing empty pairs.', 'count(*) turning empty pairs into 1.', 'Putting the join condition in WHERE.', 'Double-quoted values.'],
    hints: ['Where do categories with no data come from?', 'How many rows should the answer always have?', 'What does count(*) count on an unmatched LEFT JOIN row?'],
    edgeCases: ['A platform with no experiments at all.', 'A pair with several experiments.', 'An empty table: nine zeros.'],
    postgresNotes: ['MySQL ENUM columns become text here; a CHECK constraint or a PostgreSQL enum type could restrict the values.', "PostgreSQL needs single quotes for text; MySQL also accepts double quotes.", 'PostgreSQL can build fixed lists with VALUES or unnest(array[…]).'],
    practice: 'Add a tenth row per platform showing the platform’s total number of experiments.',
  },
};
