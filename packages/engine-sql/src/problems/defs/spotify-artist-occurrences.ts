import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select artist, count(*) as occurrences
from spotify
group by artist
order by occurrences desc, artist;`;

export const spotifyArtistOccurrences: SqlProblemDef = {
  id: 'spotify-artist-occurrences',
  title: 'How often each artist appears on a ranking list',
  catalogueIds: ['lc2669'],
  interpreted: false,
  area: 10,
  concepts: ['GROUP BY one column', 'COUNT(*) per group', 'ordering by an aggregate alias', 'a second sort key that breaks ties'],
  tables: [
    {
      name: 'spotify',
      meaning: 'A weekly streaming chart; each row is one chart entry, so an artist can hold several entries at once.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Chart entry number, unique for every row.' },
        { name: 'track_name', type: 'text', meaning: 'The title of the track in this chart entry.' },
        { name: 'artist', type: 'text', meaning: 'The name of the artist credited for the track.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three artists with different counts: Lumen Drift holds three entries, Kavya Rao two and Ostrava Choir one, so the order is set by the counts alone.',
      rows: {
        spotify: [
          [301, 'Paper Lanterns', 'Lumen Drift'],
          [302, 'Monsoon Letters', 'Kavya Rao'],
          [303, 'Glass Harbour', 'Lumen Drift'],
          [304, 'Midnight Ferry', 'Ostrava Choir'],
          [305, 'Salt and Static', 'Lumen Drift'],
          [306, 'Neem Tree Song', 'Kavya Rao'],
        ],
      },
    },
    {
      id: 'tied-counts',
      name: 'Equal counts and a repeated title',
      why: 'Brass Owls and Cedar Lane both hold two entries, so only the alphabetical tie-break orders them; Brass Owls charts the same title twice, which still counts as two rows.',
      rows: {
        spotify: [
          [410, 'Copper Sky', 'Cedar Lane'],
          [411, 'Fold the Map', 'Brass Owls'],
          [412, 'Fold the Map', 'Brass Owls'],
          [413, 'Quiet Engine', 'Cedar Lane'],
          [414, 'Tin Roof Rain', 'Amira Sol'],
        ],
      },
    },
    {
      id: 'empty-chart',
      name: 'An empty chart',
      why: 'Before the first chart is published the table has no rows, so there is no artist to count and the answer is empty.',
      rows: { spotify: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['artist', 'occurrences'],
      rows: [['Lumen Drift', 3], ['Kavya Rao', 2], ['Ostrava Choir', 1]],
    },
    'tied-counts': {
      columns: ['artist', 'occurrences'],
      rows: [['Brass Owls', 2], ['Cedar Lane', 2], ['Amira Sol', 1]],
    },
    'empty-chart': {
      columns: ['artist', 'occurrences'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each artist together with how many chart rows carry their name.',
      why: 'The question asks for one row per artist and the number of times they appear on the list.',
      how: 'In the sample Lumen Drift has entries 301, 303 and 305, so occurrences is 3 for that artist.',
      alternatives: 'count(id) gives the same number here because id is the key and is never NULL.',
      tradeoff: 'count(*) counts rows directly and does not depend on any column being non-NULL.',
      when: 'Whenever the answer is "how many rows belong to each value of a column".',
    },
    {
      line: 2,
      what: 'Reads every row of the chart table, one row per chart entry.',
      why: 'Every entry is evidence of one appearance, so no row may be filtered out before counting.',
      how: 'The sample chart has six entries spread across three different artists.',
      alternatives: 'A WHERE clause could restrict to some artists, but the question wants all of them.',
      tradeoff: 'Reading the whole table is required because every artist must appear in the result.',
      when: 'Frequency counts over an entire table with no filter in the question.',
    },
    {
      line: 3,
      what: 'Puts all rows with the same artist name into one group.',
      why: 'COUNT(*) must be computed per artist, not over the whole chart at once.',
      how: 'Kavya Rao’s entries 302 and 306 land in one group, giving a count of 2 for that group.',
      alternatives: 'Grouping by artist and track_name would count titles per artist instead of entries.',
      tradeoff: 'Group by exactly the columns that define one output row, and nothing more.',
      when: 'Per-value counts, sums or averages where one row per value is wanted.',
    },
    {
      line: 4,
      what: 'Sorts the busiest artists first and breaks equal counts alphabetically by name.',
      why: 'The order is part of the answer, and equal counts would otherwise come out in any order.',
      how: 'In the tie case Brass Owls and Cedar Lane both have 2, and Brass Owls sorts first by name.',
      alternatives: 'order by 2 desc, 1 refers to the columns by position and gives the same order.',
      tradeoff: 'Naming the alias reads more clearly than positions, which break if columns move.',
      when: 'Any ranking by a count where two groups can share the same value.',
    },
  ],
  alternatives: [
    {
      name: 'Order by column position',
      sql: `select artist, count(*) as occurrences
from spotify
group by artist
order by 2 desc, 1;`,
      verdict: 'equivalent',
      explanation: 'Position 2 is the count and position 1 is the artist, so the sort is exactly the same as the reference.',
      readability: 'Shorter but the reader must look back at the SELECT list to know what 2 and 1 mean.',
      performance: 'Identical: the same grouping and the same sort.',
      prefer: 'The named form for code that will be read later; positions are handy only for quick checks.',
    },
    {
      name: 'Count distinct track titles',
      sql: `select artist, count(distinct track_name) as occurrences
from spotify
group by artist
order by occurrences desc, artist;`,
      verdict: 'differs',
      differsOn: ['tied-counts'],
      explanation: 'A title charted twice by the same artist is counted once, so Brass Owls drops from 2 to 1 and the order changes.',
      readability: 'Reads like a sensible variant, which is what makes it easy to pick by mistake.',
      performance: 'Slightly more work, because DISTINCT needs a sort or hash per group.',
      prefer: 'The reference: the question counts rows on the list, not different songs.',
    },
  ],
  debugging: [
    {
      name: 'Quoted alias with the wrong case',
      sql: `select artist, count(*) as "occurrences"
from spotify
group by artist
order by "Occurrences" desc, artist;`,
      errorPattern: 'column "Occurrences" does not exist',
      what: 'PostgreSQL refuses the statement because it cannot find the sort column.',
      where: 'The ORDER BY names "Occurrences" with a capital O inside double quotes.',
      why: 'Double quotes make an identifier case-sensitive in PostgreSQL, so "Occurrences" and occurrences are different names.',
      diagnose: 'The error names a column with exactly the capitals you typed in quotes.',
      fix: 'Drop the quotes or match the case of the alias exactly.',
      prevent: 'Use lower-case unquoted names for aliases, and quote only when you really need capitals.',
    },
    {
      name: 'Sorting by name only',
      sql: `select artist, count(*) as occurrences
from spotify
group by artist
order by artist;`,
      errorPattern: null,
      differsOn: ['sample', 'tied-counts'],
      what: 'No error, but the busiest artists are not listed first.',
      where: 'The ORDER BY keeps only the tie-break and forgets the count.',
      why: 'Alphabetical order puts Kavya Rao before Lumen Drift even though Lumen Drift has more entries.',
      diagnose: 'Look at the occurrences column: it is not going down from top to bottom.',
      fix: 'Sort by occurrences desc first and use artist only as the second key.',
      prevent: 'Write the main sort key first, then each tie-break in order of importance.',
    },
  ],
  experiments: [
    {
      name: 'Kavya Rao gets a third entry',
      hypothesis: 'A third entry ties Kavya Rao with Lumen Drift at 3, and the name decides who comes first.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into spotify (id, track_name, artist) values (307, 'Rooftop Dhol', 'Kavya Rao')"],
      changesResult: true,
      why: 'Both artists now count 3, and Kavya Rao sorts before Lumen Drift alphabetically.',
      conclusion: 'The tie-break only matters once two counts are equal, and then it decides the order completely.',
    },
    {
      name: 'count(id) instead of count(*)',
      hypothesis: 'Counting the key column gives the same numbers because id is never NULL.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select artist, count(id) as occurrences
from spotify
group by artist
order by occurrences desc, artist;`,
      changesResult: false,
      why: 'count(column) skips NULLs, and a primary key never holds NULL, so every row is still counted.',
      conclusion: 'count(*) and count(key) agree; they would only differ for a column that can be NULL.',
    },
  ],
  teaching: {
    scenario: 'A music magazine reads a streaming chart every week and wants to know which artists dominate it by number of entries.',
    statement: 'Return every artist that appears in the spotify table and the number of rows they appear in, named occurrences. Sort by occurrences from highest to lowest, and by artist name A to Z when counts are equal.',
    objective: 'Count rows per value with GROUP BY and COUNT(*), then sort by the count with a deterministic tie-break.',
    assumptions: ['Each row is one appearance, even when the same artist charts the same title twice.', 'Artist names are written consistently, so one artist always has one spelling.'],
    intuition: 'Sort the chart entries into one pile per artist and count how many entries each pile holds; then line the piles up from tallest to shortest.',
    construction: ['Read the spotify table.', 'Group the rows by artist.', 'Count the rows in each group as occurrences.', 'Order by occurrences descending, then by artist ascending.'],
    processing: 'FROM spotify → GROUP BY artist → COUNT(*) per group → SELECT artist, occurrences → ORDER BY occurrences desc, artist.',
    complexity: 'One pass to group n rows plus a sort of the g groups: about O(n + g log g).',
    mistakes: ['Counting distinct titles instead of rows.', 'Forgetting the tie-break, so equal counts come out in an arbitrary order.', 'Sorting ascending by the count.'],
    hints: ['What single column decides which pile a row goes into?', 'Which artist should come first when two have the same count?'],
    edgeCases: ['Two artists with the same count: alphabetical order.', 'The same title charted twice: counted twice.', 'An empty chart: empty answer.'],
    postgresNotes: ['PostgreSQL folds unquoted names to lower case; a double-quoted alias such as "Occurrences" is case-sensitive, unlike MySQL’s backtick names which ignore case for columns.', 'Both databases accept an output alias in ORDER BY.'],
    practice: 'Change the query so that it lists only artists with at least two entries, still busiest first.',
  },
};
