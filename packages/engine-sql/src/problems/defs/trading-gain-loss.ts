import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select stock_name,
       sum(case when operation = 'Sell' then price else -price end) as capital_gain_loss
from stocks
group by stock_name
order by stock_name;`;

export const tradingGainLoss: SqlProblemDef = {
  id: 'trading-gain-loss',
  title: 'Capital gain or loss per stock',
  catalogueIds: ['lc1393'],
  interpreted: false,
  area: 10,
  concepts: ['signed sums with CASE', 'conditional aggregation', 'a total that can be negative or zero', 'case-sensitive text comparison'],
  tables: [
    {
      name: 'stocks',
      meaning: 'One trader’s buy and sell operations. Each stock is bought and later sold, possibly several times; every Buy is followed by a Sell.',
      columns: [
        { name: 'stock_name', type: 'text', primaryKey: true, meaning: 'The stock traded.' },
        { name: 'operation', type: 'text', meaning: "'Buy' or 'Sell', with a capital first letter." },
        { name: 'operation_day', type: 'integer', primaryKey: true, meaning: 'Trading day number; one operation per stock per day.' },
        { name: 'price', type: 'integer', meaning: 'Price paid (Buy) or received (Sell), in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Tea Estates gains 300. Solar Grid loses 300 on its first round trip and gains 400 on the second, 100 overall. River Freight loses 800.',
      rows: {
        stocks: [
          ['Tea Estates', 'Buy', 1, 1200],
          ['Solar Grid', 'Buy', 2, 900],
          ['Solar Grid', 'Sell', 3, 600],
          ['Tea Estates', 'Sell', 4, 1500],
          ['River Freight', 'Buy', 5, 5000],
          ['Solar Grid', 'Buy', 6, 700],
          ['River Freight', 'Sell', 8, 4200],
          ['Solar Grid', 'Sell', 9, 1100],
        ],
      },
    },
    {
      id: 'break-even',
      name: 'Break-even stocks',
      why: 'Ink Works gains 150 and then loses 150; Clay Tiles is sold for what it cost. Both end at 0 and must still be listed.',
      rows: {
        stocks: [
          ['Ink Works', 'Buy', 1, 300],
          ['Ink Works', 'Sell', 2, 450],
          ['Ink Works', 'Buy', 3, 500],
          ['Ink Works', 'Sell', 4, 350],
          ['Clay Tiles', 'Buy', 1, 100],
          ['Clay Tiles', 'Sell', 5, 100],
        ],
      },
    },
    {
      id: 'no-trades',
      name: 'No trades',
      why: 'With no operations there are no stocks to report, so the answer is empty.',
      rows: { stocks: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['stock_name', 'capital_gain_loss'],
      rows: [['River Freight', -800], ['Solar Grid', 100], ['Tea Estates', 300]],
    },
    'break-even': {
      columns: ['stock_name', 'capital_gain_loss'],
      rows: [['Clay Tiles', 0], ['Ink Works', 0]],
    },
    'no-trades': {
      columns: ['stock_name', 'capital_gain_loss'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each stock’s name.',
      why: 'The answer has one row per stock, labelled by its name.',
      how: 'stock_name is the grouping column, so it can be selected directly.',
      alternatives: 'There is no other identifier for a stock in this table.',
      tradeoff: 'The name is the key here, so grouping by it is safe.',
      when: 'Per-entity totals keyed by a name.',
    },
    {
      line: 2,
      what: 'Adds sale prices and subtracts purchase prices, giving the net gain or loss.',
      why: 'Money received from a Sell is a plus; money paid for a Buy is a minus.',
      how: 'CASE turns each Buy price into its negative, so one SUM gives sells minus buys. Solar Grid: −900 + 600 − 700 + 1100 = 100.',
      alternatives: "sum(price) filter (where operation = 'Sell') - sum(price) filter (where operation = 'Buy').",
      tradeoff: 'One signed SUM never gives NULL; the FILTER version would if a stock had no sells.',
      when: 'Net totals from debits and credits in one column.',
    },
    {
      line: 3,
      what: 'Reads every buy and sell operation.',
      why: 'Every operation contributes to its stock’s total.',
      how: 'Eight operations in the sample, across three stocks.',
      alternatives: 'No join is needed: everything is in one table.',
      tradeoff: 'A single-table aggregate is as simple as it gets.',
      when: 'Summaries over a ledger table.',
    },
    {
      line: 4,
      what: 'Makes one group per stock.',
      why: 'The gain or loss is reported per stock.',
      how: 'All of Solar Grid’s four operations fall into one group.',
      alternatives: 'Grouping by stock and operation would split buys and sells into separate rows.',
      tradeoff: 'One group per stock gives one answer per stock.',
      when: 'Per-entity net totals from a ledger.',
    },
    {
      line: 5,
      what: 'Lists the stocks by name and ends the statement.',
      why: 'Any order is accepted; alphabetical makes the result easy to check.',
      how: 'Sorts the three groups by name.',
      alternatives: 'Ordering by capital_gain_loss desc shows the best trade first.',
      tradeoff: 'Alphabetical is easiest to scan in a short list.',
      when: 'Presenting a short per-entity summary.',
    },
  ],
  alternatives: [
    {
      name: 'Two filtered sums',
      sql: `select stock_name,
       sum(price) filter (where operation = 'Sell') - sum(price) filter (where operation = 'Buy') as capital_gain_loss
from stocks
group by stock_name
order by stock_name;`,
      verdict: 'equivalent',
      explanation: 'Total received minus total paid. Every stock here has both buys and sells, so neither sum is NULL.',
      readability: 'Reads like the definition: sells minus buys.',
      performance: 'The same single pass.',
      prefer: 'The signed CASE when a stock might have only buys, because NULL minus anything is NULL.',
    },
    {
      name: 'Highest sell minus lowest buy',
      sql: `select stock_name,
       max(case when operation = 'Sell' then price end) - min(case when operation = 'Buy' then price end) as capital_gain_loss
from stocks
group by stock_name
order by stock_name;`,
      verdict: 'differs',
      differsOn: ['sample', 'break-even'],
      explanation: 'Treats every stock as one ideal trade. Solar Grid shows 1100 − 700 = 400 instead of 100, because its losing round trip is ignored.',
      readability: 'Looks plausible.',
      performance: 'Same.',
      prefer: 'The reference: every operation counts.',
    },
  ],
  debugging: [
    {
      name: "Lower-case 'sell'",
      sql: `select stock_name,
       sum(case when operation = 'sell' then price else -price end) as capital_gain_loss
from stocks
group by stock_name
order by stock_name;`,
      errorPattern: null,
      differsOn: ['sample', 'break-even'],
      what: 'No error; every total is negative, as if nothing was ever sold.',
      where: "`operation = 'sell'`.",
      why: "Text comparison is case-sensitive in PostgreSQL, so 'Sell' never equals 'sell' and every price is subtracted.",
      diagnose: 'Check the distinct values in operation and compare their exact spelling.',
      fix: "Compare with 'Sell', or use lower(operation) = 'sell'.",
      prevent: 'Look at the real values before writing a text condition.',
    },
    {
      name: 'MySQL’s IF()',
      sql: `select stock_name,
       sum(if(operation = 'Sell', price, -price)) as capital_gain_loss
from stocks
group by stock_name;`,
      errorPattern: 'function if\\(boolean, integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`if(…)` inside the SUM.',
      why: 'IF() is a MySQL function; PostgreSQL has CASE only.',
      diagnose: 'A “function if(…) does not exist” error.',
      fix: "Use `case when operation = 'Sell' then price else -price end`.",
      prevent: 'Write CASE: it works in every database.',
    },
  ],
  experiments: [
    {
      name: 'River Freight sells higher',
      hypothesis: 'If River Freight’s sale price rises to 5300, its loss becomes a gain of 300.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update stocks set price = 5300 where stock_name = 'River Freight' and operation = 'Sell'"],
      why: '5300 − 5000 = 300: the same CASE now produces a positive total.',
      conclusion: 'The sign of the result simply reports whether more came in than went out.',
      changesResult: true,
    },
    {
      name: 'Show the signed amounts',
      hypothesis: 'Listing each operation with its signed amount shows what the SUM adds up.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select stock_name, operation_day, operation,
       case when operation = 'Sell' then price else -price end as signed_amount
from stocks
order by stock_name, operation_day;`,
      why: 'Solar Grid shows −900, 600, −700, 1100; adding them gives 100.',
      conclusion: 'A signed CASE turns two kinds of rows into one column that can be summed.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A trader wants to know, per stock, how much money they made or lost after all their buys and sells.',
    statement: 'Return stock_name and capital_gain_loss for every stock: the total of its sell prices minus the total of its buy prices. Any order is accepted.',
    objective: 'Combine two kinds of rows into one net total with a signed CASE inside SUM.',
    assumptions: ['Every Buy is followed by a Sell of the same stock.', "operation holds exactly 'Buy' or 'Sell'."],
    intuition: 'Count a sale as plus its price and a purchase as minus its price, then add everything up per stock.',
    construction: ['Turn each row into +price (Sell) or −price (Buy).', 'Group by stock.', 'Sum the signed amounts.'],
    processing: 'FROM stocks → GROUP BY stock_name → SUM(signed price) per group → SELECT → ORDER BY.',
    complexity: 'One grouping pass over the operations: O(n) with a hash aggregate.',
    mistakes: ['Comparing with the wrong letter case.', 'Treating each stock as a single best trade.', 'MySQL’s IF() in PostgreSQL.'],
    hints: ['Is a buy money in or money out?', 'Can one SUM handle both kinds of row?', 'Is zero a valid answer?'],
    edgeCases: ['Several round trips per stock.', 'Net zero is still reported.', 'No trades: empty.'],
    postgresNotes: ['MySQL’s IF(cond, a, b) becomes CASE WHEN cond THEN a ELSE b END in PostgreSQL.', "MySQL compares text case-insensitively by default; PostgreSQL does not, so 'sell' ≠ 'Sell'."],
    practice: 'Also return how many complete round trips (buy then sell) each stock had.',
  },
};
